// Luna: cliente HTTP do Google Gemini, com novas tentativas e modelos de reserva. A chave fica só aqui.
import { config } from '../../config/index.js';
import { reservarChamada } from './cota.js';

const URL_API = 'https://generativelanguage.googleapis.com/v1beta/models/';
const TEMPO_LIMITE_MS = 15000;

// Se o modelo configurado estiver sobrecarregado ou fora do ar, a Luna tenta estes, nesta ordem
// (os "lite" costumam responder mesmo quando os maiores estão lotados).
const MODELOS_RESERVA = ['gemini-3.5-flash-lite', 'gemini-flash-lite-latest', 'gemini-3.1-flash-lite', 'gemini-3.8-flash'];
const PAUSA_MODELO_MS = 120000;     // modelo que falhou fica de fora por 2 min
const indisponivelAte = new Map();
const espera = ms => new Promise(r => setTimeout(r, ms));
// Sobrecarga (429/503), erro interno (500) e falha de rede valem nova tentativa; chave ou pedido inválidos, não.
const temporario = err => err.name === 'TimeoutError' || err.name === 'TypeError' || [429, 500, 503].includes(err.statusGemini);

async function chamarModelo(modelo, contents, pedido) {
  reservarChamada();   // dentro da cota gratuita configurada; fora dela, a Luna responde sem IA
  const r = await fetch(URL_API + encodeURIComponent(modelo) + ':generateContent', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': config.gemini.chave },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: pedido.sistema }] },
      contents,
      tools: [{ functionDeclarations: pedido.declaracoes }],
      generationConfig: { temperature: 0.2, maxOutputTokens: pedido.maxTokens ?? 400 },
    }),
    signal: AbortSignal.timeout(TEMPO_LIMITE_MS),
  });
  const j = await r.json().catch(() => ({}));
  // Só a mensagem do Google: a chave nunca vai para o log nem para o navegador.
  if (!r.ok) throw Object.assign(new Error('Gemini: ' + (j.error?.message ?? 'HTTP ' + r.status)), { status: 502, statusGemini: r.status });
  return j;
}

/**
 * Chama o Gemini com novas tentativas e modelos de reserva. Com `fixo`, usa só aquele modelo (as
 * rodadas seguintes de uma mesma resposta continuam no modelo que já respondeu).
 * @returns {Promise<{ resp: object, modelo: string }>}
 */
export async function chamarGemini(contents, fixo, pedido) {
  const todos = [...new Set([config.gemini.modelo, ...MODELOS_RESERVA])];
  const agora = Date.now();
  // Primeiro os modelos que não falharam há pouco; se todos falharam, tenta todos de novo.
  const livres = todos.filter(m => (indisponivelAte.get(m) ?? 0) <= agora);
  const modelos = fixo ? [fixo] : (livres.length ? livres : todos);
  let ultimoErro;
  for (const modelo of modelos) {
    try {
      const resp = await chamarModelo(modelo, contents, pedido);
      indisponivelAte.delete(modelo);
      return { resp, modelo };
    } catch (err) {
      ultimoErro = err;
      if (!temporario(err)) throw err;
      indisponivelAte.set(modelo, Date.now() + PAUSA_MODELO_MS);
      console.warn('[luna] ' + modelo + ' indisponível (' + err.message.slice(0, 70) + '); tentando o próximo modelo');
      if (fixo) { await espera(800); return chamarGemini(contents, undefined, pedido); }
    }
  }
  if (ultimoErro?.name === 'TypeError') throw Object.assign(new Error('Sem conexão com o Gemini.'), { status: 502 });
  throw Object.assign(new Error('Os modelos do Gemini estão sobrecarregados agora. Tente de novo em instantes.'), { status: 503 });
}

/** Tira marcações de markdown que atrapalham a leitura em voz alta. */
export const limpar = t => t.replace(/\*\*?|__|`+|^#+\s*/gm, '').replace(/^\s*[-•]\s+/gm, '').replace(/\n{2,}/g, '\n').trim();
