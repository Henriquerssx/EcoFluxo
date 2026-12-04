// Autoriza (cria ou atualiza) uma conta Google real em auth.users + public.profiles (RF01 / RNF06).
// Uso:
//   npm run usuario:google -- --email usuario@dominio.com --nome "Nome Completo" --perfil gestor
//   npm run usuario:google -- --email tecnico@dominio.com --nome "Carlos Lima" --perfil tecnico --predios "Bancada de testes"
//
// Perfis aceitos:
//   gestor     -> facilities_coordinator
//   consultor  -> sustainability_consultant
//   tecnico    -> maintenance_technician
//
// Idempotente: se o e-mail já existir no Supabase Auth, reutiliza o mesmo UUID (sem duplicar contas)
// e apenas atualiza o perfil em public.profiles. A senha inicial gerada para contas novas é aleatória
// (256 bits) e nunca é impressa: a entrada ocorre via Login com Google (ou recuperação de senha).
import { randomBytes } from 'node:crypto';
import { createClient } from '@supabase/supabase-js';
import { config, faltando } from '../config/index.js';

const PAPEIS = {
  gestor: 'facilities_coordinator',
  consultor: 'sustainability_consultant',
  tecnico: 'maintenance_technician',
  facilities_coordinator: 'facilities_coordinator',
  sustainability_consultant: 'sustainability_consultant',
  maintenance_technician: 'maintenance_technician',
};

function lerArgs(argv) {
  const args = {};
  for (let i = 0; i < argv.length; i++) {
    const k = argv[i];
    if (!k.startsWith('--')) continue;
    const nome = k.slice(2);
    const val = argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[++i] : '';
    args[nome] = val.trim();
  }
  return args;
}

async function localizarAuthPorEmail(sb, emailAlvo) {
  let page = 1;
  while (page <= 50) {
    const { data, error } = await sb.auth.admin.listUsers({ page, perPage: 200 });
    if (error) throw new Error('Falha ao listar usuários no Supabase Auth: ' + error.message);
    const users = data?.users ?? [];
    const achado = users.find(u => String(u.email ?? '').trim().toLowerCase() === emailAlvo);
    if (achado) return achado;
    if (users.length < 200) return null;
    page++;
  }
  return null;
}

async function principal() {
  const args = lerArgs(process.argv.slice(2));
  const email = (args.email ?? '').trim().toLowerCase();
  const nome = (args.nome ?? '').trim();
  const papel = PAPEIS[(args.perfil ?? '').trim().toLowerCase()];
  const predios = (args.predios ?? '')
    .split(',')
    .map(p => p.trim())
    .filter(Boolean);

  if (!email || !email.includes('@') || !nome || !papel) {
    console.error('Uso: npm run usuario:google -- --email usuario@dominio.com --nome "Nome Completo" --perfil gestor|consultor|tecnico [--predios "Bancada de testes"]');
    process.exit(1);
  }

  const ausentes = faltando('supabase');
  if (ausentes.length) {
    console.error('Preencha ' + ausentes.join(', ') + ' no arquivo src/backend/.env.');
    process.exit(1);
  }

  const sb = createClient(config.supabase.url, config.supabase.chaveServico, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const existente = await localizarAuthPorEmail(sb, email);
  let userId;
  if (existente) {
    const appMetadata = {
      ...(existente.app_metadata ?? {}),
      ...(papel === 'maintenance_technician' && predios.length ? { predios } : {}),
    };
    const { data, error } = await sb.auth.admin.updateUserById(existente.id, {
      email_confirm: true,
      user_metadata: { ...(existente.user_metadata ?? {}), full_name: nome },
      app_metadata: appMetadata,
    });
    if (error) throw new Error('Falha ao atualizar conta no Supabase Auth: ' + error.message);
    userId = data.user.id;
  } else {
    // Conta sem senha conhecida: 256 bits aleatórios (nunca exibidos); entrada via Google OAuth.
    const senhaAleatoria = randomBytes(32).toString('base64url') + 'A1!';
    const { data, error } = await sb.auth.admin.createUser({
      email,
      password: senhaAleatoria,
      email_confirm: true,
      user_metadata: { full_name: nome },
      app_metadata: papel === 'maintenance_technician' ? { predios } : {},
    });
    if (error) throw new Error('Falha ao criar conta no Supabase Auth: ' + error.message);
    userId = data.user.id;
  }

  const { error: erroPerfil } = await sb
    .from('profiles')
    .upsert({ id: userId, full_name: nome, email, role: papel }, { onConflict: 'id' });
  if (erroPerfil) throw new Error('Conta no Auth pronta, mas falhou ao gravar public.profiles: ' + erroPerfil.message);

  console.log((existente ? 'Atualizado' : 'Cadastrado') + ': ' + email + ' (' + papel + ') — pronto para Login com Google (o google_sub será vinculado automaticamente no 1º acesso).');
}

principal().catch(err => {
  console.error(err.message);
  process.exit(1);
});
