// Botão da bancada ({base}/evento/botao): cada toque curto troca a tela do LCD e o ESP32 publica o
// número do acionamento e a tela exibida (seção 3.4.3.23, CT do botão). O backend confere o JSON e a
// origem (na ingestão), guarda em memória o último toque de cada dispositivo para a tela Ativos
// (cartão do aparelho, GET /api/luz-alerta) e repassa ao painel do gestor ao vivo (evento SSE "botao").
// Não grava no banco: o toque não é medição, e o histórico dos testes fica no Monitor Serial e no broker.

const LIMITE_ACIONAMENTO = 1e9;   // contador do firmware (uint32): bem acima de qualquer uso real
const ultimos = new Map();         // device_code -> último toque
const MAX_DISPOSITIVOS = 500;      // teto da memória: códigos novos além disso substituem o mais antigo

const inteiroEntre = (v, min, max) => Number.isInteger(v) && v >= min && v <= max;

/**
 * Confere o payload do firmware:
 * {"device_id","evento":"botao","acionamento","tela","total_telas","timestamp_coleta","hora_valida","uptime_s"}.
 * @returns {{ ok: true, toque: object } | { ok: false, erro: string }}
 */
export function validarEventoBotao(obj, agora = new Date()) {
  if (!obj || typeof obj !== 'object') return { ok: false, erro: 'payload não é um objeto' };
  if (typeof obj.device_id !== 'string' || !obj.device_id || obj.device_id.length > 50) return { ok: false, erro: 'device_id inválido' };
  if (obj.evento !== undefined && obj.evento !== 'botao') return { ok: false, erro: 'evento diferente de botao' };
  if (!inteiroEntre(obj.acionamento, 1, LIMITE_ACIONAMENTO)) return { ok: false, erro: 'acionamento inválido' };
  if (!inteiroEntre(obj.total_telas, 0, 255)) return { ok: false, erro: 'total_telas inválido' };
  // Antes do primeiro ciclo de medição o display ainda não tem telas: o firmware manda tela 0 de 0.
  // Com telas, a numeração começa em 1 (telaLcd() no firmware).
  if (obj.total_telas === 0 ? obj.tela !== 0 : !inteiroEntre(obj.tela, 1, obj.total_telas)) return { ok: false, erro: 'tela inválida' };
  const horaValida = obj.hora_valida === true && typeof obj.timestamp_coleta === 'string'
    && obj.timestamp_coleta.length <= 40 && !Number.isNaN(Date.parse(obj.timestamp_coleta));
  return {
    ok: true,
    toque: {
      acionamento: obj.acionamento,
      tela: obj.tela,
      totalTelas: obj.total_telas,
      horaColeta: horaValida ? obj.timestamp_coleta : null,
      uptimeS: inteiroEntre(obj.uptime_s, 0, 2 ** 32) ? obj.uptime_s : null,
      em: agora.toISOString(),
    },
  };
}

/**
 * Guarda o toque como o último do dispositivo. Vale o que chegou por último: depois de um reinício o
 * contador do firmware recomeça em 1, então um número menor não indica mensagem velha.
 */
export function registrarToque(codigo, toque) {
  ultimos.delete(codigo);   // reinsere no fim: a ordem do Map fica do toque mais antigo ao mais novo
  ultimos.set(codigo, toque);
  if (ultimos.size > MAX_DISPOSITIVOS) ultimos.delete(ultimos.keys().next().value);
  return toque;
}

/** Último toque do botão do dispositivo desde que o backend ligou, ou null. */
export const ultimoToque = codigo => ultimos.get(codigo) ?? null;

/** Só para os testes. */
export const _reiniciar = () => ultimos.clear();
