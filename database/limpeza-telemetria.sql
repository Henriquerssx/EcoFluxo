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
--   2. Ajuste o intervalo ('3 days') se quiser guardar mais ou menos dias, em todos os passos.
--   3. Descomente o passo 2 e rode só ele. Apagar é definitivo: exporte antes o que quiser guardar.
-- O DELETE fica comentado de propósito: rodar o arquivo inteiro só faz a conferência.
-- Os alertas (tabela alerts) não são apagados.
--
-- Cuidados com a sincronização do cartão microSD (migracao-envio-sd.sql):
--   - A sincronização procura lacunas nas últimas 17.280 amostras de cada sensor (48 h a 10 s).
--     Como a bancada fica ligada de forma intermitente, essas amostras podem cobrir semanas. Apagar
--     uma leitura dentro dessa janela abre uma lacuna, e o ESP32 reenviaria do cartão o que acabou
--     de ser apagado. Por isso a limpeza só apaga leituras do cartão (boot_id > 0) que já saíram da
--     janela. Leituras antigas sem cartão (boot_id <= 0, renumeradas pela migração) não voltam do
--     cartão e são apagadas só pela data.
--   - A última leitura de cada sensor nunca é apagada (fica sempre dentro da janela).
--   - O maior boot_id de cada dispositivo fica em device_boots: um ESP32 que perdeu o cartão
--     continua a numeração a partir dele e não reaproveita um número.
--   - A comparação do consultor (Comparar edifícios) usa 7, 30 ou 90 dias: com '3 days', os
--     períodos longos ficam só com o que sobrar. Aumente o intervalo se o espaço permitir.
-- ==============================================================================

-- 1. Conferir antes de apagar (não altera nada)
WITH ultima AS (
    SELECT device_id, sensor_id, MAX(amostra) AS ultima
    FROM public.telemetry WHERE boot_id > 0 GROUP BY device_id, sensor_id
)
SELECT
    pg_size_pretty(pg_database_size(current_database())) AS tamanho_do_banco,
    pg_size_pretty(pg_total_relation_size('public.telemetry')) AS tamanho_da_telemetria,
    count(*) AS leituras_no_total,
    count(*) FILTER (WHERE t.recorded_at < now() - interval '3 days') AS mais_antigas_que_3_dias,
    count(*) FILTER (WHERE t.recorded_at < now() - interval '3 days'
                       AND (t.boot_id <= 0 OR t.amostra <= u.ultima - 17280)) AS serao_apagadas,
    (SELECT count(*) FROM public.device_boots WHERE recebido_em < now() - interval '3 days') AS boots_antigos
FROM public.telemetry t
LEFT JOIN ultima u ON u.device_id = t.device_id AND u.sensor_id = t.sensor_id;

-- 2. Apagar: UM comando só (selecione e rode o bloco DO inteiro, do "DO $limpeza$" ao "$limpeza$;").
--    Ele roda numa transação própria: se der erro, nada é apagado. Descomente para rodar.
-- DO $limpeza$
-- DECLARE n BIGINT;
-- BEGIN
--   -- 2a. Leituras com mais de 3 dias que já saíram da janela da sincronização (ou sem cartão).
--   DELETE FROM public.telemetry t
--   USING (SELECT device_id, sensor_id, MAX(amostra) AS ultima
--            FROM public.telemetry WHERE boot_id > 0 GROUP BY device_id, sensor_id) u
--   WHERE t.recorded_at < now() - interval '3 days'
--     AND u.device_id = t.device_id AND u.sensor_id = t.sensor_id
--     AND (t.boot_id <= 0 OR t.amostra <= u.ultima - 17280);
--   GET DIAGNOSTICS n = ROW_COUNT;
--   -- Sensores só com leituras sem cartão (sem linha com boot_id > 0) também saem pela data.
--   DELETE FROM public.telemetry t
--   WHERE t.recorded_at < now() - interval '3 days' AND t.boot_id <= 0
--     AND NOT EXISTS (SELECT 1 FROM public.telemetry x
--                      WHERE x.device_id = t.device_id AND x.sensor_id = t.sensor_id AND x.boot_id > 0);
--   RAISE NOTICE 'Leituras apagadas: %', n;
--   -- 2b. Motivos de reinício antigos, menos o maior boot_id de cada dispositivo.
--   DELETE FROM public.device_boots b
--   WHERE b.recebido_em < now() - interval '3 days'
--     AND b.boot_id < (SELECT MAX(x.boot_id) FROM public.device_boots x WHERE x.device_id = b.device_id);
--   -- 2c. Registro da migração do cartão das linhas que já não existem (só em banco migrado).
--   IF to_regclass('public.telemetry_migracao_sd') IS NOT NULL THEN
--     DELETE FROM public.telemetry_migracao_sd m
--     WHERE m.acao = 'renumerada' AND NOT EXISTS (SELECT 1 FROM public.telemetry t WHERE t.id = m.telemetry_id);
--   END IF;
-- END
-- $limpeza$;

-- Opcional: devolve ao banco o espaço das linhas apagadas. Rode sozinho, depois do passo 2
-- (o VACUUM não roda junto com outros comandos na mesma execução).
-- VACUUM (ANALYZE) public.telemetry;
