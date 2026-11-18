-- ==============================================================================
-- PROJETO: EcoFluxo - HydroVolt (Parceria JLL)
-- SCRIPT DE SEEDS E VALIDAÇÃO DO BANCO DE DADOS (v1.1)
-- ==============================================================================

-- 1. Inserir localidade de teste (JLL) com área útil e ocupação para EUI/WUI (RF12 / RN05)
INSERT INTO public.locations (id, name, building_name, block_sector, floor_sector, area_m2, occupants_count, description)
VALUES 
    ('a0000000-0000-0000-0000-000000000001', 'Casa de Máquinas - 12º Pavimento', 'Edifício JLL Torre Sul', 'Torre Sul', '12º Andar', 2000.00, 120, 'Setor técnico com chiller central e ramal hidráulico principal')
ON CONFLICT (id) DO NOTHING;

-- 2. Inserir ativos prediais monitorados (RF02 / RF07 / RN03)
INSERT INTO public.assets (id, asset_code, name, asset_type, specialty, is_tier_1, operational_status, location_id)
VALUES
    ('c0000000-0000-0000-0000-000000000001', 'HVAC-01', 'Chiller Central Carrier 01', 'HVAC_CHILLER', 'climatizacao', true, 'Normal', 'a0000000-0000-0000-0000-000000000001'),
    ('c0000000-0000-0000-0000-000000000002', 'AGUA-01', 'Hidrômetro Prumada Principal', 'HIDROMETRO', 'hidraulica', false, 'Normal', 'a0000000-0000-0000-0000-000000000001')
ON CONFLICT (id) DO NOTHING;

-- 3. Inserir limiares operacionais configuráveis (RF06 / RF08 / RNF07)
INSERT INTO public.asset_thresholds (location_id, asset_type, tipo_medicao, unidade, min_physical_limit, max_physical_limit, attention_threshold, critical_threshold, ack_timeout_minutes, hysteresis_minutes)
VALUES
    ('a0000000-0000-0000-0000-000000000001', 'HVAC_CHILLER', 'temperatura_carcaca', 'C', -20.0000, 150.0000, 75.0000, 85.0000, 30, 60),
    ('a0000000-0000-0000-0000-000000000001', 'HIDROMETRO', 'vazao_instantanea', 'L/min', 0.0000, 30.0000, 20.0000, 25.0000, 30, 60)
ON CONFLICT ON CONSTRAINT uq_threshold_type_metric DO NOTHING;

-- 4. Inserir dispositivo IoT (ESP32 do projeto)
INSERT INTO public.devices (id, device_code, mac_address, asset_id, location_id, firmware_version, sampling_interval_s)
VALUES 
    ('b0000000-0000-0000-0000-000000000001', 'ECO-ESP32-001', '24:6F:28:00:00:01', 'c0000000-0000-0000-0000-000000000001', 'a0000000-0000-0000-0000-000000000001', 'v1.0', 30)
ON CONFLICT (id) DO NOTHING;

-- 5. Inserir telemetrias multi-sensor simuladas (conforme firmware e contrato MQTT RF04/RF05/RF06)
INSERT INTO public.telemetry (device_id, asset_id, sensor_id, tipo_medicao, valor, unidade, status, pulsos, amostra, boot_id, uptime_s, hora_valida, recorded_at)
VALUES 
    ('b0000000-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-000000000002', 'YF-S201', 'vazao_instantanea', 4.5000, 'L/min', 'STATUS_NORMAL', 338, 1, 1, 30, true, '2026-11-16T10:00:00Z'),
    ('b0000000-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-000000000001', 'DS18B20', 'temperatura_carcaca', 86.2000, 'C', 'STATUS_NORMAL', 0, 1, 1, 30, true, '2026-11-16T10:00:00Z'),
    ('b0000000-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-000000000002', 'YF-S201', 'vazao_instantanea', 42.0000, 'L/min', 'STATUS_SENSOR_FAULT', 3150, 2, 1, 60, true, '2026-11-16T10:00:30Z')
ON CONFLICT ON CONSTRAINT uq_telemetry_dedup DO NOTHING;

-- 6. Inserir alerta operacional simulado (RF08 - Temperatura crítica em ativo Tier 1)
INSERT INTO public.alerts (asset_id, device_id, tipo_medicao, measured_value, unidade, severity, status, title, message)
VALUES 
    ('c0000000-0000-0000-0000-000000000001', 'b0000000-0000-0000-0000-000000000001', 'temperatura_carcaca', 86.2000, 'C', 'Crítico', 'PENDENTE', 'Temperatura crítica no Chiller HVAC-01', 'Leitura de 86.20 °C ultrapassou o limiar crítico de 85.00 °C.');

-- 7. Consulta de Validação (join entre tabelas)
SELECT 
    d.device_code,
    a.asset_code,
    l.building_name,
    t.sensor_id,
    t.tipo_medicao,
    t.valor,
    t.unidade,
    t.status,
    t.recorded_at
FROM public.telemetry t
JOIN public.devices d ON t.device_id = d.id
JOIN public.locations l ON d.location_id = l.id
LEFT JOIN public.assets a ON t.asset_id = a.id
ORDER BY t.recorded_at DESC;
