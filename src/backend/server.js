// EcoFluxo: servidor da plataforma.
// Fluxo: ESP32 -> EMQX Cloud (MQTT/TLS) -> ingestão (este servidor) -> Supabase -> API -> painel
// (src/frontend). O MQTTX Web continua sendo o cliente de inspeção manual das mensagens no broker.
// Este servidor só expõe a API (/api/*); a página é servida pelo frontend em Next.js.
import express from 'express';
import { config } from './config/index.js';
import { bancoAusente } from './database/supabase.js';
import { apiRoutes } from './routes/apiRoutes.js';
import { conectarMqtt } from './services/mqttService.js';
import { receberMensagem, iniciarIngestao } from './services/ingestaoService.js';

const app = express();
app.disable('x-powered-by');
app.use('/api', apiRoutes);

if (bancoAusente.length) console.warn('[banco] não configurado: preencha ' + bancoAusente.join(', ') + ' no .env. A API responde, mas sem dados.');
else {
  iniciarIngestao();
  conectarMqtt(receberMensagem);
}

app.listen(config.porta, config.host, () => {
  console.log('[http] API em http://' + (config.host === '0.0.0.0' ? 'localhost' : config.host) + ':' + config.porta + '/api');
});
