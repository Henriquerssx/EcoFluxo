-- ==============================================================================
-- PROJETO: EcoFluxo - HydroVolt (Parceria JLL)
-- MIGRAÇÃO: IDENTIDADE FEDERADA GOOGLE OAUTH / OIDC (sub estável em public.profiles)
-- Conformidade: RF01, RNF06 (OIDC Core 1.0 §5.7 — vinculação pelo sub imutável)
-- ==============================================================================
-- Como aplicar no Supabase (SQL Editor):
--   Execute este script inteiro uma vez (100% idempotente).
--   1. Adiciona as colunas google_sub e google_linked_at em public.profiles.
--   2. Garante unicidade de google_sub (evita que duas contas compartilhem a mesma
--      identidade Google) e unicidade case-insensitive de e-mail em public.profiles.
--   3. Protege google_sub e google_linked_at contra alteração direta por clientes
--      authenticated/anon (somente service_role/backend vincula a conta após validar
--      o ID Token RS256 com email_verified = true).
-- ==============================================================================

ALTER TABLE public.profiles
    ADD COLUMN IF NOT EXISTS google_sub TEXT,
    ADD COLUMN IF NOT EXISTS google_linked_at TIMESTAMPTZ;

-- Cada identificador imutável (sub) do Google só pode estar vinculado a um único perfil.
CREATE UNIQUE INDEX IF NOT EXISTS uq_profiles_google_sub
    ON public.profiles (google_sub)
    WHERE google_sub IS NOT NULL;

-- Impede contas duplicadas diferindo apenas por maiúsculas/minúsculas no e-mail.
CREATE UNIQUE INDEX IF NOT EXISTS uq_profiles_email_lower
    ON public.profiles (lower(email));

-- Somente o backend (service_role) ou DBA pode alterar google_sub / google_linked_at.
CREATE OR REPLACE FUNCTION public.protect_profile_google_identity()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
    IF (NEW.google_sub IS DISTINCT FROM OLD.google_sub
        OR NEW.google_linked_at IS DISTINCT FROM OLD.google_linked_at)
       AND COALESCE(auth.role(), '') <> 'service_role'
       AND current_user NOT IN ('postgres', 'supabase_admin') THEN
        RAISE EXCEPTION 'Alteração da identidade Google permitida apenas pelo backend (service_role).'
            USING ERRCODE = '42501';
    END IF;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_profiles_protect_google_identity ON public.profiles;
CREATE TRIGGER trg_profiles_protect_google_identity
    BEFORE UPDATE ON public.profiles
    FOR EACH ROW EXECUTE FUNCTION public.protect_profile_google_identity();

COMMENT ON COLUMN public.profiles.google_sub IS
    'Identificador imutável (subject / sub) da conta Google vinculada via OIDC após validação de email_verified=true (RF01/RNF06).';
COMMENT ON COLUMN public.profiles.google_linked_at IS
    'Timestamp UTC da primeira vinculação bem-sucedida da conta Google ao perfil.';

-- Índice parcial para consulta rápida de revogações compartilhadas (LOGOUT / PASSWORD_RESET)
-- entre instâncias serverless (Vercel) em sessaoDoPedido().
CREATE INDEX IF NOT EXISTS idx_audit_logs_revogacao_usuario
    ON public.audit_logs (user_id, action, created_at DESC)
    WHERE action IN ('LOGOUT', 'PASSWORD_RESET') AND result = 'SUCCESS';
