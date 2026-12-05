// Login, sessão e recuperação de senha da plataforma (RF01 / RNF06).
// - A senha é conferida pelo Supabase Auth (auth.users guarda só o hash bcrypt).
// - O perfil vem de public.profiles.
// - A sessão é um JWT HS256 (models/sessao.js) num cookie HttpOnly, conferido em toda chamada da API.
// - Bloqueio por e-mail depois de erros seguidos; o limite por IP fica no express-rate-limit (rotas).
// - Todo acesso relevante vai para public.audit_logs (services/auditoriaService.js). As saídas,
//   trocas de senha (e uso único de link) e tentativas recentes de login gravadas lá também servem
//   para remontar revogações e bloqueios quando o servidor reinicia.
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { createClient } from '@supabase/supabase-js';
import { config, preenchido } from '../config/index.js';
import { exigirBanco, supabase, verificar } from '../database/supabase.js';
import { COOKIE_SESSAO, assinarToken, esquemaLogin, esquemaRecuperar, esquemaRedefinir, lerCookie, lerToken, perfilDoPapel } from '../models/sessao.js';

export const MENSAGEM_FALHA = 'E-mail ou senha incorretos.';
export const MENSAGEM_RECUPERACAO = 'Se o e-mail estiver cadastrado, você vai receber um link para criar uma nova senha. Confira também a caixa de spam.';
const MAX_TENTATIVAS = 5;              // erros seguidos por e-mail antes da pausa
const PAUSA_TENTATIVAS_MS = 15 * 60000;
const MAX_CHAVES = 10000;              // teto de cada mapa em memória (e-mails, sessões, links)
const VALIDADE_LINK_MS = 3600000;      // link de recuperação: 1 h, como no Supabase Auth

/**
 * Valida o segredo da sessão (RNF06): em produção (NODE_ENV=production), recusa subir sem
 * SESSAO_SEGREDO preenchido com pelo menos 32 caracteres (fail-fast). Fora de produção, gera
 * um segredo temporário em memória e registra aviso no log.
 */
export function resolverSegredoSessao(valor, ambiente = process.env.NODE_ENV) {
  if (preenchido(valor) && valor.length >= 32) return valor;
  if (ambiente === 'production') {
    throw new Error('[sessão] SESSAO_SEGREDO obrigatório em produção (mínimo de 32 caracteres, sem valor de exemplo).');
  }
  console.warn('[sessão] SESSAO_SEGREDO ausente ou curto no .env: usando um segredo temporário (as sessões caem quando o servidor reiniciar).');
  return randomBytes(32).toString('hex');
}

const segredo = resolverSegredoSessao(config.sessao.segredo);

export const duracaoS = () => config.sessao.horas * 3600;
export const hashDoEmail = email => createHash('sha256').update(String(email ?? '').trim().toLowerCase()).digest('hex');
export const hashDoToken = token => createHash('sha256').update(String(token ?? '')).digest('hex');

const revogadas = new Map();        // jti -> expiração: sessões encerradas pelo botão Sair
const revogadasAntes = new Map();   // id do usuário -> instante: sessões anteriores à troca de senha
const tentativas = new Map();       // sha256(e-mail) -> { n, ate }
const linksUsados = new Map();      // sha256(token de recuperação) -> expiração: cada link vale uma vez

function limpar(agora = Date.now()) {
  for (const [k, exp] of revogadas) if (exp <= agora) revogadas.delete(k);
  for (const [k, t] of tentativas) if (t.ate <= agora) tentativas.delete(k);
  for (const [k, ms] of revogadasAntes) if (ms + duracaoS() * 1000 < agora) revogadasAntes.delete(k);
  for (const [k, exp] of linksUsados) if (exp <= agora) linksUsados.delete(k);
}
setInterval(limpar, 10 * 60000).unref();

/** Grava no mapa sem passar do teto: primeiro limpa os vencidos; se ainda estiver cheio, sai o mais antigo. */
export function guardar(mapa, chave, valor) {
  if (!mapa.has(chave) && mapa.size >= MAX_CHAVES) {
    limpar();
    if (mapa.size >= MAX_CHAVES) mapa.delete(mapa.keys().next().value);
  }
  mapa.set(chave, valor);
}

function registrarErroPorChave(chaveEmail, agora = Date.now()) {
  const t = tentativas.get(chaveEmail);
  const atual = t && t.ate > agora ? t : { n: 0, ate: agora + PAUSA_TENTATIVAS_MS };
  atual.n++;
  guardar(tentativas, chaveEmail, atual);
}

/**
 * Remonta revogações e controles de abuso a partir de public.audit_logs: saídas (id da sessão),
 * trocas de senha (incluindo hash do link já consumido) e falhas/sucessos recentes de login
 * (bloqueio por força bruta). Chamado na partida do servidor para que reinícios não reabram
 * sessões encerradas, links já usados nem bloqueios ativos.
 * @returns {Promise<number>} eventos lidos
 */
export async function carregarRevogacoes(agora = Date.now()) {
  if (!supabase) return 0;
  const janelaMs = Math.max(duracaoS() * 1000, VALIDADE_LINK_MS, PAUSA_TENTATIVAS_MS);
  const desde = new Date(agora - janelaMs).toISOString();
  const { data, error } = await supabase.from('audit_logs')
    .select('user_id, action, result, details, created_at')
    .in('action', ['LOGOUT', 'PASSWORD_RESET', 'LOGIN'])
    .in('result', ['SUCCESS', 'INVALID_CREDENTIALS'])
    .gte('created_at', desde)
    .order('created_at', { ascending: true }).limit(MAX_CHAVES);
  if (error) { console.warn('[sessão] não carregou as revogações da auditoria: ' + error.message); return 0; }
  for (const l of data ?? []) {
    const sucesso = !l.result || l.result === 'SUCCESS';
    const em = new Date(l.created_at).getTime();
    if (l.action === 'LOGOUT' && sucesso && l.details?.sessao) {
      guardar(revogadas, String(l.details.sessao), Number(l.details.expira) || agora + duracaoS() * 1000);
    }
    if (l.action === 'PASSWORD_RESET' && sucesso) {
      if (l.user_id && Number.isFinite(em)) guardar(revogadasAntes, l.user_id, em);
      if (l.details?.link_hash) {
        const expLink = Number(l.details.link_expira) || (Number.isFinite(em) ? em + VALIDADE_LINK_MS : agora + VALIDADE_LINK_MS);
        if (expLink > agora) guardar(linksUsados, String(l.details.link_hash), expLink);
      }
    }
    if (l.action === 'LOGIN' && l.details?.email_hash) {
      const chaveEmail = String(l.details.email_hash);
      if (l.result === 'SUCCESS') {
        tentativas.delete(chaveEmail);
      } else if (l.result === 'INVALID_CREDENTIALS' && Number.isFinite(em) && em + PAUSA_TENTATIVAS_MS > agora) {
        registrarErroPorChave(chaveEmail, em);
      }
    }
  }
  limpar(agora);
  return data?.length ?? 0;
}

const falha = (mensagem, status, codigo) => Object.assign(new Error(mensagem), { status, codigo });
// flowType 'implicit': o link do e-mail volta com o token no # da URL, que RedefinirSenha.tsx lê.
const clienteDescartavel = () => createClient(config.supabase.url, config.supabase.chaveServico, { auth: { persistSession: false, autoRefreshToken: false, flowType: 'implicit' } });

/** Valida o corpo com zod; erro 400 com a primeira mensagem. */
function validar(esquema, corpo) {
  const r = esquema.safeParse(corpo ?? {});
  if (!r.success) throw falha(r.error.issues[0]?.message && !/^Invalid|expected/i.test(r.error.issues[0].message) ? r.error.issues[0].message : 'Dados inválidos. Confira os campos e tente de novo.', 400, 'INVALID_INPUT');
  return r.data;
}

/** Bloqueio temporário depois de várias senhas erradas para o mesmo e-mail. */
function conferirTentativas(email, agora = Date.now()) {
  const t = tentativas.get(hashDoEmail(email));
  if (t && t.n >= MAX_TENTATIVAS && t.ate > agora) throw falha('Muitas tentativas. Aguarde alguns minutos e tente de novo.', 429, 'LOCKED');
}
function registrarErro(email, agora = Date.now()) {
  registrarErroPorChave(hashDoEmail(email), agora);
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
  tentativas.delete(hashDoEmail(email));

  // Prédios sob responsabilidade (técnico): app_metadata do Supabase Auth, que só o servidor altera.
  const predios = Array.isArray(usuarioAuth.app_metadata?.predios) ? usuarioAuth.app_metadata.predios.filter(x => typeof x === 'string').slice(0, 50) : [];
  const sessao = { sid: randomUUID(), id, nome: perfil.full_name, email: perfil.email ?? email, perfil: p, predios };
  const token = await assinarToken(sessao, segredo, duracaoS());
  return { token, maxAgeS: duracaoS(), sessao: { ...sessao, exp: Date.now() + duracaoS() * 1000 } };
}

/**
 * Consulta o armazenamento compartilhado (public.audit_logs no Supabase) para detectar revogações
 * gravadas por outra instância (ex.: funções serverless concorrentes na Vercel).
 * Política fail-closed: se o banco retornar erro ao consultar revogações, recusa a sessão.
 */
async function revogadaNoArmazenamentoCompartilhado(dados) {
  if (!supabase) return false;
  const tbl = supabase.from('audit_logs');
  if (!tbl || typeof tbl.select !== 'function') return false;
  const q = tbl.select('user_id, action, result, details, created_at');
  if (
    !q || typeof q.eq !== 'function' || typeof q.in !== 'function'
    || typeof q.gte !== 'function' || typeof q.order !== 'function' || typeof q.limit !== 'function'
  ) {
    return false;
  }
  const desdeMs = Math.max(0, (Number.isFinite(dados.iat) ? dados.iat : Date.now() - duracaoS() * 1000) - 5000);
  const desdeIso = new Date(desdeMs).toISOString();
  try {
    const { data, error } = await q
      .eq('user_id', dados.id)
      .in('action', ['LOGOUT', 'PASSWORD_RESET'])
      .eq('result', 'SUCCESS')
      .gte('created_at', desdeIso)
      .order('created_at', { ascending: false })
      .limit(500);
    if (error) {
      console.warn('[sessão] falha ao consultar revogações compartilhadas em audit_logs: ' + error.message);
      return true; // fail-closed
    }
    for (const l of data ?? []) {
      if (l.user_id && String(l.user_id) !== String(dados.id)) continue;
      if (l.result && l.result !== 'SUCCESS') continue;
      if (l.action === 'LOGOUT' && l.details?.sessao && String(l.details.sessao) === String(dados.sid)) {
        guardar(revogadas, dados.sid, Number(l.details.expira) || dados.exp || Date.now() + duracaoS() * 1000);
        return true;
      }
      if (l.action === 'PASSWORD_RESET') {
        const em = new Date(l.created_at).getTime();
        if (Number.isFinite(em)) {
          const atual = revogadasAntes.get(dados.id) ?? 0;
          if (em > atual) guardar(revogadasAntes, dados.id, em);
          if (dados.iat < em) return true;
        }
      }
    }
    return false;
  } catch (err) {
    console.warn('[sessão] erro inesperado ao consultar revogações compartilhadas: ' + err.message);
    return true; // fail-closed
  }
}

/** Verifica no armazenamento compartilhado se um link de redefinição (link_hash) já foi usado em outra instância. */
async function linkUsadoNoArmazenamentoCompartilhado(hash, agora = Date.now()) {
  if (!supabase) return false;
  const tbl = supabase.from('audit_logs');
  if (!tbl || typeof tbl.select !== 'function') return false;
  const q = tbl.select('action, result, details, created_at');
  if (!q || typeof q.eq !== 'function' || typeof q.gte !== 'function' || typeof q.limit !== 'function') return false;
  const desdeIso = new Date(agora - VALIDADE_LINK_MS).toISOString();
  try {
    const { data, error } = await q
      .eq('action', 'PASSWORD_RESET')
      .eq('result', 'SUCCESS')
      .gte('created_at', desdeIso)
      .limit(500);
    if (error) {
      console.warn('[senha] falha ao consultar links usados em audit_logs: ' + error.message);
      return true; // fail-closed
    }
    for (const l of data ?? []) {
      if (l.action && l.action !== 'PASSWORD_RESET') continue;
      if (l.result && l.result !== 'SUCCESS') continue;
      if (l.details?.link_hash && String(l.details.link_hash) === hash) {
        guardar(linksUsados, hash, agora + VALIDADE_LINK_MS);
        return true;
      }
    }
    return false;
  } catch (err) {
    console.warn('[senha] erro inesperado ao consultar links usados: ' + err.message);
    return true; // fail-closed
  }
}

/** Sessão válida do pedido (JWT conferido, não encerrado e posterior à última troca de senha — inclusive entre instâncias serverless), ou null. */
export async function sessaoDoPedido(req) {
  const dados = await lerToken(lerCookie(req.headers.cookie, COOKIE_SESSAO), segredo);
  if (!dados || revogadas.has(dados.sid)) return null;
  const corte = revogadasAntes.get(dados.id);
  if (corte && dados.iat < corte) return null;
  if (await revogadaNoArmazenamentoCompartilhado(dados)) return null;
  return dados;
}

const prediosCache = new Map(); // id -> { predios, em }
const PREDIOS_CACHE_MS = 60000;

/**
 * Prédios atuais do técnico, relidos de app_metadata.predios (cache de 60 s). Se a gestão tirar um
 * prédio, o acesso some em até 1 min, sem esperar a sessão de 8 h expirar. Sem banco, vale o do login.
 */
export async function prediosAtuais(sessao, agora = Date.now()) {
  if (sessao?.perfil !== 'tecnico') return sessao?.predios ?? [];
  const c = prediosCache.get(sessao.id);
  if (c && agora - c.em < PREDIOS_CACHE_MS) return c.predios;
  try {
    const { data, error } = await exigirBanco().auth.admin.getUserById(sessao.id);
    if (error || !data?.user) return c?.predios ?? sessao.predios ?? [];
    const lista = data.user.app_metadata?.predios;
    const predios = Array.isArray(lista) ? lista.filter(x => typeof x === 'string').slice(0, 50) : [];
    guardar(prediosCache, sessao.id, { predios, em: agora });
    return predios;
  } catch {
    return c?.predios ?? sessao.predios ?? [];
  }
}
/** Última leitura em cache (síncrona, para o SSE). */
export const prediosEmCache = sessao => prediosCache.get(sessao?.id)?.predios ?? sessao?.predios ?? [];

/** A sessão já lida continua valendo (não expirou, não saiu, nem trocou a senha depois)? Usado pelo SSE. */
export function sessaoAtiva(dados, agora = Date.now()) {
  if (!dados || !dados.exp || dados.exp <= agora || revogadas.has(dados.sid)) return false;
  const corte = revogadasAntes.get(dados.id);
  return !(corte && dados.iat < corte);
}

/**
 * Encerra a sessão: o mesmo cookie deixa de valer, mesmo que alguém o tenha copiado.
 * @returns {{ sessao: string, expira: number } | null}  detalhes para a auditoria (remontam a revogação no reinício)
 */
export function encerrar(sessao) {
  if (!sessao?.sid) return null;
  guardar(revogadas, sessao.sid, sessao.exp);
  return { sessao: sessao.sid, expira: sessao.exp };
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

function cargaDoToken(token) {
  try { return JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString('utf8')); } catch { return null; }
}

/**
 * O token do link serve para redefinir a senha? O Supabase Auth marca o token do link de recuperação
 * com amr "otp" (conferido no projeto: o tipo "recovery" só aparece no # da URL, que o navegador
 * controla). Por isso o token fica amarrado ao pedido de recuperação: precisa ter sido emitido depois
 * do último e-mail de recuperação da conta (recovery_sent_at), e esse pedido precisa ter menos de 1 h.
 */
export function tokenDeRecuperacao(carga, usuario, agora = Date.now()) {
  const metodoOk = Array.isArray(carga?.amr) && carga.amr.some(a => a?.method === 'recovery' || a?.method === 'otp');
  const pedidoEm = Date.parse(usuario?.recovery_sent_at ?? '');
  const emitidoEm = Number(carga?.iat) * 1000;
  return metodoOk && Number.isFinite(pedidoEm) && Number.isFinite(emitidoEm)
    && emitidoEm >= pedidoEm - 5000 && agora - pedidoEm <= VALIDADE_LINK_MS;
}

/**
 * Nova senha a partir do link do e-mail. O token do link é conferido pelo Supabase Auth e precisa vir
 * de um pedido de recuperação recente. Cada link vale uma vez: depois da troca, a sessão do token é
 * revogada no Supabase Auth e o token fica marcado como usado aqui. Todas as sessões abertas do
 * usuário na plataforma também deixam de valer.
 */
export async function redefinirSenha(corpo) {
  const { token, senha } = validar(esquemaRedefinir, corpo);
  const invalido = () => falha('Este link de redefinição é inválido ou expirou. Peça um novo link.', 400, 'INVALID_TOKEN');
  const hash = hashDoToken(token);
  if (linksUsados.has(hash) || await linkUsadoNoArmazenamentoCompartilhado(hash)) throw invalido();
  const sb = exigirBanco();
  const { data, error } = await sb.auth.getUser(token);
  if (error || !data?.user) throw invalido();
  const carga = cargaDoToken(token);
  if (!tokenDeRecuperacao(carga, data.user)) throw invalido();
  const { error: e2 } = await sb.auth.admin.updateUserById(data.user.id, { password: senha });
  if (e2) throw falha(/weak|pwned|leaked/i.test(e2.message) ? 'Essa senha é fraca ou já apareceu em vazamentos. Escolha outra.' : 'Não foi possível trocar a senha agora. Tente de novo.', /weak|pwned|leaked/i.test(e2.message) ? 400 : 502, 'RESET_FAILED');
  guardar(linksUsados, hash, (Number(carga?.exp) || 0) * 1000 || Date.now() + VALIDADE_LINK_MS);
  const { error: e3 } = await sb.auth.admin.signOut(token, 'global');
  if (e3) console.warn('[senha] não revogou a sessão do link no Supabase Auth: ' + e3.message);
  guardar(revogadasAntes, data.user.id, Date.now());
  return { usuarioId: data.user.id };
}

/**
 * Emite um JWT de sessão assinado com o mesmo segredo da plataforma (usado pelo login federado
 * com Google OAuth em googleOAuthService.js para manter sessão, expiração e revogação unificadas).
 * @returns {Promise<{ token: string, maxAgeS: number, sessao: object }>}
 */
/** Confere e-mail e senha no Supabase Auth (usado na confirmação de desativação do 2FA). */
export async function conferirSenhaUsuario(email, senha) {
  return conferirSenha(email, senha);
}

export async function emitirSessao({ id, nome, email, perfil, predios = [] }) {
  const listaPredios = Array.isArray(predios) ? predios.filter(x => typeof x === 'string').slice(0, 50) : [];
  const sessao = { sid: randomUUID(), id, nome, email, perfil, predios: listaPredios };
  const token = await assinarToken(sessao, segredo, duracaoS());
  return { token, maxAgeS: duracaoS(), sessao: { ...sessao, exp: Date.now() + duracaoS() * 1000 } };
}
