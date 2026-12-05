// Falha do cartão microSD do ESP32 (plano de envio, fase 4). O dispositivo publica, retido, em
// {base}/evento/sd na mudança de estado:
//   {"device_id":"esp32-bancada-01","estado":"falha","motivo":"ausente","uptime_s":120}
//   {"device_id":"esp32-bancada-01","estado":"ok","uptime_s":300}
// Falha abre um aviso no padrão dos avisos da gestão (tipo_medicao 'cartao_sd', Atenção, sem
// escalonar para Crítico e sem acender o LED); "ok" resolve o aviso aberto depois de o cartão ficar
// estável por estabilizacaoSd.ms (5 min). Uma nova falha nesse intervalo mantém o mesmo aviso aberto:
// um cartão com mau contato, que oscila entre falha e ok, não abre e resolve vários avisos seguidos.
// Um aviso aberto por dispositivo: a mensagem retida chega de novo a cada reinício do backend e não
// duplica (um "ok" retido volta a contar os 5 min).
import * as alertasRepo from '../repositories/alertaRepository.js';
import * as ativosRepo from '../repositories/ativoRepository.js';
import { auditar } from './auditoriaService.js';
import { emitir } from './eventosService.js';
import { invalidarCache } from './visaoGeralService.js';
import { siteDoAtivo } from '../models/ativo.js';

export const TIPO_CARTAO = 'cartao_sd';
export const MOTIVOS_SD = {
  ausente: 'cartão ausente ou não reconhecido',
  abrir: 'erro ao abrir ou criar arquivo no cartão',
  incompleto: 'gravação incompleta (cartão cheio ou com defeito)',
  degradado: 'cartão desativado após reinícios seguidos (modo degradado)',
};

/** Valida o evento. Retorna { ok: true, codigo, estado, motivo } ou { ok: false, erro }. */
export function validarEventoSd(obj) {
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return { ok: false, erro: 'evento não é um objeto JSON' };
  if (typeof obj.device_id !== 'string' || !obj.device_id || obj.device_id.length > 50) return { ok: false, erro: 'device_id inválido' };
  if (obj.estado !== 'falha' && obj.estado !== 'ok') return { ok: false, erro: 'estado inválido' };
  if (obj.estado === 'falha' && !Object.hasOwn(MOTIVOS_SD, obj.motivo)) return { ok: false, erro: 'motivo inválido' };
  return { ok: true, codigo: obj.device_id, estado: obj.estado, motivo: obj.estado === 'falha' ? obj.motivo : null };
}

/** Tempo de cartão estável ("ok" sem nova falha) para resolver o aviso. 0 resolve na hora. */
export const estabilizacaoSd = { ms: 5 * 60 * 1000 };

// Eventos do mesmo dispositivo em ordem: "falha" seguida de "ok" não pode resolver antes de abrir.
const filas = new Map();
// Resolução agendada por dispositivo (device_id do evento), cancelada por uma nova falha.
const resolucoes = new Map();

function enfileirar(chave, tarefa) {
  const anterior = filas.get(chave) ?? Promise.resolve();
  const atual = anterior.catch(() => {}).then(tarefa);
  filas.set(chave, atual);
  atual.finally(() => { if (filas.get(chave) === atual) filas.delete(chave); }).catch(() => {});
  return atual;
}

function cancelarResolucao(codigo) {
  const t = resolucoes.get(codigo);
  if (!t) return false;
  clearTimeout(t);
  resolucoes.delete(codigo);
  return true;
}

/**
 * Trata {base}/evento/sd em ordem, um evento por vez por dispositivo.
 * @param {{ propriedade: string, ativo: string, prefixo?: string }} origem  partes do tópico
 */
export function tratarEventoSd(origem, obj, ingestao) {
  const chave = typeof obj?.device_id === 'string' ? obj.device_id : '';
  return enfileirar(chave, () => processarEventoSd(origem, obj, ingestao));
}

async function temAvisoAberto(d) {
  return (await alertasRepo.listarAbertos()).some(a => a.tipo_medicao === TIPO_CARTAO && a.device_id === d.id);
}

/** Resolve os avisos do cartão ainda abertos do dispositivo. Retorna quantos resolveu. */
async function resolverAbertos(d) {
  const abertos = (await alertasRepo.listarAbertos()).filter(a => a.tipo_medicao === TIPO_CARTAO && a.device_id === d.id);
  if (!abertos.length) return 0;
  const ativos = await ativosRepo.listarComLocal();
  const predioDe = id => { const at = ativos.find(a => a.id === id); return at ? siteDoAtivo(at) : ''; };
  const agora = new Date().toISOString();
  const minutos = Math.round(estabilizacaoSd.ms / 60000);
  let resolvidos = 0;
  for (const a of abertos) {
    const r = await alertasRepo.atualizarSe(a.id, a.status, {
      status: 'RESOLVIDO', resolved_at: agora,
      technical_notes: 'Cartão microSD de volta: o dispositivo voltou a gravar no cartão' + (minutos > 0 ? ' e ficou estável por ' + minutos + ' min.' : '.'),
    });
    if (!r) continue;
    resolvidos++;
    await auditar(null, { acao: 'ALERT_RESOLVED', resultado: 'SUCCESS', detalhes: { alerta: a.id, de: a.status, para: 'RESOLVIDO', motivo: 'cartão microSD de volta' } });
    emitir('alerta', { id: a.id, evento: 'resolvido', situacao: 'RESOLVIDO', tipo: 'aviso', predio: predioDe(a.asset_id) });
  }
  if (resolvidos) invalidarCache();
  return resolvidos;
}

/**
 * Trata {base}/evento/sd: avisa o painel e abre ou resolve o aviso do cartão.
 * @param {{ propriedade: string, ativo: string }} origem  partes do tópico
 * @param {unknown} obj  evento já convertido de JSON
 * @param {{ dispositivoPorCodigo: (c: string) => Promise<{ id: string, asset_id: string|null, location_id: string|null } | null> }} ingestao
 */
async function processarEventoSd(origem, obj, ingestao) {
  const v = validarEventoSd(obj);
  if (!v.ok) { console.warn('[cartão] evento ignorado em ' + origem.propriedade + '/' + origem.ativo + ': ' + v.erro); return null; }
  const d = await ingestao.dispositivoPorCodigo(v.codigo);
  if (!d) { console.warn('[cartão] dispositivo "' + v.codigo + '" não cadastrado: evento sem aviso'); return null; }
  // Só o próprio dispositivo abre ou resolve o aviso do cartão dele.
  if (origem.prefixo && ingestao.origemConfere && !ingestao.origemConfere(v.codigo, origem.prefixo, d)) return null;
  emitir('sd', { propriedade: origem.propriedade, ativo: origem.ativo, device_id: v.codigo, estado: v.estado, motivo: v.motivo, em: new Date().toISOString() });

  if (v.estado === 'ok') {
    if (estabilizacaoSd.ms <= 0) { await resolverAbertos(d); return null; }
    // Resolve só se o cartão continuar ok: uma nova falha antes do prazo cancela (mesmo aviso aberto).
    if (!resolucoes.has(v.codigo) && await temAvisoAberto(d)) {
      const t = setTimeout(() => {
        resolucoes.delete(v.codigo);
        enfileirar(v.codigo, () => resolverAbertos(d))
          .catch(err => console.error('[cartão] resolver o aviso de "' + v.codigo + '": ' + err.message));
      }, estabilizacaoSd.ms);
      t.unref?.();
      resolucoes.set(v.codigo, t);
    }
    return null;
  }

  // Falha: o cartão não ficou estável. O aviso aberto continua o mesmo.
  if (cancelarResolucao(v.codigo)) console.log('[cartão] "' + v.codigo + '" voltou a falhar antes de estabilizar: o aviso continua aberto');
  const abertos = (await alertasRepo.listarAbertos()).filter(a => a.tipo_medicao === TIPO_CARTAO && a.device_id === d.id);
  if (abertos.length) return abertos[0];   // já há um aviso aberto para este dispositivo
  const ativos = await ativosRepo.listarComLocal();
  // alerts.asset_id é obrigatório: o ativo do dispositivo ou, sem ele, um do mesmo local.
  const ativo = ativos.find(a => a.id === d.asset_id) ?? ativos.find(a => a.location_id === d.location_id);
  if (!ativo) { console.warn('[cartão] dispositivo "' + v.codigo + '" sem ativo nem local com ativo: aviso não criado'); return null; }
  // Título direto (cabe no aviso do celular); o dispositivo e o motivo ficam na mensagem.
  const titulo = 'Falha identificada no cartão microSD';
  const mensagem = 'Dispositivo ' + v.codigo + ': ' + MOTIVOS_SD[v.motivo] + '. As leituras seguem pela rede, sem a cópia no cartão. '
    + 'Conferir o encaixe do cartão no local.';
  const alerta = await alertasRepo.inserir({
    asset_id: ativo.id, device_id: d.id, tipo_medicao: TIPO_CARTAO, measured_value: 0, unidade: '-',
    severity: 'Atenção', status: 'PENDENTE', title: titulo, message: mensagem,
  });
  await auditar(null, { acao: 'ALERT_CREATED', resultado: 'SUCCESS', detalhes: { alerta: alerta.id, ativo: ativo.asset_code, tipo: TIPO_CARTAO, severidade: 'Atenção', motivo: v.motivo } });
  invalidarCache();
  emitir('alerta', { id: alerta.id, evento: 'novo', tipo: 'aviso', severidade: 'Atenção', titulo, ativo: ativo.name, predio: siteDoAtivo(ativo) });
  console.log('[cartão] aviso aberto: ' + titulo);
  // Aviso sonoro de 5 s no ESP32 (grupos de 2 bipes): aviso, não alerta Crítico (import dinâmico evita
  // ciclo entre serviços).
  import('./motorAlertasService.js')
    .then(m => m.comandoBipe({ ...d, device_code: d.device_code ?? v.codigo }, 'atencao', alerta.id))
    .catch(err => console.warn('[cartão] bipe: ' + err.message));
  return alerta;
}
