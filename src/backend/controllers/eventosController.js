// GET /api/eventos: fluxo de eventos em tempo real (Server-Sent Events) para o painel.
import { adicionarCliente } from '../services/eventosService.js';

export function abrirEventos(req, res) {
  res.set({ 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', Connection: 'keep-alive' });
  res.flushHeaders();
  res.write('event: pronto\ndata: {}\n\n');
  adicionarCliente(res, req.usuario);
}
