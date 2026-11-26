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
import { talvezDesligarLed } from './motorAlertasService.js';
import { siteDoAtivo } from '../models/ativo.js';
import { STATUS_ABERTOS, nivelDoAlerta } from '../models/alerta.js';
import { CATEGORIAS, categoriaDa, limiaresPara, lerNotaTecnica, notaTecnica } from '../models/regrasAlerta.js';
import { esquemaIdAlerta, esquemaResolucao } from '../models/sessao.js';

const falha = (mensagem, status) => Object.assign(new Error(mensagem), { status });
const ORDEM = { critico: 0, atencao: 1 };

/** O técnico só atende os prédios dele (app_metadata.predios no Supabase Auth). */
const doPredio = (usuario, ativo) => !!ativo && (usuario.predios ?? []).includes(siteDoAtivo(ativo));

function resumoAlerta(a, ativo, agoraMs) {
  return {
    id: a.id,
    titulo: a.title,
    mensagem: a.message,
    categoria: categoriaDa(a.tipo_medicao),
    nomeCategoria: CATEGORIAS[categoriaDa(a.tipo_medicao)],
    ativo: ativo?.name ?? 'Ativo',
    codigo: ativo?.asset_code ?? '',
    tier1: !!ativo?.is_tier_1,
    local: [...new Set([ativo ? siteDoAtivo(ativo) : '', ativo?.locations?.name, ativo?.locations?.floor_sector].filter(Boolean))].join(' · '),
    medicao: a.tipo_medicao,
    leitura: a.measured_value === null || a.measured_value === undefined ? null : { valor: Number(a.measured_value), unidade: a.unidade },
    nivel: nivelDoAlerta(a),
    situacao: a.status,
    escalonado: !!a.escalated_to_critical,
    criadoEm: a.created_at,
    reconhecidoEm: a.acknowledged_at,
    resolvidoEm: a.resolved_at,
    haMin: Math.max(0, Math.floor((agoraMs - new Date(a.created_at).getTime()) / 60000)),
  };
}

/** Fila: alertas abertos dos prédios do técnico, do mais crítico ao menos crítico (Tier 1 primeiro). */
export async function montarCampo(usuario) {
  const agoraMs = Date.now();
  const [ativos, abertos, telaAtivos] = await Promise.all([ativosRepo.listarComLocal(), alertasRepo.listarAbertos(), montarAtivos()]);
  const ativoPorId = new Map(ativos.map(a => [a.id, a]));
  const alertas = abertos
    .filter(a => doPredio(usuario, ativoPorId.get(a.asset_id)))
    .map(a => resumoAlerta(a, ativoPorId.get(a.asset_id), agoraMs))
    .sort((x, y) => ORDEM[x.nivel] - ORDEM[y.nivel] || (y.tier1 ? 1 : 0) - (x.tier1 ? 1 : 0) || y.haMin - x.haMin);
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

async function alertaDoTecnico(id, usuario) {
  if (!esquemaIdAlerta.safeParse(id).success) throw falha('Alerta não encontrado.', 404);
  const alerta = await alertasRepo.buscar(id);
  if (!alerta) throw falha('Alerta não encontrado.', 404);
  const ativo = (await ativosRepo.listarComLocal()).find(a => a.id === alerta.asset_id);
  // Alerta de outro prédio responde como inexistente, sem revelar que ele existe.
  if (!doPredio(usuario, ativo)) throw falha('Alerta não encontrado.', 404);
  return { alerta, ativo };
}

const ACAO_TEXTO = {
  ALERT_CREATED: 'Alerta aberto pela plataforma',
  ALERT_ESCALATED: 'Escalonado para Crítico (30 min sem atendimento)',
  ALERT_IN_PROGRESS: 'Atendimento iniciado',
  ALERT_RESOLVED: 'Alerta resolvido',
};

/** Ficha técnica do ativo e histórico de eventos de um alerta (RF09). */
export async function fichaDoAlerta(id, usuario) {
  const agoraMs = Date.now();
  const { alerta, ativo } = await alertaDoTecnico(id, usuario);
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
    em: e.created_at, texto: ACAO_TEXTO[e.action], por: e.user_id ? nomes.get(e.user_id) ?? 'Usuário' : 'Plataforma',
    detalhe: e.details?.os ? 'OS JLL ' + e.details.os : null,
  }));
  if (!historico.some(h => h.texto === ACAO_TEXTO.ALERT_CREATED)) historico.unshift({ em: alerta.created_at, texto: ACAO_TEXTO.ALERT_CREATED, por: 'Plataforma', detalhe: null });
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
  const lim = limiaresPara(ativo, alerta.tipo_medicao, limiares)[0] ?? null;

  return {
    alerta: { ...resumoAlerta(alerta, ativo, agoraMs), nota: lerNotaTecnica(alerta.technical_notes) },
    ativo: {
      codigo: ativo.asset_code, nome: ativo.name, tipo: ativo.asset_type, especialidade: ativo.specialty, tier1: !!ativo.is_tier_1,
      edificio: siteDoAtivo(ativo), local: ativo.locations?.name && ativo.locations.name !== siteDoAtivo(ativo) ? ativo.locations.name : '', andar: ativo.locations?.floor_sector ?? '',
      dispositivo: dispositivo?.device_code ?? null, ultimaComunicacao: ativo.last_communication_at,
    },
    limiar: lim ? { atencao: lim.atencao, critico: lim.critico, sentido: lim.sentido, fonte: lim.fonte } : null,
    leituras: ultimas,
    historico,
    anteriores: anteriores.filter(a => a.id !== alerta.id).slice(0, 6).map(a => ({
      id: a.id, titulo: a.title, nivel: nivelDoAlerta(a), situacao: a.status, criadoEm: a.created_at, nota: lerNotaTecnica(a.technical_notes),
    })),
  };
}

function aposMudanca(alerta) {
  invalidarCache();
  emitir('alerta', { id: alerta.id, situacao: alerta.status });
}

/** Aberto -> em atendimento: o técnico confirma que recebeu e está cuidando (RF08, RNF04). */
export async function iniciarAtendimento(id, usuario, req) {
  const { alerta } = await alertaDoTecnico(id, usuario);
  if (alerta.status !== 'PENDENTE') throw falha('Este alerta já está ' + (alerta.status === 'CONFIRMADO' ? 'em atendimento' : 'resolvido') + '.', 409);
  const atualizado = await alertasRepo.atualizarSe(alerta.id, 'PENDENTE', { status: 'CONFIRMADO', acknowledged_by: usuario.id, acknowledged_at: new Date().toISOString() });
  if (!atualizado) throw falha('Outra pessoa mudou este alerta agora. Atualize a tela.', 409);
  auditar(req, { usuarioId: usuario.id, acao: 'ALERT_IN_PROGRESS', resultado: 'SUCCESS', detalhes: { alerta: alerta.id, de: 'PENDENTE', para: 'CONFIRMADO' } });
  aposMudanca(atualizado);
  return { situacao: atualizado.status };
}

/** Em atendimento -> resolvido, com a descrição da correção e o número da OS da JLL (RF09, RN02). */
export async function resolver(id, usuario, corpo, req) {
  const r = esquemaResolucao.safeParse(corpo ?? {});
  if (!r.success) throw falha(r.error.issues[0]?.message ?? 'Dados inválidos.', 400);
  const { alerta } = await alertaDoTecnico(id, usuario);
  if (alerta.status === 'PENDENTE') throw falha('Inicie o atendimento antes de registrar a correção.', 409);
  if (alerta.status === 'RESOLVIDO') throw falha('Este alerta já foi resolvido.', 409);
  const atualizado = await alertasRepo.atualizarSe(alerta.id, 'CONFIRMADO', {
    status: 'RESOLVIDO', resolved_at: new Date().toISOString(), technical_notes: notaTecnica(r.data.os, r.data.descricao),
  });
  if (!atualizado) throw falha('Outra pessoa mudou este alerta agora. Atualize a tela.', 409);
  auditar(req, { usuarioId: usuario.id, acao: 'ALERT_RESOLVED', resultado: 'SUCCESS', detalhes: { alerta: alerta.id, de: 'CONFIRMADO', para: 'RESOLVIDO', os: r.data.os } });
  aposMudanca(atualizado);
  void talvezDesligarLed(alerta.device_id).catch(() => {});
  return { situacao: atualizado.status };
}

export { STATUS_ABERTOS };
