// Serviço de Verificação em 2 Etapas (2FA / MFA via TOTP + códigos de recuperação, RF01 / RNF06).
// - Segredo TOTP cifrado em repouso (AES-256-GCM) em public.user_mfa (RLS exclusivo service_role).
// - Cookie temporário ecofluxo_mfa_pendente (HttpOnly, 5 min) impede acesso às rotas protegidas
//   antes da conclusão da 2ª etapa (tanto no login por senha quanto no login com Google).
// - Política fail-closed: qualquer falha ao consultar o estado 2FA no Supabase retorna erro
//   temporário (HTTP 503) sem emitir sessão.
// - Consumo atômico no PostgreSQL (consumir_totp_mfa e consumir_backup_mfa) impede uso simultâneo
//   do mesmo código TOTP ou código de recuperação sob requisições concorrentes.
import { createHash } from 'node:crypto';
import { SignJWT, jwtVerify } from 'jose';
import { config, preenchido } from '../config/index.js';
import { exigirBanco, supabase } from '../database/supabase.js';
import { lerCookie } from '../models/sessao.js';
import {
  cifrarSegredo,
  decifrarSegredo,
  formatarSegredoManual,
  gerarCodigosRecuperacao,
  gerarSegredoTotp,
  localizarCodigoBackup,
  montarUriOtpAuth,
  verificarCodigoTotp,
} from '../models/totp.js';
import { gerarQrSvgDataUrl } from '../models/qrCode.js';
import { conferirSenhaUsuario, emitirSessao } from './authService.js';

export const COOKIE_MFA_PENDENTE = 'ecofluxo_mfa_pendente';
const MFA_EMISSOR = 'ecofluxo-mfa';
const MFA_TTL_S = 300; // 5 minutos para concluir a 2ª etapa
const MAX_FALHAS_MFA = 5;
const PAUSA_MFA_MS = 15 * 60000;
const MAX_CHAVES = 10000;

const falhasMfa = new Map(); // userId -> { n, ate }
let avisouChaveDev = false;

const falhaMfa = (mensagem, status, codigo, extras = {}) =>
  Object.assign(new Error(mensagem), { status, codigo, ...extras });

function limparFalhas(agora = Date.now()) {
  for (const [k, t] of falhasMfa) if (t.ate <= agora) falhasMfa.delete(k);
}
setInterval(limparFalhas, 10 * 60000).unref();

function conferirTentativasMfa(userId, agora = Date.now()) {
  const t = falhasMfa.get(userId);
  if (t && t.n >= MAX_FALHAS_MFA && t.ate > agora) {
    throw falhaMfa('Muitas tentativas incorretas de código 2FA. Aguarde alguns minutos e tente novamente.', 429, 'MFA_LOCKED', { usuarioId: userId });
  }
}

function registrarFalhaMfa(userId, agora = Date.now()) {
  if (!falhasMfa.has(userId) && falhasMfa.size >= MAX_CHAVES) {
    limparFalhas(agora);
    if (falhasMfa.size >= MAX_CHAVES) falhasMfa.delete(falhasMfa.keys().next().value);
  }
  const t = falhasMfa.get(userId);
  const atual = t && t.ate > agora ? t : { n: 0, ate: agora + PAUSA_MFA_MS };
  atual.n++;
  falhasMfa.set(userId, atual);
}

/** Chave AES-256-GCM para cifrar segredos TOTP em public.user_mfa (obrigatória em produção). */
export function resolverChaveCriptoMfa(valor = config.mfa?.chaveCripto, ambiente = process.env.NODE_ENV) {
  if (preenchido(valor) && valor.length >= 32) return valor;
  if (ambiente === 'production') {
    throw falhaMfa('MFA_CHAVE_CRIPTO obrigatória em produção (mínimo de 32 caracteres, sem valor de exemplo).', 503, 'MFA_NOT_CONFIGURED');
  }
  if (!avisouChaveDev) {
    avisouChaveDev = true;
    console.warn('[2fa] MFA_CHAVE_CRIPTO ausente ou curta no .env: usando chave derivada de desenvolvimento.');
  }
  return 'dev-mfa:' + (config.sessao?.segredo || 'ecofluxo-dev-key');
}

function chaveCookieMfa() {
  return new Uint8Array(
    createHash('sha256')
      .update('ecofluxo-mfa-cookie:' + (config.mfa?.chaveCripto || config.sessao?.segredo || 'dev'))
      .digest(),
  );
}

/** Cabeçalho Set-Cookie do desafio 2FA temporário (5 min; maxAgeS = 0 apaga). */
export function cookieMfaPendente(valor, maxAgeS, seguro) {
  return COOKIE_MFA_PENDENTE + '=' + encodeURIComponent(valor)
    + '; Path=/api/auth/2fa; HttpOnly; SameSite=Lax; Max-Age=' + Math.max(0, Math.floor(maxAgeS))
    + (seguro ? '; Secure' : '');
}

const tabelaAusente = error => error?.code === '42P01' || error?.code === 'PGRST205';

/**
 * Verifica se o usuário tem 2FA ativo em public.user_mfa (política fail-closed, RNF06).
 * Se o Supabase retornar erro ou estiver indisponível, lança erro temporário HTTP 503 sem emitir sessão.
 */
export async function mfaAtivoParaUsuario(userId) {
  if (!userId) return false;
  if (!supabase) {
    throw falhaMfa(
      'Não foi possível verificar o estado da verificação em 2 etapas no momento. Tente novamente em instantes.',
      503,
      'MFA_CHECK_FAILED',
      { usuarioId: userId, erroTela: 'mfa-indisponivel' },
    );
  }
  const { data, error } = await supabase.from('user_mfa').select('enabled').eq('user_id', userId).maybeSingle();
  if (error) {
    if (tabelaAusente(error)) console.warn('[2fa] tabela public.user_mfa ausente (execute database/migracao-mfa-2fa.sql).');
    else console.warn('[2fa] erro ao consultar user_mfa: ' + error.message);
    throw falhaMfa(
      'Não foi possível verificar o estado da verificação em 2 etapas no momento. Tente novamente em instantes.',
      503,
      'MFA_CHECK_FAILED',
      { usuarioId: userId, erroTela: 'mfa-indisponivel' },
    );
  }
  return data?.enabled === true;
}

/**
 * Emite cookie temporário HttpOnly de desafio 2FA (purpose: 'mfa_challenge', 5 min) sem conceder ecofluxo_sessao.
 * Usado tanto no login com e-mail/senha quanto no callback do login com Google (#205).
 */
export async function iniciarDesafioMfa(sessao, { amr = 'password', seguro = false } = {}) {
  const tokenDesafio = await new SignJWT({
    purpose: 'mfa_challenge',
    amr,
    nome: sessao.nome,
    email: sessao.email,
    perfil: sessao.perfil,
    predios: Array.isArray(sessao.predios) ? sessao.predios : [],
  })
    .setProtectedHeader({ alg: 'HS256', typ: 'JWT' })
    .setSubject(sessao.id)
    .setIssuer(MFA_EMISSOR)
    .setIssuedAt()
    .setExpirationTime(Math.floor(Date.now() / 1000) + MFA_TTL_S)
    .sign(chaveCookieMfa());

  return { cookie: cookieMfaPendente(tokenDesafio, MFA_TTL_S, seguro), tokenDesafio };
}

/** Retorna estado atual do 2FA para a conta autenticada. */
export async function obterStatusMfa(userId) {
  const sb = exigirBanco();
  const { data, error } = await sb.from('user_mfa').select('enabled, backup_hashes, updated_at').eq('user_id', userId).maybeSingle();
  if (error) {
    if (tabelaAusente(error)) return { ativo: false, codigosRestantes: 0, atualizadoEm: null, migracaoPendente: true };
    throw falhaMfa('Não foi possível consultar o status da verificação em 2 etapas.', 502, 'MFA_QUERY_FAILED');
  }
  const ativo = data?.enabled === true;
  return {
    ativo,
    codigosRestantes: ativo && Array.isArray(data.backup_hashes) ? data.backup_hashes.length : 0,
    atualizadoEm: data?.updated_at ?? null,
  };
}

/** Inicia o cadastro de 2FA: gera segredo TOTP, salva cifrado (enabled = false) e devolve QR Code SVG. */
export async function iniciarAtivacaoMfa({ id, email }) {
  const sb = exigirBanco();
  const chave = resolverChaveCriptoMfa();
  const { data: atual, error: e1 } = await sb.from('user_mfa').select('enabled').eq('user_id', id).maybeSingle();
  if (e1) throw falhaMfa(tabelaAusente(e1) ? 'Execute database/migracao-mfa-2fa.sql no Supabase antes de ativar o 2FA.' : 'Erro ao consultar configuração 2FA.', 502, 'MFA_QUERY_FAILED');
  if (atual?.enabled) throw falhaMfa('A verificação em 2 etapas já está ativa nesta conta.', 409, 'MFA_ALREADY_ENABLED');

  const segredoBase32 = gerarSegredoTotp();
  const totpSecretEnc = cifrarSegredo(segredoBase32, chave);
  const agoraIso = new Date().toISOString();
  const { error: e2 } = await sb.from('user_mfa').upsert({
    user_id: id,
    totp_secret_enc: totpSecretEnc,
    backup_hashes: [],
    enabled: false,
    last_totp_step: null,
    updated_at: agoraIso,
  }, { onConflict: 'user_id' });
  if (e2) throw falhaMfa('Não foi possível iniciar a configuração do 2FA.', 502, 'MFA_SAVE_FAILED');

  const otpauthUrl = montarUriOtpAuth({ emissor: 'EcoFluxo', email, segredoBase32 });
  const qrSvgDataUrl = gerarQrSvgDataUrl(otpauthUrl);
  return {
    otpauthUrl,
    qrSvgDataUrl,
    segredoManual: formatarSegredoManual(segredoBase32),
  };
}

/** Confirma o 1º código TOTP de 6 dígitos, ativa o 2FA atomicamente e gera os 8 códigos de recuperação (exibidos 1 vez). */
export async function ativarMfa({ id, codigo, agoraMs = Date.now() }) {
  const sb = exigirBanco();
  const chave = resolverChaveCriptoMfa();
  const { data: row, error: e1 } = await sb.from('user_mfa').select('totp_secret_enc, enabled, last_totp_step').eq('user_id', id).maybeSingle();
  if (e1 || !row) throw falhaMfa('Inicie a configuração do 2FA antes de confirmar o código.', 400, 'MFA_NOT_STARTED');
  if (row.enabled) throw falhaMfa('A verificação em 2 etapas já está ativa nesta conta.', 409, 'MFA_ALREADY_ENABLED');

  let segredoBase32;
  try { segredoBase32 = decifrarSegredo(row.totp_secret_enc, chave); } catch { throw falhaMfa('Não foi possível validar o segredo 2FA. Reinicie a configuração.', 500, 'MFA_DECRYPT_FAILED'); }

  const ver = verificarCodigoTotp(segredoBase32, codigo, { agoraMs, ultimoPasso: row.last_totp_step });
  if (!ver.valido) {
    throw falhaMfa('Código inválido. Confira os 6 dígitos no aplicativo autenticador e tente novamente.', 400, ver.motivo === 'REPLAY' ? 'MFA_REPLAY' : 'INVALID_MFA_CODE');
  }

  const { planos, hashes } = gerarCodigosRecuperacao(8);
  const { data: ativado, error: e2 } = await sb.from('user_mfa').update({
    enabled: true,
    backup_hashes: hashes,
    last_totp_step: ver.passo,
    updated_at: new Date(agoraMs).toISOString(),
  }).eq('user_id', id).eq('enabled', false).select('user_id');
  if (e2) throw falhaMfa('Não foi possível ativar o 2FA agora.', 502, 'MFA_SAVE_FAILED');
  if (Array.isArray(ativado) && ativado.length === 0) {
    throw falhaMfa('A verificação em 2 etapas já está ativa nesta conta.', 409, 'MFA_ALREADY_ENABLED');
  }

  return { ativo: true, codigosRecuperacao: planos };
}

/** Desativa o 2FA exigindo confirmação com código TOTP atual (consumido atomicamente) OU senha atual da conta. */
export async function desativarMfa({ id, email, codigo, senha, agoraMs = Date.now() }) {
  const sb = exigirBanco();
  const chave = resolverChaveCriptoMfa();
  const { data: row, error: e1 } = await sb.from('user_mfa').select('totp_secret_enc, enabled, last_totp_step').eq('user_id', id).maybeSingle();
  if (e1) throw falhaMfa('Não foi possível consultar a configuração 2FA no momento. Tente novamente em instantes.', 503, 'MFA_CHECK_FAILED');
  if (!row || !row.enabled) throw falhaMfa('A verificação em 2 etapas não está ativa nesta conta.', 400, 'MFA_NOT_ENABLED');

  let confirmado = false;
  if (typeof codigo === 'string' && codigo.trim()) {
    const segredoBase32 = decifrarSegredo(row.totp_secret_enc, chave);
    const ver = verificarCodigoTotp(segredoBase32, codigo, { agoraMs, ultimoPasso: row.last_totp_step });
    if (ver.valido) {
      const { data: consumido, error: eConsumo } = await sb.rpc('consumir_totp_mfa', {
        p_user_id: id,
        p_passo: ver.passo,
        p_atualizado_em: new Date(agoraMs).toISOString(),
      });
      if (eConsumo) throw falhaMfa('Não foi possível confirmar o código 2FA no momento. Tente novamente em instantes.', 503, 'MFA_SAVE_FAILED');
      if (consumido === true) confirmado = true;
    }
  } else if (typeof senha === 'string' && senha.length > 0) {
    const usuarioAuth = await conferirSenhaUsuario(email, senha);
    if (usuarioAuth && usuarioAuth.id === id) confirmado = true;
  }

  if (!confirmado) {
    throw falhaMfa('Confirme com um código 2FA válido ou com a sua senha atual para desativar.', 401, 'INVALID_CONFIRMATION');
  }

  const { error: e2 } = await sb.from('user_mfa').delete().eq('user_id', id);
  if (e2) throw falhaMfa('Não foi possível desativar o 2FA agora.', 502, 'MFA_DELETE_FAILED');
  falhasMfa.delete(id);
  return { ativo: false };
}

/**
 * Conclui a 2ª etapa do login (POST /api/auth/2fa/verificar):
 * valida ecofluxo_mfa_pendente, consome atomicamente o TOTP (consumir_totp_mfa) ou o código de
 * recuperação de uso único (consumir_backup_mfa) no PostgreSQL, e somente então emite ecofluxo_sessao.
 */
export async function verificarDesafioMfa({ cookieHeader = '', codigo, agoraMs = Date.now() }) {
  const bruto = lerCookie(cookieHeader, COOKIE_MFA_PENDENTE);
  if (!bruto) throw falhaMfa('Sessão de verificação expirada. Faça login novamente.', 401, 'INVALID_CHALLENGE');

  let payload;
  try {
    ({ payload } = await jwtVerify(bruto, chaveCookieMfa(), { issuer: MFA_EMISSOR, algorithms: ['HS256'] }));
  } catch {
    throw falhaMfa('Sessão de verificação expirada. Faça login novamente.', 401, 'INVALID_CHALLENGE');
  }
  if (payload.purpose !== 'mfa_challenge' || !payload.sub || !payload.perfil) {
    throw falhaMfa('Desafio de verificação inválido. Faça login novamente.', 401, 'INVALID_CHALLENGE');
  }

  const userId = String(payload.sub);
  conferirTentativasMfa(userId, agoraMs);

  const sb = exigirBanco();
  const chave = resolverChaveCriptoMfa();
  const { data: row, error: e1 } = await sb.from('user_mfa').select('totp_secret_enc, backup_hashes, enabled, last_totp_step').eq('user_id', userId).maybeSingle();
  if (e1) {
    console.warn('[2fa] erro ao consultar user_mfa no desafio: ' + e1.message);
    throw falhaMfa('Não foi possível verificar o código 2FA no momento. Tente novamente em instantes.', 503, 'MFA_CHECK_FAILED', { usuarioId: userId });
  }
  if (!row || !row.enabled) throw falhaMfa('Configuração 2FA não encontrada. Faça login novamente.', 401, 'INVALID_CHALLENGE', { usuarioId: userId });

  const entrada = String(codigo ?? '').trim();
  if (!entrada || entrada.length > 64) {
    registrarFalhaMfa(userId, agoraMs);
    throw falhaMfa('Informe o código de 6 dígitos ou um código de recuperação.', 400, 'INVALID_MFA_CODE', { usuarioId: userId });
  }

  let segredoBase32;
  try { segredoBase32 = decifrarSegredo(row.totp_secret_enc, chave); } catch { throw falhaMfa('Falha interna ao validar 2FA.', 500, 'MFA_DECRYPT_FAILED', { usuarioId: userId }); }

  const agoraIso = new Date(agoraMs).toISOString();

  // 1) Tenta TOTP de 6 dígitos com consumo atômico no banco (impede replay concorrente)
  const verTotp = verificarCodigoTotp(segredoBase32, entrada, { agoraMs, ultimoPasso: row.last_totp_step });
  let metodo = null;
  let codigosRestantes = Array.isArray(row.backup_hashes) ? row.backup_hashes.length : 0;

  if (verTotp.valido) {
    const { data: consumidoTotp, error: e2 } = await sb.rpc('consumir_totp_mfa', {
      p_user_id: userId,
      p_passo: verTotp.passo,
      p_atualizado_em: agoraIso,
    });
    if (e2) {
      console.warn('[2fa] erro ao registrar consumo atômico de TOTP: ' + e2.message);
      throw falhaMfa('Não foi possível confirmar o código 2FA no momento. Tente novamente em instantes.', 503, 'MFA_SAVE_FAILED', { usuarioId: userId });
    }
    if (consumidoTotp !== true) {
      registrarFalhaMfa(userId, agoraMs);
      throw falhaMfa('Este código já foi utilizado. Aguarde o próximo código no aplicativo autenticador.', 401, 'MFA_REPLAY', { usuarioId: userId });
    }
    metodo = 'totp';
  } else if (verTotp.motivo === 'REPLAY') {
    registrarFalhaMfa(userId, agoraMs);
    throw falhaMfa('Este código já foi utilizado. Aguarde o próximo código no aplicativo autenticador.', 401, 'MFA_REPLAY', { usuarioId: userId });
  } else {
    // 2) Tenta código de recuperação de uso único com consumo atômico (SELECT ... FOR UPDATE)
    const hashesAtuais = Array.isArray(row.backup_hashes) ? row.backup_hashes : [];
    const idx = localizarCodigoBackup(entrada, hashesAtuais);
    if (idx < 0) {
      registrarFalhaMfa(userId, agoraMs);
      throw falhaMfa('Código de verificação inválido.', 401, 'INVALID_MFA_CODE', { usuarioId: userId });
    }
    const hashAlvo = hashesAtuais[idx];
    const { data: resBackup, error: e3 } = await sb.rpc('consumir_backup_mfa', {
      p_user_id: userId,
      p_hash: hashAlvo,
      p_atualizado_em: agoraIso,
    });
    if (e3) {
      console.warn('[2fa] erro ao registrar consumo atômico de código de recuperação: ' + e3.message);
      throw falhaMfa('Não foi possível validar o código de recuperação no momento. Tente novamente em instantes.', 503, 'MFA_SAVE_FAILED', { usuarioId: userId });
    }
    const linhaBackup = Array.isArray(resBackup) ? resBackup[0] : resBackup;
    if (!linhaBackup?.consumido) {
      registrarFalhaMfa(userId, agoraMs);
      throw falhaMfa('Código de verificação inválido ou já utilizado.', 401, 'INVALID_MFA_CODE', { usuarioId: userId });
    }
    metodo = 'backup';
    codigosRestantes = Number(linhaBackup.codigos_restantes ?? 0);
  }

  falhasMfa.delete(userId);
  const { token, maxAgeS, sessao } = await emitirSessao({
    id: userId,
    nome: String(payload.nome ?? ''),
    email: String(payload.email ?? ''),
    perfil: String(payload.perfil),
    predios: Array.isArray(payload.predios) ? payload.predios : [],
  });
  return { token, maxAgeS, sessao, metodo, codigosRestantes };
}
