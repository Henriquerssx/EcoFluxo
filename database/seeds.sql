-- ==============================================================================
-- PROJETO: EcoFluxo - HydroVolt (Parceria JLL)
-- SCRIPT DE SEEDS E VALIDAÇÃO DO BANCO DE DADOS (CARD #131)
-- ==============================================================================

-- 1. Inserir localidade de teste (JLL)
INSERT INTO public.locations (id, name, building_name, floor_sector, description)
VALUES 
    ('a0000000-0000-0000-0000-000000000001', 'Barrilete Principal - Prumada A', 'Edifício JLL Torre Sul', 'Cobertura Técnica', 'Válvula mestra de distribuição dos andares 10 ao 20')
ON CONFLICT (id) DO NOTHING;

-- 2. Inserir dispositivo IoT (ESP32 do projeto)
INSERT INTO public.devices (id, device_code, location_id, status, mac_address, firmware_version)
VALUES 
    ('b0000000-0000-0000-0000-000000000001', 'ECO-ESP32-001', 'a0000000-0000-0000-0000-000000000001', 'OPERACIONAL', '24:6F:28:XX:YY:ZZ', 'v2.0')
ON CONFLICT (id) DO NOTHING;

-- 3. Inserir telemetrias simuladas (conforme o firmware ESP32)
INSERT INTO public.telemetry (device_id, pressure_bar, flow_rate_lmin, accumulated_volume_m3, adc_raw_value, hardware_status)
VALUES 
    ('b0000000-0000-0000-0000-000000000001', 3.50, 0.00, 125.4320, 1435, 'OPERACIONAL'),
    ('b0000000-0000-0000-0000-000000000001', 3.42, 0.60, 125.4380, 1402, 'OPERACIONAL'),
    ('b0000000-0000-0000-0000-000000000001', 3.34, 0.65, 125.4445, 1370, 'OPERACIONAL');

-- 4. Inserir alerta preditivo simulado (Cenário CT-NEG-003)
INSERT INTO public.alerts (device_id, severity, title, message, code, status)
VALUES 
    ('b0000000-0000-0000-0000-000000000001', 'MEDIA_PREDITIVA', 'Tendência Contínua de Despressurização', 'Microvazamento noturno detectado: perda linear de 0.08 bar/h associada a microfluxo constante.', 'MICROVAZAMENTO_PREDITIVO', 'PENDENTE');

-- 5. Consulta de Validação (join entre tabelas)
SELECT 
    d.device_code,
    l.building_name,
    l.name AS setor,
    t.pressure_bar,
    t.flow_rate_lmin,
    t.hardware_status,
    t.recorded_at
FROM public.telemetry t
JOIN public.devices d ON t.device_id = d.id
JOIN public.locations l ON d.location_id = l.id
ORDER BY t.recorded_at DESC;
