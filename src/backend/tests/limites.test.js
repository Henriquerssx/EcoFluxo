// Limites de alerta e avisos da gestão (RF08 / RF09) com o banco simulado.
import { test, mock } from 'node:test';
import assert from 'node:assert/strict';

const loc = { id: 'l1', name: 'Laboratório', building_name: 'Bancada de testes' };
const ativos = [
  { id: '11111111-1111-4111-8111-111111111111', asset_code: 'QUADRO-01', name: 'Caixa de energia', asset_type: 'QUADRO_ELETRICO', specialty: 'eletrica', location_id: 'l1', locations: loc },
  { id: '22222222-2222-4222-8222-222222222222', asset_code: 'HVAC-01', name: 'Ar-condicionado', asset_type: 'HVAC', specialty: 'climatizacao', location_id: 'l1', locations: loc },
];
let limiares = [];
const salvos = [], removidos = [], inseridos = [], auditados = [];
let recargas = 0;

mock.module('../repositories/ativoRepository.js', { namedExports: { listarComLocal: async () => ativos } });
mock.module('../repositories/dispositivoRepository.js', { namedExports: { listarAtivos: async () => [{ id: 'd1', device_code: 'esp32-bancada-01', asset_id: ativos[1].id, location_id: 'l1' }] } });
mock.module('../repositories/alertaRepository.js', {
  namedExports: {
    listarLimiares: async () => limiares,
    nomesDosUsuarios: async () => new Map([['u-gestor', 'Juliana Ribeiro']]),
    salvarLimiar: async l => { salvos.push(l); return { ...l, id: 'x' }; },
    removerLimiar: async (...a) => { removidos.push(a); return 1; },
    inserir: async a => { inseridos.push(a); return { ...a, id: 'al-1' }; },
  },
});
mock.module('../services/auditoriaService.js', { namedExports: { auditar: (req, e) => auditados.push(e) } });
mock.module('../services/motorAlertasService.js', { namedExports: { recarregarLimiares: () => { recargas++; }, comandoBipe: async () => true } });
mock.module('../services/eventosService.js', { namedExports: { emitir: () => {} } });
mock.module('../services/visaoGeralService.js', { namedExports: { invalidarCache: () => {} } });

const { montarLimites, salvarLimite, restaurarPadrao } = await import('../services/limitesService.js');
const { criarAviso } = await import('../services/avisosService.js');
const gestor = { id: 'u-gestor', perfil: 'gestor' };

test('Tela de limites: medições de cada ativo com padrão da norma e cadastro da gestão', async () => {
  limiares = [{ asset_type: 'QUADRO_ELETRICO', location_id: 'l1', tipo_medicao: 'corrente_rms', attention_threshold: 14, critical_threshold: 18, ack_timeout_minutes: 30, hysteresis_minutes: 60, updated_by: 'u-gestor', updated_at: '2026-11-26T12:00:00Z' }];
  const d = await montarLimites();
  assert.deepEqual(d.ativos.map(a => a.codigo), ['HVAC-01', 'QUADRO-01'], 'climatização antes de energia');
  const quadro = d.ativos[1];
  assert.deepEqual(quadro.medicoes.map(m => m.medicao), ['corrente_rms', 'tensao_rms', 'potencia_ativa']);
  const corrente = quadro.medicoes[0];
  assert.equal(corrente.cadastrado, true);
  assert.equal(corrente.atualizadoPor, 'Juliana Ribeiro');
  assert.deepEqual([corrente.faixas[0].atencao, corrente.faixas[0].critico, corrente.faixas[0].origem], [14, 18, 'cadastro']);
  const tensao = quadro.medicoes[1];
  assert.equal(tensao.cadastrado, false);
  assert.deepEqual(tensao.faixas.map(f => f.sentido), ['acima', 'abaixo'], 'tensão com os dois lados do padrão');
});

test('Salvar limite: valida a faixa, grava no local do ativo, recarrega o motor e audita', async () => {
  limiares = [];
  const id = ativos[0].id;
  await assert.rejects(salvarLimite(gestor, id, 'corrente_rms', { sentido: 'acima', atencao: 20, critico: 16, ackMin: 30, supressaoMin: 60 }), e => e.status === 400 && /menor que o crítico/.test(e.message));
  await assert.rejects(salvarLimite(gestor, id, 'temperatura_ambiente', { sentido: 'acima', atencao: 1, critico: 2, ackMin: 30, supressaoMin: 60 }), e => e.status === 400, 'medição de outro grupo');
  await assert.rejects(salvarLimite(gestor, 'nao-e-uuid', 'corrente_rms', {}), e => e.status === 400 || e.status === 404);
  await assert.rejects(salvarLimite(gestor, id, 'corrente_rms', { sentido: 'acima', atencao: 1, critico: 2, ackMin: 1, supressaoMin: 60 }), e => e.status === 400, 'escalonamento mínimo de 5 min');

  await assert.rejects(salvarLimite(gestor, id, 'corrente_rms', { sentido: 'acima', atencao: 90, critico: 150, ackMin: 30, supressaoMin: 2 }), e => e.status === 400 && /nunca dispararia/.test(e.message), 'SCT-013 mede até 100 A');
  assert.deepEqual(await salvarLimite(gestor, id, 'tensao_rms', { sentido: 'abaixo', atencao: 120, critico: 115, ackMin: 20, supressaoMin: 45 }), { ok: true });
  const l = salvos.at(-1);
  assert.deepEqual([l.location_id, l.asset_type, l.tipo_medicao, l.unidade, l.attention_threshold, l.critical_threshold, l.updated_by], ['l1', 'QUADRO_ELETRICO', 'tensao_rms', 'V', 120, 115, 'u-gestor']);
  assert.equal(recargas, 1);
  assert.equal(auditados.at(-1).acao, 'THRESHOLD_UPDATED');
  assert.deepEqual(auditados.at(-1).detalhes.depois, { atencao: 120, critico: 115, ackMin: 20, supressaoMin: 45 });

  assert.deepEqual(await restaurarPadrao(gestor, id, 'tensao_rms'), { ok: true });
  assert.deepEqual(removidos.at(-1), ['l1', 'QUADRO_ELETRICO', 'tensao_rms']);
  assert.equal(auditados.at(-1).acao, 'THRESHOLD_RESET');
});

test('Aviso da gestão: entra em alerts como "aviso", com o dispositivo do local, e vai para a auditoria', async () => {
  await assert.rejects(criarAviso(gestor, { ativoId: ativos[0].id, nivel: 'atencao', titulo: 'Oi', mensagem: 'curta' }, null), e => e.status === 400);
  const r = await criarAviso(gestor, { ativoId: ativos[0].id, nivel: 'critico', titulo: 'Trocar disjuntor do circuito 3', mensagem: 'Disjuntor aquecendo na inspeção de ontem. Trocar hoje.' }, null);
  assert.deepEqual(r, { id: 'al-1' });
  const a = inseridos.at(-1);
  assert.deepEqual([a.tipo_medicao, a.severity, a.status, a.device_id, a.asset_id], ['aviso', 'Crítico', 'PENDENTE', 'd1', ativos[0].id], 'sem dispositivo próprio, usa o do mesmo local');
  assert.equal(auditados.at(-1).acao, 'NOTICE_CREATED');
  assert.equal(auditados.at(-1).detalhes.alerta, 'al-1', 'o histórico da ficha encontra o evento pelo id do alerta');
});
