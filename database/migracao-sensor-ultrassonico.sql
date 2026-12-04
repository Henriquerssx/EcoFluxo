-- ==============================================================================
-- PROJETO: EcoFluxo - HydroVolt (Parceria JLL)
-- CAMADA DE ATUALIZAÇÃO PARA O SENSOR ULTRASSÔNICO TUF-2000M (#218)
-- Escolhas da gestão quando a plataforma não reconhece o sensor de água
-- ==============================================================================
-- Como funciona:
--   - Cada leitura de água é identificada no backend (models/sensoresAgua.js): pelo sensor_id
--     ('YF-S201' invasivo ou 'TUF-2000M' ultrassônico), pela escolha gravada nesta tabela ou pela
--     assinatura da leitura (medição exclusiva ou unidade nativa do sensor).
--   - Sem reconhecimento, a leitura é rejeitada no log, fica numa quarentena do backend e a plataforma
--     pergunta à gestão qual sensor está instalado. A resposta é gravada aqui (um registro por
--     dispositivo e sensor_id recebido) e as leituras da quarentena voltam para a gravação.
--   - A tabela telemetry não muda: as medições novas do TUF-2000M (velocidade_fluxo, qualidade_sinal)
--     usam as mesmas colunas (tipo_medicao, valor, unidade).
--
-- Como aplicar no Supabase (SQL Editor):
--   Execute este script inteiro uma vez (100% idempotente). Enquanto ele não for aplicado, o backend
--   mantém as escolhas na memória e avisa no log.
-- ==============================================================================

CREATE TABLE IF NOT EXISTS public.sensores_agua_escolhas (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    device_id UUID NOT NULL REFERENCES public.devices(id) ON DELETE CASCADE,
    sensor_id_recebido VARCHAR(50) NOT NULL,             -- sensor_id como o dispositivo publica
    perfil VARCHAR(20) NOT NULL,                         -- tratamento aplicado às leituras
    definido_por UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    definido_em TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    CONSTRAINT sensores_agua_escolhas_unq UNIQUE (device_id, sensor_id_recebido),
    CONSTRAINT sensores_agua_escolhas_perfil_chk CHECK (perfil IN ('YF-S201', 'TUF-2000M'))
);

-- Somente o backend (service_role, que ignora a RLS) lê e grava: sem políticas para anon/authenticated.
ALTER TABLE public.sensores_agua_escolhas ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.sensores_agua_escolhas FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON TABLE public.sensores_agua_escolhas TO service_role;

COMMENT ON TABLE public.sensores_agua_escolhas IS
    'Sensor de água informado pela gestão para um sensor_id não reconhecido (YF-S201 invasivo ou TUF-2000M ultrassônico, #218).';

-- ------------------------------------------------------------------------------
-- Consolidação das leituras de água por dispositivo, sensor e medição (exportação CSV/XLSX e telas):
-- leituras válidas e com falha, mínimo, média, máximo e soma das válidas, quantas ficaram abaixo da
-- qualidade de sinal mínima do TUF-2000M (60) e a última leitura válida. Uma consulta agregada no
-- banco, em vez de trazer milhares de leituras para o backend.
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.consolidar_agua(p_desde TIMESTAMPTZ, p_ate TIMESTAMPTZ DEFAULT NULL)
RETURNS TABLE (
    device_id UUID, sensor_id TEXT, tipo_medicao TEXT, unidade TEXT,
    validas BIGINT, falhas BIGINT,
    minimo DOUBLE PRECISION, media DOUBLE PRECISION, maximo DOUBLE PRECISION, soma DOUBLE PRECISION,
    abaixo_qualidade BIGINT, primeira_em TIMESTAMPTZ, ultima_em TIMESTAMPTZ, ultimo_valor DOUBLE PRECISION
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
    SELECT t.device_id, t.sensor_id::TEXT, t.tipo_medicao::TEXT, t.unidade::TEXT,
           count(*) FILTER (WHERE t.status = 'STATUS_NORMAL'),
           count(*) FILTER (WHERE t.status <> 'STATUS_NORMAL'),
           (min(t.valor) FILTER (WHERE t.status = 'STATUS_NORMAL'))::DOUBLE PRECISION,
           (avg(t.valor) FILTER (WHERE t.status = 'STATUS_NORMAL'))::DOUBLE PRECISION,
           (max(t.valor) FILTER (WHERE t.status = 'STATUS_NORMAL'))::DOUBLE PRECISION,
           (sum(t.valor) FILTER (WHERE t.status = 'STATUS_NORMAL'))::DOUBLE PRECISION,
           count(*) FILTER (WHERE t.status = 'STATUS_NORMAL' AND t.tipo_medicao = 'qualidade_sinal' AND t.valor < 60),
           min(t.recorded_at), max(t.recorded_at),
           ((array_agg(t.valor ORDER BY t.recorded_at DESC) FILTER (WHERE t.status = 'STATUS_NORMAL'))[1])::DOUBLE PRECISION
    FROM public.telemetry t
    WHERE t.recorded_at >= p_desde
      AND (p_ate IS NULL OR t.recorded_at < p_ate)
      AND t.tipo_medicao IN ('vazao_instantanea', 'velocidade_fluxo', 'qualidade_sinal', 'volume_periodo', 'volume_acumulado')
    GROUP BY t.device_id, t.sensor_id, t.tipo_medicao, t.unidade;
$$;

REVOKE ALL ON FUNCTION public.consolidar_agua(TIMESTAMPTZ, TIMESTAMPTZ) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.consolidar_agua(TIMESTAMPTZ, TIMESTAMPTZ) TO service_role;
