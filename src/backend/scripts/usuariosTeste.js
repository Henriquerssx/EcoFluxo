// Cria (ou atualiza) os usuários de teste da plataforma, um por perfil (RF01):
//   npm run usuarios:teste
// Os e-mails, nomes e perfis são os mesmos de database/seeds.sql. As senhas vêm só do .env
// (SENHA_TESTE_GESTOR, SENHA_TESTE_CONSULTOR e SENHA_TESTE_TECNICO) e nunca são impressas.
// Usa a chave service_role: cria a conta no Supabase Auth (e-mail já confirmado) e grava o perfil
// em public.profiles. Rodar de novo só atualiza nome, perfil e senha.
import { createClient } from '@supabase/supabase-js';
import { config, faltando, preenchido } from '../config/index.js';
import { senhaForte } from '../models/sessao.js';

const USUARIOS_TESTE = [
  { email: 'gestor.ecofluxo@example.com', nome: 'Juliana Ribeiro', papel: 'facilities_coordinator', variavel: 'SENHA_TESTE_GESTOR' },
  { email: 'consultor.ecofluxo@example.com', nome: 'Rafael Moreira', papel: 'sustainability_consultant', variavel: 'SENHA_TESTE_CONSULTOR' },
  // O técnico só vê os alertas dos prédios sob a responsabilidade dele (app_metadata.predios).
  { email: 'tecnico.ecofluxo@example.com', nome: 'Carlos Lima', papel: 'maintenance_technician', variavel: 'SENHA_TESTE_TECNICO', predios: ['Bancada de testes'] },
];

async function principal() {
  const ausentes = faltando('supabase');
  if (ausentes.length) { console.error('Preencha ' + ausentes.join(', ') + ' no src/backend/.env.'); process.exit(1); }
  const sb = createClient(config.supabase.url, config.supabase.chaveServico, { auth: { persistSession: false, autoRefreshToken: false } });

  const { data: lista, error: erroLista } = await sb.auth.admin.listUsers({ page: 1, perPage: 1000 });
  if (erroLista) { console.error('Não consegui listar os usuários do Supabase Auth: ' + erroLista.message); process.exit(1); }

  let ok = 0;
  for (const u of USUARIOS_TESTE) {
    const senha = (process.env[u.variavel] ?? '').trim();
    // Mesma política da troca de senha (models/sessao.js): 10+ caracteres, com letra e número.
    const politica = senhaForte.safeParse(senha);
    if (!preenchido(senha) || !politica.success) { console.warn('- ' + u.email + ': ' + u.variavel + ' no .env não atende à política (' + (politica.error?.issues[0]?.message ?? 'senha ausente') + '). Pulado.'); continue; }
    const existente = lista.users.find(x => x.email?.toLowerCase() === u.email);
    const dados = { password: senha, email_confirm: true, user_metadata: { full_name: u.nome }, app_metadata: { predios: u.predios ?? [] } };
    const { data, error } = existente
      ? await sb.auth.admin.updateUserById(existente.id, dados)
      : await sb.auth.admin.createUser({ email: u.email, ...dados });
    if (error) { console.error('- ' + u.email + ': ' + error.message); continue; }
    const { error: erroPerfil } = await sb.from('profiles').upsert({ id: data.user.id, full_name: u.nome, email: u.email, role: u.papel }, { onConflict: 'id' });
    if (erroPerfil) { console.error('- ' + u.email + ': conta criada, mas o perfil falhou: ' + erroPerfil.message); continue; }
    console.log('- ' + u.email + ' (' + u.papel + '): ' + (existente ? 'atualizado' : 'criado'));
    ok++;
  }
  console.log(ok + ' de ' + USUARIOS_TESTE.length + ' usuários de teste prontos.');
  process.exit(ok === USUARIOS_TESTE.length ? 0 : 1);
}

principal().catch(err => { console.error(err.message); process.exit(1); });
