// Rodar em database/testes: npm install (uma vez) e npm test. Migração do sensor ultrassônico (#218)
// num banco novo (schema.sql): tabela das escolhas da gestão (chave única, perfil válido, idempotente)
// e a função consolidar_agua (agregados por dispositivo, sensor e medição, só leituras válidas).
import { PGlite } from '@electric-sql/pglite';
import fs from 'node:fs';
import assert from 'node:assert/strict';

const RAIZ = process.argv[2];
const db = new PGlite();
await db.exec(`CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role;
CREATE SCHEMA auth; CREATE TABLE auth.users (id UUID PRIMARY KEY);
CREATE FUNCTION auth.uid() RETURNS UUID LANGUAGE sql AS 'SELECT NULL::uuid';`);
await db.exec(fs.readFileSync(RAIZ + '/database/schema.sql', 'utf8').replace(/^CREATE EXTENSION.*$/gm, ''));
const migracao = fs.readFileSync(RAIZ + '/database/migracao-sensor-ultrassonico.sql', 'utf8');
await db.exec(migracao);
await db.exec(migracao);   // idempotente
const D = 'bac00000-0000-4000-8000-000000000021';
await db.exec(`INSERT INTO public.locations (id, name, building_name) VALUES ('bac00000-0000-4000-8000-000000000001', 'B', 'B');
INSERT INTO public.devices (id, device_code, mac_address, location_id, firmware_version, sampling_interval_s)
VALUES ('${D}', 'esp32-bancada-01', 'AA', 'bac00000-0000-4000-8000-000000000001', 'v', 10);
INSERT INTO public.telemetry (device_id, sensor_id, tipo_medicao, valor, unidade, status, boot_id, amostra, uptime_s, recorded_at) VALUES
 ('${D}', 'YF-S201', 'vazao_instantanea', 3.2, 'L/min', 'STATUS_NORMAL', 3, 1, 10, now() - interval '3 hours'),
 ('${D}', 'YF-S201', 'volume_periodo', 0.5, 'L', 'STATUS_NORMAL', 3, 1, 10, now() - interval '3 hours'),
 ('${D}', 'TUF-2000M', 'vazao_instantanea', -0.0441, 'm3/h', 'STATUS_NORMAL', 4, 142, 10, now() - interval '2 hours'),
 ('${D}', 'TUF-2000M', 'vazao_instantanea', 0.6, 'm3/h', 'STATUS_NORMAL', 4, 143, 20, now() - interval '1 hour'),
 ('${D}', 'TUF-2000M', 'vazao_instantanea', 99, 'm3/h', 'STATUS_SENSOR_FAULT', 4, 144, 30, now() - interval '30 minutes'),
 ('${D}', 'TUF-2000M', 'qualidade_sinal', 76, '0-99', 'STATUS_NORMAL', 4, 142, 10, now() - interval '2 hours'),
 ('${D}', 'TUF-2000M', 'qualidade_sinal', 41, '0-99', 'STATUS_NORMAL', 4, 143, 20, now() - interval '1 hour'),
 ('${D}', 'TUF-2000M', 'volume_periodo', 0.0002, 'm3', 'STATUS_NORMAL', 4, 143, 20, now() - interval '1 hour'),
 ('${D}', 'TUF-2000M', 'volume_periodo', 0.0003, 'm3', 'STATUS_NORMAL', 4, 144, 30, now() - interval '30 minutes'),
 ('${D}', 'AHT10', 'temperatura_ambiente', 24, 'C', 'STATUS_NORMAL', 4, 142, 10, now() - interval '1 hour'),
 ('${D}', 'TUF-2000M', 'vazao_instantanea', 1, 'm3/h', 'STATUS_NORMAL', 2, 9, 10, now() - interval '40 days');`);

const { rows } = await db.query(`SELECT * FROM public.consolidar_agua(now() - interval '7 days') ORDER BY sensor_id, tipo_medicao`);
const de = (s, t) => rows.find(r => r.sensor_id === s && r.tipo_medicao === t);
assert.equal(rows.length, 5, 'só medições de água, por sensor e medição (temperatura e leitura de 40 dias fora)');
const vz = de('TUF-2000M', 'vazao_instantanea');
assert.equal(Number(vz.validas), 2);
assert.equal(Number(vz.falhas), 1);
assert.ok(Math.abs(vz.minimo + 0.0441) < 1e-9 && Math.abs(vz.maximo - 0.6) < 1e-9, 'a falha (99 m³/h) fica fora do mínimo e do máximo');
assert.ok(Math.abs(vz.ultimo_valor - 0.6) < 1e-9, 'última leitura válida');
assert.equal(vz.unidade, 'm3/h');
const q = de('TUF-2000M', 'qualidade_sinal');
assert.equal(Number(q.abaixo_qualidade), 1);
assert.ok(Math.abs(q.media - 58.5) < 1e-9);
assert.ok(Math.abs(de('TUF-2000M', 'volume_periodo').soma - 0.0005) < 1e-9);
assert.equal(Number(de('YF-S201', 'vazao_instantanea').validas), 1);
const ate = await db.query(`SELECT count(*)::int AS n FROM public.consolidar_agua(now() - interval '7 days', now() - interval '90 minutes')`);
assert.equal(ate.rows[0].n, 4, 'p_ate limita o fim da janela (YF vazão e volume, TUF vazão e qualidade de 2 h atrás)');

// Escolhas da gestão: uma por dispositivo e sensor_id; perfil só YF-S201 ou TUF-2000M.
await db.exec(`INSERT INTO public.sensores_agua_escolhas (device_id, sensor_id_recebido, perfil) VALUES ('${D}', 'FLUXO-1', 'TUF-2000M')
  ON CONFLICT (device_id, sensor_id_recebido) DO UPDATE SET perfil = excluded.perfil`);
await db.exec(`INSERT INTO public.sensores_agua_escolhas (device_id, sensor_id_recebido, perfil) VALUES ('${D}', 'FLUXO-1', 'YF-S201')
  ON CONFLICT (device_id, sensor_id_recebido) DO UPDATE SET perfil = excluded.perfil`);
assert.equal((await db.query(`SELECT perfil FROM public.sensores_agua_escolhas`)).rows.map(r => r.perfil).join(), 'YF-S201');
await assert.rejects(db.exec(`INSERT INTO public.sensores_agua_escolhas (device_id, sensor_id_recebido, perfil) VALUES ('${D}', 'X', 'OUTRO')`), /sensores_agua_escolhas_perfil_chk/);
const rls = await db.query(`SELECT relrowsecurity FROM pg_class WHERE relname = 'sensores_agua_escolhas'`);
assert.equal(rls.rows[0].relrowsecurity, true);
console.log('OK: migração do sensor ultrassônico (tabela de escolhas e consolidar_agua) em PostgreSQL real');
