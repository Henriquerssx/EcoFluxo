# Documentação Técnica — Card #132
## Implementação da Infraestrutura Docker da Solução IoT (EcoFluxo)

**Projeto:** EcoFluxo | **Grupo:** 1 — HydroVolt | **Cliente Parceiro:** JLL  
**Sprint:** 03 | **Card de Referência:** `#132 — SP03: Implementação da infraestrutura Docker da solução IoT`  
**Revisor(a) da Entrega:** Ana  
**Data:** 17/11/2026 | **Versão:** 1.1 (atualizada em 25/11/2026 pelo card `#180 — SP04: Corrigir falha no banco de dados da plataforma`)

> O broker oficial do projeto é o EMQX Cloud (seção 3.4.3.22 da documentação). Na versão 1.1, o Mosquitto local e o serviço de ingestão em Python saíram do ambiente Docker: os dois ingestores (Python e backend Express) gravavam as mesmas leituras no Supabase e geravam duplicidade. Agora, o único serviço que grava no banco é o backend da plataforma (`src/backend`).

---

## 1. Objetivo e Visão Geral da Arquitetura em Contêineres

Para assegurar portabilidade, isolamento de dependências e reprodutibilidade em qualquer máquina da equipe (macOS, Linux ou Windows), a plataforma **EcoFluxo** (backend de ingestão e API, e painel web) foi conteinerizada com **Docker** e orquestrada via **Docker Compose**. O broker MQTT não roda em contêiner: é o EMQX Cloud.

```mermaid
flowchart LR
    ESP["ESP32 da bancada<br/>(ou MQTTX Web)"] -->|"MQTT/TLS :8883<br/>Tópico: jll/+/+/telemetria"| EMQX["EMQX Cloud<br/>(Serverless)"]
    EMQX -->|"MQTT/TLS :8883<br/>QoS 1 (PUBACK)"| BACK["Contêiner: ecofluxo-backend<br/>(Node.js 22 + Express)"]
    BACK -->|"HTTPS / PostgREST"| SUPA[("Supabase Cloud<br/>(PostgreSQL 15)")]
    FRONT["Contêiner: ecofluxo-frontend<br/>(Next.js, porta 3001)"] -->|"Rede interna: ecofluxo-net<br/>/api/*"| BACK

    subgraph Docker_Host["Orquestração Docker Compose (docker-compose.yml)"]
        BACK
        FRONT
    end
```

---

## 2. Componentes e Artefatos Versionados

| Arquivo | Função na Infraestrutura |
| :--- | :--- |
| [`docker-compose.yml`](../../docker-compose.yml) | Arquivo principal de orquestração definindo serviços, rede `ecofluxo-net`, variáveis de ambiente e *healthcheck*. |
| [`src/backend/Dockerfile`](../../src/backend/Dockerfile) | Imagem do backend baseada em `node:22-alpine`, só com dependências de produção, executada com usuário não-root (`node`). |
| [`src/frontend/Dockerfile`](../../src/frontend/Dockerfile) | Imagem do painel web (Next.js), compilada com o endereço interno do backend e executada com usuário não-root (`node`). |
| [`src/backend/.env.example`](../../src/backend/.env.example) | Modelo das variáveis do backend (Supabase, EMQX Cloud e Gemini). O `.env` preenchido é lido pelo Compose e nunca entra na imagem (`.dockerignore`). |

---

## 3. Especificação dos Serviços Orquestrados

### 3.1 Serviço `backend` (`ecofluxo-backend`)
* **Build:** `./src/backend/Dockerfile` (Node.js 22 com usuário sem privilégios `node`).
* **Variáveis:** `env_file: ./src/backend/.env`, com `HOST=0.0.0.0` para aceitar conexões do painel na rede interna.
* **Healthcheck:** Consulta `GET /api/saude` a cada `15s`, assegurando que o painel só inicie após a API estar pronta (`condition: service_healthy`).
* **Comportamento:**
  1. Conecta ao EMQX Cloud por MQTT/TLS (`MQTT_URL`, porta `8883`), com sessão persistente (`clean: false`) e client ID fixo.
  2. Assina os tópicos `jll/+/+/telemetria`, `jll/+/+/status` e `jll/+/+/evento/botao` com `QoS 1`.
  3. Valida o JSON de cada leitura (campos do `RF05`) e associa cada medição ao ativo do seu sensor (caixa d'água, caixa de energia, ar-condicionado e presença de pessoas). Leituras com `STATUS_SENSOR_FAULT` são gravadas, mas ficam fora dos totais (`RF06` / `RN08`).
  4. Grava em `public.telemetry` em lotes, com *upsert* pela restrição `uq_telemetry_dedup`, de modo que a mesma leitura não entra duas vezes.

### 3.2 Serviço `frontend` (`ecofluxo-frontend`)
* **Build:** `./src/frontend/Dockerfile` (Next.js, com `BACKEND_URL=http://backend:3000` gravado no build).
* **Dependência:** Aguarda o status *healthy* de `backend`.
* **Porta:** `127.0.0.1:3001`, visível só na máquina local, pois o painel ainda não tem login.

---

## 4. Guia de Execução e Validação Local

### 4.1 Pré-requisitos
* Docker Engine / Docker Desktop em execução.
* Arquivo `src/backend/.env` preenchido a partir de `src/backend/.env.example`.
* Banco preparado com `database/schema.sql` e `database/seeds.sql`.

### 4.2 Comandos de Subida e Monitoramento
```bash
# 1. Validar sintaxe do Compose
docker compose config --quiet

# 2. Construir as imagens e subir os contêineres em segundo plano
docker compose up -d --build

# 3. Verificar status e healthcheck dos contêineres
docker compose ps

# 4. Acompanhar logs em tempo real da ingestão
docker compose logs -f backend
```

> Não rode o backend com `npm start` ao mesmo tempo que o Docker: os dois usariam o mesmo client ID no broker e um derrubaria a conexão do outro.

### 4.3 Teste Simulado de Publicação MQTT (End-to-End)
Com os contêineres em execução, é possível simular o envio de um pacote JSON idêntico ao do ESP32 pelo **MQTTX Web**, conectado ao EMQX Cloud com a credencial de testes (seção 3.4.3.22), publicando no tópico `jll/predio-01/bancada-01/telemetria` com `QoS 1`:

```json
{"device_id":"esp32-bancada-01","sensor_id":"YF-S201","timestamp_coleta":"","tipo_medicao":"vazao_instantanea","valor":4.5,"unidade":"L/min","status":"STATUS_NORMAL","pulsos":338,"amostra":1,"boot_id":1,"uptime_s":30,"hora_valida":false}
```

Com `hora_valida: false`, o backend usa a hora de chegada da mensagem.

**Resultado esperado:** a leitura aparece no painel (`http://127.0.0.1:3001`), em **Ativos > Caixa d'água**, e o contador `ingestao.gravadas` de `http://127.0.0.1:3001/api/saude` aumenta (no Docker, a API é acessada pelo painel; a porta 3000 não fica aberta na máquina).

---

## 5. Rastreabilidade com Requisitos e Boas Práticas

| Requisito / Norma | Atendimento pela Infraestrutura Docker |
| :--- | :--- |
| **`RF05`** (Ingestão MQTT) | Backend assinante do EMQX Cloud com QoS 1 e tópico hierárquico `jll/+/+/telemetria`; um único serviço grava no banco, sem leituras duplicadas. |
| **`RF06` / `RN08`** (Isolamento de Falhas) | Leituras com `STATUS_SENSOR_FAULT` são persistidas para auditoria e excluídas dos totais e médias do painel. |
| **`RF08`** (Geração de Alertas) | Limiares e geração de alertas ficam para a sprint 4 em diante; nesta versão, a tabela `public.alerts` só é lida pelo painel. |
| **`RNF06`** (Segurança) | Contêineres com usuário não-root (`node`), isolamento em rede bridge privada (`ecofluxo-net`), painel exposto só em `127.0.0.1` e segredos injetados exclusivamente via `.env` (fora da imagem). |
| **`RNF08`** (Portabilidade) | Ambiente completo reproduzível com um único comando `docker compose up -d --build` em qualquer sistema operacional. |
