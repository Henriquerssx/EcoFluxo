// GET /api/eventos: fluxo de eventos em tempo real (Server-Sent Events) para o painel.
import { adicionarCliente } from '../services/eventosService.js';
import { prediosEmCache, sessaoAtiva } from '../services/authService.js';

export function abrirEventos(req, res) {
  res.set({ 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', Connection: 'keep-alive' });
  res.flushHeaders();
  res.write('event: pronto\ndata: {}\n\n');
  // A conexão cai sozinha quando a sessão expira, sai ou troca a senha (conferido a cada 25 s).
  adicionarCliente(res, { ...req.usuario, predios: () => prediosEmCache(req.usuario) }, () => sessaoAtiva(req.usuario));
}
