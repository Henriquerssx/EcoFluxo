# Guia Técnico — Login com Google (OAuth 2.0 / OpenID Connect)

**Projeto:** EcoFluxo (HydroVolt · Parceria JLL)  
**Requisitos atendidos:** `RF01` (Autenticação e RBAC), `RN01` (Isolamento de visões por perfil), `RNF06` (Segurança, auditoria e proteção de segredos)

> **Situação atual (04/12/2026):** o painel e a API estão publicados na Vercel (modo *serverless*). A recepção contínua das medições MQTT ainda não está publicada na nuvem e roda localmente (`npm start` ou `docker compose`) durante o uso da bancada; as instruções do Render abaixo descrevem a publicação prevista para essa parte.

---

## 1. Arquitetura da Autenticação

O Login com Google na plataforma EcoFluxo utiliza **OAuth 2.0 Authorization Code Flow + PKCE (`S256`) + OpenID Connect (`state`, `nonce`, validação criptográfica RS256 do `id_token` via JWKS do Google)** inteiramente **server-side** por redirecionamento HTTP `302`.

```mermaid
sequenceDiagram
    autonumber
    participant B as Navegador (Chrome/Safari)
    participant V as Frontend Next.js (Vercel / :3001)
    participant R as Backend Express (Render / :3000)
    participant G as Google OAuth 2.0 / OIDC
    participant S as Supabase PostgreSQL

    B->>V: Clica "Entrar com Google" -> GET /api/auth/google
    V->>R: Rewrite server-side /api/auth/google
    R-->>B: 302 accounts.google.com/o/oauth2/v2/auth (PKCE S256, state, nonce)<br/>Set-Cookie: ecofluxo_oauth_google (HttpOnly; SameSite=Lax; Secure; 5 min)
    B->>G: Seleção de conta e consentimento (openid email profile)
    G-->>B: 302 https://ecofluxog1-wflc.vercel.app/api/auth/google/callback?code=...&state=...
    B->>V: GET /api/auth/google/callback (envia cookie ecofluxo_oauth_google)
    V->>R: Rewrite server-side /api/auth/google/callback
    R->>R: Valida JWT do cookie + state (timingSafeEqual)
    R->>G: POST oauth2.googleapis.com/token (code + code_verifier + client_secret)
    G-->>R: { id_token }
    R->>G: Valida assinatura RS256 via JWKS + iss + aud + azp + exp + sub + nonce + email_verified=true
    R->>S: Busca public.profiles por google_sub (ou e-mail case-insensitive no 1º acesso e vincula google_sub)
    R->>S: Consulta public.user_mfa (política fail-closed)
    alt 2FA ativo na conta
        R-->>B: 302 /login?etapa=2fa<br/>Set-Cookie: limpa ecofluxo_oauth_google + cria ecofluxo_mfa_pendente
    else 2FA inativo
        R-->>B: 302 destino do perfil (/, /indicadores ou /campo)<br/>Set-Cookie: limpa ecofluxo_oauth_google + cria ecofluxo_sessao (HttpOnly; SameSite=Lax; Secure)
    end
```

### Decisões arquiteturais e de segurança
1. **Fluxo 100% server-side com rewrite `/api/*` na Vercel:**
   - `GOOGLE_CLIENT_SECRET` existe **apenas** no backend (`src/backend` / cofre do Render) — nunca chega ao navegador.
   - Os cookies `ecofluxo_oauth_google`, `ecofluxo_oauth_vinculo`, `ecofluxo_mfa_pendente` e `ecofluxo_sessao` trafegam como **first-party** no domínio do painel (`https://ecofluxog1-wflc.vercel.app` em produção; `http://localhost:3001` localmente), evitando bloqueios de cookies *third-party* no Safari/ITP e Chrome.
   - Preserva integralmente `Cross-Origin-Opener-Policy: same-origin` e `Content-Security-Policy: form-action 'self'` definidos em `src/frontend/next.config.ts` (sem depender de popups nem One Tap client-side).
2. **Identificação estável pelo `sub` imutável do Google (`OIDC Core 1.0 §5.7`) e proteção no 1º vínculo:**
   - No **1º login** de um usuário pré-cadastrado em `public.profiles`, após validar criptograficamente `id_token` (`RS256`, `iss`, `aud`, `azp`, `exp`, `nonce`, `sub`) e **`email_verified === true`**, o vínculo automático de `google_sub` e `google_linked_at` ocorre apenas quando o Google é autoritativo sobre o domínio (`@gmail.com` / `@googlemail.com` ou Google Workspace com declaração `hd` igual ao domínio do e-mail).
   - Para endereços de **domínios externos sem `hd`** (onde `email_verified` pode refletir verificação antiga), o backend **não** grava `google_sub` nem emite `ecofluxo_sessao`: redireciona para `/login?etapa=vincular-google` com cookie `HttpOnly` temporário (`ecofluxo_oauth_vinculo`) e exige confirmação da senha atual da conta EcoFluxo em `POST /api/auth/google/vincular` (com proteção CSRF, rate-limit e verificação de 2FA antes da sessão).
   - Nos **logins seguintes**, a busca ocorre **primeiro por `google_sub`**. Mesmo que o usuário altere o endereço de e-mail no Google Workspace, continua reconhecido sem duplicar contas.
   - Se outra conta Google (com `sub` diferente) tentar entrar com um e-mail já vinculado a outro `google_sub`, o acesso é bloqueado com **HTTP 403 (`GOOGLE_ACCOUNT_MISMATCH`)**.
3. **Revogação compartilhada entre instâncias serverless (`Vercel`):**
   - `POST /api/auth/sair` e `POST /api/auth/redefinir` aguardam a persistência de `LOGOUT` / `PASSWORD_RESET` em `public.audit_logs` antes de responder ao cliente.
   - `sessaoDoPedido()` consulta `public.audit_logs` no Supabase (com índice parcial `idx_audit_logs_revogacao_usuario` e política *fail-closed* em caso de erro) para que qualquer instância serverless já aquecida recuse imediatamente sessões revogadas por outra instância.
4. **Política corporativa *fail-closed* (`RF01` / `RNF06`):**
   - Contas Google não pré-cadastradas em `public.profiles` com perfil RBAC válido (`facilities_coordinator`, `sustainability_consultant` ou `maintenance_technician`) são bloqueadas com **HTTP 403 (`NO_PROFILE`)** e auditadas sem criar registros indevidos.
5. **Higienização de logs (`RNF06`):**
   - `auditoriaService.js` remove a *query string* antes de gravar `audit_logs.route`, impedindo que `?code=...&state=...` do callback OAuth fiquem armazenados no banco de dados. Tokens, `code` e `client_secret` nunca são impressos em stdout/stderr.

---

## 2. Configuração Exata no Google Cloud Platform (Google Auth Platform)

> **Importante:** o Google Cloud substituiu o menu legado "OAuth consent screen" pelo **Google Auth Platform** (submenus **Branding**, **Audience**, **Clients** e **Data Access**).

Configure exatamente os campos abaixo usando os valores reais da plataforma:

| Campo no Google Cloud | Valor exato | Ambiente | Link direto | Justificativa técnica |
|---|---|---|---|---|
| **Projeto GCP** | Projeto Google Cloud do grupo/mantenedor (ex.: `ecofluxo-jll`) | Todos | https://console.cloud.google.com/projectcreate | Isola credenciais OAuth, auditoria e cota da plataforma EcoFluxo |
| **App name** *(Branding)* | `EcoFluxo` | Todos | https://console.cloud.google.com/auth/branding | Exibido ao usuário na tela oficial de consentimento do Google |
| **User support email** *(Branding)* | E-mail administrativo da mantenedora (ex.: `laiza.guimaraes@sou.inteli.edu.br`) | Todos | https://console.cloud.google.com/auth/branding | Obrigatório para habilitar o cliente OAuth |
| **Application home page** *(Branding)* | `https://ecofluxog1-wflc.vercel.app` | Produção | https://console.cloud.google.com/auth/branding | Domínio real do painel publicado na Vercel |
| **Authorized domains** *(Branding)* | `vercel.app` *(ou domínio próprio caso venha a configurar um domínio customizado na Vercel)* | Produção | https://console.cloud.google.com/auth/branding | O Google exige o domínio-pai correspondente às URLs de branding e callback. **Nota:** se o Google recusar verificação de domínio compartilhado `vercel.app` ao publicar, mantenha em modo *Testing* com os testadores listados ou associe um domínio próprio na Vercel |
| **Developer contact email** *(Branding)* | E-mail administrativo da mantenedora | Todos | https://console.cloud.google.com/auth/branding | Notificações de segurança e alterações do Google Auth Platform |
| **User type** *(Audience)* | **External** *(ou **Internal** apenas se o projeto GCP pertencer à mesma organização Google Workspace onde TODOS os usuários possuem conta)* | Todos | https://console.cloud.google.com/auth/audience | `External` permite contas `@gmail.com` e `@sou.inteli.edu.br` / `@jll.com` |
| **Publishing status** *(Audience)* | **Testing** *(durante validação/MVP, com lista de Test users)* ou **In production** *(para liberar qualquer conta pré-cadastrada em `public.profiles` sem precisar listar no GCP)* | Homologação / Produção | https://console.cloud.google.com/auth/audience | Com apenas escopos básicos (`openid`, `email`, `profile`), passar para **In production** não exige auditoria de escopos sensíveis; em modo **Testing**, contas fora de *Test users* recebem `Error 403: access_denied` |
| **Test users** *(Audience, quando em Testing)* | E-mails reais das contas Google usadas nos testes (até 100 contas) | Local / Produção (modo Testing) | https://console.cloud.google.com/auth/audience | Obrigatório enquanto o app estiver em modo *Testing* |
| **Scopes** *(Data Access)* | `openid`, `.../auth/userinfo.email`, `.../auth/userinfo.profile` | Todos | https://console.cloud.google.com/auth/scopes | Escopos mínimos não sensíveis exigidos pelo `scope: 'openid email profile'` em `googleOAuthService.js` — não exigem verificação de escopos restritos |
| **Client type** *(Clients → Create client)* | **Web application** | Todos | https://console.cloud.google.com/auth/clients | Exige `client_secret` (servidor confidencial) e suporta `Authorized redirect URIs` |
| **Authorized JavaScript origins** *(Client Web)* | `https://ecofluxog1-wflc.vercel.app`<br>`http://localhost:3001` | Produção + Local/Docker | https://console.cloud.google.com/auth/clients | Origens exatas do painel web (sem barra no final). **Não** adicione a URL do Render (`*.onrender.com`) |
| **Authorized redirect URIs** *(Client Web)* | `https://ecofluxog1-wflc.vercel.app/api/auth/google/callback`<br>`http://localhost:3001/api/auth/google/callback` | Produção + Local/Docker | https://console.cloud.google.com/auth/clients | Callback passa obrigatoriamente pelo domínio do painel (rewrite `/api/*` → Render) para manter o cookie `ecofluxo_oauth_google` como *first-party*. **Nunca** cadastre `https://<backend>.onrender.com/api/auth/google/callback` |
| **Client ID** *(gerado pelo GCP)* | `<valor>.apps.googleusercontent.com` | Local (`.env`) e Render | https://console.cloud.google.com/auth/clients | Configurar na variável `GOOGLE_CLIENT_ID` do backend |
| **Client Secret** *(gerado pelo GCP)* | `GOCSPX-...` *(confidencial)* | Local (`.env`) e Render | https://console.cloud.google.com/auth/clients | Configurar **exclusivamente** na variável `GOOGLE_CLIENT_SECRET` do backend (nunca no frontend ou Git) |

> **Por que não cadastrar a URL do Render (`*.onrender.com`) como Redirect URI?**  
> O navegador inicia o fluxo em `https://ecofluxog1-wflc.vercel.app/api/auth/google`, onde o cookie `ecofluxo_oauth_google` é gravado no domínio `ecofluxog1-wflc.vercel.app`. Se o Google redirecionasse para `*.onrender.com`, o navegador não enviaria esse cookie (`INVALID_STATE`), o cookie de sessão `ecofluxo_sessao` ficaria no domínio errado e o redirecionamento relativo `/ativos` cairia em 404 no Express.

> **Atenção a Vercel Preview URLs:** URLs temporárias de preview (`*-git-*.vercel.app`) não coincidem com `PAINEL_URL` nem com as `Authorized redirect URIs` cadastradas. Teste sempre na URL estável de produção (`https://ecofluxog1-wflc.vercel.app`) ou em `http://localhost:3001`.

---

## 3. Configuração do Banco de Dados (Supabase)

### 3.1 Executar as migrações SQL obrigatórias
No **Supabase Dashboard → SQL Editor**, execute (scripts 100% idempotentes):
1. `database/migracao-google-oauth.sql` — cria `google_sub` (com índice `UNIQUE`), `google_linked_at`, índice único `lower(email)`, trigger de proteção contra alteração por usuários não-`service_role` e índice parcial `idx_audit_logs_revogacao_usuario` em `public.audit_logs` para consultas rápidas de revogação compartilhada entre instâncias serverless.
2. `database/migracao-mfa-2fa.sql` — cria `public.user_mfa` e as funções atômicas de 2FA (**obrigatório**, pois a checagem de 2FA após login por senha e Google é *fail-closed* e devolve `mfa-indisponivel` se a tabela não existir).

### 3.2 Pré-cadastrar contas Google autorizadas (`public.profiles`)
Como a plataforma é corporativa (*fail-closed*), toda conta Google precisa estar vinculada a um perfil RBAC em `auth.users` + `public.profiles`. Use o utilitário administrativo idempotente em `src/backend`:

```sh
cd src/backend

# Gestor(a) de facilities
npm run usuario:google -- --email usuario@dominio.com --nome "Nome Completo" --perfil gestor

# Consultor(a) de sustentabilidade ESG
npm run usuario:google -- --email consultor@dominio.com --nome "Nome Completo" --perfil consultor

# Técnico(a) de manutenção (com lista de prédios autorizados)
npm run usuario:google -- --email tecnico@dominio.com --nome "Nome Completo" --perfil tecnico --predios "Bancada de testes"
```

> Rodar o comando novamente com o mesmo e-mail **não duplica** o usuário: ele reutiliza o mesmo UUID de `auth.users` e apenas atualiza nome/perfil em `public.profiles`. No 1º login com Google, o `google_sub` é vinculado automaticamente.

### 3.3 URLs de redirecionamento no Supabase Auth
Em **Supabase → Authentication → URL Configuration → Redirect URLs**, mantenha cadastrados:
- `https://ecofluxog1-wflc.vercel.app/redefinir-senha`
- `http://localhost:3001/redefinir-senha`

*(O Supabase Auth não precisa ter o provider Google habilitado, pois a validação OAuth/OIDC é executada diretamente no backend Express com `jose` e JWKS oficial do Google, mantendo sessão, revogação, 2FA e auditoria unificadas.)*

---

## 4. Variáveis de Ambiente e Matriz de Rebuild / Redeploy

### 4.1 Backend (`src/backend/.env` local ou Environment Variables no Render)

| Variável | Local / Docker | Produção (Render) | Onde configurar | Ação necessária ao alterar |
|---|---|---|---|---|
| `NODE_ENV` | `development` (local) / `production` (Docker) | `production` | Render Environment | Restart / Redeploy do serviço |
| `HOST` | `127.0.0.1` (local) / `0.0.0.0` (Docker) | `0.0.0.0` | Render Environment | Restart / Redeploy |
| `PORTA` | `3000` | **Não definir** *(usar `PORT` injetada pelo Render)* | Apenas local/Docker | Restart |
| `TRUST_PROXY` | *(vazio)* | `1` *(ou `2` após confirmar que todo tráfego entra só via Vercel)* | Render Environment | Restart / Redeploy |
| `PAINEL_URL` | `http://localhost:3001` | `https://ecofluxog1-wflc.vercel.app` *(sem barra final)* | Render Environment | **Redeploy / Restart do backend** (recalcula origens CSRF e callback padrão) |
| `SESSAO_SEGREDO` | ≥ 32 chars aleatórios | ≥ 32 chars aleatórios *(obrigatório `fail-fast`)* | Render Environment | Restart *(invalida sessões ativas)* |
| `MFA_CHAVE_CRIPTO` | ≥ 32 chars aleatórios | ≥ 32 chars aleatórios *(obrigatório `fail-fast`)* | Render Environment | Restart *(não altere após ativar 2FA sem recifrar segredos)* |
| `SUPABASE_URL` | `https://<ref>.supabase.co` | `https://<ref>.supabase.co` | Render Environment | Restart / Redeploy |
| `SUPABASE_CHAVE_SERVICO` | Chave `service_role` *(secreta)* | Chave `service_role` *(secreta)* | Render Environment | Restart / Redeploy |
| `GOOGLE_CLIENT_ID` | `<id>.apps.googleusercontent.com` | `<id>.apps.googleusercontent.com` | Render Environment | **Restart / Redeploy do backend** |
| `GOOGLE_CLIENT_SECRET` | `GOCSPX-...` *(secreta)* | `GOCSPX-...` *(secreta)* | Render Environment | **Restart / Redeploy do backend** |
| `GOOGLE_REDIRECT_URI` | *(vazio — deriva de `PAINEL_URL`)* | *(vazio — deriva `https://ecofluxog1-wflc.vercel.app/api/auth/google/callback`)* | Render Environment *(opcional)* | **Restart / Redeploy do backend** |

### 4.2 Frontend (`src/frontend/.env.local` ou Vercel Environment Variables)

| Variável | Local | Docker Compose | Produção (Vercel) | Ação necessária ao alterar |
|---|---|---|---|---|
| `BACKEND_URL` | `http://127.0.0.1:3000` | `http://backend:3000` | `https://<seu-backend>.onrender.com` *(sem barra final)* | **OBRIGATÓRIO rebuild / Redeploy sem cache** (`next.config.ts` grava o rewrite `/api/*` no build) |

> **Regra de ouro local:** ao testar o Login com Google localmente (seja com `npm start` ou `docker compose up`), abra **`http://localhost:3001`** no navegador (mesmo host de `PAINEL_URL=http://localhost:3001`). Abrir `http://127.0.0.1:3001` enquanto `PAINEL_URL` usa `localhost` faz o cookie `ecofluxo_oauth_google` ficar em `127.0.0.1` e falhar no callback em `localhost` com `INVALID_STATE`.

### 4.3 Modo 100% Vercel (sem Render — 2 projetos do mesmo repositório)

Se a equipe optar por publicar **somente na Vercel** (sem Render), crie **dois projetos** na Vercel apontando para o mesmo repositório (`laizafernandes/ecofluxog1`):

1. **Projeto Backend (`ecofluxo-backend`):**
   - **Root Directory:** `src/backend` *(usa automaticamente [`src/backend/api/index.js`](../../src/backend/api/index.js) e [`src/backend/vercel.json`](../../src/backend/vercel.json))*
   - **Environment Variables:** `NODE_ENV=production`, `TRUST_PROXY=1`, `PAINEL_URL=https://ecofluxog1-wflc.vercel.app`, `SUPABASE_URL`, `SUPABASE_CHAVE_SERVICO`, `SESSAO_SEGREDO` (≥ 32 chars), `MFA_CHAVE_CRIPTO` (≥ 32 chars), `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` (e opcionalmente `GEMINI_API_KEY`).
   - Copie a URL gerada (ex.: `https://ecofluxo-backend-xxxx.vercel.app`) e valide `https://ecofluxo-backend-xxxx.vercel.app/api/saude` → `{"ok":true}`.
2. **Projeto Frontend (`ecofluxog1-wflc` — já existente):**
   - **Root Directory:** `src/frontend`
   - **Environment Variables:** `BACKEND_URL=https://ecofluxo-backend-xxxx.vercel.app` *(sem barra final)*
   - Dispare um **Redeploy** (sem cache) do frontend para gravar o rewrite `/api/*` no build.

> **Importante (Google Cloud):** mesmo no modo 100% Vercel, a *Authorized redirect URI* no Google Cloud continua sendo **exclusivamente** a URL do **frontend** (`https://ecofluxog1-wflc.vercel.app/api/auth/google/callback`) — nunca a URL do projeto backend — para que os cookies `HttpOnly; SameSite=Lax; Secure` permaneçam *first-party*.
>
> **Limitação conhecida do modo somente Vercel:** funções serverless encerram após cada requisição HTTP, portanto a ingestão MQTT contínua (`EMQX Cloud :8883`) não roda 24/7 na Vercel (para ingestão ao vivo da bancada ESP32, execute o backend local com `npm start` / Docker Compose ou em container persistente).

---

## 5. Como Executar e Validar

### 5.1 Verificação rápida de configuração (sem expor segredos)
Após subir o backend e entrar como **gestor(a)**, acesse `GET /api/saude`:
```json
"googleOAuth": {
  "configurado": true,
  "redirectUri": "https://ecofluxog1-wflc.vercel.app/api/auth/google/callback"
}
```
Se `configurado` vier `false`, revise `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` e `PAINEL_URL` no Render.

### 5.2 Testes automatizados (unitários + integração HTTP)
```sh
cd src/backend
npm test

cd ../frontend
npm run typecheck
npm run build
```

### 5.3 Roteiro obrigatório de testes reais (Local e Produção — Chrome, Safari e Janela Anônima)
1. **Primeiro login com conta Google autorizada:** abra `/login` em janela anônima, clique em **Entrar com Google**, selecione a conta cadastrada em `public.profiles`, confirme o redirecionamento para a tela inicial do perfil e verifique em `public.profiles` que `google_sub` e `google_linked_at` foram gravados sem duplicar o registro.
2. **Segundo login (já vinculada):** faça logout, entre novamente com a mesma conta Google e confirme que o acesso é recuperado pelo `google_sub` sem duplicar linhas no banco.
3. **Cancelamento:** clique em **Entrar com Google**, clique em **Cancelar** (ou volte) na tela do Google e confirme a mensagem `"Login com Google cancelado."` (e botão destravado ao usar o botão Voltar do Chrome/Safari).
4. **Conta Google não autorizada:** tente entrar com uma conta Google que **não** está em `public.profiles` e confirme bloqueio com `"Esta conta Google não está cadastrada na plataforma. Fale com o administrador."` e registro `NO_PROFILE` em `public.audit_logs`.
5. **Persistência de sessão:** após login, atualize a página (`F5` / `Cmd+R`) e navegue entre telas do perfil — a sessão deve permanecer ativa.
6. **Proteção de rotas privadas:** tente acessar uma rota de outro perfil (ex.: `/indicadores` como gestor) e confirme HTTP `403` (*Acesso negado*); em outra janela anônima sem login, acesse `/ativos` e confirme redirecionamento para `/login?volta=%2Fativos` e `401` em `/api/visao-geral`.
7. **Logout e novo login:** clique em **Sair**, confirme que `/api/auth/sessao` passa a responder `401` e que o cookie antigo não funciona mais; realize um novo login com Google em seguida.
8. **Auditoria limpa (`RNF06`):** confira em `public.audit_logs` que os eventos `LOGIN_GOOGLE` gravam `route = 'GET /api/auth/google/callback'` **sem** `?code=` nem `?state=`.

---

## 6. Diagnóstico de Erros Comuns (Troubleshooting)

| Sintoma / Código | Causa provável | Solução |
|---|---|---|
| `redirect_uri_mismatch` (HTTP 400 na tela do Google) | A URI enviada pelo backend não coincide caractere por caractere com as *Authorized redirect URIs* no GCP | Conferir `googleOAuth.redirectUri` em `/api/saude` (gestor) e cadastrar exatamente a mesma URL no GCP (sem barra final, respeitando `https://` vs `http://`) |
| `Error 403: access_denied` (na tela do Google) | App em modo **Testing** no Google Auth Platform e a conta não está em *Test users* | Adicionar o e-mail em **Audience → Test users** ou publicar o app para **In production** |
| `invalid_client` (log do backend `[google-oauth] ... erro=invalid_client`) | `GOOGLE_CLIENT_ID` ou `GOOGLE_CLIENT_SECRET` inválidos, revogados ou com espaço extra | Reemitir/copiar as credenciais no GCP Clients, salvar no Render e reiniciar o serviço |
| `invalid_grant` (log do backend) | Código de autorização expirado, já usado (recarregamento do callback) ou `redirect_uri` divergente entre etapa 1 e etapa 2 | Iniciar novo fluxo a partir de `/login` e conferir se `PAINEL_URL`/`GOOGLE_REDIRECT_URI` são constantes |
| `Sessão de autenticação Google expirada ou inválida` (`INVALID_STATE`) | Cookie `ecofluxo_oauth_google` ausente (ex.: abriu `127.0.0.1:3001` com `PAINEL_URL=http://localhost:3001`, ou callback apontou para `onrender.com` em vez da Vercel, ou passaram > 5 min) | Alinhar o domínio aberto no navegador com `PAINEL_URL` e manter o callback no domínio do painel |
| `Esta conta Google não está cadastrada na plataforma` (`NO_PROFILE`) | Conta autenticou no Google, mas não existe linha correspondente em `public.profiles` | Executar `npm run usuario:google -- --email ... --nome ... --perfil ...` |
| `Esta conta já está vinculada a outra identidade Google` (`GOOGLE_ACCOUNT_MISMATCH`) | O perfil em `public.profiles` já tem um `google_sub` diferente salvo | Verificar se não é tentativa indevida; se for troca legítima de conta corporativa, limpar `google_sub = NULL` administrativamente via SQL no Supabase |
| `Não foi possível verificar a autenticação em 2 etapas` (`MFA_CHECK_FAILED`) | Migração `database/migracao-mfa-2fa.sql` não aplicada no Supabase ou banco indisponível | Executar `database/migracao-mfa-2fa.sql` no SQL Editor do Supabase |
| Logout ou alterações dão `403 Pedido recusado: origem não permitida` (`CSRF_BLOCKED`) | `PAINEL_URL` no Render ainda aponta para `http://localhost:3001` em vez de `https://ecofluxog1-wflc.vercel.app` | Atualizar `PAINEL_URL=https://ecofluxog1-wflc.vercel.app` no Render e reiniciar o serviço |

---

## 7. Manutenção e Rotação de Segredos

- **Rotação de `GOOGLE_CLIENT_SECRET`:** no Google Cloud Console → *Clients*, gere um novo secret mantendo o antigo ativo temporariamente, atualize `GOOGLE_CLIENT_SECRET` no Render, valide um login real e só então desative o secret antigo no GCP.
- **Desvinculação de conta Google:** caso um colaborador troque de conta Google corporativa mantendo o mesmo cadastro, um administrador com acesso `postgres`/`service_role` deve executar:
  ```sql
  UPDATE public.profiles SET google_sub = NULL, google_linked_at = NULL WHERE email = 'usuario@dominio.com';
  ```
- **Auditoria periódica:** eventos `LOGIN_GOOGLE` (`SUCCESS`, `LINK_CONFIRMATION_REQUIRED`, `MFA_REQUIRED`, `OAUTH_CANCELLED`, `INVALID_STATE`, `NO_PROFILE`, `EMAIL_NOT_VERIFIED`, `GOOGLE_ACCOUNT_MISMATCH`, `TOKEN_EXCHANGE_FAILED`) e `LOGIN_GOOGLE_LINK` (`SUCCESS`, `MFA_REQUIRED`, `INVALID_CREDENTIALS`, `INVALID_LINK_CHALLENGE`, `GOOGLE_ACCOUNT_MISMATCH`) ficam registrados em `public.audit_logs` com retenção legal de 180 dias (`database/retencao-auditoria.sql`).
