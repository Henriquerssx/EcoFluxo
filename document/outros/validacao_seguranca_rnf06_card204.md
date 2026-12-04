# Validação de Segurança e Conformidade RNF06 — Card #204

**Projeto:** EcoFluxo | **Grupo:** HydroVolt (Grupo 1) | **Parceiro:** JLL  
**Card:** `#204 — SP4 - Adequação de segurança e conformidade RNF06 da plataforma`  
**Requisitos vinculados:** `RF01`, `RN01`, `RNF06`, `RNF07`  
**Data:** 01/12/2026

---

## 1. Matriz de Conformidade do RNF06 (Critérios a–f)

Consolidação da auditoria técnica realizada sobre a branch `develop` frente aos seis critérios definidos na **Seção 3.3.3.2** de [`document/documentacao.md`](../documentacao.md):

| Critério RNF06 | Meta da Documentação | Implementação e Evidência no Repositório | Status |
| :--- | :--- | :--- | :---: |
| **(a) Acesso por perfil (RBAC)** | 100% das rotas fora do perfil retornam `HTTP 403` sem dados; sem sessão retornam `HTTP 401` ou redirecionam ao `/login`; áreas alinhadas ao **Quadro 3**. | `src/backend/middlewares/acesso.js` (`autenticar`, `exigirPerfil`, `protegerOrigem`), `src/backend/routes/apiRoutes.js`, `src/backend/models/sessao.js`, `src/frontend/lib/acesso.ts`, `src/frontend/middleware.ts`. Testes automatizados em `src/backend/tests/sessao.test.js`. Divergências residuais em `document/documentacao.md` (`RF01`, `Tabela 9` RTM para `RF01`/`RF12`/`RF13`) alinhadas ao **Quadro 3** neste card. | **Atendido** |
| **(b) Senhas** | 100% em hash bcrypt (`$2...`) no Supabase Auth; zero senhas de teste no repositório e nos logs. | Autenticação delegada ao Supabase Auth (`src/backend/services/authService.js`); política de senha forte (`10–128` chars, letra e número) validada com `zod`; `usuariosTeste.js` lê `SENHA_TESTE_*` apenas do `.env` local; `.gitlab-ci.yml` (`secret_scan`) bloqueia commit de `.env`, `segredos.h` e chaves privadas. | **Atendido** |
| **(c) Sessão** | Cookie `ecofluxo_sessao` com `HttpOnly`, `Secure` (em HTTPS) e `SameSite=Lax`, inacessível via `document.cookie`; sessão assinada no servidor. | JWT HS256 (`jose`) emitido exclusivamente pelo backend Express (`src/backend/models/sessao.js`, `authController.js`); validação *fail-fast* de `SESSAO_SEGREDO` (≥ 32 chars) em `NODE_ENV=production` adicionada em `authService.js`; revogações (`LOGOUT`, `PASSWORD_RESET`), bloqueio por força bruta (`tentativas`) e uso único de link de recuperação (`linksUsados`) remontados de `public.audit_logs` na inicialização (`carregarRevogacoes`). | **Atendido** |
| **(d) Comunicação** | Redirecionamento `HTTP → HTTPS` com certificado válido; MQTT exclusivamente por TLS (`8883`) com credencial individual e ACL por tópico. | **MQTT/TLS:** validado no EMQX Cloud (`mqtts://kf92b66e.ala.us-east-1.emqxsl.com:8883`, `emqxsl-ca.crt`, ACL por dispositivo — Seção 3.4.3.22). **HTTPS da plataforma web:** `HSTS` e detecção de `x-forwarded-proto=https` prontos no código (`next.config.ts`, `authController.js`); validado em produção na Vercel em 04/12/2026: `http://` redireciona para `https://` (HTTP 308), com certificado válido e o cabeçalho `Strict-Transport-Security`. | **Atendido** |
| **(e) Banco e chaves** | RLS ativo em 100% das tabelas; consultas com chave `anon` sem login retornam vazio; zero segredos no repositório ou enviados ao navegador. | `database/schema.sql` habilita RLS em **100% das tabelas**: as 10 do `schema.sql` (`profiles`, `locations`, `assets`, `asset_thresholds`, `devices`, `telemetry`, `device_boots`, `alerts`, `daily_consolidations`, `audit_logs`) e as 4 criadas pelas migrações (`user_mfa`, `fechamentos_diarios`, `sensores_agua_escolhas` e `telemetry_migracao_sd`), sem políticas permissivas para `anon`; `SUPABASE_CHAVE_SERVICO` usada apenas no servidor (`src/backend/database/supabase.js`); Dockerfiles executam com usuário não privilegiado `USER node`; `secret_scan` automatizado em `.gitlab-ci.yml`. | **Atendido** |
| **(f) Registro de acessos e retenção (180 dias)** | Eventos de login, falha, saída, acesso negado e troca de senha registrados em `audit_logs` com usuário, IP, data/hora, rota e resultado; expurgo automático após 6 meses (180 dias — Marco Civil Art. 15). | `src/backend/services/auditoriaService.js` registra todos os eventos em `public.audit_logs` (usando apenas `dominio` e `email_hash` SHA-256 em falhas, sem senha nem e-mail em texto plano). Rotina de expurgo de 180 dias implementada em dupla camada: [`database/retencao-auditoria.sql`](../../database/retencao-auditoria.sql) (função `public.expurgar_audit_logs(180)` + agendamento `pg_cron` diário) e `expurgarLogsAntigos()` / `iniciarRetencaoAuditoria()` no backend (`auditoriaService.js` + `server.js`), coberta por teste automatizado em `auth.test.js`. | **Atendido** |

---

## 2. Auditoria de Cabeçalhos HTTP e Proteções de Aplicação

### Backend (`src/backend/server.js`, `middlewares/acesso.js`, `routes/apiRoutes.js`)
* `app.disable('x-powered-by')` — remove assinatura do framework.
* `app.set('trust proxy', …)` com o valor da variável `TRUST_PROXY` (padrão `'loopback, linklocal, uniquelocal'`; na Vercel, 1 salto) — leitura segura de `req.ip` e `x-forwarded-proto` apenas atrás de proxies internos confiáveis.
* `helmet` com `Content-Security-Policy: default-src 'none'; frame-ancestors 'none'` na API.
* Proteção CSRF ativa em `POST`/`PUT`/`PATCH`/`DELETE` (`protegerOrigem`): valida `Origin` contra `PAINEL_URL` (bloqueando `Origin: null`) e `Sec-Fetch-Site: same-origin`, registrando violações como `CSRF_BLOCKED` em `audit_logs`.
* Rate limiting por IP (`600 req/min` global, `20 falhas/15 min` no login, `5 req/h` na recuperação de senha) + bloqueio por conta após 5 erros seguidos (persistido via `audit_logs`).

### Frontend (`src/frontend/next.config.ts`, `middleware.ts`)
* `poweredByHeader: false` e proxy `/api/* → BACKEND_URL` (mantendo comunicação *same-origin* no navegador).
* Cabeçalhos aplicados em todas as rotas (`/:caminho*`):
  * `Content-Security-Policy`: `default-src 'self'`, `object-src 'none'`, `base-uri 'self'`, `form-action 'self'`, `frame-ancestors 'none'`. *(Nota técnica: `'unsafe-inline'` em `script-src` é mantido por requisito da hidratação padrão do Next.js; a migração para CSP baseado em `nonce` por requisição fica registrada como evolução futura.)*
  * `X-Frame-Options: DENY`
  * `X-Content-Type-Options: nosniff`
  * `Referrer-Policy: strict-origin-when-cross-origin`
  * `Permissions-Policy: microphone=(self), camera=(), geolocation=(), payment=(), usb=()`
  * `Strict-Transport-Security: max-age=63072000; includeSubDomains`
  * `Cross-Origin-Opener-Policy: same-origin` *(Nota para `#205`: o fluxo de Login com Google deverá usar redirect server-side para preservar `COOP: same-origin` sem precisar liberar popups.)*
* Páginas públicas de autenticação (`/login`, `/recuperar-senha`, `/redefinir-senha`) recebem `Cache-Control: no-store` e `X-Robots-Tag: noindex, nofollow`.

---

## 3. Roteiro de Execução das Validações

### 3.1. Testes automatizados do backend e verificação de tipos
```sh
cd src/backend && npm ci && npm test
cd ../frontend && npm ci && npm run typecheck
```

### 3.2. Aplicar e validar o expurgo de 180 dias no Supabase (`RNF06-f`)
1. No **SQL Editor** do Supabase, execute o script [`database/retencao-auditoria.sql`](../../database/retencao-auditoria.sql).
2. Confirme a criação da função `public.expurgar_audit_logs(180)` (e do job `expurgo_audit_logs_180d` caso `pg_cron` esteja ativo).
3. Para evidenciar o critério `(f)` do `RNF06`, execute as consultas de validação comentadas no bloco **3** do próprio arquivo SQL (inserção de linha de teste com `181 dias` → `SELECT public.expurgar_audit_logs(180);` → confirmação de remoção).

### 3.3. Checklist final pós-deploy em nuvem (dependência `#189`)
Assim que o deploy em nuvem (`#189`) estiver publicado:
- [ ] Confirmar que `NODE_ENV=production` e `SESSAO_SEGREDO` (≥ 32 caracteres aleatórios) estão configurados no ambiente de nuvem.
- [ ] Verificar redirecionamento `http:// → https://` com certificado TLS válido (`curl -I http://<dominio>`).
- [ ] Confirmar no DevTools do navegador que `ecofluxo_sessao` exibe `HttpOnly`, `Secure` e `SameSite=Lax`, e que `document.cookie` não expõe o token.
