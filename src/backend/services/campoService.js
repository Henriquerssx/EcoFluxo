// Visão do Técnico(a) de manutenção (RF08 / RF09): fila de alertas dos prédios sob a responsabilidade
// dele, ficha técnica do ativo com o histórico de eventos e o atendimento (aberto -> em atendimento ->
// resolvido), com a descrição da correção e o número da OS da JLL. A plataforma não abre nem fecha OS
// (RN02): só guarda a referência. Toda mudança vai para audit_logs com o usuário e o horário.
import * as alertasRepo from '../repositories/alertaRepository.js';
import * as ativosRepo from '../repositories/ativoRepository.js';
import * as dispositivosRepo from '../repositories/dispositivoRepository.js';
import * as telemetriaRepo from '../repositories/telemetriaRepository.js';
import { montarAtivos } from './ativosService.js';
import { auditar } from './auditoriaService.js';
import { emitir } from './eventosService.js';
import { invalidarCache } from './visaoGeralService.js';
import { talvezDesligarBuzzer, talvezDesligarLed } from './motorAlertasService.js';
import { siteDoAtivo } from '../models/ativo.js';
import { leituraDoAlerta, nivelDoAlerta, prioridade, tipoDoAlerta } from '../models/alerta.js';
import { grupoDoAtivo } from '../models/consolidacao.js';
import { CATEGORIAS, avaliar, categoriaDa, escalonaEm, limiaresPara, lerNotaTecnica, notaTecnica, prazoConfirmacaoMin } from '../models/regrasAlerta.js';
import { esquemaIdAlerta, esquemaResolucao } from '../models/sessao.js';

const falha = (mensagem, status) => Object.assign(new Error(mensagem), { status });

/** O técnico só atende os prédios dele (app_metadata.predios no Supabase Auth). */
const doPredio = (usuario, ativo) => !!ativo && (usuario.predios ?? []).includes(siteDoAtivo(ativo));

function resumoAlerta(a, ativo, agoraMs, cadastrados = []) {
  return {
    id: a.id,
    titulo: a.title,
    mensagem: a.message,
    categoria: categoriaDa(a.tipo_medicao),
    nomeCategoria: CATEGORIAS[categoriaDa(a.tipo_medicao)],
    ativo: ativo?.name ?? 'Ativo',
    codigo: ativo?.asset_code ?? '',
    tier1: !!ativo?.is_tier_1,
    hvac: !!ativo && grupoDoAtivo(ativo) === 'climatizacao',
    tipo: tipoDoAlerta(a.tipo_medicao),
    predio: ativo ? siteDoAtivo(ativo) : '',
    local: [...new Set([ativo ? siteDoAtivo(ativo) : '', ativo?.locations?.name, ativo?.locations?.floor_sector].filter(Boolean))].join(' · '),
    medicao: a.tipo_medicao,
    leitura: leituraDoAlerta(a),
    nivel: nivelDoAlerta(a),
    situacao: a.status,
    escalonado: !!a.escalated_to_critical,
    criadoEm: a.created_at,
    reconhecidoEm: a.acknowledged_at,
    resolvidoEm: a.resolved_at,
    haMin: Math.max(0, Math.floor((agoraMs - new Date(a.created_at).getTime()) / 60000)),
    // Contador do escalonamento (SP05): instante em que sobe para Crítico se ninguém confirmar.
    escalonaEm: escalonaEm(a, prazoConfirmacaoMin(ativo, a.tipo_medicao, cadastrados)),
  };
}

/** Fila: alertas abertos dos prédios do técnico, do mais crítico ao menos crítico (Tier 1 primeiro). */
export async function montarCampo(usuario) {
  const agoraMs = Date.now();
  const [ativos, abertos, telaAtivos, cadastrados] = await Promise.all([ativosRepo.listarComLocal(), alertasRepo.listarAbertos(), montarAtivos(), alertasRepo.listarLimiares().catch(() => [])]);
  const ativoPorId = new Map(ativos.map(a => [a.id, a]));
  const alertas = abertos
    .filter(a => doPredio(usuario, ativoPorId.get(a.asset_id)))
    .map(a => resumoAlerta(a, ativoPorId.get(a.asset_id), agoraMs, cadastrados))
    // Crítico primeiro; na mesma severidade, HVAC (RN03) e Tier 1 (RNF02); depois o mais antigo.
    .sort((x, y) => prioridade(x, y) || y.haMin - x.haMin);
  const predios = new Set(usuario.predios ?? []);
  return {
    atualizadoEm: new Date(agoraMs).toISOString(),
    predios: [...predios],
    ciclosSemLeitura: telaAtivos.ciclosSemLeitura,
    alertas,
    ativos: telaAtivos.ativos.filter(a => predios.has(a.site)).map(a => ({
      id: a.id, codigo: a.codigo, nome: a.nome, tipo: a.tipo, grupo: a.grupo, site: a.site, local: a.local, andar: a.andar,
      estado: a.estado, ultimaComunicacao: a.ultimaComunicacao, principal: a.principal, alertasAbertos: a.alertasAbertos,
    })),
  };
}

async function alertaDoTecnico(id, usuario, { todos = false } = {}) {
  if (!esquemaIdAlerta.safeParse(id).success) throw falha('Alerta não encontrado.', 404);
  const alerta = await alertasRepo.buscar(id);
  if (!alerta) throw falha('Alerta não encontrado.', 404);
  const ativo = (await ativosRepo.listarComLocal()).find(a => a.id === alerta.asset_id);
  // Alerta de outro prédio responde como inexistente, sem revelar que ele existe.
  if (!ativo || (!todos && !doPredio(usuario, ativo))) throw falha('Alerta não encontrado.', 404);
  return { alerta, ativo };
}

const ACAO_TEXTO = {
  ALERT_CREATED: 'Alerta aberto pela plataforma',
  NOTICE_CREATED: 'Aviso enviado pela gestão',
  ALERT_ESCALATED: 'Escalonado para Crítico',
  ALERT_IN_PROGRESS: 'Atendimento iniciado',
  ALERT_RESOLVED: 'Alerta resolvido',
};

/** Ficha técnica do ativo e histórico de eventos de um alerta (RF09). */
export async function fichaDoAlerta(id, usuario, { todos = false } = {}) {
  const agoraMs = Date.now();
  const { alerta, ativo } = await alertaDoTecnico(id, usuario, { todos });
  const [eventos, anteriores, leituras, dispositivos, limiares] = await Promise.all([
    alertasRepo.eventosDoAlerta(alerta.id),
    alertasRepo.doAtivo(alerta.asset_id, 8),
    telemetriaRepo.ultimasDosAtivos([alerta.asset_id], 60),
    dispositivosRepo.listarAtivos(),
    alertasRepo.listarLimiares(),
  ]);
  const nomes = await alertasRepo.nomesDosUsuarios([...new Set([alerta.acknowledged_by, ...eventos.map(e => e.user_id)].filter(Boolean))]);

  // Histórico: eventos auditados; se a auditoria faltar, os horários gravados no próprio alerta.
  const historico = eventos.filter(e => ACAO_TEXTO[e.action]).map(e => ({
    em: e.created_at, texto: e.action === 'ALERT_ESCALATED' ? textoEscalonamento(e.details) : ACAO_TEXTO[e.action], por: e.user_id ? nomes.get(e.user_id) ?? 'Usuário' : 'Plataforma',
    detalhe: e.details?.os ? 'OS JLL ' + e.details.os : null,
  }));
  const aviso = alerta.tipo_medicao === 'aviso';
  if (!historico.some(h => h.texto === ACAO_TEXTO.ALERT_CREATED || h.texto === ACAO_TEXTO.NOTICE_CREATED)) {
    historico.unshift({ em: alerta.created_at, texto: aviso ? ACAO_TEXTO.NOTICE_CREATED : ACAO_TEXTO.ALERT_CREATED, por: aviso ? 'Gestão de facilities' : 'Plataforma', detalhe: null });
  }
  if (alerta.acknowledged_at && !historico.some(h => h.texto === ACAO_TEXTO.ALERT_IN_PROGRESS)) historico.push({ em: alerta.acknowledged_at, texto: ACAO_TEXTO.ALERT_IN_PROGRESS, por: nomes.get(alerta.acknowledged_by) ?? 'Técnico', detalhe: null });
  if (alerta.resolved_at && !historico.some(h => h.texto === ACAO_TEXTO.ALERT_RESOLVED)) historico.push({ em: alerta.resolved_at, texto: ACAO_TEXTO.ALERT_RESOLVED, por: 'Técnico', detalhe: null });
  historico.sort((a, b) => new Date(a.em) - new Date(b.em));

  // Última leitura de cada medição do ativo.
  const vistas = new Set(), ultimas = [];
  for (const l of leituras) {
    if (vistas.has(l.tipo_medicao)) continue;
    vistas.add(l.tipo_medicao);
    ultimas.push({ medicao: l.tipo_medicao, sensor: l.sensor_id, valor: Number(l.valor), unidade: l.unidade, status: l.status, em: l.recorded_at });
  }
  const dispositivo = dispositivos.find(d => d.id === alerta.device_id);
  // Limite do lado que disparou (na tensão, alta ou baixa); sem disparo atual, o primeiro.
  const lims = limiaresPara(ativo, alerta.tipo_medicao, limiares);
  const lim = (alerta.measured_value !== null ? avaliar(alerta.measured_value, lims)?.limiar : null) ?? lims[0] ?? null;

  return {
    atualizadoEm: new Date(agoraMs).toISOString(),   // horário do servidor: referência do contador na tela
    alerta: {
      ...resumoAlerta(alerta, ativo, agoraMs, limiares), nota: lerNotaTecnica(alerta.technical_notes),
      responsavel: alerta.acknowledged_by ? nomes.get(alerta.acknowledged_by) ?? 'Técnico' : null,
      enviadoPor: aviso ? historico.find(h => h.texto === ACAO_TEXTO.NOTICE_CREATED)?.por ?? 'Gestão de facilities' : null,
    },
    ativo: {
      codigo: ativo.asset_code, nome: ativo.name, tipo: ativo.asset_type, especialidade: ativo.specialty, tier1: !!ativo.is_tier_1,
      edificio: siteDoAtivo(ativo), local: ativo.locations?.name && ativo.locations.name !== siteDoAtivo(ativo) ? ativo.locations.name : '', andar: ativo.locations?.floor_sector ?? '',
      dispositivo: dispositivo?.device_code ?? null, ultimaComunicacao: ativo.last_communication_at,
    },
    limiar: lim && !aviso ? { atencao: lim.atencao, critico: lim.critico, sentido: lim.sentido, fonte: lim.fonte } : null,
    leituras: ultimas,
    historico,
    // Só do mesmo tipo: num alerta, os avisos do dispositivo (cartão, comunicação) não entram no histórico do ativo.
    anteriores: anteriores.filter(a => a.id !== alerta.id && tipoDoAlerta(a.tipo_medicao) === tipoDoAlerta(alerta.tipo_medicao)).slice(0, 5).map(a => ({
      id: a.id, titulo: a.title, nivel: nivelDoAlerta(a), situacao: a.status, criadoEm: a.created_at, nota: lerNotaTecnica(a.technical_notes),
    })),
  };
}

function aposMudanca(alerta, ativo) {
  invalidarCache();
  // Com o prédio: o evento só vai para o gestor e para os técnicos daquele prédio.
  emitir('alerta', { id: alerta.id, situacao: alerta.status, predio: ativo ? siteDoAtivo(ativo) : null });
}

/** Texto do escalonamento pelo motivo gravado na auditoria (leitura crítica ou prazo sem atendimento). */
const textoEscalonamento = d => (d?.motivo === 'leitura'
  ? 'Agravado para Crítico (leitura acima do limite crítico)'
  : 'Escalonado para Crítico (' + (d?.motivo ?? 'sem atendimento no prazo') + ')');

/** Aberto -> em atendimento: o técnico confirma que recebeu e está cuidando (RF08, RNF04). */
export async function iniciarAtendimento(id, usuario, req) {
  const { alerta, ativo } = await alertaDoTecnico(id, usuario);
  // Reenvio do mesmo técnico (ação feita offline e enviada de novo ao reconectar): mesmo resultado,
  // sem mudar nada nem auditar de novo. Em atendimento por outra pessoa continua sendo conflito (409).
  if (alerta.status === 'CONFIRMADO' && alerta.acknowledged_by === usuario.id) return { situacao: 'CONFIRMADO', repetido: true };
  if (alerta.status !== 'PENDENTE') throw falha('Este alerta já está ' + (alerta.status === 'CONFIRMADO' ? 'em atendimento' : 'resolvido') + '.', 409);
  const atualizado = await alertasRepo.atualizarSe(alerta.id, 'PENDENTE', { status: 'CONFIRMADO', acknowledged_by: usuario.id, acknowledged_at: new Date().toISOString() });
  if (!atualizado) throw falha('Outra pessoa mudou este alerta agora. Atualize a tela.', 409);
  await auditar(req, { usuarioId: usuario.id, acao: 'ALERT_IN_PROGRESS', resultado: 'SUCCESS', detalhes: { alerta: alerta.id, de: 'PENDENTE', para: 'CONFIRMADO' } });
  aposMudanca(atualizado, ativo);
  return { situacao: atualizado.status };
}

/** Em atendimento -> resolvido, com a descrição da correção e o número da OS da JLL (RF09, RN02). */
export async function resolver(id, usuario, corpo, req) {
  const r = esquemaResolucao.safeParse(corpo ?? {});
  if (!r.success) throw falha(r.error.issues[0]?.message ?? 'Dados inválidos.', 400);
  const { alerta, ativo } = await alertaDoTecnico(id, usuario);
  if (alerta.status === 'PENDENTE') throw falha('Inicie o atendimento antes de registrar a correção.', 409);
  if (alerta.status === 'RESOLVIDO') {
    // Reenvio da mesma correção pelo mesmo técnico: mesmo resultado, sem duplicar a auditoria.
    const nota = lerNotaTecnica(alerta.technical_notes);
    if (alerta.acknowledged_by === usuario.id && nota?.os === r.data.os && nota?.descricao === r.data.descricao) return { situacao: 'RESOLVIDO', repetido: true };
    throw falha('Este alerta já foi resolvido.', 409);
  }
  // Só quem está com o atendimento registra a correção (uma correção feita offline não resolve o
  // atendimento que outra pessoa assumiu nesse meio-tempo).
  if (alerta.acknowledged_by && alerta.acknowledged_by !== usuario.id) throw falha('Este alerta está em atendimento com outra pessoa.', 409);
  const atualizado = await alertasRepo.atualizarSe(alerta.id, 'CONFIRMADO', {
    status: 'RESOLVIDO', resolved_at: new Date().toISOString(), technical_notes: notaTecnica(r.data.os, r.data.descricao),
  });
  if (!atualizado) throw falha('Outra pessoa mudou este alerta agora. Atualize a tela.', 409);
  await auditar(req, { usuarioId: usuario.id, acao: 'ALERT_RESOLVED', resultado: 'SUCCESS', detalhes: { alerta: alerta.id, de: 'CONFIRMADO', para: 'RESOLVIDO', os: r.data.os } });
  aposMudanca(atualizado, ativo);
  void talvezDesligarLed(alerta.device_id).catch(() => {});
  if (nivelDoAlerta(alerta) === 'critico') void talvezDesligarBuzzer(alerta.device_id).catch(() => {});
  return { situacao: atualizado.status };
}

