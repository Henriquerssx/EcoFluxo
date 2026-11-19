# Documentação Técnica — Card #132
## Implementação da Infraestrutura Docker da Solução IoT (EcoFluxo)

**Projeto:** EcoFluxo | **Grupo:** 1 — HydroVolt | **Cliente Parceiro:** JLL  
**Sprint:** 03 | **Card de Referência:** `#132 — SP03: Implementação da infraestrutura Docker da solução IoT`  
**Revisor(a) da Entrega:** Ana  
**Data:** 17/11/2026 | **Versão:** 1.0 (Final)

> O broker oficial do projeto é o EMQX Cloud (seção 3.4.3.22 da documentação). O Mosquitto deste ambiente Docker é usado só para testes locais do serviço de ingestão, sem TLS.

---

## 1. Objetivo e Visão Geral da Arquitetura em Contêineres

Para assegurar portabilidade, isolamento de dependências e reprodutibilidade em qualquer máquina da equipe (macOS, Linux ou Windows), a camada de mensageria e ingestão de dados da solução **EcoFluxo** foi integralmente conteinerizada com **Docker** e orquestrada via **Docker Compose**.

```mermaid
flowchart LR
    ESP["Simulador (mosquitto_pub)"] -->|"MQTT TCP :1883<br/>Tópico: jll/+/+/telemetria"| MOSQ["Contêiner: ecofluxo-mqtt-broker<br/>(Eclipse Mosquitto 2.0)"]
    MOSQ -->|"Rede interna: ecofluxo-net<br/>QoS 1 (PUBACK)"| ING["Contêiner: ecofluxo-telemetry-ingestor<br/>(Python 3.11-slim)"]
    ING -->|"HTTPS / PostgREST"| SUPA[("Supabase Cloud<br/>(PostgreSQL 15)")]

    subgraph Docker_Host["Orquestração Docker Compose (docker-compose.yml)"]
        MOSQ
        ING
        VOL[("Volumes: mosquitto_data, mosquitto_log")] --- MOSQ
    end
```

---

## 2. Componentes e Artefatos Versionados

| Arquivo | Função na Infraestrutura |
| :--- | :--- |
| [`docker-compose.yml`](../../docker-compose.yml) | Arquivo principal de orquestração definindo serviços, rede `ecofluxo-net`, volumes, variáveis de ambiente e *healthchecks*. |
| [`infra/docker/mosquitto/config/mosquitto.conf`](../../infra/docker/mosquitto/config/mosquitto.conf) | Configuração do broker Eclipse Mosquitto (portas `1883` MQTT e `9001` WebSockets, persistência QoS 1 e logs). |
| [`src/ingestion/Dockerfile`](../../src/ingestion/Dockerfile) | Receita de construção da imagem do serviço de ingestão baseada em `python:3.11-slim`, executada com usuário não-root (`appuser`). |
| [`src/ingestion/app.py`](../../src/ingestion/app.py) | Microsserviço assinante MQTT que valida payloads JSON, isola falhas físicas (`RF06`/`RN08`), persiste telemetrias e gera alertas (`RF08`). |
| [`src/ingestion/requirements.txt`](../../src/ingestion/requirements.txt) | Lista fixada de dependências (`paho-mqtt`, `requests`, `python-dotenv`). |

---

## 3. Especificação dos Serviços Orquestrados

### 3.1 Serviço `mqtt-broker` (`ecofluxo-mqtt-broker`)
* **Imagem base:** `eclipse-mosquitto:2.0`
* **Portas expostas:**
  * `1883/tcp`: Protocolo MQTT padrão para publicação dos nós ESP32 na rede local.
  * `9001/tcp`: MQTT sobre WebSockets para testes e diagnósticos em clientes web.
* **Persistência:** Volumes nomeados `mosquitto_data` e `mosquitto_log` garantem preservação de mensagens retidas (QoS 1) e logs mesmo após reinicializações do contêiner.
* **Healthcheck:** Executa `mosquitto_pub -h localhost -t healthcheck -m ok` a cada `10s`, assegurando que o serviço de ingestão só inicie após o broker estar pronto (`condition: service_healthy`).

### 3.2 Serviço `telemetry-ingestor` (`ecofluxo-telemetry-ingestor`)
* **Build:** `./src/ingestion/Dockerfile` (imagem minimalista Python 3.11 com usuário sem privilégios `appuser`).
* **Dependência:** Aguarda o status *healthy* de `mqtt-broker`.
* **Comportamento:**
  1. Conecta ao broker na rede interna `ecofluxo-net` (`MQTT_HOST=mqtt-broker`).
  2. Assina o padrão de tópicos `jll/+/+/telemetria` com `QoS 1`.
  3. Valida limites físicos plausíveis (`-20 <= temperatura_carcaca <= 150`, `-40 <= temperatura_ambiente <= 85`, `0 <= umidade_relativa <= 100`, `0 <= vazao_instantanea <= 30` e `0 <= corrente_rms <= 200`). Leituras fora de faixa são rotuladas como falha física (`RF06` / `RN08`) e disparam alerta crítico automático na tabela `public.alerts` (`RF08`).
  4. Resolve `device_code` para o `UUID` correspondente no Supabase (com cache local em memória) e envia o registro para `public.telemetry` via HTTPS.

---

## 4. Guia de Execução e Validação Local

### 4.1 Pré-requisitos
* Docker Engine / Docker Desktop em execução.
* Arquivo `.env` preenchido na raiz do repositório a partir de `.env.example`.

### 4.2 Comandos de Subida e Monitoramento
```bash
# 1. Validar sintaxe do Compose
docker compose config --quiet

# 2. Construir a imagem e subir os contêineres em segundo plano
docker compose up -d --build

# 3. Verificar status e healthcheck dos contêineres
docker compose ps

# 4. Acompanhar logs em tempo real do serviço de ingestão e do broker
docker compose logs -f
```

### 4.3 Teste Simulado de Publicação MQTT (End-to-End)
Com os contêineres em execução, é possível simular o envio de um pacote JSON idêntico ao do ESP32 diretamente pelo contêiner do Mosquitto:

```bash
docker exec ecofluxo-mqtt-broker mosquitto_pub \
  -h localhost \
  -t "jll/torre-sul/hvac-01/telemetria" \
  -q 1 \
  -m '{"device_id":"ECO-ESP32-001","sensor_id":"YF-S201","tipo_medicao":"vazao_instantanea","valor":4.5,"unidade":"L/min","status":"STATUS_NORMAL","pulsos":338,"amostra":1,"boot_id":1,"uptime_s":30,"hora_valida":true}'
```

**Resultado esperado nos logs (`docker compose logs telemetry-ingestor`):**
```text
[INFO] Conectado ao Broker MQTT (mqtt-broker:1883). Assinando tópico: jll/+/+/telemetria
[INFO] Telemetria persistida: ECO-ESP32-001 | YF-S201 (vazao_instantanea) = 4.5000 L/min | Status=STATUS_NORMAL
```

---

## 5. Rastreabilidade com Requisitos e Boas Práticas

| Requisito / Norma | Atendimento pela Infraestrutura Docker |
| :--- | :--- |
| **`RF05`** (Ingestão MQTT) | Broker Mosquitto configurado com QoS 1 e tópico hierárquico `jll/+/+/telemetria`, integrado ao assinante Python. |
| **`RF06` / `RN08`** (Isolamento de Falhas) | Pipeline de ingestão valida faixas físicas e isola falhas instrumentais (`STATUS_SENSOR_FAULT`) antes da persistência analítica. |
| **`RF08`** (Geração de Alertas) | Geração automática de alerta `Crítico` em `public.alerts` quando um nó reporta `STATUS_SENSOR_FAULT`. |
| **`RNF06`** (Segurança) | Execução do contêiner Python com usuário não-root (`appuser`), isolamento em rede bridge privada (`ecofluxo-net`) e injeção de segredos exclusivamente via `.env` (fora da imagem). |
| **`RNF08`** (Portabilidade) | Ambiente completo reproduzível com um único comando `docker compose up -d --build` em qualquer sistema operacional. |
