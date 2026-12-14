// Motor de alertas e atendimento do técnico (RF08 / RF09), sem banco.
import { test, mock } from 'node:test';
import assert from 'node:assert/strict';
import { avaliar, categoriaDa, deveSuprimir, erroDaFaixa, escalonaEm, lerNotaTecnica, limiaresPara, notaTecnica, prazoConfirmacaoMin, precisaEscalonar, sentidoDoCadastro, textoDoAlerta } from '../models/regrasAlerta.js';

const hvac = { id: 'ar', asset_code: 'HVAC-01', name: 'Ar-condicionado', asset_type: 'HVAC', specialty: 'climatizacao', location_id: 'l1' };
const quadro = { id: 'q', asset_code: 'QUADRO-01', name: 'Caixa de energia', asset_type: 'QUADRO_ELETRICO', specialty: 'eletrica', location_id: 'l1' };
const caixa = { id: 'c', asset_code: 'CAIXA-AGUA-01', name: "Caixa d'água", asset_type: 'CAIXA_DAGUA', specialty: 'hidraulica', location_id: 'l1' };

test('Limiares padrão (normas) e cadastro da gestão tem prioridade', () => {
  const t = limiaresPara(hvac, 'temperatura_ambiente');
  assert.equal(avaliar(26, t), null, '26 °C dentro do conforto');
  assert.equal(avaliar(28, t).severidade, 'Atenção');
  assert.equal(avaliar(31, t).severidade, 'Crítico');
  const cadastro = [{ asset_type: 'HVAC', location_id: 'l1', tipo_medicao: 'temperatura_ambiente', attention_threshold: '25', critical_threshold: '33', ack_timeout_minutes: 15, hysteresis_minutes: 30 }];
  const c = limiaresPara(hvac, 'temperatura_ambiente', cadastro);
  assert.equal(avaliar(26, c).severidade, 'Atenção', 'limiar cadastrado (CS02) vale no lugar do padrão');
  assert.equal(c[0].supressaoMin, 30);
  assert.equal(avaliar(14, limiaresPara(caixa, 'vazao_instantanea')).severidade, 'Atenção', 'alto consumo de água');
  assert.equal(avaliar(1, limiaresPara(caixa, 'vazamento_detectado')).severidade, 'Crítico', 'vazamento é sempre crítico');
  assert.equal(avaliar(0, limiaresPara(caixa, 'vazamento_detectado')), null);
  assert.equal(avaliar(105, limiaresPara(quadro, 'tensao_rms')).severidade, 'Crítico', 'subtensão abaixo de 110 V');
  assert.equal(avaliar(127, limiaresPara(quadro, 'tensao_rms')), null);
  assert.deepEqual(limiaresPara(hvac, 'passagens'), [], 'presença não gera alerta');
});

test('Limites da gestão: o cadastro troca só o lado dele; o outro lado segue o padrão', () => {
  // Tensão baixa cadastrada (crítico menor que atenção): 120/115 V. A alta continua 133/135 V (PRODIST).
  const baixa = [{ asset_type: 'QUADRO_ELETRICO', location_id: 'l1', tipo_medicao: 'tensao_rms', attention_threshold: 120, critical_threshold: 115, ack_timeout_minutes: 20, hysteresis_minutes: 45 }];
  assert.equal(sentidoDoCadastro(baixa[0]), 'abaixo');
  const l = limiaresPara(quadro, 'tensao_rms', baixa);
  assert.deepEqual(l.map(x => [x.sentido, x.origem]), [['abaixo', 'cadastro'], ['acima', 'padrao']]);
  assert.equal(avaliar(118, l).severidade, 'Atenção', '118 V já é atenção com o cadastro novo');
  assert.equal(avaliar(114, l).severidade, 'Crítico');
  assert.equal(avaliar(136, l).severidade, 'Crítico', 'tensão alta continua pelo padrão');
  assert.equal(avaliar(127, l), null);
  assert.equal(l[1].ackMin, 20, 'prazos do cadastro valem para a medição inteira');
  // Cadastro de outro local não vale para este ativo; o geral do tipo (sem local) vale.
  assert.equal(limiaresPara(quadro, 'tensao_rms', [{ ...baixa[0], location_id: 'outro' }])[0].origem, 'padrao');
  assert.equal(limiaresPara(quadro, 'tensao_rms', [{ ...baixa[0], location_id: null }])[0].origem, 'cadastro');
  // Medição sem padrão passa a alertar quando a gestão cadastra.
  const pres = { id: 'p', asset_type: 'PRESENCA', specialty: 'manutencao_geral', location_id: 'l1' };
  assert.equal(avaliar(40, limiaresPara(pres, 'passagens', [{ asset_type: 'PRESENCA', location_id: 'l1', tipo_medicao: 'passagens', attention_threshold: 30, critical_threshold: 50 }])).severidade, 'Atenção');
});

test('Faixa cadastrada: atenção antes do crítico no sentido escolhido', () => {
  assert.equal(erroDaFaixa({ sentido: 'acima', atencao: 27, critico: 30 }, 'temperatura_ambiente'), null);
  assert.equal(erroDaFaixa({ sentido: 'acima', atencao: null, critico: 30 }, 'temperatura_ambiente'), null, 'atenção é opcional acima');
  assert.match(erroDaFaixa({ sentido: 'acima', atencao: 31, critico: 30 }, 'temperatura_ambiente'), /menor que o crítico/);
  assert.match(erroDaFaixa({ sentido: 'abaixo', atencao: null, critico: 110 }, 'tensao_rms'), /informe também/);
  assert.match(erroDaFaixa({ sentido: 'abaixo', atencao: 100, critico: 110 }, 'tensao_rms'), /maior que o crítico/);
  assert.equal(erroDaFaixa({ sentido: 'abaixo', atencao: 117, critico: 110 }, 'tensao_rms'), null);
  assert.match(erroDaFaixa({ sentido: 'acima', atencao: 1, critico: null }, 'corrente_rms'), /crítico/);
  assert.equal(erroDaFaixa({ sentido: 'acima', atencao: null, critico: 1 }, 'vazamento_detectado'), null);
  assert.equal(categoriaDa('aviso'), 'aviso');
});

test('Texto do alerta em linguagem de cliente', () => {
  const r = avaliar(14.2, limiaresPara(caixa, 'vazao_instantanea'));
  const t = textoDoAlerta('vazao_instantanea', 14.2, 'L/min', r, caixa);
  assert.equal(t.titulo, 'Alto consumo de água');
  assert.match(t.mensagem, /14,2 L\/min, acima do limite de 12 L\/min/);
  assert.equal(textoDoAlerta('comunicacao', 12, 'min', null, hvac).titulo, 'Bancada sem comunicação');
});

test('Supressão de repetidos e escalonamento após 30 min', () => {
  const agora = Date.now();
  assert.equal(deveSuprimir(null, agora), false);
  assert.equal(deveSuprimir({ status: 'PENDENTE', created_at: new Date(agora - 5 * 3600000).toISOString() }, agora), true, 'aberto: não repete');
  assert.equal(deveSuprimir({ status: 'RESOLVIDO', created_at: new Date(agora - 3600000).toISOString(), resolved_at: new Date(agora - 60000).toISOString() }, agora), true, 'resolvido há 1 min: ainda no rearme de 2 min');
  assert.equal(deveSuprimir({ status: 'RESOLVIDO', created_at: new Date(agora - 3600000).toISOString(), resolved_at: new Date(agora - 3 * 60000).toISOString() }, agora), false, 'resolvido há 3 min: nova leitura alta vira alerta de novo');
  assert.equal(deveSuprimir({ status: 'RESOLVIDO', created_at: new Date(agora - 3600000).toISOString(), resolved_at: new Date(agora - 10 * 60000).toISOString() }, agora, 30), true, 'gestor pode aumentar a janela');
  assert.equal(deveSuprimir({ status: 'RESOLVIDO', created_at: new Date(agora - 3 * 3600000).toISOString(), resolved_at: new Date(agora - 2 * 3600000).toISOString() }, agora), false);
  assert.equal(precisaEscalonar({ status: 'PENDENTE', escalated_to_critical: false, created_at: new Date(agora - 31 * 60000).toISOString() }, agora), true);
  assert.equal(precisaEscalonar({ status: 'CONFIRMADO', escalated_to_critical: false, created_at: new Date(agora - 31 * 60000).toISOString() }, agora), false, 'em atendimento não escalona');
  assert.deepEqual(lerNotaTecnica(notaTecnica('OS-2026/123', 'Troca do filtro')), { os: 'OS-2026/123', descricao: 'Troca do filtro' });
});

test('Atendimento: só os prédios do técnico, na ordem aberto -> em atendimento -> resolvido', async () => {
  const L1 = { id: 'l1', name: 'Bancada', building_name: 'Bancada de testes', floor_sector: 'Lab' };
  const L2 = { id: 'l2', name: 'Torre', building_name: 'Outro prédio', floor_sector: '1' };
  const ativos = [{ ...hvac, is_tier_1: true, locations: L1 }, { ...quadro, id: 'q2', locations: L2, location_id: 'l2' }];
  const alerta = { id: '11111111-1111-4111-8111-111111111111', asset_id: 'ar', device_id: 'd1', tipo_medicao: 'temperatura_ambiente', measured_value: 31, unidade: 'C', severity: 'Crítico', status: 'PENDENTE', title: 'Temperatura alta', message: 'm', escalated_to_critical: false, created_at: new Date().toISOString() };
  const outro = { ...alerta, id: '22222222-2222-4222-8222-222222222222', asset_id: 'q2' };
  const auditados = [];
  const desligados = { led: [], buzzer: [] };
  mock.module('../repositories/alertaRepository.js', { namedExports: {
    listarAbertos: async () => [alerta, outro], buscar: async id => [alerta, outro].find(a => a.id === id) ?? null,
    atualizarSe: async (id, esperado, campos) => { const a = [alerta, outro].find(x => x.id === id); if (a.status !== esperado) return null; Object.assign(a, campos); return { ...a }; },
    eventosDoAlerta: async () => [], doAtivo: async () => [], listarLimiares: async () => [], nomesDosUsuarios: async () => new Map(),
  } });
  mock.module('../repositories/ativoRepository.js', { namedExports: { listarComLocal: async () => ativos } });
  mock.module('../repositories/dispositivoRepository.js', { namedExports: { listarAtivos: async () => [] } });
  mock.module('../repositories/telemetriaRepository.js', { namedExports: { ultimasDosAtivos: async () => [] } });
  mock.module('../services/ativosService.js', { namedExports: { montarAtivos: async () => ({ ciclosSemLeitura: 3, ativos: [] }) } });
  mock.module('../services/auditoriaService.js', { namedExports: { auditar: (req, e) => auditados.push(e) } });
  mock.module('../services/eventosService.js', { namedExports: { emitir: () => {} } });
  mock.module('../services/visaoGeralService.js', { namedExports: { invalidarCache: () => {} } });
  mock.module('../services/motorAlertasService.js', { namedExports: {
    talvezDesligarLed: async id => { desligados.led.push(id); },
    talvezDesligarBuzzer: async id => { desligados.buzzer.push(id); },
  } });
  const campo = await import('../services/campoService.js');
  const tecnico = { id: 'u-tec', perfil: 'tecnico', predios: ['Bancada de testes'] };

  const fila = await campo.montarCampo(tecnico);
  assert.deepEqual(fila.alertas.map(a => a.id), [alerta.id], 'só o alerta do prédio dele');
  assert.equal(fila.alertas[0].escalonaEm, null, 'Crítico desde a abertura não escala: sem contador');
  assert.equal(fila.alertas[0].categoria, 'temperatura');
  await assert.rejects(campo.fichaDoAlerta(outro.id, tecnico), { status: 404 }, 'alerta de outro prédio não aparece');
  await assert.rejects(campo.resolver(alerta.id, tecnico, { descricao: 'Limpeza do filtro e ajuste', os: 'OS-1' }), { status: 409 }, 'precisa iniciar antes');
  assert.equal((await campo.iniciarAtendimento(alerta.id, tecnico)).situacao, 'CONFIRMADO');
  assert.equal(alerta.acknowledged_by, 'u-tec');
  // Reenvio offline do mesmo técnico: mesmo resultado, sem auditar de novo; outro técnico continua barrado.
  assert.deepEqual(await campo.iniciarAtendimento(alerta.id, tecnico), { situacao: 'CONFIRMADO', repetido: true });
  await assert.rejects(campo.iniciarAtendimento(alerta.id, { ...tecnico, id: 'u-outro' }), { status: 409 });
  await assert.rejects(campo.resolver(alerta.id, tecnico, { descricao: 'curta', os: 'OS-1' }), { status: 400 });
  await assert.rejects(campo.resolver(alerta.id, { ...tecnico, id: 'u-outro' }, { descricao: 'Limpeza do filtro e ajuste', os: 'OS-7' }), { status: 409 }, 'só quem está com o atendimento resolve');
  await assert.rejects(campo.resolver(alerta.id, tecnico, { descricao: 'Limpeza do filtro e ajuste', os: 'OS 1;drop' }), { status: 400 }, 'OS com caracteres inválidos');
  assert.equal((await campo.resolver(alerta.id, tecnico, { descricao: 'Limpeza do filtro e ajuste do setpoint', os: 'OS-2026/0042' })).situacao, 'RESOLVIDO');
  assert.deepEqual(await campo.resolver(alerta.id, tecnico, { descricao: 'Limpeza do filtro e ajuste do setpoint', os: 'OS-2026/0042' }), { situacao: 'RESOLVIDO', repetido: true }, 'reenvio da mesma correção');
  await assert.rejects(campo.resolver(alerta.id, tecnico, { descricao: 'Outra correção diferente', os: 'OS-9' }), { status: 409 }, 'correção diferente num alerta resolvido continua conflito');
  assert.deepEqual(desligados, { led: ['d1'], buzzer: ['d1'] }, 'alerta Crítico resolvido aciona verificação de desligamento do LED e do buzzer');
  assert.match(alerta.technical_notes, /^OS JLL: OS-2026\/0042\n/);
  assert.deepEqual(auditados.map(a => [a.acao, a.usuarioId]), [['ALERT_IN_PROGRESS', 'u-tec'], ['ALERT_RESOLVED', 'u-tec']], 'toda mudança auditada com o usuário');
  const ficha = await campo.fichaDoAlerta(alerta.id, tecnico);
  assert.equal(ficha.alerta.nota.os, 'OS-2026/0042');
  assert.equal(ficha.ativo.edificio, 'Bancada de testes');
});

test('Contador do escalonamento (SP05): mesmo prazo e mesma regra do motor', () => {
  const aberto = Date.parse('2026-12-13T10:00:00.000Z');
  const base = { status: 'PENDENTE', escalated_to_critical: false, severity: 'Atenção', tipo_medicao: 'temperatura_ambiente', created_at: new Date(aberto).toISOString() };
  // Sem cadastro: 30 min. Com cadastro da gestão: o prazo do limite (ack_timeout_minutes).
  const ativo = { ...hvac, location_id: 'l1' };
  const cadastro = [{ asset_type: 'HVAC', location_id: 'l1', tipo_medicao: 'temperatura_ambiente', attention_threshold: 25, critical_threshold: 33, ack_timeout_minutes: 10 }];
  assert.equal(prazoConfirmacaoMin(ativo, 'temperatura_ambiente'), 30);
  assert.equal(prazoConfirmacaoMin(ativo, 'temperatura_ambiente', cadastro), 10);
  assert.equal(prazoConfirmacaoMin(undefined, 'temperatura_ambiente'), 30, 'ativo desconhecido: padrão');
  assert.equal(escalonaEm(base), '2026-12-13T10:30:00.000Z');
  assert.equal(escalonaEm(base, 10), '2026-12-13T10:10:00.000Z');
  // O contador zera exatamente quando o motor escalona.
  const fim = Date.parse(escalonaEm(base, 10));
  assert.equal(precisaEscalonar(base, fim - 1, 10), false);
  assert.equal(precisaEscalonar(base, fim, 10), true);
  // Sem contador: em atendimento, resolvido, já escalonado, Crítico desde a abertura, aviso e data inválida.
  assert.equal(escalonaEm({ ...base, status: 'CONFIRMADO' }), null);
  assert.equal(escalonaEm({ ...base, status: 'RESOLVIDO' }), null);
  assert.equal(escalonaEm({ ...base, escalated_to_critical: true }), null);
  assert.equal(escalonaEm({ ...base, severity: 'Crítico' }), null);
  for (const t of ['comunicacao', 'aviso', 'cartao_sd', 'falha_sensor']) assert.equal(escalonaEm({ ...base, tipo_medicao: t }), null, t + ' é aviso: não escala');
  assert.equal(escalonaEm({ ...base, created_at: 'quebrado' }), null);
});
