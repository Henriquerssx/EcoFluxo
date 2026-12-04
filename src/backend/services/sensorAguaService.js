// Camada de verificação das leituras de água na ingestão (SP04, #218; perfis em models/sensoresAgua.js).
// Para cada leitura de fluxo de água:
//   1. identifica o sensor (sensor_id, escolha da gestão ou assinatura da leitura);
//   2. reconhecida: segue com o tratamento do perfil (faixa física e alertas na unidade de referência)
//      e é gravada com o sensor_id que o ESP32 publicou (a sincronização do cartão SD e a chave única
//      usam esse valor; o perfil é resolvido na leitura por perfilDe). Se o dispositivo trocou de sensor, registra a troca no
//      log e avisa os painéis abertos (evento 'sensor_agua'), sem ajuste manual;
//   3. não reconhecida: é rejeitada e registrada no log, sem derrubar a ingestão, e fica numa quarentena
//      na memória (QUARENTENA_MAX por dispositivo e sensor_id) enquanto a plataforma pergunta à gestão
//      qual sensor está instalado. Com a resposta, a escolha é gravada (sensores_agua_escolhas) e as
//      leituras da quarentena voltam para a fila de gravação;
//   4. leitura incompatível com o perfil reconhecido (medição que ele não mede ou unidade não aceita) é
//      rejeitada no log, sem pergunta: é payload inválido.
import { supabase } from '../database/supabase.js';
import * as dispositivosRepo from '../repositories/dispositivoRepository.js';
import * as telemetriaRepo from '../repositories/telemetriaRepository.js';
import * as ativosRepo from '../repositories/ativoRepository.js';
import { MEDICOES_FLUXO, PERFIS, chaveEscolha, identificar, paraReferencia, perfilPeloSensorId, resumoPerfil, unidadeDeReferencia } from '../models/sensoresAgua.js';
import { emitir } from './eventosService.js';

export const QUARENTENA_MAX = 300;         // leituras guardadas por dispositivo e sensor_id
export const QUARENTENA_TTL_MS = 24 * 3600000;
const TABELA = 'sensores_agua_escolhas';
const RECARGA_MS = 60000;
// Troca de sensor só é registrada (log e aviso aos painéis) se o perfil anterior durou ao menos isto:
// dois sensores no mesmo dispositivo, alternando a cada ciclo, não inundam o log nem recarregam a tela.
const TROCA_MIN_MS = 60000;
const CACHE_CONSOLIDADO_MS = 60000;

const escolhas = new Map();      // chaveEscolha -> { perfil, sensorId, dispositivoId, definidoPor, definidoEm }
const quarentena = new Map();    // chaveEscolha -> { dispositivoId, dispositivo, sensorId, medicoes, unidades, quantas, primeiraEm, ultimaEm, motivo, itens }
const atual = new Map();         // dispositivoId -> { perfil, por, sensorId, desde }
const avisados = new Set();      // logs de identificação já escritos (um por dispositivo, sensor e forma)
let carregadoEm = 0, semTabela = false, reenfileirar = null;
export const estadoSensores = { rejeitadas: 0, quarentena: 0, trocas: 0 };

/** A ingestão informa como devolver leituras à fila (quarentena liberada pela gestão). */
export const aoLiberar = fn => { reenfileirar = fn; };

/** Perfil de uma leitura gravada: pelo sensor_id ou pela escolha da gestão para o dispositivo. */
export const perfilDe = (deviceId, sensorId) => perfilPeloSensorId(sensorId) ?? PERFIS[escolhas.get(chaveEscolha(deviceId, sensorId))?.perfil] ?? null;

const tabelaFaltando = e => ['42P01', 'PGRST205', 'PGRST204'].includes(e?.code);
function avisarSemTabela(e) {
  if (!semTabela) console.warn('[sensor de água] tabela ' + TABELA + ' indisponível (' + (e?.message ?? 'sem banco') + '): aplique database/migracao-sensor-ultrassonico.sql. Escolhas da gestão mantidas na memória até lá.');
  semTabela = true;
}

/** Recarrega as escolhas da gestão do banco (no máximo uma vez por minuto, ou forçado). */
export async function carregarEscolhas(forcar = false) {
  if (!supabase || semTabela || (!forcar && Date.now() - carregadoEm < RECARGA_MS)) return;
  carregadoEm = Date.now();
  const { data, error } = await supabase.from(TABELA).select('device_id, sensor_id_recebido, perfil, definido_por, definido_em');
  if (error) { if (tabelaFaltando(error)) avisarSemTabela(error); else console.warn('[sensor de água] ' + error.message); return; }
  for (const l of data ?? []) {
    escolhas.set(chaveEscolha(l.device_id, l.sensor_id_recebido), { perfil: l.perfil, sensorId: l.sensor_id_recebido, dispositivoId: l.device_id, definidoPor: l.definido_por, definidoEm: l.definido_em });
  }
}

function logUmaVez(chave, texto, nivel = 'log') {
  if (avisados.has(chave)) return;
  avisados.add(chave);
  console[nivel](texto);
}

function guardarNaQuarentena(item, d, motivo, agora) {
  const k = chaveEscolha(d.id, item.dados.sensor_id);
  let q = quarentena.get(k);
  if (!q) {
    q = { dispositivoId: d.id, dispositivo: d.device_code, sensorId: item.dados.sensor_id, medicoes: new Set(), unidades: new Set(), quantas: 0, primeiraEm: agora, ultimaEm: agora, motivo, itens: [] };
    quarentena.set(k, q);
    emitir('sensor_agua', { tipo: 'pendente', dispositivo: d.device_code, sensorId: item.dados.sensor_id, em: agora });
  }
  q.medicoes.add(item.dados.tipo_medicao);
  q.unidades.add(item.dados.unidade);
  q.quantas++;
  q.ultimaEm = agora;
  q.motivo = motivo;
  q.itens.push(item);
  if (q.itens.length > QUARENTENA_MAX) q.itens.shift();   // fica a parte mais recente
  estadoSensores.quarentena = [...quarentena.values()].reduce((a, x) => a + x.itens.length, 0);
}

function limparQuarentena(agoraMs) {
  for (const [k, q] of quarentena) if (agoraMs - Date.parse(q.ultimaEm) > QUARENTENA_TTL_MS) quarentena.delete(k);
}

function registrarAtual(d, perfil, por, sensorId, agora) {
  const antes = atual.get(d.id);
  if (antes?.perfil === perfil.id) { if (antes.por !== por) antes.por = por; return; }
  atual.set(d.id, { perfil: perfil.id, por, sensorId, desde: agora });
  if (antes && Date.parse(agora) - Date.parse(antes.desde) >= TROCA_MIN_MS) {
    estadoSensores.trocas++;
    console.log('[sensor de água] ' + d.device_code + ': troca de sensor ' + antes.perfil + ' -> ' + perfil.id + ' (tratamento trocado automaticamente)');
    emitir('sensor_agua', { tipo: 'troca', dispositivo: d.device_code, de: antes.perfil, para: perfil.id, em: agora });
  }
}

/**
 * Verifica uma leitura da fila antes de virar linha da tabela telemetry.
 * @param {{ dados: object }} item  item da fila da ingestão
 * @param {{ id: string, device_code: string }} d  dispositivo cadastrado
 * @returns {{ aceitar: true, perfil: object|null, sensorId: string } | { aceitar: false }}
 *   sensorId: o que vai para a coluna sensor_id (o publicado pelo ESP32).
 */
export function verificarLeitura(item, d, agora = new Date().toISOString()) {
  const p = item.dados;
  if (!MEDICOES_FLUXO.includes(p.tipo_medicao)) return { aceitar: true, perfil: null, sensorId: p.sensor_id };
  const escolha = escolhas.get(chaveEscolha(d.id, p.sensor_id))?.perfil ?? null;
  const r = identificar(p, escolha);
  if (!r.ok) {
    estadoSensores.rejeitadas++;
    console.warn('[sensor de água] leitura rejeitada de ' + d.device_code + ' (' + p.tipo_medicao + '=' + p.valor + ' ' + p.unidade + '): ' + r.motivo
      + (r.perguntar ? '; aguardando a gestão informar o sensor' : ''));
    if (r.perguntar) { limparQuarentena(Date.parse(agora)); guardarNaQuarentena(item, d, r.motivo, agora); }
    return { aceitar: false };
  }
  if (r.por !== 'sensor_id') {
    logUmaVez(d.id + '|' + p.sensor_id + '|' + r.por, '[sensor de água] ' + d.device_code + ': sensor_id "' + p.sensor_id + '" tratado como ' + r.perfil.id
      + (r.por === 'usuario' ? ' (escolha da gestão)' : ' (pela assinatura da leitura: ' + p.tipo_medicao + ' em ' + p.unidade + ')'));
  }
  registrarAtual(d, r.perfil, r.por, p.sensor_id, agora);
  return { aceitar: true, perfil: r.perfil, sensorId: p.sensor_id };
}

/**
 * Resposta da gestão: o sensor_id que o dispositivo publica é do perfil escolhido. Grava a escolha e
 * devolve à fila as leituras da quarentena desse dispositivo e sensor_id.
 * @returns {Promise<{ perfil: string, liberadas: number, persistido: boolean }>}
 */
export async function definirSensor({ dispositivo, sensorId, perfil }, usuario) {
  if (!PERFIS[perfil]) throw Object.assign(new Error('Perfil de sensor desconhecido.'), { status: 400 });
  if (typeof sensorId !== 'string' || !sensorId.trim() || sensorId.length > 50) throw Object.assign(new Error('sensorId inválido.'), { status: 400 });
  if (typeof dispositivo !== 'string' || !dispositivo.trim() || dispositivo.length > 50) throw Object.assign(new Error('Dispositivo inválido.'), { status: 400 });
  const d = (await dispositivosRepo.listarAtivos()).find(x => x.device_code === dispositivo || x.id === dispositivo);
  if (!d) throw Object.assign(new Error('Dispositivo não encontrado.'), { status: 404 });
  const conhecido = perfilPeloSensorId(sensorId);
  if (conhecido && conhecido.id !== perfil) {
    throw Object.assign(new Error('O sensor_id "' + sensorId + '" já é reconhecido como ' + conhecido.id + '.'), { status: 409, codigo: 'SENSOR_JA_RECONHECIDO' });
  }
  const agora = new Date().toISOString();
  let persistido = false;
  if (supabase && !semTabela) {
    const { error } = await supabase.from(TABELA).upsert(
      { device_id: d.id, sensor_id_recebido: sensorId, perfil, definido_por: usuario?.id ?? null, definido_em: agora },
      { onConflict: 'device_id,sensor_id_recebido' },
    );
    if (error) { if (tabelaFaltando(error)) avisarSemTabela(error); else throw Object.assign(new Error('gravar escolha do sensor: ' + error.message), { status: 502 }); }
    else persistido = true;
  }
  // Só depois de gravar: se o banco recusar, nada muda (nem a escolha, nem a quarentena).
  escolhas.set(chaveEscolha(d.id, sensorId), { perfil, sensorId, dispositivoId: d.id, definidoPor: usuario?.id ?? null, definidoEm: agora });
  const k = chaveEscolha(d.id, sensorId);
  const q = quarentena.get(k);
  quarentena.delete(k);
  // Volta para a fila só o que o perfil escolhido aceita; o resto é informado (seria rejeitado de novo).
  const todas = q?.itens ?? [];
  const itens = todas.filter(i => identificar(i.dados, perfil).ok);
  const descartadas = todas.length - itens.length;
  if (itens.length && reenfileirar) reenfileirar(itens);
  estadoSensores.quarentena = [...quarentena.values()].reduce((a, x) => a + x.itens.length, 0);
  console.log('[sensor de água] ' + d.device_code + ': gestão informou que "' + sensorId + '" é ' + perfil + (itens.length ? '; ' + itens.length + ' leitura(s) da quarentena devolvida(s) à fila' : '')
    + (descartadas ? '; ' + descartadas + ' descartada(s): o ' + perfil + ' não publica essas medições nessas unidades' : ''));
  emitir('sensor_agua', { tipo: 'definido', dispositivo: d.device_code, sensorId, perfil, em: agora });
  consolidados.clear();
  return { perfil, liberadas: itens.length, descartadas, persistido };
}

const LEITURAS_RECENTES = 300;

/**
 * Situação para as telas: sensor de água de cada dispositivo (identificado pela leitura mais recente),
 * as últimas leituras de cada medição do perfil e as identificações pendentes.
 */
export async function situacaoSensores() {
  await carregarEscolhas().catch(() => {});
  const disp = await dispositivosRepo.listarAtivos();
  // Só as medições de água: as outras (energia, clima, presença) não tiram o medidor da janela.
  const leituras = await telemetriaRepo.ultimasLeiturasDe(disp.map(d => d.id), MEDICOES_FLUXO, LEITURAS_RECENTES);
  const porDisp = new Map();
  for (const l of leituras) { if (!porDisp.has(l.device_id)) porDisp.set(l.device_id, []); porDisp.get(l.device_id).push(l); }
  const dispositivos = [];
  for (const d of disp) {
    const ls = porDisp.get(d.id) ?? [];
    if (!ls.length && !atual.has(d.id)) continue;
    const perfil = perfilDe(d.id, ls[0]?.sensor_id) ?? PERFIS[atual.get(d.id)?.perfil] ?? null;
    const doPerfil = perfil ? ls.filter(l => perfilDe(d.id, l.sensor_id)?.id === perfil.id) : [];
    const medicoes = {};
    for (const l of doPerfil) {
      if (medicoes[l.tipo_medicao]) continue;
      medicoes[l.tipo_medicao] = { valor: Number(l.valor), unidade: l.unidade, status: l.status, em: l.recorded_at };
    }
    // Volume do último minuto: soma do volume dos ciclos válidos nos 60 s antes do ciclo mais recente
    // (o volume de um ciclo de 10 s pula muito; o minuto é estável e serve para testes de volume).
    const ciclos = doPerfil.filter(l => l.tipo_medicao === 'volume_periodo' && l.status === 'STATUS_NORMAL');
    const ref = ciclos.length ? Date.parse(ciclos[0].recorded_at) : null;
    const janela = ref === null ? [] : ciclos.filter(l => ref - Date.parse(l.recorded_at) < 60000);
    const litrosMinuto = janela.length ? janela.reduce((a, l) => a + (paraReferencia('volume_periodo', Number(l.valor), l.unidade) ?? 0), 0) : null;
    // Troca recente: há leituras de outro perfil entre as recentes do dispositivo.
    const anterior = ls.map(l => perfilDe(d.id, l.sensor_id)?.id).find(id => id && id !== perfil?.id) ?? null;
    const mem = atual.get(d.id);
    dispositivos.push({
      dispositivo: d.device_code,
      perfil: resumoPerfil(perfil),
      identificadoPor: mem?.perfil === perfil?.id ? mem.por : perfil ? 'sensor_id' : null,
      sensorIdRecebido: mem?.perfil === perfil?.id ? mem.sensorId : ls[0]?.sensor_id ?? null,
      desde: mem?.perfil === perfil?.id ? mem.desde : null,
      perfilAnterior: anterior,
      ultimaLeitura: ls[0]?.recorded_at ?? null,
      medicoes,
      ultimoMinuto: { litros: litrosMinuto, ciclos: janela.length },
    });
  }
  const pendentes = [...quarentena.values()].map(q => ({
    dispositivo: q.dispositivo, sensorId: q.sensorId, medicoes: [...q.medicoes], unidades: [...q.unidades],
    quantas: q.quantas, guardadas: q.itens.length, primeiraEm: q.primeiraEm, ultimaEm: q.ultimaEm, motivo: q.motivo,
    exemplos: q.itens.slice(-5).map(i => ({ medicao: i.dados.tipo_medicao, valor: i.dados.valor, unidade: i.dados.unidade })),
  }));
  return {
    perfis: Object.values(PERFIS).map(resumoPerfil),
    dispositivos,
    pendentes,
    persistido: !!supabase && !semTabela,
  };
}

// ─── Consolidação das leituras de água (exportação CSV/XLSX) ──────────────────────
export const PERIODOS_CONSOLIDACAO = [1, 7, 30, 90];
const consolidados = new Map();   // dias -> { em, promessa }: a tela de exportação recarrega a cada leitura nova
const LIMITE_AMOSTRA = 20000;   // sem a função no banco: leituras trazidas por medição
const num = v => (v === null || v === undefined ? null : Number(v));

/** Sem a função consolidar_agua no banco (migração não aplicada): agrega no backend uma amostra. */
async function consolidarNoBackend(desdeIso) {
  const linhas = [];
  let amostra = false;
  for (const tipo of MEDICOES_FLUXO) {
    const ls = await telemetriaRepo.leiturasDaMedicaoPaginadas(tipo, desdeIso, LIMITE_AMOSTRA);
    if (ls.length >= LIMITE_AMOSTRA) amostra = true;
    const grupos = new Map();
    for (const l of ls) {
      const k = l.device_id + '|' + l.sensor_id + '|' + l.unidade;
      if (!grupos.has(k)) grupos.set(k, { device_id: l.device_id, sensor_id: l.sensor_id, tipo_medicao: tipo, unidade: l.unidade, v: [], falhas: 0, primeira_em: l.recorded_at, ultima_em: l.recorded_at, ultimo_valor: null });
      const g = grupos.get(k);
      g.ultima_em = l.recorded_at;
      if (l.status === 'STATUS_NORMAL') { g.v.push(Number(l.valor)); g.ultimo_valor = Number(l.valor); } else g.falhas++;
    }
    for (const { v, ...g } of grupos.values()) {
      const soma = v.reduce((a, b) => a + b, 0);
      linhas.push({
        ...g, validas: v.length, minimo: v.length ? Math.min(...v) : null, maximo: v.length ? Math.max(...v) : null,
        media: v.length ? soma / v.length : null, soma: v.length ? soma : null,
        abaixo_qualidade: tipo === 'qualidade_sinal' ? v.filter(x => x < 60).length : 0,
      });
    }
  }
  return { linhas, amostra };
}

/**
 * Consolidado das leituras de água no período, por dispositivo e sensor: para cada medição, leituras
 * válidas e com falha, mínimo, média e máximo (na unidade publicada e na de referência) e a última
 * leitura; o volume no período (soma do volume_periodo válido) e, no TUF-2000M, a qualidade do sinal.
 */
export function consolidadoAgua(dias = 7, agora = null) {
  const d = PERIODOS_CONSOLIDACAO.includes(Number(dias)) ? Number(dias) : 7;
  if (agora) return consolidar(d, agora);   // instante fixo (testes): sem cache
  const salvo = consolidados.get(d);
  if (salvo && Date.now() - salvo.em < CACHE_CONSOLIDADO_MS) return salvo.promessa;
  const promessa = consolidar(d, new Date());
  consolidados.set(d, { em: Date.now(), promessa });
  promessa.catch(() => consolidados.delete(d));
  return promessa;
}

async function consolidar(d, agora) {
  await carregarEscolhas().catch(() => {});   // perfil dos sensor_id informados pela gestão
  const desde = new Date(agora.getTime() - d * 86400000).toISOString();
  let linhas, origem = 'banco';
  const r = supabase ? await supabase.rpc('consolidar_agua', { p_desde: desde }) : { error: { code: 'SEM_BANCO' } };
  if (!r.error) linhas = r.data ?? [];
  else if (['PGRST202', '42883', 'SEM_BANCO'].includes(r.error.code)) {
    if (r.error.code !== 'SEM_BANCO') logUmaVez('consolidar_agua', '[sensor de água] função consolidar_agua indisponível: aplique database/migracao-sensor-ultrassonico.sql. Consolidando no backend (até ' + LIMITE_AMOSTRA + ' leituras por medição).', 'warn');
    const b = await consolidarNoBackend(desde);
    linhas = b.linhas;
    origem = b.amostra ? 'amostra' : 'backend';
  } else throw Object.assign(new Error('consolidar água: ' + r.error.message), { status: 502 });

  const [disp, locais] = await Promise.all([dispositivosRepo.listarAtivos(), ativosRepo.listarLocais().catch(() => [])]);
  const porId = new Map(disp.map(x => [x.id, x]));
  const edificioDe = new Map(locais.map(l => [l.id, l.building_name || l.name || null]));
  const grupos = new Map();
  for (const l of linhas) {
    const perfil = perfilDe(l.device_id, l.sensor_id);
    const k = l.device_id + '|' + (perfil?.id ?? l.sensor_id);
    if (!grupos.has(k)) {
      const dv = porId.get(l.device_id);
      grupos.set(k, { dispositivo: dv?.device_code ?? l.device_id, edificio: edificioDe.get(dv?.location_id) ?? null, perfil: resumoPerfil(perfil), sensorId: l.sensor_id, medicoes: [], volumeM3: null, qualidade: null });
    }
    const g = grupos.get(k);
    const ref = v => (v === null ? null : paraReferencia(l.tipo_medicao, v, l.unidade));
    const validas = Number(l.validas), falhas = Number(l.falhas);
    g.medicoes.push({
      medicao: l.tipo_medicao, unidade: l.unidade, validas, falhas, pctValidas: validas + falhas ? validas / (validas + falhas) : null,
      minimo: num(l.minimo), media: num(l.media), maximo: num(l.maximo), ultimoValor: num(l.ultimo_valor), primeiraEm: l.primeira_em, ultimaEm: l.ultima_em,
      unidadeRef: unidadeDeReferencia(l.tipo_medicao), minimoRef: ref(num(l.minimo)), mediaRef: ref(num(l.media)), maximoRef: ref(num(l.maximo)),
    });
    if (l.tipo_medicao === 'volume_periodo' && l.soma !== null && l.soma !== undefined) {
      const litros = paraReferencia('volume_periodo', Number(l.soma), l.unidade);
      if (litros !== null) g.volumeM3 = (g.volumeM3 ?? 0) + litros / 1000;
    }
    if (l.tipo_medicao === 'qualidade_sinal' && validas) g.qualidade = { media: num(l.media), minima: num(l.minimo), abaixoPct: Number(l.abaixo_qualidade) / validas, limite: 60 };
  }
  const ordem = m => MEDICOES_FLUXO.indexOf(m);
  const lista = [...grupos.values()]
    .map(g => ({ ...g, medicoes: g.medicoes.sort((a, b) => ordem(a.medicao) - ordem(b.medicao)) }))
    .sort((a, b) => (a.dispositivo + (a.perfil?.id ?? '')).localeCompare(b.dispositivo + (b.perfil?.id ?? '')));
  return { dias: d, desde, geradoEm: agora.toISOString(), origem, grupos: lista };
}

/** Só para os testes. */
export function _reiniciar() { escolhas.clear(); quarentena.clear(); atual.clear(); avisados.clear(); carregadoEm = 0; semTabela = false; reenfileirar = null; consolidados.clear(); Object.assign(estadoSensores, { rejeitadas: 0, quarentena: 0, trocas: 0 }); }
