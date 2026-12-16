// Cartão de vibração do ar-condicionado (GET /api/vibracao) com repositórios simulados (sem banco):
// leitura atual com os eixos, falha do sensor, limites efetivos, série em janelas e escopo do técnico.
import { test, mock } from 'node:test';
import assert from 'node:assert/strict';

const AGORA = Date.now();
const iso = ms => new Date(ms).toISOString();
const inteli = { id: 'l1', name: 'Sala 1', building_name: 'Inteli' };
const outro = { id: 'l2', name: 'Sala 2', building_name: 'Outro prédio' };
const ativos = [
  { id: 'ar', asset_code: 'HVAC-01', name: 'Ar-condicionado', asset_type: 'HVAC', specialty: 'climatizacao', location_id: 'l1', locations: inteli },
  { id: 'ar2', asset_code: 'HVAC-02', name: 'Ar-condicionado 2', asset_type: 'HVAC', specialty: 'climatizacao', location_id: 'l2', locations: outro },
  { id: 'bomba', asset_code: 'CAIXA-AGUA-01', name: "Caixa d'água", asset_type: 'CAIXA_DAGUA', specialty: 'hidraulica', location_id: 'l1', locations: inteli },
];
const dispositivos = [
  { id: 'd1', device_code: 'esp32-bancada-01', asset_id: 'ar', location_id: 'l1', sampling_interval_s: 10 },
  { id: 'd2', device_code: 'esp32-sala-02', asset_id: 'ar2', location_id: 'l2', sampling_interval_s: 10 },
];
const l = (asset, tipo, valor, msAtras, status = 'STATUS_NORMAL', device = 'd1') => ({ device_id: device, asset_id: asset, sensor_id: 'MPU-6050', tipo_medicao: tipo, valor: String(valor), unidade: 'g', status, recorded_at: iso(AGORA - msAtras) });
const ultimas = [
  l('ar', 'vibracao_rms', 0.612, 5000), l('ar', 'vibracao_rms_x', 0.1, 5000), l('ar', 'vibracao_rms_y', 0.2, 5000), l('ar', 'vibracao_rms_z', 0.58, 5000),
  l('ar', 'vibracao_rms', 0.3, 15000),
  l('ar2', 'vibracao_rms', 0, 10 * 60000, 'STATUS_SENSOR_FAULT', 'd2'), l('ar2', 'vibracao_rms_x', 0, 10 * 60000, 'STATUS_SENSOR_FAULT', 'd2'),
];
let pedidos = [];
mock.module('../repositories/ativoRepository.js', { namedExports: { listarComLocal: async () => ativos } });
mock.module('../repositories/dispositivoRepository.js', { namedExports: { listarAtivos: async () => dispositivos } });
mock.module('../repositories/alertaRepository.js', {
  namedExports: { listarLimiares: async () => [{ asset_type: 'HVAC', location_id: 'l1', tipo_medicao: 'vibracao_rms', attention_threshold: 0.4, critical_threshold: 0.8 }] },
});
mock.module('../repositories/telemetriaRepository.js', {
  namedExports: {
    ultimasDosAtivosDe: async (ids, tipos, limite) => { pedidos.push(['ultimas', ids, tipos, limite]); return ultimas.filter(x => ids.includes(x.asset_id)); },
    leiturasValidasDosAtivos: async (ids, tipo, desde, maximo) => {
      pedidos.push(['serie', ids, tipo, desde, maximo]);
      return [l('ar', 'vibracao_rms', 0.2, 50 * 60000), l('ar', 'vibracao_rms', 0.5, 49 * 60000), l('ar', 'vibracao_rms', 0.3, 5000)].filter(x => ids.includes(x.asset_id));
    },
  },
});

const { montarVibracao } = await import('../services/vibracaoService.js');
const { horasPedidas, leituraAtual, limiaresVibracao, serieEmJanelas } = await import('../models/vibracao.js');
const gestor = { id: 'g', perfil: 'gestor' };

test('Vibração (gestão): só ativos de climatização, com leitura atual, eixos e limites efetivos', async () => {
  pedidos = [];
  const r = await montarVibracao(gestor, {});
  assert.equal(r.horas, 6);
  assert.equal(r.janelaMin, 10);
  assert.deepEqual(r.ativos.map(a => a.codigo), ['HVAC-01', 'HVAC-02'], 'a caixa d\'água fica de fora');
  const ar = r.ativos[0];
  assert.deepEqual([ar.atual.valor, ar.atual.eixos, ar.atual.dispositivo, ar.atual.semSinal], [0.612, { x: 0.1, y: 0.2, z: 0.58 }, 'esp32-bancada-01', false]);
  assert.deepEqual(ar.limiares, { atencao: 0.4, critico: 0.8, origem: 'cadastro' }, 'cadastro da gestão no local');
  assert.deepEqual(r.ativos[1].limiares, { atencao: 0.5, critico: 1, origem: 'padrao' }, 'sem cadastro: padrão ISO 10816');
  assert.deepEqual(ar.serie.map(p => p.valor).at(-1), 0.3);
  assert.ok(ar.serie.some(p => p.valor === 0.5), 'maior valor da janela');
  const serie = pedidos.find(p => p[0] === 'serie');
  assert.equal(serie[2], 'vibracao_rms');
  assert.ok(Math.abs(Date.parse(serie[3]) - (AGORA - 6 * 3600000)) < 5000, 'janela de 6 h');
});

test('Vibração: falha do sensor vem sem valor e marcada sem sinal depois do heartbeat', async () => {
  const r = await montarVibracao(gestor, { horas: '1' });
  const ar2 = r.ativos[1];
  assert.equal(r.janelaMin, 2);
  assert.deepEqual([ar2.atual.status, ar2.atual.valor, ar2.atual.eixos], ['STATUS_SENSOR_FAULT', null, { x: null, y: null, z: null }]);
  assert.equal(ar2.atual.semSinal, true, '10 min sem leitura > 3 ciclos de 10 s');
  assert.deepEqual(ar2.serie, []);
});

test('Vibração (técnico): só os prédios dele', async () => {
  const r = await montarVibracao({ id: 't', perfil: 'tecnico', predios: ['Outro prédio'] }, {});
  assert.deepEqual(r.ativos.map(a => a.codigo), ['HVAC-02']);
  const nenhum = await montarVibracao({ id: 't', perfil: 'tecnico' }, {});
  assert.deepEqual(nenhum.ativos, []);
});

test('Vibração: período inválido responde 400', async () => {
  for (const h of ['2', 'abc', '-6', ['1', '6']]) {
    await assert.rejects(montarVibracao(gestor, { horas: h }), e => e.status === 400 && /Período inválido/.test(e.message), String(h));
  }
  assert.equal(horasPedidas(undefined), 6);
  assert.equal(horasPedidas('24'), 24);
});

test('Vibração (regras puras): leitura atual, série em janelas e limites', () => {
  assert.equal(leituraAtual([]), null);
  assert.equal(leituraAtual([l('ar', 'vibracao_rms_x', 0.1, 0)]), null, 'sem a resultante não há leitura atual');
  const eixoAntigo = leituraAtual([l('ar', 'vibracao_rms', 0.2, 0), l('ar', 'vibracao_rms_x', 0.9, 5 * 60000)]);
  assert.equal(eixoAntigo.eixos.x, null, 'eixo de outro ciclo não entra');
  const base = Date.UTC(2026, 11, 16, 12, 0, 0);
  const s = serieEmJanelas([
    { valor: '0.1', recorded_at: iso(base) }, { valor: '0.4', recorded_at: iso(base + 60000) }, { valor: 'x', recorded_at: iso(base) },
    { valor: '0.2', recorded_at: iso(base + 25 * 60000) },
  ], 10);
  assert.deepEqual(s, [{ em: iso(base), valor: 0.4 }, { em: iso(base + 20 * 60000), valor: 0.2 }], 'janela vazia fica de fora');
  assert.deepEqual(limiaresVibracao({ asset_type: 'HVAC', location_id: 'l9' }), { atencao: 0.5, critico: 1, origem: 'padrao' });
});
