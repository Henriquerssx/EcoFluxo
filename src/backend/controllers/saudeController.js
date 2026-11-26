// GET /api/saude: estado do fluxo de dados (broker, ingestão e banco), sem expor segredos.
import { estadoMqtt } from '../services/mqttService.js';
import { estadoIngestao, tamanhoFila } from '../services/ingestaoService.js';
import { bancoAusente } from '../database/supabase.js';
import { totalClientes } from '../services/eventosService.js';
import { lunaConfigurada } from '../services/lunaService.js';
import { config } from '../config/index.js';
import { sessaoDoPedido } from '../services/authService.js';

export async function obterSaude(req, res) {
  // Sem login, só confirma que o servidor está no ar (healthcheck do Docker); os detalhes exigem sessão.
  if (!(await sessaoDoPedido(req))) return res.json({ ok: true, em: new Date().toISOString() });
  res.json({
    banco: { configurado: bancoAusente.length === 0, faltando: bancoAusente },
    mqtt: { ...estadoMqtt },
    ingestao: { ...estadoIngestao, fila: tamanhoFila() },
    luna: { ia: lunaConfigurada(), modelo: lunaConfigurada() ? config.gemini.modelo : null },
    paineisAbertos: totalClientes(),
    em: new Date().toISOString(),
  });
}
