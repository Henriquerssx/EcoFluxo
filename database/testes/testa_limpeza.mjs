// Rodar em database/testes: npm install (uma vez) e npm test. Base: schema-v1.1.sql (o schema antes da migração).
// Limpeza da telemetria (passo 2, bloco DO descomentado) num banco novo (schema.sql v1.2): apaga só o
// que é antigo E já saiu da janela da sincronização (ou não veio do cartão), para o ESP32 não
// reenviar do cartão o que acabou de ser apagado. Mantém a última amostra de cada sensor e o maior
// boot_id de cada dispositivo.
import { PGlite } from '@electric-sql/pglite';
import fs from 'node:fs';
import assert from 'node:assert/strict';

const RAIZ = process.argv[2];
const db = new PGlite();
await db.exec(`CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role;
CREATE SCHEMA auth; CREATE TABLE auth.users (id UUID PRIMARY KEY);
CREATE FUNCTION auth.uid() RETURNS UUID LANGUAGE sql AS 'SELECT NULL::uuid';`);
await db.exec(fs.readFileSync(RAIZ + '/database/schema.sql', 'utf8').replace(/^CREATE EXTENSION.*$/gm, ''));
const D = 'bac00000-0000-4000-8000-000000000021';
await db.exec(`INSERT INTO public.locations (id, name, building_name) VALUES ('bac00000-0000-4000-8000-000000000001', 'B', 'B');
INSERT INTO public.devices (id, device_code, mac_address, location_id, firmware_version, sampling_interval_s)
VALUES ('${D}', 'esp32-bancada-01', 'AA', 'bac00000-0000-4000-8000-000000000001', 'v', 10);
INSERT INTO public.telemetry (device_id, sensor_id, tipo_medicao, valor, unidade, boot_id, amostra, uptime_s, recorded_at) VALUES
 ('${D}', 'AHT10', 't', 1, 'C', 3, 100, 10, now() - interval '10 days'),     -- antiga, fora da janela: sai
 ('${D}', 'AHT10', 't', 1, 'C', 3, 20000, 20, now() - interval '9 days'),    -- antiga, dentro da janela: fica
 ('${D}', 'AHT10', 't', 1, 'C', 4, 20001, 20, now() - interval '1 day'),     -- última do AHT10: fica
 ('${D}', 'SCT', 'e', 1, 'Wh', 3, 50, 10, now() - interval '10 days'),       -- antiga, dentro da janela (última 51): fica
 ('${D}', 'SCT', 'e', 1, 'Wh', 4, 51, 10, now() - interval '1 day'),
 ('${D}', 'SCT', 'e', 1, 'Wh', -2, 7, 10, now() - interval '10 days'),       -- antiga sem cartão (boot negativo): sai
 ('${D}', 'MPU', 'v', 1, 'g', -1, 3, 10, now() - interval '10 days');        -- sensor só sem cartão, antiga: sai
INSERT INTO public.device_boots (device_id, boot_id, motivo, recebido_em) VALUES
 ('${D}', 3, 1, now() - interval '10 days'), ('${D}', 4, 1, now() - interval '9 days');`);
const script = fs.readFileSync(RAIZ + '/database/limpeza-telemetria.sql', 'utf8').replace(/\r/g, '');
const linhas = script.split('\n');
const ini = linhas.findIndex(l => l.startsWith('-- DO $limpeza$')), fim = linhas.findIndex(l => l.startsWith('-- $limpeza$;'));
const bloco = linhas.slice(ini, fim + 1).map(l => l.slice(3)).join('\n');
await db.exec(bloco);
const t = (await db.query(`SELECT sensor_id, amostra FROM public.telemetry ORDER BY sensor_id, amostra`)).rows.map(r => r.sensor_id + ':' + r.amostra);
assert.deepEqual(t, ['AHT10:20000', 'AHT10:20001', 'SCT:50', 'SCT:51']);
console.log('  ok - limpeza apagou só o que saiu da janela da sincronização ou não veio do cartão: ' + t.join(', '));
const b = (await db.query(`SELECT boot_id FROM public.device_boots`)).rows.map(r => r.boot_id);
assert.deepEqual(b, [4]);
console.log('  ok - limpeza manteve o maior boot_id em device_boots (' + b + ')');
const s = (await db.query(`SELECT public.telemetria_sync($1) AS r`, [D])).rows[0].r;
assert.equal(s.sensores.AHT10.ultima, 20001);
assert.equal(JSON.stringify(s.sensores.SCT.faltam), '[]', 'a limpeza não abriu lacuna dentro da janela');
assert.equal(s.boot_id, 4);
console.log('  ok - depois da limpeza a sincronização não vê lacunas novas (nada a reenviar do cartão)');
