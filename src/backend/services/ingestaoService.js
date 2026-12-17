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
import { recalcularDias, diaBrt } from './fechamentoService.js';
import { responderSync } from './syncService.js';
import { tratarEventoSd } from './cartaoSdService.js';
import { marcarPendentes } from './horaService.js';
import { auditar } from './auditoriaService.js';
import { aoLiberar, carregarEscolhas, verificarLeitura } from './sensorAguaService.js';
import { faixaDoPerfil, paraReferencia } from '../models/sensoresAgua.js';
import { validarEventoBotao, registrarToque } from './botaoService.js';
import { aprenderTopico, registrarCadastro, topicoAprendido } from './prefixoMqttService.js';

const LOTE_MAX = 200;           // linhas por gravação
const FILA_MAX = 5000;          // teto da fila em memória se o banco ficar fora do ar
const INTERVALO_MS = 1000;      // ciclo de gravação
const RECARGA_CADASTRO_MS = 60000;
// Leitura sem hora do boot atual com uptime até esta distância do mais recente: é ao vivo (dispara
// alerta). As demais sem hora são do backlog do cartão e esperam a reconstrução da hora.
const JANELA_AO_VIVO_S = 60;
const MAX_REGISTRO = 20;        // últimas leituras descartadas e conflitos guardados para o /api/saude

export const estadoIngestao = {
  recebidas: 0, gravadas: 0, rejeitadas: 0, ultimaGravacao: null, ultimoErro: null, naoCadastrados: [], espurias: 0,
  descartadas: 0,        // fila cheia: voltam pela sincronização com o cartão
  invalidas: 0,          // recusadas pelo banco uma a uma (dado inválido); ficam em ultimasInvalidas
  conflitos: 0,          // chave repetida com valor diferente: a leitura nova não foi gravada
  topicoIncorreto: 0,    // device_id vindo do tópico de outro dispositivo
  ultimasInvalidas: [], ultimosConflitos: [],
};

const fila = [];
let porCodigo = new Map();      // device_code -> device
let listaAtivos = [];           // ativos cadastrados (para a consolidação)
let ativosPorId = new Map();
let cadastroEm = 0;
const avisados = new Map();     // device_code -> último aviso (evita repetir o log)
const bootAtual = new Map();    // device_code -> boot_id informado no último sync/pedido
const maisRecente = new Map();  // device_code -> { boot, up } da leitura mais recente vista

let gravando = false;
let loteAtual = [];             // lote em gravação (já fora da fila)

async function atualizarCadastro(forcar = false) {
  if (!forcar && Date.now() - cadastroEm < RECARGA_CADASTRO_MS) return;
  const [ds, as] = await Promise.all([dispositivos.listarAtivos(), ativos.listarComLocal()]);
  porCodigo = new Map(ds.map(d => [d.device_code, d]));
  registrarCadastro(ds);   // tópico de cada dispositivo para os comandos (services/prefixoMqttService.js)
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

/**
 * O device_id de uma mensagem só vale vindo do tópico do próprio dispositivo: o cadastrado em
 * devices.topico_mqtt ou, sem cadastro, o primeiro em que ele apareceu desde que o backend subiu.
 * Assim um cliente do broker não abre aviso, pede sincronização ou grava leitura em nome de outro.
 * @param {{ topico_mqtt?: string|null } | null | undefined} dispositivo  cadastro, se já carregado
 */
export function origemConfere(codigo, prefixo, dispositivo = porCodigo.get(codigo)) {
  const esperado = dispositivo?.topico_mqtt || topicoAprendido(codigo);
  if (!esperado) { aprenderTopico(codigo, prefixo); return true; }
  if (esperado === prefixo) return true;
  estadoIngestao.topicoIncorreto++;
  const chave = codigo + '@' + prefixo, ultimo = avisados.get(chave) ?? 0;
  if (Date.now() - ultimo > 600000) {
    avisados.set(chave, Date.now());
    console.warn('[ingestão] "' + codigo + '" publicou em ' + prefixo + ', mas o tópico dele é ' + esperado + ': mensagem ignorada.');
  }
  return false;
}

/** Leitura sem hora vinda do boot em curso (ao vivo), e não do backlog do cartão. */
function aoVivo(dados) {
  const codigo = dados.device_id, up = dados.uptime_s ?? 0;
  const visto = maisRecente.get(codigo);
  if (!visto || dados.boot_id > visto.boot || (dados.boot_id === visto.boot && up > visto.up)) {
    maisRecente.set(codigo, { boot: dados.boot_id, up });
  }
  const boot = bootAtual.get(codigo) ?? maisRecente.get(codigo).boot;
  const recente = maisRecente.get(codigo);
  return dados.boot_id === boot && (recente.boot !== boot || recente.up - up <= JANELA_AO_VIVO_S);
}

const prefixoDe = topico => topico.split('/').slice(0, 3).join('/');
const guardar = (lista, item) => { lista.push(item); if (lista.length > MAX_REGISTRO) lista.shift(); };
const chaveLeitura = l => [l.device_id, l.sensor_id, l.tipo_medicao, l.boot_id, l.amostra].join('|');

// Modos de {base}/evento/buzzer: toque contínuo do alerta Crítico, aviso de 5 s em bipes ou silêncio.
const MODOS_BUZZER = ['continuo', 'aviso', 'desligado'];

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
  const prefixo = prefixoDe(topico);
  if (t.subtopico === 'evento/botao') {
    // Toque no botão da bancada: confere o JSON e a origem (como os outros eventos), guarda o último
    // toque para o cartão do aparelho e avisa o painel do gestor. Antes ia direto ao painel, sem
    // conferência, e com os campos do payload podendo sobrescrever o prédio e o ativo do tópico.
    const v = validarEventoBotao(obj);
    if (!v.ok) { estadoIngestao.rejeitadas++; console.warn('[ingestão] evento do botão ignorado em ' + topico + ': ' + v.erro); return; }
    if (!origemConfere(obj.device_id, prefixo)) return;
    const toque = registrarToque(obj.device_id, v.toque);
    emitir('botao', { propriedade: t.propriedade, ativo: t.ativo, dispositivo: obj.device_id, ...toque });
    return;
  }
  if (t.subtopico === 'evento/buzzer') {
    // O que o buzzer do ESP32 está tocando (retido, publicado na mudança): só repassa ao painel.
    if (typeof obj?.device_id !== 'string' || !MODOS_BUZZER.includes(obj.modo)) { estadoIngestao.rejeitadas++; return; }
    if (!origemConfere(obj.device_id, prefixo)) return;
    emitir('buzzer', {
      propriedade: t.propriedade, ativo: t.ativo, device_id: obj.device_id, modo: obj.modo,
      uptime_s: Number.isInteger(obj.uptime_s) ? obj.uptime_s : null, em: new Date().toISOString(),
    });
    return;
  }
  if (t.subtopico === 'evento/comando') {
    // Comandos que o ESP32 descartou (fila de 4 cheia, fragmentados, grandes demais, tópico
    // incompatível, retidos transitórios, expirados por TTL ou duplicados): ficam na trilha de
    // auditoria, com o dispositivo, quantidade e (quando informado pelo firmware) motivo e origem.
    const n = obj?.descartados;
    if (typeof obj?.device_id !== 'string' || !Number.isInteger(n) || n < 1 || n > 1000000) { estadoIngestao.rejeitadas++; return; }
    if (!origemConfere(obj.device_id, prefixo)) return;
    const detalhes = {
      device_id: obj.device_id,
      descartados: n,
      total: Number.isInteger(obj.total) ? obj.total : null,
      uptime_s: Number.isInteger(obj.uptime_s) ? obj.uptime_s : null,
    };
    if (typeof obj.motivo === 'string' && /^[a-z0-9_]{1,48}$/.test(obj.motivo)) detalhes.motivo = obj.motivo;
    if (obj.origem === 'led' || obj.origem === 'buzzer') detalhes.origem = obj.origem;
    auditar(null, {
      acao: 'comando_descartado', resultado: 'falha', rota: 'mqtt ' + prefixo + '/evento/comando',
      detalhes,
    });
    return;
  }
  if (t.subtopico === 'evento/sd') {
    tratarEventoSd({ propriedade: t.propriedade, ativo: t.ativo, prefixo }, obj, { dispositivoPorCodigo, origemConfere })
      .catch(err => console.error('[cartão] ' + err.message));
    return;
  }
  if (t.subtopico === 'sync/pedido') {
    // O pedido traz o boot em curso: separa as leituras ao vivo das do backlog.
    if (typeof obj?.device_id === 'string' && Number.isInteger(obj.boot_id) && obj.boot_id >= 0
        && origemConfere(obj.device_id, prefixo)) bootAtual.set(obj.device_id, obj.boot_id);
    responderSync(prefixo, obj, { dispositivoPorCodigo, filaTemDoDispositivo, origemConfere })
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
  const prefixo = prefixoDe(topico);
  if (!origemConfere(dados.device_id, prefixo)) { estadoIngestao.rejeitadas++; return; }
  const vivo = aoVivo(dados);   // sempre: a leitura com hora também marca o boot e o uptime mais recentes
  fila.push({ dados, recebidoEm, prefixo, aoVivo: dados.hora_valida === true || vivo });
  descartarExcesso();   // a cópia fica no cartão do ESP32 e volta na sincronização
}

// Leituras de água liberadas da quarentena (a gestão informou o sensor): voltam para a fila.
aoLiberar(itens => { fila.push(...itens); descartarExcesso(); });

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

/** Grava o que está na fila (exportada para os testes; em produção roda a cada INTERVALO_MS). */
export async function descarregar() {
  if (gravando || !fila.length) return;
  gravando = true;
  const lote = fila.splice(0, LOTE_MAX);
  loteAtual = lote;
  const retidas = new Set();   // água rejeitada ou na quarentena: não volta à fila se o banco falhar
  try {
    await atualizarCadastro();
    const cadastrados = await limiaresAtuais().catch(() => []);
    await carregarEscolhas().catch(() => {});
    const linhas = [];
    const boots = new Map();   // motivo do reinício por boot (linha motivo_reinicio do cartão)
    const vivas = new Set();     // chaves das leituras ao vivo (as do backlog sem hora não disparam alerta)
    for (const item of lote) {
      const d = porCodigo.get(item.dados.device_id);
      if (!d) { avisarNaoCadastrado(item.dados.device_id); continue; }
      // O cadastro pode ter chegado depois da mensagem: confere de novo com o tópico cadastrado.
      if (item.prefixo && !origemConfere(item.dados.device_id, item.prefixo, d)) continue;
      if (item.dados.tipo_medicao === TIPO_MOTIVO_REINICIO) {
        const motivo = item.dados.valor;
        if (Number.isInteger(motivo) && motivo >= 0 && motivo <= 255) {
          boots.set(d.id + '/' + item.dados.boot_id, { device_id: d.id, boot_id: item.dados.boot_id, motivo });
        }
        continue;
      }
      // Água (#218): identifica o sensor (YF-S201 invasivo ou TUF-2000M ultrassônico) e aplica o perfil;
      // sem reconhecimento, a leitura é rejeitada no log e fica na quarentena até a gestão responder.
      const sensor = verificarLeitura(item, d);
      if (!sensor.aceitar) { estadoIngestao.rejeitadas++; retidas.add(item); continue; }
      const linha = paraLinha(item.dados, d, item.recebidoEm);
      linha.asset_id = ativoDaLeitura(linha.tipo_medicao, d, listaAtivos, ativosPorId);
      // RN08: valor fora da faixa física plausível não é leitura válida, mesmo que o firmware diga que é.
      // Nas medições de água a faixa é a do perfil do sensor, comparada na unidade de referência (L/min, L).
      if (linha.status === 'STATUS_NORMAL') {
        const faixa = limiteFisicoPara(ativosPorId.get(linha.asset_id), linha.tipo_medicao, cadastrados, faixaDoPerfil(sensor.perfil, linha.tipo_medicao));
        const comparado = sensor.perfil ? paraReferencia(linha.tipo_medicao, linha.valor, linha.unidade) : linha.valor;
        if (leituraEspuria(comparado, faixa)) {
          linha.status = 'STATUS_SENSOR_FAULT';
          estadoIngestao.espurias++;
          console.warn('[instrumentação] leitura espúria de ' + linha.tipo_medicao + ' (' + item.dados.sensor_id + '): ' + linha.valor + ' fora de [' + faixa.map(x => x ?? '∞').join(', ') + ']; gravada como STATUS_SENSOR_FAULT');
        }
      }
      linhas.push(linha);
      if (item.aoVivo !== false) vivas.add(chaveLeitura(linha));
    }
    if (boots.size) {
      try { await telemetria.registrarBoots([...boots.values()]); }
      catch (err) {
        if (!falhaDeDado(err)) throw err;
        for (const b of boots.values()) recusar({ ...b, sensor_id: '-', tipo_medicao: TIPO_MOTIVO_REINICIO, amostra: '-', valor: b.motivo }, err);
        boots.clear();
      }
    }
    if (!linhas.length) {
      marcarPendentes([...boots.values()].map(b => b.device_id));
      return;
    }
    const gravadas = await gravar(linhas);
    falhasEstrutura = 0;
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
    const agoraFechamento = new Date();
    const diasAtrasados = [...new Set(gravadas
      .filter(l => Number.isFinite(Date.parse(l.recorded_at)))
      .map(l => diaBrt(new Date(l.recorded_at)))
      .filter(dia => dia < diaBrt(agoraFechamento)))];
    if (diasAtrasados.length) {
      recalcularDias(diasAtrasados, agoraFechamento).catch(err => console.error('[fechamento] ' + err.message));
    }
    emitir('telemetria', { gravadas: gravadas.length, em: agora });
    // Alertas: só leituras ao vivo (o backlog do cartão é histórico). Não seguram a gravação.
    const paraAlertas = gravadas.filter(g => g.hora_origem !== 'recepcao' || vivas.has(chaveLeitura(g)));
    avaliarLeituras(paraAlertas, { ativosPorId, porId: new Map([...porCodigo.values()].map(d => [d.id, d])) })
      .catch(err => console.error('[alertas] ' + err.message));
    // Chave repetida com valor diferente não é reenvio: registra, para a colisão não passar em silêncio.
    conferirConflitos(linhas, gravadas).catch(err => console.error('[ingestão] conferência de repetidas: ' + err.message));
  } catch (err) {
    // Banco indisponível ou fora de versão: o lote volta para o início da fila e é tentado de novo.
    // A fila não para por um lote só: dado inválido é separado em gravar() (linha a linha).
    // A água rejeitada ou guardada na quarentena fica de fora: senão entraria de novo a cada tentativa.
    fila.unshift(...lote.filter(i => !retidas.has(i)));
    descartarExcesso();
    estadoIngestao.ultimoErro = err.message;
    if (falhaDeEstrutura(err) && falhasEstrutura++ % 60 === 0) {
      console.error('[ingestão] o banco não tem a estrutura que este backend espera (' + err.codigo + '). '
        + 'Rode database/migracao-envio-sd.sql com o backend parado e suba o backend de novo. As leituras esperam na fila e no cartão do ESP32.');
    } else if (!falhaDeEstrutura(err)) console.error('[ingestão] ' + err.message);
  } finally {
    loteAtual = [];
    gravando = false;
  }
}

// SQLSTATE do PostgreSQL: 22 (dado inválido) e 23 (restrição violada) são de uma linha; 42 (coluna,
// tabela ou restrição do ON CONFLICT inexistente) é o banco fora da versão do backend.
const falhaDeDado = err => /^(22|23)/.test(err?.codigo ?? '');
const falhaDeEstrutura = err => /^42/.test(err?.codigo ?? '');
let falhasEstrutura = 0;

/**
 * Grava o lote. Se o banco recusar por dado inválido, grava linha a linha e separa só as recusadas
 * (ficam no log e em estadoIngestao.ultimasInvalidas): um lote com uma linha ruim não trava a fila.
 */
async function gravar(linhas) {
  try {
    return await telemetria.inserirLote(linhas);
  } catch (err) {
    if (!falhaDeDado(err) || linhas.length === 1) {
      if (falhaDeDado(err)) recusar(linhas[0], err);
      if (falhaDeDado(err)) return [];
      throw err;
    }
    const gravadas = [];
    for (const l of linhas) {
      try { gravadas.push(...await telemetria.inserirLote([l])); }
      catch (e) {
        if (!falhaDeDado(e)) throw e;
        // 23503: o ativo foi apagado depois do cache do cadastro; a leitura entra sem ativo.
        if (e.codigo === '23503' && l.asset_id) {
          try { gravadas.push(...await telemetria.inserirLote([{ ...l, asset_id: null }])); cadastroEm = 0; continue; }
          catch (e2) { if (!falhaDeDado(e2)) throw e2; recusar(l, e2); continue; }
        }
        recusar(l, e);
      }
    }
    return gravadas;
  }
}

function recusar(linha, err) {
  estadoIngestao.invalidas++;
  const resumo = { em: new Date().toISOString(), chave: chaveLeitura(linha), valor: linha.valor, erro: err.codigo + ' ' + err.message };
  guardar(estadoIngestao.ultimasInvalidas, resumo);
  console.error('[ingestão] leitura recusada pelo banco e descartada: ' + JSON.stringify(resumo));
}

/** Linhas não gravadas (chave já existente): compara valor e uptime_s com a gravada. */
async function conferirConflitos(linhas, gravadas) {
  if (gravadas.length >= linhas.length) return;
  const feitas = new Set(gravadas.map(chaveLeitura));
  const ignoradas = linhas.filter(l => !feitas.has(chaveLeitura(l)));
  if (!ignoradas.length) return;
  const existentes = new Map((await telemetria.existentesPorChave(ignoradas)).map(e => [chaveLeitura(e), e]));
  for (const l of ignoradas) {
    const e = existentes.get(chaveLeitura(l));
    if (!e) continue;
    if (Number(e.valor) === Number(l.valor) && (e.uptime_s ?? null) === (l.uptime_s ?? null)) continue;   // reenvio
    estadoIngestao.conflitos++;
    const resumo = { em: new Date().toISOString(), chave: chaveLeitura(l), gravado: { valor: Number(e.valor), uptime_s: e.uptime_s }, recebido: { valor: l.valor, uptime_s: l.uptime_s } };
    guardar(estadoIngestao.ultimosConflitos, resumo);
    console.warn('[ingestão] chave repetida com outro valor (boot_id e amostra reaproveitados?): ' + JSON.stringify(resumo));
  }
}

export function iniciarIngestao() {
  setInterval(descarregar, INTERVALO_MS).unref();
}

export const tamanhoFila = () => fila.length;
