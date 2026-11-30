-- ==============================================================================
-- PROJETO: EcoFluxo - HydroVolt (Parceria JLL)
-- PLATAFORMA IOT PARA GESTÃO INTEGRADA DE FACILITIES E SUSTENTABILIDADE (ESG)
-- Script de Criação do Banco de Dados - Supabase (PostgreSQL 15+)
-- Versão 1.1 - Idempotente em instâncias limpas ou reexecuções da v1.1
-- Nota de migração: instâncias que executaram a v1.0 (Card #130 inicial)
-- devem passar por reset ou migração prévia antes de aplicar esta versão.
-- ==============================================================================

-- 1. Habilitar extensões necessárias
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 2. Criação segura de Tipos ENUM alinhados ao IoTDoc (RF01, RF06, RF07, RF08)
DO $$ BEGIN
    CREATE TYPE user_role AS ENUM (
        'maintenance_technician',     -- Técnico de Manutenção (Operacional)
        'facilities_coordinator',     -- Coordenador de Facilities (Tático)
        'sustainability_consultant'   -- Consultor de Sustentabilidade (Estratégico)
    );
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE asset_status AS ENUM (
        'Normal',
        'Atenção',
        'Crítico',
        'Desconectado'
    );
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE asset_specialty AS ENUM (
        'eletrica',
        'climatizacao',
        'hidraulica',
        'manutencao_geral'
    );
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE telemetry_status AS ENUM (
        'STATUS_NORMAL',
        'STATUS_SENSOR_FAULT'
    );
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE alert_severity AS ENUM (
        'Atenção',
        'Crítico'
    );
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE alert_status AS ENUM (
        'PENDENTE',
        'CONFIRMADO',
        'RESOLVIDO'
    );
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- 3. Função utilitária para atualização automática de updated_at
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
    NEW.updated_at = timezone('utc'::text, now());
    RETURN NEW;
END;
$$;

-- 4. Tabela de Perfis de Usuário (Integrada ao Supabase Auth - RF01 e Quadro 3)
-- Nota: criação de perfis realizada administrativamente pelo backend via service_role.
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    full_name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    role user_role NOT NULL DEFAULT 'maintenance_technician',
    phone TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

DROP TRIGGER IF EXISTS trg_profiles_updated_at ON public.profiles;
CREATE TRIGGER trg_profiles_updated_at
    BEFORE UPDATE ON public.profiles
    FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Função auxiliar de segurança para consultar o perfil do usuário autenticado (RBAC / RLS)
CREATE OR REPLACE FUNCTION public.current_user_role()
RETURNS user_role
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT role FROM public.profiles WHERE id = auth.uid();
$$;

-- 5. Tabela de Localidades / Propriedades e Setores Prediais (RF02, RF12 e RN05)
CREATE TABLE IF NOT EXISTS public.locations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,                  -- Ambiente/setor (ex: 'Casa de Máquinas - 12º Pavimento')
    building_name TEXT NOT NULL,         -- Propriedade/edifício (ex: 'Edifício Corporativo JLL Faria Lima')
    block_sector TEXT,                   -- Bloco ou torre (ex: 'Torre Sul')
    floor_sector TEXT,                   -- Andar ou pavimento (ex: 'Subsolo 2', '12º Andar')
    area_m2 NUMERIC(10, 2) CHECK (area_m2 > 0),          -- Área útil construída (m²) para EUI e WUI (RF12 / RN05)
    occupants_count INTEGER CHECK (occupants_count >= 0), -- Média de colaboradores alocados para índice per capita (RF12 / RN05)
    description TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 6. Tabela de Ativos Prediais Monitorados (RF02, RF07 e RN03)
CREATE TABLE IF NOT EXISTS public.assets (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    asset_code VARCHAR(50) UNIQUE NOT NULL, -- Identificador único (asset_id, ex: 'HVAC-01', 'AGUA-01')
    name TEXT NOT NULL,                     -- Nome descritivo (ex: 'Chiller Central Carrier 01')
    asset_type VARCHAR(50) NOT NULL,        -- Tipo (ex: 'HVAC_CHILLER', 'BOMBA', 'QUADRO_ELETRICO', 'HIDROMETRO')
    specialty asset_specialty NOT NULL DEFAULT 'manutencao_geral',
    is_tier_1 BOOLEAN NOT NULL DEFAULT false,             -- Prioridade crítica máxima (RN03)
    operational_status asset_status NOT NULL DEFAULT 'Normal', -- Estado em tempo real (RF07)
    location_id UUID NOT NULL REFERENCES public.locations(id) ON DELETE RESTRICT,
    last_communication_at TIMESTAMPTZ,                    -- Heartbeat para transição Desconectado após 90 s (RF07)
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

DROP TRIGGER IF EXISTS trg_assets_updated_at ON public.assets;
CREATE TRIGGER trg_assets_updated_at
    BEFORE UPDATE ON public.assets
    FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE INDEX IF NOT EXISTS idx_assets_status_tier ON public.assets (is_tier_1 DESC, operational_status);

-- 7. Tabela de Limiares Operacionais Configuráveis por Tipo de Ativo (RF06, RF08 e RNF07)
CREATE TABLE IF NOT EXISTS public.asset_thresholds (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    location_id UUID REFERENCES public.locations(id) ON DELETE CASCADE,
    asset_type VARCHAR(50) NOT NULL,        -- Ex: 'HVAC_CHILLER', 'BOMBA', 'QUADRO_ELETRICO', 'HIDROMETRO'
    tipo_medicao VARCHAR(50) NOT NULL,      -- Ex: 'temperatura_carcaca', 'corrente_rms', 'vibracao', 'vazao_instantanea'
    unidade VARCHAR(20) NOT NULL,           -- Ex: 'C', 'A', 'g', 'L/min'
    min_physical_limit NUMERIC(12, 4),      -- Limite físico mínimo para validação STATUS_SENSOR_FAULT (RF06)
    max_physical_limit NUMERIC(12, 4),      -- Limite físico máximo para validação STATUS_SENSOR_FAULT (RF06)
    attention_threshold NUMERIC(12, 4),     -- Limiar de Atenção (ex: +10% nominal - RF08)
    critical_threshold NUMERIC(12, 4),      -- Limiar Crítico (ex: +15% nominal ou > 85 °C - RF08)
    ack_timeout_minutes INTEGER NOT NULL DEFAULT 30, -- Prazo para confirmação antes de elevar a Crítico (RF08)
    hysteresis_minutes INTEGER NOT NULL DEFAULT 60,  -- Janela de supressão de alertas repetidos (RF08)
    updated_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    CONSTRAINT uq_threshold_type_metric UNIQUE NULLS NOT DISTINCT (location_id, asset_type, tipo_medicao)
);

DROP TRIGGER IF EXISTS trg_asset_thresholds_updated_at ON public.asset_thresholds;
CREATE TRIGGER trg_asset_thresholds_updated_at
    BEFORE UPDATE ON public.asset_thresholds
    FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 8. Tabela de Dispositivos IoT / Nós ESP32 (RF02 e RF03)
CREATE TABLE IF NOT EXISTS public.devices (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    device_code VARCHAR(50) UNIQUE NOT NULL, -- Identificador único (device_id, ex: 'ECO-ESP32-001')
    mac_address VARCHAR(17) UNIQUE NOT NULL, -- Endereço físico MAC único (bloqueia duplicidade HTTP 409 - RF02)
    asset_id UUID REFERENCES public.assets(id) ON DELETE SET NULL,
    location_id UUID REFERENCES public.locations(id) ON DELETE SET NULL,
    firmware_version VARCHAR(20) NOT NULL DEFAULT 'v1.0',
    sampling_interval_s INTEGER NOT NULL DEFAULT 30, -- Ciclo nominal parametrizável (RF04)
    ip_address VARCHAR(45),
    last_ping TIMESTAMPTZ,
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

DROP TRIGGER IF EXISTS trg_devices_updated_at ON public.devices;
CREATE TRIGGER trg_devices_updated_at
    BEFORE UPDATE ON public.devices
    FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 9. Tabela de Séries Temporais de Telemetria Multi-Sensor (RF03, RF04, RF05, RF06, RN07, RN08 e RNF05)
CREATE TABLE IF NOT EXISTS public.telemetry (
    id BIGSERIAL PRIMARY KEY,
    device_id UUID NOT NULL REFERENCES public.devices(id) ON DELETE CASCADE,
    asset_id UUID REFERENCES public.assets(id) ON DELETE SET NULL,
    sensor_id VARCHAR(50) NOT NULL,         -- Identificador do sensor (ex: 'YF-S201', 'SCT-013+ZMPT101B', 'NIVEL-AGUA', 'AHT10', 'VL53L0X'; planejados: 'DS18B20', 'MPU-6050')
    tipo_medicao VARCHAR(50) NOT NULL,      -- Grandeza (ex: 'vazao_instantanea', 'volume_periodo', 'volume_acumulado', 'corrente_rms', 'tensao_rms', 'potencia_ativa', 'energia_acumulada', 'sinal_vazamento', 'vazamento_detectado', 'temperatura_ambiente', 'umidade_relativa', 'passagens'; planejados: 'temperatura_carcaca', 'vibracao')
    valor NUMERIC(14, 4) NOT NULL,          -- Valor numérico medido
    unidade VARCHAR(20) NOT NULL,           -- Unidade de engenharia (ex: 'L/min', 'L', 'A', 'V', 'W', 'Wh', 'mV', 'bool', 'C', '%', 'un')
    status telemetry_status NOT NULL DEFAULT 'STATUS_NORMAL', -- 'STATUS_NORMAL' ou 'STATUS_SENSOR_FAULT' (RF06 / RN08)
    pulsos BIGINT DEFAULT 0,                -- Contagem acumulada de pulsos quando aplicável (armazenamento.cpp)
    amostra BIGINT,                         -- Sequencial da amostra gerada na borda (armazenamento.cpp)
    boot_id INTEGER,                        -- Identificador de inicialização do ESP32 (armazenamento.cpp)
    uptime_s BIGINT,                        -- Tempo de execução em segundos na captura (armazenamento.cpp)
    hora_valida BOOLEAN NOT NULL DEFAULT true, -- Sincronismo NTP válido na coleta (hora.cpp)
    recorded_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()), -- timestamp_coleta original (RF03 / RF05)
    ingested_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()), -- Timestamp de recepção no backend (RNF02)
    CONSTRAINT uq_telemetry_dedup UNIQUE NULLS NOT DISTINCT (device_id, sensor_id, tipo_medicao, recorded_at, boot_id, amostra)
);

-- Índices otimizados para dashboards, agregação D-1 e filtro de leituras válidas
CREATE INDEX IF NOT EXISTS idx_telemetry_device_time ON public.telemetry (device_id, recorded_at DESC);
CREATE INDEX IF NOT EXISTS idx_telemetry_asset_metric_time ON public.telemetry (asset_id, tipo_medicao, recorded_at DESC);
CREATE INDEX IF NOT EXISTS idx_telemetry_status_time ON public.telemetry (status, recorded_at DESC);

-- 10. Tabela de Alertas Operacionais e Ficha Técnica (RF08, RF09, RN01, RN02 e RN03)
CREATE TABLE IF NOT EXISTS public.alerts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    asset_id UUID NOT NULL REFERENCES public.assets(id) ON DELETE CASCADE,
    device_id UUID NOT NULL REFERENCES public.devices(id) ON DELETE CASCADE,
    telemetry_id BIGINT REFERENCES public.telemetry(id) ON DELETE SET NULL,
    tipo_medicao VARCHAR(50) NOT NULL,      -- Grandeza violada (RF08)
    measured_value NUMERIC(14, 4) NOT NULL, -- Valor medido no momento do disparo (RF08 / RF09)
    unidade VARCHAR(20) NOT NULL,
    severity alert_severity NOT NULL,       -- 'Atenção' ou 'Crítico' (RF08)
    status alert_status NOT NULL DEFAULT 'PENDENTE',
    title VARCHAR(150) NOT NULL,
    message TEXT NOT NULL,
    escalated_to_critical BOOLEAN NOT NULL DEFAULT false, -- Elevado após 30 min sem confirmação (RF08)
    acknowledged_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    acknowledged_at TIMESTAMPTZ,            -- Horário de confirmação pelo técnico em campo (RF08 / RNF04)
    technical_notes TEXT,                   -- Anotação da intervenção para Ficha Técnica em PDF/impressão (RF09 / RN02)
    resolved_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_alerts_queue ON public.alerts (status, severity DESC, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_alerts_asset_time ON public.alerts (asset_id, created_at DESC);

-- 11. Tabela de Consolidação Diária em D-1 (RF10, RF11, RF12, RN01, RN04, RN05 e RN08)
CREATE TABLE IF NOT EXISTS public.daily_consolidations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    reference_date DATE NOT NULL,           -- Data fechada D-1 no fuso BRT (UTC-3) (RF10 / RN01)
    location_id UUID NOT NULL REFERENCES public.locations(id) ON DELETE CASCADE,
    asset_id UUID NOT NULL REFERENCES public.assets(id) ON DELETE CASCADE,
    water_consumption_m3 NUMERIC(12, 4) NOT NULL DEFAULT 0.0000,  -- Consumo diário de água (m³) sem STATUS_SENSOR_FAULT
    energy_consumption_kwh NUMERIC(12, 4) NOT NULL DEFAULT 0.0000,-- Consumo diário de energia (kWh) sem STATUS_SENSOR_FAULT
    operating_hours NUMERIC(6, 2) NOT NULL DEFAULT 0.00,          -- Horas de operação no dia (RF10 / RN04)
    avg_occupants INTEGER,                                        -- Ocupação média do dia para cálculo per capita (RF12 / RN05)
    valid_samples_count INTEGER NOT NULL DEFAULT 0,               -- Amostras válidas (meta >= 95% - Tabela 1 / RNF05)
    fault_samples_count INTEGER NOT NULL DEFAULT 0,               -- Amostras isoladas com STATUS_SENSOR_FAULT (RF06 / RN08)
    consolidated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    reprocessed_at TIMESTAMPTZ,                                   -- Preenchido em recálculo upsert pós-buffer offline (RF10 / RN01)
    CONSTRAINT uq_daily_consolidation UNIQUE (reference_date, asset_id)
);

CREATE INDEX IF NOT EXISTS idx_daily_consolidations_date_loc ON public.daily_consolidations (reference_date DESC, location_id);

-- 12. Tabela de Auditoria e Registro de Acessos (RF01, RNF06, LGPD e Marco Civil da Internet Art. 15)
CREATE TABLE IF NOT EXISTS public.audit_logs (
    id BIGSERIAL PRIMARY KEY,
    user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    ip_address VARCHAR(45) NOT NULL,
    user_agent TEXT,
    route TEXT NOT NULL,                    -- Rota ou recurso requisitado (verificação f do RNF06)
    action TEXT NOT NULL,                   -- Ex: 'LOGIN', 'ACCESS_DENIED', 'CONFIRM_ALERT', 'EXPORT_CSV', 'REPROCESS_D1'
    result VARCHAR(30) NOT NULL,            -- Ex: 'SUCCESS', 'HTTP_401', 'HTTP_403', 'INVALID_CREDENTIALS' (RNF06)
    details JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at ON public.audit_logs (created_at DESC);

-- 13. Ativação de Row Level Security (RLS) em 100% das tabelas (RNF06)
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.locations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.asset_thresholds ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.devices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.telemetry ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.alerts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.daily_consolidations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- 14. Políticas de Segurança RBAC / RLS conforme Quadro 3 (Seção 3.3.3.2 do IoTDoc)

-- 14.1. Perfis (profiles)
DROP POLICY IF EXISTS "Leitura do próprio perfil ou pelo Coordenador" ON public.profiles;
CREATE POLICY "Leitura do próprio perfil ou pelo Coordenador"
    ON public.profiles FOR SELECT TO authenticated
    USING (auth.uid() = id OR public.current_user_role() = 'facilities_coordinator');

DROP POLICY IF EXISTS "Atualização apenas do próprio perfil" ON public.profiles;
CREATE POLICY "Atualização apenas do próprio perfil"
    ON public.profiles FOR UPDATE TO authenticated
    USING (auth.uid() = id)
    WITH CHECK (auth.uid() = id AND role = public.current_user_role());

-- 14.2. Localidades (locations) - Leitura para autenticados; escrita exclusiva do Coordenador (RF02 / Quadro 3)
DROP POLICY IF EXISTS "Leitura de localidades para autenticados" ON public.locations;
CREATE POLICY "Leitura de localidades para autenticados"
    ON public.locations FOR SELECT TO authenticated
    USING (true);

DROP POLICY IF EXISTS "Gestão de localidades exclusiva do Coordenador" ON public.locations;
CREATE POLICY "Gestão de localidades exclusiva do Coordenador"
    ON public.locations FOR ALL TO authenticated
    USING (public.current_user_role() = 'facilities_coordinator')
    WITH CHECK (public.current_user_role() = 'facilities_coordinator');

-- 14.3. Ativos (assets) - Leitura do catálogo para os 3 perfis (join D-1/CSV); cadastro e edição exclusivos do Coordenador (RF02 / Quadro 3)
DROP POLICY IF EXISTS "Leitura de ativos por Técnico, Coordenador e Consultor" ON public.assets;
CREATE POLICY "Leitura de ativos por Técnico, Coordenador e Consultor"
    ON public.assets FOR SELECT TO authenticated
    USING (public.current_user_role() IN ('maintenance_technician', 'facilities_coordinator', 'sustainability_consultant'));

DROP POLICY IF EXISTS "Cadastro e edição de ativos exclusivo do Coordenador" ON public.assets;
CREATE POLICY "Cadastro e edição de ativos exclusivo do Coordenador"
    ON public.assets FOR ALL TO authenticated
    USING (public.current_user_role() = 'facilities_coordinator')
    WITH CHECK (public.current_user_role() = 'facilities_coordinator');

-- 14.4. Limiares Operacionais (asset_thresholds) - Configuração exclusiva do Coordenador (RF08 / RNF07 / Quadro 3)
DROP POLICY IF EXISTS "Leitura de limiares por Técnico e Coordenador" ON public.asset_thresholds;
CREATE POLICY "Leitura de limiares por Técnico e Coordenador"
    ON public.asset_thresholds FOR SELECT TO authenticated
    USING (public.current_user_role() IN ('maintenance_technician', 'facilities_coordinator'));

DROP POLICY IF EXISTS "Gestão de limiares exclusiva do Coordenador" ON public.asset_thresholds;
CREATE POLICY "Gestão de limiares exclusiva do Coordenador"
    ON public.asset_thresholds FOR ALL TO authenticated
    USING (public.current_user_role() = 'facilities_coordinator')
    WITH CHECK (public.current_user_role() = 'facilities_coordinator');

-- 14.5. Dispositivos (devices) - Cadastro exclusivo do Coordenador de Facilities (RF02 / Quadro 3)
DROP POLICY IF EXISTS "Leitura de dispositivos por Técnico e Coordenador" ON public.devices;
CREATE POLICY "Leitura de dispositivos por Técnico e Coordenador"
    ON public.devices FOR SELECT TO authenticated
    USING (public.current_user_role() IN ('maintenance_technician', 'facilities_coordinator'));

DROP POLICY IF EXISTS "Cadastro de dispositivos exclusivo do Coordenador" ON public.devices;
CREATE POLICY "Cadastro de dispositivos exclusivo do Coordenador"
    ON public.devices FOR ALL TO authenticated
    USING (public.current_user_role() = 'facilities_coordinator')
    WITH CHECK (public.current_user_role() = 'facilities_coordinator');

-- 14.6. Telemetria (telemetry) - Inserção pelo pipeline backend (service_role) e leitura para perfis autorizados
DROP POLICY IF EXISTS "Leitura de telemetria para perfis autenticados" ON public.telemetry;
CREATE POLICY "Leitura de telemetria para perfis autenticados"
    ON public.telemetry FOR SELECT TO authenticated
    USING (public.current_user_role() IN ('maintenance_technician', 'facilities_coordinator', 'sustainability_consultant'));

DROP POLICY IF EXISTS "Inserção de telemetria pelo serviço de ingestão" ON public.telemetry;
CREATE POLICY "Inserção de telemetria pelo serviço de ingestão"
    ON public.telemetry FOR INSERT TO service_role
    WITH CHECK (true);

-- 14.7. Alertas (alerts) - Visível a Técnico e Coordenador (bloqueado para Consultor); confirmação pelo Técnico (Quadro 3)
DROP POLICY IF EXISTS "Leitura de alertas restrita a Técnico e Coordenador" ON public.alerts;
CREATE POLICY "Leitura de alertas restrita a Técnico e Coordenador"
    ON public.alerts FOR SELECT TO authenticated
    USING (public.current_user_role() IN ('maintenance_technician', 'facilities_coordinator'));

DROP POLICY IF EXISTS "Confirmação e ficha técnica de alertas pelo Técnico" ON public.alerts;
CREATE POLICY "Confirmação e ficha técnica de alertas pelo Técnico"
    ON public.alerts FOR UPDATE TO authenticated
    USING (public.current_user_role() = 'maintenance_technician')
    WITH CHECK (public.current_user_role() = 'maintenance_technician');

DROP POLICY IF EXISTS "Geração e escalonamento de alertas pelo backend" ON public.alerts;
CREATE POLICY "Geração e escalonamento de alertas pelo backend"
    ON public.alerts FOR ALL TO service_role
    USING (true)
    WITH CHECK (true);

-- 14.8. Consolidação Diária D-1 (daily_consolidations) - Restrita a Coordenador e Consultor (bloqueada para Técnico - Quadro 3)
DROP POLICY IF EXISTS "Leitura de consolidados D-1 por Coordenador e Consultor" ON public.daily_consolidations;
CREATE POLICY "Leitura de consolidados D-1 por Coordenador e Consultor"
    ON public.daily_consolidations FOR SELECT TO authenticated
    USING (public.current_user_role() IN ('facilities_coordinator', 'sustainability_consultant'));

DROP POLICY IF EXISTS "Escrita de consolidados D-1 pelo serviço agendador" ON public.daily_consolidations;
CREATE POLICY "Escrita de consolidados D-1 pelo serviço agendador"
    ON public.daily_consolidations FOR ALL TO service_role
    USING (true)
    WITH CHECK (true);

-- 14.9. Registro de Acessos (audit_logs) - Apenas inserção pelo backend (service_role); leitura restrita ao banco (Seção 3.3.3.2 / Quadro 3)
DROP POLICY IF EXISTS "Inserção de logs de auditoria pelo servidor" ON public.audit_logs;
CREATE POLICY "Inserção de logs de auditoria pelo servidor"
    ON public.audit_logs FOR INSERT TO service_role
    WITH CHECK (true);
