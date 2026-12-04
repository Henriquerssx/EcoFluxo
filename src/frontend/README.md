# EcoFluxo · Dashboard (Painel Web e PWA)

&ensp; Esta pasta (`src/frontend`) contém o **dashboard web** da plataforma EcoFluxo, desenvolvido em **Next.js 15**, **React 19**, **TypeScript** e **Tailwind CSS**, com suporte a **Progressive Web App (PWA)** instalável e modo offline.

&ensp; O painel não acessa o banco de dados diretamente nem expõe segredos no navegador (`RNF06`). Todas as chamadas para `/api/*` são repassadas no servidor (`next.config.ts`) para o backend (`src/backend`), preservando cookies `HttpOnly` no mesmo domínio.

## Perfis e telas do dashboard (`RF01` / `RN01`)

| Perfil (`profiles.role`) | Rotas permitidas | Principais funcionalidades |
|---|---|---|
| **Gestor(a) de Facilities** (`facilities_coordinator`) | `/`, `/ativos`, `/alertas`, `/limites`, `/fechamento`, `/seguranca` | Visão geral do portfólio, saúde dos ativos, central de alertas e avisos em tempo real, parametrização de limiares, fechamento D-1, controle de LED/buzzer e seleção de sensor de água |
| **Consultor(a) de Sustentabilidade ESG** (`sustainability_consultant`) | `/indicadores`, `/comparar`, `/faturas`, `/exportar`, `/seguranca` | Indicadores ESG, comparação normalizada entre edifícios (EUI/WUI e índice LEED O+M), validação de faturas e exportação em `.xlsx`/`.csv` |
| **Técnico(a) de Manutenção** (`maintenance_technician`) | `/campo`, `/seguranca` | Fila operacional de alertas por prioridade (móvel), ficha técnica para impressão, ações com suporte offline (fila idempotente) e instalação como PWA |

&ensp; Rotas públicas: `/login`, `/recuperar-senha`, `/redefinir-senha` e `/acesso-negado`. O arquivo `middleware.ts` valida a sessão e redireciona ou responde **HTTP 403** quando um usuário tenta acessar a tela de outro perfil, registrando a tentativa na auditoria do backend.

## Estrutura de pastas

```text
src/frontend/
├── app/                      # App Router (Next.js): páginas por perfil, login, recuperação e segurança (2FA)
│   ├── alertas/              # Central de alertas do gestor
│   ├── ativos/               # Gestão de ativos e avisos para técnicos
│   ├── campo/                # Fila de manutenção e ficha técnica do técnico (PWA instalável)
│   ├── comparar/             # Comparação ESG entre edifícios
│   ├── exportar/             # Exportação de relatórios (.xlsx e .csv)
│   ├── faturas/              # Validação de faturas de energia e água
│   ├── fechamento/           # Fechamento diário consolidado (D-1)
│   ├── indicadores/          # Painel de indicadores ESG
│   ├── limites/              # Parametrização de limiares de alerta (RF08 / RNF07)
│   ├── login/                # Login por e-mail/senha, Google OAuth e desafio 2FA
│   ├── recuperar-senha/      # Solicitação de redefinição de senha
│   ├── redefinir-senha/      # Cadastro de nova senha via link temporário
│   ├── seguranca/            # Configuração de autenticação em 2 etapas (TOTP/códigos de reserva)
│   └── page.tsx              # Visão geral do gestor
├── components/               # Componentes das telas, gráficos, notificações (Alertas, Avisos, LuzAlerta) e Luna
│   ├── acesso/               # Layout protegido, menu lateral e cabeçalho
│   └── luna/                 # Interface conversacional e voz da agente IA Luna
├── lib/                      # Cliente HTTP/SSE, RBAC, PWA/IndexedDB, traduções (pt/en), CSV/XLSX e formatação
├── public/                   # Manifesto PWA, service worker (sw.js) e ícones da aplicação
├── middleware.ts             # Proteção de rotas por sessão e perfil antes de renderizar cada página
├── next.config.ts            # Rewrite /api/* -> BACKEND_URL, CSP, HSTS e cabeçalhos PWA
├── vercel.json               # Configuração de cabeçalhos PWA e framework Next.js na Vercel
├── Dockerfile                # Build multi-stage standalone (Node 22 Alpine, usuário sem privilégios)
└── .env.example              # Modelo da variável BACKEND_URL
```

## Variável de ambiente

&ensp; O dashboard utiliza **apenas uma variável de ambiente** (modelo em `.env.example`):

| Variável | Padrão | Descrição |
|---|---|---|
| `BACKEND_URL` | `http://127.0.0.1:3000` | Endereço base do backend (`src/backend`), sem barra no final. O Next.js grava o rewrite de `/api/*` durante o `npm run build`, portanto defina `BACKEND_URL` **antes** do build. |

## Como executar

### 1. Execução local (sem Docker)

&ensp; Pré-requisitos: **Node.js 22+** e o backend (`src/backend`) em execução.

```sh
cd src/frontend
npm install

# Opcional: copie o modelo caso o backend esteja em outro endereço
cp .env.example .env.local

# Desenvolvimento (com recarga automática na porta 3001)
npm run dev

# Produção local (necessário para testar a instalação da PWA)
npm run build
npm start
```

&ensp; Acesse o painel em `http://localhost:3001`.

### 2. Verificação de tipos

```sh
cd src/frontend
npm run typecheck
```

### 3. Execução com Docker Compose

&ensp; Na raiz do repositório, o `docker-compose.yml` compila a imagem *multi-stage* de `src/frontend` apontando `BACKEND_URL=http://backend:3000` na rede privada `ecofluxo-net` e expõe o painel em `http://127.0.0.1:3001`:

```sh
docker compose up -d --build
```

### 4. Deploy em nuvem na Vercel

&ensp; Como o repositório do grupo está hospedado no GitLab institucional (`git.inteli.edu.br`), o deploy na Vercel pode ser feito diretamente pela **Vercel CLI** a partir desta pasta (sem necessidade de conectar o GitLab por OAuth):

```sh
cd src/frontend
npx vercel login
npx vercel link
npx vercel env add BACKEND_URL production   # informe https://<seu-backend>.onrender.com (sem barra no final)
npx vercel --prod
```

&ensp; Após o deploy, cadastre a URL gerada (`https://<seu-app>.vercel.app`) na variável `PAINEL_URL` do backend no Render e adicione `https://<seu-app>.vercel.app/redefinir-senha` em **Supabase > Authentication > URL Configuration > Redirect URLs**. Para o fluxo completo de infraestrutura em nuvem e PWA, consulte [src/backend/README.md](../backend/README.md) e [document/outros/infraestrutura_nuvem_card133.md](../../document/outros/infraestrutura_nuvem_card133.md).
