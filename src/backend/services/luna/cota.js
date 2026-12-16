// Luna: cota do Gemini gratuito, limite de perguntas por pessoa e cache de respostas repetidas.
import { createHash } from 'node:crypto';
import { config } from '../../config/index.js';

export const estadoLuna = { dia: null, chamadasHoje: 0, respostasDoCache: 0, semIAPorCota: 0 };
const chamadasRecentes = [];
const diaBrt = () => new Intl.DateTimeFormat('en-CA', { timeZone: config.fusoHorario ?? 'America/Sao_Paulo' }).format(new Date());
const erroCota = tipo => Object.assign(new Error(tipo === 'dia' ? 'limite diário da IA gratuita atingido' : 'muitas perguntas por minuto para a IA gratuita'), { status: 429, cota: tipo });
/** Reserva uma requisição ao Gemini dentro da cota configurada (GEMINI_LIMITE_DIA / GEMINI_LIMITE_MINUTO). */
export function reservarChamada() {
  const hoje = diaBrt();
  if (estadoLuna.dia !== hoje) { estadoLuna.dia = hoje; estadoLuna.chamadasHoje = 0; }
  const agora = Date.now();
  while (chamadasRecentes.length && agora - chamadasRecentes[0] > 60000) chamadasRecentes.shift();
  if (estadoLuna.chamadasHoje >= (config.gemini.limiteDia ?? 200)) throw erroCota('dia');
  if (chamadasRecentes.length >= (config.gemini.limiteMinuto ?? 10)) throw erroCota('minuto');
  estadoLuna.chamadasHoje++;
  chamadasRecentes.push(agora);
}
/** Pessoa que pergunta demais em sequência não esgota a cota de todos. */
const POR_PESSOA_MINUTO = 6;
const perguntasPorPessoa = new Map();
export function pessoaNoLimite(usuario) {
  const id = usuario?.id ?? usuario?.nome ?? '-';
  const agora = Date.now();
  const lista = (perguntasPorPessoa.get(id) ?? []).filter(x => agora - x < 60000);
  if (lista.length >= POR_PESSOA_MINUTO) { perguntasPorPessoa.set(id, lista); return true; }
  lista.push(agora);
  perguntasPorPessoa.set(id, lista);
  return false;
}
/** A mesma pergunta, na mesma tela e com a mesma conversa recente, em até 60 s: reaproveita a resposta. */
const CACHE_RESPOSTA_MS = 60000;
const cacheRespostas = new Map();
// A chave usa o mesmo histórico que vai para o Gemini (quem enviou e o texto de cada mensagem), resumido
// num hash: a mesma pergunta em outra conversa não reaproveita a resposta.
export const chaveResposta = (u, ctx, prefs, pergunta, historico) => createHash('sha256').update(JSON.stringify([
  u?.perfil, u?.id ?? u?.nome, (u?.predios ?? []).join(','), ctx, prefs,
  pergunta.toLowerCase().replace(/[^\p{L}\p{N} ]/gu, '').replace(/\s+/g, ' ').trim(),
  historico.map(m => [m.role === 'u' ? 'user' : 'model', m.text]),
])).digest('hex');
export function guardarResposta(chave, resposta) {
  cacheRespostas.set(chave, { em: Date.now(), resposta });
  if (cacheRespostas.size > 200) cacheRespostas.delete(cacheRespostas.keys().next().value);
}

/** Resposta guardada para a mesma chave há menos de CACHE_RESPOSTA_MS, ou null. */
export function respostaGuardada(chave) {
  const guardada = cacheRespostas.get(chave);
  return guardada && Date.now() - guardada.em < CACHE_RESPOSTA_MS ? guardada.resposta : null;
}
