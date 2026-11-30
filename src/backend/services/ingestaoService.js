// Ingestão das mensagens MQTT: valida a telemetria, resolve o dispositivo pelo device_id
// (devices.device_code), liga cada medição ao ativo dela (models/consolidacao.js: água -> bomba,
// energia -> caixa de energia, temperatura -> ar-condicionado, presença -> contagem de pessoas), grava
// no banco em lotes, atualiza o heartbeat do dispositivo e dos ativos e avisa o painel.
// Depois de gravar, o motor de alertas avalia as leituras válidas (services/motorAlertasService.js).
import { validarTelemetria, paraLinha, itensDoLote, TIPO_MOTIVO_REINICIO } from '../models/telemetria.js';
import * as dispositivos from '../repositories/dispositivoRepository.js';
import * as ativos from '../repositories/ativoRepository.js';
import * as telemetria from '../repositories/telemetriaRepository.js';
import { emitir } from './eventosService.js';
import { ativoDaLeitura } from '../models/consolidacao.js';
import { invalidarCache } from './visaoGeralService.js';
import { avaliarLeituras, limiaresAtuais } from './motorAlertasService.js';
import { leituraEspuria, limiteFisicoPara } from '../models/regrasAlerta.js';
import { invalidarCache as invalidarComparacao } from './comparacaoService.js';
import { responderSync } from './syncService.js';
import { tratarEventoSd } from './cartaoSdService.js';
import { marcarPendentes } from './horaService.js';

const LOTE_MAX = 200;           // linhas por gravação
const FILA_MAX = 5000;          // teto da fila em memória se o banco ficar fora do ar
const INTERVALO_MS = 1000;      // ciclo de gravação
const RECARGA_CADASTRO_MS = 60000;

export const estadoIngestao = { recebidas: 0, gravadas: 0, rejeitadas: 0, ultimaGravacao: null, ultimoErro: null, naoCadastrados: [], espurias: 0, descartadas: 0 };

const fila = [];
let porCodigo = new Map();      // device_code -> device
let listaAtivos = [];           // ativos cadastrados (para a consolidação)
let ativosPorId = new Map();
let cadastroEm = 0;
const avisados = new Map();     // device_code -> último aviso (evita repetir o log)
const topicos = new Map();      // device_code -> 'jll/predio/bancada' (para o comando de LED de alerta)

/** Prefixo dos tópicos de um dispositivo, aprendido das mensagens recebidas (ex.: jll/predio-01/bancada-01). */
export const prefixoDoDispositivo = codigo => topicos.get(codigo) ?? null;
let gravando = false;
let loteAtual = [];             // lote em gravação (já fora da fila)

async function atualizarCadastro(forcar = false) {
  if (!forcar && Date.now() - cadastroEm < RECARGA_CADASTRO_MS) return;
  const [ds, as] = await Promise.all([dispositivos.listarAtivos(), ativos.listarComLocal()]);
  porCodigo = new Map(ds.map(d => [d.device_code, d]));
  listaAtivos = as;
  ativosPorId = new Map(as.map(a => [a.id, a]));
  cadastroEm = Date.now();
}

function avisarNaoCadastrado(codigo) {
  const ultimo = avisados.get(codigo) ?? 0;
  if (Date.now() - ultimo < 600000) return;
  avisados.set(codigo, Date.now());
  estadoIngestao.naoCadastrados = [...avisados.keys()];
  console.warn('[ingestão] dispositivo "' + codigo + '" não está na tabela devices: leituras descartadas até o cadastro (RF02).');
}

/** Dispositivo ativo pelo device_code (cadastro em cache, relido a cada RECARGA_CADASTRO_MS). */
export async function dispositivoPorCodigo(codigo) {
  await atualizarCadastro();
  return porCodigo.get(codigo) ?? null;
}

/** true se ainda há na fila leitura do dispositivo (device_code) esperando gravação. */
export const filaTemDoDispositivo = codigo =>
  fila.some(item => item.dados.device_id === codigo) || loteAtual.some(item => item.dados.device_id === codigo);

/**
 * Fila cheia: descarta as leituras mais antigas. A recuperação vem da sincronização: na próxima
 * conferência, o dispositivo recebe o intervalo que falta e reenvia do cartão.
 */
function descartarExcesso() {
  const excesso = fila.length - FILA_MAX;
  if (excesso <= 0) return;
  fila.splice(0, excesso);
  estadoIngestao.descartadas += excesso;
  console.warn('[ingestão] fila cheia (' + FILA_MAX + '): ' + excesso + ' leitura(s) mais antiga(s) descartada(s); total descartado: ' + estadoIngestao.descartadas);
}

/** Separa jll/{propriedade}/{ativo}/{subtopico...}. */
function partesDoTopico(topico) {
  const p = topico.split('/');
  return { propriedade: p[1], ativo: p[2], subtopico: p.slice(3).join('/') };
}

/** Recebe uma mensagem do broker (chamado pelo mqttService). Não bloqueia. */
export function receberMensagem(topico, payload) {
  const t = partesDoTopico(topico), texto = payload.toString('utf8');
  if (t.subtopico === 'status') {
    emitir('status', { propriedade: t.propriedade, ativo: t.ativo, estado: texto, em: new Date().toISOString() });
    return;
  }
  let obj;
  try { obj = JSON.parse(texto); } catch { estadoIngestao.rejeitadas++; return; }
  if (t.subtopico === 'evento/botao') {
    emitir('botao', { propriedade: t.propriedade, ativo: t.ativo, ...obj });
    return;
  }
  if (t.subtopico === 'evento/sd') {
    tratarEventoSd({ propriedade: t.propriedade, ativo: t.ativo }, obj, { dispositivoPorCodigo })
      .catch(err => console.error('[cartão] ' + err.message));
    return;
  }
  if (t.subtopico === 'sync/pedido') {
    const prefixo = topico.split('/').slice(0, 3).join('/');
    responderSync(prefixo, obj, { dispositivoPorCodigo, filaTemDoDispositivo })
      .catch(err => console.error('[sync] ' + err.message));
    return;
  }
  if (t.subtopico === 'telemetria/lote') {
    receberLote(topico, obj);
    return;
  }
  if (t.subtopico !== 'telemetria') return;
  estadoIngestao.recebidas++;
  const v = validarTelemetria(obj);
  if (!v.ok) {
    estadoIngestao.rejeitadas++;
    console.warn('[ingestão] telemetria ignorada em ' + topico + ': ' + v.erro);
    return;
  }
  enfileirar(topico, v.dados, new Date());
}

function enfileirar(topico, dados, recebidoEm) {
  topicos.set(dados.device_id, topico.split('/').slice(0, 3).join('/'));
  fila.push({ dados, recebidoEm });
  descartarExcesso();   // a cópia fica no cartão do ESP32 e volta na sincronização
}

/** Lote do backlog (telemetria/lote): cada linha vira uma leitura; linha inválida descarta só ela. */
function receberLote(topico, obj) {
  const lote = itensDoLote(obj);
  if (!lote.ok) {
    estadoIngestao.rejeitadas++;
    console.warn('[ingestão] lote ignorado em ' + topico + ': ' + lote.erro);
    return;
  }
  const recebidoEm = new Date();
  let invalidas = 0, primeiroErro = null;
  for (const item of lote.itens) {
    estadoIngestao.recebidas++;
    const v = validarTelemetria(item);
    if (!v.ok) { invalidas++; primeiroErro ??= v.erro; continue; }
    enfileirar(topico, v.dados, recebidoEm);
  }
  if (invalidas) {
    estadoIngestao.rejeitadas += invalidas;
    console.warn('[ingestão] lote em ' + topico + ': ' + invalidas + ' linha(s) ignorada(s) (' + primeiroErro + ')');
  }
}

async function descarregar() {
  if (gravando || !fila.length) return;
  gravando = true;
  const lote = fila.splice(0, LOTE_MAX);
  loteAtual = lote;
  try {
    await atualizarCadastro();
    const cadastrados = await limiaresAtuais().catch(() => []);
    const linhas = [];
    const boots = new Map();   // motivo do reinício por boot (linha motivo_reinicio do cartão)
    for (const item of lote) {
      const d = porCodigo.get(item.dados.device_id);
      if (!d) { avisarNaoCadastrado(item.dados.device_id); continue; }
      if (item.dados.tipo_medicao === TIPO_MOTIVO_REINICIO) {
        const motivo = item.dados.valor;
        if (Number.isInteger(motivo) && motivo >= 0 && motivo <= 255) {
          boots.set(d.id + '/' + item.dados.boot_id, { device_id: d.id, boot_id: item.dados.boot_id, motivo });
        }
        continue;
      }
      const linha = paraLinha(item.dados, d, item.recebidoEm);
      linha.asset_id = ativoDaLeitura(linha.tipo_medicao, d, listaAtivos, ativosPorId);
      // RN08: valor fora da faixa física plausível não é leitura válida, mesmo que o firmware diga que é.
      if (linha.status === 'STATUS_NORMAL') {
        const faixa = limiteFisicoPara(ativosPorId.get(linha.asset_id), linha.tipo_medicao, cadastrados);
        if (leituraEspuria(linha.valor, faixa)) {
          linha.status = 'STATUS_SENSOR_FAULT';
          estadoIngestao.espurias++;
          console.warn('[instrumentação] leitura espúria de ' + linha.tipo_medicao + ' (' + item.dados.sensor_id + '): ' + linha.valor + ' fora de [' + faixa.map(x => x ?? '∞').join(', ') + ']; gravada como STATUS_SENSOR_FAULT');
        }
      }
      linhas.push(linha);
    }
    if (boots.size) await telemetria.registrarBoots([...boots.values()]);
    if (!linhas.length) {
      marcarPendentes([...boots.values()].map(b => b.device_id));
      return;
    }
    const gravadas = await telemetria.inserirLote(linhas);
    // Leituras sem hora e motivos de reinício: a reconstrução da hora confere o dispositivo.
    marcarPendentes([...linhas.filter(l => !l.hora_valida), ...boots.values()].map(l => l.device_id));
    const agora = new Date().toISOString();
    const idsDispositivos = [...new Set(linhas.map(l => l.device_id))];
    const idsAtivos = [...new Set(linhas.map(l => l.asset_id).filter(Boolean))];
    await Promise.all([dispositivos.registrarContato(idsDispositivos, agora), ativos.registrarComunicacao(idsAtivos, agora)]);
    estadoIngestao.gravadas += gravadas.length;
    estadoIngestao.ultimaGravacao = agora;
    estadoIngestao.ultimoErro = null;
    invalidarCache();
    invalidarComparacao();
    emitir('telemetria', { gravadas: gravadas.length, em: agora });
    // Alertas: não seguram a gravação; uma falha aqui só vai para o log.
    avaliarLeituras(gravadas, { ativosPorId, porId: new Map([...porCodigo.values()].map(d => [d.id, d])) })
      .catch(err => console.error('[alertas] ' + err.message));
  } catch (err) {
    // Banco indisponível: o lote volta para o início da fila e é tentado no próximo ciclo.
    fila.unshift(...lote);
    descartarExcesso();
    estadoIngestao.ultimoErro = err.message;
    console.error('[ingestão] ' + err.message);
  } finally {
    loteAtual = [];
    gravando = false;
  }
}

export function iniciarIngestao() {
  setInterval(descarregar, INTERVALO_MS).unref();
}

export const tamanhoFila = () => fila.length;
