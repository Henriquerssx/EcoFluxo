// GET /api/saude: estado do fluxo de dados (broker, ingestão e banco), sem expor segredos.
// Sem sessão, ou com sessão de consultor(a) ou técnico(a), responde só que o servidor está no ar
// (healthcheck do Docker). Os detalhes internos ficam com o(a) gestor(a) de facilities.
import { estadoMqtt } from '../services/mqttService.js';
import { estadoIngestao, tamanhoFila } from '../services/ingestaoService.js';
import { bancoAusente } from '../database/supabase.js';
import { totalClientes } from '../services/eventosService.js';
import { lunaConfigurada } from '../services/lunaService.js';
import { config } from '../config/index.js';
import { sessaoDoPedido } from '../services/authService.js';

export async function obterSaude(req, res) {
  const s = await sessaoDoPedido(req);
  res.set('Cache-Control', 'no-store');
  if (s?.perfil !== 'gestor') return res.json({ ok: true, em: new Date().toISOString() });
  res.json({
    banco: { configurado: bancoAusente.length === 0, faltando: bancoAusente },
    mqtt: { ...estadoMqtt },
    ingestao: { ...estadoIngestao, fila: tamanhoFila() },
    luna: { ia: lunaConfigurada(), modelo: lunaConfigurada() ? config.gemini.modelo : null },
    paineisAbertos: totalClientes(),
    em: new Date().toISOString(),
  });
}
