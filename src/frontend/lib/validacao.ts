// Validação dos formulários de acesso (zod), com as mesmas regras do backend (models/sessao.js).
import { z } from 'zod';

const email = z.string().trim().min(1, 'Informe o seu e-mail.').max(254, 'E-mail longo demais.').pipe(z.email('Informe um e-mail válido, como nome@empresa.com.br.'));

export const esquemaLogin = z.object({
  email,
  senha: z.string().min(1, 'Informe a senha para entrar.').max(200, 'Senha longa demais.'),
});
export type DadosLogin = z.infer<typeof esquemaLogin>;

export const esquemaRecuperar = z.object({ email });
export type DadosRecuperar = z.infer<typeof esquemaRecuperar>;

/** Política de senha nova: 10 a 128 caracteres, com letra e número. */
export const senhaForte = z.string()
  .min(10, 'A senha precisa ter pelo menos 10 caracteres.')
  .max(128, 'A senha pode ter no máximo 128 caracteres.')
  .regex(/[A-Za-zÀ-ÿ]/, 'A senha precisa ter pelo menos uma letra.')
  .regex(/\d/, 'A senha precisa ter pelo menos um número.');

export const esquemaRedefinir = z.object({ senha: senhaForte, confirmacao: z.string() })
  .refine((d) => d.senha === d.confirmacao, { path: ['confirmacao'], message: 'As senhas não conferem.' });
export type DadosRedefinir = z.infer<typeof esquemaRedefinir>;

/** Força da senha de 0 a 4, para a barra do formulário. */
export function forcaSenha(s: string): { nivel: 0 | 1 | 2 | 3 | 4; rotulo: string } {
  let p = 0;
  if (s.length >= 10) p++;
  if (s.length >= 14) p++;
  if (/[a-z]/.test(s) && /[A-Z]/.test(s)) p++;
  if (/\d/.test(s) && /[^A-Za-z0-9]/.test(s)) p++;
  const nivel = (s ? Math.max(1, p) : 0) as 0 | 1 | 2 | 3 | 4;
  return { nivel, rotulo: ['', 'Fraca', 'Razoável', 'Boa', 'Forte'][nivel] };
}

/** Registro da correção pelo técnico (RF09): mesmas regras do backend. */
export const esquemaResolucao = z.object({
  descricao: z.string().trim().min(10, 'Descreva a correção com pelo menos 10 caracteres.').max(2000, 'A descrição pode ter no máximo 2.000 caracteres.'),
  os: z.string().trim().min(1, 'Informe o número da OS da JLL.').max(40, 'O número da OS pode ter no máximo 40 caracteres.')
    .regex(/^[A-Za-z0-9./-]+$/, 'Use só letras, números, ponto, barra ou hífen.'),
});
export type DadosResolucao = z.infer<typeof esquemaResolucao>;

/** Aviso do gestor para os técnicos sobre um ativo: mesmas regras do backend. */
export const esquemaAviso = z.object({
  ativoId: z.string().min(1, 'Escolha o ativo.'),
  nivel: z.enum(['atencao', 'critico']),
  titulo: z.string().trim().min(5, 'Escreva um título com pelo menos 5 caracteres.').max(120, 'O título pode ter no máximo 120 caracteres.'),
  mensagem: z.string().trim().min(10, 'Descreva o aviso com pelo menos 10 caracteres.').max(1000, 'O aviso pode ter no máximo 1.000 caracteres.'),
});
export type DadosAvisoForm = z.infer<typeof esquemaAviso>;
