-- ==============================================================================
-- PROJETO: EcoFluxo - HydroVolt (Parceria JLL)
-- SCRIPT DE SEEDS DO BANCO DE DADOS (v1.3) · cadastro da bancada de testes e usuários de teste
-- ==============================================================================
-- Cadastra o protótipo físico como ele é usado na plataforma: um local, os quatro ativos
-- consolidados e o ESP32. Os IDs são fixos e linhas que já existem (mesmo ID, código ou MAC) são
-- mantidas, então o script pode rodar de novo sem duplicar nada.
-- O passo 4 liga os usuários de teste (um por perfil) ao perfil de acesso de cada um, e o 4b
-- cadastra os limiares de alerta da bancada.
--
-- O backend (src/backend) liga cada medição ao ativo do seu sensor, no mesmo local do ESP32:
--   Caixa d'água ........ vazão, volume e vazamento (YF-S201 e sensor de nível no piso)
--   Caixa de energia .... corrente, tensão, potência e energia (SCT-013 + ZMPT101B)
--   Ar-condicionado ..... temperatura e umidade do ambiente (AHT10)
--   Presença de pessoas . passagens (VL53L0X)
-- O casamento é pelo asset_type ou pela specialty; por isso esses campos devem ficar como estão.
--
-- O passo 4b cadastra os limites de alerta da bancada em asset_thresholds; os alertas são criados
-- pelo motor do backend a partir da telemetria, que vem do ESP32 pelo broker MQTT, não deste script.
--
-- BANCOS QUE JÁ RODARAM A v1.1 (Edifício JLL Torre Sul, ECO-ESP32-001): o código HVAC-01 já existe,
-- como um chiller fictício, e este script não o substitui. Rode antes o passo 0, que apaga os dados
-- fictícios da v1.1 (local, ativos, dispositivo e as leituras e alertas ligados a eles).
-- ==============================================================================

-- 0. Só para bancos com a v1.1: descomente, rode uma vez e comente de novo.
--    Apagar é definitivo; os IDs abaixo são os fixos da v1.1.
-- DELETE FROM public.devices   WHERE id = 'b0000000-0000-0000-0000-000000000001';  -- ECO-ESP32-001 (leva telemetria e alertas)
-- DELETE FROM public.assets    WHERE id IN ('c0000000-0000-0000-0000-000000000001',  -- HVAC-01 fictício
--                                           'c0000000-0000-0000-0000-000000000002'); -- AGUA-01 (leva limiares)
-- DELETE FROM public.locations WHERE id = 'a0000000-0000-0000-0000-000000000001';  -- Edifício JLL Torre Sul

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
--                  É buscado pelo código HVAC-01, e não pelo UUID, para não falhar por chave estrangeira
--                  se o ativo já existir com outro ID.
--    sampling_interval_s = ciclo do firmware: o ativo fica Desconectado após 3 ciclos sem leitura (RF07).
--    mac_address = troque pelo MAC real do ESP32 (linha "MAC:" no log de gravação da Arduino IDE).
--    topico_mqtt = jll/{MQTT_PROPRIEDADE}/{MQTT_ATIVO} do config.h: o backend só aceita mensagens
--                  desse device_id vindas desse tópico (schema v1.2).
INSERT INTO public.devices (id, device_code, mac_address, asset_id, location_id, firmware_version, sampling_interval_s, topico_mqtt)
VALUES
    ('bac00000-0000-4000-8000-000000000021', 'esp32-bancada-01', 'AA:BB:CC:DD:EE:FF',
     (SELECT id FROM public.assets WHERE asset_code = 'HVAC-01'),
     'bac00000-0000-4000-8000-000000000001', 'sprint-3', 10, 'jll/predio-01/bancada-01')
ON CONFLICT DO NOTHING;

-- 4. Usuários de teste, um por perfil (RF01: login e controle de acesso)
--    A conta de login fica no Supabase Auth (auth.users), com a senha guardada com hash pelo próprio
--    Supabase; aqui fica só quem é cada usuário e o seu perfil. Nenhuma senha fica neste arquivo.
--    Crie as contas antes, de um destes jeitos, e depois rode este passo:
--      a) em src/backend: npm run usuarios:teste (lê as senhas do .env e já grava o perfil);
--      b) no Supabase: Authentication > Users > Add user, com "Auto Confirm User" marcado.
--    Conta que ainda não existe é ignorada; rodar de novo só atualiza nome e perfil.
INSERT INTO public.profiles (id, full_name, email, role)
SELECT u.id, t.full_name, t.email, t.role::user_role
FROM (VALUES
    ('gestor.ecofluxo@example.com',    'Juliana Ribeiro', 'facilities_coordinator'),     -- Gestor(a) de facilities
    ('consultor.ecofluxo@example.com', 'Rafael Moreira',  'sustainability_consultant'),  -- Consultor(a) ESG
    ('tecnico.ecofluxo@example.com',   'Carlos Lima',     'maintenance_technician')      -- Técnico(a) de manutenção
) AS t (email, full_name, role)
JOIN auth.users u ON lower(u.email) = t.email
ON CONFLICT (id) DO UPDATE SET full_name = EXCLUDED.full_name, email = EXCLUDED.email, role = EXCLUDED.role;

-- Para conferir os usuários: SELECT email, full_name, role FROM public.profiles ORDER BY role;

-- 4b. Limiares de alerta da bancada (RF08 / RNF07), por tipo de ativo
--    O motor de alertas do backend compara cada leitura válida com estes limiares: a partir do limiar
--    de atenção, cria um alerta de Atenção; a partir do crítico, um alerta Crítico. A gestão pode
--    mudar os valores aqui sem regravar o ESP32. Sem linha para uma medição, valem os mesmos valores
--    como padrão no código (src/backend/models/regrasAlerta.js), que também cobre a tensão baixa.
--    Fontes: ABNT NBR 16401-2 (conforto térmico e umidade), ABNT NBR 5410 (circuito de 20 A),
--    ANEEL PRODIST Módulo 8 (tensão de 127 V) e ABNT NBR 5626 (vazão de torneiras).
INSERT INTO public.asset_thresholds (location_id, asset_type, tipo_medicao, unidade, attention_threshold, critical_threshold, ack_timeout_minutes, hysteresis_minutes)
VALUES
    ('bac00000-0000-4000-8000-000000000001', 'HVAC',            'temperatura_ambiente', 'C',     27,   30,   30, 2),
    ('bac00000-0000-4000-8000-000000000001', 'HVAC',            'umidade_relativa',     '%',     65,   75,   30, 2),
    ('bac00000-0000-4000-8000-000000000001', 'HVAC',            'vibracao_rms',         'g',     0.5,  1,    30, 2),
    ('bac00000-0000-4000-8000-000000000001', 'QUADRO_ELETRICO', 'corrente_rms',         'A',     16,   20,   30, 2),
    ('bac00000-0000-4000-8000-000000000001', 'QUADRO_ELETRICO', 'potencia_ativa',       'W',     2000, 2400, 30, 2),
    ('bac00000-0000-4000-8000-000000000001', 'QUADRO_ELETRICO', 'tensao_rms',           'V',     133,  135,  30, 2),
    ('bac00000-0000-4000-8000-000000000001', 'CAIXA_DAGUA',     'vazao_instantanea',    'L/min', 12,   20,   30, 2),
    ('bac00000-0000-4000-8000-000000000001', 'CAIXA_DAGUA',     'vazamento_detectado',  'bool',  NULL, 1,    30, 2)
ON CONFLICT DO NOTHING;

-- 5. Consulta de validação: o dispositivo e os quatro ativos no mesmo local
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
