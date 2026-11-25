-- ==============================================================================
-- PROJETO: EcoFluxo - HydroVolt (Parceria JLL)
-- LIMPEZA MANUAL DA TELEMETRIA (rodar no SQL Editor do Supabase quando precisar)
-- ==============================================================================
-- O ESP32 publica 12 medições a cada 10 s: cerca de 4.300 linhas por hora ligado (~2 MB/h com os
-- índices). O plano gratuito do Supabase tem 500 MB no total. Este script apaga as leituras antigas
-- e mantém as dos últimos dias, que bastam para o painel (48 h) e para a Luna (até 24 h).
--
-- Como usar:
--   1. Rode o passo 1 para ver o tamanho do banco e quantas linhas seriam apagadas.
--   2. Ajuste o intervalo ('3 days') se quiser guardar mais ou menos dias, nos dois passos.
--   3. Descomente o passo 2 e rode só ele. Apagar é definitivo: exporte antes o que quiser guardar.
-- O DELETE fica comentado de propósito: rodar o arquivo inteiro só faz a conferência.
-- Os alertas (tabela alerts) não são apagados.
-- ==============================================================================

-- 1. Conferir antes de apagar
SELECT
    pg_size_pretty(pg_database_size(current_database())) AS tamanho_do_banco,
    pg_size_pretty(pg_total_relation_size('public.telemetry')) AS tamanho_da_telemetria,
    count(*) AS leituras_no_total,
    count(*) FILTER (WHERE recorded_at < now() - interval '3 days') AS leituras_que_serao_apagadas
FROM public.telemetry;

-- 2. Apagar as leituras com mais de 3 dias (descomente as duas linhas abaixo para rodar)
-- DELETE FROM public.telemetry
-- WHERE recorded_at < now() - interval '3 days';

-- Opcional: devolve ao banco o espaço das linhas apagadas. Rode sozinho, depois do passo 2
-- (o VACUUM não roda junto com outros comandos na mesma execução).
-- VACUUM (ANALYZE) public.telemetry;
