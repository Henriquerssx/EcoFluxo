// Login e controle de acesso (RF01 / RNF06): JWT, cookie, validação e regras por perfil, sem banco.
import { test, mock } from 'node:test';
import assert from 'node:assert/strict';
import { SignJWT } from 'jose';
import { PAGINAS_DO_PERFIL, assinarToken, cookieSessao, esquemaLogin, esquemaPaginaNegada, esquemaRedefinir, iniciais, lerCookie, lerToken, paginaNegada, perfilDoPapel, usuarioPublico } from '../models/sessao.js';

const SEGREDO = 'a'.repeat(64);
const base = { sid: 's1', id: 'u1', nome: 'Juliana Ribeiro', email: 'gestor.ecofluxo@example.com', perfil: 'gestor' };

test('JWT: assinatura confere e devolve os dados da sessão', async () => {
  const t = await assinarToken(base, SEGREDO, 3600);
  assert.equal(t.split('.').length, 3, 'formato JWT');
  const s = await lerToken(t, SEGREDO);
  assert.deepEqual({ sid: s.sid, id: s.id, nome: s.nome, email: s.email, perfil: s.perfil }, base);
  assert.ok(s.exp > Date.now() + 3500000 && s.exp <= Date.now() + 3600000);
});

test('JWT: perfil alterado, outro segredo, expirado, outro emissor ou malformado é recusado', async () => {
  const t = await assinarToken(base, SEGREDO, 3600);
  const [h, corpo, sig] = t.split('.');
  const forjado = h + '.' + Buffer.from(JSON.stringify({ ...JSON.parse(Buffer.from(corpo, 'base64url')), perfil: 'consultor' })).toString('base64url') + '.' + sig;
  assert.equal(await lerToken(forjado, SEGREDO), null, 'trocar o perfil invalida a assinatura');
  assert.equal(await lerToken(t, 'b'.repeat(64)), null, 'segredo diferente');
  assert.equal(await lerToken(await assinarToken(base, SEGREDO, -10), SEGREDO), null, 'expirado');
  assert.equal(await lerToken(await assinarToken({ ...base, perfil: 'admin' }, SEGREDO, 3600), SEGREDO), null, 'perfil desconhecido');
  const outro = await new SignJWT({ perfil: 'gestor' }).setProtectedHeader({ alg: 'HS256' }).setSubject('u').setJti('j').setIssuer('outro').setAudience('ecofluxo-painel').setExpirationTime('1h').sign(new TextEncoder().encode(SEGREDO));
  assert.equal(await lerToken(outro, SEGREDO), null, 'emissor diferente');
  const semAssinatura = Buffer.from(JSON.stringify({ alg: 'none' })).toString('base64url') + '.' + corpo + '.';
  assert.equal(await lerToken(semAssinatura, SEGREDO), null, 'alg none');
  for (const ruim of [null, '', 'abc', 'a.b.c', t + 'x']) assert.equal(await lerToken(ruim, SEGREDO), null);
});

test('Cookie: leitura do cabeçalho e atributos de segurança', () => {
  assert.equal(lerCookie('outro=1; ecofluxo_sessao=abc.def; x=2', 'ecofluxo_sessao'), 'abc.def');
  assert.equal(lerCookie('outro=1', 'ecofluxo_sessao'), null);
  assert.equal(lerCookie(undefined, 'ecofluxo_sessao'), null);
  const c = cookieSessao('tok', 3600, false);
  assert.match(c, /HttpOnly/);
  assert.match(c, /SameSite=Lax/);
  assert.match(c, /Max-Age=3600/);
  assert.doesNotMatch(c, /Secure/);
  assert.match(cookieSessao('tok', 3600, true), /; Secure$/);
  assert.match(cookieSessao('', 0, false), /Max-Age=0/, 'sair apaga o cookie');
});

test('Validação (zod): login e política de senha nova', () => {
  assert.deepEqual(esquemaLogin.parse({ email: '  Gestor.EcoFluxo@Example.com ', senha: 'x' }), { email: 'gestor.ecofluxo@example.com', senha: 'x' });
  assert.equal(esquemaLogin.safeParse({ email: 'sem-arroba', senha: 'x' }).success, false);
  assert.equal(esquemaLogin.safeParse({ email: 'a@b.co', senha: '' }).success, false);
  assert.equal(esquemaLogin.safeParse({ email: 'a@b.co', senha: 'x'.repeat(201) }).success, false);
  const token = 'x'.repeat(40);
  assert.equal(esquemaRedefinir.safeParse({ token, senha: 'curta1' }).success, false, 'menos de 10 caracteres');
  assert.equal(esquemaRedefinir.safeParse({ token, senha: 'semnumeroaqui' }).success, false, 'sem número');
  assert.equal(esquemaRedefinir.safeParse({ token, senha: '1234567890' }).success, false, 'sem letra');
  assert.equal(esquemaRedefinir.safeParse({ token, senha: 'Bancada2026x' }).success, true);
});

test('Perfis, iniciais e dados públicos do usuário', () => {
  assert.equal(perfilDoPapel('facilities_coordinator'), 'gestor');
  assert.equal(perfilDoPapel('sustainability_consultant'), 'consultor');
  assert.equal(perfilDoPapel('maintenance_technician'), 'tecnico');
  assert.equal(perfilDoPapel('outro'), null);
  assert.equal(iniciais('Juliana Ribeiro'), 'JR');
  assert.equal(iniciais('Carlos'), 'C');
  const u = usuarioPublico({ ...base, exp: Date.now() + 1000 });
  assert.equal(u.nomePerfil, 'Gestor(a) de facilities');
  assert.equal(u.iniciais, 'JR');
  assert.equal(u.sid, undefined, 'o id da sessão não vai para o navegador');
});

test('Rotas: sem sessão 401, perfil errado 403 (auditado), perfil certo passa; origem protegida', async () => {
  let sessao = null;
  const auditados = [];
  mock.module('../services/authService.js', { namedExports: { sessaoDoPedido: async () => sessao, prediosAtuais: async s => s.predios ?? [] } });
  mock.module('../services/auditoriaService.js', { namedExports: { auditar: (req, e) => auditados.push(e) } });
  const { autenticar, exigirPerfil, protegerOrigem } = await import('../middlewares/acesso.js');
  const resposta = () => { const r = {}; r.status = c => { r.codigo = c; return r; }; r.json = j => { r.corpo = j; return r; }; return r; };
  const rodar = async (mw, req) => { const res = resposta(); let passou = false; await mw(req, res, () => { passou = true; }); return { passou, codigo: res.codigo }; };

  assert.deepEqual(await rodar(autenticar, { headers: {} }), { passou: false, codigo: 401 });
  sessao = { ...base, perfil: 'consultor' };
  const req = { headers: {} };
  assert.equal((await rodar(autenticar, req)).passou, true);
  assert.equal(req.usuario.perfil, 'consultor');
  assert.deepEqual(await rodar(exigirPerfil('gestor'), req), { passou: false, codigo: 403 });
  assert.equal(auditados.at(-1).acao, 'ACCESS_DENIED');
  assert.equal((await rodar(exigirPerfil('consultor'), req)).passou, true);
  assert.equal((await rodar(exigirPerfil('gestor', 'tecnico'), { ...req, usuario: { perfil: 'tecnico' } })).passou, true);

  const post = h => ({ method: 'POST', headers: h });
  assert.equal((await rodar(protegerOrigem, { method: 'GET', headers: { 'sec-fetch-site': 'cross-site' } })).passou, true, 'leitura passa');
  assert.equal((await rodar(protegerOrigem, post({}))).passou, true, 'cliente sem navegador');
  assert.equal((await rodar(protegerOrigem, post({ 'sec-fetch-site': 'same-origin', origin: 'http://localhost:3001', 'x-forwarded-host': 'localhost:3001', host: '127.0.0.1:3000' }))).passou, true, 'mesmo site, via proxy do Next');
  assert.deepEqual(await rodar(protegerOrigem, post({ 'sec-fetch-site': 'cross-site' })), { passou: false, codigo: 403 });
  assert.deepEqual(await rodar(protegerOrigem, post({ origin: 'https://site-malicioso.example', host: 'localhost:3001' })), { passou: false, codigo: 403 });
  // Origin "null" (iframe com sandbox, arquivo local) é recusado.
  assert.deepEqual(await rodar(protegerOrigem, post({ origin: 'null' })), { passou: false, codigo: 403 });
  // x-forwarded-host forjado não abre a porta: vale a lista do PAINEL_URL.
  assert.deepEqual(await rodar(protegerOrigem, post({ origin: 'https://site-malicioso.example', 'x-forwarded-host': 'site-malicioso.example' })), { passou: false, codigo: 403 });
  // Com o cookie da sessão, um dos dois cabeçalhos precisa provar que o pedido saiu do painel.
  const cookie = 'ecofluxo_sessao=abc.def.ghi';
  assert.deepEqual(await rodar(protegerOrigem, post({ cookie })), { passou: false, codigo: 403 }, 'cookie sem Origin nem Sec-Fetch-Site');
  assert.deepEqual(await rodar(protegerOrigem, post({ cookie, 'sec-fetch-site': 'none' })), { passou: false, codigo: 403 });
  assert.equal((await rodar(protegerOrigem, post({ cookie, 'sec-fetch-site': 'same-origin' }))).passou, true);
  assert.equal((await rodar(protegerOrigem, post({ cookie, origin: 'http://127.0.0.1:3001' }))).passou, true, 'localhost e 127.0.0.1 valem igual');
  assert.equal(auditados.at(-3).acao, 'CSRF_BLOCKED');
});

test('Páginas do painel por perfil (Quadro 3) e aviso de página negada', () => {
  assert.ok(!PAGINAS_DO_PERFIL.gestor.includes('/indicadores') && !PAGINAS_DO_PERFIL.gestor.includes('/comparar') && !PAGINAS_DO_PERFIL.gestor.includes('/exportar'), 'indicadores, comparação e exportação são só do consultor');
  assert.equal(paginaNegada('tecnico', '/ativos'), true);
  assert.equal(paginaNegada('consultor', '/'), true);
  assert.equal(paginaNegada('gestor', '/comparar'), true);
  assert.equal(paginaNegada('gestor', '/limites'), false);
  assert.equal(paginaNegada('gestor', '/campo'), true);
  assert.equal(paginaNegada('tecnico', '/nao-existe'), false, 'só páginas reais vão para a auditoria');
  assert.deepEqual(esquemaPaginaNegada.parse({ pagina: '/ativos/' }), { pagina: '/ativos' });
  assert.equal(esquemaPaginaNegada.safeParse({ pagina: 'x'.repeat(201) }).success, false);
});
