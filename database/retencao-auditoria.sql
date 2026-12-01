-- ==============================================================================
-- PROJETO: EcoFluxo - HydroVolt (Parceria JLL)
-- RETENÇÃO E EXPURGO AUTOMATIZADO DE LOGS DE ACESSO (public.audit_logs)
-- Conformidade: RNF06 (critério f), LGPD (Seção 3.1.6.7) e Marco Civil (Art. 15)
-- ==============================================================================
-- Política legal:
--   - Os registros de conexão e acesso (public.audit_logs) devem ser mantidos
--     pelo prazo estrito de 6 meses (180 dias), conforme o Art. 15 da Lei
--     nº 12.965/2014 (Marco Civil da Internet).
--   - Registros com mais de 180 dias são descartados de forma definitiva e
--     automatizada, sem afetar telemetrias, ativos nem alertas.
--
-- Como aplicar no Supabase (SQL Editor):
--   1. Execute este script inteiro uma vez (100% idempotente).
--   2. Se a extensão pg_cron estiver habilitada no projeto, o agendamento diário
--      'expurgo_audit_logs_180d' (03:30 UTC / 00:30 BRT) é criado automaticamente.
--   3. Caso pg_cron não esteja ativo no plano, o backend executa o mesmo expurgo
--      diariamente via auditoriaService.iniciarRetencaoAuditoria() e a função
--      public.expurgar_audit_logs(180) também pode ser chamada via SQL/cron externo.
-- ==============================================================================

-- 1. Função segura de expurgo (recusa qualquer prazo inferior ao mínimo legal de 180 dias)
CREATE OR REPLACE FUNCTION public.expurgar_audit_logs(p_dias INTEGER DEFAULT 180)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_removidos INTEGER;
BEGIN
    IF p_dias IS NULL OR p_dias < 180 THEN
        RAISE EXCEPTION 'Prazo mínimo legal de retenção de public.audit_logs é de 180 dias (Marco Civil da Internet, Art. 15).';
    END IF;

    DELETE FROM public.audit_logs
    WHERE created_at < timezone('utc'::text, now()) - make_interval(days => p_dias);

    GET DIAGNOSTICS v_removidos = ROW_COUNT;
    RETURN v_removidos;
END;
$$;

-- Restringe execução: bloqueada para PUBLIC, anon e authenticated; permitida ao service_role
REVOKE ALL ON FUNCTION public.expurgar_audit_logs(INTEGER) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.expurgar_audit_logs(INTEGER) FROM anon;
REVOKE ALL ON FUNCTION public.expurgar_audit_logs(INTEGER) FROM authenticated;
GRANT EXECUTE ON FUNCTION public.expurgar_audit_logs(INTEGER) TO service_role;

-- 2. Agendamento diário via pg_cron (quando disponível no Supabase)
DO $agendamento$
DECLARE
    v_job_id BIGINT;
BEGIN
    IF EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'pg_cron') THEN
        SELECT jobid INTO v_job_id
        FROM cron.job
        WHERE jobname = 'expurgo_audit_logs_180d';

        IF v_job_id IS NOT NULL THEN
            PERFORM cron.unschedule(v_job_id);
        END IF;

        PERFORM cron.schedule(
            'expurgo_audit_logs_180d',
            '30 3 * * *',
            $cmd$SELECT public.expurgar_audit_logs(180);$cmd$
        );

        RAISE NOTICE 'Job pg_cron "expurgo_audit_logs_180d" agendado diariamente às 03:30 UTC (00:30 BRT).';
    ELSE
        RAISE NOTICE 'Extensão pg_cron não habilitada: use iniciarRetencaoAuditoria() no backend ou execute SELECT public.expurgar_audit_logs(180); via cron externo.';
    END IF;
END;
$agendamento$;

-- ==============================================================================
-- 3. Conferência e validação do critério (f) do RNF06 (consultas somente leitura)
-- ==============================================================================
-- Ver quantos registros de auditoria têm mais de 180 dias:
-- SELECT
--     count(*) AS total_audit_logs,
--     count(*) FILTER (WHERE created_at < timezone('utc'::text, now()) - interval '180 days') AS vencidos_180d,
--     min(created_at) AS registro_mais_antigo,
--     max(created_at) AS registro_mais_recente
-- FROM public.audit_logs;
--
-- Teste controlado do critério (f) do RNF06 (inserir registro > 180 dias e validar expurgo):
-- INSERT INTO public.audit_logs (ip_address, route, action, result, details, created_at)
-- VALUES ('127.0.0.1', 'TEST RNF06-f', 'RETENTION_TEST', 'SUCCESS', '{"origem":"teste-rnf06"}'::jsonb, timezone('utc'::text, now()) - interval '181 days');
-- SELECT public.expurgar_audit_logs(180) AS registros_expurgados;
