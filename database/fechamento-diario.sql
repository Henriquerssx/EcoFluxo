-- ==============================================================================
-- PROJETO: EcoFluxo - HydroVolt (Parceria JLL)
-- FECHAMENTO AUTOMÁTICO DO CONSUMO DE ONTEM (D-1): public.fechamentos_diarios
-- Relatórios gerenciais do gestor e do consultor(a) ESG prontos pela manhã
-- ==============================================================================
-- Como funciona:
--   - Todo dia às 00:05 (BRT) o backend (services/fechamentoService.js) soma a energia (kWh) e a água
--     (m³) de cada edifício no dia anterior, pela mesma regra do painel (diferença do acumulado entre
--     as fronteiras do dia, somente leituras válidas), e grava uma linha por dia e por edifício.
--   - Emissões (escopo 2) e custo estimado usam a referência do Inteli no código
--     (models/sustentabilidade.js, REFERENCIA_INTELI).
--   - A chave única (dia, edificio) torna o fechamento idempotente: fechar o mesmo dia de novo só
--     regrava a mesma linha (upsert). Ao ligar, o backend fecha os dias dos últimos 7 que faltarem.
--
-- Como aplicar no Supabase (SQL Editor):
--   Execute este script inteiro uma vez (100% idempotente). Enquanto ele não for aplicado, o backend
--   mantém os fechamentos na memória e avisa no log.
-- ==============================================================================

CREATE TABLE IF NOT EXISTS public.fechamentos_diarios (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    dia DATE NOT NULL,                                   -- dia civil em Brasília (00:00 a 24:00 BRT)
    edificio TEXT NOT NULL,                              -- locations.building_name
    energia_kwh NUMERIC(14, 4),                          -- NULL: nenhum medidor de energia com leitura válida
    agua_m3 NUMERIC(14, 4),                              -- NULL: nenhum medidor de água com leitura válida
    emissao_kg NUMERIC(14, 3),                           -- energia x fator de emissão (kg CO2e)
    custo_energia NUMERIC(14, 2),                        -- estimativa em R$ (tarifa de referência)
    custo_agua NUMERIC(14, 2),                           -- estimativa em R$ (água + esgoto)
    dispositivos INTEGER NOT NULL DEFAULT 0 CHECK (dispositivos >= 0),
    energia_completa BOOLEAN NOT NULL DEFAULT FALSE,     -- todos os medidores leram dentro do dia
    agua_completa BOOLEAN NOT NULL DEFAULT FALSE,
    fechado_em TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    CONSTRAINT fechamentos_diarios_dia_edificio_key UNIQUE (dia, edificio),
    CONSTRAINT fechamentos_diarios_valores_chk CHECK (
        (energia_kwh IS NULL OR energia_kwh >= 0) AND (agua_m3 IS NULL OR agua_m3 >= 0)
    )
);

CREATE INDEX IF NOT EXISTS fechamentos_diarios_dia_idx ON public.fechamentos_diarios (dia DESC);

-- Somente o backend (service_role, que ignora a RLS) lê e grava: sem políticas para anon/authenticated.
ALTER TABLE public.fechamentos_diarios ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.fechamentos_diarios FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON TABLE public.fechamentos_diarios TO service_role;

COMMENT ON TABLE public.fechamentos_diarios IS
    'Fechamento automático do consumo D-1 por edifício (00:05 BRT), base dos relatórios do gestor e do consultor ESG.';
