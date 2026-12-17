// Login, bloqueio, revogação (local e compartilhada entre instâncias serverless), troca de senha e retenção de auditoria (RF01 / RNF06) com o Supabase simulado (sem rede).
import { test, mock } from 'node:test';
import assert from 'node:assert/strict';

const SENHA = 'Bancada2026x';
const contas = {
  'gestor@ex.com': { id: 'u-gestor', perfil: { id: 'u-gestor', full_name: 'Juliana Ribeiro', email: 'gestor@ex.com', role: 'facilities_coordinator' } },
  'consultor@ex.com': { id: 'u-consultor', perfil: { id: 'u-consultor', full_name: 'Rafael Moreira', email: 'consultor@ex.com', role: 'sustainability_consultant' } },
  'tecnico@ex.com': { id: 'u-tecnico', perfil: { id: 'u-tecnico', full_name: 'Carlos Lima', email: 'tecnico@ex.com', role: 'maintenance_technician' } },
  'serverless1@ex.com': { id: 'u-serverless-1', perfil: { id: 'u-serverless-1', full_name: 'Instancia Um', email: 'serverless1@ex.com', role: 'maintenance_technician' } },
  'montagem@ex.com': { id: 'u-montagem', perfil: { id: 'u-montagem', full_name: 'Conta Isolada', email: 'montagem@ex.com', role: 'facilities_coordinator' } },
  'serverless2@ex.com': { id: 'u-serverless-2', perfil: { id: 'u-serverless-2', full_name: 'Instancia Dois', email: 'serverless2@ex.com', role: 'facilities_coordinator' } },
};
let auditoria = [];                  // linhas de audit_logs devolvidas na consulta compartilhada e na partida
let erroAuditoria = null;            // simula indisponibilidade ao consultar audit_logs (política fail-closed)
let quebrarConsultaAuditoria = false; // simula falha ao montar a consulta de audit_logs (também fail-closed)
let ultimoExpurgo = null;            // última data-limite passada em delete().lt('created_at', ...)
let totalExpurgado = 0;
const tokensSupabase = new Map();    // token do link -> usuário do Supabase Auth
const revogadosNoSupabase = new Set();
const senhasTrocadas = [];

const consulta = tabela => {
  if (tabela === 'audit_logs' && quebrarConsultaAuditoria) throw new TypeError('consulta de audit_logs indisponível');
  let id = null;
  let apagando = false;
  const q = {
    select: () => q, in: () => q, gte: () => q, order: () => q, limit: () => q,
    delete: () => { apagando = true; return q; },
    lt: (campo, valor) => { if (apagando && tabela === 'audit_logs' && campo === 'created_at') ultimoExpurgo = valor; return q; },
    eq: (campo, valor) => { if (campo === 'id') id = valor; return q; },
    maybeSingle: async () => ({ data: Object.values(contas).find(c => c.id === id)?.perfil ?? null, error: null }),
    then: (ok, erro) => Promise.resolve(apagando
      ? { count: totalExpurgado, error: null }
      : (tabela === 'audit_logs' && erroAuditoria
        ? { data: null, error: erroAuditoria }
        : { data: tabela === 'audit_logs' ? auditoria : [], error: null })).then(ok, erro),
  };
  return q;
};
const sb = {
  from: consulta,
  auth: {
    getUser: async token => (tokensSupabase.has(token) && !revogadosNoSupabase.has(token)
      ? { data: { user: tokensSupabase.get(token) }, error: null }
      : { data: { user: null }, error: { message: 'Auth session missing!' } }),
    admin: {
      updateUserById: async (id, dados) => { senhasTrocadas.push({ id, ...dados }); return { error: null }; },
      signOut: async token => { revogadosNoSupabase.add(token); return { error: null }; },
    },
  },
};
mock.module('../database/supabase.js', { namedExports: { supabase: sb, exigirBanco: () => sb, verificar: r => r.data, bancoAusente: [] } });
mock.module('@supabase/supabase-js', {
  namedExports: {
    createClient: () => ({
      auth: {
        signInWithPassword: async ({ email, password }) => (contas[email] && password === SENHA
          ? { data: { user: { id: contas[email].id } }, error: null }
          : { data: {}, error: { status: 400, message: 'Invalid login credentials' } }),
        signOut: async () => ({}),
        resetPasswordForEmail: async () => ({ error: null }),
      },
    }),
  },
});

const auth = await import('../services/authService.js');
const { RETENCAO_AUDITORIA_DIAS, expurgarLogsAntigos } = await import('../services/auditoriaService.js');
const { COOKIE_SESSAO } = await import('../models/sessao.js');
const pedido = token => ({ headers: { cookie: COOKIE_SESSAO + '=' + token } });
const jwtFalso = carga => 'eyJhbGciOiJIUzI1NiJ9.' + Buffer.from(JSON.stringify(carga)).toString('base64url') + '.assinatura-do-supabase';
const agoraS = () => Math.floor(Date.now() / 1000);

test('Login: sessão válida até o Sair; depois, o mesmo cookie é recusado', async () => {
  const { token, sessao } = await auth.entrar({ email: 'gestor@ex.com', senha: SENHA });
  assert.equal(sessao.perfil, 'gestor');
  assert.equal((await auth.sessaoDoPedido(pedido(token)))?.id, 'u-gestor');
  const revogacao = auth.encerrar(await auth.sessaoDoPedido(pedido(token)));
  assert.equal(revogacao.sessao, sessao.sid, 'o id da sessão vai para a auditoria');
  assert.equal(await auth.sessaoDoPedido(pedido(token)), null);
  assert.equal(auth.encerrar(null), null);
});

test('Bloqueio: 5 senhas erradas seguidas travam o e-mail, mesmo com a senha certa depois', async () => {
  for (let i = 0; i < 5; i++) {
    await assert.rejects(auth.entrar({ email: 'consultor@ex.com', senha: 'errada' + i }), e => e.status === 401 && e.message === auth.MENSAGEM_FALHA);
  }
  await assert.rejects(auth.entrar({ email: 'consultor@ex.com', senha: SENHA }), e => e.status === 429 && e.codigo === 'LOCKED');
  // Outro e-mail não é afetado.
  assert.ok((await auth.entrar({ email: 'tecnico@ex.com', senha: SENHA })).token);
});

test('Revogações sobrevivem ao reinício: remontadas de audit_logs (LOGOUT e PASSWORD_RESET)', async () => {
  const a = await auth.entrar({ email: 'tecnico@ex.com', senha: SENHA });
  const b = await auth.entrar({ email: 'gestor@ex.com', senha: SENHA });
  assert.ok(await auth.sessaoDoPedido(pedido(a.token)));
  assert.ok(await auth.sessaoDoPedido(pedido(b.token)));
  auditoria = [
    { action: 'LOGOUT', user_id: 'u-tecnico', details: { sessao: a.sessao.sid, expira: a.sessao.exp }, created_at: new Date().toISOString() },
    { action: 'PASSWORD_RESET', user_id: 'u-gestor', details: null, created_at: new Date(Date.now() + 2000).toISOString() },
  ];
  assert.equal(await auth.carregarRevogacoes(), 2);
  assert.equal(await auth.sessaoDoPedido(pedido(a.token)), null, 'saída anterior ao reinício');
  assert.equal(await auth.sessaoDoPedido(pedido(b.token)), null, 'sessão anterior à troca de senha');
  auditoria = [];
});

test('Revogação compartilhada entre instâncias serverless: instância aquecida recusa LOGOUT, PASSWORD_RESET e link_hash gravados por outra instância sem reiniciar, e aplica fail-closed em erro do banco', async () => {
  auditoria = [];
  erroAuditoria = null;
  const sessaoUm = await auth.entrar({ email: 'serverless1@ex.com', senha: SENHA });
  const sessaoDois = await auth.entrar({ email: 'serverless2@ex.com', senha: SENHA });
  assert.equal((await auth.sessaoDoPedido(pedido(sessaoUm.token)))?.id, 'u-serverless-1');
  assert.equal((await auth.sessaoDoPedido(pedido(sessaoDois.token)))?.id, 'u-serverless-2');

  // Outra instância serverless grava LOGOUT (sessaoUm) e PASSWORD_RESET (u-serverless-2) em audit_logs sem chamar encerrar() nem carregarRevogacoes() nesta instância.
  auditoria = [
    { action: 'LOGOUT', result: 'SUCCESS', user_id: 'u-serverless-1', details: { sessao: sessaoUm.sessao.sid, expira: sessaoUm.sessao.exp }, created_at: new Date().toISOString() },
    { action: 'PASSWORD_RESET', result: 'SUCCESS', user_id: 'u-serverless-2', details: null, created_at: new Date(Date.now() + 2000).toISOString() },
  ];
  assert.equal(await auth.sessaoDoPedido(pedido(sessaoUm.token)), null, 'logout em outra instância precisa invalidar a sessão imediatamente');
  assert.equal(await auth.sessaoDoPedido(pedido(sessaoDois.token)), null, 'troca de senha em outra instância precisa invalidar sessões antigas');

  // Outra sessão do mesmo usuário (outro sid) continua válida mesmo com o LOGOUT da sessão anterior.
  const sessaoUmNova = await auth.entrar({ email: 'serverless1@ex.com', senha: SENHA });
  assert.equal((await auth.sessaoDoPedido(pedido(sessaoUmNova.token)))?.id, 'u-serverless-1');

  // Uso único do link de redefinição gravado por outra instância (sem chamar carregarRevogacoes).
  const tokenOutraInstancia = jwtFalso({ sub: 'u-serverless-1', amr: [{ method: 'otp' }], iat: agoraS(), exp: agoraS() + 3600 });
  tokensSupabase.set(tokenOutraInstancia, { id: 'u-serverless-1', recovery_sent_at: new Date(Date.now() - 30000).toISOString() });
  auditoria = [{
    action: 'PASSWORD_RESET',
    result: 'SUCCESS',
    user_id: 'u-serverless-1',
    details: { link_hash: auth.hashDoToken(tokenOutraInstancia) },
    created_at: new Date().toISOString(),
  }];
  await assert.rejects(
    auth.redefinirSenha({ token: tokenOutraInstancia, senha: 'OutraSenha2026' }),
    e => e.status === 400 && e.codigo === 'INVALID_TOKEN',
  );

  // Política fail-closed: erro ao consultar revogações em audit_logs recusa a sessão até o banco responder.
  auditoria = [];
  erroAuditoria = { message: 'connection timeout' };
  try {
    assert.equal(await auth.sessaoDoPedido(pedido(sessaoUmNova.token)), null, 'erro no banco de revogações precisa recusar a sessão (fail-closed)');
  } finally {
    erroAuditoria = null;
  }
  assert.equal((await auth.sessaoDoPedido(pedido(sessaoUmNova.token)))?.id, 'u-serverless-1');
});

test('Fail-closed também quando a consulta de audit_logs nem chega a ser montada: sessão e link de redefinição recusados', async () => {
  const sessao = await auth.entrar({ email: 'montagem@ex.com', senha: SENHA });
  const token = jwtFalso({ sub: 'u-montagem', amr: [{ method: 'otp' }], iat: agoraS(), exp: agoraS() + 3600 });
  tokensSupabase.set(token, { id: 'u-montagem', recovery_sent_at: new Date(Date.now() - 30000).toISOString() });
  const trocasAntes = senhasTrocadas.length;
  const auditoriaAntes = auditoria;
  auditoria = [];
  quebrarConsultaAuditoria = true;
  try {
    assert.equal(await auth.sessaoDoPedido(pedido(sessao.token)), null, 'falha ao montar a consulta precisa recusar a sessão');
    await assert.rejects(auth.redefinirSenha({ token, senha: 'NovaSenha2026' }), e => e.status === 400 && e.codigo === 'INVALID_TOKEN');
    assert.equal(senhasTrocadas.length, trocasAntes, 'senha não pode ser trocada sem conferir o uso único do link');
  } finally {
    quebrarConsultaAuditoria = false;
    tokensSupabase.delete(token);
  }
  assert.equal((await auth.sessaoDoPedido(pedido(sessao.token)))?.id, 'u-montagem');
  auditoria = auditoriaAntes;
});

test('Recuperação: token amarrado ao pedido recente; amr password, pedido antigo ou token antigo são recusados', () => {
  const usuario = { id: 'u', recovery_sent_at: new Date(Date.now() - 60000).toISOString() };
  const carga = { amr: [{ method: 'otp' }], iat: agoraS() };
  assert.equal(auth.tokenDeRecuperacao(carga, usuario), true, 'link do e-mail (amr otp)');
  assert.equal(auth.tokenDeRecuperacao({ ...carga, amr: [{ method: 'recovery' }] }, usuario), true);
  assert.equal(auth.tokenDeRecuperacao({ ...carga, amr: [{ method: 'password' }] }, usuario), false, 'sessão de login comum');
  assert.equal(auth.tokenDeRecuperacao(carga, { id: 'u' }), false, 'conta sem pedido de recuperação');
  assert.equal(auth.tokenDeRecuperacao(carga, { id: 'u', recovery_sent_at: new Date(Date.now() - 2 * 3600000).toISOString() }), false, 'pedido com mais de 1 h');
  assert.equal(auth.tokenDeRecuperacao({ ...carga, iat: agoraS() - 600 }, usuario), false, 'token emitido antes do pedido');
  assert.equal(auth.tokenDeRecuperacao(null, usuario), false);
});

test('Redefinir senha: link de uso único, revogado no Supabase, e as sessões da conta caem', async () => {
  const sessao = await auth.entrar({ email: 'tecnico@ex.com', senha: SENHA });
  await new Promise(r => setTimeout(r, 1100)); // a troca precisa ser posterior ao iat (em segundos) da sessão
  const token = jwtFalso({ sub: 'u-tecnico', amr: [{ method: 'otp' }], iat: agoraS(), exp: agoraS() + 3600 });
  tokensSupabase.set(token, { id: 'u-tecnico', recovery_sent_at: new Date(Date.now() - 30000).toISOString() });

  assert.deepEqual(await auth.redefinirSenha({ token, senha: 'NovaSenha2026' }), { usuarioId: 'u-tecnico' });
  assert.equal(senhasTrocadas.at(-1).password, 'NovaSenha2026');
  assert.ok(revogadosNoSupabase.has(token), 'sessão do link revogada no Supabase Auth');
  assert.equal(await auth.sessaoDoPedido(pedido(sessao.token)), null, 'sessões abertas antes da troca caem');

  // Mesmo link de novo: recusado aqui, antes de chegar ao Supabase.
  revogadosNoSupabase.delete(token);
  await assert.rejects(auth.redefinirSenha({ token, senha: 'OutraSenha2026' }), e => e.status === 400 && e.codigo === 'INVALID_TOKEN');
  assert.equal(senhasTrocadas.length, 1);

  // Token de login comum (amr password) não troca senha.
  const comum = jwtFalso({ sub: 'u-gestor', amr: [{ method: 'password' }], iat: agoraS(), exp: agoraS() + 3600 });
  tokensSupabase.set(comum, { id: 'u-gestor', recovery_sent_at: new Date().toISOString() });
  await assert.rejects(auth.redefinirSenha({ token: comum, senha: 'NovaSenha2026' }), e => e.codigo === 'INVALID_TOKEN');
  // Política de senha no servidor.
  await assert.rejects(auth.redefinirSenha({ token: comum, senha: 'curta' }), e => e.status === 400);
});

test('SSE: sessão ativa até expirar, sair ou trocar a senha', () => {
  const lida = { sid: 'sse-1', id: 'u-sse', iat: Date.now(), exp: Date.now() + 60000 };
  assert.equal(auth.sessaoAtiva(lida), true);
  assert.equal(auth.sessaoAtiva({ ...lida, exp: Date.now() - 1 }), false, 'expirada');
  auth.encerrar(lida);
  assert.equal(auth.sessaoAtiva(lida), false, 'depois do Sair');
  assert.equal(auth.sessaoAtiva(null), false);
});

test('Mapas em memória têm teto: o mais antigo sai quando enche', () => {
  const m = new Map();
  for (let i = 0; i < 10005; i++) auth.guardar(m, 'k' + i, Date.now() + 60000);
  assert.equal(m.size, 10000);
  assert.equal(m.has('k0'), false);
  assert.equal(m.has('k10004'), true);
});

test('Segredo de sessão: fail-fast em produção quando ausente, curto ou de exemplo; válido aceito', () => {
  assert.throws(() => auth.resolverSegredoSessao('', 'production'), /obrigatório em produção/);
  assert.throws(() => auth.resolverSegredoSessao('curto-demais', 'production'), /obrigatório em produção/);
  assert.throws(() => auth.resolverSegredoSessao('TROQUE_POR_UM_SEGREDO_ALEATORIO_LONGO', 'production'), /obrigatório em produção/);
  const forte = 's'.repeat(32);
  assert.equal(auth.resolverSegredoSessao(forte, 'production'), forte);
  assert.equal(auth.resolverSegredoSessao('', 'development').length, 64, 'fora de produção gera segredo temporário');
});

test('Bloqueio de força bruta sobrevive ao reinício: remontado de audit_logs e limpo após login válido', async () => {
  const emailHash = auth.hashDoEmail('gestor@ex.com');
  const agora = Date.now();
  auditoria = Array.from({ length: 5 }, (_, i) => ({
    action: 'LOGIN',
    result: 'INVALID_CREDENTIALS',
    user_id: null,
    details: { dominio: 'ex.com', email_hash: emailHash },
    created_at: new Date(agora - (5 - i) * 1000).toISOString(),
  }));
  await auth.carregarRevogacoes(agora);
  await assert.rejects(auth.entrar({ email: 'gestor@ex.com', senha: SENHA }), e => e.status === 429 && e.codigo === 'LOCKED');

  // Um login bem-sucedido posterior limpa o bloqueio na remontagem.
  auditoria.push({
    action: 'LOGIN',
    result: 'SUCCESS',
    user_id: 'u-gestor',
    details: { perfil: 'gestor', email_hash: emailHash },
    created_at: new Date(agora).toISOString(),
  });
  await auth.carregarRevogacoes(agora);
  assert.ok((await auth.entrar({ email: 'gestor@ex.com', senha: SENHA })).token);
  auditoria = [];
});

test('Uso único de link de redefinição sobrevive ao reinício: remontado de audit_logs via link_hash', async () => {
  const tokenPersistido = jwtFalso({ sub: 'u-gestor', amr: [{ method: 'otp' }], iat: agoraS(), exp: agoraS() + 3600 });
  tokensSupabase.set(tokenPersistido, { id: 'u-gestor', recovery_sent_at: new Date(Date.now() - 30000).toISOString() });
  auditoria = [{
    action: 'PASSWORD_RESET',
    result: 'SUCCESS',
    user_id: 'u-gestor',
    details: { link_hash: auth.hashDoToken(tokenPersistido) },
    created_at: new Date().toISOString(),
  }];
  await auth.carregarRevogacoes();
  await assert.rejects(auth.redefinirSenha({ token: tokenPersistido, senha: 'OutraSenha2026' }), e => e.status === 400 && e.codigo === 'INVALID_TOKEN');
  auditoria = [];
});

test('Retenção de auditoria (RNF06-f): recusa prazo menor que 180 dias e remove registros vencidos', async () => {
  assert.equal(RETENCAO_AUDITORIA_DIAS, 180);
  await assert.rejects(expurgarLogsAntigos(90), /180 dias/);
  await assert.rejects(expurgarLogsAntigos(179), /180 dias/);
  totalExpurgado = 3;
  ultimoExpurgo = null;
  const agora = Date.parse('2026-12-01T12:00:00.000Z');
  assert.equal(await expurgarLogsAntigos(180, agora), 3);
  assert.equal(ultimoExpurgo, new Date(agora - 180 * 86400000).toISOString());
});
