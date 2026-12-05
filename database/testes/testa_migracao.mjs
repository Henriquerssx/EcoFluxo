// Rodar em database/testes: npm install (uma vez) e npm test. Base: schema-v1.1.sql (o schema antes da migração).
// Teste da migração do envio pelo cartão em PostgreSQL real (PGlite): banco antigo -> migração ->
// conferência dos dados -> funções de sincronização e reconstrução da hora.
import { PGlite } from '@electric-sql/pglite';
import fs from 'node:fs';
import assert from 'node:assert/strict';

const RAIZ = process.argv[2];
const db = new PGlite();
const q = async (sql, p) => (await db.query(sql, p)).rows;
let ok = 0;
const confere = (cond, msg) => { assert.ok(cond, msg); ok++; console.log('  ok - ' + msg); };

const SUPABASE = `
CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role;
CREATE SCHEMA auth; CREATE TABLE auth.users (id UUID PRIMARY KEY);
CREATE FUNCTION auth.uid() RETURNS UUID LANGUAGE sql AS 'SELECT NULL::uuid';`;
const semExtensao = s => s.replace(/^CREATE EXTENSION.*$/gm, '');

await db.exec(SUPABASE);
await db.exec(semExtensao(fs.readFileSync(process.argv[3], 'utf8')));   // schema antigo
console.log('schema antigo carregado');

const L = 'bac00000-0000-4000-8000-000000000001', A = 'bac00000-0000-4000-8000-000000000013', D = 'bac00000-0000-4000-8000-000000000021';
await db.exec(`
INSERT INTO public.locations (id, name, building_name) VALUES ('${L}', 'Bancada', 'Bancada de testes');
INSERT INTO public.assets (id, asset_code, name, asset_type, location_id) VALUES ('${A}', 'HVAC-01', 'Ar', 'HVAC', '${L}');
INSERT INTO public.devices (id, device_code, mac_address, asset_id, location_id, firmware_version, sampling_interval_s)
VALUES ('${D}', 'esp32-bancada-01', 'AA:BB', '${A}', '${L}', 'v', 10);`);

// Linha antiga: (sensor, tipo, boot, amostra, uptime, valor, minuto)
const ins = (s, b, am, up, v, min, extra = '') => db.query(
  `INSERT INTO public.telemetry (device_id, sensor_id, tipo_medicao, valor, unidade, boot_id, amostra, uptime_s, hora_valida, recorded_at)
   VALUES ($1, $2, 'temperatura_ambiente', $3, 'C', $4, $5, $6, true, timestamptz '2026-11-01 10:00:00+00' + ($7 || ' minutes')::interval) RETURNING id`,
  [D, s, v, b, am, up, String(min)]).then(r => r.rows[0].id);

// A. boot_id 0 em dois boots físicos, amostra recomeçando (mesmos valores: NÃO são cópias).
for (const [am, up, min] of [[1, 10, 0], [2, 20, 1], [3, 30, 2]]) await ins('AHT10', 0, am, up, 25, min);
for (const [am, up, min] of [[1, 10, 10], [2, 20, 11], [3, 30, 12]]) await ins('AHT10', 0, am, up, 25, min);
// B. cópia real (reenvio do cartão): mesma chave, uptime e valor, outro recorded_at; alerta na cópia.
const original = await ins('SCT', 5, 100, 1000, 3.5, 20);
const copia = await ins('SCT', 5, 100, 1000, 3.5, 25);
await db.query(`INSERT INTO public.alerts (asset_id, device_id, telemetry_id, tipo_medicao, measured_value, unidade, severity, status, title, message)
                VALUES ($1, $2, $3, 'corrente_rms', 3.5, 'A', 'Atenção', 'PENDENTE', 't', 'm')`, [A, D, copia]);
// C. troca do cartão por um vazio: boot 1 reaproveitado, valores diferentes.
for (const [am, up, min] of [[1, 5, 30], [2, 15, 31]]) await ins('YF', 1, am, up, 1, min);
for (const [am, up, min] of [[1, 6, 40], [2, 16, 41]]) await ins('YF', 1, am, up, 2, min);
// D. boot normal, nada a mudar.
for (const [am, up, min] of [[200, 50, 50], [201, 60, 51], [202, 70, 52]]) await ins('VL53', 7, am, up, 0, min);
// E. amostra nula.
await db.query(`INSERT INTO public.telemetry (device_id, sensor_id, tipo_medicao, valor, unidade, boot_id, amostra, uptime_s, recorded_at)
                VALUES ($1, 'MPU', 'vibracao_rms', 0.1, 'g', 7, NULL, 55, '2026-11-01 10:51:30+00')`, [D]);
const antes = (await q('SELECT COUNT(*)::int n FROM public.telemetry'))[0].n;
console.log('dados antigos: ' + antes + ' linhas');

// Migração inteira (passos 1 a 4; o 5 é comentado).
await db.exec(fs.readFileSync(RAIZ + '/database/migracao-envio-sd.sql', 'utf8'));
console.log('migração aplicada');

const depois = (await q('SELECT COUNT(*)::int n FROM public.telemetry'))[0].n;
confere(depois === antes - 1, 'só a cópia real foi apagada (' + antes + ' -> ' + depois + ')');
confere((await q('SELECT 1 FROM public.telemetry WHERE id = $1', [copia])).length === 0, 'a cópia saiu e o original ficou');
confere((await q('SELECT telemetry_id FROM public.alerts'))[0].telemetry_id == original, 'o alerta da cópia passou a apontar para o original');
const a = await q(`SELECT DISTINCT boot_id FROM public.telemetry WHERE sensor_id = 'AHT10' ORDER BY 1`);
confere(a.length === 2 && a.every(r => r.boot_id < 0), 'boot_id 0 em dois boots físicos virou dois boot_id negativos: ' + a.map(r => r.boot_id));
const c = await q(`SELECT DISTINCT boot_id FROM public.telemetry WHERE sensor_id = 'YF' ORDER BY 1`);
confere(c.length === 2 && c[0].boot_id < 0 && c[1].boot_id === 1, 'troca do cartão: a sequência antiga virou negativa e a mais recente manteve o boot 1: ' + c.map(r => r.boot_id));
const yfNova = await q(`SELECT valor::int v FROM public.telemetry WHERE sensor_id = 'YF' AND boot_id = 1 ORDER BY amostra`);
confere(yfNova.every(r => r.v === 2), 'a sequência que ficou com boot 1 é a do cartão novo (valores 2)');
confere((await q(`SELECT DISTINCT boot_id FROM public.telemetry WHERE sensor_id = 'VL53'`))[0].boot_id === 7, 'boot normal (7) ficou como estava');
confere((await q(`SELECT amostra, boot_id FROM public.telemetry WHERE sensor_id = 'MPU'`))[0].amostra < 0, 'amostra nula virou -id');
confere((await q(`SELECT COUNT(*)::int n FROM public.telemetry WHERE hora_origem <> 'legado'`))[0].n === 0, 'todas as linhas antigas ficaram legado');
const reg = await q('SELECT acao, COUNT(*)::int n FROM public.telemetry_migracao_sd GROUP BY acao ORDER BY acao');
confere(reg.find(r => r.acao === 'apagada')?.n === 1, 'registro da migração guarda a linha apagada');
confere((await q(`SELECT topico_mqtt FROM public.devices`))[0].topico_mqtt === 'jll/predio-01/bancada-01', 'tópico MQTT da bancada cadastrado');

// ---------- Depois da migração: firmware novo ----------
const nova = (s, b, am, up, origem, minuto, v = 1) => db.query(
  `INSERT INTO public.telemetry (device_id, sensor_id, tipo_medicao, valor, unidade, boot_id, amostra, uptime_s, hora_valida, hora_origem, recorded_at)
   VALUES ($1, $2, 'temperatura_ambiente', $3, 'C', $4, $5, $6, $7 = 'dispositivo', $7, timestamptz '2026-11-30 12:00:00+00' + ($8 || ' seconds')::interval)`,
  [D, s, v, b, am, up, origem, String(minuto)]);

// Sincronização: amostras 300..310 do boot 8 sem 305 e 306.
for (let am = 300; am <= 310; am++) if (am !== 305 && am !== 306) await nova('AHT10', 8, am, am * 10, 'dispositivo', am);
await db.query('INSERT INTO public.device_boots (device_id, boot_id, motivo) VALUES ($1, 12, 1)', [D]);
const sync = (await q('SELECT public.telemetria_sync($1) AS r', [D]))[0].r;
confere(sync.sensores.AHT10.ultima === 310 && JSON.stringify(sync.sensores.AHT10.faltam) === '[[305,306]]', 'sync: última 310 e falta [305,306]');
confere(sync.boot_id === 12, 'sync: boot_id considera device_boots (12)');
confere(!('MPU' in sync.sensores), 'sync: sensor só com histórico sem cartão (negativo) fica fora');
confere(sync.sensores.YF?.ultima === 2, 'sync: a sequência do cartão atual (YF, boot 1) continua visível, sem reenvio');
const syncApos = (await q(`SELECT public.telemetria_sync($1, 17280, 5, '{"AHT10": 306}'::jsonb) AS r`, [D]))[0].r;
confere(syncApos.sensores.AHT10.faltam.length === 0, 'sync: "apos" descarta o intervalo já tentado');

// Reconstrução: boot 20 com NTP (início 12:00:00 - 0); boot 21 reinício curto (motivo 4) sem hora;
// boot 22 corte de energia (motivo 1) sem hora; boot 23 com NTP.
const T0 = 100000; // segundos depois de 12:00 para o boot 20
for (const up of [10, 20, 30]) await nova('SCT', 20, 1000 + up, up, 'dispositivo', T0 + up);
for (const up of [5, 15]) await nova('SCT', 21, 2000 + up, up, 'recepcao', 900000 + up);       // chegou bem depois
for (const up of [5, 15]) await nova('SCT', 22, 3000 + up, up, 'recepcao', 900100 + up);
for (const up of [10, 20]) await nova('SCT', 23, 4000 + up, up, 'dispositivo', T0 + 500 + up); // boot 23 começa em T0+500
await db.exec(`INSERT INTO public.device_boots (device_id, boot_id, motivo) VALUES ('${D}', 21, 4), ('${D}', 22, 1), ('${D}', 23, 1)`);
let r = (await q('SELECT public.telemetria_reconstroi_horas($1) AS r', [D]))[0].r;
confere(r.restam === 0 && r.atualizadas === 4, 'reconstrução: 4 linhas sem hora atualizadas, nenhuma restando');
const hora = async b => q(`SELECT uptime_s, hora_origem, EXTRACT(EPOCH FROM recorded_at - timestamptz '2026-11-30 12:00:00+00')::int s FROM public.telemetry WHERE boot_id = $1 AND sensor_id = 'SCT' ORDER BY uptime_s`, [b]);
const b21 = await hora(21), b22 = await hora(22);
confere(b21[0].hora_origem === 'reconstruida' && b21[0].s === T0 + 30 + 5, 'boot 21 (reinício curto) começa no fim do 20: reconstruida em T0+35');
confere(b22[0].hora_origem === 'estimada' && b22[0].s === T0 + 30 + 15 + 5, 'boot 22 (corte de energia) encaixado após o 21: estimada em T0+50');

// Linhas atrasadas do boot 21 (uptime 40): o fim do 21 muda e o boot 22 precisa ser recalculado.
await nova('SCT', 21, 2040, 40, 'recepcao', 950000);
r = (await q('SELECT public.telemetria_reconstroi_horas($1) AS r', [D]))[0].r;
const b22b = await hora(22);
confere(b22b[0].s === T0 + 30 + 40 + 5, 'linha atrasada do boot 21 recalcula o boot 22 (T0+75): ' + b22b[0].s);
confere(r.restam === 0, 'nada à espera depois da linha atrasada');
const legadoMexido = (await q(`SELECT COUNT(*)::int n FROM public.telemetry WHERE hora_origem = 'legado' AND recorded_at > '2026-11-02'`))[0].n;
confere(legadoMexido === 0, 'reconstrução não toca nas linhas legado');

// Chave única nova: reenvio do cartão (mesma chave, outra hora) é descartado.
await db.query(`INSERT INTO public.telemetry (device_id, sensor_id, tipo_medicao, valor, unidade, boot_id, amostra, uptime_s, hora_origem, recorded_at)
  VALUES ($1, 'AHT10', 'temperatura_ambiente', 1, 'C', 8, 300, 3000, 'recepcao', now())
  ON CONFLICT (device_id, sensor_id, amostra, boot_id, tipo_medicao) DO NOTHING`, [D]);
confere((await q(`SELECT COUNT(*)::int n FROM public.telemetry WHERE boot_id = 8 AND amostra = 300`))[0].n === 1, 'chave nova: reenvio do cartão não duplica');

// Alerta reapontado é devolvido pelo desfazer (registrado em telemetry_migracao_sd.alertas).
const reg2 = await q(`SELECT alertas FROM public.telemetry_migracao_sd WHERE acao = 'apagada'`);
confere(reg2[0].alertas?.length === 1, 'registro da migração guarda o alerta que apontava para a cópia');

// Volume: 60 mil linhas antigas (boot 0 em vários boots, cartão trocado e cópias) migram em tempo curto.
const big = new PGlite();
await big.exec(SUPABASE);
await big.exec(semExtensao(fs.readFileSync(process.argv[3], 'utf8')));
await big.exec(`INSERT INTO public.locations (id, name, building_name) VALUES ('${L}', 'B', 'B');
INSERT INTO public.devices (id, device_code, mac_address, location_id, firmware_version, sampling_interval_s) VALUES ('${D}', 'esp32-bancada-01', 'AA', '${L}', 'v', 10);
INSERT INTO public.telemetry (device_id, sensor_id, tipo_medicao, valor, unidade, boot_id, amostra, uptime_s, recorded_at)
SELECT '${D}', 'S' || (g % 12), 't', (g % 7), 'u',
       CASE WHEN g < 20000 THEN 0 ELSE 1 + (g / 20000) END,
       (g / 12) % 1500 + 1, ((g / 12) % 1500 + 1) * 10, timestamptz '2026-11-01' + g * interval '1 second'
FROM generate_series(0, 59999) g;
INSERT INTO public.telemetry (device_id, sensor_id, tipo_medicao, valor, unidade, boot_id, amostra, uptime_s, recorded_at)
SELECT device_id, sensor_id, tipo_medicao, valor, unidade, boot_id, amostra, uptime_s, recorded_at + interval '1 day'
FROM public.telemetry WHERE boot_id = 3 AND amostra <= 50;`);
const t0 = Date.now();
await big.exec(fs.readFileSync(RAIZ + '/database/migracao-envio-sd.sql', 'utf8'));
const seg = (Date.now() - t0) / 1000;
const nBig = (await big.query('SELECT COUNT(*)::int n FROM public.telemetry')).rows[0].n;
confere(nBig === 60000 && seg < 60, 'volume: 60 mil linhas + 600 cópias migradas em ' + seg.toFixed(1) + ' s (PGlite), sobrando as 60 mil originais');

console.log('\n' + ok + ' conferências ok');
