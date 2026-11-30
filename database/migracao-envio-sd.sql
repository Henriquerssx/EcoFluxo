-- Migração: envio a partir do cartão microSD com sincronização pela plataforma.
-- Executar no SQL Editor do Supabase, um passo de cada vez, conferindo o resultado de cada um.
-- O schema.sql já traz o estado final; este arquivo leva um banco existente até ele.

-- Passo 1. Conferência (não altera nada).
-- 1a. Linhas que seriam apagadas no passo 2 (cópias da mesma leitura com recorded_at diferente).
SELECT COUNT(*) AS copias_a_apagar
FROM public.telemetry a
JOIN public.telemetry b
  ON a.id > b.id
 AND a.device_id = b.device_id AND a.sensor_id = b.sensor_id
 AND a.boot_id = b.boot_id AND a.amostra = b.amostra
 AND a.tipo_medicao = b.tipo_medicao;

-- 1b. Linhas sem amostra ou sem boot_id. Se o resultado for maior que zero, o passo 3 falha:
-- decidir com a equipe o que fazer com essas linhas antes de seguir (nada é apagado aqui).
SELECT COUNT(*) AS sem_amostra_ou_boot
FROM public.telemetry
WHERE amostra IS NULL OR boot_id IS NULL;

-- Passo 2. Apaga as cópias, mantendo a linha mais antiga (menor id) de cada leitura.
DELETE FROM public.telemetry a
USING public.telemetry b
WHERE a.id > b.id
  AND a.device_id = b.device_id AND a.sensor_id = b.sensor_id
  AND a.boot_id = b.boot_id AND a.amostra = b.amostra
  AND a.tipo_medicao = b.tipo_medicao;

-- Passo 3. amostra e boot_id obrigatórios e chave única sem recorded_at.
BEGIN;
ALTER TABLE public.telemetry ALTER COLUMN amostra SET NOT NULL;
ALTER TABLE public.telemetry ALTER COLUMN boot_id SET NOT NULL;
ALTER TABLE public.telemetry DROP CONSTRAINT uq_telemetry_dedup;
-- A ordem das colunas também serve de índice para a sincronização por sensor (telemetria_sync).
ALTER TABLE public.telemetry ADD CONSTRAINT uq_telemetry_dedup
  UNIQUE (device_id, sensor_id, amostra, boot_id, tipo_medicao);
COMMIT;

-- Passo 4. Função da sincronização, chamada pelo backend (services/syncService.js).
CREATE OR REPLACE FUNCTION public.telemetria_sync(
    p_device UUID,
    p_janela BIGINT DEFAULT 17280,
    p_max_faltam INTEGER DEFAULT 5,
    p_apos JSONB DEFAULT '{}'::jsonb
) RETURNS JSONB
LANGUAGE sql STABLE
SET search_path = public
AS $$
    WITH u AS (
        SELECT sensor_id, MAX(amostra) AS ultima
        FROM public.telemetry WHERE device_id = p_device GROUP BY sensor_id
    ), a AS (
        SELECT DISTINCT t.sensor_id, t.amostra
        FROM public.telemetry t JOIN u ON u.sensor_id = t.sensor_id
        WHERE t.device_id = p_device AND t.amostra > u.ultima - p_janela
    ), g AS (
        SELECT sensor_id, amostra,
               LAG(amostra) OVER (PARTITION BY sensor_id ORDER BY amostra) AS anterior
        FROM a
    ), b AS (
        SELECT sensor_id,
               GREATEST(anterior + 1, COALESCE((p_apos ->> sensor_id)::BIGINT, 0) + 1) AS de,
               amostra - 1 AS ate
        FROM g WHERE amostra - anterior > 1
    ), f AS (
        SELECT sensor_id, de, ate, ROW_NUMBER() OVER (PARTITION BY sensor_id ORDER BY de) AS n
        FROM b WHERE de <= ate
    )
    SELECT jsonb_build_object(
        'boot_id', COALESCE((SELECT MAX(boot_id) FROM public.telemetry WHERE device_id = p_device), 0),
        'sensores', COALESCE((
            SELECT jsonb_object_agg(u.sensor_id, jsonb_build_object(
                'ultima', u.ultima,
                'faltam', COALESCE((
                    SELECT jsonb_agg(jsonb_build_array(f.de, f.ate) ORDER BY f.de)
                    FROM f WHERE f.sensor_id = u.sensor_id AND f.n <= p_max_faltam
                ), '[]'::jsonb)))
            FROM u), '{}'::jsonb)
    );
$$;
REVOKE ALL ON FUNCTION public.telemetria_sync(UUID, BIGINT, INTEGER, JSONB) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.telemetria_sync(UUID, BIGINT, INTEGER, JSONB) TO service_role;

-- Passo 5. Conferência: deve devolver {"boot_id": ..., "sensores": {...}} do dispositivo.
-- SELECT public.telemetria_sync((SELECT id FROM public.devices WHERE device_code = 'esp32-bancada-01'));

-- Passo 6. Origem da hora de cada leitura, motivo do reinício por boot e reconstrução da hora.
-- As leituras antigas sem hora ficam como 'recepcao' e entram na reconstrução.
BEGIN;
ALTER TABLE public.telemetry ADD COLUMN IF NOT EXISTS hora_origem VARCHAR(12) NOT NULL DEFAULT 'dispositivo'
    CONSTRAINT ck_telemetry_hora_origem CHECK (hora_origem IN ('dispositivo', 'reconstruida', 'estimada', 'recepcao'));
UPDATE public.telemetry SET hora_origem = 'recepcao' WHERE hora_valida = false;
CREATE INDEX IF NOT EXISTS idx_telemetry_device_boot ON public.telemetry (device_id, boot_id, uptime_s);
CREATE INDEX IF NOT EXISTS idx_telemetry_sem_hora ON public.telemetry (device_id, boot_id)
    WHERE hora_origem = 'recepcao' AND uptime_s IS NOT NULL;
CREATE TABLE IF NOT EXISTS public.device_boots (
    device_id UUID NOT NULL REFERENCES public.devices(id) ON DELETE CASCADE,
    boot_id INTEGER NOT NULL,
    motivo SMALLINT NOT NULL,
    recebido_em TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    PRIMARY KEY (device_id, boot_id)
);
ALTER TABLE public.device_boots ENABLE ROW LEVEL SECURITY;
COMMIT;

-- Passo 7. Funções da reconstrução da hora, chamadas pelo backend (services/horaService.js).
-- Reconstrução da hora das leituras gravadas sem hora (hora_origem = 'recepcao'). Cada boot com
-- uma leitura de hora do dispositivo tem início conhecido (recorded_at - uptime_s); as demais
-- linhas desse boot recebem início + uptime_s. Boots sem hora são encaixados pelos vizinhos:
-- - reinício curto (software, panic ou watchdog, códigos 3 a 7 de device_boots.motivo): o boot
--   começa logo depois do fim do anterior, e a hora é 'reconstruida' (erro menor que um ciclo);
-- - corte de energia ou motivo desconhecido: o boot é encaixado logo depois do fim do boot
--   anterior conhecido, sem passar do início do seguinte, e a hora é 'estimada'.
-- Boots sem hora só são encaixados quando um boot posterior já tem hora. Retorna
-- {"atualizadas": n, "restam": n}: restam são as linhas ainda à espera desse boot posterior.
CREATE OR REPLACE FUNCTION public.telemetria_reconstroi_horas(p_device UUID)
RETURNS JSONB
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
    v_min INTEGER;
    v_id INTEGER;
    v_up BIGINT;
    v_ini TIMESTAMPTZ;
    v_mot SMALLINT;
    v_tem BOOLEAN;
    v_mudou BOOLEAN;
    v_linhas INTEGER;
    v_atualizadas INTEGER := 0;
    v_restam INTEGER;
    ids INTEGER[] := '{}';
    maxup BIGINT[] := '{}';
    inicio TIMESTAMPTZ[] := '{}';
    qual TEXT[] := '{}';
    curto BOOLEAN[] := '{}';
    pend BOOLEAN[] := '{}';
    n INTEGER := 0;
    i INTEGER;
    j INTEGER;
BEGIN
    SELECT MIN(boot_id) INTO v_min FROM public.telemetry
     WHERE device_id = p_device AND hora_origem = 'recepcao' AND uptime_s IS NOT NULL;
    IF v_min IS NULL THEN
        RETURN jsonb_build_object('atualizadas', 0, 'restam', 0);
    END IF;

    -- Ponto de partida: o último boot com hora antes do primeiro boot pendente.
    SELECT MAX(boot_id) INTO v_id FROM public.telemetry
     WHERE device_id = p_device AND boot_id < v_min AND hora_origem = 'dispositivo';
    v_id := COALESCE(v_id, v_min);

    -- Resumo de cada boot daí em diante, saltando de boot em boot pelo índice.
    WHILE v_id IS NOT NULL LOOP
        n := n + 1;
        ids[n] := v_id;
        SELECT t.uptime_s INTO v_up FROM public.telemetry t
         WHERE t.device_id = p_device AND t.boot_id = v_id AND t.uptime_s IS NOT NULL
         ORDER BY t.uptime_s DESC LIMIT 1;
        maxup[n] := COALESCE(v_up, 0);
        SELECT t.recorded_at - t.uptime_s * INTERVAL '1 second' INTO v_ini FROM public.telemetry t
         WHERE t.device_id = p_device AND t.boot_id = v_id AND t.uptime_s IS NOT NULL
           AND t.hora_origem = 'dispositivo'
         ORDER BY t.uptime_s DESC LIMIT 1;
        inicio[n] := v_ini;
        qual[n] := CASE WHEN v_ini IS NULL THEN NULL ELSE 'reconstruida' END;
        SELECT b.motivo INTO v_mot FROM public.device_boots b
         WHERE b.device_id = p_device AND b.boot_id = v_id;
        curto[n] := COALESCE(v_mot BETWEEN 3 AND 7, false);
        pend[n] := EXISTS (SELECT 1 FROM public.telemetry t
                            WHERE t.device_id = p_device AND t.boot_id = v_id
                              AND t.hora_origem = 'recepcao' AND t.uptime_s IS NOT NULL);
        SELECT MIN(boot_id) INTO v_id FROM public.telemetry
         WHERE device_id = p_device AND boot_id > ids[n];
    END LOOP;

    LOOP
        -- 1. Encadeamento pelos reinícios curtos, nos dois sentidos.
        LOOP
            v_mudou := false;
            FOR i IN 1..n LOOP
                IF inicio[i] IS NULL THEN
                    IF i > 1 AND inicio[i - 1] IS NOT NULL AND curto[i] AND ids[i] = ids[i - 1] + 1 THEN
                        inicio[i] := inicio[i - 1] + maxup[i - 1] * INTERVAL '1 second';
                        qual[i] := qual[i - 1];
                        v_mudou := true;
                    ELSIF i < n AND inicio[i + 1] IS NOT NULL AND curto[i + 1] AND ids[i + 1] = ids[i] + 1 THEN
                        inicio[i] := inicio[i + 1] - maxup[i] * INTERVAL '1 second';
                        qual[i] := qual[i + 1];
                        v_mudou := true;
                    END IF;
                END IF;
            END LOOP;
            EXIT WHEN NOT v_mudou;
        END LOOP;

        -- 2. Uma estimativa por vez (corte de energia ou motivo desconhecido), e o encadeamento de novo.
        v_mudou := false;
        FOR i IN 1..n LOOP
            CONTINUE WHEN inicio[i] IS NOT NULL;
            v_tem := false;
            FOR j IN i + 1..n LOOP
                IF inicio[j] IS NOT NULL THEN v_tem := true; EXIT; END IF;
            END LOOP;
            CONTINUE WHEN NOT v_tem;   -- espera um boot posterior com hora
            IF i > 1 AND inicio[i - 1] IS NOT NULL THEN
                inicio[i] := inicio[i - 1] + maxup[i - 1] * INTERVAL '1 second';
                IF i < n AND inicio[i + 1] IS NOT NULL THEN
                    inicio[i] := LEAST(inicio[i], inicio[i + 1] - maxup[i] * INTERVAL '1 second');
                END IF;
            ELSIF i < n AND inicio[i + 1] IS NOT NULL THEN
                inicio[i] := inicio[i + 1] - maxup[i] * INTERVAL '1 second';
            END IF;
            IF inicio[i] IS NOT NULL THEN
                qual[i] := 'estimada';
                v_mudou := true;
                EXIT;
            END IF;
        END LOOP;
        EXIT WHEN NOT v_mudou;
    END LOOP;

    -- 3. Grava os boots com linhas pendentes (todas as linhas sem hora do dispositivo no boot,
    --    para o boot ficar coerente quando chegam linhas atrasadas).
    FOR i IN 1..n LOOP
        CONTINUE WHEN NOT pend[i] OR inicio[i] IS NULL;
        UPDATE public.telemetry t
           SET recorded_at = inicio[i] + t.uptime_s * INTERVAL '1 second',
               hora_origem = qual[i],
               hora_valida = (qual[i] = 'reconstruida')
         WHERE t.device_id = p_device AND t.boot_id = ids[i]
           AND t.hora_origem <> 'dispositivo' AND t.uptime_s IS NOT NULL;
        GET DIAGNOSTICS v_linhas = ROW_COUNT;
        v_atualizadas := v_atualizadas + v_linhas;
    END LOOP;

    SELECT COUNT(*) INTO v_restam FROM public.telemetry
     WHERE device_id = p_device AND hora_origem = 'recepcao' AND uptime_s IS NOT NULL;
    RETURN jsonb_build_object('atualizadas', v_atualizadas, 'restam', v_restam);
END;
$$;
REVOKE ALL ON FUNCTION public.telemetria_reconstroi_horas(UUID) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.telemetria_reconstroi_horas(UUID) TO service_role;

-- Dispositivos com leituras à espera da reconstrução da hora (lido pelo backend ao iniciar).
CREATE OR REPLACE FUNCTION public.telemetria_dispositivos_sem_hora()
RETURNS SETOF UUID
LANGUAGE sql STABLE
SET search_path = public
AS $$
    SELECT DISTINCT device_id FROM public.telemetry
     WHERE hora_origem = 'recepcao' AND uptime_s IS NOT NULL;
$$;
REVOKE ALL ON FUNCTION public.telemetria_dispositivos_sem_hora() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.telemetria_dispositivos_sem_hora() TO service_role;

-- Passo 8. Conferência: leituras por origem da hora.
-- SELECT hora_origem, COUNT(*) FROM public.telemetry GROUP BY hora_origem;
