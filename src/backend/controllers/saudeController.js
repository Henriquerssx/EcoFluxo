// GET /api/saude: estado do fluxo de dados (broker, ingestão e banco), sem expor segredos.
// Sem sessão, ou com sessão de consultor(a) ou técnico(a), responde só que o servidor está no ar
// (healthcheck do Docker). Os detalhes internos ficam com o(a) gestor(a) de facilities.
import { estadoMqtt } from '../services/mqttService.js';
import { estadoIngestao, tamanhoFila } from '../services/ingestaoService.js';
import { bancoAusente } from '../database/supabase.js';
import { totalClientes } from '../services/eventosService.js';
import { estadoLuna, lunaConfigurada } from '../services/lunaService.js';
import { config, preenchido } from '../config/index.js';
import { sessaoDoPedido } from '../services/authService.js';

function statusGoogleOAuth() {
  const redirectUri = (config.google?.redirectUri || (config.painelUrl + '/api/auth/google/callback')).trim().replace(/\/+$/, '');
  let uriValida = false;
  try {
    const u = new URL(redirectUri);
    uriValida = (u.protocol === 'https:' || u.protocol === 'http:') && u.pathname.endsWith('/api/auth/google/callback');
  } catch { uriValida = false; }
  const configurado = preenchido(config.google?.clientId) && preenchido(config.google?.clientSecret) && uriValida;
  return { configurado, redirectUri: configurado ? redirectUri : null };
}

export async function obterSaude(req, res) {
  const s = await sessaoDoPedido(req);
  res.set('Cache-Control', 'no-store');
  if (s?.perfil !== 'gestor') return res.json({ ok: true, em: new Date().toISOString() });
  res.json({
    banco: { configurado: bancoAusente.length === 0, faltando: bancoAusente },
    mqtt: { ...estadoMqtt },
    ingestao: { ...estadoIngestao, fila: tamanhoFila() },
    luna: {
      ia: lunaConfigurada(), modelo: lunaConfigurada() ? config.gemini.modelo : null,
      cota: { chamadasHoje: estadoLuna.chamadasHoje, limiteDia: config.gemini.limiteDia, limiteMinuto: config.gemini.limiteMinuto, respostasDoCache: estadoLuna.respostasDoCache, semIAPorCota: estadoLuna.semIAPorCota },
    },
    googleOAuth: statusGoogleOAuth(),
    paineisAbertos: totalClientes(),
    em: new Date().toISOString(),
  });
}
