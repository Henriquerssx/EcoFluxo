-- ==============================================================================
-- PROJETO: EcoFluxo - HydroVolt (Parceria JLL)
-- MIGRAÇÃO: VERIFICAÇÃO EM 2 ETAPAS (2FA / MFA VIA TOTP + CÓDIGOS DE RECUPERAÇÃO)
-- Conformidade: RF01, RNF04, RNF06 e RNF07 (Card #206)
-- ==============================================================================
-- Como aplicar no Supabase (SQL Editor):
--   Execute este script inteiro uma vez (100% idempotente).
--   A tabela public.user_mfa armazena apenas o segredo TOTP cifrado em AES-256-GCM
--   (nunca em texto plano) e hashes SHA-256 com salt dos 8 códigos de recuperação.
--   O Row Level Security (RLS) bloqueia qualquer leitura/escrita por anon ou
--   authenticated: apenas o backend (service_role) acessa esta tabela e as funções
--   atômicas de consumo de uso único (consumir_totp_mfa e consumir_backup_mfa).
-- ==============================================================================

CREATE TABLE IF NOT EXISTS public.user_mfa (
    user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    totp_secret_enc TEXT NOT NULL,                      -- AES-256-GCM (v1:<iv>:<tag>:<cipher>)
    backup_hashes JSONB NOT NULL DEFAULT '[]'::jsonb,   -- Hashes de uso único dos 8 códigos de recuperação
    enabled BOOLEAN NOT NULL DEFAULT false,
    last_totp_step BIGINT,                              -- Último passo de 30 s validado (anti-replay)
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- Ativação obrigatória de RLS (RNF06-e): sem políticas para anon nem authenticated.
ALTER TABLE public.user_mfa ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Gestão de 2FA exclusiva do servidor" ON public.user_mfa;
CREATE POLICY "Gestão de 2FA exclusiva do servidor"
    ON public.user_mfa FOR ALL TO service_role
    USING (true)
    WITH CHECK (true);

-- Consumo atômico de código TOTP (anti-replay sob requisições simultâneas):
-- o UPDATE condicional bloqueia a linha no PostgreSQL e reavalia last_totp_step < p_passo,
-- garantindo que apenas uma requisição conclua o login com o mesmo passo de 30 s.
CREATE OR REPLACE FUNCTION public.consumir_totp_mfa(
    p_user_id UUID,
    p_passo BIGINT,
    p_atualizado_em TIMESTAMPTZ DEFAULT timezone('utc'::text, now())
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    UPDATE public.user_mfa
       SET last_totp_step = p_passo,
           updated_at = COALESCE(p_atualizado_em, timezone('utc'::text, now()))
     WHERE user_id = p_user_id
       AND enabled = true
       AND (last_totp_step IS NULL OR last_totp_step < p_passo);
    RETURN FOUND;
END;
$$;

REVOKE ALL ON FUNCTION public.consumir_totp_mfa(UUID, BIGINT, TIMESTAMPTZ) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.consumir_totp_mfa(UUID, BIGINT, TIMESTAMPTZ) TO service_role;

-- Consumo atômico de código de recuperação de uso único:
-- SELECT ... FOR UPDATE serializa requisições concorrentes para o mesmo usuário na linha
-- public.user_mfa, removendo o hash exatamente uma vez e recusando tentativas simultâneas.
CREATE OR REPLACE FUNCTION public.consumir_backup_mfa(
    p_user_id UUID,
    p_hash TEXT,
    p_atualizado_em TIMESTAMPTZ DEFAULT timezone('utc'::text, now())
)
RETURNS TABLE (consumido BOOLEAN, codigos_restantes INTEGER)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_hashes JSONB;
    v_restantes JSONB;
BEGIN
    SELECT backup_hashes INTO v_hashes
      FROM public.user_mfa
     WHERE user_id = p_user_id
       AND enabled = true
       FOR UPDATE;

    IF NOT FOUND OR v_hashes IS NULL OR jsonb_typeof(v_hashes) <> 'array' THEN
        RETURN QUERY SELECT false, 0;
        RETURN;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM jsonb_array_elements_text(v_hashes) AS h WHERE h = p_hash) THEN
        RETURN QUERY SELECT false, jsonb_array_length(v_hashes);
        RETURN;
    END IF;

    SELECT COALESCE(jsonb_agg(elem ORDER BY ord), '[]'::jsonb) INTO v_restantes
      FROM jsonb_array_elements(v_hashes) WITH ORDINALITY AS t(elem, ord)
     WHERE elem #>> '{}' <> p_hash;

    UPDATE public.user_mfa
       SET backup_hashes = v_restantes,
           updated_at = COALESCE(p_atualizado_em, timezone('utc'::text, now()))
     WHERE user_id = p_user_id;

    RETURN QUERY SELECT true, jsonb_array_length(v_restantes);
END;
$$;

REVOKE ALL ON FUNCTION public.consumir_backup_mfa(UUID, TEXT, TIMESTAMPTZ) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.consumir_backup_mfa(UUID, TEXT, TIMESTAMPTZ) TO service_role;

COMMENT ON TABLE public.user_mfa IS
    'Fatores 2FA (TOTP cifrado em AES-256-GCM e códigos de recuperação em hash) com acesso exclusivo via service_role (RF01/RNF06).';
