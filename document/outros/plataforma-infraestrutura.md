# Plataforma e Infraestrutura — EcoFluxo (Banco de Dados, Broker MQTT e Nuvem)

**Projeto:** EcoFluxo | **Grupo:** 1 — HydroVolt | **Parceiro de Negócio:** JLL  
**Documentação Principal:** [documentacao.md](../documentacao.md#335-arquitetura-da-solução-sprint-3) | **Scripts SQL:** [`database/schema.sql`](../../database/schema.sql) e [`database/seeds.sql`](../../database/seeds.sql)  
**Última atualização:** 02/12/2026 | **Versão:** 1.3 (Inclusão da camada PWA offline e sincronização idempotente — cards `#187` e `#214`)

---

## Sumário

- [1. Visão Geral da Plataforma](#1-visão-geral-da-plataforma)
- [2. Banco de Dados IoT (Supabase / PostgreSQL)](#2-banco-de-dados-iot-supabase-postgresql)
  - [2.1 Pilares de Modelagem](#21-pilares-de-modelagem)
  - [2.2 Modelo Conceitual (Entidades e Cardinalidades)](#22-modelo-conceitual-entidades-e-cardinalidades)
  - [2.3 Modelo Lógico e Normalização (1FN, 2FN, 3FN)](#23-modelo-lógico-e-normalização-1fn-2fn-3fn)
  - [2.4 Diagrama Entidade-Relacionamento (DER)](#24-diagrama-entidade-relacionamento-der)
  - [2.5 Dicionário de Dados](#25-dicionário-de-dados)
  - [2.6 Decisões Arquiteturais, RBAC/RLS e Governança (LGPD)](#26-decisões-arquiteturais-rbacrls-e-governança-lgpd)
  - [2.7 Rastreabilidade com Requisitos e Regras de Negócio](#27-rastreabilidade-com-requisitos-e-regras-de-negócio)
- [3. Provisionamento e Validação do Banco no Supabase](#3-provisionamento-e-validação-do-banco-no-supabase)
  - [3.1 Infraestrutura Provisionada](#31-infraestrutura-provisionada)
  - [3.2 Protocolo e Casos de Teste (`CT-BD-001` a `CT-BD-006`)](#32-protocolo-e-casos-de-teste-ct-bd-001-a-ct-bd-006)
  - [3.3 Matriz de Conformidade](#33-matriz-de-conformidade)
- [4. Infraestrutura Docker, Broker MQTT e Nuvem](#4-infraestrutura-docker-broker-mqtt-e-nuvem)
  - [4.1 Broker MQTT e Containerização (Docker)](#41-broker-mqtt-e-containerização-docker)
  - [4.2 Orquestração e Implantação em Nuvem](#42-orquestração-e-implantação-em-nuvem)

---

## 1. Visão Geral da Plataforma

Este documento consolida a especificação técnica das camadas de **Comunicação** e **Aplicação** da plataforma **EcoFluxo**, complementando a visão geral da arquitetura descrita na [seção 3.3.5 da documentação principal](../documentacao.md#335-arquitetura-da-solução-sprint-3):

- **Persistência e APIs em Nuvem (Supabase / PostgreSQL 15):** armazenamento de séries temporais multi-sensor, controle de acesso por perfil (RBAC/RLS), verificação em 2 etapas **2FA/TOTP** (`public.user_mfa` com `AES-256-GCM` e RPCs atômicas em `database/migracao-mfa-2fa.sql`, card `#206`) e suporte à consolidação diária D-1 para indicadores ESG; a entrega em tempo real à interface é feita pelo backend Express via **Server-Sent Events (`SSE` em `/api/eventos`)**.
- **Mensageria e Infraestrutura (Docker / Broker MQTT / Nuvem):** roteamento assíncrono de telemetrias e alertas via MQTT (`QoS 1`, TLS) e empacotamento dos serviços de borda/nuvem em containers.
- **Cliente PWA e Sincronização Idempotente (`#187`):** interface Next.js instalável como **Progressive Web App (PWA)** (`manifest.webmanifest`, *Service Worker* `public/sw.js` com *Cache Storage* isolado por conta e fila offline em *IndexedDB* `ecofluxo-offline`), integrada ao backend (`idempotenciaService.js`) com `Idempotency-Key`, `X-EcoFluxo-Autor` e sondagem de conectividade em `/api/saude`.

---

## 2. Banco de Dados IoT (Supabase / PostgreSQL)

### 2.1 Pilares de Modelagem

A plataforma **EcoFluxo** monitora continuamente ativos prediais críticos (HVAC, *chillers*, bombas, quadros elétricos e hidrômetros), acompanha o consumo de água e energia, detecta anomalias operacionais e calcula indicadores ESG nos edifícios gerenciados pela **JLL**. A modelagem apoia-se em quatro pilares:

1. **Ingestão Multi-Sensor e Desduplicação de Séries Temporais (`RF03`, `RF04`, `RF05`, `RNF05`):** armazena fluxos contínuos de medições colhidas pelos sensores do ESP32 (`YF-S201`, `SCT-013-030`, `ZMPT101B`, `AHT10`, `VL53L0X`, `MPU-6050` e sensor de vazamento), preservando os carimbos originais de coleta (`timestamp_coleta`, `boot_id`, `amostra`, `uptime_s`) e impedindo duplicidades durante o *flush* FIFO do cartão microSD ou retransmissões MQTT (`QoS 1`).
2. **Isolamento de Falhas e Limiares Parametrizáveis (`RF06`, `RF08`, `RN08`, `RNF07`):** segrega leituras válidas (`STATUS_NORMAL`) de leituras fisicamente impossíveis ou corrompidas (`STATUS_SENSOR_FAULT`), mantendo os registros brutos para auditoria sem contaminar totalizadores, e permite ajustar limiares (`Atenção` e `Crítico`) sem regravar o firmware.
3. **Segregação Operacional D-1, Benchmarking ESG e Coexistência (`RF09`, `RF10`, `RF12`, `RN01`, `RN02`, `RN05`):** separa a visão de campo em tempo real da base gerencial consolidada em **D-1** (`00:00 BRT`, com recálculo *upsert*), normalizada por ocupação (`colaboradores`) e por área construída útil (`m²`), sem criar fluxo paralelo ao sistema de Ordens de Serviço da JLL.
4. **Conformidade Regulatória e Controle de Acesso no Servidor (`RF01`, `RNF06`, LGPD e Marco Civil):** aplica *Row Level Security* (RLS) em 100% das tabelas conforme os três perfis da solução (Quadro 3 do IoTDoc) e retém logs de acesso por 6 meses (Art. 15 da Lei Federal nº 12.965/2014).

### 2.2 Modelo Conceitual (Entidades e Cardinalidades)

#### Entidades do Domínio

* **Localidade (`locations`):** edifício corporativo e divisão física hierárquica (propriedade, bloco, andar e ambiente técnico), incluindo área útil (`m²`) e média de ocupantes para cálculo de `EUI` e `WUI` (`RF02`, `RF12`, `RN05`).
* **Ativo Predial (`assets`):** equipamento ou ponto de medição (`HVAC_CHILLER`, `BOMBA`, `QUADRO_ELETRICO`, `HIDROMETRO`), criticidade máxima (`is_tier_1`), especialidade (`eletrica`, `climatizacao`, `hidraulica`, `manutencao_geral`) e estado em tempo real (`Normal`, `Atenção`, `Crítico` ou `Desconectado`) (`RF02`, `RF07`, `RN03`).
* **Limiar Operacional (`asset_thresholds`):** limites físicos absolutos de validação (`RF06`), limiares de disparo (`Atenção` e `Crítico`), prazo de confirmação (`30 min`) e janela de histerese (`60 min`) por tipo de ativo e grandeza (`RF08`, `RNF07`).
* **Dispositivo IoT (`devices`):** nó físico ESP32 DevKitC identificado por `device_code` e `mac_address` exclusivos, associado a um ativo e localização (`RF02`, `RF03`).
* **Telemetria (`telemetry`):** série temporal de medições adquiridas por ciclo (`sensor_id`, `tipo_medicao`, `valor`, `unidade`, `status`, `pulsos`, `amostra`, `boot_id`, `uptime_s` e `recorded_at`), compatível com o CSV do microSD e com o payload JSON MQTT (`RF03`, `RF04`, `RF05`, `RF06`).
* **Alerta Operacional (`alerts`):** eventos de anomalia gerados quando uma leitura válida ultrapassa limiares, controlando confirmação pelo técnico, escalonamento após 30 min e notas da Ficha Técnica (`RF08`, `RF09`, `RN02`).
* **Consolidação Diária D-1 (`daily_consolidations`):** fechamento diário (em `BRT / UTC-3`) de água (`m³`), energia (`kWh`), horas de operação e ocupação média, excluindo `STATUS_SENSOR_FAULT` e suportando *upsert* pós-buffer (`RF10`, `RF11`, `RF12`, `RN01`, `RN08`).
* **Perfil de Usuário (`profiles`):** operadores autenticados nos três perfis (`maintenance_technician`, `facilities_coordinator`, `sustainability_consultant`) (`RF01`, Quadro 3).
* **Log de Auditoria e Acesso (`audit_logs`):** logins, falhas de autenticação, bloqueios `HTTP 401`/`403` e operações sensíveis com usuário, IP, rota e resultado (`RNF06`).

#### Regras de Negócio e Cardinalidades

1. **Localidade × Ativo Predial (1 : N):** uma localidade abriga múltiplos ativos; cada ativo pertence a uma localidade (`RF02`).
2. **Ativo Predial × Dispositivo IoT (1 : N):** um ativo pode ter um ou mais dispositivos; cada dispositivo tem `device_code` e `mac_address` únicos (`RF02`).
3. **Dispositivo / Ativo × Telemetria (1 : N):** cada leitura é identificada de forma única por `(device_id, sensor_id, tipo_medicao, recorded_at, boot_id, amostra)` para impedir duplicações em reenvios FIFO (`RF03`, `RF05`, `RNF05`).
4. **Ativo / Telemetria × Alerta (1 : N):** violações em leituras válidas geram alertas vinculados ao ativo e dispositivo, com histerese de 60 minutos (`RF08`).
5. **Ativo / Localidade × Consolidação Diária D-1 (1 : N):** no máximo um consolidado por data/ativo (`UNIQUE (reference_date, asset_id)`), atualizado por *upsert* se lotes atrasados chegarem (`RF10`, `RN01`).
6. **Perfil × Alerta (0..1 : N) e Perfil × Log de Auditoria (0..1 : N):** o técnico confirma alertas (`acknowledged_by`) e preenche notas técnicas (`RF08`, `RF09`); acessos geram registros em `audit_logs` (`RNF06`).

### 2.3 Modelo Lógico e Normalização (1FN, 2FN, 3FN)

* **Primeira Forma Normal (1FN):** atributos atômicos sem grupos de repetição. O vetor JSON de medições MQTT (`RF05`) é decomposto em linhas escalares independentes na tabela `telemetry` (espelhando o CSV de `armazenamento.cpp`). Em `audit_logs`, `details` (`JSONB`) guarda apenas metadados complementares, mantendo `user_id`, `ip_address`, `route`, `action`, `result` e `created_at` atômicos.
* **Segunda Forma Normal (2FN):** todas as tabelas usam chaves primárias simples (`UUID` ou `BIGSERIAL`), e chaves candidatas compostas (`(reference_date, asset_id)` e `(location_id, asset_type, tipo_medicao)`) são garantidas via `UNIQUE`.
* **Terceira Forma Normal (3FN):** ausência de dependências transitivas: atributos prediais residem em `locations`; de equipamento em `assets`; e de rede/firmware em `devices`. Séries temporais e consolidações referenciam apenas chaves estrangeiras.

### 2.4 Diagrama Entidade-Relacionamento (DER)

```mermaid
erDiagram
    LOCATIONS ||--o{ ASSETS : "abriga (1:N)"
    LOCATIONS ||--o{ DEVICES : "aloca (1:N)"
    LOCATIONS ||--o{ ASSET_THRESHOLDS : "parametriza (1:N)"
    LOCATIONS ||--o{ DAILY_CONSOLIDATIONS : "consolida (1:N)"
    ASSETS ||--o{ DEVICES : "instrumentado_por (1:N)"
    ASSETS ||--o{ TELEMETRY : "monitorado_em (1:N)"
    ASSETS ||--o{ ALERTS : "apresenta (1:N)"
    ASSETS ||--o{ DAILY_CONSOLIDATIONS : "totaliza (1:N)"
    DEVICES ||--o{ TELEMETRY : "emite (1:N)"
    DEVICES ||--o{ ALERTS : "origina (1:N)"
    TELEMETRY ||--o{ ALERTS : "dispara (0..1:N)"
    PROFILES ||--o{ ALERTS : "confirma (0..1:N)"
    PROFILES ||--o{ ASSET_THRESHOLDS : "atualiza (0..1:N)"
    PROFILES ||--o{ AUDIT_LOGS : "gera (0..1:N)"

    LOCATIONS {
        uuid id PK "Identificador único do local"
        text name "Ambiente ou sala técnica"
        text building_name "Propriedade / edifício JLL"
        text block_sector "Bloco ou torre"
        text floor_sector "Andar ou pavimento"
        numeric area_m2 "Área construída útil (m²)"
        integer occupants_count "Média de colaboradores alocados"
        text description "Detalhes técnicos do setor"
        timestamptz created_at "Data/hora de criação"
    }

    ASSETS {
        uuid id PK "Identificador interno do ativo"
        varchar asset_code UK "Código único (HVAC-01, AGUA-01)"
        text name "Nome do equipamento monitorado"
        varchar asset_type "Tipo (HVAC_CHILLER, BOMBA, etc.)"
        asset_specialty specialty "Especialidade na interface móvel"
        boolean is_tier_1 "Prioridade máxima Tier 1 (RN03)"
        asset_status operational_status "Normal, Atenção, Crítico, Desconectado"
        uuid location_id FK "Localização física do ativo"
        timestamptz last_communication_at "Último heartbeat recebido (90 s)"
        timestamptz created_at "Data de cadastro"
        timestamptz updated_at "Data de atualização"
    }

    ASSET_THRESHOLDS {
        uuid id PK "Identificador do parâmetro"
        uuid location_id FK "Propriedade (opcional/global)"
        varchar asset_type "Tipo de ativo parametrizado"
        varchar tipo_medicao "Grandeza física monitorada"
        varchar unidade "Unidade de engenharia"
        numeric min_physical_limit "Limite físico mínimo (RF06)"
        numeric max_physical_limit "Limite físico máximo (RF06)"
        numeric attention_threshold "Limiar de Atenção (RF08)"
        numeric critical_threshold "Limiar Crítico (RF08)"
        integer ack_timeout_minutes "Prazo de confirmação (30 min)"
        integer hysteresis_minutes "Supressão de repetição (60 min)"
        uuid updated_by FK "Coordenador responsável"
        timestamptz updated_at "Data de modificação"
    }

    DEVICES {
        uuid id PK "Identificador interno do nó"
        varchar device_code UK "Código único (device_id)"
        varchar mac_address UK "Endereço MAC Wi-Fi exclusivo"
        uuid asset_id FK "Ativo predial associado"
        uuid location_id FK "Localidade de instalação"
        varchar firmware_version "Versão do firmware embarcado"
        integer sampling_interval_s "Ciclo de amostragem (30 s)"
        varchar ip_address "Endereço IP na rede predial"
        timestamptz last_ping "Timestamp do último heartbeat"
        boolean is_active "Flag de habilitação do nó"
        timestamptz created_at "Data de inclusão"
        timestamptz updated_at "Data de modificação"
    }

    TELEMETRY {
        bigserial id PK "Chave sequencial de 64 bits"
        uuid device_id FK "Dispositivo IoT emissor"
        uuid asset_id FK "Ativo predial monitorado"
        varchar sensor_id "Sensor físico (YF-S201, SCT-013-030...)"
        varchar tipo_medicao "Grandeza medida no ciclo"
        numeric valor "Valor quantificado da leitura"
        varchar unidade "Unidade padronizada"
        telemetry_status status "STATUS_NORMAL ou STATUS_SENSOR_FAULT"
        bigint pulsos "Contagem bruta de pulsos"
        bigint amostra "Sequencial da amostra na borda"
        integer boot_id "Identificador de boot do ESP32"
        bigint uptime_s "Tempo de execução na coleta"
        boolean hora_valida "Relógio sincronizado via NTP"
        timestamptz recorded_at "Timestamp original da coleta"
        timestamptz ingested_at "Timestamp de ingestão na nuvem"
    }

    ALERTS {
        uuid id PK "Identificador do alerta"
        uuid asset_id FK "Ativo predial em anomalia"
        uuid device_id FK "Dispositivo origem"
        bigint telemetry_id FK "Leitura causadora do disparo"
        varchar tipo_medicao "Grandeza violada"
        numeric measured_value "Valor medido no disparo"
        varchar unidade "Unidade da leitura"
        alert_severity severity "Atenção ou Crítico"
        alert_status status "PENDENTE, CONFIRMADO, RESOLVIDO"
        varchar title "Título conciso da ocorrência"
        text message "Descrição técnica do desvio"
        boolean escalated_to_critical "Elevado por falta de aceite (30 min)"
        uuid acknowledged_by FK "Técnico que assumiu o alerta"
        timestamptz acknowledged_at "Horário da confirmação mobile"
        text technical_notes "Registro da Ficha Técnica (RF09)"
        timestamptz resolved_at "Horário de encerramento"
        timestamptz created_at "Horário de geração do alerta"
    }

    DAILY_CONSOLIDATIONS {
        uuid id PK "Identificador do consolidado"
        date reference_date "Data fechada D-1 (BRT / UTC-3)"
        uuid location_id FK "Edifício / setor consolidado"
        uuid asset_id FK "Ativo consolidado"
        numeric water_consumption_m3 "Volume diário válido de água (m³)"
        numeric energy_consumption_kwh "Consumo diário válido de energia (kWh)"
        numeric operating_hours "Horas de operação acumuladas no dia"
        integer avg_occupants "Ocupação média no dia"
        integer valid_samples_count "Total de leituras STATUS_NORMAL"
        integer fault_samples_count "Total isolado STATUS_SENSOR_FAULT"
        timestamptz consolidated_at "Data/hora do fechamento D-1"
        timestamptz reprocessed_at "Data/hora do último upsert pós-buffer"
    }

    PROFILES {
        uuid id PK "ID referenciando auth.users"
        text full_name "Nome completo do usuário"
        text email UK "E-mail corporativo"
        user_role role "Perfil RBAC (Quadro 3)"
        text phone "Telefone corporativo"
        timestamptz created_at "Data de cadastro"
        timestamptz updated_at "Data de alteração"
    }

    AUDIT_LOGS {
        bigserial id PK "ID sequencial do registro"
        uuid user_id FK "Usuário (quando autenticado)"
        varchar ip_address "Endereço IP de origem"
        text user_agent "Navegador ou cliente HTTP"
        text route "Rota ou recurso acessado (RNF06)"
        text action "Ação executada no sistema"
        varchar result "Resultado (SUCCESS, HTTP_403...)"
        jsonb details "Metadados complementares"
        timestamptz created_at "Carimbo oficial em UTC"
    }
```

### 2.5 Dicionário de Dados

#### Tipos Enumerados (ENUM)

* **`user_role` (`RF01`, Quadro 3):** `'maintenance_technician'` (Técnico de Manutenção), `'facilities_coordinator'` (Coordenador de Facilities), `'sustainability_consultant'` (Consultor de Sustentabilidade).
* **`asset_status` (`RF07`):** `'Normal'`, `'Atenção'`, `'Crítico'`, `'Desconectado'` (`> 90 s` sem telemetria).
* **`asset_specialty` (`RF07`):** `'eletrica'`, `'climatizacao'`, `'hidraulica'`, `'manutencao_geral'`.
* **`telemetry_status` (`RF06`, `RN08`):** `'STATUS_NORMAL'`, `'STATUS_SENSOR_FAULT'`.
* **`alert_severity` (`RF08`):** `'Atenção'`, `'Crítico'`.
* **`alert_status` (`RF08`, `RF09`):** `'PENDENTE'`, `'CONFIRMADO'`, `'RESOLVIDO'`.

#### Estrutura das Tabelas

<details>
<summary><strong>locations</strong> — Localidades e propriedades JLL</summary>

| Campo | Tipo PostgreSQL | Chave | Nulo? | Valor Padrão | Descrição de Negócio |
| :--- | :--- | :---: | :---: | :--- | :--- |
| `id` | `UUID` | **PK** | Não | `gen_random_uuid()` | Chave primária universal da localidade. |
| `name` | `TEXT` | — | Não | — | Ambiente ou setor técnico (ex: `'Casa de Máquinas - 12º Pavimento'`). |
| `building_name` | `TEXT` | — | Não | — | Nome da propriedade/edifício corporativo gerenciado pela JLL. |
| `block_sector` | `TEXT` | — | Sim | `NULL` | Identificação do bloco ou torre predial (`RF02`). |
| `floor_sector` | `TEXT` | — | Sim | `NULL` | Andar ou pavimento de instalação (`RF02`). |
| `area_m2` | `NUMERIC(10,2)` | — | Sim | `NULL` | Área construída útil (`m²`) para cálculo de `EUI` (`kWh/m²`) e `WUI` (`m³/m²`) (`RF12`, `RN05`). |
| `occupants_count` | `INTEGER` | — | Sim | `NULL` | Média de colaboradores alocados para indicadores *per capita* (`RF12`, `RN05`). |
| `description` | `TEXT` | — | Sim | `NULL` | Observações técnicas sobre a área monitorada. |
| `created_at` | `TIMESTAMPTZ` | — | Não | `now()` | Registro temporal de criação do cadastro. |

</details>

<details>
<summary><strong>assets</strong> — Ativos prediais monitorados</summary>

| Campo | Tipo PostgreSQL | Chave | Nulo? | Valor Padrão | Descrição de Negócio |
| :--- | :--- | :---: | :---: | :--- | :--- |
| `id` | `UUID` | **PK** | Não | `gen_random_uuid()` | Identificador único interno do ativo predial. |
| `asset_code` | `VARCHAR(50)` | **UK** | Não | — | Código único de negócio (`asset_id`, ex: `'HVAC-01'`, `'AGUA-01'`) (`RF02`). |
| `name` | `TEXT` | — | Não | — | Nome descritivo do maquinário ou medidor. |
| `asset_type` | `VARCHAR(50)` | — | Não | — | Categoria do ativo (`'HVAC_CHILLER'`, `'BOMBA'`, `'QUADRO_ELETRICO'`, `'HIDROMETRO'`). |
| `specialty` | `asset_specialty` | — | Não | `'manutencao_geral'` | Especialidade operacional para filtro por abas na visão do técnico (`RF07`). |
| `is_tier_1` | `BOOLEAN` | — | Não | `false` | Identifica ativos críticos *Tier 1* com prioridade máxima na fila (`RN03`, `RF08`). |
| `operational_status` | `asset_status` | — | Não | `'Normal'` | Estado atual em tempo real (`Normal`, `Atenção`, `Crítico`, `Desconectado`) (`RF07`). |
| `location_id` | `UUID` | **FK** | Não | — | Referência à localidade física (`locations(id)`). |
| `last_communication_at`| `TIMESTAMPTZ` | — | Sim | `NULL` | Horário da última telemetria recebida para controle de *heartbeat* (`90 s`) (`RF07`). |
| `created_at` | `TIMESTAMPTZ` | — | Não | `now()` | Data/hora de cadastro do ativo. |
| `updated_at` | `TIMESTAMPTZ` | — | Não | `now()` | Data/hora da última atualização. |

</details>

<details>
<summary><strong>asset_thresholds</strong> — Limiares físicos e operacionais configuráveis</summary>

| Campo | Tipo PostgreSQL | Chave | Nulo? | Valor Padrão | Descrição de Negócio |
| :--- | :--- | :---: | :---: | :--- | :--- |
| `id` | `UUID` | **PK** | Não | `gen_random_uuid()` | Identificador único da regra de limiar. |
| `location_id` | `UUID` | **FK** / **UK** | Sim | `NULL` | Permite customizar o limiar por propriedade/cliente ou manter padrão global (`RF08`). |
| `asset_type` | `VARCHAR(50)` | **UK** | Não | — | Tipo de equipamento ao qual o limiar se aplica (`RF08`, `RNF07`). |
| `tipo_medicao` | `VARCHAR(50)` | **UK** | Não | — | Grandeza física avaliada (ex: `'temperatura_carcaca'`, `'corrente_rms'`, `'vibracao'`). |
| `unidade` | `VARCHAR(20)` | — | Não | — | Unidade de medida correspondente (`'C'`, `'A'`, `'g'`, `'L/min'`). |
| `min_physical_limit` | `NUMERIC(12,4)` | — | Sim | `NULL` | Limite físico mínimo plausível; abaixo disso recebe `STATUS_SENSOR_FAULT` (`RF06`). |
| `max_physical_limit` | `NUMERIC(12,4)` | — | Sim | `NULL` | Limite físico máximo plausível; acima disso recebe `STATUS_SENSOR_FAULT` (`RF06`). |
| `attention_threshold` | `NUMERIC(12,4)` | — | Sim | `NULL` | Valor de disparo para estado/alerta de `Atenção` (ex: `+10%`) (`RF08`). |
| `critical_threshold` | `NUMERIC(12,4)` | — | Sim | `NULL` | Valor de disparo para estado/alerta `Crítico` (ex: `+15%` ou `> 85 °C`) (`RF08`). |
| `ack_timeout_minutes` | `INTEGER` | — | Não | `30` | Prazo em minutos para confirmação do técnico antes de escalar para `Crítico` (`RF08`). |
| `hysteresis_minutes` | `INTEGER` | — | Não | `60` | Janela em minutos para supressão de alertas repetidos da mesma anomalia (`RF08`). |
| `updated_by` | `UUID` | **FK** | Sim | `NULL` | Coordenador de Facilities que realizou a última parametrização (`profiles(id)`). |
| `updated_at` | `TIMESTAMPTZ` | — | Não | `now()` | Carimbo de atualização do limiar. |

</details>

<details>
<summary><strong>devices</strong> — Dispositivos IoT (nós ESP32)</summary>

| Campo | Tipo PostgreSQL | Chave | Nulo? | Valor Padrão | Descrição de Negócio |
| :--- | :--- | :---: | :---: | :--- | :--- |
| `id` | `UUID` | **PK** | Não | `gen_random_uuid()` | Chave primária universal do dispositivo IoT. |
| `device_code` | `VARCHAR(50)` | **UK** | Não | — | Identificador lógico único (`device_id`, ex: `'ECO-ESP32-001'`) (`RF02`). |
| `mac_address` | `VARCHAR(17)` | **UK** | Não | — | Endereço físico MAC exclusivo; impede duplicidade com erro HTTP 409 (`RF02`). |
| `asset_id` | `UUID` | **FK** | Sim | `NULL` | Aponta para `assets(id)` (`ON DELETE SET NULL`) (`RF02`). |
| `location_id` | `UUID` | **FK** | Sim | `NULL` | Aponta para `locations(id)` (`ON DELETE SET NULL`) (`RF02`). |
| `firmware_version`| `VARCHAR(20)` | — | Não | `'v1.0'` | Versão do firmware embarcado (mesma versão entre dispositivos — `RNF08`). |
| `sampling_interval_s` | `INTEGER` | — | Não | `30` | Ciclo nominal de coleta em segundos parametrizável (`RF04`). |
| `ip_address` | `VARCHAR(45)` | — | Sim | `NULL` | Endereço IP na rede Wi-Fi 2,4 GHz WPA2-PSK (rede dedicada IoT ou AP, `RF03`). |
| `last_ping` | `TIMESTAMPTZ` | — | Sim | `NULL` | Timestamp do último pacote recebido pelo backend. |
| `is_active` | `BOOLEAN` | — | Não | `true` | Indica se o nó sensor está ativo na operação. |
| `created_at` | `TIMESTAMPTZ` | — | Não | `now()` | Data de registro no catálogo. |
| `updated_at` | `TIMESTAMPTZ` | — | Não | `now()` | Data da última atualização cadastral. |

</details>

<details>
<summary><strong>telemetry</strong> — Séries temporais de telemetria multi-sensor</summary>

| Campo | Tipo PostgreSQL | Chave | Nulo? | Valor Padrão | Descrição de Negócio |
| :--- | :--- | :---: | :---: | :--- | :--- |
| `id` | `BIGSERIAL` | **PK** | Não | Auto-incremento | Chave sequencial de 64 bits para inserção rápida (*append-only*). |
| `device_id` | `UUID` | **FK** / **UK** | Não | — | Aponta para `devices(id)` (`ON DELETE CASCADE`) (`RF05`). |
| `asset_id` | `UUID` | **FK** | Sim | `NULL` | Aponta para `assets(id)` resolvido na ingestão (`RF02`, `RF05`). |
| `sensor_id` | `VARCHAR(50)` | **UK** | Não | — | Identificador do sensor (`'YF-S201'`, `'SCT-013+ZMPT101B'`, `'NIVEL-AGUA'`, `'AHT10'`, `'VL53L0X'`, `'MPU-6050'`) (`RF04`, `RF05`). |
| `tipo_medicao` | `VARCHAR(50)` | **UK** | Não | — | Grandeza física medida (`'vazao_instantanea'`, `'volume_periodo'`, `'volume_acumulado'`, `'corrente_rms'`, `'tensao_rms'`, `'potencia_ativa'`, `'energia_acumulada'`, `'sinal_vazamento'`, `'vazamento_detectado'`, `'temperatura_ambiente'`, `'umidade_relativa'`, `'passagens'`). |
| `valor` | `NUMERIC(14,4)` | — | Não | — | Valor numérico quantificado da grandeza (`RF04`, `RF05`). |
| `unidade` | `VARCHAR(20)` | — | Não | — | Unidade padronizada (`'L/min'`, `'L'`, `'A'`, `'V'`, `'W'`, `'Wh'`, `'mV'`, `'bool'`, `'C'`, `'%'`, `'un'`). |
| `status` | `telemetry_status`| — | Não | `'STATUS_NORMAL'` | Rótulo de validação: `'STATUS_NORMAL'` ou `'STATUS_SENSOR_FAULT'` (`RF06`, `RN08`). |
| `pulsos` | `BIGINT` | — | Sim | `0` | Contagem de pulsos acumulada no ciclo quando aplicável (`armazenamento.cpp`). |
| `amostra` | `BIGINT` | **UK** | Sim | `NULL` | Sequencial da amostra gerada pelo firmware (`armazenamento.cpp`). |
| `boot_id` | `INTEGER` | **UK** | Sim | `NULL` | Contador de reinicializações do ESP32 (`armazenamento.cpp`). |
| `uptime_s` | `BIGINT` | — | Sim | `NULL` | Segundos desde o boot no instante da captura (`armazenamento.cpp`). |
| `hora_valida` | `BOOLEAN` | — | Não | `true` | Indica se o relógio estava sincronizado via NTP na coleta (`hora.cpp`). |
| `recorded_at` | `TIMESTAMPTZ` | **UK** | Não | `now()` | Carimbo original de coleta (`timestamp_coleta`) em ISO 8601 (`RF03`, `RF05`). |
| `ingested_at` | `TIMESTAMPTZ` | — | Não | `now()` | Carimbo de persistência no banco para auditoria de latência (`RNF02`). |

*Índices e Desduplicação:*
- `uq_telemetry_dedup UNIQUE NULLS NOT DISTINCT (device_id, sensor_id, tipo_medicao, recorded_at, boot_id, amostra)`
- `idx_telemetry_device_time (device_id, recorded_at DESC)`
- `idx_telemetry_asset_metric_time (asset_id, tipo_medicao, recorded_at DESC)`
- `idx_telemetry_status_time (status, recorded_at DESC)`

</details>

<details>
<summary><strong>alerts</strong> — Alertas operacionais e Ficha Técnica</summary>

| Campo | Tipo PostgreSQL | Chave | Nulo? | Valor Padrão | Descrição de Negócio |
| :--- | :--- | :---: | :---: | :--- | :--- |
| `id` | `UUID` | **PK** | Não | `gen_random_uuid()` | Identificador único do evento de alerta (`RF08`). |
| `asset_id` | `UUID` | **FK** | Não | — | Ativo predial em que a anomalia foi detectada (`assets(id)`). |
| `device_id` | `UUID` | **FK** | Não | — | Dispositivo IoT que transmitiu a leitura (`devices(id)`). |
| `telemetry_id` | `BIGINT` | **FK** | Sim | `NULL` | Referência à leitura causadora (`telemetry(id)`). |
| `tipo_medicao` | `VARCHAR(50)` | — | Não | — | Grandeza física cujo limiar foi violado (`RF08`). |
| `measured_value` | `NUMERIC(14,4)` | — | Não | — | Valor numérico registrado no disparo (`RF08`, `RF09`). |
| `unidade` | `VARCHAR(20)` | — | Não | — | Unidade de medida do valor violado. |
| `severity` | `alert_severity` | — | Não | — | Severidade do alerta: `'Atenção'` ou `'Crítico'` (`RF08`). |
| `status` | `alert_status` | — | Não | `'PENDENTE'` | Estado no ciclo de atendimento (`'PENDENTE'`, `'CONFIRMADO'`, `'RESOLVIDO'`). |
| `title` | `VARCHAR(150)` | — | Não | — | Título curto exibido no topo da fila móvel do técnico. |
| `message` | `TEXT` | — | Não | — | Descrição detalhada com ativo, local e desvio apurado. |
| `escalated_to_critical`| `BOOLEAN` | — | Não | `false` | Indica se o alerta foi elevado a `'Crítico'` após 30 min sem confirmação (`RF08`). |
| `acknowledged_by`| `UUID` | **FK** | Sim | `NULL` | Técnico de Manutenção que confirmou o recebimento (`profiles(id)`). |
| `acknowledged_at`| `TIMESTAMPTZ` | — | Sim | `NULL` | Data/hora exata da confirmação no celular (`RF08`, `RNF04`). |
| `technical_notes`| `TEXT` | — | Sim | `NULL` | Registro do atendimento na Ficha Técnica padronizada (`RF09`, `RN02`). |
| `resolved_at` | `TIMESTAMPTZ` | — | Sim | `NULL` | Data/hora de conclusão da intervenção técnica. |
| `created_at` | `TIMESTAMPTZ` | — | Não | `now()` | Data/hora do disparo do alerta. |

</details>

<details>
<summary><strong>daily_consolidations</strong> — Consolidações diárias D-1 e ESG</summary>

| Campo | Tipo PostgreSQL | Chave | Nulo? | Valor Padrão | Descrição de Negócio |
| :--- | :--- | :---: | :---: | :--- | :--- |
| `id` | `UUID` | **PK** | Não | `gen_random_uuid()` | Identificador único do registro consolidado diário. |
| `reference_date` | `DATE` | **UK** | Não | — | Data fechada D-1 referenciada ao fuso de Brasília (`BRT / UTC-3`) (`RF10`, `RN01`). |
| `location_id` | `UUID` | **FK** | Não | — | Propriedade/setor consolidado (`locations(id)`). |
| `asset_id` | `UUID` | **FK** / **UK** | Não | — | Ativo predial consolidado (`assets(id)`). |
| `water_consumption_m3` | `NUMERIC(12,4)` | — | Não | `0.0000` | Volume diário consumido em `m³` (excluindo `STATUS_SENSOR_FAULT` — `RF10`, `RN08`). |
| `energy_consumption_kwh`| `NUMERIC(12,4)` | — | Não | `0.0000` | Energia diária consumida em `kWh` (excluindo `STATUS_SENSOR_FAULT` — `RF10`, `RN08`). |
| `operating_hours` | `NUMERIC(6,2)` | — | Não | `0.00` | Horas de operação do ativo no dia (base de horímetro para `RN04` e `RF10`). |
| `avg_occupants` | `INTEGER` | — | Sim | `NULL` | Ocupação média apurada no dia para normalização *per capita* (`RF12`, `RN05`). |
| `valid_samples_count` | `INTEGER` | — | Não | `0` | Quantidade de leituras `STATUS_NORMAL` recebidas no dia (meta $\ge 95\%$ — `RNF05`). |
| `fault_samples_count` | `INTEGER` | — | Não | `0` | Quantidade de leituras `STATUS_SENSOR_FAULT` isoladas no dia (`RF06`, `RN08`). |
| `consolidated_at` | `TIMESTAMPTZ` | — | Não | `now()` | Horário de execução da rotina diária D-1 (`00:00 BRT`). |
| `reprocessed_at` | `TIMESTAMPTZ` | — | Sim | `NULL` | Carimbo de recálculo (*upsert*) após recepção de buffer offline atrasado (`RF10`, `RN01`). |

</details>

<details>
<summary><strong>profiles</strong> e <strong>audit_logs</strong> — Perfis RBAC e Auditoria</summary>

| Tabela | Campo | Tipo PostgreSQL | Chave | Nulo? | Valor Padrão | Descrição de Negócio |
| :--- | :--- | :--- | :---: | :---: | :--- | :--- |
| `profiles` | `id` | `UUID` | **PK** / **FK** | Não | — | Referência direta ao usuário no Supabase Auth (`auth.users(id)`). |
| `profiles` | `full_name` | `TEXT` | — | Não | — | Nome completo do usuário. |
| `profiles` | `email` | `TEXT` | **UK** | Não | — | E-mail corporativo exclusivo (`RF01`). |
| `profiles` | `role` | `user_role` | — | Não | `'maintenance_technician'` | Perfil RBAC conforme Quadro 3. |
| `profiles` | `phone` | `TEXT` | — | Sim | `NULL` | Telefone corporativo de contato. |
| `profiles` | `created_at` / `updated_at` | `TIMESTAMPTZ` | — | Não | `now()` | Datas de criação e atualização. |
| `audit_logs` | `id` | `BIGSERIAL` | **PK** | Não | Auto-incremento | Identificador sequencial do log. |
| `audit_logs` | `user_id` | `UUID` | **FK** | Sim | `NULL` | Aponta para `profiles(id)` (`ON DELETE SET NULL`). |
| `audit_logs` | `ip_address` | `VARCHAR(45)` | — | Não | — | Endereço IP de origem (Marco Civil, Art. 15). |
| `audit_logs` | `user_agent` | `TEXT` | — | Sim | `NULL` | Navegador ou cliente HTTP. |
| `audit_logs` | `route` | `TEXT` | — | Não | — | Rota ou endpoint requisitado (`RNF06`). |
| `audit_logs` | `action` | `TEXT` | — | Não | — | Operação executada (`LOGIN`, `ACCESS_DENIED`, `CONFIRM_ALERT`, `EXPORT_CSV`). |
| `audit_logs` | `result` | `VARCHAR(30)` | — | Não | — | Resultado (`SUCCESS`, `HTTP_401`, `HTTP_403`). |
| `audit_logs` | `details` | `JSONB` | — | Sim | `NULL` | Contexto adicional da operação. |
| `audit_logs` | `created_at` | `TIMESTAMPTZ` | — | Não | `now()` | Carimbo oficial em UTC. |

</details>

### 2.6 Decisões Arquiteturais, RBAC/RLS e Governança (LGPD)

* **Hibridismo `UUID` × `BIGSERIAL`:** entidades cadastrais e operacionais usam `UUID v4` para evitar enumeração sequencial na API; `telemetry` e `audit_logs` usam `BIGSERIAL` (8 bytes) para otimizar índices B-Tree em escrita contínua (*append-only*).
* **RBAC / RLS (`RNF06`, Quadro 3):**
  1. Cadastro de locais, ativos, dispositivos e limiares restrito a `facilities_coordinator`.
  2. Fila de alertas visível a `maintenance_technician` e `facilities_coordinator`; confirmação (`UPDATE`) pelo técnico e escalonamento automático via `service_role` após 30 min.
  3. Painéis consolidados D-1 e ESG restritos a `facilities_coordinator` e `sustainability_consultant`.
  4. Inserção em `audit_logs` restrita ao backend (`service_role`), sem leitura via interface web.
* **Retenção (LGPD e Marco Civil):** `audit_logs` retidos por **6 meses (180 dias)**; séries brutas em `telemetry` retidas por **12 meses**; exclusão de contas em `profiles` em até 30 dias após encerramento de vínculo (`ON DELETE SET NULL` preserva histórico).

### 2.7 Rastreabilidade com Requisitos e Regras de Negócio

| Requisito / Regra | Caso de Teste / Verificação Associada | Mecanismo Implementado na Modelagem (`database/schema.sql`) |
| :--- | :--- | :--- |
| **RF01** (RBAC) | `RN01`, `RNF04`, `RNF06` (`a`, `b`, `c`, `f`) | `profiles` vinculado a `auth.users`, `user_role`, `current_user_role()` e RLS. |
| **RF02** (Devices e Ativos) | `RN03`, `RN07`, `RNF07`, `RNF08` | `locations`, `assets` e `devices` com `UNIQUE` em `device_code`, `mac_address` e `asset_code`. |
| **RF03 / RF05** (Buffer e MQTT) | `RN07`, `RNF03`, `RNF05`, `CT26`, `CT29`, `CT30`, `CT32` | `telemetry` com `recorded_at`, `boot_id`, `amostra`, `uptime_s` e `uq_telemetry_dedup`. |
| **RF04** (Coleta Multi-Sensor) | `RN03`, `RNF05`, `RNF08`, `CT18`–`CT39` | `telemetry` multi-grandeza (`sensor_id`, `tipo_medicao`, `valor`, `unidade`, `pulsos`). |
| **RF06** (Isolamento de Falhas) | `RN08`, `RNF01`, `CT08`–`CT36` | `telemetry_status`, `asset_thresholds` e contadores `valid_samples_count` / `fault_samples_count`. |
| **RF07** (Estado em Tempo Real) | `RN03`, `RN07`, `RNF02`, `RNF04` | `assets` com `is_tier_1`, `specialty`, `operational_status` e `last_communication_at` (90 s). |
| **RF08 / RF09** (Alertas e Ficha) | `RN01`–`RN04`, `RNF01`, `RNF02`, `RNF07` | `asset_thresholds` (30 min / 60 min) e `alerts` (`technical_notes`, sem OS externa). |
| **RF10–RF13** (D-1, ESG, CSV) | `RN01`, `RN04`–`RN06`, `RNF01`, `RNF03` | `daily_consolidations` (`UNIQUE (reference_date, asset_id)`), `area_m2` e `occupants_count`. |
| **RNF06** (Auditoria e Segurança) | LGPD e Marco Civil (Art. 15) | `audit_logs` com retenção de 6 meses e RLS em 100% das tabelas. |

---

## 3. Provisionamento e Validação do Banco no Supabase

### 3.1 Infraestrutura Provisionada

Em conformidade com a modelagem da Seção 2, o banco foi provisionado no **Supabase Cloud** (*Free Tier* — R$ 0,00/mês):

- **Motor:** PostgreSQL 15.6 na região `sa-east-1` (São Paulo, Brasil, latência média < 30 ms).
- **Segurança:** RLS ativo em 100% das tabelas públicas e APIs RESTful nativas via **PostgREST** (`anon` e `service_role`).
- **Tempo Real:** o backend (`src/backend`, Express) entrega atualizações de telemetrias, estados e alertas à interface PWA via **Server-Sent Events (`SSE`, `/api/eventos`)**, mantendo o acesso ao banco restrito ao servidor (`service_role`).

### 3.2 Protocolo e Casos de Teste (`CT-BD-001` a `CT-BD-006`)

```mermaid
flowchart TD
    CT1["CT-BD-001: Provisionamento e Execução do DDL"] --> CT2["CT-BD-002: Carga de Testes e Integridade de FKs"]
    CT2 --> CT3["CT-BD-003: Validação da Regra de Integridade Negativa (Bloqueio)"]
    CT3 --> CT4["CT-BD-004: Consulta de Séries Temporais com JOIN Multi-Tabela"]
    CT4 --> CT5["CT-BD-005: Índices e Performance"]
    CT5 --> CT6["CT-BD-006: API RESTful PostgREST"]

    style CT1 fill:#d4edda,stroke:#28a745,stroke-width:2px;
    style CT2 fill:#d4edda,stroke:#28a745,stroke-width:2px;
    style CT3 fill:#d4edda,stroke:#28a745,stroke-width:2px;
    style CT4 fill:#d4edda,stroke:#28a745,stroke-width:2px;
    style CT5 fill:#d4edda,stroke:#28a745,stroke-width:2px;
    style CT6 fill:#d4edda,stroke:#28a745,stroke-width:2px;
```

* **`CT-BD-001` (Deploy DDL):** execução de `database/schema.sql` via SQL Editor do Supabase em `412 ms` (`Success. No rows returned`), com todas as tabelas ativas. **Status: Aprovado.**
* **`CT-BD-002` (Carga DML):** execução de `database/seeds.sql` (`Edifício JLL Torre Sul`, nó `ECO-ESP32-001`, 3 telemetrias e alerta `CT-NEG-003`) sem violação de FKs. **Status: Aprovado.**
* **`CT-BD-003` (Integridade Negativa):** inserção em `public.telemetry` com `device_id` inexistente (`ffffffff-ffff-ffff-ffff-ffffffffffff`) abortada pelo PostgreSQL com erro `23503` (`telemetry_device_id_fkey`). **Status: Aprovado.**
* **`CT-BD-004` (Consulta com JOIN):** junção entre `telemetry`, `devices` e `locations` retornando os 3 registros vinculados com 100% de integridade:

<div align="center">
  <img src="../../assets/evidencias_banco/validacao_query_supabase.png" alt="Validação da Consulta no Supabase" width="800">
  <br>
  <sub>Figura 1 – Execução da consulta relacional no SQL Editor do Supabase.</sub>
</div>

* **`CT-BD-005` (Índices e Performance):** `EXPLAIN ANALYZE` em `public.telemetry` ativando o índice `idx_telemetry_device_time` com custo de leitura $< 0{,}1\text{ ms}$. **Status: Aprovado.**
* **`CT-BD-006` (API RESTful PostgREST):** requisição `GET /rest/v1/telemetry?select=*` retornando HTTP `200 OK` com payload JSON íntegro. **Status: Aprovado.**

### 3.3 Matriz de Conformidade

| Requisito | Critério de Aceitação | Resultado Verificado | Status |
| :--- | :--- | :--- | :---: |
| **Banco em Nuvem** | Operação em nuvem sem custo e alta disponibilidade | Supabase PostgreSQL 15 ativo em `sa-east-1` (R$ 0/mês). | **Concluído** |
| **Integridade Relacional** | Vínculo entre dispositivo, localidade e telemetria | FKs validadas por testes positivos e negativos (`23503`). | **Concluído** |
| **Segurança e RLS** | Restrição de leitura/escrita em nível de linha | RLS ativo em 100% das tabelas públicas. | **Concluído** |
| **Histórico Preditivo** | Registro do cenário `CT-NEG-003` | Incidente e telemetrias registrados em `alerts` e `telemetry`. | **Concluído** |
| **Reprodutibilidade** | Scripts DDL e DML versionados no repositório | `schema.sql` e `seeds.sql` em `/database`. | **Concluído** |

---

## 4. Infraestrutura Docker, Broker MQTT e Nuvem

### 4.1 Broker MQTT e Containerização (Docker)

- **Broker em uso:** EMQX Cloud (plano Serverless), com TLS na porta `8883`, QoS 1 e ACL por usuário (seção 3.4.3.22 da documentação). Não há broker local: o Docker sobe só o backend e o painel (card #180).
- **Documentação detalhada:** [infraestrutura Docker (#132)](infraestrutura_docker_card132.md).

### 4.2 Orquestração e Implantação em Nuvem

- **Serviço:** Integração do Broker MQTT (EMQX Cloud) ao backend Docker em processo persistente (`src/backend`, local durante a bancada, com o blueprint `render.yaml` previsto, cards `#188`/`#189`), com a API publicada em modo *serverless* na **Vercel** (`src/backend/api/index.js`); o backend é o único serviço que grava no Supabase e expõe REST, 2FA/TOTP (`mfaService.js`), SSE (`/api/eventos`), `/api/saude` e sincronização idempotente (`idempotenciaService.js`), e à aplicação web/mobile **PWA** na **Vercel** (`src/frontend`, `vercel.json`, `manifest.webmanifest`, `public/sw.js`, *IndexedDB* e rewrite *first-party* `/api/*` → `BACKEND_URL`).
- **Documentação detalhada:** [infraestrutura em nuvem (#133 e #189)](infraestrutura_nuvem_card133.md).
