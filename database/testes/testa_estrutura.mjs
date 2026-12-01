// Rodar em database/testes: npm install (uma vez) e npm test. Base: schema-v1.1.sql (o schema antes da migração).
// (1) schema.sql novo == schema antigo + migração (colunas, restrições e índices);
// (2) o passo 5 (desfazer) devolve o banco ao estado anterior.
import { PGlite } from '@electric-sql/pglite';
import fs from 'node:fs';
import assert from 'node:assert/strict';

const [, , RAIZ, ANTIGO] = process.argv;
const SUPABASE = `CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role;
CREATE SCHEMA auth; CREATE TABLE auth.users (id UUID PRIMARY KEY);
CREATE FUNCTION auth.uid() RETURNS UUID LANGUAGE sql AS 'SELECT NULL::uuid';`;
const semExtensao = s => s.replace(/^CREATE EXTENSION.*$/gm, '');
const mig = fs.readFileSync(RAIZ + '/database/migracao-envio-sd.sql', 'utf8');
const novo = semExtensao(fs.readFileSync(RAIZ + '/database/schema.sql', 'utf8'));
const antigo = semExtensao(fs.readFileSync(ANTIGO, 'utf8'));

async function banco(...scripts) {
  const db = new PGlite();
  await db.exec(SUPABASE);
  for (const s of scripts) await db.exec(s);
  return db;
}
async function retrato(db) {
  const q = async s => (await db.query(s)).rows.map(r => JSON.stringify(r)).sort();
  return {
    colunas: await q(`SELECT table_name, column_name, data_type, is_nullable, column_default FROM information_schema.columns
                      WHERE table_schema = 'public' AND table_name IN ('telemetry', 'devices', 'device_boots') ORDER BY 1, 2`),
    restricoes: await q(`SELECT conrelid::regclass::text t, conname, pg_get_constraintdef(oid) d FROM pg_constraint
                         WHERE conrelid::regclass::text IN ('telemetry', 'devices', 'device_boots')`),
    indices: await q(`SELECT tablename, indexname, indexdef FROM pg_indexes WHERE schemaname = 'public' AND tablename IN ('telemetry', 'device_boots')`),
    funcoes: await q(`SELECT proname, md5(replace(prosrc, chr(13), '')), proacl::text, prosecdef, proconfig::text FROM pg_proc WHERE proname LIKE 'telemetria_%'`),
    rls: await q(`SELECT relname, relrowsecurity FROM pg_class WHERE relname IN ('telemetry', 'device_boots')`),
  };
}

const migrado = await banco(antigo, mig);
const doZero = await banco(novo);
await doZero.exec(novo);   // o schema novo continua idempotente (rodar duas vezes não quebra)
const a = await retrato(migrado), b = await retrato(doZero);
// A tabela de registro da migração só existe no banco migrado.
for (const k of Object.keys(a)) {
  const fora = x => x.filter(l => !l.includes('telemetry_migracao_sd'));
  assert.deepEqual(fora(a[k]), fora(b[k]), 'diferença em ' + k);
  console.log('  ok - schema novo e banco migrado iguais em ' + k);
}

// Desfazer: dados antigos -> migração -> passo 5.
const desfazer = mig.slice(mig.indexOf('-- PASSO 5.')).split('\n').filter(l => l.startsWith('-- ')).map(l => l.slice(3))
  .filter(l => !l.startsWith('PASSO') && !l.startsWith('=')).join('\n');
const db = await banco(antigo);
const D = 'bac00000-0000-4000-8000-000000000021';
await db.exec(`INSERT INTO public.locations (id, name, building_name) VALUES ('bac00000-0000-4000-8000-000000000001', 'B', 'B');
INSERT INTO public.devices (id, device_code, mac_address, location_id, firmware_version, sampling_interval_s)
VALUES ('${D}', 'esp32-bancada-01', 'AA', 'bac00000-0000-4000-8000-000000000001', 'v', 10);
INSERT INTO public.telemetry (device_id, sensor_id, tipo_medicao, valor, unidade, boot_id, amostra, uptime_s, recorded_at) VALUES
 ('${D}', 'S', 't', 1, 'C', 0, 1, 10, '2026-11-01 10:00'), ('${D}', 'S', 't', 1, 'C', 0, 1, 10, '2026-11-01 11:00'),
 ('${D}', 'S', 't', 2, 'C', 4, 9, 90, '2026-11-01 12:00'), ('${D}', 'S', 't', 2, 'C', 4, 9, 90, '2026-11-01 13:00'),
 ('${D}', 'S', 't', 3, 'C', NULL, NULL, NULL, '2026-11-01 14:00');`);
const antes = (await db.query(`SELECT id, boot_id, amostra, valor::text, recorded_at::text FROM public.telemetry ORDER BY id`)).rows;
await db.exec(mig);
await db.exec(desfazer);
const depois = (await db.query(`SELECT id, boot_id, amostra, valor::text, recorded_at::text FROM public.telemetry ORDER BY id`)).rows;
assert.deepEqual(depois, antes);
console.log('  ok - desfazer devolve as ' + antes.length + ' linhas com boot_id, amostra e hora originais');
const col = (await db.query(`SELECT 1 FROM information_schema.columns WHERE table_name = 'telemetry' AND column_name = 'hora_origem'`)).rows;
assert.equal(col.length, 0);
const chave = (await db.query(`SELECT pg_get_constraintdef(oid) d FROM pg_constraint WHERE conname = 'uq_telemetry_dedup'`)).rows[0].d;
assert.match(chave, /recorded_at/);
console.log('  ok - desfazer volta a chave antiga (' + chave + ') e remove hora_origem');
