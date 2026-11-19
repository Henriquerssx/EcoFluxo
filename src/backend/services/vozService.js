// Voz da Luna: transforma a resposta em fala com a geração de voz do Google Gemini (TTS).
// O Google devolve um WAV (24 kHz, mono, 16 bits) que vai direto para o navegador; a chave fica aqui.
// As últimas falas ficam em cache, para repetir uma resposta sem gerar o áudio de novo.
import { createHash } from 'node:crypto';
import { config } from '../config/index.js';
import { lunaConfigurada } from './lunaService.js';

const URL_API = 'https://generativelanguage.googleapis.com/v1beta/models/';
// Vozes femininas do catálogo do Gemini, com o estilo de cada uma.
export const VOZES = { Kore: 'firme e clara', Aoede: 'leve', Leda: 'jovem', Sulafat: 'acolhedora', Zephyr: 'animada', Despina: 'suave' };
const MODELOS_VOZ = () => [...new Set([config.gemini.modeloVoz, 'gemini-3.8-flash-lite-tts', 'gemini-3.8-flash-tts', 'gemini-3.1-flash-tts-preview'])];
const MAX_TEXTO = 1200;
const TEMPO_LIMITE_MS = 25000;
const CACHE_MAX = 30;
const cache = new Map();   // hash(voz + texto) -> Buffer WAV
const PAUSA_SEM_COTA_MS = 3600000;
const semCotaAte = new Map();   // modelo de voz -> até quando está sem cota

// Só o texto da resposta vai para a geração de voz: uma instrução de estilo antes dele acabava sendo
// lida em voz alta. A voz feminina vem da voz escolhida (VOZES) e o português, do próprio texto.

/** Cabeçalho WAV para o caso de o Google mandar PCM puro (audio/L16). */
function comoWav(pcm, taxa) {
  const h = Buffer.alloc(44);
  h.write('RIFF', 0); h.writeUInt32LE(36 + pcm.length, 4); h.write('WAVE', 8);
  h.write('fmt ', 12); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22);
  h.writeUInt32LE(taxa, 24); h.writeUInt32LE(taxa * 2, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34);
  h.write('data', 36); h.writeUInt32LE(pcm.length, 40);
  return Buffer.concat([h, pcm]);
}

async function gerar(modelo, texto, voz) {
  const r = await fetch(URL_API + encodeURIComponent(modelo) + ':generateContent', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': config.gemini.chave },
    body: JSON.stringify({
      contents: [{ parts: [{ text: texto }] }],
      generationConfig: { responseModalities: ['AUDIO'], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: voz } } } },
    }),
    signal: AbortSignal.timeout(TEMPO_LIMITE_MS),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error('Voz do Gemini: ' + (j.error?.message ?? 'HTTP ' + r.status)), { status: r.status === 429 ? 429 : 502, statusGemini: r.status });
  const parte = j.candidates?.[0]?.content?.parts?.find(p => p.inlineData?.data);
  if (!parte) throw Object.assign(new Error('Voz do Gemini: resposta sem áudio.'), { status: 502 });
  const bytes = Buffer.from(parte.inlineData.data, 'base64');
  if (bytes.subarray(0, 4).toString() === 'RIFF') return bytes;
  const taxa = Number((parte.inlineData.mimeType.match(/rate=(\d+)/) || [])[1] || 24000);
  return comoWav(bytes, taxa);
}

/**
 * Fala da Luna em WAV.
 * @param {string} texto  resposta da Luna (texto corrido)
 * @param {string} voz    uma das VOZES
 */
export async function sintetizar(texto, voz) {
  if (!lunaConfigurada()) throw Object.assign(new Error('Voz sem IA: preencha GEMINI_API_KEY no .env do backend.'), { status: 503 });
  const nome = Object.hasOwn(VOZES, voz) ? voz : config.gemini.voz;
  const frase = texto.replace(/\s+/g, ' ').trim().slice(0, MAX_TEXTO);
  if (!frase) throw Object.assign(new Error('Texto vazio.'), { status: 400 });
  const chave = createHash('sha1').update(nome + '|' + frase).digest('hex');
  if (cache.has(chave)) return cache.get(chave);

  // Modelos com a cota do dia esgotada ficam de fora por 1 h: sem cota em todos, responde na hora
  // (o navegador fala com a voz dele, sem esperar o Google recusar de novo).
  const agora = Date.now();
  const modelos = MODELOS_VOZ().filter(m => (semCotaAte.get(m) ?? 0) <= agora);
  if (!modelos.length) throw Object.assign(new Error('Voz do Gemini sem cota agora (limite diário da chave gratuita).'), { status: 429 });

  let ultimoErro;
  for (const modelo of modelos) {
    try {
      const wav = await gerar(modelo, frase, nome);
      cache.set(chave, wav);
      if (cache.size > CACHE_MAX) cache.delete(cache.keys().next().value);
      return wav;
    } catch (err) {
      ultimoErro = err;
      if (err.status === 400) break;
      // A cota gratuita é por modelo (10 falas por dia): marca este e tenta o próximo.
      if (err.statusGemini === 429) semCotaAte.set(modelo, Date.now() + PAUSA_SEM_COTA_MS);
      console.warn('[luna] voz ' + modelo + ' indisponível (' + err.message.slice(0, 70) + '); tentando o próximo modelo');
    }
  }
  throw ultimoErro;
}
