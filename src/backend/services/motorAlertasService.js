// Motor de alertas (RF08): avalia as leituras válidas frente aos limiares, cria um alerta por
// anomalia (com supressão de repetidos), agrava para Crítico o alerta de Atenção que piora, abre aviso
// quando a bancada para de comunicar, escalona pendentes sem confirmação no prazo cadastrado, acende
// o LED de alerta do ESP32 (CS02), aciona o buzzer em alertas Críticos e avisa o hidrômetro parado (CT36). Cada alerta criado, agravado
// ou escalonado vai para a auditoria e avisa o painel em tempo real.
import { config } from '../config/index.js';
import * as alertasRepo from '../repositories/alertaRepository.js';
import * as dispositivosRepo from '../repositories/dispositivoRepository.js';
import * as ativosRepo from '../repositories/ativoRepository.js';
import * as telemetriaRepo from '../repositories/telemetriaRepository.js';
import { REARME_MIN, avaliar, deveSuprimir, limiaresPara, prazoConfirmacaoMin, precisaEscalonar, textoDoAlerta } from '../models/regrasAlerta.js';
import { valorParaAlerta } from '../models/sensoresAgua.js';
import { heartbeatDe, siteDoAtivo } from '../models/ativo.js';
import { TIPOS_AVISO, nivelDoAlerta } from '../models/alerta.js';
import { emitir } from './eventosService.js';
import { auditar } from './auditoriaService.js';
import { invalidarCache } from './visaoGeralService.js';
import { publicar } from './mqttService.js';

const RECARGA_LIMIARES_MS = 60000;
/** Leitura mais antiga que isso (reenvio do cartão microSD, RF03) é gravada, mas não dispara alerta nem LED. */
export const IDADE_MAX_ALERTA_MS = 5 * 60000;
/** Menor prazo de escalonamento aceito no cadastro (esquemaLimite): base da busca de pendentes. */
const ACK_MIN_MINIMO = 5;
export const ESCALONAMENTO_INTERVALO_MS = 15000;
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

// Módulo de ingestão (tópico MQTT de cada dispositivo), carregado uma vez e já no início: o import é
// dinâmico para evitar o ciclo entre os serviços, e a mesma promessa já resolvida faz o LED e o buzzer
// saírem na ordem em que foram pedidos (antes, cada chamada fazia o próprio import e, sob carga, a
// ordem podia inverter). Carregar o módulo não inicia nada: a fila só começa em iniciarIngestao().
let ingestaoCarregada = null;
const modIngestao = () => (ingestaoCarregada ??= import('./ingestaoService.js'));
modIngestao().catch(() => { ingestaoCarregada = null; });

export async function prefixoMqtt(dispositivo) {
  if (!dispositivo?.device_code) return null;
  const { prefixoDoDispositivo } = await modIngestao();
  return prefixoDoDispositivo(dispositivo.device_code) ?? config.mqtt.prefixoPadrao ?? null;
}

/**
 * Liga ou desliga o LED de alerta do dispositivo (comando aceito pelo firmware, seção 3.4.3.23).
 * O tópico vem da última mensagem do dispositivo; depois de um reinício do backend, antes da primeira
 * mensagem, vale MQTT_PREFIXO_PADRAO. A mensagem fica retida no broker: o ESP32 recebe o último estado
 * ao reconectar.
 */
export async function comandoLed(dispositivo, acao) {
  if (!dispositivo?.device_code) return false;
  const prefixo = await prefixoMqtt(dispositivo);
  if (!prefixo) { console.warn('[alertas] LED: tópico do dispositivo ' + dispositivo.device_code + ' desconhecido'); return false; }
  return publicar(prefixo + '/comando', { comando: 'led_alerta', acao }, { retain: true });
}
const led = (dispositivo, acao) => comandoLed(dispositivo, acao).catch(err => console.warn('[alertas] LED: ' + err.message));

/**
 * Liga ('on') ou desliga ('off') o buzzer ativo do dispositivo em alertas Críticos (RF08).
 * Publica com retain no tópico próprio {base}/comando/buzzer para não sobrescrever led_alerta
 * em {base}/comando e garantir sincronização após quedas de rede ou reinício do ESP32.
 * Quando acao === 'on', envia alerta_id (se informado) para o firmware distinguir um novo
 * alerta Crítico de uma reentrega retida de um alerta cujo toque de 5 s já foi concluído.
 */
export async function comandoBuzzer(dispositivo, acao, alertaId = null) {
  if (!dispositivo?.device_code) return false;
  if (acao !== 'on' && acao !== 'off') return false;
  const prefixo = await prefixoMqtt(dispositivo);
  if (!prefixo) { console.warn('[alertas] Buzzer: tópico do dispositivo ' + dispositivo.device_code + ' desconhecido'); return false; }
  const payload = acao === 'on' && alertaId ? { comando: 'buzzer', acao, alerta_id: String(alertaId) } : { comando: 'buzzer', acao };
  return publicar(prefixo + '/comando/buzzer', payload, { retain: true });
}
/**
 * Aviso sonoro de 5 s no buzzer (cartão microSD em falha, falha de sensor, aviso da gestão): grupos de
 * bipes curtos com pausa, 2 bipes por grupo para Atenção e 3 para Crítico, diferente do toque contínuo
 * de 5 s do alerta Crítico de medição. Sem retain: é um toque único na hora do aviso, que não substitui o último estado retido de {base}/comando/buzzer nem
 * toca de novo quando o ESP32 reconecta.
 */
export async function comandoBipe(dispositivo, nivel = 'atencao', alertaId = null) {
  if (!dispositivo?.device_code) return false;
  const prefixo = await prefixoMqtt(dispositivo);
  if (!prefixo) { console.warn('[alertas] Bipe: tópico do dispositivo ' + dispositivo.device_code + ' desconhecido'); return false; }
  const payload = { comando: 'buzzer', acao: 'bipe', vezes: nivel === 'critico' ? 3 : 2 };
  if (alertaId) payload.alerta_id = String(alertaId);
  return publicar(prefixo + '/comando/buzzer', payload, { retain: false });
}

const buzzer = (dispositivo, acao, alertaId = null) => comandoBuzzer(dispositivo, acao, alertaId).catch(err => console.warn('[alertas] Buzzer: ' + err.message));

const eventoDe = (ativo, tipo) => ({ tipo: TIPOS_AVISO.includes(tipo) ? 'aviso' : 'alerta', ativo: ativo.name, predio: siteDoAtivo(ativo) });

/**
 * Cria o alerta se não houver um aberto (ou resolvido há menos do rearme) para o mesmo ativo e
 * grandeza. Se houver um aberto em Atenção e a leitura nova for Crítica, agrava o existente.
 */
async function criarAlerta({ ativo, dispositivo, tipo, valor, unidade, severidade, titulo, mensagem, telemetriaId, supressaoMin }) {
  const chave = ativo.id + '|' + tipo;
  if (emCriacao.has(chave)) return null;
  emCriacao.add(chave);
  try {
    const ultimo = await alertasRepo.ultimoDoPar(ativo.id, tipo);
    if (ultimo && ultimo.status !== 'RESOLVIDO' && ultimo.severity === 'Atenção' && severidade === 'Crítico') {
      const agravado = await alertasRepo.atualizarSe(ultimo.id, ultimo.status, {
        severity: 'Crítico', measured_value: valor, telemetry_id: telemetriaId ?? null, title: titulo, message: mensagem,
      });
      if (!agravado) return null;
      await auditar(null, { acao: 'ALERT_ESCALATED', resultado: 'SUCCESS', detalhes: { alerta: ultimo.id, de: 'Atenção', para: 'Crítico', motivo: 'leitura', valor } });
      invalidarCache();
      emitir('alerta', { id: ultimo.id, evento: 'agravado', severidade: 'Crítico', titulo, ...eventoDe(ativo, tipo) });
      // Aguarda o envio (erros já tratados em led/buzzer): o comando sai antes de o alerta ser dado como criado.
      await led(dispositivo, 'ligar');
      if (!TIPOS_AVISO.includes(tipo)) await buzzer(dispositivo, 'on', ultimo.id);
      console.log('[alertas] agravado para Crítico: ' + titulo);
      return agravado;
    }
    if (deveSuprimir(ultimo, Date.now(), supressaoMin)) return null;
    const alerta = await alertasRepo.inserir({
      asset_id: ativo.id, device_id: dispositivo.id, telemetry_id: telemetriaId ?? null, tipo_medicao: tipo,
      measured_value: valor, unidade, severity: severidade, status: 'PENDENTE', title: titulo, message: mensagem,
    });
    await auditar(null, { acao: 'ALERT_CREATED', resultado: 'SUCCESS', detalhes: { alerta: alerta.id, ativo: ativo.asset_code, tipo, severidade, valor } });
    invalidarCache();
    emitir('alerta', { id: alerta.id, evento: 'novo', severidade, titulo, ...eventoDe(ativo, tipo) });
    // Aviso (bancada sem comunicação) não acende o LED nem liga o buzzer.
    if (!TIPOS_AVISO.includes(tipo)) {
      await led(dispositivo, 'ligar');
      if (severidade === 'Crítico') await buzzer(dispositivo, 'on', alerta.id);
    }
    console.log('[alertas] ' + severidade + ': ' + titulo);
    return alerta;
  } finally {
    emCriacao.delete(chave);
  }
}

/**
 * Peso de uma leitura para escolher a pior do lote: Crítico acima de Atenção e, na mesma severidade,
 * a mais distante do normal (a maior no limite "acima", a menor no "abaixo").
 */
export function pesoDaLeitura(r, valor) {
  const extremo = r.limiar.sentido === 'abaixo' ? -Number(valor) : Number(valor);
  return [r.severidade === 'Crítico' ? 1 : 0, extremo];
}
const maisGrave = (a, b) => a[0] - b[0] || a[1] - b[1];

/**
 * Avalia as leituras recém-gravadas. Por ativo e grandeza, vale a leitura mais grave do lote. Leituras
 * antigas (reenvio do buffer offline) ficam no histórico, mas não abrem alerta nem acendem o LED.
 * @param {object[]} linhas  linhas gravadas em telemetry (com id)
 * @param {{ ativosPorId: Map, porId: Map }} cadastro
 */
export async function avaliarLeituras(linhas, { ativosPorId, porId }, agoraMs = Date.now()) {
  await avaliarFalhasDeSensor(linhas, { ativosPorId, porId }, agoraMs);
  const validas = linhas.filter(l => l.status === 'STATUS_NORMAL' && l.asset_id
    && !(l.recorded_at && agoraMs - new Date(l.recorded_at).getTime() > IDADE_MAX_ALERTA_MS));
  if (!validas.length) return;
  const cadastrados = await carregarLimiares();
  const piores = new Map();
  for (const l of validas) {
    const ativo = ativosPorId.get(l.asset_id);
    if (!ativo) continue;
    const lims = limiaresPara(ativo, l.tipo_medicao, cadastrados);
    if (!lims.length) continue;
    // Água (#218): a vazão do TUF-2000M chega em m³/h e os limiares são em L/min: compara na referência.
    const v = valorParaAlerta(l.tipo_medicao, l.valor, l.unidade);
    const r = avaliar(v.valor, lims);
    if (!r) continue;
    const chave = l.asset_id + '|' + l.tipo_medicao, atual = piores.get(chave), peso = pesoDaLeitura(r, v.valor);
    if (!atual || maisGrave(peso, atual.peso) > 0) piores.set(chave, { l, v, r, ativo, peso });
  }
  for (const { l, v, r, ativo } of piores.values()) {
    const { titulo, mensagem } = textoDoAlerta(l.tipo_medicao, v.valor, v.unidade, r, ativo);
    await criarAlerta({
      ativo, dispositivo: porId.get(l.device_id) ?? { id: l.device_id }, tipo: l.tipo_medicao, valor: v.valor, unidade: v.unidade,
      severidade: r.severidade, titulo, mensagem, telemetriaId: l.id, supressaoMin: r.limiar.supressaoMin,
    });
  }
}

// Falha de sensor (RN08): leitura com STATUS_SENSOR_FAULT fica fora dos totais e não abre alerta de
// limite. Com FALHAS_PARA_AVISO ciclos seguidos do mesmo sensor (desconectado ou com defeito), abre o
// aviso "Falha no sensor" no ativo da leitura, com o aviso sonoro de 5 s no ESP32 (grupos de 2 bipes); a primeira leitura válida dele
// resolve o aviso sozinho. A contagem fica na memória: depois de um reinício do backend recomeça.
export const FALHAS_PARA_AVISO = 3;
const falhasSeguidas = new Map();   // device|sensor|medição -> { n, ativo }

async function avaliarFalhasDeSensor(linhas, { ativosPorId, porId }, agoraMs) {
  const resolver = new Set();
  for (const l of linhas) {
    if (!l.asset_id || (l.recorded_at && agoraMs - new Date(l.recorded_at).getTime() > IDADE_MAX_ALERTA_MS)) continue;
    const k = l.device_id + '|' + l.sensor_id + '|' + l.tipo_medicao;
    if (l.status === 'STATUS_SENSOR_FAULT') {
      const n = (falhasSeguidas.get(k)?.n ?? 0) + 1;
      falhasSeguidas.set(k, { n, ativo: l.asset_id });
      // A partir do 3º ciclo, tenta em todo ciclo: com aviso aberto, criarAlerta não duplica; depois de
      // um aviso resolvido há pouco (rearme), abre quando o rearme vence se o sensor seguir em falha.
      if (n < FALHAS_PARA_AVISO) continue;
      const ativo = ativosPorId.get(l.asset_id);
      if (!ativo) continue;
      const dispositivo = porId.get(l.device_id) ?? { id: l.device_id };
      const nomeMedicao = (l.tipo_medicao ?? '').replace(/_/g, ' ');
      const alerta = await criarAlerta({
        ativo, dispositivo, tipo: 'falha_sensor', valor: 0, unidade: '-', severidade: 'Atenção',
        titulo: 'Falha no sensor ' + l.sensor_id,
        mensagem: 'O sensor ' + l.sensor_id + ' (' + nomeMedicao + ') do dispositivo ' + (dispositivo.device_code ?? '') + ' falhou em ' + FALHAS_PARA_AVISO
          + ' ciclos seguidos: desconectado ou com defeito. As leituras dele ficam fora dos totais até voltar.',
        supressaoMin: REARME_MIN,
      });
      if (alerta) void comandoBipe(dispositivo, 'atencao', alerta.id).catch(err => console.warn('[alertas] Bipe: ' + err.message));
    } else if (l.status === 'STATUS_NORMAL') {
      if ((falhasSeguidas.get(k)?.n ?? 0) >= FALHAS_PARA_AVISO) resolver.add(l.asset_id);
      falhasSeguidas.delete(k);
    }
  }
  if (!resolver.size) return;
  // Resolve o aviso do ativo quando nenhum outro sensor dele continua em falha.
  const aindaEmFalha = new Set([...falhasSeguidas.values()].filter(v => v.n >= FALHAS_PARA_AVISO).map(v => v.ativo));
  const abertos = await alertasRepo.listarAbertos();
  for (const a of abertos.filter(x => x.tipo_medicao === 'falha_sensor' && resolver.has(x.asset_id) && !aindaEmFalha.has(x.asset_id))) {
    const r = await alertasRepo.atualizarSe(a.id, a.status, { status: 'RESOLVIDO', resolved_at: new Date(agoraMs).toISOString(), technical_notes: 'Sensor de volta: voltou a enviar leituras válidas.' });
    if (!r) continue;
    await auditar(null, { acao: 'ALERT_RESOLVED', resultado: 'SUCCESS', detalhes: { alerta: a.id, de: a.status, para: 'RESOLVIDO', motivo: 'sensor de volta' } });
    invalidarCache();
    const at = ativosPorId.get(a.asset_id);
    emitir('alerta', { id: a.id, evento: 'resolvido', situacao: 'RESOLVIDO', tipo: 'aviso', predio: at ? siteDoAtivo(at) : '' });
  }
}

/**
 * Dispositivo sem leitura por mais de 3 ciclos: aviso de comunicação no ativo de referência dele (RF07).
 * Quando o dispositivo volta a mandar leituras, o aviso aberto é resolvido sozinho (sem OS: não houve
 * intervenção), e uma queda futura abre um aviso novo.
 */
export async function verificarComunicacao(agoraMs = Date.now()) {
  const [dispositivos, ativos, abertos] = await Promise.all([dispositivosRepo.listarAtivos(), ativosRepo.listarComLocal(), alertasRepo.listarAbertos()]);
  const ativoPorId = new Map(ativos.map(a => [a.id, a]));
  for (const d of dispositivos) {
    const ativo = ativoPorId.get(d.asset_id);
    if (!ativo || !d.last_ping) continue;
    const semLeituraMs = agoraMs - new Date(d.last_ping).getTime();
    if (semLeituraMs <= heartbeatDe(d, config.ciclosHeartbeat, config.heartbeatPadraoS) * 1000) {
      for (const a of abertos.filter(x => x.tipo_medicao === 'comunicacao' && x.device_id === d.id)) {
        const r = await alertasRepo.atualizarSe(a.id, a.status, { status: 'RESOLVIDO', resolved_at: new Date(agoraMs).toISOString(), technical_notes: 'Comunicação restabelecida: a bancada voltou a enviar leituras.' });
        if (!r) continue;
        await auditar(null, { acao: 'ALERT_RESOLVED', resultado: 'SUCCESS', detalhes: { alerta: a.id, de: a.status, para: 'RESOLVIDO', motivo: 'comunicação restabelecida' } });
        invalidarCache();
        emitir('alerta', { id: a.id, evento: 'resolvido', situacao: 'RESOLVIDO', tipo: 'aviso', predio: siteDoAtivo(ativo) });
      }
      continue;
    }
    // Em minutos, com fração: abaixo de 1 min o texto sai em segundos ("há 40 s"), nunca "há 0 min".
    const semLeituraMin = Math.round((semLeituraMs / 60000) * 100) / 100;
    const { titulo, mensagem } = textoDoAlerta('comunicacao', semLeituraMin, 'min', null, ativo);
    await criarAlerta({ ativo, dispositivo: d, tipo: 'comunicacao', valor: semLeituraMin, unidade: 'min', severidade: 'Atenção', titulo, mensagem, supressaoMin: REARME_MIN });
  }
}

/**
 * Hidrômetro parado (CT36): o acumulado de água do dispositivo não muda há horas, com ele comunicando.
 * As horas paradas viram a medição calculada 'horas_sem_fluxo' e passam pelos limites de alerta da água
 * (padrão: Atenção a partir de 24 h, Crítico a partir de 72 h; ajustáveis em Limites de alerta), com o
 * mesmo LED, buzzer, escalonamento e auditoria dos outros alertas. Dispositivo sem leitura recente fica
 * de fora (é o aviso de comunicação). Quando o hidrômetro volta a registrar consumo, o alerta aberto é
 * resolvido sozinho e o LED apaga se não sobrar outro alerta.
 */
export const MEDICAO_PARADO = 'horas_sem_fluxo';
export async function verificarHidrometros(agoraMs = Date.now()) {
  const [dispositivos, ativos, cadastrados] = await Promise.all([dispositivosRepo.listarAtivos(), ativosRepo.listarComLocal(), carregarLimiares()]);
  const ativoPorId = new Map(ativos.map(a => [a.id, a]));
  let abertos = null;
  for (const d of dispositivos) {
    const e = await telemetriaRepo.paradaDoAcumulado(d.id, 'volume_acumulado');
    if (!e) continue;                                    // dispositivo sem hidrômetro
    const ativo = ativoPorId.get(e.asset_id);
    if (!ativo) continue;
    if (agoraMs - Date.parse(e.ultimaEm) > heartbeatDe(d, config.ciclosHeartbeat, config.heartbeatPadraoS) * 1000) continue;
    const horas = Math.round(Math.max(0, agoraMs - Date.parse(e.paradoDesde)) / 360000) / 10;   // 1 casa
    const r = avaliar(horas, limiaresPara(ativo, MEDICAO_PARADO, cadastrados));
    if (r) {
      const { titulo, mensagem } = textoDoAlerta(MEDICAO_PARADO, horas, 'h', r, ativo);
      await criarAlerta({ ativo, dispositivo: d, tipo: MEDICAO_PARADO, valor: horas, unidade: 'h', severidade: r.severidade, titulo, mensagem, supressaoMin: r.limiar.supressaoMin });
      continue;
    }
    // Voltou a registrar consumo depois que o alerta abriu: resolve. (Subir o limite não resolve sozinho.)
    abertos ??= await alertasRepo.listarAbertos();
    for (const a of abertos.filter(x => x.tipo_medicao === MEDICAO_PARADO && x.asset_id === ativo.id)) {
      if (!e.mudouEm || Date.parse(e.mudouEm) <= Date.parse(a.created_at)) continue;
      const ok = await alertasRepo.atualizarSe(a.id, a.status, { status: 'RESOLVIDO', resolved_at: new Date(agoraMs).toISOString(), technical_notes: 'O hidrômetro voltou a registrar consumo.' });
      if (!ok) continue;
      await auditar(null, { acao: 'ALERT_RESOLVED', resultado: 'SUCCESS', detalhes: { alerta: a.id, de: a.status, para: 'RESOLVIDO', motivo: 'hidrômetro voltou a registrar consumo' } });
      invalidarCache();
      emitir('alerta', { id: a.id, evento: 'resolvido', situacao: 'RESOLVIDO', tipo: 'alerta', predio: siteDoAtivo(ativo) });
      await talvezDesligarLed(d.id);
      await talvezDesligarBuzzer(d.id);
    }
  }
}

/** Pendentes há mais do prazo de confirmação do limite (ack_timeout_minutes; 30 min sem cadastro) passam a Crítico (RF08). */
export async function escalonar(agoraMs = Date.now()) {
  const candidatos = await alertasRepo.pendentesAntesDe(new Date(agoraMs - ACK_MIN_MINIMO * 60000).toISOString());
  if (!candidatos.length) return 0;
  const [ativos, cadastrados, dispositivos] = await Promise.all([ativosRepo.listarComLocal(), carregarLimiares(), dispositivosRepo.listarAtivos()]);
  const ativoPorId = new Map(ativos.map(x => [x.id, x]));
  const dispPorId = new Map(dispositivos.map(d => [d.id, d]));
  const dispPorAtivo = new Map(dispositivos.map(d => [d.asset_id, d]));
  let n = 0;
  for (const a of candidatos) {
    // Avisos (comunicação e aviso da gestão) são informativos: não escalam para Crítico.
    if (TIPOS_AVISO.includes(a.tipo_medicao)) continue;
    const at = ativoPorId.get(a.asset_id);
    const ackMin = prazoConfirmacaoMin(at, a.tipo_medicao, cadastrados);
    if (!precisaEscalonar(a, agoraMs, ackMin)) continue;
    const atualizado = await alertasRepo.atualizarSe(a.id, 'PENDENTE', { escalated_to_critical: true, severity: 'Crítico' });
    if (!atualizado) continue;
    n++;
    await auditar(null, { acao: 'ALERT_ESCALATED', resultado: 'SUCCESS', detalhes: { alerta: a.id, de: a.severity, para: 'Crítico', motivo: 'sem atendimento em ' + ackMin + ' min' } });
    emitir('alerta', { id: a.id, evento: 'escalonado', tipo: 'alerta', severidade: 'Crítico', titulo: a.title, ativo: at?.name ?? '', predio: at ? siteDoAtivo(at) : '' });
    const disp = (a.device_id && dispPorId.get(a.device_id)) || dispPorAtivo.get(a.asset_id);
    if (disp) void buzzer(disp, 'on', a.id);
  }
  if (n) invalidarCache();
  return n;
}

/** Desliga o LED quando o dispositivo não tem mais alerta aberto (avisos não contam: não acendem o LED). */
export async function talvezDesligarLed(dispositivoId) {
  const abertos = await alertasRepo.listarAbertos();
  if (abertos.some(a => a.device_id === dispositivoId && !TIPOS_AVISO.includes(a.tipo_medicao))) return;
  const d = (await dispositivosRepo.listarAtivos()).find(x => x.id === dispositivoId);
  await led(d, 'desligar');
}

/** Desliga o buzzer quando o dispositivo não tem mais alerta Crítico aberto. */
export async function talvezDesligarBuzzer(dispositivoId) {
  const abertos = await alertasRepo.listarAbertos();
  if (abertos.some(a => a.device_id === dispositivoId && nivelDoAlerta(a) === 'critico' && !TIPOS_AVISO.includes(a.tipo_medicao))) return;
  const d = (await dispositivosRepo.listarAtivos()).find(x => x.id === dispositivoId);
  await buzzer(d, 'off');
}

const seguro = (nome, f) => () => f().catch(err => console.error('[alertas] ' + nome + ': ' + err.message));

export function iniciarMotor() {
  // Comunicação conferida a cada 10 s: com o ciclo de 10 s da bancada, o aviso sai até ~10 s depois
  // de vencerem os 3 ciclos sem leitura (RF07).
  setInterval(seguro('comunicação', () => verificarComunicacao()), 10000).unref();
  // Escalonamento conferido a cada 15 s: o contador da tela (SP05) chega a zero no prazo exato, e o
  // alerta sobe para Crítico no máximo ~15 s depois (antes, até 60 s), sem a tela dizer "escalonado"
  // por um minuto antes de o coordenador ser avisado. A consulta só lê pendentes com mais de 5 min.
  setInterval(seguro('escalonamento', () => escalonar()), ESCALONAMENTO_INTERVALO_MS).unref();
  setTimeout(seguro('comunicação', () => verificarComunicacao()), 5000).unref();
  // Hidrômetro parado (CT36): conferido a cada 5 min (o limite é em horas).
  setInterval(seguro('hidrômetro parado', () => verificarHidrometros()), 5 * 60000).unref();
  setTimeout(seguro('hidrômetro parado', () => verificarHidrometros()), 60000).unref();
}
