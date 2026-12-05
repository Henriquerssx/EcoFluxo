# Documentação Técnica — Cards #132 e #188
## Implementação da Infraestrutura Docker da Solução IoT (EcoFluxo)

**Projeto:** EcoFluxo | **Grupo:** 1 — HydroVolt | **Cliente Parceiro:** JLL  
**Sprints:** 03 e 04 | **Cards de Referência:** `#132 — SP03: Implementação da infraestrutura Docker da solução IoT` e `#188 — SP04: Adicionar frontend e backend ao Docker Compose`  
**Revisor(a) da Entrega:** Ana  
**Data:** 17/11/2026 | **Versão:** 1.2 (atualizada em 25/11/2026 pelo card `#180` e em 01/12/2026 pelo card `#188`)

> O broker oficial do projeto é o EMQX Cloud (seção 3.4.3.22 da documentação). Desde a versão 1.1 (`#180`), o Mosquitto local e o serviço de ingestão em Python saíram do ambiente Docker: dois ingestores simultâneos gravavam as mesmas leituras no Supabase e geravam duplicidade. O único serviço que assina o broker e grava no banco é o backend da plataforma (`src/backend`). Na versão 1.2 (`#188`), as imagens do backend e do frontend foram refatoradas para **build multi-stage**, com *healthcheck* nos dois serviços, política `restart: unless-stopped` e instruções consolidadas no `README.md` da raiz.

---

## 1. Objetivo e Visão Geral da Arquitetura em Contêineres

Para assegurar portabilidade (`RNF08`), confiabilidade com tolerância a falhas e recuperabilidade automática (`RNF05`), manutenibilidade modular (`RNF07`) e reprodutibilidade em qualquer máquina da equipe (macOS, Linux ou Windows), a plataforma **EcoFluxo** (backend de ingestão, motor de alertas, API e Luna + painel web Next.js) foi conteinerizada com **Docker** (*multi-stage builds*) e orquestrada via **Docker Compose**. O broker MQTT permanece gerenciado em nuvem no **EMQX Cloud Serverless**.

```mermaid
flowchart LR
    ESP["ESP32 da bancada<br/>(ou MQTTX Web)"] -->|"MQTT/TLS :8883<br/>Tópico: jll/+/+/telemetria"| EMQX["EMQX Cloud<br/>(Serverless)"]
    EMQX -->|"MQTT/TLS :8883<br/>QoS 1 (PUBACK)"| BACK["Contêiner: ecofluxo-backend<br/>(Node.js 22 multi-stage)"]
    BACK -->|"HTTPS / PostgREST"| SUPA[("Supabase Cloud<br/>(PostgreSQL 15)")]
    FRONT["Contêiner: ecofluxo-frontend<br/>(Next.js standalone multi-stage, :3001)"] -->|"Rede interna: ecofluxo-net<br/>/api/*"| BACK

    subgraph Docker_Host["Orquestração Docker Compose (docker-compose.yml)"]
        BACK
        FRONT
    end
```

---

## 2. Componentes e Artefatos Versionados

| Arquivo | Função na Infraestrutura |
| :--- | :--- |
| [`docker-compose.yml`](../../docker-compose.yml) | Arquivo principal de orquestração definindo `backend` e `frontend`, rede bridge `ecofluxo-net`, `restart: unless-stopped`, `depends_on` com `service_healthy` e *healthchecks* em ambos os serviços. |
| [`src/backend/Dockerfile`](../../src/backend/Dockerfile) | Imagem *multi-stage* (2 etapas: `deps` → `runner`) baseada em `node:22-alpine`, contendo apenas dependências de produção (`npm ci --omit=dev`), executada como usuário não-root (`node`) com `/app` em modo somente leitura (menor privilégio). |
| [`src/frontend/Dockerfile`](../../src/frontend/Dockerfile) | Imagem *multi-stage* (3 etapas: `deps` → `builder` com `NEXT_OUTPUT=standalone` → `runner`) baseada em `node:22-alpine`, sem `devDependencies` nem código TypeScript na imagem final, executada como usuário não-root (`node`). |
| [`src/backend/.dockerignore`](../../src/backend/.dockerignore) e [`src/frontend/.dockerignore`](../../src/frontend/.dockerignore) | Bloqueiam `.env`, `.env.*`, `.gitignore`, `.git`, `node_modules`, `.next`, logs e artefatos de teste para impedir vazamento de credenciais e manter as imagens enxutas. |
| [`src/backend/.env.example`](../../src/backend/.env.example) e [`src/frontend/.env.example`](../../src/frontend/.env.example) | Modelos completos das variáveis de ambiente do backend (Supabase, EMQX Cloud, sessão JWT, Google OAuth `#205` e Gemini) e do frontend (`BACKEND_URL`). |

---

## 3. Especificação dos Serviços Orquestrados

### 3.1 Serviço `backend` (`ecofluxo-backend`)
* **Build multi-stage (`src/backend/Dockerfile`):**
  1. `deps`: instala apenas dependências de produção com `npm ci --omit=dev`.
  2. `runner`: copia somente `node_modules` de `deps` e o código da aplicação (filtrado por `.dockerignore`) mantendo os arquivos em modo somente leitura para o usuário sem privilégios `USER node` (`NODE_ENV=production`), e executa `node server.js`.
* **Variáveis:** `env_file: ./src/backend/.env`, com `HOST=0.0.0.0` e `PORTA="3000"` para atender o painel na rede interna `ecofluxo-net` (sem abrir a porta `3000` no host).
* **Resiliência e Healthcheck:** `restart: unless-stopped` e sonda `GET http://127.0.0.1:3000/api/saude` a cada `15s` (`timeout: 5s`, `retries: 5`, `start_period: 10s`), garantindo que o frontend só inicie após a API responder (`condition: service_healthy`).
* **Comportamento:**
  1. Conecta ao EMQX Cloud por MQTT/TLS (`MQTT_URL`, porta `8883`), com sessão persistente (`clean: false`) e client ID fixo.
  2. Assina os tópicos `jll/+/+/telemetria`, `telemetria/lote`, `status`, `evento/botao`, `evento/sd`, `evento/buzzer` e `sync/pedido` com `QoS 1`.
  3. Valida o JSON de cada leitura (`RF05`), isola `STATUS_SENSOR_FAULT` dos totalizadores (`RF06` / `RN08`), grava em `public.telemetry` com desduplicação (`uq_telemetry_dedup`), executa o motor de alertas (`RF08`) e serve a API autenticada (`RF01` / `RNF06`).

### 3.2 Serviço `frontend` (`ecofluxo-frontend`)
* **Build multi-stage (`src/frontend/Dockerfile`):**
  1. `deps`: instala todas as dependências (`npm ci`) necessárias para compilar TypeScript e Tailwind CSS.
  2. `builder`: define `NEXT_OUTPUT=standalone` e recebe `ARG BACKEND_URL=http://backend:3000`, gravando o repasse de `/api/*` no build e gerando o servidor mínimo em `.next/standalone`.
  3. `runner`: copia apenas `public/`, `.next/standalone/` e `.next/static/` com `--chown=node:node` e executa `node server.js` na porta `3001` como `USER node`, sem `devDependencies` nem compilador TypeScript na imagem final.
* **Ambiente em Runtime:** recebe `BACKEND_URL=http://backend:3000` em `environment` para que o `middleware.ts` encaminhe auditoria de acesso negado ao backend pela rede `ecofluxo-net`.
* **Dependência, Porta e Healthcheck:** aguarda `backend` no estado *healthy*, aplica `restart: unless-stopped`, expõe `127.0.0.1:3001:3001` (com autenticação obrigatória por perfil — `RF01`) e verifica `GET http://127.0.0.1:3001/login` a cada `15s`.

---

## 4. Guia de Execução e Validação Local

### 4.1 Pré-requisitos
* Docker Engine / Docker Desktop em execução (com Docker Compose v2+).
* Arquivo `src/backend/.env` preenchido a partir de `src/backend/.env.example`.
  * **Atenção (`#204` / `RNF06`):** como o contêiner `ecofluxo-backend` executa com `NODE_ENV=production`, `SESSAO_SEGREDO` é **obrigatório** com **no mínimo 32 caracteres** e diferente do valor de exemplo (`TROQUE_POR_UM_SEGREDO_ALEATORIO`). Caso contrário, o backend falha na inicialização (*fail-fast*), não atinge o estado `healthy` e bloqueia a subida de `ecofluxo-frontend`. Gere um segredo com `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`.
* Banco preparado no Supabase com `database/schema.sql`, `database/seeds.sql` (ou `database/migracao-envio-sd.sql` em bases existentes) e `database/retencao-auditoria.sql` (retenção de 180 dias em `public.audit_logs`, `#204`).

### 4.2 Comandos de Subida e Monitoramento
```bash
# 1. Validar sintaxe do Compose
docker compose config --quiet

# 2. Construir as imagens multi-stage e subir os contêineres em segundo plano
docker compose up -d --build

# 3. Verificar status e healthcheck (healthy) dos contêineres
docker compose ps

# 4. Acompanhar logs em tempo real da ingestão e da API
docker compose logs -f backend

# 5. Encerrar os contêineres
docker compose down
```

> Não rode o backend com `npm start` ao mesmo tempo que o Docker: os dois usariam o mesmo `MQTT_CLIENT_ID` no broker e um derrubaria a conexão do outro.

### 4.3 Teste Simulado de Publicação MQTT (End-to-End)
Com os contêineres em execução, é possível simular o envio de um pacote JSON idêntico ao do ESP32 pelo **MQTTX Web**, conectado ao EMQX Cloud com a credencial de testes (seção 3.4.3.22), publicando no tópico `jll/predio-01/bancada-01/telemetria` com `QoS 1`:

```json
{"device_id":"esp32-bancada-01","sensor_id":"YF-S201","timestamp_coleta":"","tipo_medicao":"vazao_instantanea","valor":4.5,"unidade":"L/min","status":"STATUS_NORMAL","pulsos":338,"amostra":1,"boot_id":1,"uptime_s":30,"hora_valida":false}
```

Com `hora_valida: false`, o backend usa a hora de chegada da mensagem.

**Resultado esperado:** a leitura aparece no painel (`http://127.0.0.1:3001`), em **Ativos > Caixa d'água**, e o contador `ingestao.gravadas` de `http://127.0.0.1:3001/api/saude` (autenticado como gestor) aumenta. No Docker, a porta `3000` do backend não fica exposta no host; todo o tráfego passa pelo proxy interno do painel na rede `ecofluxo-net`.

---

## 5. Rastreabilidade com Requisitos e Boas Práticas

| Requisito / Norma | Atendimento pela Infraestrutura Docker |
| :--- | :--- |
| **`RF05`** (Ingestão MQTT) | Backend assinante do EMQX Cloud com QoS 1 e tópico hierárquico `jll/+/+/telemetria`; um único serviço grava no banco, sem leituras duplicadas. |
| **`RF06` / `RN08`** (Isolamento de Falhas) | Leituras com `STATUS_SENSOR_FAULT` são persistidas para auditoria e excluídas dos totais e médias do painel. |
| **`RF08`** (Geração de Alertas) | Motor de alertas ativo dentro do contêiner `ecofluxo-backend`, avaliando limiares parametrizáveis (`asset_thresholds`) e atualizando o painel via SSE. |
| **`RNF05`** (Confiabilidade — tolerância a falhas e recuperabilidade) | Política `restart: unless-stopped` em ambos os serviços, *healthchecks* ativos (`/api/saude` e `/login`) e dependência ordenada (`condition: service_healthy`). |
| **`RNF06`** (Segurança) | Imagens *multi-stage* enxutas com usuário não-root (`node`) e `/app` somente leitura no backend, validação *fail-fast* de `SESSAO_SEGREDO` (`NODE_ENV=production`), isolamento em rede bridge privada (`ecofluxo-net`), painel vinculado a `127.0.0.1` com login obrigatório (`RF01`) e segredos exclusivamente fora da imagem (`.dockerignore` + `env_file`). |
| **`RNF07`** (Manutenibilidade — modificabilidade, testabilidade e modularidade) | Builds *multi-stage* desacoplados por camada (`src/backend/Dockerfile` e `src/frontend/Dockerfile`), configuração externalizada via `.env` e orquestração declarativa em `docker-compose.yml`. |
| **`RNF08`** (Portabilidade) | Ambiente completo reproduzível em macOS, Linux e Windows com um único comando `docker compose up -d --build`. |
