// Regras do login e do controle de acesso por perfil (RF01 / RNF06), sem banco nem rede.
// A sessão é um JWT (RFC 7519) assinado com HS256 pela biblioteca jose, guardado num cookie HttpOnly:
// o JavaScript da página não o lê, e qualquer alteração (por exemplo, trocar o perfil) invalida a
// assinatura. Os dados de entrada são validados com zod.
import { SignJWT, jwtVerify } from 'jose';
import { z } from 'zod';

export const COOKIE_SESSAO = 'ecofluxo_sessao';
const EMISSOR = 'ecofluxo-backend';
const PUBLICO = 'ecofluxo-painel';
const chave = segredo => new TextEncoder().encode(segredo);

/** Perfis da plataforma, a partir do campo profiles.role do banco. */
export const PERFIS = {
  facilities_coordinator: 'gestor',
  sustainability_consultant: 'consultor',
  maintenance_technician: 'tecnico',
};

/** Nome de cada perfil, como aparece no cabeçalho. */
export const NOME_PERFIL = {
  gestor: 'Gestor(a) de facilities',
  consultor: 'Consultor(a) de sustentabilidade ESG',
  tecnico: 'Técnico(a) de manutenção',
};

export const perfilDoPapel = papel => PERFIS[papel] ?? null;

/**
 * Páginas do painel de cada perfil (Quadro 3 da documentação). Igual a src/frontend/lib/acesso.ts:
 * o painel usa a lista para redirecionar, e o backend para conferir o aviso de acesso negado.
 */
export const PAGINAS_DO_PERFIL = {
  gestor: ['/', '/ativos', '/alertas', '/limites', '/fechamento'],
  consultor: ['/indicadores', '/comparar', '/faturas', '/exportar'],
  tecnico: ['/campo'],
};
const PAGINAS = new Set(Object.values(PAGINAS_DO_PERFIL).flat());
/** A página existe no painel e não pertence ao perfil? */
export const paginaNegada = (perfil, pagina) => PAGINAS.has(pagina) && !(PAGINAS_DO_PERFIL[perfil] ?? []).includes(pagina);

/**
 * Cria o JWT da sessão.
 * @param {{ sid: string, id: string, nome: string, email: string, perfil: string, predios?: string[] }} s
 * @param {number} duracaoS  validade em segundos
 */
export function assinarToken(s, segredo, duracaoS) {
  return new SignJWT({ nome: s.nome, email: s.email, perfil: s.perfil, predios: s.predios ?? [] })
    .setProtectedHeader({ alg: 'HS256', typ: 'JWT' })
    .setSubject(s.id)
    .setJti(s.sid)
    .setIssuer(EMISSOR)
    .setAudience(PUBLICO)
    .setIssuedAt()
    .setExpirationTime(Math.floor(Date.now() / 1000) + Math.floor(duracaoS))
    .sign(chave(segredo));
}

/** Dados da sessão se o JWT for válido (assinatura, emissor, público, validade e perfil); senão, null. */
export async function lerToken(token, segredo) {
  if (typeof token !== 'string' || !token || token.length > 4096) return null;
  try {
    const { payload: p } = await jwtVerify(token, chave(segredo), { issuer: EMISSOR, audience: PUBLICO, algorithms: ['HS256'] });
    if (!Object.values(PERFIS).includes(p.perfil) || !p.sub || !p.jti) return null;
    const predios = Array.isArray(p.predios) ? p.predios.filter(x => typeof x === 'string') : [];
    return { sid: p.jti, id: p.sub, nome: String(p.nome ?? ''), email: String(p.email ?? ''), perfil: p.perfil, predios, iat: (p.iat ?? 0) * 1000, exp: (p.exp ?? 0) * 1000 };
  } catch {
    return null;
  }
}

/** Valor de um cookie no cabeçalho Cookie (sem dependências). */
export function lerCookie(cabecalho, nome) {
  if (typeof cabecalho !== 'string') return null;
  for (const parte of cabecalho.split(';')) {
    const i = parte.indexOf('=');
    if (i > 0 && parte.slice(0, i).trim() === nome) {
      try { return decodeURIComponent(parte.slice(i + 1).trim()); } catch { return null; }
    }
  }
  return null;
}

/** Cabeçalho Set-Cookie da sessão. maxAgeS = 0 apaga o cookie. */
export function cookieSessao(valor, maxAgeS, seguro) {
  return COOKIE_SESSAO + '=' + encodeURIComponent(valor) + '; Path=/; HttpOnly; SameSite=Lax; Max-Age=' + Math.max(0, Math.floor(maxAgeS)) + (seguro ? '; Secure' : '');
}

/* ===== Validação das entradas (zod) ===== */
const email = z.string().trim().toLowerCase().max(254).pipe(z.email());

/** Política de senha nova (recuperação): 10 a 128 caracteres, com letra e número. */
export const senhaForte = z.string()
  .min(10, 'A senha precisa ter pelo menos 10 caracteres.')
  .max(128, 'A senha pode ter no máximo 128 caracteres.')
  .regex(/[A-Za-zÀ-ÿ]/, 'A senha precisa ter pelo menos uma letra.')
  .regex(/\d/, 'A senha precisa ter pelo menos um número.');

export const esquemaLogin = z.object({ email, senha: z.string().min(1).max(200) });
export const esquemaRecuperar = z.object({ email });
export const esquemaRedefinir = z.object({ token: z.string().min(20).max(4096), senha: senhaForte });
export const esquemaPaginaNegada = z.object({ pagina: z.string().max(200).transform(p => p.replace(/\/+$/, '') || '/') });

/** Iniciais para o avatar: primeira letra do primeiro e do último nome. */
export function iniciais(nome) {
  const p = String(nome ?? '').trim().split(/\s+/).filter(Boolean);
  if (!p.length) return '?';
  return ((p[0][0] ?? '') + (p.length > 1 ? p.at(-1)[0] : '')).toUpperCase();
}

/** Usuário como a API devolve ao painel (sem nada sensível). */
export function usuarioPublico(s) {
  return { id: s.id, nome: s.nome, email: s.email, perfil: s.perfil, nomePerfil: NOME_PERFIL[s.perfil], iniciais: iniciais(s.nome), predios: s.predios ?? [], expiraEm: new Date(s.exp).toISOString() };
}

/* ===== Atendimento de alertas pelo técnico (RF08 / RF09) ===== */
export const esquemaIdAlerta = z.uuid();

/** Limite de alerta cadastrado pela gestão (tela Limites de alerta). */
const valorLimite = z.number({ error: 'Informe um número.' }).finite().min(-100000).max(1000000).nullable();
export const esquemaLimite = z.object({
  sentido: z.enum(['acima', 'abaixo']),
  atencao: valorLimite,
  critico: valorLimite,
  ackMin: z.number().int().min(5, 'O escalonamento precisa ser de 5 minutos ou mais.').max(1440, 'O escalonamento pode ser de no máximo 24 h.'),
  supressaoMin: z.number().int().min(0).max(1440, 'A janela sem repetição pode ser de no máximo 24 h.'),
});

/** Aviso da gestão para os técnicos sobre um ativo. */
export const esquemaAviso = z.object({
  ativoId: z.uuid('Escolha o ativo.'),
  nivel: z.enum(['atencao', 'critico']),
  titulo: z.string().trim().min(5, 'Escreva um título com pelo menos 5 caracteres.').max(120, 'O título pode ter no máximo 120 caracteres.'),
  mensagem: z.string().trim().min(10, 'Descreva o aviso com pelo menos 10 caracteres.').max(1000, 'O aviso pode ter no máximo 1.000 caracteres.'),
});
export const esquemaResolucao = z.object({
  descricao: z.string().trim().min(10, 'Descreva a correção com pelo menos 10 caracteres.').max(2000, 'A descrição pode ter no máximo 2.000 caracteres.'),
  os: z.string().trim().min(1, 'Informe o número da OS da JLL.').max(40, 'O número da OS pode ter no máximo 40 caracteres.')
    .regex(/^[A-Za-z0-9./-]+$/, 'Use só letras, números, ponto, barra ou hífen no número da OS.'),
});
