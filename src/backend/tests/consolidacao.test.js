// Consolidação das leituras da bancada por ativo (models/consolidacao.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ativoDaLeitura, grupoDaMedicao, grupoDoAtivo } from '../models/consolidacao.js';

const L = 'loc-bancada';
const ativos = [
  { id: 'caixa', location_id: L, asset_type: 'CAIXA_DAGUA', specialty: 'hidraulica' },
  { id: 'quadro', location_id: L, asset_type: 'QUADRO_ELETRICO', specialty: 'eletrica' },
  { id: 'ar', location_id: L, asset_type: 'HVAC', specialty: 'climatizacao' },
  { id: 'pessoas', location_id: L, asset_type: 'PRESENCA', specialty: 'manutencao_geral' },
  { id: 'outro-predio', location_id: 'loc-2', asset_type: 'CAIXA_DAGUA', specialty: 'hidraulica' },
];
const esp32 = { asset_id: 'ar', location_id: L };

test('cada medição do firmware tem um grupo', () => {
  for (const [m, g] of [['vazao_instantanea', 'agua'], ['volume_acumulado', 'agua'], ['vazamento_detectado', 'agua'], ['corrente_rms', 'energia'],
    ['tensao_rms', 'energia'], ['potencia_ativa', 'energia'], ['energia_acumulada', 'energia'], ['temperatura_ambiente', 'climatizacao'],
    ['umidade_relativa', 'climatizacao'], ['passagens', 'presenca']]) assert.equal(grupoDaMedicao(m), g, m);
  assert.equal(grupoDaMedicao('desconhecida'), null);
});

test('grupo do ativo pelo tipo ou pela especialidade', () => {
  assert.equal(grupoDoAtivo({ asset_type: 'HIDROMETRO' }), 'agua');
  assert.equal(grupoDoAtivo({ asset_type: 'HVAC_CHILLER' }), 'climatizacao');
  assert.equal(grupoDoAtivo({ asset_type: 'MOTOR', specialty: 'eletrica' }), 'energia');
  assert.equal(grupoDoAtivo({ asset_type: 'OUTRO', specialty: 'manutencao_geral' }), null);
});

test("vazão vai para a caixa d'água, SCT-013 para a caixa de energia, temperatura para o ar e presença separada", () => {
  assert.equal(grupoDoAtivo({ asset_type: 'CAIXA_DAGUA' }), 'agua');
  assert.equal(ativoDaLeitura('vazao_instantanea', esp32, ativos), 'caixa');
  assert.equal(ativoDaLeitura('sinal_vazamento', esp32, ativos), 'caixa');
  assert.equal(ativoDaLeitura('potencia_ativa', esp32, ativos), 'quadro');
  assert.equal(ativoDaLeitura('temperatura_ambiente', esp32, ativos), 'ar');
  assert.equal(ativoDaLeitura('umidade_relativa', esp32, ativos), 'ar');
  assert.equal(ativoDaLeitura('passagens', esp32, ativos), 'pessoas', 'presença não vai para o ar-condicionado');
});

test('sem ativo do grupo no local, a leitura fica no ativo do dispositivo', () => {
  const soAr = ativos.filter(a => a.id === 'ar' || a.id === 'outro-predio');
  assert.equal(ativoDaLeitura('vazao_instantanea', esp32, soAr), 'ar', 'não usa a bomba de outro prédio');
  assert.equal(ativoDaLeitura('medicao_nova', esp32, ativos), 'ar');
});
