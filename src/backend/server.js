// EcoFluxo: servidor da plataforma.
// Fluxo: ESP32 -> EMQX Cloud (MQTT/TLS) -> ingestão (este servidor) -> Supabase -> API -> painel
// (src/frontend). O MQTTX Web continua sendo o cliente de inspeção manual das mensagens no broker.
// Este servidor só expõe a API (/api/*); a página é servida pelo frontend em Next.js.
import express from 'express';
import helmet from 'helmet';
import { config } from './config/index.js';
import { bancoAusente } from './database/supabase.js';
import { apiRoutes } from './routes/apiRoutes.js';
import { conectarMqtt } from './services/mqttService.js';
import { receberMensagem, iniciarIngestao } from './services/ingestaoService.js';
import { iniciarMotor } from './services/motorAlertasService.js';
import { iniciarReconstrucaoHoras } from './services/horaService.js';
import { carregarRevogacoes } from './services/authService.js';
import { iniciarRetencaoAuditoria } from './services/auditoriaService.js';
import { iniciarFechamento } from './services/fechamentoService.js';

const app = express();
app.disable('x-powered-by');
// O painel (Next.js) repassa /api/* para cá: confia no proxy da própria máquina ou da rede interna do
// Docker para ler o IP real do navegador (limites por IP e auditoria).
app.set('trust proxy', config.trustProxy);
// Cabeçalhos de segurança padrão (helmet): sem MIME sniffing, sem iframe, HSTS e CSP restritiva.
app.use(helmet({ contentSecurityPolicy: { directives: { defaultSrc: ["'none'"], frameAncestors: ["'none'"] } } }));
app.use('/api', apiRoutes);

if (bancoAusente.length) console.warn('[banco] não configurado: preencha ' + bancoAusente.join(', ') + ' no .env. A API responde, mas sem dados.');
else {
  iniciarIngestao();
  iniciarReconstrucaoHoras();
  iniciarMotor();
  iniciarRetencaoAuditoria();
  iniciarFechamento();
  conectarMqtt(receberMensagem);
}

// Antes de atender: sessões encerradas (Sair ou troca de senha) e bloqueios recentes continuam valendo depois de um reinício.
await carregarRevogacoes().then(n => { if (n) console.log('[sessão] ' + n + ' evento(s) de revogação/segurança recarregado(s) da auditoria'); }, err => console.warn('[sessão] ' + err.message));

app.listen(config.porta, config.host, () => {
  console.log('[http] API em http://' + (config.host === '0.0.0.0' ? 'localhost' : config.host) + ':' + config.porta + '/api');
});
