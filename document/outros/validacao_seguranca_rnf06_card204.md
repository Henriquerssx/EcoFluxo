# Validação de Segurança e Conformidade RNF06

**Projeto:** EcoFluxo | **Grupo:** HydroVolt (Grupo 1) | **Parceiro:** JLL  
**Requisitos vinculados:** `RF01`, `RF03`, `RF05`, `RF07`, `RF08`, `RN01`, `RNF06`, `RNF07`  
**Data:** 01/12/2026 *(atualizado em 16/12/2026 — Card #275)*

---

## 1. Matriz de Conformidade do RNF06 (Critérios a–f)

Consolidação da auditoria técnica realizada na plataforma frente aos seis critérios definidos na **Seção 3.3.3.2** de [`document/documentacao.md`](../documentacao.md):

| Critério RNF06 | Meta da Documentação | Implementação e Evidência no Repositório | Status |
| :--- | :--- | :--- | :---: |
| **(a) Acesso por perfil (RBAC)** | 100% das rotas fora do perfil retornam `HTTP 403` sem dados; sem sessão retornam `HTTP 401` ou redirecionam ao `/login`; áreas alinhadas ao **Quadro 3**. | `src/backend/middlewares/acesso.js` (`autenticar`, `exigirPerfil`, `protegerOrigem`), `src/backend/routes/apiRoutes.js`, `src/backend/models/sessao.js`, `src/frontend/lib/acesso.ts`, `src/frontend/middleware.ts`. Testes automatizados em `src/backend/tests/sessao.test.js`. Divergências residuais em `document/documentacao.md` (`RF01`, `Tabela 9` RTM para `RF01`/`RF12`/`RF13`) alinhadas ao **Quadro 3**. | **Atendido** |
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
  * `Cross-Origin-Opener-Policy: same-origin` *(Nota técnica: o fluxo de Login com Google utiliza redirect server-side para preservar `COOP: same-origin` sem precisar liberar popups.)*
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

### 3.3. Checklist final pós-deploy em nuvem
Assim que o deploy em nuvem estiver publicado:
- [ ] Confirmar que `NODE_ENV=production` e `SESSAO_SEGREDO` (≥ 32 caracteres aleatórios) estão configurados no ambiente de nuvem.
- [ ] Verificar redirecionamento `http:// → https://` com certificado TLS válido (`curl -I http://<dominio>`).
- [ ] Confirmar no DevTools do navegador que `ecofluxo_sessao` exibe `HttpOnly`, `Secure` e `SameSite=Lax`, e que `document.cookie` não expõe o token.

---

## 4. Hardening de Segurança IoT (Firmware, MQTT, Portal Wi-Fi e Sincronização — Card #275)

Consolidação das correções aplicadas no firmware (`src/firmware/prototipo-fisico/sketch/`) e no backend (`src/backend/`) em resposta à revisão de segurança IoT da Sprint 5 (autenticação/autorização MQTT, portal cativo HTTP, comandos transitórios vs. retidos, sincronização e integridade de armazenamento).

### 4.1. Matriz de Riscos, Controles e Evidências em Código

| Achado / Ponto de Verificação | Controle Implementado | Arquivos e Mecanismos |
| :--- | :--- | :--- |
| **Isolamento entre dispositivos e privilégio mínimo no EMQX** | Conexões anônimas desabilitadas; credenciais individuais por cliente; `mqttx-web` restrito a `Subscribe` (somente leitura em `jll/#`); conta do ESP32 publica apenas em saídas (`telemetria`, `telemetria/lote`, `status`, `evento/#`, `sync/pedido`) e assina apenas entradas (`comando`, `comando/buzzer`, `sync/resposta`); apenas `ecofluxo-backend` publica comandos e `sync/resposta`; negação global em `#`. | `document/documentacao.md` (Seção `3.4.3.22`, Tabela 27) + validação de origem por tópico no backend (`ingestaoService.js`: `origemConfere()`). |
| **Perda de distinção entre tópicos de controle (LED vs. buzzer)** | `recebeDados()` registra `ORIGEM_LED` ou `ORIGEM_BUZZER` em cada `MensagemComando`. `executa()` exige correspondência estrita (`led_alerta` somente em `{base}/comando`; `buzzer` somente em `{base}/comando/buzzer`), rejeitando cruzamentos (`topico_incompativel`) sem alterar GPIO. | `rede.h`, `rede.cpp` (`recebeDados`), `comandos.cpp` (`executa`). |
| **Comandos antigos na reconexão ou atrasados em fila QoS 1** | Separação explícita entre estado persistente (`led_alerta` e `buzzer off`, publicados com `retain: true`) e eventos transitórios (`buzzer on` e `bipe`, publicados com **`retain: false`** e `ts` em segundos). Como defesa em profundidade, o firmware também descarta qualquer `on`/`bipe` retido (`retido_transitorio`), valida o campo `ts` (atualmente opcional para compatibilidade na janela de transição do deploy, planejado como obrigatório após a atualização conjunta) contra `TTL_COMANDO_TRANSITORIO_S = 60 s` quando o NTP está sincronizado (`comando_expirado` / `timestamp_futuro` / `ts_invalido`), e deduplica IDs recentes em buffers circulares de 8 entradas (`bipesRecentes` em `comandos.cpp` e `alertasBuzzerConcluidos` em `saidas.cpp`, verificado antes de interromper qualquer bipe ativo e impedindo *replay* mesmo em sequências intercaladas `A → B → A`). | `config.h`, `comandos.cpp`, `saidas.cpp`, `motorAlertasService.js` (`comandoBuzzer`, `comandoBipe`), `motor.test.js`. |
| **Auditoria correlacionada de descartes de comando** | Todo descarte por fila cheia, fragmentação, tamanho excessivo ou regra de segurança (`topico_incompativel`, `retido_transitorio`, `comando_expirado`, `timestamp_futuro`, `ts_invalido`, `bipe_duplicado`, `alerta_ja_concluido`) é registrado na Serial e publicado em `{base}/evento/comando` com `motivo` e `origem` (em lotes acumulados antes da publicação, `motivo`/`origem` registram o descarte mais recente enquanto `descartados`/`total` preservam a contagem exata), sendo persistido pelo backend em `public.audit_logs` (`acao = 'comando_descartado'`). Como `buzzer on` é publicado sem `retain`, reconexões normais não geram falsos-positivos em `audit_logs`. | `comandos.cpp` (`ignora`, `tratarMensagemRecebida`), `rede.cpp` (`descartesRede`), `ingestaoService.js`, `ingestao.test.js`. |
| **Desligamento do buzzer durante falha de Wi-Fi ou broker** | O temporizador de 5 s (`DURACAO_BUZZER_MS` e `DURACAO_AVISO_MS`) executa localmente em `atualizaBuzzer()` via `millis()` no `loop()`, sem qualquer dependência de rede. Ao concluir o prazo, força `digitalWrite(PINO_BUZZER, LOW)` e registra na Serial a duração real em ms, o estado final `saida=LOW` e o estado da rede (`wifi=ON/OFF, mqtt=ON/OFF`). | `saidas.cpp` (`atualizaBuzzer`). |
| **Portal Wi-Fi contra CSRF, DNS rebinding e acesso por outra interface** | Restrição estrita à interface SoftAP (`pelaRedeDoPortal()` compara `localIP() == WiFi.softAPIP()`); validação obrigatória de `Host` em `GET /` e `GET /status` (redirecionando com `302` para `http://<SoftAP>/` em qualquer `Host` divergente para impedir vazamento do token via DNS rebinding) e em todos os `POST`s (rejeitando inclusive `Host` ausente com `403`); token temporário de 128 bits (`32` hex via `esp_fill_random`, comparado em tempo constante, regenerado a cada abertura física pelo botão e rotacionado/bloqueado após salvar); validação de `Origin` (bloqueando `Origin: null` e origens externas) e `Referer` em `origemDoPortal()`; migração de todas as ações mutáveis (`/salvar`, `/usar`, `/procurar`, `/novo`) para `POST` com `HTTP 405 Method Not Allowed` em `GET`; cabeçalhos defensivos (`Cache-Control: no-store`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`, `Content-Security-Policy`). | `rede.cpp` (`novoToken`, `tokenPortalValido`, `concluiTeste`), `portal.cpp` (`hostDoPortal`, `enviaCabecalhosSeguranca`, `pelaRedeDoPortal`, `origemDoPortal`, `comToken`, `registraRotas`). |
| **Consistência atômica das credenciais Wi-Fi na NVS** | `gravaRede()` persiste versão, SSID, senha e checksum FNV-1a numa única operação `putBytes` (`RegistroRede` v2, chave `"rede"`), eliminando risco de SSID novo combinado com senha antiga em caso de queda durante a escrita. | `rede.cpp` (`RegistroRede`, `gravaRede`, `carregaRede`). |
| **Origem e validade da resposta de sincronização (`sync/resposta`)** | Apenas `ecofluxo-backend` possui `Publish` em `sync/resposta` (Tabela 27) e publica explicitamente com `{ retain: false }`. O firmware rejeita mensagens retidas em `sync/resposta` (`recebeDados()`), exige correspondência com o nonce aleatório de 31 bits (`pedidoAtual`), e zera `pedidoAtual = 0` ao consumir a resposta ou iniciar nova sessão (descartando respostas fora da janela de espera). | `rede.cpp` (`recebeDados`), `comandos.cpp` (`trataRespostaSync`), `envio.cpp` (`publicaPedido`, `aoReceberSync`, `novaSessao`), `syncService.js`, `sync.test.js`. |
| **Prevenção de status `"online"` enganoso sem canal de comando** | `aoAssinar()` só publica `"online"` após receber `SUBACK` aceito para todas as 3 assinaturas; recusa (`0x80` / erro) ou vencimento de `PRAZO_SUBACK_MS` (`10 s`) enfileira `"sem_comando"` de forma não bloqueante (`esp_mqtt_client_enqueue`), com estado de assinatura protegido por `portMUX_TYPE` entre a tarefa `esp_mqtt` e o `loop()` e distinção no portal entre recusa de ACL (`FALHA_ASSINATURA`) e timeout (`FALHA_BROKER`). | `config.h`, `rede.cpp` (`aoAssinar`, `verificaPrazoAssinaturas`, `muxMqtt`). |
| **Mensagens fragmentadas, acima de 128 B e fila de 4 posições cheia** | `recebeDados()` descarta payloads maiores que `MAX_PAYLOAD_COMANDO` (`128 B`) ou fragmentados (`data_len != total_data_len`) na entrada **sem enfileirá-los** em `filaComandos` (impedindo que rajadas malformadas expulsem comandos válidos como `off` ou dupliquem contagem), contabilizando-os via `DescarteRede` protegido por `portMUX_TYPE`; quando a fila de 4 posições enche com comandos válidos, descarta a ordem mais antiga para preservar o comando mais recente e envia auditoria em `evento/comando`. | `rede.h`, `rede.cpp` (`recebeDados`, `descartesRede`), `comandos.cpp` (`executa`, `tratarMensagemRecebida`). |
| **Prevenção de truncamento silencioso de tópicos** | `static_assert` em tempo de compilação para os 5 tópicos (`topicoBase`, `topicoStatus`, `topicoComando`, `topicoComandoBuzzer`, `topicoSync`) e checagem em tempo de execução dos retornos de `snprintf` e `montaTopico()` em `iniciaRede()` e `publicaMqtt()`. | `rede.cpp`. |
| **Separação entre TLS em trânsito e segredos armazenados + revogação** | Em trânsito: MQTT sobre TLS (porta `8883`) com CA fixa (`MQTT_CA_CERT`) e verificação de hostname (`esp-tls`), recusando certificados inválidos. Em repouso: a senha Wi-Fi na NVS e as credenciais em `segredos.h` ficam sem criptografia de flash no MVP (decisão documentada na Seção `3.4.3.24` de `document/documentacao.md`); em caso de perda/comprometimento da placa, a conta MQTT é revogada imediatamente em *EMQX Cloud → Access Control → Authentication* e a senha da rede Wi-Fi local é rotacionada. | `rede.cpp` (`cfg.broker.verification.certificate`), `document/documentacao.md` (Seções `3.4.3.22` e `3.4.3.24`). |

### 4.2. Verificações Automatizadas (Código e CI)
- **Suíte C++ versionada do firmware (`src/firmware/prototipo-fisico/tests/`):** compilação estrita em `clang++`/`g++` (`-std=c++17 -Wall -Wextra -Werror -Wno-cpp`) dos 5 módulos reais (`rede.cpp`, `portal.cpp`, `comandos.cpp`, `saidas.cpp`, `envio.cpp`) contra *stubs* de plataforma e `segredos.example.h`, executando **89 asserções comportamentais** cobrindo isolamento por tópico, `retain`, TTL (`ts`), deduplicação em anel (inclusive sem interromper bipe ativo), desligamento offline do buzzer, rejeição de fragmentados/grandes fora da fila de 4 vagas, `SUBACK` (aceite/recusa/timeout não bloqueante via `enqueue` + distinção ACL vs. timeout no portal), `sync/resposta` (retida/nonce/janela), portal HTTP (`AP-only`, `Host` obrigatório em `GET` e `POST`, `Origin`/`Referer`, token 128 bits, `405` em `GET`, cabeçalhos de segurança) e gravação atômica NVS.
- **Backend Node.js e CI GitLab:** `npm test` em `src/backend` (**227/227 testes**, incluindo validações de `retain: false` + `ts` e limite de `128 B` em `motor.test.js`, `motivo`/`origem` de `evento/comando` em `ingestao.test.js`, e `retain: false` + `pedido` em `sync.test.js`), além dos jobs `secret_scan`, `dependency_audit` e `frontend_typecheck`.

### 4.3. Roteiro de Comprovação em Bancada Física e Console EMQX
Os quatro itens abaixo exigem execução presencial na bancada/console (além dos testes automatizados de código) para anexar evidências visuais quando solicitadas em avaliação:
- [ ] **EMQX Console (ACL ativa):** capturar print da tela *Access Control → Authorization* confirmando as regras da Tabela 27 + print no MQTTX Web mostrando a conta de monitoramento (`mqttx-web`) recebendo telemetria normalmente e tendo uma tentativa de `Publish` em `jll/predio-01/bancada-01/comando/buzzer` recusada pelo broker.
- [ ] **Desligamento offline do buzzer (bancada):** acionar o buzzer legitimamente, desconectar o roteador/ponto de acesso durante os 5 s e registrar o log da Serial confirmando `Buzzer desligado automaticamente apos ~5000 ms (saida=LOW, wifi=OFF, mqtt=OFF...)`.
- [ ] **Requisição forjada no portal Wi-Fi (bancada):** abrir o portal pelo botão físico (`4.3.2.1`), enviar `POST /salvar` sem token ou com `Origin: https://exemplo.invalido` a partir de um navegador/terminal conectado ao AP e confirmar resposta `HTTP 403` com a rede salva inalterada (e `HTTP 405` em `GET /procurar`).
- [ ] **Validação TLS com certificado inválido (bancada):** apontar temporariamente um build de teste para um broker com certificado autoassinado não assinado por `MQTT_CA_CERT` e registrar a recusa de conexão (`MQTT sem conexao com o broker`) na Serial.
