// Leituras (tabela telemetry).
import { exigirBanco, verificar } from '../database/supabase.js';

// Chave de desduplicação da tabela (uq_telemetry_dedup): retransmissões QoS 1 e reenvios do cartão
// não duplicam, mesmo sem hora sincronizada (recorded_at = hora da recepção).
const CHAVE = 'device_id,sensor_id,amostra,boot_id,tipo_medicao';
// hora_origem: de onde veio o recorded_at (dispositivo, reconstruida, estimada, recepcao ou legado).
const CAMPOS = 'id, device_id, asset_id, sensor_id, tipo_medicao, valor, unidade, status, recorded_at, hora_origem, boot_id, amostra, uptime_s';

/** Grava um lote; linhas repetidas são ignoradas. Retorna as linhas gravadas (com id). */
export async function inserirLote(linhas) {
  if (!linhas.length) return [];
  const r = await exigirBanco().from('telemetry')
    .upsert(linhas, { onConflict: CHAVE, ignoreDuplicates: true })
    .select(CAMPOS);
  return verificar(r, 'gravar telemetria') ?? [];
}

/**
 * Leituras já gravadas com as mesmas chaves (device_id, sensor_id, tipo_medicao, boot_id, amostra) de
 * `linhas`: usado para conferir se um reenvio ignorado pela chave única era mesmo a mesma leitura.
 */
export async function existentesPorChave(linhas) {
  if (!linhas.length) return [];
  const porDispositivo = new Map();
  for (const l of linhas) {
    if (!porDispositivo.has(l.device_id)) porDispositivo.set(l.device_id, new Set());
    porDispositivo.get(l.device_id).add(l.amostra);
  }
  const partes = await Promise.all([...porDispositivo].map(async ([d, amostras]) => {
    const r = await exigirBanco().from('telemetry')
      .select('device_id, sensor_id, tipo_medicao, boot_id, amostra, valor, uptime_s')
      .eq('device_id', d).in('amostra', [...amostras]);
    return verificar(r, 'conferir leituras repetidas') ?? [];
  }));
  return partes.flat();
}

/** Motivo do reinício de cada boot ({ device_id, boot_id, motivo }); boot repetido é ignorado. */
export async function registrarBoots(boots) {
  if (!boots.length) return;
  const r = await exigirBanco().from('device_boots')
    .upsert(boots, { onConflict: 'device_id,boot_id', ignoreDuplicates: true });
  verificar(r, 'gravar motivos de reinício');
}

/**
 * Reconstrói a hora das leituras sem hora de um dispositivo (função telemetria_reconstroi_horas).
 * @returns {Promise<{ atualizadas: number, restam: number, dias_afetados?: string[] }>}
 */
export async function reconstruirHoras(deviceId) {
  const r = await exigirBanco().rpc('telemetria_reconstroi_horas', { p_device: deviceId });
  return verificar(r, 'reconstruir horas') ?? { atualizadas: 0, restam: 0 };
}

/** Dispositivos com leituras à espera da reconstrução da hora. */
export async function dispositivosSemHora() {
  const r = await exigirBanco().rpc('telemetria_dispositivos_sem_hora');
  return verificar(r, 'listar dispositivos sem hora') ?? [];
}

/**
 * Estado da sincronização do envio a partir do cartão (função telemetria_sync do schema.sql):
 * { boot_id, sensores: { [sensor_id]: { ultima, faltam: [[de, ate], ...] } } }.
 * @param {string} deviceId  devices.id (UUID)
 * @param {Record<string, number>} [apos]  por sensor_id, ignora os intervalos que terminam até essa amostra
 */
export async function estadoSincronizacao(deviceId, apos = {}) {
  const r = await exigirBanco().rpc('telemetria_sync', { p_device: deviceId, p_apos: apos });
  return verificar(r, 'consultar sincronização') ?? { boot_id: 0, sensores: {} };
}

/**
 * Último valor válido de uma medição até um instante (usado nos acumulados de energia e água).
 * sensor_id: o consumo não é calculado entre leituras de sensores diferentes (troca de sensor, #218).
 * @returns {Promise<{ valor: number, unidade: string, recorded_at: string, sensor_id: string } | null>}
 */
export async function ultimoValorAte(deviceId, tipo, ateIso) {
  const r = await exigirBanco().from('telemetry')
    .select('valor, unidade, recorded_at, sensor_id')
    .eq('device_id', deviceId).eq('tipo_medicao', tipo).eq('status', 'STATUS_NORMAL')
    .neq('hora_origem', 'recepcao')   // hora ainda provisória: entra depois da reconstrução (até 30 s)
    .lte('recorded_at', ateIso)
    .order('recorded_at', { ascending: false }).limit(1);
  const linhas = verificar(r, 'ler ' + tipo);
  return linhas?.[0] ?? null;
}

/** Leituras mais recentes dos dispositivos, da mais nova para a mais antiga. */
export async function ultimasLeituras(deviceIds, limite) {
  if (!deviceIds.length) return [];
  const r = await exigirBanco().from('telemetry')
    .select(CAMPOS)
    .in('device_id', deviceIds)
    .order('recorded_at', { ascending: false }).limit(limite);
  return verificar(r, 'ler últimas leituras') ?? [];
}

/** Leituras gravadas desde um instante: total e válidas (sem STATUS_SENSOR_FAULT). */
export async function contarDesde(deviceIds, desdeIso) {
  if (!deviceIds.length) return { total: 0, validas: 0 };
  const base = () => exigirBanco().from('telemetry').select('id', { count: 'exact', head: true }).in('device_id', deviceIds).gte('recorded_at', desdeIso);
  const [total, validas] = await Promise.all([base(), base().eq('status', 'STATUS_NORMAL')]);
  if (total.error || validas.error) throw Object.assign(new Error('contar leituras: ' + (total.error || validas.error).message), { status: 502 });
  return { total: total.count ?? 0, validas: validas.count ?? 0 };
}

/**
 * Diagnóstico de uma medição desde um instante: quantas leituras chegaram, quantas vieram marcadas
 * como falha de sensor e quando foi a última válida. Explica no painel por que o consumo está vazio.
 */
export async function diagnosticoMedicao(deviceIds, tipo, desdeIso) {
  if (!deviceIds.length) return { leituras: 0, falhas: 0, ultimaValida: null, ultimaLeitura: null };
  const base = () => exigirBanco().from('telemetry').select('id', { count: 'exact', head: true }).in('device_id', deviceIds).eq('tipo_medicao', tipo).gte('recorded_at', desdeIso);
  const ultima = st => {
    let q = exigirBanco().from('telemetry').select('recorded_at').in('device_id', deviceIds).eq('tipo_medicao', tipo);
    if (st) q = q.eq('status', st);
    return q.order('recorded_at', { ascending: false }).limit(1);
  };
  const [total, falhas, valida, qualquer] = await Promise.all([base(), base().eq('status', 'STATUS_SENSOR_FAULT'), ultima('STATUS_NORMAL'), ultima(null)]);
  const erro = total.error || falhas.error || valida.error || qualquer.error;
  if (erro) throw Object.assign(new Error('diagnóstico de ' + tipo + ': ' + erro.message), { status: 502 });
  return { leituras: total.count ?? 0, falhas: falhas.count ?? 0, ultimaValida: valida.data?.[0]?.recorded_at ?? null, ultimaLeitura: qualquer.data?.[0]?.recorded_at ?? null };
}

/**
 * Leituras de consumo desde um instante (comparação entre edifícios): total, válidas e com falha de
 * sensor (RN08), somando as medições pedidas.
 */
export async function contarMedicoesDesde(deviceIds, tipos, desdeIso) {
  if (!deviceIds.length) return { total: 0, validas: 0, falhas: 0 };
  const base = () => exigirBanco().from('telemetry').select('id', { count: 'exact', head: true }).in('device_id', deviceIds).in('tipo_medicao', tipos).gte('recorded_at', desdeIso);
  const [total, validas, falhas] = await Promise.all([base(), base().eq('status', 'STATUS_NORMAL'), base().eq('status', 'STATUS_SENSOR_FAULT')]);
  const erro = total.error || validas.error || falhas.error;
  if (erro) throw Object.assign(new Error('contar leituras de consumo: ' + erro.message), { status: 502 });
  return { total: total.count ?? 0, validas: validas.count ?? 0, falhas: falhas.count ?? 0 };
}

/** Leituras recebidas e válidas de um ativo desde um instante (coluna "Saúde" do painel). */
export async function contarDoAtivo(assetId, desdeIso) {
  const base = () => exigirBanco().from('telemetry').select('id', { count: 'exact', head: true }).eq('asset_id', assetId).gte('recorded_at', desdeIso);
  const [total, validas] = await Promise.all([base(), base().eq('status', 'STATUS_NORMAL')]);
  if (total.error || validas.error) throw Object.assign(new Error('contar leituras: ' + (total.error || validas.error).message), { status: 502 });
  return { total: total.count ?? 0, validas: validas.count ?? 0 };
}

/** Última leitura de um ativo, para a coluna "Leitura". */
export async function ultimaLeituraDoAtivo(assetId) {
  const r = await exigirBanco().from('telemetry')
    .select('tipo_medicao, valor, unidade, status, recorded_at')
    .eq('asset_id', assetId)
    .order('recorded_at', { ascending: false }).limit(1);
  return verificar(r, 'ler última leitura')?.[0] ?? null;
}

/**
 * Horário da leitura mais recente recebida (válida ou com falha de sensor): é o "tempo real" que a Luna
 * indica como período de referência das respostas. Uma consulta por status usa o índice
 * idx_telemetry_status_time (status, recorded_at DESC) e lê uma linha só, sem varrer a tabela.
 */
export async function ultimaLeitura() {
  const ultima = status => exigirBanco().from('telemetry').select('recorded_at').eq('status', status)
    .order('recorded_at', { ascending: false }).limit(1);
  const rs = await Promise.all([ultima('STATUS_NORMAL'), ultima('STATUS_SENSOR_FAULT')]);
  const horarios = rs.map(r => verificar(r, 'ler última leitura')?.[0]?.recorded_at).filter(Boolean);
  return horarios.length ? horarios.reduce((m, x) => (Date.parse(x) > Date.parse(m) ? x : m)) : null;
}

/** Leituras mais recentes dos ativos, da mais nova para a mais antiga (tela de Ativos). */
export async function ultimasDosAtivos(assetIds, limite) {
  if (!assetIds.length) return [];
  const r = await exigirBanco().from('telemetry')
    .select(CAMPOS)
    .in('asset_id', assetIds)
    .order('recorded_at', { ascending: false }).limit(limite);
  return verificar(r, 'ler leituras dos ativos') ?? [];
}

/** Primeira leitura válida de uma medição depois de um instante (início do consumo no gráfico). */
export async function primeiroValorDesde(deviceId, tipo, desdeIso) {
  const r = await exigirBanco().from('telemetry')
    .select('valor, unidade, recorded_at, sensor_id')
    .eq('device_id', deviceId).eq('tipo_medicao', tipo).eq('status', 'STATUS_NORMAL')
    .neq('hora_origem', 'recepcao')
    .gt('recorded_at', desdeIso)
    .order('recorded_at', { ascending: true }).limit(1);
  return verificar(r, 'ler primeira leitura de ' + tipo)?.[0] ?? null;
}

/** Leituras de uma medição desde um instante, da mais antiga para a mais nova (histórico da Luna). */
export async function leiturasDaMedicao(tipo, desdeIso, limite, ativoIds = null) {
  let q = exigirBanco().from('telemetry')
    .select('valor, unidade, status, recorded_at, sensor_id, hora_origem')
    .eq('tipo_medicao', tipo).gte('recorded_at', desdeIso);
  // Técnico: só os ativos dos prédios dele.
  if (ativoIds) q = q.in('asset_id', ativoIds.length ? ativoIds : ['00000000-0000-0000-0000-000000000000']);
  const r = await q.order('recorded_at', { ascending: true }).limit(limite);
  return verificar(r, 'ler histórico de ' + tipo) ?? [];
}

/**
 * Leituras de uma medição desde um instante, de todos os dispositivos, paginadas (o Supabase devolve no
 * máximo 1.000 linhas por consulta). Para em `maximo` leituras. Consolidação da água sem a função
 * consolidar_agua no banco.
 */
export async function leiturasDaMedicaoPaginadas(tipo, desdeIso, maximo, pagina = 1000) {
  const todas = [];
  for (let de = 0; de < maximo; de += pagina) {
    const r = await exigirBanco().from('telemetry')
      .select('device_id, sensor_id, valor, unidade, status, recorded_at')
      .eq('tipo_medicao', tipo).gte('recorded_at', desdeIso)
      .order('recorded_at', { ascending: false }).order('id', { ascending: false })
      .range(de, Math.min(de + pagina, maximo) - 1);
    const linhas = verificar(r, 'ler ' + tipo) ?? [];
    todas.push(...linhas);
    if (linhas.length < Math.min(pagina, maximo - de)) break;
  }
  // Lê das mais novas para as mais antigas (no limite, fica a parte mais recente do período) e devolve
  // em ordem cronológica.
  return todas.reverse();
}

/**
 * Desde quando um acumulado (ex.: volume_acumulado) está parado no mesmo valor, só com leituras válidas:
 * a leitura mais recente, a última com valor diferente dela (o último registro de movimento) e, se o
 * valor nunca mudou, a primeira leitura com esse valor. null se o dispositivo não tem a medição.
 * @returns {Promise<{ valor: number, ultimaEm: string, asset_id: string|null, sensor_id: string, paradoDesde: string, mudouEm: string|null } | null>}
 */
export async function paradaDoAcumulado(deviceId, tipo) {
  const base = () => exigirBanco().from('telemetry')
    .select('valor, recorded_at, asset_id, sensor_id')
    .eq('device_id', deviceId).eq('tipo_medicao', tipo).eq('status', 'STATUS_NORMAL')
    .neq('hora_origem', 'recepcao');
  const u = verificar(await base().order('recorded_at', { ascending: false }).limit(1), 'ler ' + tipo)?.[0];
  if (!u) return null;
  const mudou = verificar(await base().neq('valor', u.valor).order('recorded_at', { ascending: false }).limit(1), 'ler mudança de ' + tipo)?.[0] ?? null;
  const primeira = mudou ? null : verificar(await base().eq('valor', u.valor).order('recorded_at', { ascending: true }).limit(1), 'ler início de ' + tipo)?.[0];
  return {
    valor: Number(u.valor), ultimaEm: u.recorded_at, asset_id: u.asset_id, sensor_id: u.sensor_id,
    paradoDesde: mudou?.recorded_at ?? primeira?.recorded_at ?? u.recorded_at, mudouEm: mudou?.recorded_at ?? null,
  };
}

/**
 * Todas as leituras de um dispositivo num período (relatório de entrega dos testes de longa duração),
 * paginadas de 1.000 em 1.000, em ordem cronológica. Para em `maximo` linhas.
 */
export async function leiturasDoDispositivo(deviceId, deIso, ateIso, maximo = 300000, pagina = 1000) {
  const todas = [];
  for (let de = 0; de < maximo; de += pagina) {
    const r = await exigirBanco().from('telemetry')
      .select('sensor_id, tipo_medicao, amostra, boot_id, status, recorded_at, hora_origem')
      .eq('device_id', deviceId).gte('recorded_at', deIso).lt('recorded_at', ateIso)
      .order('recorded_at', { ascending: true }).order('id', { ascending: true })
      .range(de, Math.min(de + pagina, maximo) - 1);
    const linhas = verificar(r, 'ler leituras do dispositivo') ?? [];
    todas.push(...linhas);
    if (linhas.length < Math.min(pagina, maximo - de)) break;
  }
  return todas;
}

/** Leituras mais recentes de algumas medições dos dispositivos, da mais nova para a mais antiga. */
export async function ultimasLeiturasDe(deviceIds, tipos, limite) {
  if (!deviceIds.length || !tipos.length) return [];
  const r = await exigirBanco().from('telemetry')
    .select(CAMPOS)
    .in('device_id', deviceIds).in('tipo_medicao', tipos)
    .order('recorded_at', { ascending: false }).limit(limite);
  return verificar(r, 'ler últimas leituras de ' + tipos.join(', ')) ?? [];
}

/** Leituras mais recentes de algumas medições dos ativos, da mais nova para a mais antiga (cartão de vibração). */
export async function ultimasDosAtivosDe(assetIds, tipos, limite) {
  if (!assetIds.length || !tipos.length) return [];
  const r = await exigirBanco().from('telemetry')
    .select(CAMPOS)
    .in('asset_id', assetIds).in('tipo_medicao', tipos)
    .order('recorded_at', { ascending: false }).limit(limite);
  return verificar(r, 'ler últimas leituras de ' + tipos.join(', ')) ?? [];
}

/**
 * Leituras válidas (STATUS_NORMAL) de uma medição dos ativos desde um instante, paginadas de 1.000 em
 * 1.000 e devolvidas em ordem cronológica. Para em `maximo` linhas (fica a parte mais recente).
 * Série do cartão de vibração.
 */
export async function leiturasValidasDosAtivos(assetIds, tipo, desdeIso, maximo, pagina = 1000) {
  if (!assetIds.length) return [];
  const todas = [];
  for (let de = 0; de < maximo; de += pagina) {
    const r = await exigirBanco().from('telemetry')
      .select('asset_id, valor, recorded_at')
      .in('asset_id', assetIds).eq('tipo_medicao', tipo).eq('status', 'STATUS_NORMAL')
      .gte('recorded_at', desdeIso)
      .order('recorded_at', { ascending: false }).order('id', { ascending: false })
      .range(de, Math.min(de + pagina, maximo) - 1);
    const linhas = verificar(r, 'ler série de ' + tipo) ?? [];
    todas.push(...linhas);
    if (linhas.length < Math.min(pagina, maximo - de)) break;
  }
  return todas.reverse();
}
