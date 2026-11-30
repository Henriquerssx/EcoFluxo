// Falha do cartão microSD do ESP32 (plano de envio, fase 4). O dispositivo publica, retido, em
// {base}/evento/sd na mudança de estado:
//   {"device_id":"esp32-bancada-01","estado":"falha","motivo":"ausente","uptime_s":120}
//   {"device_id":"esp32-bancada-01","estado":"ok","uptime_s":300}
// Falha abre um aviso no padrão dos avisos da gestão (tipo_medicao 'cartao_sd', Atenção, sem
// escalonar para Crítico e sem acender o LED); "ok" resolve o aviso aberto. Um aviso aberto por
// dispositivo: a mensagem retida chega de novo a cada reinício do backend e não duplica.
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

/**
 * Trata {base}/evento/sd: avisa o painel e abre ou resolve o aviso do cartão.
 * @param {{ propriedade: string, ativo: string }} origem  partes do tópico
 * @param {unknown} obj  evento já convertido de JSON
 * @param {{ dispositivoPorCodigo: (c: string) => Promise<{ id: string, asset_id: string|null, location_id: string|null } | null> }} ingestao
 */
export async function tratarEventoSd(origem, obj, ingestao) {
  const v = validarEventoSd(obj);
  if (!v.ok) { console.warn('[cartão] evento ignorado em ' + origem.propriedade + '/' + origem.ativo + ': ' + v.erro); return null; }
  emitir('sd', { ...origem, device_id: v.codigo, estado: v.estado, motivo: v.motivo, em: new Date().toISOString() });
  const d = await ingestao.dispositivoPorCodigo(v.codigo);
  if (!d) { console.warn('[cartão] dispositivo "' + v.codigo + '" não cadastrado: evento sem aviso'); return null; }
  const abertos = (await alertasRepo.listarAbertos()).filter(a => a.tipo_medicao === TIPO_CARTAO && a.device_id === d.id);
  const ativos = await ativosRepo.listarComLocal();
  const predioDe = id => { const at = ativos.find(a => a.id === id); return at ? siteDoAtivo(at) : ''; };

  if (v.estado === 'ok') {
    const agora = new Date().toISOString();
    let resolvidos = 0;
    for (const a of abertos) {
      const r = await alertasRepo.atualizarSe(a.id, a.status, { status: 'RESOLVIDO', resolved_at: agora, technical_notes: 'Cartão microSD de volta: o dispositivo voltou a gravar no cartão.' });
      if (!r) continue;
      resolvidos++;
      await auditar(null, { acao: 'ALERT_RESOLVED', resultado: 'SUCCESS', detalhes: { alerta: a.id, de: a.status, para: 'RESOLVIDO', motivo: 'cartão microSD de volta' } });
      emitir('alerta', { id: a.id, evento: 'resolvido', situacao: 'RESOLVIDO', tipo: 'aviso', predio: predioDe(a.asset_id) });
    }
    if (resolvidos) invalidarCache();
    return null;
  }

  if (abertos.length) return abertos[0];   // já há um aviso aberto para este dispositivo
  // alerts.asset_id é obrigatório: o ativo do dispositivo ou, sem ele, um do mesmo local.
  const ativo = ativos.find(a => a.id === d.asset_id) ?? ativos.find(a => a.location_id === d.location_id);
  if (!ativo) { console.warn('[cartão] dispositivo "' + v.codigo + '" sem ativo nem local com ativo: aviso não criado'); return null; }
  const titulo = 'Cartão microSD em falha (' + v.codigo + ')';
  const mensagem = 'O dispositivo ' + v.codigo + ' informou ' + MOTIVOS_SD[v.motivo] + '. As leituras continuam sendo enviadas direto da memória, '
    + 'mas sem a cópia no cartão uma queda de rede perde os dados desse intervalo. Verificar o cartão no local.';
  const alerta = await alertasRepo.inserir({
    asset_id: ativo.id, device_id: d.id, tipo_medicao: TIPO_CARTAO, measured_value: 0, unidade: '-',
    severity: 'Atenção', status: 'PENDENTE', title: titulo, message: mensagem,
  });
  await auditar(null, { acao: 'ALERT_CREATED', resultado: 'SUCCESS', detalhes: { alerta: alerta.id, ativo: ativo.asset_code, tipo: TIPO_CARTAO, severidade: 'Atenção', motivo: v.motivo } });
  invalidarCache();
  emitir('alerta', { id: alerta.id, evento: 'novo', tipo: 'aviso', severidade: 'Atenção', titulo, ativo: ativo.name, predio: siteDoAtivo(ativo) });
  console.log('[cartão] aviso aberto: ' + titulo);
  return alerta;
}
