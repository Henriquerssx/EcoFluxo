-- ==============================================================================
-- PROJETO: EcoFluxo - HydroVolt (Parceria JLL)
-- SCRIPT DE SEEDS DO BANCO DE DADOS (v1.2) · cadastro da bancada de testes
-- ==============================================================================
-- Cadastra o protótipo físico como ele é usado na plataforma: um local, os quatro ativos
-- consolidados e o ESP32. Os IDs são fixos e linhas que já existem (mesmo ID, código ou MAC) são
-- mantidas, então o script pode rodar de novo sem duplicar nada.
--
-- O backend (src/backend) liga cada medição ao ativo do seu sensor, no mesmo local do ESP32:
--   Caixa d'água ........ vazão, volume e vazamento (YF-S201 e sensor de nível no piso)
--   Caixa de energia .... corrente, tensão, potência e energia (SCT-013 + ZMPT101B)
--   Ar-condicionado ..... temperatura e umidade do ambiente (AHT10)
--   Presença de pessoas . passagens (VL53L0X)
-- O casamento é pelo asset_type ou pela specialty; por isso esses campos devem ficar como estão.
--
-- Nesta etapa não há limiares nem alertas automáticos (próxima sprint): asset_thresholds e
-- alerts ficam vazios, e a telemetria vem do ESP32 pelo broker MQTT, não deste script.
-- ==============================================================================

-- 1. Local da bancada (é o "edifício" exibido na plataforma)
INSERT INTO public.locations (id, name, building_name, block_sector, floor_sector, description)
VALUES
    ('bac00000-0000-4000-8000-000000000001', 'Bancada de testes', 'Bancada de testes', 'Inteli', 'Laboratório',
     'Protótipo físico do EcoFluxo: ESP32 com sensores de vazão, energia, temperatura e presença')
ON CONFLICT DO NOTHING;

-- 2. Ativos: um por grupo de sensores, todos no mesmo local (RF02 / RF07 / RN03)
INSERT INTO public.assets (id, asset_code, name, asset_type, specialty, is_tier_1, operational_status, location_id)
VALUES
    ('bac00000-0000-4000-8000-000000000011', 'CAIXA-AGUA-01', 'Caixa d''água',       'CAIXA_DAGUA',     'hidraulica',       false, 'Normal', 'bac00000-0000-4000-8000-000000000001'),
    ('bac00000-0000-4000-8000-000000000012', 'QUADRO-01',     'Caixa de energia',    'QUADRO_ELETRICO', 'eletrica',         false, 'Normal', 'bac00000-0000-4000-8000-000000000001'),
    ('bac00000-0000-4000-8000-000000000013', 'HVAC-01',       'Ar-condicionado',     'HVAC',            'climatizacao',     true,  'Normal', 'bac00000-0000-4000-8000-000000000001'),
    ('bac00000-0000-4000-8000-000000000014', 'PRESENCA-01',   'Presença de pessoas', 'PRESENCA',        'manutencao_geral', false, 'Normal', 'bac00000-0000-4000-8000-000000000001')
ON CONFLICT DO NOTHING;

-- 3. Dispositivo IoT (ESP32 da bancada)
--    device_code = device_id publicado pelo firmware (config.h). Sem este cadastro, o backend descarta as leituras.
--    location_id = o mesmo dos ativos: é por ele que cada leitura vai para o ativo certo.
--    asset_id    = ativo de referência do dispositivo (define o edifício); não muda o ativo das leituras.
--    sampling_interval_s = ciclo do firmware: o ativo fica Desconectado após 3 ciclos sem leitura (RF07).
--    mac_address = troque pelo MAC real do ESP32 (linha "MAC:" no log de gravação da Arduino IDE).
INSERT INTO public.devices (id, device_code, mac_address, asset_id, location_id, firmware_version, sampling_interval_s)
VALUES
    ('bac00000-0000-4000-8000-000000000021', 'esp32-bancada-01', 'AA:BB:CC:DD:EE:FF',
     'bac00000-0000-4000-8000-000000000013', 'bac00000-0000-4000-8000-000000000001', 'sprint-3', 10)
ON CONFLICT DO NOTHING;

-- 4. Consulta de validação: o dispositivo e os quatro ativos no mesmo local
SELECT
    d.device_code,
    d.sampling_interval_s,
    a.asset_code,
    a.asset_type,
    l.building_name
FROM public.devices d
JOIN public.assets a ON a.location_id = d.location_id
JOIN public.locations l ON l.id = d.location_id
WHERE d.device_code = 'esp32-bancada-01'
ORDER BY a.asset_code;
