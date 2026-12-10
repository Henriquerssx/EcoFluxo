// Entrypoint serverless da API EcoFluxo para deploy na Vercel (Root Directory: src/backend).
// Expõe as rotas HTTP (/api/*) — Login com Google OAuth/OIDC, senha, 2FA/MFA, RBAC, auditoria,
// dashboards e Luna — sem abrir porta fixa (app.listen) nem cliente MQTT persistente.
import express from 'express';
import helmet from 'helmet';
import { config } from '../config/index.js';
import { apiRoutes } from '../routes/apiRoutes.js';
import { carregarRevogacoes } from '../services/authService.js';

const app = express();
app.disable('x-powered-by');
// Em Vercel (Navegador -> Frontend Vercel -> Backend Vercel -> Express), confia em 1 salto por padrão.
app.set('trust proxy', process.env.TRUST_PROXY ? config.trustProxy : 1);
app.use(helmet({ contentSecurityPolicy: { directives: { defaultSrc: ["'none'"], frameAncestors: ["'none'"] } } }));

// Cold start carrega bloqueios/revogações recentes; além disso, sessaoDoPedido() consulta
// revogações (LOGOUT/PASSWORD_RESET) no armazenamento compartilhado (Supabase) a cada requisição.
let revogacoesProntas = null;
app.use(async (_req, _res, next) => {
  if (!revogacoesProntas) {
    revogacoesProntas = carregarRevogacoes().catch(err => {
      console.warn('[sessão] falha ao recarregar revogações no cold start: ' + err.message);
      revogacoesProntas = null;
    });
  }
  await revogacoesProntas;
  next();
});

app.use('/api', apiRoutes);

export default app;
