// Rotas da API.
import express, { Router } from 'express';
import { obterVisaoGeral } from '../controllers/visaoGeralController.js';
import { abrirEventos } from '../controllers/eventosController.js';
import { obterSaude } from '../controllers/saudeController.js';
import { obterAtivos } from '../controllers/ativosController.js';
import { obterAlertas } from '../controllers/alertasController.js';
import { falar, perguntar } from '../controllers/lunaController.js';

export const apiRoutes = Router();

apiRoutes.get('/visao-geral', obterVisaoGeral);
apiRoutes.get('/ativos', obterAtivos);
apiRoutes.get('/alertas', obterAlertas);
apiRoutes.post('/luna', express.json({ limit: '32kb' }), perguntar);
apiRoutes.post('/luna/voz', express.json({ limit: '8kb' }), falar);
apiRoutes.get('/eventos', abrirEventos);
apiRoutes.get('/saude', obterSaude);

// Erros da API em JSON, com a mensagem legível (sem detalhes internos do banco além da operação).
apiRoutes.use((err, req, res, next) => {
  const status = err.status ?? 500;
  if (status >= 500 && status !== 503) console.error('[api] ' + err.message);
  res.status(status).json({ erro: err.message });
});
