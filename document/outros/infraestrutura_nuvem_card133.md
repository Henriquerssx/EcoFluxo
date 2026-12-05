# Documentação Técnica — Cards #133 e #189
## Implementação e Deploy da Infraestrutura em Nuvem da Solução IoT (EcoFluxo)

**Projeto:** EcoFluxo | **Grupo:** 1 — HydroVolt | **Cliente Parceiro:** JLL  
**Sprints:** 03 e 04 | **Cards de Referência:** `#133 — SP03: Implementação e configuração da infraestrutura em nuvem da solução IoT` e `#189 — SP04: Deploy da plataforma em nuvem`  
**Revisor(a) da Entrega:** Ana  
**Data:** 17/11/2026 | **Versão:** 1.2 (atualizada em 25/11/2026 pelo card `#180` e em 01/12/2026 pelo card `#189`)

> **Situação atual (04/12/2026):** o painel e a API estão publicados na Vercel (modo *serverless*). A recepção contínua das medições MQTT ainda não está publicada na nuvem e roda localmente (`npm start` ou `docker compose`) durante o uso da bancada; as instruções do Render abaixo descrevem a publicação prevista para essa parte.

---

## 1. Arquitetura em Nuvem e Topologia de Rede

Em alinhamento integral com a seção `3.3.5 (Arquitetura da Solução)` da documentação do projeto, a infraestrutura em nuvem da plataforma **EcoFluxo** foi estruturada em serviços gerenciados (*Serverless / PaaS*) com **custo zero (R$ 0,00)** na fase de MVP, HTTPS ponta a ponta e zero exposição de credenciais no navegador (`RNF06`).

```mermaid
flowchart LR
    ESP["ESP32 DevKitC<br/>(Bancada / Campo JLL)"] -->|"Wi-Fi + MQTT/TLS :8883<br/>QoS 1 + ACL por tópico"| BROKER["EMQX Cloud<br/>(Serverless · us-east-1)"]
    BROKER -->|"MQTT/TLS :8883<br/>Assinatura jll/#"| RENDER["Backend Docker no Render<br/>(Express · src/backend)"]
    RENDER -->|"HTTPS / PostgREST<br/>service_role (só no servidor)"| SUPA[("Supabase Cloud<br/>PostgreSQL 15 · sa-east-1")]
    VERCEL["Painel Web / PWA na Vercel<br/>(Next.js 15 · src/frontend)"] -->|"HTTPS · rewrite /api/*<br/>BACKEND_URL"| RENDER
    USER["Operadores JLL<br/>(Técnico, Gestor, Consultor)"] <-->|"HTTPS :443<br/>Cookie HttpOnly + PWA"| VERCEL
```

> **Por que o backend roda no Render (Docker) separado da Vercel?** O backend (`src/backend`) mantém uma conexão **MQTT/TLS persistente** com o EMQX Cloud (`QoS 1`), executa o motor de alertas (`RF08`) e entrega atualizações ao vivo via **SSE** (`/api/eventos`). Como funções serverless têm vida curta, hospedar `src/backend/Dockerfile` no **Render** garante um único assinante gravando no Supabase (`#180`), enquanto a **Vercel** serve o painel Next.js/PWA com HTTPS automático e repassa `/api/*` ao Render no mesmo domínio (evitando problemas de cookies *cross-site*).
>
> **Limitação do Render Free Tier (MVP):** o plano `free` configurado em [`render.yaml`](../../render.yaml) entra em suspensão automática (*spin-down*) após ~15 minutos sem requisições HTTP de entrada — mesmo com a sessão MQTT aberta — interrompendo temporariamente a ingestão e a geração de alertas até que o próximo acesso HTTP desperte o serviço (*cold start*). Durante a suspensão, o ESP32 retém as leituras no cartão microSD e o EMQX Cloud mantém a sessão persistente (`QoS 1`). Para operação ininterrupta 24/7 em produção na JLL, é obrigatório utilizar um plano *always-on* (Render Starter/Standard ou contêiner dedicado).

---

## 2. Serviços Provisionados e Matriz de Custos (R$ 0,00 no MVP)

| Camada | Provedor / Serviço | Região / Plano | Recursos Provisionados | Custo Mensal |
| :--- | :--- | :--- | :--- | :---: |
| **Banco de Dados & Auth** | **Supabase Cloud** (PostgreSQL 15) | `sa-east-1` (São Paulo, BR) — *Free Tier* | 500 MB DB, 50.000 MAU Auth, PostgREST API, RLS nativo em 100% das tabelas. | **R$ 0,00** |
| **Broker MQTT Gerenciado** | **EMQX Cloud** (Serverless) | `us-east-1` (AWS) — plano gratuito | Porta TLS `8883` (e `8084` WSS), 1 milhão de minutos de sessão/mês, ACL por usuário. | **R$ 0,00** |
| **Backend Docker (Ingestão + API)** | **Render** (`render.yaml`) | Web Service Docker — *Free Tier* *(com spin-down após ~15 min sem HTTP; usar always-on em produção JLL)* | Build direto de `src/backend/Dockerfile`, HTTPS automático, *healthcheck* em `/api/saude`, cofre de segredos. | **R$ 0,00** |
| **Frontend Web / PWA** | **Vercel** (`src/frontend`) | Edge Global — *Hobby Tier* | Deploy contínuo Next.js via Git, HTTPS automático com certificado SSL, rewrite `/api/*` → Render, PWA instalável. | **R$ 0,00** |

---

## 3. Configuração Detalhada e Passo a Passo de Deploy (`#189`)

### 3.1 Banco de Dados e Autenticação (Supabase — Já Provisionado)
* **Endpoint:** `https://<project-ref>.supabase.co` (configurado apenas em `SUPABASE_URL` no cofre do Render).
* **Região:** `sa-east-1` (São Paulo).
* **Esquema, Migrações e Retenção:** aplicar `database/schema.sql`, `database/seeds.sql` (ou `database/migracao-envio-sd.sql` em base existente), `database/migracao-mfa-2fa.sql` (verificação em 2 etapas `2FA/MFA`, `#206`), `database/retencao-auditoria.sql` (política de retenção de 180 dias em `public.audit_logs` — `RNF06` / Marco Civil Art. 15, `#204`) e criar as contas dos três perfis (`RF01`).
* **Redirect URLs (após publicar a Vercel):** em **Supabase > Authentication > URL Configuration > Redirect URLs**, adicione:
  * `https://<seu-app>.vercel.app/redefinir-senha`
* **Segurança:** *Row Level Security* (RLS) habilitado em todas as tabelas públicas.

### 3.2 Broker MQTT em Nuvem com TLS (EMQX Cloud — Já Provisionado)
* **Protocolo:** MQTT sobre TLS na porta `8883` (`mqtts://...:8883`), `QoS 1`.
* **ACL:** credencial do ESP32 (`esp32-bancada-01`) restrita a `jll/predio-01/bancada-01/#`; credencial exclusiva do backend com `Subscribe` e `Publish` em `jll/#`.
* **Atenção:** evite manter o backend local (`npm start` ou Docker local) e o backend na nuvem conectados ao mesmo tempo; o Blueprint `render.yaml` define `MQTT_CLIENT_ID=ecofluxo-backend-cloud-01` para não colidir com o cliente local, mas dois ingestores ativos simultaneamente gravariam no mesmo banco.

### 3.3 Backend Docker no Render (`render.yaml`)
O repositório inclui o Blueprint [`render.yaml`](../../render.yaml) na raiz, apontando para [`src/backend/Dockerfile`](../../src/backend/Dockerfile):

> **Nota para o GitLab institucional (`git.inteli.edu.br`):** como o Render e a Vercel não conectam por OAuth diretamente em instâncias *self-hosted* do GitLab, o deploy pode ser feito conectando um **repositório espelho no GitHub** contendo apenas a solução web (`src/backend`, `src/frontend`, `render.yaml` e `docker-compose.yml`, sem arquivos `.env`) **ou** via imagem Docker (`linux/amd64`) no Docker Hub (*Existing Image*) combinada à **Vercel CLI** (`npx vercel --prod`).

1. Acesse [render.com](https://render.com/), conecte o repositório web no GitHub e escolha **New > Blueprint** (selecionando `render.yaml`) ou **New > Web Service** com runtime **Docker** (*Root Directory* `src/backend`, ou vazio com *Dockerfile Path* `./src/backend/Dockerfile` e *Docker Build Context* `./src/backend`).
2. O backend detecta automaticamente a variável `PORT` injetada pelo Render e faz bind em `0.0.0.0`.
3. **Política de `TRUST_PROXY` (Vercel → Render → Express):**
   * Na topologia de produção existem **2 saltos** de proxy reverso (*Vercel Edge* → *Render Proxy* → *Express*).
   * O Blueprint inicia com `TRUST_PROXY="1"` por segurança defensiva: enquanto o endereço `*.onrender.com` permanecer acessível diretamente pela internet, usar `2` permitiria forjar o primeiro salto de `X-Forwarded-For` em requisições diretas ao Render. Porém, com `1`, `req.ip` enxerga o IP de saída da Edge da Vercel (compartilhando o limite de `express-rate-limit` e registrando o IP da Vercel em `audit_logs`).
   * **Ação recomendada após publicar:** valide o cabeçalho `X-Forwarded-For` e o campo `ip_address` em `public.audit_logs` no ambiente online; caso confirme que o acesso ocorre exclusivamente pelo domínio da Vercel (ou ao restringir o acesso direto ao backend), ajuste `TRUST_PROXY="2"` no painel do Render.
4. Preencha os **segredos obrigatórios e opcionais** em **Environment** no painel do Render (nunca no repositório):

| Variável no Render | Obrigatória? | Descrição |
| :--- | :---: | :--- |
| `SUPABASE_URL` | Sim | URL do projeto Supabase (`https://<ref>.supabase.co`) |
| `SUPABASE_CHAVE_SERVICO` | Sim | Chave `service_role` do Supabase (exclusiva do servidor) |
| `MQTT_URL` | Sim | Endereço TLS do EMQX Cloud (`mqtts://<host>:8883`) |
| `MQTT_USUARIO` | Sim | Usuário do backend no EMQX Cloud (`Subscribe` + `Publish` em `jll/#`) |
| `MQTT_SENHA` | Sim | Senha do usuário MQTT do backend |
| `SESSAO_SEGREDO` | Sim | Segredo aleatório ≥ 32 chars (obrigatório em `NODE_ENV=production` — `#204`; gerado via `generateValue: true` no Blueprint) |
| `MFA_CHAVE_CRIPTO` | Sim | Chave AES-256-GCM ≥ 32 chars para cifrar segredos TOTP em `public.user_mfa` (obrigatória em `NODE_ENV=production` — `#206`; gerada via `generateValue: true` no Blueprint) |
| `PAINEL_URL` | Sim | URL pública HTTPS da Vercel (`https://<seu-app>.vercel.app`), usada em proteção CSRF, recuperação de senha e callback Google OAuth |
| `GOOGLE_CLIENT_ID` | Opcional | Client ID OAuth 2.0 Web do Google Cloud Console (`#205`) |
| `GOOGLE_CLIENT_SECRET` | Opcional | Client Secret OAuth 2.0 Web do Google Cloud Console (`#205`) |
| `GOOGLE_REDIRECT_URI` | Opcional | Sobrescreve `PAINEL_URL/api/auth/google/callback` quando necessário (`#205`) |
| `GEMINI_API_KEY` | Opcional | Chave Google AI Studio para a Luna com IA (sem ela, usa regras locais) |

5. Após o deploy concluir, valide `https://<seu-backend>.onrender.com/api/saude` — deve retornar HTTP `200` com `{"ok":true}`.

### 3.4 Frontend Next.js e PWA na Vercel (`src/frontend`)
O painel web (`src/frontend`) **não se comunica diretamente com o Supabase** e **não usa chaves `NEXT_PUBLIC_SUPABASE_*`**. Toda chamada `/api/*` é repassada no servidor Next.js (`rewrites` em `next.config.ts` e `middleware.ts`) para `BACKEND_URL`:

1. Acesse [vercel.com](https://vercel.com/), importe o repositório e defina **Root Directory** = `src/frontend` (Framework Preset: **Next.js**, reforçado por [`src/frontend/vercel.json`](../../src/frontend/vercel.json)).
2. Em **Project Settings > Environment Variables**, adicione apenas uma variável:

| Variável na Vercel | Valor | Observação |
| :--- | :--- | :--- |
| `BACKEND_URL` | `https://<seu-backend>.onrender.com` | Sem barra no final; lida no build (rewrites `/api/*`) e em runtime (`middleware.ts`). |

3. Faça o deploy e copie a URL HTTPS gerada pela Vercel (`https://<seu-app>.vercel.app`).
4. Volte ao **Render** e atualize `PAINEL_URL=https://<seu-app>.vercel.app`.
5. Atualize os provedores de autenticação externos com a URL de produção:
   * **Supabase > Authentication > URL Configuration > Redirect URLs:** adicione `https://<seu-app>.vercel.app/redefinir-senha`.
   * **Google Cloud Console > APIs & Services > Credentials > OAuth 2.0 Client (`#205`):** adicione `https://<seu-app>.vercel.app/api/auth/google/callback` em **Authorized redirect URIs** (caso o Login com Google esteja habilitado no Render).
   * Se alterar `BACKEND_URL` na Vercel depois, dispare um **Redeploy** sem cache porque o Next.js grava os rewrites no build.

### 3.5 PWA Instalável e Offline (`#187` / Critério de Aceite #4)
A aplicação é servida como **Progressive Web App (PWA)** instalável diretamente a partir da URL HTTPS de produção, integrando os artefatos de PWA do card `#187` com os cabeçalhos de produção da Vercel:
* **Web App Manifest:** [`src/frontend/public/manifest.webmanifest`](../../src/frontend/public/manifest.webmanifest) publicado em `/manifest.webmanifest` (`display: standalone`, `orientation: any`, `start_url: /login`, `theme_color: #0B4A5A`, ícones PNG `192×192`, `512×512` e *maskable*), servido com `Cache-Control: no-cache` em [`src/frontend/vercel.json`](../../src/frontend/vercel.json) e [`src/frontend/next.config.ts`](../../src/frontend/next.config.ts).
* **Ícones binários PNG:** [`src/frontend/public/icons/`](../../src/frontend/public/icons/) (`icon-192.png`, `icon-512.png`, `icon-maskable-512.png`, `apple-touch-icon.png` e `favicon-32.png`).
* **Service Worker com isolamento por conta (`RNF06`):** [`src/frontend/public/sw.js`](../../src/frontend/public/sw.js), servido com `Cache-Control: no-cache, no-store, must-revalidate` e `Service-Worker-Allowed: /` tanto em [`src/frontend/vercel.json`](../../src/frontend/vercel.json) quanto em [`src/frontend/next.config.ts`](../../src/frontend/next.config.ts), e gerenciado por [`src/frontend/lib/pwa.ts`](../../src/frontend/lib/pwa.ts) (cache por conta limpa ao sair e fila offline idempotente).

---

## 4. Segurança em Nuvem e Gestão de Segredos (`RNF06`)

1. **Zero Credenciais no Repositório e no Frontend:** chaves do Supabase (`service_role`), credenciais EMQX, segredo JWT, credenciais OAuth Google e chave do Gemini ficam exclusivamente no cofre do Render (`sync: false` em `render.yaml`). A Vercel recebe apenas a URL pública `BACKEND_URL`.
2. **Cookies e Proteção CSRF em Produção:** como `/api/*` passa pelo rewrite da Vercel no mesmo domínio do painel, o cookie de sessão trafega como *first-party* com `HttpOnly; SameSite=Lax; Secure` (ativado automaticamente sobre HTTPS), e `protegerOrigem` valida `Origin` contra `PAINEL_URL`.
3. **Criptografia em Trânsito:**
   * ESP32 $\leftrightarrow$ EMQX Cloud: **MQTT over TLS 1.2/1.3 (Porta 8883)**.
   * Navegador $\leftrightarrow$ Vercel $\leftrightarrow$ Render $\leftrightarrow$ Supabase: **HTTPS (TLS)** + `Strict-Transport-Security` (HSTS) + CSP restritiva.
4. **Conformidade LGPD e Marco Civil (Art. 15):** banco em `sa-east-1` (São Paulo), RLS em 100% das tabelas e retenção de 180 dias em `public.audit_logs` (`database/retencao-auditoria.sql`).

---

## 5. Checklist de Validação Pós-Deploy

- **URL publicada do painel (Vercel):** https://ecofluxog1-wflc.vercel.app/ *(proxy `/api/*` configurado com `BACKEND_URL=https://ecofluxog1.vercel.app`)*
- **Validações já concluídas em produção (04/12/2026):**
  - `https://ecofluxog1-wflc.vercel.app/api/saude` respondendo **HTTP `200`** (`{"ok":true}`) via rewrite HTTPS para o backend.
  - Redirecionamento para `/login`, autenticação de gestora (`facilities_coordinator`) inclusive via **Login com Google**, persistência de sessão após recarregamento, logout e novo login validados.
- **Pendência explícita de produção (ingestão MQTT ao vivo):** na publicação atual em modo *serverless* na Vercel (sem contêiner persistente no Render), a assinatura contínua no EMQX Cloud (`8883`) não permanece ativa 24/7; portanto, o item 3 abaixo (recebimento ao vivo de telemetria e alertas vindos do ESP32 em nuvem) permanece pendente da subida do contêiner persistente (Render/Docker *always-on*) ou execução local do backend durante a bancada.

1. Acessar https://ecofluxog1-wflc.vercel.app/ (redireciona para `/login` sobre HTTPS com cadeado válido).
2. Testar login dos **três perfis** (`gestor`, `consultor` e `tecnico`) — e opcionalmente o botão **Entrar com Google** (`#205`) — confirmando que rotas de outro perfil retornam `403` (Acesso negado) e conferindo o `ip_address` registrado em `public.audit_logs` para decidir entre `TRUST_PROXY=1` ou `2`.
3. Com o backend rodando em serviço persistente (Docker/Render), ligar o **ESP32** (ou publicar via MQTTX Web no EMQX Cloud) e verificar atualização ao vivo de telemetria e alertas no dashboard e em `https://ecofluxog1-wflc.vercel.app/api/saude` (logado como gestor).
4. Abrir `/icons/icon-192.png`, `/icons/icon-512.png`, `/manifest.webmanifest` e **DevTools > Application > Manifest / Service Workers** (ou menu **Instalar aplicativo** no Chrome/Android) para confirmar a instalabilidade da PWA.

---

## 6. Rastreabilidade com Requisitos da Solução

| Requisito | Atendimento na Infraestrutura em Nuvem |
| :--- | :--- |
| **`RF01`** (Autenticação e RBAC) | Login dos 3 perfis (e-mail/senha e Google OAuth opcional) via Supabase Auth + JWT em cookie `HttpOnly; SameSite=Lax; Secure` sobre HTTPS. |
| **`RF03` / `RN07`** (Resiliência offline) | EMQX Cloud com `QoS 1` (`PUBACK`) + desduplicação `uq_telemetry_dedup` no Supabase (absorve inclusive períodos de *spin-down* do plano gratuito do Render no MVP). |
| **`RF05`** (Ingestão MQTT) | Backend Docker no Render assinando `jll/#` via MQTT/TLS `8883` e persistindo no Supabase (com migração prevista para plano *always-on* em produção 24/7 na JLL). |
| **`RNF02`** (Desempenho) | Supabase em `sa-east-1` + SSE sem compressão (`compress: false`) para atualização em tempo real. |
| **`RNF06`** (Segurança) | HTTPS obrigatório, HSTS, CSP, TLS `8883`, RLS em 100% das tabelas, retenção 180 d (`retencao-auditoria.sql`), `TRUST_PROXY` controlado e zero segredos no Git ou frontend. |
| **`RNF08`** (Portabilidade) | Infraestrutura declarativa (`render.yaml`, `vercel.json`, Docker multi-stage) e PWA instalável em desktop e celular (`orientation: any`). |
