// Central de alertas e avisos (RF08, RN03, RN08, RNF02): leitura espúria, prioridade e entrega por perfil.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LIMITES_FISICOS, avaliar, leituraEspuria, limiaresPara, limiteFisicoPara } from '../models/regrasAlerta.js';
import { prioridade, tipoDoAlerta } from '../models/alerta.js';
import { adicionarCliente, emitir, podeReceber } from '../services/eventosService.js';
import { estadoDoAtivo } from '../models/ativo.js';

const hvac = { id: 'ar', asset_type: 'HVAC', specialty: 'climatizacao', location_id: 'l1' };
const quadro = { id: 'q', asset_type: 'QUADRO_ELETRICO', specialty: 'eletrica', location_id: 'l1' };

test('RN08: valor impossível é espúrio (vira falha de sensor e não gera alerta)', () => {
  assert.equal(leituraEspuria(150, limiteFisicoPara(hvac, 'temperatura_ambiente')), true, '150 °C passa do AHT10 (85 °C)');
  assert.equal(leituraEspuria(-60, limiteFisicoPara(hvac, 'temperatura_ambiente')), true);
  assert.equal(leituraEspuria(31, limiteFisicoPara(hvac, 'temperatura_ambiente')), false, '31 °C é real: vira alerta, não falha');
  assert.equal(leituraEspuria(120, limiteFisicoPara(hvac, 'umidade_relativa')), true, 'umidade acima de 100 %');
  assert.equal(leituraEspuria(500, limiteFisicoPara(quadro, 'corrente_rms')), true, 'SCT-013 mede até 100 A');
  assert.equal(leituraEspuria(-1, limiteFisicoPara(quadro, 'energia_acumulada')), true);
  assert.equal(leituraEspuria(1e9, limiteFisicoPara(quadro, 'energia_acumulada')), false, 'acumulado sem teto');
  assert.equal(leituraEspuria(NaN, [0, 1]), true);
  // O cadastro da gestão (asset_thresholds) troca a faixa física padrão.
  const cad = [{ asset_type: 'HVAC', location_id: 'l1', tipo_medicao: 'temperatura_ambiente', min_physical_limit: 0, max_physical_limit: 50 }];
  assert.deepEqual(limiteFisicoPara(hvac, 'temperatura_ambiente', cad), [0, 50]);
  assert.equal(leituraEspuria(60, limiteFisicoPara(hvac, 'temperatura_ambiente', cad)), true);
  // Sem a faixa física, 150 °C seria Crítico: por isso a ingestão rotula antes de o motor avaliar.
  assert.equal(avaliar(150, limiaresPara(hvac, 'temperatura_ambiente')).severidade, 'Crítico');
  assert.ok(Object.keys(LIMITES_FISICOS).length >= 10);
});

test('Alertas x avisos e prioridade na lista: Crítico, depois HVAC (RN03), depois Tier 1 (RNF02)', () => {
  assert.equal(tipoDoAlerta('temperatura_ambiente'), 'alerta');
  assert.equal(tipoDoAlerta('vazamento_detectado'), 'alerta');
  assert.equal(tipoDoAlerta('comunicacao'), 'aviso', 'sensor desconectado é aviso');
  assert.equal(tipoDoAlerta('aviso'), 'aviso');
  const lista = [
    { id: 'agua-atencao', nivel: 'atencao', hvac: false, tier1: true },
    { id: 'hvac-atencao', nivel: 'atencao', hvac: true, tier1: true },
    { id: 'presenca-atencao', nivel: 'atencao', hvac: false, tier1: false },
    { id: 'energia-critico', nivel: 'critico', hvac: false, tier1: false },
    { id: 'hvac-critico', nivel: 'critico', hvac: true, tier1: true },
  ].sort(prioridade);
  assert.deepEqual(lista.map(x => x.id), ['hvac-critico', 'energia-critico', 'hvac-atencao', 'agua-atencao', 'presenca-atencao']);
  const comAviso = [{ id: 'aviso-hvac', nivel: 'critico', tipo: 'aviso', hvac: true, tier1: true }, { id: 'falha-agua', nivel: 'critico', tipo: 'alerta', hvac: false, tier1: true }].sort(prioridade);
  assert.deepEqual(comAviso.map(x => x.id), ['falha-agua', 'aviso-hvac'], 'falha antes de aviso na mesma severidade');
});

test('Entrega em tempo real: gestor vê tudo, técnico só o prédio dele, consultor não recebe alertas', () => {
  const alerta = { id: 'a', titulo: 'Temperatura alta', predio: 'Bancada de testes' };
  assert.equal(podeReceber({ perfil: 'gestor', predios: [] }, 'alerta', alerta), true);
  assert.equal(podeReceber({ perfil: 'tecnico', predios: ['Bancada de testes'] }, 'alerta', alerta), true);
  assert.equal(podeReceber({ perfil: 'tecnico', predios: ['Outro prédio'] }, 'alerta', alerta), false);
  assert.equal(podeReceber({ perfil: 'consultor', predios: [] }, 'alerta', alerta), false);
  assert.equal(podeReceber({ perfil: 'consultor', predios: [] }, 'telemetria', { gravadas: 3 }), true, 'leitura nova atualiza os indicadores');
});

test('SSE fail-closed: evento sem prédio não vai para técnico; consultor não recebe status nem botão', () => {
  const tec = { perfil: 'tecnico', predios: ['Bancada de testes'] };
  assert.equal(podeReceber(tec, 'alerta', { id: 'a', situacao: 'CONFIRMADO' }), false, 'sem prédio: fail-closed');
  assert.equal(podeReceber({ perfil: 'tecnico', predios: [] }, 'alerta', { id: 'a', predio: 'Bancada de testes' }), false, 'técnico sem prédios');
  assert.equal(podeReceber({ perfil: 'consultor', predios: [] }, 'status', {}), false);
  assert.equal(podeReceber({ perfil: 'consultor', predios: [] }, 'botao', {}), false);
  assert.equal(podeReceber(tec, 'status', {}), false, 'status e botão: tópico sem prédio, só o gestor');
  assert.equal(podeReceber({ perfil: 'gestor', predios: [] }, 'status', {}), true);
  assert.equal(podeReceber({ perfil: 'gestor', predios: [] }, 'buzzer', {}), true, 'buzzer da bancada: só o gestor');
  assert.equal(podeReceber(tec, 'buzzer', {}), false);
  assert.equal(podeReceber({ perfil: 'consultor', predios: [] }, 'buzzer', {}), false);
  assert.equal(podeReceber({ perfil: 'gestor', predios: [] }, 'tipo-novo', {}), false, 'tipo desconhecido: negado');
  assert.equal(podeReceber({ perfil: 'tecnico', predios: () => ['Bancada de testes'] }, 'alerta', { predio: 'Bancada de testes' }), true, 'prédios atuais (função)');
});

test('SSE: sessão que deixou de valer é desconectada no próprio envio', () => {
  const escrito = [];
  const res = (nome) => ({ on: () => {}, write: m => escrito.push([nome, m]), end: () => escrito.push([nome, 'FIM']) });
  const valida = res('valida'), vencida = res('vencida');
  adicionarCliente(valida, { perfil: 'gestor', predios: [] }, () => true);
  adicionarCliente(vencida, { perfil: 'gestor', predios: [] }, () => false);
  emitir('alerta', { id: 'x', predio: 'Bancada de testes' });
  assert.deepEqual(escrito.map(e => e[0] + (e[1] === 'FIM' ? ':fim' : '')), ['valida', 'vencida:fim']);
  const quebrada = { on: () => {}, write: () => { throw new Error('socket fechado'); }, end: () => {} };
  adicionarCliente(quebrada, { perfil: 'gestor', predios: [] }, () => true);
  assert.doesNotThrow(() => emitir('telemetria', { gravadas: 1 }), 'erro de escrita não derruba o envio');
});

test('Aviso aberto não muda o estado do ativo nem a disponibilidade', () => {
  const ativo = { last_communication_at: new Date().toISOString() };
  const aviso = { status: 'PENDENTE', tipo_medicao: 'aviso', severity: 'Crítico', escalated_to_critical: false };
  const comunicacao = { status: 'PENDENTE', tipo_medicao: 'comunicacao', severity: 'Atenção', escalated_to_critical: false };
  assert.equal(estadoDoAtivo(ativo, [aviso, comunicacao], Date.now(), 90), 'normal');
  assert.equal(estadoDoAtivo(ativo, [aviso, { status: 'PENDENTE', tipo_medicao: 'temperatura_ambiente', severity: 'Atenção', escalated_to_critical: false }], Date.now(), 90), 'atencao');
});

test('Linha só com limites físicos não substitui os limites de alerta do padrão', () => {
  const so = [{ asset_type: 'HVAC', location_id: 'l1', tipo_medicao: 'temperatura_ambiente', min_physical_limit: 0, max_physical_limit: 50, attention_threshold: null, critical_threshold: null }];
  const l = limiaresPara(hvac, 'temperatura_ambiente', so);
  assert.equal(l[0].origem, 'padrao');
  assert.equal(avaliar(31, l).severidade, 'Crítico');
});
