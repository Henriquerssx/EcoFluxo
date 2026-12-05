// Cálculos puros da Visão geral, sem acesso ao banco (testados em tests/calculos.test.js).

/** Converte energia para kWh (o firmware publica energia_acumulada em Wh). */
export function paraKwh(valor, unidade) {
  const u = String(unidade).toLowerCase();
  if (u === 'wh') return valor / 1000;
  if (u === 'kwh') return valor;
  return null;
}

/** Converte volume para m³ (o firmware publica volume_acumulado em L). */
export function paraM3(valor, unidade) {
  const u = String(unidade).toLowerCase();
  if (u === 'l') return valor / 1000;
  if (u === 'm3' || u === 'm³') return valor;
  return null;
}

/**
 * Consumo de cada intervalo a partir do acumulado lido nas fronteiras.
 * fronteiras[i] é o último acumulado até o início do intervalo i (null se não houver leitura).
 * Reinício do contador: uma queda grande do acumulado (para a metade ou menos) é o contador recomeçando
 * do zero (totalizador zerado no medidor, ESP32 sem o cartão); o consumo do intervalo é o valor novo,
 * contado desde o zero. Ex.: TUF-2000M zerado às 16:45 de 1.611,386 m³ para 0 e em 1,58 m³ no fim da
 * hora: a hora tem 1,58 m³, e não zero. Uma queda pequena (ruído do medidor) conta como zero, nunca
 * como consumo negativo. O consumo de antes do reinício, dentro do mesmo intervalo, não é conhecido.
 * Troca de sensor (#218): o contador do YF-S201 (ESP32, em L) e o totalizador do TUF-2000M (do medidor,
 * em m³) não se comparam. O intervalo em que o sensor muda conta como zero, como um reinício.
 * Salto impossível (#218): um aumento maior que o sensor consegue medir no intervalo (maximos[i], a
 * vazão máxima do perfil × a duração) também conta como zero. Ex.: o totalizador do TUF-2000M publicado
 * como 0 antes de ser lido e depois com o valor real (1.610 m³ numa hora).
 * @param {(number|null)[]} fronteiras  n + 1 valores
 * @param {(string|null)[]} [origens]  sensor_id de cada fronteira (null = desconhecido)
 * @param {(number|null)[]} [maximos]  n limites de consumo por intervalo (null = sem limite)
 * @returns {number[]} n consumos
 */
export function consumoPorIntervalo(fronteiras, origens = null, maximos = null) {
  const r = [];
  for (let i = 0; i < fronteiras.length - 1; i++) {
    const a = fronteiras[i], b = fronteiras[i + 1];
    const trocou = !!origens?.[i] && !!origens?.[i + 1] && origens[i] !== origens[i + 1];
    const reinicio = a !== null && b !== null && b < a && b <= a / 2;
    const delta = a === null || b === null ? 0 : reinicio ? b : b - a;
    const impossivel = a !== null && b !== null && maximos?.[i] !== null && maximos?.[i] !== undefined && delta > maximos[i];
    r.push(a === null || b === null || trocou || impossivel ? 0 : Math.max(0, delta));
  }
  return r;
}

/** Soma elemento a elemento (consumo de vários dispositivos). */
export function somarSeries(series, n) {
  const r = new Array(n).fill(0);
  for (const s of series) s.forEach((v, i) => { r[i] += v; });
  return r;
}

/** Variação percentual de atual em relação a anterior (null sem base). */
export function variacaoPercentual(atual, anterior) {
  if (!anterior) return null;
  return ((atual - anterior) / anterior) * 100;
}

/** 'HHh' da hora local. */
export function rotuloHora(data, fuso) {
  const h = new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', hourCycle: 'h23', timeZone: fuso }).format(data);
  return h.padStart(2, '0') + 'h';
}

/**
 * Fronteiras das últimas `horas` horas, alinhadas ao relógio: cada intervalo é uma hora cheia
 * (15h00 a 16h00) e o último é a hora atual, do minuto 00 até agora.
 * Ex. às 16h40, com horas = 3: [14h00, 15h00, 16h00, 16h40].
 * Cada intervalo i vai de fronteiras[i] a fronteiras[i+1]. O fuso de Brasília não tem fração de hora,
 * então o minuto 00 em UTC é o minuto 00 no horário local.
 */
export function fronteirasHorarias(agora, horas = 24) {
  const inicioDaHora = Math.floor(agora.getTime() / 3600000) * 3600000;
  const r = [];
  for (let i = horas - 1; i >= 0; i--) r.push(new Date(inicioDaHora - i * 3600000));
  r.push(new Date(agora.getTime()));
  return r;
}

/** 'AAAA-MM-DD' do dia local (mapa de ocorrências). */
export function diaLocal(data, fuso) {
  return new Intl.DateTimeFormat('en-CA', { year: 'numeric', month: '2-digit', day: '2-digit', timeZone: fuso }).format(data);
}

/** Percentual de ativos disponíveis (com comunicação dentro do heartbeat). */
export function disponibilidade(estados) {
  if (!estados.length) return null;
  const ok = estados.filter(e => e !== 'desconectado').length;
  return (ok / estados.length) * 100;
}

/**
 * Completa o início da série de acumulados: quando a primeira leitura do aparelho cai no meio de um
 * intervalo, a fronteira anterior não tem valor e o consumo desse intervalo sairia zero. Usa a primeira
 * leitura do intervalo como ponto de partida, para contar o consumo desde que o aparelho começou a medir.
 * @param {(number|null)[]} valores  acumulado em cada fronteira
 * @param {Date[]} fronteiras
 * @param {{ valor: number, em: Date } | null} primeira  primeira leitura válida depois da fronteira anterior
 * @returns {(number|null)[]}
 */
export function completarInicio(valores, fronteiras, primeira) {
  const j = valores.findIndex(v => v !== null);
  if (j <= 0 || !primeira) return valores;
  if (primeira.em <= fronteiras[j - 1] || primeira.em > fronteiras[j]) return valores;
  const r = valores.slice();
  r[j - 1] = primeira.valor;
  return r;
}
