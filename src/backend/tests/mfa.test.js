// Verificação em 2 etapas (2FA/MFA via TOTP + AES-256-GCM + códigos de recuperação + Google OAuth + fail-closed + atomicidade, RF01 / RNF06).
import { test, mock } from 'node:test';
import assert from 'node:assert/strict';
import {
  cifrarSegredo,
  codificarBase32,
  decifrarSegredo,
  gerarCodigoTotp,
  gerarCodigosRecuperacao,
  localizarCodigoBackup,
  montarUriOtpAuth,
  passoAtualTotp,
  verificarCodigoTotp,
} from '../models/totp.js';
import { gerarMatrizQr, gerarQrSvgDataUrl } from '../models/qrCode.js';

const SENHA = 'Bancada2026x';
const CHAVE_MFA = 'mfa-chave-aes-256-gcm-teste-com-mais-de-32-caracteres';
const SESSAO_SEGREDO = 's'.repeat(64);

const contas = {
  'gestor@ex.com': { id: 'u-gestor', perfil: { id: 'u-gestor', full_name: 'Juliana Ribeiro', email: 'gestor@ex.com', role: 'facilities_coordinator' } },
  'tecnico@ex.com': { id: 'u-tecnico', perfil: { id: 'u-tecnico', full_name: 'Carlos Lima', email: 'tecnico@ex.com', role: 'maintenance_technician' } },
};
const tabelaUserMfa = new Map(); // user_id -> row
const auditados = [];
let erroConsultaMfa = null;
let resultadoGoogleMock = null;

const configMock = {
  painelUrl: 'https://ecofluxo.example.com',
  sessao: { segredo: SESSAO_SEGREDO, horas: 8 },
  mfa: { chaveCripto: CHAVE_MFA },
  google: { clientId: 'google-client-id', clientSecret: 'google-client-secret', redirectUri: '' },
  supabase: { url: 'https://test.supabase.co', chaveServico: 'service-key' },
};
const preenchido = v => !!v && !/TROQUE_/.test(v);

const sb = {
  from: tabela => {
    let filtroId = null;
    let filtroEnabled = undefined;
    let operacao = 'select';
    let payload = null;
    const q = {
      select: () => q,
      // Consulta encadeável de audit_logs (revogações compartilhadas em sessaoDoPedido): sem eventos.
      in: () => q, gte: () => q, order: () => q, limit: () => q,
      eq: (campo, valor) => {
        if (campo === 'id' || campo === 'user_id') filtroId = valor;
        if (campo === 'enabled') filtroEnabled = valor;
        return q;
      },
      upsert: async dados => {
        if (tabela === 'user_mfa') tabelaUserMfa.set(dados.user_id, { ...dados });
        return { error: null };
      },
      update: dados => { operacao = 'update'; payload = dados; return q; },
      delete: () => { operacao = 'delete'; return q; },
      maybeSingle: async () => {
        if (tabela === 'profiles') return { data: Object.values(contas).find(c => c.id === filtroId)?.perfil ?? null, error: null };
        if (tabela === 'user_mfa') {
          if (erroConsultaMfa) return { data: null, error: erroConsultaMfa };
          return { data: tabelaUserMfa.get(filtroId) ? { ...tabelaUserMfa.get(filtroId) } : null, error: null };
        }
        return { data: null, error: null };
      },
      then: (ok, erro) => {
        if (tabela === 'user_mfa' && operacao === 'update' && filtroId && tabelaUserMfa.has(filtroId)) {
          const atual = tabelaUserMfa.get(filtroId);
          if (filtroEnabled === undefined || atual.enabled === filtroEnabled) {
            tabelaUserMfa.set(filtroId, { ...atual, ...payload });
            return Promise.resolve({ data: [{ user_id: filtroId }], error: null }).then(ok, erro);
          }
          return Promise.resolve({ data: [], error: null }).then(ok, erro);
        }
        if (tabela === 'user_mfa' && operacao === 'delete' && filtroId) {
          tabelaUserMfa.delete(filtroId);
        }
        return Promise.resolve({ data: null, error: null }).then(ok, erro);
      },
    };
    return q;
  },
  // Replica o comportamento atômico das funções PostgreSQL (consumir_totp_mfa e consumir_backup_mfa)
  // com atraso assíncrono antes da seção crítica para exercitar concorrência real via Promise.all.
  rpc: async (nome, params) => {
    await new Promise(resolve => setImmediate(resolve));
    const row = tabelaUserMfa.get(params.p_user_id);
    if (nome === 'consumir_totp_mfa') {
      if (!row || !row.enabled) return { data: false, error: null };
      if (row.last_totp_step != null && Number(row.last_totp_step) >= Number(params.p_passo)) {
        return { data: false, error: null };
      }
      row.last_totp_step = Number(params.p_passo);
      row.updated_at = params.p_atualizado_em;
      return { data: true, error: null };
    }
    if (nome === 'consumir_backup_mfa') {
      if (!row || !row.enabled || !Array.isArray(row.backup_hashes)) {
        return { data: [{ consumido: false, codigos_restantes: 0 }], error: null };
      }
      const idx = row.backup_hashes.indexOf(params.p_hash);
      if (idx < 0) {
        return { data: [{ consumido: false, codigos_restantes: row.backup_hashes.length }], error: null };
      }
      row.backup_hashes = row.backup_hashes.filter((_, i) => i !== idx);
      row.updated_at = params.p_atualizado_em;
      return { data: [{ consumido: true, codigos_restantes: row.backup_hashes.length }], error: null };
    }
    return { data: null, error: { message: 'RPC desconhecida: ' + nome } };
  },
  auth: { admin: { getUserById: async () => ({ data: { user: null }, error: null }) } },
};

mock.module('../config/index.js', { namedExports: { config: configMock, preenchido } });
mock.module('../database/supabase.js', { namedExports: { supabase: sb, exigirBanco: () => sb, verificar: r => r.data, bancoAusente: [] } });
mock.module('../services/auditoriaService.js', { namedExports: { auditar: (req, e) => { auditados.push(e); return Promise.resolve(); } } });
mock.module('../services/googleOAuthService.js', {
  namedExports: {
    iniciarFluxoGoogle: async () => ({ urlAutorizacao: 'https://accounts.google.com/o/oauth2/v2/auth', cookie: 'ecofluxo_oauth_google=x; Path=/api/auth/google; HttpOnly' }),
    cookieOAuthGoogle: (v, maxAge, sec) => 'ecofluxo_oauth_google=' + encodeURIComponent(v) + '; Path=/api/auth/google; HttpOnly; SameSite=Lax; Max-Age=' + maxAge + (sec ? '; Secure' : ''),
    cookieVinculoGoogle: (v, maxAge, sec) => 'ecofluxo_oauth_vinculo=' + encodeURIComponent(v) + '; Path=/api/auth/google/vincular; HttpOnly; SameSite=Lax; Max-Age=' + maxAge + (sec ? '; Secure' : ''),
    iniciarConfirmacaoVinculoGoogle: async () => ({ cookie: 'ecofluxo_oauth_vinculo=x; Path=/api/auth/google/vincular; HttpOnly' }),
    confirmarVinculoContaGoogle: async () => ({ sessao: null }),
    concluirFluxoGoogle: async () => resultadoGoogleMock,
  },
});
mock.module('@supabase/supabase-js', {
  namedExports: {
    createClient: () => ({
      auth: {
        signInWithPassword: async ({ email, password }) => (contas[email] && password === SENHA
          ? { data: { user: { id: contas[email].id } }, error: null }
          : { data: {}, error: { status: 400, message: 'Invalid login credentials' } }),
        signOut: async () => ({}),
      },
    }),
  },
});

const auth = await import('../services/authService.js');
const mfa = await import('../services/mfaService.js');
const { entrarNaPlataforma } = await import('../controllers/authController.js');
const { callbackLoginGoogle } = await import('../controllers/googleOAuthController.js');
const { confirmarAtivacao2FA, desativar2FA, iniciarAtivacao2FA, verificar2FA } = await import('../controllers/mfaController.js');
const { COOKIE_SESSAO, lerCookie } = await import('../models/sessao.js');

const criarRes = () => {
  const r = { statusCode: 200, headers: {}, body: null, redirectUrl: null, redirectStatus: null };
  r.status = c => { r.statusCode = c; return r; };
  r.set = (k, v) => { r.headers[k] = v; return r; };
  r.setHeader = (k, v) => { r.headers[k] = v; return r; };
  r.json = j => { r.body = j; return r; };
  r.redirect = (s, u) => { r.redirectStatus = s; r.redirectUrl = u; return r; };
  return r;
};

test('Primitivas TOTP (RFC 6238), AES-256-GCM, backup codes e QR Code SVG ISO/IEC 18004', () => {
  const segredoRfc = codificarBase32(Buffer.from('12345678901234567890', 'ascii'));
  assert.equal(gerarCodigoTotp(segredoRfc, Math.floor(59 / 30)), '287082');
  assert.equal(gerarCodigoTotp(segredoRfc, Math.floor(1111111109 / 30)), '081804');

  const agora = 1700000010000;
  const passo = passoAtualTotp(agora);
  const cod = gerarCodigoTotp(segredoRfc, passo);
  assert.deepEqual(verificarCodigoTotp(segredoRfc, cod, { agoraMs: agora, ultimoPasso: null }), { valido: true, passo });
  assert.deepEqual(verificarCodigoTotp(segredoRfc, cod, { agoraMs: agora, ultimoPasso: passo }), { valido: false, motivo: 'REPLAY' });

  const enc = cifrarSegredo(segredoRfc, CHAVE_MFA);
  assert.ok(!enc.includes(segredoRfc));
  assert.equal(decifrarSegredo(enc, CHAVE_MFA), segredoRfc);
  assert.throws(() => decifrarSegredo(enc, 'outra-chave-diferente-com-32-chars'));
  assert.throws(() => decifrarSegredo(enc.slice(0, -2) + 'AA', CHAVE_MFA));

  const { planos, hashes } = gerarCodigosRecuperacao(8);
  assert.equal(planos.length, 8);
  assert.equal(hashes.length, 8);
  assert.equal(localizarCodigoBackup(planos[0], hashes), 0);
  assert.equal(localizarCodigoBackup(planos[0].toLowerCase().replace(/-/g, ''), hashes), 0);
  assert.equal(localizarCodigoBackup('AAAA-BBBB-CCCC', hashes), -1);

  const uri = montarUriOtpAuth({ email: 'gestor@ex.com', segredoBase32: segredoRfc });
  const qr = gerarMatrizQr(uri);
  assert.ok(qr.versao >= 5 && qr.tamanho === qr.versao * 4 + 17);
  assert.ok(gerarQrSvgDataUrl(uri).startsWith('data:image/svg+xml;base64,'));
});

test('Fluxo completo 2FA: ativação, login retém sessão até 2ª etapa, anti-replay, backup único e desativação', async () => {
  tabelaUserMfa.clear();
  auditados.length = 0;
  erroConsultaMfa = null;
  const reqGestor = { usuario: { id: 'u-gestor', email: 'gestor@ex.com', perfil: 'gestor' }, headers: {}, secure: true };

  // 1) Iniciar ativação -> retorna QR Code e salva segredo CIFRADO em user_mfa (enabled = false)
  const resInit = criarRes();
  await iniciarAtivacao2FA(reqGestor, resInit, e => { throw e; });
  assert.ok(resInit.body.qrSvgDataUrl.startsWith('data:image/svg+xml;base64,'));
  const linhaPendente = tabelaUserMfa.get('u-gestor');
  assert.equal(linhaPendente.enabled, false);
  const segredoPlano = resInit.body.segredoManual.replace(/\s+/g, '');
  assert.ok(!linhaPendente.totp_secret_enc.includes(segredoPlano));

  // 2) Confirmar ativação com 1º código -> ativa 2FA e devolve 8 códigos
  const passoAtivacao = passoAtualTotp();
  const codAtivacao = gerarCodigoTotp(segredoPlano, passoAtivacao);
  const resAtivar = criarRes();
  await confirmarAtivacao2FA({ ...reqGestor, body: { codigo: codAtivacao } }, resAtivar, e => { throw e; });
  assert.equal(resAtivar.body.ativo, true);
  assert.equal(resAtivar.body.codigosRecuperacao.length, 8);
  assert.equal(auditados.at(-1).acao, 'MFA_ENABLED');

  // 3) Login por senha com 2FA ativo NÃO emite ecofluxo_sessao; emite apenas ecofluxo_mfa_pendente
  const resLogin = criarRes();
  await entrarNaPlataforma({ body: { email: 'gestor@ex.com', senha: SENHA }, headers: {}, secure: true }, resLogin, e => { throw e; });
  assert.equal(resLogin.body.requer2FA, true);
  const setCookieLogin = String(resLogin.headers['Set-Cookie']);
  assert.match(setCookieLogin, /ecofluxo_mfa_pendente=/);
  assert.doesNotMatch(setCookieLogin, /ecofluxo_sessao=/);
  const cookieDesafio = setCookieLogin.split(';')[0];

  // 4) Reuso do mesmo código TOTP é recusado (anti-replay)
  let erroReplay = null;
  await verificar2FA({ headers: { cookie: cookieDesafio }, body: { codigo: codAtivacao }, secure: true }, criarRes(), e => { erroReplay = e; });
  assert.equal(erroReplay?.status, 401);
  assert.equal(erroReplay?.codigo, 'MFA_REPLAY');

  // 5) Próximo código TOTP (+30 s) libera ecofluxo_sessao
  const agoraProximo = Date.now() + 30000;
  const codProximo = gerarCodigoTotp(segredoPlano, passoAtualTotp(agoraProximo));
  const okTotp = await mfa.verificarDesafioMfa({ cookieHeader: cookieDesafio, codigo: codProximo, agoraMs: agoraProximo });
  assert.equal(okTotp.metodo, 'totp');
  assert.equal((await auth.sessaoDoPedido({ headers: { cookie: COOKIE_SESSAO + '=' + okTotp.token } }))?.id, 'u-gestor');

  // 6) Código de recuperação funciona 1 única vez e falha na 2ª tentativa
  const backup1 = resAtivar.body.codigosRecuperacao[0];
  const resVerif = criarRes();
  await verificar2FA({ headers: { cookie: cookieDesafio }, body: { codigo: backup1 }, secure: true }, resVerif, e => { throw e; });
  assert.equal(resVerif.body.metodo, 'backup');
  assert.equal(resVerif.body.codigosRestantes, 7);
  const cookieSessaoEmitido = resVerif.headers['Set-Cookie'].find(c => c.startsWith(COOKIE_SESSAO + '='));
  assert.match(cookieSessaoEmitido, /HttpOnly.*SameSite=Lax.*Secure/);
  assert.ok(lerCookie(cookieSessaoEmitido.split(';')[0], COOKIE_SESSAO));

  let erroReusoBackup = null;
  await verificar2FA({ headers: { cookie: cookieDesafio }, body: { codigo: backup1 }, secure: true }, criarRes(), e => { erroReusoBackup = e; });
  assert.equal(erroReusoBackup?.status, 401);
  assert.equal(erroReusoBackup?.codigo, 'INVALID_MFA_CODE');

  // 7) Desativação com senha errada recusa; com senha certa desativa e audita MFA_DISABLED
  let erroDesativar = null;
  await desativar2FA({ ...reqGestor, body: { senha: 'errada' } }, criarRes(), e => { erroDesativar = e; });
  assert.equal(erroDesativar?.status, 401);

  const resDesativar = criarRes();
  await desativar2FA({ ...reqGestor, body: { senha: SENHA } }, resDesativar, e => { throw e; });
  assert.equal(resDesativar.body.ativo, false);
  assert.equal(tabelaUserMfa.has('u-gestor'), false);
  assert.equal(auditados.at(-1).acao, 'MFA_DISABLED');
});

test('Consumo atômico sob concorrência simultânea: apenas 1 requisição conclui login com o mesmo TOTP ou código de recuperação', async () => {
  tabelaUserMfa.clear();
  erroConsultaMfa = null;

  const init = await mfa.iniciarAtivacaoMfa({ id: 'u-gestor', email: 'gestor@ex.com' });
  const seg = init.segredoManual.replace(/\s+/g, '');
  const { codigosRecuperacao } = await mfa.ativarMfa({ id: 'u-gestor', codigo: gerarCodigoTotp(seg, passoAtualTotp()) });
  const { cookie } = await mfa.iniciarDesafioMfa({ id: 'u-gestor', nome: 'Juliana Ribeiro', email: 'gestor@ex.com', perfil: 'gestor', predios: [] });
  const par = cookie.split(';')[0];

  // Concorrência TOTP: duas requisições simultâneas com o mesmo código válido (+30 s)
  const agoraTotp = Date.now() + 30000;
  const codigoMesmoTotp = gerarCodigoTotp(seg, passoAtualTotp(agoraTotp));
  const resTotp = await Promise.allSettled([
    mfa.verificarDesafioMfa({ cookieHeader: par, codigo: codigoMesmoTotp, agoraMs: agoraTotp }),
    mfa.verificarDesafioMfa({ cookieHeader: par, codigo: codigoMesmoTotp, agoraMs: agoraTotp }),
  ]);
  const sucessosTotp = resTotp.filter(r => r.status === 'fulfilled');
  const falhasTotp = resTotp.filter(r => r.status === 'rejected');
  assert.equal(sucessosTotp.length, 1, 'exatamente uma requisição TOTP concorrente pode concluir o login');
  assert.equal(falhasTotp.length, 1);
  assert.equal(falhasTotp[0].reason.status, 401);
  assert.equal(falhasTotp[0].reason.codigo, 'MFA_REPLAY');

  // Concorrência código de recuperação: duas requisições simultâneas com o mesmo código de backup
  const backupSimultaneo = codigosRecuperacao[0];
  const resBackup = await Promise.allSettled([
    mfa.verificarDesafioMfa({ cookieHeader: par, codigo: backupSimultaneo, agoraMs: agoraTotp }),
    mfa.verificarDesafioMfa({ cookieHeader: par, codigo: backupSimultaneo, agoraMs: agoraTotp }),
  ]);
  const sucessosBackup = resBackup.filter(r => r.status === 'fulfilled');
  const falhasBackup = resBackup.filter(r => r.status === 'rejected');
  assert.equal(sucessosBackup.length, 1, 'exatamente uma requisição concorrente pode consumir o código de recuperação');
  assert.equal(sucessosBackup[0].value.codigosRestantes, 7);
  assert.equal(falhasBackup.length, 1);
  assert.equal(falhasBackup[0].reason.status, 401);
  assert.equal(falhasBackup[0].reason.codigo, 'INVALID_MFA_CODE');
});

test('Login com Google + 2FA ativo retém ecofluxo_sessao até confirmação da 2ª etapa e fail-closed em erro do Supabase', async () => {
  tabelaUserMfa.clear();
  auditados.length = 0;
  erroConsultaMfa = null;

  const init = await mfa.iniciarAtivacaoMfa({ id: 'u-gestor', email: 'gestor@ex.com' });
  const seg = init.segredoManual.replace(/\s+/g, '');
  await mfa.ativarMfa({ id: 'u-gestor', codigo: gerarCodigoTotp(seg, passoAtualTotp()) });

  resultadoGoogleMock = {
    token: 'jwt-nao-deve-ser-emitido',
    maxAgeS: 28800,
    sessao: { id: 'u-gestor', nome: 'Juliana Ribeiro', email: 'gestor@ex.com', perfil: 'gestor', predios: [] },
    destinoFinal: '/alertas',
  };

  // 1) Callback Google com 2FA ativo -> NÃO emite ecofluxo_sessao, emite ecofluxo_mfa_pendente e redireciona para /login?etapa=2fa
  const resGoogleMfa = criarRes();
  await callbackLoginGoogle({ query: { code: 'ok', state: 'st' }, headers: {}, secure: true }, resGoogleMfa);
  assert.equal(resGoogleMfa.redirectStatus, 302);
  assert.equal(resGoogleMfa.redirectUrl, '/login?etapa=2fa&volta=%2Falertas');
  const cookiesGoogle = Array.isArray(resGoogleMfa.headers['Set-Cookie']) ? resGoogleMfa.headers['Set-Cookie'] : [String(resGoogleMfa.headers['Set-Cookie'])];
  assert.ok(cookiesGoogle.some(c => c.startsWith('ecofluxo_oauth_google=') && c.includes('Max-Age=0')));
  assert.ok(cookiesGoogle.some(c => c.startsWith('ecofluxo_mfa_pendente=')));
  assert.ok(!cookiesGoogle.some(c => c.startsWith(COOKIE_SESSAO + '=')), 'Google OAuth não pode emitir ecofluxo_sessao antes do 2FA');
  assert.equal(auditados.at(-1).acao, 'LOGIN_GOOGLE');
  assert.equal(auditados.at(-1).resultado, 'MFA_REQUIRED');

  // Confirma a 2ª etapa do desafio emitido pelo callback do Google
  const cookieDesafioGoogle = cookiesGoogle.find(c => c.startsWith('ecofluxo_mfa_pendente=')).split(';')[0];
  const agora2 = Date.now() + 30000;
  const okGoogle2FA = await mfa.verificarDesafioMfa({
    cookieHeader: cookieDesafioGoogle,
    codigo: gerarCodigoTotp(seg, passoAtualTotp(agora2)),
    agoraMs: agora2,
  });
  assert.equal(okGoogle2FA.metodo, 'totp');
  assert.equal((await auth.sessaoDoPedido({ headers: { cookie: COOKIE_SESSAO + '=' + okGoogle2FA.token } }))?.id, 'u-gestor');

  // 2) Fail-closed na consulta ao Supabase (login por senha -> 503 sem sessão)
  erroConsultaMfa = { message: 'connection timeout' };
  let erroSenha = null;
  const resFalhaSenha = criarRes();
  await entrarNaPlataforma({ body: { email: 'gestor@ex.com', senha: SENHA }, headers: {}, secure: true }, resFalhaSenha, e => { erroSenha = e; });
  assert.equal(erroSenha?.status, 503);
  assert.equal(erroSenha?.codigo, 'MFA_CHECK_FAILED');
  assert.equal(resFalhaSenha.headers['Set-Cookie'], undefined, 'não pode emitir sessão quando consulta 2FA falha');
  assert.equal(auditados.at(-1).acao, 'LOGIN');
  assert.equal(auditados.at(-1).resultado, 'MFA_CHECK_FAILED');

  // 3) Fail-closed na consulta ao Supabase (login com Google -> redireciona mfa-indisponivel sem sessão)
  const resFalhaGoogle = criarRes();
  await callbackLoginGoogle({ query: { code: 'ok', state: 'st' }, headers: {}, secure: true }, resFalhaGoogle);
  assert.equal(resFalhaGoogle.redirectStatus, 302);
  assert.equal(resFalhaGoogle.redirectUrl, '/login?erro=mfa-indisponivel');
  assert.doesNotMatch(String(resFalhaGoogle.headers['Set-Cookie']), /ecofluxo_sessao=/);
  assert.equal(auditados.at(-1).acao, 'LOGIN_GOOGLE');
  assert.equal(auditados.at(-1).resultado, 'MFA_CHECK_FAILED');

  erroConsultaMfa = null;
});

test('Chave MFA obrigatória em produção (fail-fast) e bloqueio após 5 falhas no desafio 2FA', async () => {
  erroConsultaMfa = null;
  assert.throws(() => mfa.resolverChaveCriptoMfa('', 'production'), /obrigatória em produção/);
  assert.throws(() => mfa.resolverChaveCriptoMfa('TROQUE_POR_UMA_CHAVE_MFA_DE_32_CARACTERES', 'production'), /obrigatória em produção/);
  assert.equal(mfa.resolverChaveCriptoMfa(CHAVE_MFA, 'production'), CHAVE_MFA);

  const init = await mfa.iniciarAtivacaoMfa({ id: 'u-tecnico', email: 'tecnico@ex.com' });
  const seg = init.segredoManual.replace(/\s+/g, '');
  await mfa.ativarMfa({ id: 'u-tecnico', codigo: gerarCodigoTotp(seg, passoAtualTotp()) });
  const { cookie } = await mfa.iniciarDesafioMfa({ id: 'u-tecnico', nome: 'Carlos Lima', email: 'tecnico@ex.com', perfil: 'tecnico', predios: [] });
  const par = cookie.split(';')[0];

  for (let i = 0; i < 5; i++) {
    await assert.rejects(mfa.verificarDesafioMfa({ cookieHeader: par, codigo: '000000' }), e => e.status === 401 && e.codigo === 'INVALID_MFA_CODE');
  }
  await assert.rejects(
    mfa.verificarDesafioMfa({ cookieHeader: par, codigo: gerarCodigoTotp(seg, passoAtualTotp(Date.now() + 30000)), agoraMs: Date.now() + 30000 }),
    e => e.status === 429 && e.codigo === 'MFA_LOCKED',
  );
});
