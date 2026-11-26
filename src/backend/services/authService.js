// Login, sessão e recuperação de senha da plataforma (RF01 / RNF06).
// - A senha é conferida pelo Supabase Auth (auth.users guarda só o hash bcrypt).
// - O perfil vem de public.profiles.
// - A sessão é um JWT HS256 (models/sessao.js) num cookie HttpOnly, conferido em toda chamada da API.
// - Bloqueio por e-mail depois de erros seguidos; o limite por IP fica no express-rate-limit (rotas).
// - Todo acesso relevante vai para public.audit_logs (services/auditoriaService.js).
import { randomBytes, randomUUID } from 'node:crypto';
import { createClient } from '@supabase/supabase-js';
import { config, preenchido } from '../config/index.js';
import { exigirBanco, verificar } from '../database/supabase.js';
import { COOKIE_SESSAO, assinarToken, esquemaLogin, esquemaRecuperar, esquemaRedefinir, lerCookie, lerToken, perfilDoPapel } from '../models/sessao.js';

export const MENSAGEM_FALHA = 'E-mail ou senha incorretos.';
export const MENSAGEM_RECUPERACAO = 'Se o e-mail estiver cadastrado, você vai receber um link para criar uma nova senha. Confira também a caixa de spam.';
const MAX_TENTATIVAS = 5;              // erros seguidos por e-mail antes da pausa
const PAUSA_TENTATIVAS_MS = 15 * 60000;

// Segredo da assinatura. Sem SESSAO_SEGREDO no .env, vale só até o servidor reiniciar.
const segredo = preenchido(config.sessao.segredo) && config.sessao.segredo.length >= 32
  ? config.sessao.segredo
  : (console.warn('[sessão] SESSAO_SEGREDO ausente ou curto no .env: usando um segredo temporário (as sessões caem quando o servidor reiniciar).'), randomBytes(32).toString('hex'));

export const duracaoS = () => config.sessao.horas * 3600;
const revogadas = new Map();        // jti -> expiração: sessões encerradas pelo botão Sair
const revogadasAntes = new Map();   // id do usuário -> instante: sessões anteriores à troca de senha
const tentativas = new Map();       // e-mail -> { n, ate }

function limpar(agora = Date.now()) {
  for (const [k, exp] of revogadas) if (exp <= agora) revogadas.delete(k);
  for (const [k, t] of tentativas) if (t.ate <= agora) tentativas.delete(k);
  for (const [k, ms] of revogadasAntes) if (ms + duracaoS() * 1000 <= agora) revogadasAntes.delete(k);
}
setInterval(limpar, 10 * 60000).unref();

const falha = (mensagem, status, codigo) => Object.assign(new Error(mensagem), { status, codigo });
const clienteDescartavel = () => createClient(config.supabase.url, config.supabase.chaveServico, { auth: { persistSession: false, autoRefreshToken: false } });

/** Valida o corpo com zod; erro 400 com a primeira mensagem. */
function validar(esquema, corpo) {
  const r = esquema.safeParse(corpo ?? {});
  if (!r.success) throw falha(r.error.issues[0]?.message && !/^Invalid|expected/i.test(r.error.issues[0].message) ? r.error.issues[0].message : 'Dados inválidos. Confira os campos e tente de novo.', 400, 'INVALID_INPUT');
  return r.data;
}

/** Bloqueio temporário depois de várias senhas erradas para o mesmo e-mail. */
function conferirTentativas(email, agora = Date.now()) {
  const t = tentativas.get(email);
  if (t && t.n >= MAX_TENTATIVAS && t.ate > agora) throw falha('Muitas tentativas. Aguarde alguns minutos e tente de novo.', 429, 'LOCKED');
}
function registrarErro(email, agora = Date.now()) {
  const t = tentativas.get(email);
  const atual = t && t.ate > agora ? t : { n: 0, ate: agora + PAUSA_TENTATIVAS_MS };
  atual.n++;
  tentativas.set(email, atual);
}

/** Confere a senha no Supabase Auth e devolve o usuário do Auth, ou null se não conferir. */
async function conferirSenha(email, senha) {
  exigirBanco();
  // Cliente descartável: o login troca a credencial do cliente, e o cliente principal precisa
  // continuar com a chave de serviço.
  const cliente = clienteDescartavel();
  const { data, error } = await cliente.auth.signInWithPassword({ email, password: senha });
  if (error || !data?.user) {
    if (error && error.status && error.status >= 500) throw falha('O serviço de login não respondeu. Tente de novo em instantes.', 503, 'AUTH_UNAVAILABLE');
    return null;
  }
  // A plataforma usa a própria sessão; a do Supabase Auth é encerrada logo em seguida.
  cliente.auth.signOut({ scope: 'local' }).catch(() => {});
  return data.user;
}

/**
 * Login com e-mail e senha.
 * @returns {Promise<{ token: string, maxAgeS: number, sessao: object }>}
 */
export async function entrar(corpo) {
  const { email, senha } = validar(esquemaLogin, corpo);
  conferirTentativas(email);
  const usuarioAuth = await conferirSenha(email, senha);
  if (!usuarioAuth) { registrarErro(email); throw falha(MENSAGEM_FALHA, 401, 'INVALID_CREDENTIALS'); }
  const id = usuarioAuth.id;

  const perfil = verificar(await exigirBanco().from('profiles').select('id, full_name, email, role').eq('id', id).maybeSingle(), 'Buscar perfil');
  const p = perfil && perfilDoPapel(perfil.role);
  if (!p) throw Object.assign(falha('Sua conta não tem um perfil de acesso à plataforma. Fale com o administrador.', 403, 'NO_PROFILE'), { usuarioId: null });
  tentativas.delete(email);

  // Prédios sob responsabilidade (técnico): app_metadata do Supabase Auth, que só o servidor altera.
  const predios = Array.isArray(usuarioAuth.app_metadata?.predios) ? usuarioAuth.app_metadata.predios.filter(x => typeof x === 'string').slice(0, 50) : [];
  const sessao = { sid: randomUUID(), id, nome: perfil.full_name, email: perfil.email ?? email, perfil: p, predios };
  const token = await assinarToken(sessao, segredo, duracaoS());
  return { token, maxAgeS: duracaoS(), sessao: { ...sessao, exp: Date.now() + duracaoS() * 1000 } };
}

/** Sessão válida do pedido (JWT conferido, não encerrado e posterior à última troca de senha), ou null. */
export async function sessaoDoPedido(req) {
  const dados = await lerToken(lerCookie(req.headers.cookie, COOKIE_SESSAO), segredo);
  if (!dados || revogadas.has(dados.sid)) return null;
  const corte = revogadasAntes.get(dados.id);
  if (corte && dados.iat < corte) return null;
  return dados;
}

/** Encerra a sessão: o mesmo cookie deixa de valer, mesmo que alguém o tenha copiado. */
export function encerrar(sessao) {
  if (sessao?.sid) revogadas.set(sessao.sid, sessao.exp);
}

/**
 * Pedido de recuperação de senha. A resposta é sempre a mesma, exista o e-mail ou não, para não
 * revelar quem tem conta. O Supabase envia o e-mail com o link para PAINEL_URL/redefinir-senha.
 */
export async function recuperarSenha(corpo) {
  const { email } = validar(esquemaRecuperar, corpo);
  exigirBanco();
  const { error } = await clienteDescartavel().auth.resetPasswordForEmail(email, { redirectTo: config.painelUrl + '/redefinir-senha' });
  if (error) console.warn('[senha] recuperação não enviada (' + (error.status ?? '?') + '): ' + error.message);
  return { email };
}

/**
 * Nova senha a partir do link do e-mail. O token do link é conferido pelo Supabase Auth e precisa
 * ser de recuperação. Depois da troca, todas as sessões abertas desse usuário deixam de valer.
 */
export async function redefinirSenha(corpo) {
  const { token, senha } = validar(esquemaRedefinir, corpo);
  const sb = exigirBanco();
  const { data, error } = await sb.auth.getUser(token);
  const invalido = () => falha('Este link de redefinição é inválido ou expirou. Peça um novo link.', 400, 'INVALID_TOKEN');
  if (error || !data?.user) throw invalido();
  let metodo = null;
  try { metodo = JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString('utf8')).amr?.some?.(a => a.method === 'recovery' || a.method === 'otp'); } catch { /* token ilegível */ }
  if (!metodo) throw invalido();
  const { error: e2 } = await sb.auth.admin.updateUserById(data.user.id, { password: senha });
  if (e2) throw falha(/weak|pwned|leaked/i.test(e2.message) ? 'Essa senha é fraca ou já apareceu em vazamentos. Escolha outra.' : 'Não foi possível trocar a senha agora. Tente de novo.', /weak|pwned|leaked/i.test(e2.message) ? 400 : 502, 'RESET_FAILED');
  revogadasAntes.set(data.user.id, Date.now());
  return { usuarioId: data.user.id };
}
