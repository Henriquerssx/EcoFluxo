// Rotas da API.
// Públicas: login, sessão, recuperação de senha e saúde (sem sessão, só confirma que o servidor está no
// ar, para o healthcheck do Docker). As demais exigem login, e cada uma só atende os perfis do Quadro 3
// da documentação (RF01): gestor(a) de facilities, consultor(a) ESG ou técnico(a).
import { comandarLuzAlerta, obterLuzAlerta } from '../controllers/luzAlertaController.js';
import express, { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { obterVisaoGeral } from '../controllers/visaoGeralController.js';
import { abrirEventos } from '../controllers/eventosController.js';
import { obterSaude } from '../controllers/saudeController.js';
import { obterAtivos } from '../controllers/ativosController.js';
import { obterVibracao } from '../controllers/vibracaoController.js';
import { obterAlertas, obterDetalheAlerta } from '../controllers/alertasController.js';
import { enviarAviso, gravarLimite, obterLimites, voltarAoPadrao } from '../controllers/limitesController.js';
import { iniciar, obterCampo, obterComparacao, conferirFatura, obterFicha, obterIndicadores, resolverAlerta } from '../controllers/perfisController.js';
import { obterFechamentos } from '../controllers/fechamentoController.js';
import { identificarSensorAgua, obterConsolidadoAgua, obterSensoresAgua } from '../controllers/sensorAguaController.js';
import { falar, perguntar } from '../controllers/lunaController.js';
import { entrarNaPlataforma, obterSessao, pedirRecuperacao, registrarPaginaNegada, sair, trocarSenha } from '../controllers/authController.js';
import { callbackLoginGoogle, confirmarVinculoGoogle, iniciarLoginGoogle } from '../controllers/googleOAuthController.js';
import { confirmarAtivacao2FA, desativar2FA, iniciarAtivacao2FA, obterStatus2FA, verificar2FA } from '../controllers/mfaController.js';
import { autenticar, exigirPerfil, protegerOrigem } from '../middlewares/acesso.js';

export const apiRoutes = Router();

// Limites por IP (express-rate-limit), com os cabeçalhos RateLimit padrão e resposta 429 em JSON.
// No login, só as tentativas que falham contam: quem entra certo não gasta o limite.
const limite = (max, minutos, erro, soFalhas = false) => rateLimit({
  windowMs: minutos * 60000, limit: max, standardHeaders: 'draft-7', legacyHeaders: false,
  message: { erro }, skipSuccessfulRequests: soFalhas,
});
const limiteGeral = limite(600, 1, 'Muitas requisições. Aguarde um instante.');
const limiteLogin = limite(20, 15, 'Muitas tentativas de login deste endereço. Aguarde alguns minutos.', true);
const limiteSenha = limite(5, 60, 'Muitos pedidos de recuperação de senha. Tente de novo mais tarde.');
const limiteOAuth = limite(30, 15, 'Muitas tentativas de login com Google deste endereço. Aguarde alguns minutos.');
const limiteMfa = limite(20, 15, 'Muitas tentativas de verificação 2FA deste endereço. Aguarde alguns minutos.');

apiRoutes.use(limiteGeral);
apiRoutes.use(protegerOrigem);

apiRoutes.post('/auth/entrar', limiteLogin, express.json({ limit: '4kb' }), entrarNaPlataforma);
apiRoutes.get('/auth/google', limiteOAuth, iniciarLoginGoogle);
apiRoutes.get('/auth/google/callback', limiteOAuth, callbackLoginGoogle);
apiRoutes.post('/auth/google/vincular', limiteLogin, express.json({ limit: '4kb' }), confirmarVinculoGoogle);
apiRoutes.post('/auth/2fa/verificar', limiteMfa, express.json({ limit: '2kb' }), verificar2FA);
apiRoutes.get('/auth/sessao', obterSessao);
apiRoutes.post('/auth/sair', sair);
apiRoutes.post('/auth/recuperar', limiteSenha, express.json({ limit: '2kb' }), pedirRecuperacao);
apiRoutes.post('/auth/redefinir', limiteSenha, express.json({ limit: '8kb' }), trocarSenha);
apiRoutes.get('/saude', obterSaude);

apiRoutes.use(autenticar);

// Aviso do middleware do painel: página de outro perfil barrada (vai para a auditoria).
apiRoutes.post('/auth/acesso-negado', express.json({ limit: '1kb' }), registrarPaginaNegada);
// Verificação em 2 etapas (2FA/MFA): gestão disponível para todos os perfis autenticados (RF01 / RNF06).
apiRoutes.get('/auth/2fa/status', obterStatus2FA);
apiRoutes.post('/auth/2fa/iniciar', limiteMfa, iniciarAtivacao2FA);
apiRoutes.post('/auth/2fa/ativar', limiteMfa, express.json({ limit: '2kb' }), confirmarAtivacao2FA);
apiRoutes.post('/auth/2fa/desativar', limiteMfa, express.json({ limit: '2kb' }), desativar2FA);

// Gestor(a) de facilities: Visão geral, Ativos e Central de alertas.
apiRoutes.get('/visao-geral', exigirPerfil('gestor'), obterVisaoGeral);
apiRoutes.get('/ativos', exigirPerfil('gestor'), obterAtivos);
apiRoutes.get('/alertas', exigirPerfil('gestor'), obterAlertas);
apiRoutes.get('/alertas/:id', exigirPerfil('gestor'), obterDetalheAlerta);
// Limites de alerta por ativo e medição (cadastro de limiares, Quadro 3) e avisos para os técnicos.
apiRoutes.get('/limites', exigirPerfil('gestor'), obterLimites);
apiRoutes.put('/limites/:ativoId/:medicao', exigirPerfil('gestor'), express.json({ limit: '4kb' }), gravarLimite);
apiRoutes.delete('/limites/:ativoId/:medicao', exigirPerfil('gestor'), voltarAoPadrao);
apiRoutes.post('/avisos', exigirPerfil('gestor'), express.json({ limit: '8kb' }), enviarAviso);
// Consultor(a) de sustentabilidade ESG: indicadores de consumo, comparação entre edifícios e a
// exportação (feita no navegador). Decisão do grupo: essas telas ficam só com o consultor.
apiRoutes.get('/indicadores', exigirPerfil('consultor'), obterIndicadores);
apiRoutes.get('/comparacao', exigirPerfil('consultor'), obterComparacao);
// Sensor de água de cada dispositivo (YF-S201 invasivo ou TUF-2000M ultrassônico, #218). Quando a
// plataforma não reconhece o sensor, a gestão informa qual é.
apiRoutes.get('/sensores-agua', exigirPerfil('gestor'), obterSensoresAgua);   // cartão Medidor de água (Visão geral do gestor)
apiRoutes.get('/sensores-agua/consolidado', exigirPerfil('gestor', 'consultor'), obterConsolidadoAgua);
apiRoutes.post('/sensores-agua/identificar', exigirPerfil('gestor'), express.json({ limit: '2kb' }), identificarSensorAgua);
// Luz de alerta comandada pelo painel (CT56): acender, apagar ou voltar ao estado dos alertas.
apiRoutes.get('/luz-alerta', exigirPerfil('gestor'), obterLuzAlerta);
apiRoutes.post('/luz-alerta', exigirPerfil('gestor'), express.json({ limit: '1kb' }), comandarLuzAlerta);
// Fechamento automático do consumo de ontem (D-1, 00:05 BRT): Visão geral do gestor e Indicadores/Exportar do
// consultor (Quadro 3: painéis consolidados em D-1 para o Coordenador de Facilities e o Consultor).
apiRoutes.get('/fechamentos', exigirPerfil('gestor', 'consultor'), obterFechamentos);
apiRoutes.post('/faturas/validar', exigirPerfil('consultor'), express.json({ limit: '4kb' }), conferirFatura);
// Técnico(a) de manutenção: fila de campo, ficha técnica e atendimento dos alertas (RF08 / RF09).
apiRoutes.get('/campo', exigirPerfil('tecnico'), obterCampo);
apiRoutes.get('/campo/alertas/:id', exigirPerfil('tecnico'), obterFicha);
apiRoutes.post('/campo/alertas/:id/atendimento', exigirPerfil('tecnico'), iniciar);
apiRoutes.post('/campo/alertas/:id/resolver', exigirPerfil('tecnico'), express.json({ limit: '8kb' }), resolverAlerta);
// Vibração do ar-condicionado (MPU-6050): cartão da Visão geral e do detalhe do ativo (gestor) e da
// fila e da ficha do técnico (só os prédios dele).
apiRoutes.get('/vibracao', exigirPerfil('gestor', 'tecnico'), obterVibracao);
// Todos os perfis: Luna (com as ferramentas do perfil) e eventos em tempo real.
apiRoutes.post('/luna', express.json({ limit: '32kb' }), perguntar);
apiRoutes.post('/luna/voz', express.json({ limit: '8kb' }), falar);
apiRoutes.get('/eventos', abrirEventos);

// Erros da API em JSON, com a mensagem legível (sem detalhes internos do banco além da operação).
apiRoutes.use((err, req, res, next) => {
  const status = err.status ?? 500;
  if (status >= 500 && status !== 503) console.error('[api] ' + err.message);
  // JSON malformado no corpo: mensagem curta, sem detalhes do parser.
  const mensagem = err.type === 'entity.parse.failed' ? 'Corpo do pedido inválido.' : err.type === 'entity.too.large' ? 'Pedido grande demais.' : err.message;
  // codigo (só em erros 4xx): o PWA reconhece casos como CONTA_DIFERENTE sem depender do texto.
  res.status(status).json({ erro: status >= 500 && status !== 503 && status !== 502 ? 'Erro interno. Tente de novo em instantes.' : mensagem, ...(err.codigo && status < 500 ? { codigo: err.codigo } : {}) });
});
