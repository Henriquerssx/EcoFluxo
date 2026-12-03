-- ==============================================================================
-- PROJETO: EcoFluxo - HydroVolt (Parceria JLL)
-- MIGRAÇÃO: envio da telemetria a partir do cartão microSD, com sincronização (#203)
-- ==============================================================================
-- Leva um banco criado com o schema.sql anterior (chave única com recorded_at) ao estado do
-- schema.sql atual. Banco novo: rode só o schema.sql e o seeds.sql; esta migração não é necessária.
-- Rodar uma vez só. Testada em PostgreSQL (PGlite, PostgreSQL 16) com os cenários de
-- database/testes/ (npm install e npm test nessa pasta): boot_id 0 em vários boots, cópia real,
-- troca do cartão, amostra nula, schema novo igual ao banco migrado, desfazer e limpeza.
--
-- ORDEM OBRIGATÓRIA: o banco e o backend mudam juntos.
--   1. PARE O BACKEND. Backend novo com banco antigo e backend antigo com banco migrado falham em
--      todo lote de telemetria (a chave do ON CONFLICT não existe do outro lado).
--      Com o backend parado, o ESP32 guarda as leituras no cartão e reenvia depois (RF03).
--   2. Rode o PASSO 1 (só conferência) e leia os números.
--   3. Rode o PASSO 2 inteiro, de uma vez: é um único bloco DO. Se der erro, nada muda.
--   4. Rode o PASSO 3 (funções) e o PASSO 4 (conferência).
--   5. Suba o backend novo (npm start) e grave o firmware novo no ESP32.
-- Desfazer: PASSO 5, comentado no fim do arquivo.
--
-- O que muda e por quê:
--   - Chave única sem recorded_at: (device_id, sensor_id, amostra, boot_id, tipo_medicao). O cartão
--     reenvia leituras sem hora (recorded_at = hora da chegada), e a chave antiga deixava cada
--     reenvio virar uma linha nova.
--   - As linhas que já existem ficam com hora_origem = 'legado': foram publicadas ao vivo, e a hora
--     delas já é a do dispositivo (NTP) ou a da chegada, quase igual. Elas não entram na
--     reconstrução da hora nem disparam alertas.
--   - Só é apagada a cópia real: mesma chave, mesmo uptime_s e mesmo valor, com boot_id > 0.
--   - Linhas antigas com boot_id 0 (firmware sem cartão: o boot_id era sempre 0 e a amostra
--     recomeçava a cada boot) e linhas que repetem a chave em boots físicos diferentes (troca do
--     cartão por um vazio, que voltava o boot_id para 1) recebem um boot_id NEGATIVO, um por boot
--     físico. O backend só aceita boot_id >= 0, então esses números nunca colidem com dados novos.
--     O valor original fica em public.telemetry_migracao_sd, para conferir e desfazer.
-- ==============================================================================


-- ==============================================================================
-- PASSO 1. Conferência (não altera nada)
-- ==============================================================================

-- 1a. Linhas que são cópia real de outra (serão apagadas no passo 2).
SELECT COUNT(*) AS linhas_copia_a_apagar
FROM public.telemetry a
WHERE a.boot_id > 0
  AND EXISTS (
    SELECT 1 FROM public.telemetry b
     WHERE b.id < a.id AND b.device_id = a.device_id AND b.sensor_id = a.sensor_id
       AND b.tipo_medicao = a.tipo_medicao AND b.boot_id = a.boot_id AND b.amostra = a.amostra
       AND b.uptime_s IS NOT DISTINCT FROM a.uptime_s AND b.valor = a.valor);

-- 1b. boot_id que mistura vários boots físicos: dentro de um boot o uptime_s não volta para trás.
--     Cada linha aqui vira um boot_id negativo próprio no passo 2 (nada é apagado).
SELECT device_id, boot_id, COUNT(*) AS regressoes FROM (
  SELECT device_id, boot_id, uptime_s,
         LAG(uptime_s) OVER (PARTITION BY device_id, sensor_id, tipo_medicao, boot_id ORDER BY id) AS ant
  FROM public.telemetry) x
WHERE uptime_s < ant GROUP BY 1, 2 ORDER BY 1, 2;

-- 1c. Linhas sem boot (boot_id nulo ou 0) e sem amostra: recebem boot_id negativo no passo 2.
SELECT COUNT(*) AS total,
       COUNT(*) FILTER (WHERE boot_id IS NULL OR boot_id = 0) AS sem_boot,
       COUNT(*) FILTER (WHERE amostra IS NULL) AS sem_amostra
FROM public.telemetry;

-- 1d. Espaço antes da migração (plano gratuito: 500 MB no total).
SELECT pg_size_pretty(pg_database_size(current_database())) AS tamanho_do_banco,
       pg_size_pretty(pg_total_relation_size('public.telemetry')) AS tamanho_da_telemetria;


-- ==============================================================================
-- PASSO 2. Estrutura e dados: UM comando só (o bloco DO inteiro, do "DO $migracao$" ao "$migracao$;")
-- ==============================================================================
-- O bloco roda numa transação própria: se der qualquer erro, nada muda, mesmo que o SQL Editor
-- envie cada comando separado. Selecione e rode o bloco inteiro. Pode ser rodado de novo depois de
-- uma tentativa interrompida: as etapas conferem o que já existe.
-- A telemetria fica travada até o fim do bloco (o ALTER TABLE trava também a leitura): com o backend
-- parado, o painel fica sem dados durante a migração. As etapas usam funções de janela, que
-- percorrem a tabela poucas vezes (dezenas de milhares de linhas: segundos).
DO $migracao$
DECLARE
  n BIGINT;
BEGIN
  LOCK TABLE public.telemetry IN EXCLUSIVE MODE;
  DROP TABLE IF EXISTS mig_copias, mig_boots, mig_seq, mig_renumerar;   -- sobras de uma tentativa anterior

  -- 2a. Origem da hora. As linhas que já existem nascem 'legado' (sem reescrever a tabela: o
  --     PostgreSQL guarda o valor padrão da coluna nova); depois o padrão passa a 'dispositivo'.
  ALTER TABLE public.telemetry ADD COLUMN IF NOT EXISTS hora_origem VARCHAR(12) NOT NULL DEFAULT 'legado';
  ALTER TABLE public.telemetry ALTER COLUMN hora_origem SET DEFAULT 'dispositivo';
  ALTER TABLE public.telemetry DROP CONSTRAINT IF EXISTS ck_telemetry_hora_origem;
  ALTER TABLE public.telemetry ADD CONSTRAINT ck_telemetry_hora_origem
    CHECK (hora_origem IN ('dispositivo', 'reconstruida', 'estimada', 'recepcao', 'legado'));

  -- 2b. Registro do que a migração muda, para conferir e desfazer (passo 5).
  CREATE TABLE IF NOT EXISTS public.telemetry_migracao_sd (
      telemetry_id BIGINT PRIMARY KEY,
      acao VARCHAR(12) NOT NULL CHECK (acao IN ('apagada', 'renumerada')),
      boot_id_original INTEGER,
      amostra_original BIGINT,
      linha JSONB,                          -- linha inteira, só nas apagadas
      alertas UUID[],                       -- alertas que apontavam para a linha apagada (passam à original)
      migrado_em TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
  );
  ALTER TABLE public.telemetry_migracao_sd ADD COLUMN IF NOT EXISTS alertas UUID[];
  ALTER TABLE public.telemetry_migracao_sd ENABLE ROW LEVEL SECURITY;

  -- 2c. Cópias reais: mesma leitura gravada de novo com outro recorded_at (reenvio do cartão).
  --     Fica a mais antiga (menor id); os alertas que apontavam para a cópia passam para ela.
  --     (PARTITION BY trata uptime_s nulo como igual, como IS NOT DISTINCT FROM.)
  CREATE TEMP TABLE mig_copias ON COMMIT DROP AS
  SELECT id AS copia, original FROM (
    SELECT id, FIRST_VALUE(id) OVER p AS original, ROW_NUMBER() OVER p AS n
    FROM public.telemetry
    WHERE boot_id > 0
    WINDOW p AS (PARTITION BY device_id, sensor_id, tipo_medicao, boot_id, amostra, uptime_s, valor ORDER BY id)
  ) x
  WHERE x.n > 1;

  INSERT INTO public.telemetry_migracao_sd (telemetry_id, acao, linha, alertas)
  SELECT t.id, 'apagada', to_jsonb(t),
         (SELECT array_agg(al.id) FROM public.alerts al WHERE al.telemetry_id = t.id)
  FROM public.telemetry t JOIN mig_copias c ON c.copia = t.id
  ON CONFLICT (telemetry_id) DO NOTHING;
  UPDATE public.alerts al SET telemetry_id = c.original FROM mig_copias c WHERE al.telemetry_id = c.copia;
  DELETE FROM public.telemetry t USING mig_copias c WHERE t.id = c.copia;
  GET DIAGNOSTICS n = ROW_COUNT;
  RAISE NOTICE '2c: % cópia(s) real(is) apagada(s)', n;

  -- 2d. Sequências de cada boot físico, por dispositivo, sensor e medição, na ordem de chegada (id).
  --     Dentro de um boot, a amostra e o uptime_s só sobem; uma nova sequência começa quando o
  --     boot_id muda ou quando a amostra ou o uptime_s voltam para trás (o ESP32 reiniciou).
  CREATE TEMP TABLE mig_boots ON COMMIT DROP AS
  SELECT x.id, x.device_id, x.sensor_id, x.tipo_medicao,
         SUM(x.novo) OVER (PARTITION BY x.device_id, x.sensor_id, x.tipo_medicao ORDER BY x.id) AS sequencia
  FROM (
    SELECT id, device_id, sensor_id, tipo_medicao,
           CASE WHEN LAG(id) OVER w IS NULL THEN 1
                WHEN boot_id IS DISTINCT FROM LAG(boot_id) OVER w THEN 1
                WHEN amostra <= LAG(amostra) OVER w THEN 1
                WHEN uptime_s < LAG(uptime_s) OVER w THEN 1
                ELSE 0 END AS novo
    FROM public.telemetry
    WINDOW w AS (PARTITION BY device_id, sensor_id, tipo_medicao ORDER BY id)
  ) x;

  -- 2e. Sequências a renumerar:
  --     - as que têm linha sem boot_id ou sem amostra (firmware sem cartão: nunca estiveram no cartão);
  --     - nas chaves repetidas (o mesmo boot_id reaproveitado por outro boot físico, como na troca do
  --       cartão por um vazio), todas MENOS a mais recente: ela continua no cartão e mantém o boot_id
  --       original, para a sincronização enxergá-la e o ESP32 não reenviar o que já está na base.
  CREATE TEMP TABLE mig_seq ON COMMIT DROP AS
  SELECT b.device_id, b.sensor_id, b.tipo_medicao, b.sequencia,
         MIN(t.boot_id) AS boot_id, MAX(t.id) AS ultimo_id,
         bool_or(COALESCE(t.boot_id, 0) = 0 OR t.amostra IS NULL) AS sem_boot,
         bool_or(r.repetidas > 1) AS colide
  FROM mig_boots b
  JOIN public.telemetry t ON t.id = b.id
  JOIN (SELECT id, COUNT(*) OVER (PARTITION BY device_id, sensor_id, tipo_medicao, boot_id, amostra) AS repetidas
          FROM public.telemetry) r ON r.id = b.id
  GROUP BY b.device_id, b.sensor_id, b.tipo_medicao, b.sequencia;

  CREATE TEMP TABLE mig_renumerar ON COMMIT DROP AS
  SELECT b.id, b.sequencia
  FROM mig_boots b
  JOIN (
    SELECT s.device_id, s.sensor_id, s.tipo_medicao, s.sequencia
    FROM (SELECT s0.*, ROW_NUMBER() OVER (PARTITION BY s0.device_id, s0.sensor_id, s0.tipo_medicao, s0.boot_id, s0.colide
                                          ORDER BY s0.ultimo_id DESC) AS da_mais_nova
            FROM mig_seq s0) s
    WHERE s.sem_boot OR (s.colide AND s.da_mais_nova > 1)
  ) alvo ON alvo.device_id = b.device_id AND alvo.sensor_id = b.sensor_id
        AND alvo.tipo_medicao = b.tipo_medicao AND alvo.sequencia = b.sequencia;

  INSERT INTO public.telemetry_migracao_sd (telemetry_id, acao, boot_id_original, amostra_original)
  SELECT t.id, 'renumerada', t.boot_id, t.amostra
  FROM public.telemetry t JOIN mig_renumerar r ON r.id = t.id
  ON CONFLICT (telemetry_id) DO NOTHING;

  -- boot_id negativo por sequência (único dentro do sensor e da medição); amostra nula vira -id
  -- (única e fora da faixa do firmware).
  UPDATE public.telemetry t
     SET boot_id = -r.sequencia::INTEGER,
         amostra = COALESCE(t.amostra, -t.id)
    FROM mig_renumerar r
   WHERE r.id = t.id;
  GET DIAGNOSTICS n = ROW_COUNT;
  RAISE NOTICE '2e: % linha(s) com boot_id renumerado', n;

  -- 2f. Chave única nova. Se ainda houver chave repetida, o bloco inteiro é desfeito e nada muda.
  SELECT COUNT(*) INTO n FROM (
    SELECT 1 FROM public.telemetry
    GROUP BY device_id, sensor_id, amostra, boot_id, tipo_medicao HAVING COUNT(*) > 1) d;
  IF n > 0 THEN
    RAISE EXCEPTION 'Ainda há % chave(s) repetida(s) depois da renumeração: nada foi alterado. Rode o passo 1b e confira os boots desses dispositivos.', n;
  END IF;

  ALTER TABLE public.telemetry ALTER COLUMN amostra SET NOT NULL;
  ALTER TABLE public.telemetry ALTER COLUMN boot_id SET NOT NULL;
  ALTER TABLE public.telemetry DROP CONSTRAINT IF EXISTS uq_telemetry_dedup;
  -- A ordem das colunas também serve de índice para a sincronização por sensor (telemetria_sync).
  ALTER TABLE public.telemetry ADD CONSTRAINT uq_telemetry_dedup
    UNIQUE (device_id, sensor_id, amostra, boot_id, tipo_medicao);

  -- 2g. Índices da reconstrução da hora. Parciais: o histórico 'legado' não entra (economiza espaço
  --     no plano gratuito).
  CREATE INDEX IF NOT EXISTS idx_telemetry_device_boot ON public.telemetry (device_id, boot_id, uptime_s)
      WHERE hora_origem <> 'legado';
  CREATE INDEX IF NOT EXISTS idx_telemetry_sem_hora ON public.telemetry (device_id, boot_id)
      WHERE hora_origem = 'recepcao' AND uptime_s IS NOT NULL;

  -- 2h. Motivo do reinício de cada boot (linha motivo_reinicio do cartão), usado na reconstrução.
  CREATE TABLE IF NOT EXISTS public.device_boots (
      device_id UUID NOT NULL REFERENCES public.devices(id) ON DELETE CASCADE,
      boot_id INTEGER NOT NULL,
      motivo SMALLINT NOT NULL,
      recebido_em TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
      PRIMARY KEY (device_id, boot_id)
  );
  ALTER TABLE public.device_boots ENABLE ROW LEVEL SECURITY;

  -- 2i. Tópico MQTT de cada dispositivo: o backend só aceita mensagens de um device_id vindas do
  --     tópico dele (um cliente do broker não se passa por outro).
  ALTER TABLE public.devices ADD COLUMN IF NOT EXISTS topico_mqtt VARCHAR(120);
  UPDATE public.devices SET topico_mqtt = 'jll/predio-01/bancada-01'
   WHERE device_code = 'esp32-bancada-01' AND topico_mqtt IS NULL;

  RAISE NOTICE 'Passo 2 concluído: rode o passo 3 (funções).';
END
$migracao$;


-- ==============================================================================
-- PASSO 3. Funções chamadas pelo backend (services/syncService.js e services/horaService.js)
-- ==============================================================================

-- Sincronização do envio a partir do cartão ({base}/sync/pedido e {base}/sync/resposta): maior
-- boot_id já usado pelo dispositivo e, por sensor, a maior amostra gravada e até p_max_faltam
-- intervalos ausentes nas últimas p_janela amostras (17.280 = 48 h a 10 s), do mais antigo para
-- o mais novo. p_apos (opcional, por sensor_id) descarta os intervalos que terminam até essa
-- amostra: são os que o dispositivo já tentou e não tem no cartão.
-- Só contam as linhas com boot_id > 0 (as do cartão); os boot_id negativos da migração ficam fora.
-- Os sensores são listados saltando pelo índice da chave única, sem varrer a tabela.
CREATE OR REPLACE FUNCTION public.telemetria_sync(
    p_device UUID,
    p_janela BIGINT DEFAULT 17280,
    p_max_faltam INTEGER DEFAULT 5,
    p_apos JSONB DEFAULT '{}'::jsonb
) RETURNS JSONB
LANGUAGE sql STABLE
SET search_path = public
AS $$
    WITH RECURSIVE s AS (
        (SELECT sensor_id FROM public.telemetry WHERE device_id = p_device ORDER BY sensor_id LIMIT 1)
        UNION ALL
        SELECT (SELECT t.sensor_id FROM public.telemetry t
                 WHERE t.device_id = p_device AND t.sensor_id > s.sensor_id
                 ORDER BY t.sensor_id LIMIT 1)
        FROM s WHERE s.sensor_id IS NOT NULL
    ), u AS (
        SELECT s.sensor_id, m.ultima
        FROM s CROSS JOIN LATERAL (
            SELECT t.amostra AS ultima FROM public.telemetry t
             WHERE t.device_id = p_device AND t.sensor_id = s.sensor_id AND t.boot_id > 0
             ORDER BY t.amostra DESC LIMIT 1) m
        WHERE s.sensor_id IS NOT NULL
    ), a AS (
        SELECT DISTINCT t.sensor_id, t.amostra
        FROM u JOIN public.telemetry t
          ON t.device_id = p_device AND t.sensor_id = u.sensor_id
         AND t.amostra > u.ultima - p_janela AND t.boot_id > 0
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
        -- O maior boot_id já usado, na telemetria ou no registro de boots: um dispositivo que
        -- perdeu o cartão continua a partir dele e não reaproveita um número.
        'boot_id', GREATEST(
            COALESCE((SELECT MAX(boot_id) FROM public.telemetry WHERE device_id = p_device), 0),
            COALESCE((SELECT MAX(boot_id) FROM public.device_boots WHERE device_id = p_device), 0)),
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

-- Reconstrução da hora das leituras gravadas sem hora (hora_origem = 'recepcao'). Cada boot com
-- uma leitura de hora do dispositivo tem início conhecido (recorded_at - uptime_s); as demais
-- linhas desse boot recebem início + uptime_s. Boots sem hora são encaixados pelos vizinhos:
-- - reinício curto (software, panic ou watchdog, códigos 3 a 7 de device_boots.motivo): o boot
--   começa logo depois do fim do anterior, e a hora é 'reconstruida' (erro menor que um ciclo);
-- - corte de energia ou motivo desconhecido: o boot é encaixado logo depois do fim do boot
--   anterior conhecido, sem passar do início do seguinte, e a hora é 'estimada'.
-- Boots sem hora só são encaixados quando um boot posterior já tem hora. Linhas atrasadas de um boot
-- mudam o fim dele; por isso a gravação recalcula todos os boots da janela, e só reescreve as
-- linhas cuja hora mudou. Linhas 'legado' (anteriores à migração) e boot_id negativo ficam fora.
-- Retorna atualizadas, restam e os dias BRT cujos fechamentos precisam ser recalculados.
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
    v_dias DATE[] := '{}';
    v_dias_boot DATE[];
    ids INTEGER[] := '{}';
    maxup BIGINT[] := '{}';
    inicio TIMESTAMPTZ[] := '{}';
    qual TEXT[] := '{}';
    curto BOOLEAN[] := '{}';
    n INTEGER := 0;
    i INTEGER;
    j INTEGER;
BEGIN
    SELECT MIN(boot_id) INTO v_min FROM public.telemetry
     WHERE device_id = p_device AND hora_origem = 'recepcao' AND uptime_s IS NOT NULL AND boot_id >= 0;
    IF v_min IS NULL THEN
        RETURN jsonb_build_object('atualizadas', 0, 'restam', 0, 'dias_afetados', '[]'::jsonb);
    END IF;

    -- Ponto de partida: o último boot com hora antes do primeiro boot pendente.
    SELECT MAX(boot_id) INTO v_id FROM public.telemetry
     WHERE device_id = p_device AND boot_id < v_min AND boot_id >= 0 AND hora_origem = 'dispositivo';
    v_id := COALESCE(v_id, v_min);

    -- Resumo de cada boot daí em diante, saltando de boot em boot pelo índice.
    WHILE v_id IS NOT NULL LOOP
        n := n + 1;
        ids[n] := v_id;
        SELECT t.uptime_s INTO v_up FROM public.telemetry t
         WHERE t.device_id = p_device AND t.boot_id = v_id AND t.uptime_s IS NOT NULL
           AND t.hora_origem <> 'legado'
         ORDER BY t.uptime_s DESC LIMIT 1;
        maxup[n] := COALESCE(v_up, 0);
        SELECT t.recorded_at - t.uptime_s * INTERVAL '1 second' INTO v_ini FROM public.telemetry t
         WHERE t.device_id = p_device AND t.boot_id = v_id AND t.uptime_s IS NOT NULL
           AND t.hora_origem = 'dispositivo'
         ORDER BY t.uptime_s DESC LIMIT 1;
        inicio[n] := v_ini;
        qual[n] := CASE WHEN v_ini IS NULL THEN NULL ELSE 'reconstruida' END;
        v_mot := NULL;
        SELECT b.motivo INTO v_mot FROM public.device_boots b
         WHERE b.device_id = p_device AND b.boot_id = v_id;
        curto[n] := COALESCE(v_mot BETWEEN 3 AND 7, false);
        SELECT MIN(boot_id) INTO v_id FROM public.telemetry
         WHERE device_id = p_device AND boot_id > ids[n] AND hora_origem <> 'legado';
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

    -- 3. Grava a hora das linhas sem hora do dispositivo em todos os boots com início conhecido
    --    (um boot já reconstruído muda quando chegam linhas atrasadas do anterior). Só reescreve
    --    as linhas cuja hora ou qualidade mudou.
    FOR i IN 1..n LOOP
        CONTINUE WHEN inicio[i] IS NULL;
        WITH alteradas AS (
            UPDATE public.telemetry t
               SET recorded_at = inicio[i] + t.uptime_s * INTERVAL '1 second',
                   hora_origem = qual[i],
                   hora_valida = (qual[i] = 'reconstruida')
             WHERE t.device_id = p_device AND t.boot_id = ids[i]
               AND t.hora_origem IN ('recepcao', 'reconstruida', 'estimada') AND t.uptime_s IS NOT NULL
               AND (t.recorded_at IS DISTINCT FROM inicio[i] + t.uptime_s * INTERVAL '1 second'
                    OR t.hora_origem IS DISTINCT FROM qual[i])
            RETURNING (t.recorded_at AT TIME ZONE 'America/Sao_Paulo')::DATE AS dia
        )
        SELECT COUNT(*), array_agg(DISTINCT dia) INTO v_linhas, v_dias_boot FROM alteradas;
        v_atualizadas := v_atualizadas + v_linhas;
        v_dias := v_dias || COALESCE(v_dias_boot, '{}'::DATE[]);
    END LOOP;

    SELECT COUNT(*) INTO v_restam FROM public.telemetry
     WHERE device_id = p_device AND hora_origem = 'recepcao' AND uptime_s IS NOT NULL AND boot_id >= 0;
    RETURN jsonb_build_object(
        'atualizadas', v_atualizadas,
        'restam', v_restam,
        'dias_afetados', to_jsonb(ARRAY(SELECT DISTINCT d FROM unnest(v_dias) d ORDER BY d))
    );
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
     WHERE hora_origem = 'recepcao' AND uptime_s IS NOT NULL AND boot_id >= 0;
$$;
REVOKE ALL ON FUNCTION public.telemetria_dispositivos_sem_hora() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.telemetria_dispositivos_sem_hora() TO service_role;


-- ==============================================================================
-- PASSO 4. Conferência depois da migração
-- ==============================================================================
-- Leituras por origem da hora (logo depois da migração: só 'legado').
SELECT hora_origem, COUNT(*) FROM public.telemetry GROUP BY hora_origem ORDER BY 1;
-- O que a migração apagou e renumerou.
SELECT acao, COUNT(*) FROM public.telemetry_migracao_sd GROUP BY acao;
-- Estado da sincronização da bancada: {"boot_id": ..., "sensores": {...}}.
SELECT public.telemetria_sync((SELECT id FROM public.devices WHERE device_code = 'esp32-bancada-01'));


-- ==============================================================================
-- PASSO 5. Desfazer (só se precisar; pare o backend antes e volte o backend anterior depois)
-- ==============================================================================
-- BEGIN;
-- LOCK TABLE public.telemetry IN EXCLUSIVE MODE;
-- DROP FUNCTION IF EXISTS public.telemetria_sync(UUID, BIGINT, INTEGER, JSONB);
-- DROP FUNCTION IF EXISTS public.telemetria_reconstroi_horas(UUID);
-- DROP FUNCTION IF EXISTS public.telemetria_dispositivos_sem_hora();
-- ALTER TABLE public.telemetry DROP CONSTRAINT IF EXISTS uq_telemetry_dedup;
-- ALTER TABLE public.telemetry ALTER COLUMN amostra DROP NOT NULL;
-- ALTER TABLE public.telemetry ALTER COLUMN boot_id DROP NOT NULL;
-- UPDATE public.telemetry t SET boot_id = m.boot_id_original, amostra = m.amostra_original
--   FROM public.telemetry_migracao_sd m WHERE m.telemetry_id = t.id AND m.acao = 'renumerada';
-- INSERT INTO public.telemetry
--   SELECT (jsonb_populate_record(NULL::public.telemetry, m.linha || '{"hora_origem":"legado"}')).*
--   FROM public.telemetry_migracao_sd m WHERE m.acao = 'apagada';
-- UPDATE public.alerts al SET telemetry_id = m.telemetry_id
--   FROM public.telemetry_migracao_sd m WHERE m.acao = 'apagada' AND al.id = ANY (m.alertas);
-- ALTER TABLE public.telemetry ADD CONSTRAINT uq_telemetry_dedup
--   UNIQUE NULLS NOT DISTINCT (device_id, sensor_id, tipo_medicao, recorded_at, boot_id, amostra);
-- DROP INDEX IF EXISTS public.idx_telemetry_device_boot;
-- DROP INDEX IF EXISTS public.idx_telemetry_sem_hora;
-- ALTER TABLE public.telemetry DROP CONSTRAINT IF EXISTS ck_telemetry_hora_origem;
-- ALTER TABLE public.telemetry DROP COLUMN IF EXISTS hora_origem;
-- DROP TABLE IF EXISTS public.device_boots;
-- ALTER TABLE public.devices DROP COLUMN IF EXISTS topico_mqtt;
-- DROP TABLE IF EXISTS public.telemetry_migracao_sd;
-- COMMIT;
