// Motor de alertas (RF08): avalia as leituras válidas frente aos limiares, cria um alerta por
// anomalia (com supressão de repetidos), abre alerta quando a bancada para de comunicar, escalona
// pendentes sem confirmação e acende o LED de alerta do ESP32 (CS02). Cada alerta criado ou escalonado
// vai para a auditoria e avisa o painel em tempo real.
import { config } from '../config/index.js';
import * as alertasRepo from '../repositories/alertaRepository.js';
import * as dispositivosRepo from '../repositories/dispositivoRepository.js';
import * as ativosRepo from '../repositories/ativoRepository.js';
import { REARME_MIN, avaliar, deveSuprimir, limiaresPara, precisaEscalonar, textoDoAlerta } from '../models/regrasAlerta.js';
import { heartbeatDe, siteDoAtivo } from '../models/ativo.js';
import { TIPOS_AVISO } from '../models/alerta.js';
import { emitir } from './eventosService.js';
import { auditar } from './auditoriaService.js';
import { invalidarCache } from './visaoGeralService.js';
import { publicar } from './mqttService.js';

const RECARGA_LIMIARES_MS = 60000;
let limiares = [], limiaresEm = 0;
// Ativo + grandeza com alerta em criação: evita dois lotes seguidos criarem o mesmo alerta.
const emCriacao = new Set();

/** A gestão mudou um limite: a próxima leitura já usa o valor novo. */
export function recarregarLimiares() {
  limiaresEm = 0;
}

/** Limiares em cache (a ingestão usa os limites físicos cadastrados, RN08). */
export const limiaresAtuais = () => carregarLimiares();

async function carregarLimiares() {
  if (Date.now() - limiaresEm < RECARGA_LIMIARES_MS) return limiares;
  limiares = await alertasRepo.listarLimiares();
  limiaresEm = Date.now();
  return limiares;
}

/** Liga ou desliga o LED de alerta do dispositivo (comando aceito pelo firmware, seção 3.4.3.23). */
async function comandoLed(dispositivo, acao) {
  if (!dispositivo?.device_code) return;
  const { prefixoDoDispositivo } = await import('./ingestaoService.js');
  const prefixo = prefixoDoDispositivo(dispositivo.device_code);
  if (prefixo) publicar(prefixo + '/comando', { comando: 'led_alerta', acao });
}

/** Cria o alerta se não houver um aberto (ou recente) para o mesmo ativo e grandeza. */
async function criarAlerta({ ativo, dispositivo, tipo, valor, unidade, severidade, titulo, mensagem, telemetriaId, supressaoMin }) {
  const chave = ativo.id + '|' + tipo;
  if (emCriacao.has(chave)) return null;
  emCriacao.add(chave);
  try {
    if (deveSuprimir(await alertasRepo.ultimoDoPar(ativo.id, tipo), Date.now(), supressaoMin)) return null;
    const alerta = await alertasRepo.inserir({
      asset_id: ativo.id, device_id: dispositivo.id, telemetry_id: telemetriaId ?? null, tipo_medicao: tipo,
      measured_value: valor, unidade, severity: severidade, status: 'PENDENTE', title: titulo, message: mensagem,
    });
    auditar(null, { acao: 'ALERT_CREATED', resultado: 'SUCCESS', detalhes: { alerta: alerta.id, ativo: ativo.asset_code, tipo, severidade, valor } });
    invalidarCache();
    emitir('alerta', { id: alerta.id, evento: 'novo', tipo: TIPOS_AVISO.includes(tipo) ? 'aviso' : 'alerta', severidade, titulo, ativo: ativo.name, predio: siteDoAtivo(ativo) });
    void comandoLed(dispositivo, 'ligar');
    console.log('[alertas] ' + severidade + ': ' + titulo);
    return alerta;
  } finally {
    emCriacao.delete(chave);
  }
}

/**
 * Avalia as leituras recém-gravadas. Por ativo e grandeza, vale a leitura mais grave do lote.
 * @param {object[]} linhas  linhas gravadas em telemetry (com id)
 * @param {{ ativosPorId: Map, porId: Map }} cadastro
 */
export async function avaliarLeituras(linhas, { ativosPorId, porId }) {
  const validas = linhas.filter(l => l.status === 'STATUS_NORMAL' && l.asset_id);
  if (!validas.length) return;
  const cadastrados = await carregarLimiares();
  const piores = new Map();
  for (const l of validas) {
    const ativo = ativosPorId.get(l.asset_id);
    if (!ativo) continue;
    const lims = limiaresPara(ativo, l.tipo_medicao, cadastrados);
    if (!lims.length) continue;
    const r = avaliar(l.valor, lims);
    if (!r) continue;
    const chave = l.asset_id + '|' + l.tipo_medicao, atual = piores.get(chave);
    if (!atual || (r.severidade === 'Crítico' && atual.r.severidade !== 'Crítico')) piores.set(chave, { l, r, ativo });
  }
  for (const { l, r, ativo } of piores.values()) {
    const { titulo, mensagem } = textoDoAlerta(l.tipo_medicao, l.valor, l.unidade, r, ativo);
    await criarAlerta({
      ativo, dispositivo: porId.get(l.device_id) ?? { id: l.device_id }, tipo: l.tipo_medicao, valor: Number(l.valor), unidade: l.unidade,
      severidade: r.severidade, titulo, mensagem, telemetriaId: l.id, supressaoMin: r.limiar.supressaoMin,
    });
  }
}

/** Dispositivo sem leitura por mais de 3 ciclos: alerta de comunicação no ativo de referência dele (RF07). */
async function verificarComunicacao() {
  const [dispositivos, ativos] = await Promise.all([dispositivosRepo.listarAtivos(), ativosRepo.listarComLocal()]);
  const ativoPorId = new Map(ativos.map(a => [a.id, a]));
  const agora = Date.now();
  for (const d of dispositivos) {
    const ativo = ativoPorId.get(d.asset_id);
    if (!ativo || !d.last_ping) continue;
    const semLeituraMin = Math.floor((agora - new Date(d.last_ping).getTime()) / 60000);
    if (agora - new Date(d.last_ping).getTime() <= heartbeatDe(d, config.ciclosHeartbeat, config.heartbeatPadraoS) * 1000) continue;
    const { titulo, mensagem } = textoDoAlerta('comunicacao', semLeituraMin, 'min', null, ativo);
    await criarAlerta({ ativo, dispositivo: d, tipo: 'comunicacao', valor: semLeituraMin, unidade: 'min', severidade: 'Atenção', titulo, mensagem, supressaoMin: REARME_MIN });
  }
}

/** Pendentes há mais do prazo de confirmação (30 min por padrão) passam a Crítico (RF08). */
async function escalonar() {
  const agora = Date.now();
  const candidatos = await alertasRepo.pendentesAntesDe(new Date(agora - 30 * 60000).toISOString());
  const ativoPorId = candidatos.length ? new Map((await ativosRepo.listarComLocal()).map(x => [x.id, x])) : new Map();
  for (const a of candidatos) {
    // Avisos (comunicação e aviso da gestão) são informativos: não escalam para Crítico.
    if (TIPOS_AVISO.includes(a.tipo_medicao) || !precisaEscalonar(a, agora, 30)) continue;
    const atualizado = await alertasRepo.atualizarSe(a.id, 'PENDENTE', { escalated_to_critical: true, severity: 'Crítico' });
    if (!atualizado) continue;
    auditar(null, { acao: 'ALERT_ESCALATED', resultado: 'SUCCESS', detalhes: { alerta: a.id, de: a.severity, para: 'Crítico' } });
    const at = ativoPorId.get(a.asset_id);
    emitir('alerta', { id: a.id, evento: 'escalonado', tipo: 'alerta', severidade: 'Crítico', titulo: a.title, ativo: at?.name ?? '', predio: at ? siteDoAtivo(at) : '' });
  }
  if (candidatos.length) invalidarCache();
}

/** Desliga o LED quando o dispositivo não tem mais alerta aberto. */
export async function talvezDesligarLed(dispositivoId) {
  const abertos = await alertasRepo.listarAbertos();
  if (abertos.some(a => a.device_id === dispositivoId)) return;
  const d = (await dispositivosRepo.listarAtivos()).find(x => x.id === dispositivoId);
  void comandoLed(d, 'desligar');
}

const seguro = (nome, f) => () => f().catch(err => console.error('[alertas] ' + nome + ': ' + err.message));

export function iniciarMotor() {
  // Comunicação conferida a cada 10 s: com o ciclo de 10 s da bancada, o aviso sai até ~10 s depois
  // de vencerem os 3 ciclos sem leitura (RF07).
  setInterval(seguro('comunicação', verificarComunicacao), 10000).unref();
  setInterval(seguro('escalonamento', escalonar), 60000).unref();
  setTimeout(seguro('comunicação', verificarComunicacao), 5000).unref();
}
