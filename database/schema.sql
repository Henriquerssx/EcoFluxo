-- ==============================================================================
-- PROJETO: EcoFluxo - HydroVolt (Parceria JLL)
-- SISTEMA DE MONITORAMENTO HÍDRICO E PREDIÇÃO DE ANOMALIAS
-- Script de Criação do Banco de Dados - Supabase (PostgreSQL)
-- Versão 100% Idempotente (pode ser executado várias vezes sem erro)
-- ==============================================================================

-- 1. Habilitar extensões necessárias
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 2. Criação segura de Tipos ENUM (não quebra se já existirem)
DO $$ BEGIN
    CREATE TYPE user_role AS ENUM ('property_manager', 'facilities_supervisor', 'field_technician', 'admin');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE device_status AS ENUM ('OPERACIONAL', 'FALHA_CABO_ROMPIDO', 'FALHA_CURTO_CIRCUITO', 'FALHA_I2C_LCD', 'OFFLINE');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE alert_severity AS ENUM ('BAIXA', 'MEDIA_PREDITIVA', 'ALTA', 'CRITICA');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE alert_status AS ENUM ('PENDENTE', 'EM_ANALISE', 'RESOLVIDO', 'FALSO_POSITIVO');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- 3. Tabela de Perfis de Usuário (Integrada ao Supabase Auth)
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    full_name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    role user_role NOT NULL DEFAULT 'field_technician',
    phone TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 4. Tabela de Localidades / Setores Prediais (JLL)
CREATE TABLE IF NOT EXISTS public.locations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,                  -- Ex: 'Torre A - Barrilete Superior'
    building_name TEXT NOT NULL,         -- Ex: 'Edifício Corporativo JLL Faria Lima'
    floor_sector TEXT,                   -- Ex: 'Subsolo 2' ou 'Cobertura - Barrilete'
    description TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 5. Tabela de Dispositivos IoT (Nós Sensores ESP32)
CREATE TABLE IF NOT EXISTS public.devices (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    device_code VARCHAR(50) UNIQUE NOT NULL, -- Identificador único (ex: 'ECO-ESP32-001')
    location_id UUID REFERENCES public.locations(id) ON DELETE SET NULL,
    status device_status NOT NULL DEFAULT 'OPERACIONAL',
    mac_address VARCHAR(17),
    firmware_version VARCHAR(20) DEFAULT 'v2.0',
    ip_address VARCHAR(45),
    last_ping TIMESTAMPTZ,
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 6. Tabela de Séries Temporais de Telemetria (Pressão e Vazão)
CREATE TABLE IF NOT EXISTS public.telemetry (
    id BIGSERIAL PRIMARY KEY,
    device_id UUID NOT NULL REFERENCES public.devices(id) ON DELETE CASCADE,
    pressure_bar NUMERIC(5, 2) NOT NULL,            -- Pressão em bar (0.0 a 10.0 bar)
    flow_rate_lmin NUMERIC(6, 2) DEFAULT 0.0,        -- Vazão em L/min (Sensor YF-S201)
    accumulated_volume_m3 NUMERIC(10, 4) DEFAULT 0.0, -- Volume acumulado em m³
    adc_raw_value INTEGER,                          -- Leitura bruta ADC (0 a 4095)
    hardware_status device_status NOT NULL DEFAULT 'OPERACIONAL',
    recorded_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- Índices otimizados para dashboards
CREATE INDEX IF NOT EXISTS idx_telemetry_device_time ON public.telemetry (device_id, recorded_at DESC);
CREATE INDEX IF NOT EXISTS idx_telemetry_recorded_at ON public.telemetry (recorded_at DESC);

-- 7. Tabela de Alertas e Incidentes Hidráulicos / Hardware (CT-NEG-003 e CT-HW-023)
CREATE TABLE IF NOT EXISTS public.alerts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    device_id UUID NOT NULL REFERENCES public.devices(id) ON DELETE CASCADE,
    severity alert_severity NOT NULL,
    title VARCHAR(150) NOT NULL,          -- Ex: 'Queda Gradual de Pressão (Microvazamento Noturno)'
    message TEXT NOT NULL,
    code VARCHAR(50),                     -- Ex: 'MICROVAZAMENTO_PREDITIVO', 'CABO_ROMPIDO_OU_PINO_FLUTUANTE'
    status alert_status NOT NULL DEFAULT 'PENDENTE',
    acknowledged_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    acknowledged_at TIMESTAMPTZ,
    resolved_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_alerts_status ON public.alerts (status, severity);

-- 8. Tabela de Auditoria e Acessos (Marco Civil da Internet Art. 15 e LGPD)
CREATE TABLE IF NOT EXISTS public.audit_logs (
    id BIGSERIAL PRIMARY KEY,
    user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    ip_address VARCHAR(45) NOT NULL,
    user_agent TEXT,
    action TEXT NOT NULL,
    details JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at ON public.audit_logs (created_at DESC);

-- 9. Ativação de Row Level Security (RLS)
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.locations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.devices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.telemetry ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.alerts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- 10. Políticas de Segurança (com DROP prévio para evitar conflito de repetição)
DROP POLICY IF EXISTS "Permitir leitura de profiles para autenticados" ON public.profiles;
CREATE POLICY "Permitir leitura de profiles para autenticados" 
    ON public.profiles FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "Permitir update do próprio perfil" ON public.profiles;
CREATE POLICY "Permitir update do próprio perfil" 
    ON public.profiles FOR UPDATE TO authenticated USING (auth.uid() = id);

DROP POLICY IF EXISTS "Permitir leitura de locais para autenticados" ON public.locations;
DROP POLICY IF EXISTS "Permitir leitura de locais pública" ON public.locations;
CREATE POLICY "Permitir leitura de locais pública" 
    ON public.locations FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "Permitir leitura de dispositivos para autenticados" ON public.devices;
DROP POLICY IF EXISTS "Permitir leitura de dispositivos pública" ON public.devices;
CREATE POLICY "Permitir leitura de dispositivos pública" 
    ON public.devices FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "Permitir leitura de telemetrias para autenticados" ON public.telemetry;
DROP POLICY IF EXISTS "Permitir leitura de telemetrias pública" ON public.telemetry;
CREATE POLICY "Permitir leitura de telemetrias pública" 
    ON public.telemetry FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "Permitir inserção de telemetrias autenticadas/service_role" ON public.telemetry;
CREATE POLICY "Permitir inserção de telemetrias autenticadas/service_role" 
    ON public.telemetry FOR INSERT TO authenticated, service_role WITH CHECK (true);

DROP POLICY IF EXISTS "Permitir leitura de alertas para autenticados" ON public.alerts;
DROP POLICY IF EXISTS "Permitir leitura de alertas pública" ON public.alerts;
CREATE POLICY "Permitir leitura de alertas pública" 
    ON public.alerts FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "Permitir atualização de status de alertas para autenticados" ON public.alerts;
CREATE POLICY "Permitir atualização de status de alertas para autenticados" 
    ON public.alerts FOR UPDATE TO authenticated USING (true);
