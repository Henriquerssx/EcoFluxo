// POST /api/luna: pergunta à Luna (agente de IA com o Gemini e as ferramentas de dados da plataforma).
import { perguntarLuna, resumoSemIA } from '../services/lunaService.js';
import { sintetizar } from '../services/vozService.js';

const MAX_PERGUNTA = 500;
const MAX_HISTORICO = 8;

/** POST /api/luna/voz: devolve a fala da Luna em WAV (voz feminina do Gemini). */
export async function falar(req, res, next) {
  try {
    const texto = typeof req.body?.texto === 'string' ? req.body.texto : '';
    if (!texto.trim()) return res.status(400).json({ erro: 'Envie o texto no campo "texto".' });
    const wav = await sintetizar(texto, typeof req.body?.voz === 'string' ? req.body.voz : '');
    res.set({ 'Content-Type': 'audio/wav', 'Cache-Control': 'no-store' }).send(wav);
  } catch (err) {
    next(err);
  }
}

export async function perguntar(req, res, next) {
  try {
    const pergunta = typeof req.body?.pergunta === 'string' ? req.body.pergunta.trim().slice(0, MAX_PERGUNTA) : '';
    if (!pergunta) return res.status(400).json({ erro: 'Envie a pergunta no campo "pergunta".' });
    const historico = (Array.isArray(req.body?.historico) ? req.body.historico : [])
      .filter(m => m && (m.role === 'u' || m.role === 'm') && typeof m.text === 'string' && m.text.trim())
      .slice(-MAX_HISTORICO)
      .map(m => ({ role: m.role, text: m.text.slice(0, 1500) }));
    // Tela aberta e ajustes da pessoa: validados no serviço (valores conhecidos, nunca ampliam o acesso).
    res.json(await perguntarLuna(pergunta, historico, req.usuario, req.body?.contexto, req.body?.ajustes));
  } catch (err) {
    next(err);
  }
}

/** GET /api/luna/resumo?tela=&alertaId=: resumo de agora para o perfil, sem chamar a IA (não gasta a cota). */
export async function resumo(req, res, next) {
  try {
    res.set('Cache-Control', 'no-store').json(await resumoSemIA(req.usuario, { tela: req.query.tela, alertaId: req.query.alertaId }));
  } catch (err) {
    next(err);
  }
}
