# Banco de Dados IoT — EcoFluxo (Supabase / PostgreSQL)
## Modelagem Conceitual, Lógica e Física

**Projeto:** EcoFluxo | **Grupo:** 1 — HydroVolt | **Cliente Parceiro:** JLL  
**Script DDL:** [`schema.sql`](./schema.sql) | **Documentação Principal:** [`document/documentacao.md`](../document/documentacao.md#modelagem-do-banco-de-dados-supabase--postgresql)  
**Data:** 16/11/2026 | **Versão:** 1.1 (Adequada aos Requisitos, Arquitetura e Firmware)

---

## 1. Introdução e Contexto do Projeto

A plataforma **EcoFluxo** tem como objetivo central o monitoramento contínuo de ativos prediais críticos (sistemas de climatização HVAC, *chillers*, bombas e quadros elétricos), o acompanhamento automatizado do consumo de utilidades (água e energia elétrica), a detecção antecipada de anomalias operacionais e o cálculo padronizado de indicadores de sustentabilidade (ESG) nos edifícios corporativos gerenciados pela **JLL**.

Para suportar essa operação distribuída conforme a arquitetura definida na Seção 3.3.5 do IoTDoc, a modelagem de banco de dados foi concebida sob quatro pilares técnicos e de negócio:
1. **Ingestão Multi-Sensor e Desduplicação de Séries Temporais (`RF03`, `RF04`, `RF05`, `RNF05`):** Capacidade de armazenar e indexar fluxos contínuos de medições colhidas pelos sensores acoplados ao microcontrolador ESP32 (`YF-S201`, `SCT-013`, `DS18B20`, `MPU-6050`, `BME280`, `VL53L1X` e sensor de vazamento), preservando os carimbos originais de coleta (`timestamp_coleta`, `boot_id`, `amostra`, `uptime_s`) e impedindo duplicidades durante o descarregamento (*flush* FIFO) do cartão microSD ou retransmissões MQTT (`QoS 1`).
2. **Isolamento de Falhas de Sensoriamento e Limiares Parametrizáveis (`RF06`, `RF08`, `RN08`, `RNF07`):** Segregação estrita entre leituras válidas (`STATUS_NORMAL`) e leituras fisicamente impossíveis ou corrompidas (`STATUS_SENSOR_FAULT`), mantendo os registros brutos para auditoria técnica sem contaminar os totalizadores de consumo, além de permitir que o Coordenador de Facilities ajuste limiares de alerta (`Atenção` e `Crítico`) e prazos de confirmação (`30 min`) por tipo de equipamento diretamente no banco, sem regravar o firmware.
3. **Segregação Operacional D-1, Benchmarking ESG e Coexistência (`RF09`, `RF10`, `RF12`, `RN01`, `RN02`, `RN05`):** Separação entre a visão de campo em tempo real (estados dos ativos e fila de alertas priorizada por criticidade *Tier 1*) e a base gerencial consolidada em **D-1** (fechamento diário às `00:00 BRT` com recálculo *upsert*), normalizada por ocupação (`colaboradores`) e por área construída útil (`m²`), além de suporte à emissão da Ficha Técnica padronizada sem criar workflow paralelo ao sistema corporativo de Ordens de Serviço (OS) da JLL.
4. **Conformidade Regulatória e Controle de Acesso no Servidor (`RF01`, `RNF06`, LGPD e Marco Civil da Internet):** Aplicação de *Row Level Security* (RLS) em 100% das tabelas conforme a matriz de permissões dos três perfis da solução (Quadro 3 do IoTDoc) e retenção de registros de acesso por 6 meses (Artigo 15 da Lei Federal nº 12.965/2014).

---

## 2. Modelo Conceitual de Dados

O modelo conceitual abstrai o domínio de gestão integrada de *facilities* da JLL e o pipeline de dados da plataforma EcoFluxo, definindo as entidades centrais, seus atributos e suas relações semânticas.

### 2.1 Entidades do Domínio

* **Localidade (`locations`):** Representa o edifício corporativo e a divisão física hierárquica monitorada (propriedade, bloco, andar e ambiente técnico), incluindo a área útil (`m²`) e a média de ocupantes para o cálculo dos indicadores `EUI` e `WUI` (`RF02`, `RF12`, `RN05`).
* **Ativo Predial (`assets`):** Representa o equipamento ou ponto de medição monitorado (`HVAC_CHILLER`, `BOMBA`, `QUADRO_ELETRICO`, `HIDROMETRO`), sua classificação de criticidade máxima (`is_tier_1`), sua especialidade (`eletrica`, `climatizacao`, `hidraulica`, `manutencao_geral`) e seu estado operacional em tempo real (`Normal`, `Atenção`, `Crítico` ou `Desconectado`) (`RF02`, `RF07`, `RN03`).
* **Limiar Operacional (`asset_thresholds`):** Armazena os limites físicos absolutos de validação (`RF06`), os limiares de disparo de alerta (`Atenção` e `Crítico`), o prazo de confirmação (`30 min`) e a janela de histerese (`60 min`) configuráveis por tipo de ativo e grandeza física (`RF08`, `RNF07`).
* **Dispositivo IoT (`devices`):** Representa o nó de hardware físico em campo (microcontrolador ESP32 DevKitC identificado por `device_code` e endereço `mac_address` exclusivos) associado a um ativo predial e sua localização (`RF02`, `RF03`).
* **Telemetria (`telemetry`):** Representa a série temporal de medições adquiridas pelos sensores a cada ciclo (`sensor_id`, `tipo_medicao`, `valor`, `unidade`, `status`, `pulsos`, `amostra`, `boot_id`, `uptime_s` e `recorded_at`), compatível com o arquivo local `/telemetria_*.csv` do cartão microSD e com o payload JSON do broker MQTT (`RF03`, `RF04`, `RF05`, `RF06`).
* **Alerta Operacional (`alerts`):** Representa os eventos de anomalia gerados quando uma leitura válida ultrapassa os limiares do ativo (`Atenção` ou `Crítico`), controlando a confirmação pelo técnico, o escalonamento automático após 30 minutos e os dados da Ficha Técnica para impressão/PDF (`RF08`, `RF09`, `RN02`).
* **Consolidação Diária D-1 (`daily_consolidations`):** Armazena o fechamento diário (referenciado ao fuso `BRT / UTC-3`) do consumo de água (`m³`), energia elétrica (`kWh`), horas de operação e ocupação média por ativo e localidade, excluindo leituras marcadas com `STATUS_SENSOR_FAULT` e suportando recálculo (*upsert*) quando chegam lotes atrasados do buffer offline (`RF10`, `RF11`, `RF12`, `RN01`, `RN08`).
* **Perfil de Usuário (`profiles`):** Mapeia os operadores autenticados na plataforma segundo os três perfis do projeto: `Técnico de Manutenção` (`maintenance_technician`), `Coordenador de Facilities` (`facilities_coordinator`) e `Consultor de Sustentabilidade` (`sustainability_consultant`) (`RF01`, Quadro 3).
* **Log de Auditoria e Acesso (`audit_logs`):** Registra logins bem-sucedidos, falhas de autenticação, bloqueios de permissão (`HTTP 401`/`403`) e operações sensíveis com usuário, endereço IP, data/hora, rota e resultado (`RNF06`, LGPD e Marco Civil da Internet).

### 2.2 Regras de Negócio e Cardinalidades

1. **Localidade x Ativo Predial (1 : N):**
   * *Regra:* Uma localidade/edifício abriga múltiplos ativos prediais monitorados, e cada ativo pertence obrigatoriamente a uma localidade física (`RF02`).
2. **Ativo Predial x Dispositivo IoT (1 : N):**
   * *Regra:* Um ativo predial é instrumentado por um ou mais dispositivos IoT, enquanto cada dispositivo IoT possui `device_code` e `mac_address` únicos na base (`RF02`).
3. **Dispositivo / Ativo x Telemetria (1 : N):**
   * *Regra:* Um dispositivo emite múltiplas leituras de sensores por ciclo de amostragem. Cada registro de telemetria é identificado de forma única pela combinação `(device_id, sensor_id, tipo_medicao, recorded_at, boot_id, amostra)`, prevenindo duplicações em reenvios do buffer offline (`RF03`, `RF05`, `RNF05`).
4. **Ativo / Telemetria x Alerta (1 : N):**
   * *Regra:* Violações de limiares em leituras válidas geram alertas vinculados ao ativo e ao dispositivo de origem, suprimindo disparos repetidos para a mesma anomalia dentro da janela de histerese de 60 minutos (`RF08`).
5. **Ativo / Localidade x Consolidação Diária D-1 (1 : N):**
   * *Regra:* Cada ativo possui no máximo um registro consolidado por data de referência (`UNIQUE (reference_date, asset_id)`), atualizado por *upsert* caso lotes atrasados do cartão microSD sejam recebidos posteriormente (`RF10`, `RN01`).
6. **Perfil x Alerta (0..1 : N) e Perfil x Log de Auditoria (0..1 : N):**
   * *Regra:* Um alerta inicia como `PENDENTE` e é confirmado pelo `Técnico de Manutenção` (`acknowledged_by`), que também registra as notas da Ficha Técnica (`RF08`, `RF09`). Tentativas de acesso autenticadas ou anônimas geram registros em `audit_logs` (`RNF06`).

---

## 3. Modelo Lógico e Processo de Normalização

O esquema relacional foi projetado e refinado em conformidade com as três primeiras formas normais (1FN, 2FN e 3FN):

### 3.1 Prova de Normalização (Formas Normais)

#### Primeira Forma Normal (1FN)
* **Critério:** Todos os atributos contêm valores atômicos (indivisíveis) e não há grupos de repetição ou vetores serializados em colunas transacionais.
* **Aplicação no EcoFluxo:**
  * O pacote JSON publicado no MQTT com o vetor de medições do ciclo (`RF05`) é decomposto na ingestão em linhas atômicas na tabela `telemetry`, na qual cada grandeza medida (`tipo_medicao`, `valor`, `unidade`, `status`) ocupa um registro escalar independente, espelhando a estrutura tabular do CSV local do firmware (`armazenamento.cpp`).
  * O campo `details` em `audit_logs` utiliza `JSONB` exclusivamente para metadados complementares de contexto, mantendo `user_id`, `ip_address`, `route`, `action`, `result` e `created_at` em colunas atômicas indexáveis.

#### Segunda Forma Normal (2FN)
* **Critério:** O modelo encontra-se na 1FN e todos os atributos não-chave dependem funcionalmente da totalidade da chave primária (ausência de dependências parciais).
* **Aplicação no EcoFluxo:**
  * Todas as entidades utilizam chaves primárias simples (`id` do tipo `UUID` ou `BIGSERIAL`), enquanto chaves candidatas compostas — como `(reference_date, asset_id)` em `daily_consolidations` e `(location_id, asset_type, tipo_medicao)` em `asset_thresholds` — são impostas por restrições `UNIQUE`, garantindo dependência funcional total de todos os atributos métricos.

#### Terceira Forma Normal (3FN)
* **Critério:** O modelo encontra-se na 2FN e nenhum atributo não-chave depende transitivamente de outro atributo não-chave.
* **Aplicação no EcoFluxo:**
  * Atributos do edifício (`building_name`, `area_m2`, `occupants_count`) residem exclusivamente em `locations`; atributos do equipamento (`asset_type`, `specialty`, `is_tier_1`, `operational_status`) residem exclusivamente em `assets`; e metadados de rede/firmware (`mac_address`, `firmware_version`, `ip_address`) residem exclusivamente em `devices`.
  * As tabelas de séries temporais (`telemetry`) e agregações (`daily_consolidations`) referenciam apenas chaves estrangeiras, evitando redundância e anomalias de atualização.

---

## 4. Diagrama Entidade-Relacionamento (DER)

A notação abaixo utiliza o padrão *Crow's Foot* em Mermaid para representar as entidades, chaves primárias (`PK`), chaves estrangeiras (`FK`), restrições de unicidade (`UK`) e relacionamentos do esquema físico:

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
        varchar sensor_id "Sensor físico (YF-S201, SCT-013...)"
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

---

## 5. Dicionário de Dados Completo

### 5.1 Tipos Enumerados (Custom ENUM Types)

Os tipos enumerados do PostgreSQL seguem estritamente a nomenclatura normativa dos Requisitos Funcionais (`RF01`, `RF06`, `RF07`, `RF08`) e do firmware (`armazenamento.cpp`):

* **`user_role` (`RF01` e Quadro 3 — Seção 3.3.3.2):**
  * `'maintenance_technician'`: **Técnico de Manutenção** (Perfil Operacional — acessa fila de alertas com confirmação, estado dos ativos em tempo real e emissão de Ficha Técnica/histórico no celular/computador do prédio).
  * `'facilities_coordinator'`: **Coordenador de Facilities** (Perfil Tático — acompanha estado dos ativos e fila de alertas em modo leitura, recebe notificações de alertas `Crítico`, visualiza painéis D-1, indicadores ESG, *benchmarking*, exporta `.csv` e é o único perfil autorizado a cadastrar dispositivos, ativos e limiares).
  * `'sustainability_consultant'`: **Consultor de Sustentabilidade** (Perfil Estratégico — acessa painéis consolidados em D-1, indicadores ESG normalizados `EUI`/`WUI`, *benchmarking* entre propriedades e exportação `.csv`).
* **`asset_status` (`RF07`):**
  * `'Normal'`: Todos os parâmetros operacionais dentro da faixa nominal.
  * `'Atenção'`: Qualquer parâmetro atingiu o limiar de atenção configurado (`RF08`).
  * `'Crítico'`: Parâmetro atingiu o limiar crítico ou alerta não confirmado em 30 minutos (`RF08`).
  * `'Desconectado'`: Ausência de telemetria por mais de 3 ciclos nominais (`90 s`).
* **`asset_specialty` (`RF07`):**
  * `'eletrica'`, `'climatizacao'`, `'hidraulica'`, `'manutencao_geral'` (organização em abas na interface móvel do técnico conforme solicitado pela JLL na Sprint Review 1).
* **`telemetry_status` (`RF04`, `RF05`, `RF06`, `RF13`, `RN08`):**
  * `'STATUS_NORMAL'`: Leitura validada dentro dos limites físicos plausíveis; integrada aos cálculos de consumo, médias e indicadores ESG.
  * `'STATUS_SENSOR_FAULT'`: Leitura fora da escala física (ex.: vazão `> 30 L/min`, janela `> 15 s` ou temperatura fora de `-20 °C a 150 °C`) ou falha de transdutor; preservada na tabela para auditoria técnica e excluída compulsoriamente dos totalizadores e indicadores ESG.
* **`alert_severity` (`RF08`):**
  * `'Atenção'`, `'Crítico'`.
* **`alert_status` (`RF08`, `RF09`):**
  * `'PENDENTE'`, `'CONFIRMADO'`, `'RESOLVIDO'`.

---

### 5.2 Estrutura das Tabelas

#### Tabela: `locations`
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

---

#### Tabela: `assets`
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

---

#### Tabela: `asset_thresholds`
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

---

#### Tabela: `devices`
| Campo | Tipo PostgreSQL | Chave | Nulo? | Valor Padrão | Descrição de Negócio |
| :--- | :--- | :---: | :---: | :--- | :--- |
| `id` | `UUID` | **PK** | Não | `gen_random_uuid()` | Chave primária universal do dispositivo IoT. |
| `device_code` | `VARCHAR(50)` | **UK** | Não | — | Identificador lógico único (`device_id`, ex: `'ECO-ESP32-001'`) (`RF02`). |
| `mac_address` | `VARCHAR(17)` | **UK** | Não | — | Endereço físico MAC exclusivo; impede duplicidade com erro HTTP 409 (`RF02`). |
| `asset_id` | `UUID` | **FK** | Sim | `NULL` | Aponta para `assets(id)` (`ON DELETE SET NULL`) (`RF02`). |
| `location_id` | `UUID` | **FK** | Sim | `NULL` | Aponta para `locations(id)` (`ON DELETE SET NULL`) (`RF02`). |
| `firmware_version`| `VARCHAR(20)` | — | Não | `'v1.0'` | Versão do firmware embarcado (mesma versão entre dispositivos — `RNF08`). |
| `sampling_interval_s` | `INTEGER` | — | Não | `30` | Ciclo nominal de coleta em segundos parametrizável (`RF04`). |
| `ip_address` | `VARCHAR(45)` | — | Sim | `NULL` | Endereço IP na rede Wi-Fi corporativa 2,4 GHz. |
| `last_ping` | `TIMESTAMPTZ` | — | Sim | `NULL` | Timestamp do último pacote recebido pelo backend. |
| `is_active` | `BOOLEAN` | — | Não | `true` | Indica se o nó sensor está ativo na operação. |
| `created_at` | `TIMESTAMPTZ` | — | Não | `now()` | Data de registro no catálogo. |
| `updated_at` | `TIMESTAMPTZ` | — | Não | `now()` | Data da última atualização cadastral. |

---

#### Tabela: `telemetry`
| Campo | Tipo PostgreSQL | Chave | Nulo? | Valor Padrão | Descrição de Negócio |
| :--- | :--- | :---: | :---: | :--- | :--- |
| `id` | `BIGSERIAL` | **PK** | Não | Auto-incremento | Chave sequencial de 64 bits para inserção rápida (*append-only*). |
| `device_id` | `UUID` | **FK** / **UK** | Não | — | Aponta para `devices(id)` (`ON DELETE CASCADE`) (`RF05`). |
| `asset_id` | `UUID` | **FK** | Sim | `NULL` | Aponta para `assets(id)` resolvido na ingestão (`RF02`, `RF05`). |
| `sensor_id` | `VARCHAR(50)` | **UK** | Não | — | Identificador do sensor (`'YF-S201'`, `'SCT-013'`, `'DS18B20'`, `'MPU-6050'`, `'BME280'`, `'VL53L1X'`) (`RF04`, `RF05`). |
| `tipo_medicao` | `VARCHAR(50)` | **UK** | Não | — | Grandeza física medida (`'vazao_instantanea'`, `'volume_periodo'`, `'volume_acumulado'`, `'corrente_rms'`, `'energia_kwh'`, `'temperatura_carcaca'`, `'vibracao'`, `'temperatura_ambiente'`, `'umidade_ambiente'`, `'ocupacao_pessoas'`, `'vazamento'`). |
| `valor` | `NUMERIC(14,4)` | — | Não | — | Valor numérico quantificado da grandeza (`RF04`, `RF05`). |
| `unidade` | `VARCHAR(20)` | — | Não | — | Unidade padronizada (`'L/min'`, `'L'`, `'m3'`, `'A'`, `'kWh'`, `'C'`, `'g'`, `'%'`, `'ocupantes'`). |
| `status` | `telemetry_status`| — | Não | `'STATUS_NORMAL'` | Rótulo de validação: `'STATUS_NORMAL'` ou `'STATUS_SENSOR_FAULT'` (`RF06`, `RN08`). |
| `pulsos` | `BIGINT` | — | Sim | `0` | Contagem de pulsos acumulada no ciclo quando aplicável (`armazenamento.cpp`). |
| `amostra` | `BIGINT` | **UK** | Sim | `NULL` | Sequencial da amostra gerada pelo firmware (`armazenamento.cpp`). |
| `boot_id` | `INTEGER` | **UK** | Sim | `NULL` | Contador de reinicializações do ESP32 (`armazenamento.cpp`). |
| `uptime_s` | `BIGINT` | — | Sim | `NULL` | Segundos desde o boot no instante da captura (`armazenamento.cpp`). |
| `hora_valida` | `BOOLEAN` | — | Não | `true` | Indica se o relógio estava sincronizado via NTP na coleta (`hora.cpp`). |
| `recorded_at` | `TIMESTAMPTZ` | **UK** | Não | `now()` | Carimbo original de coleta (`timestamp_coleta`) em ISO 8601 (`RF03`, `RF05`). |
| `ingested_at` | `TIMESTAMPTZ` | — | Não | `now()` | Carimbo de persistência no banco para auditoria de latência (`RNF02`). |

*Estratégia de Índices e Desduplicação:*
* `CONSTRAINT uq_telemetry_dedup UNIQUE NULLS NOT DISTINCT (device_id, sensor_id, tipo_medicao, recorded_at, boot_id, amostra)`: Garante que o reenvio FIFO do cartão microSD após quedas de Wi-Fi de até 24 h (`RF03`, `RNF05`) e retransmissões MQTT `QoS 1` (`RF05`) sejam idempotentes e nunca dupliquem leituras.
* `CREATE INDEX idx_telemetry_device_time ON public.telemetry (device_id, recorded_at DESC);`
* `CREATE INDEX idx_telemetry_asset_metric_time ON public.telemetry (asset_id, tipo_medicao, recorded_at DESC);`
* `CREATE INDEX idx_telemetry_status_time ON public.telemetry (status, recorded_at DESC);`

---

#### Tabela: `alerts`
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

---

#### Tabela: `daily_consolidations`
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

---

#### Tabela: `profiles`
| Campo | Tipo PostgreSQL | Chave | Nulo? | Valor Padrão | Descrição de Negócio |
| :--- | :--- | :---: | :---: | :--- | :--- |
| `id` | `UUID` | **PK** / **FK**| Não | — | Referência direta ao usuário no Supabase Auth (`auth.users(id)`). |
| `full_name` | `TEXT` | — | Não | — | Nome completo do colaborador. |
| `email` | `TEXT` | **UK** | Não | — | E-mail corporativo exclusivo utilizado na autenticação (`RF01`). |
| `role` | `user_role` | — | Não | `'maintenance_technician'` | Perfil RBAC conforme Quadro 3 (`maintenance_technician`, `facilities_coordinator`, `sustainability_consultant`). |
| `phone` | `TEXT` | — | Sim | `NULL` | Telefone corporativo de contato. |
| `created_at` | `TIMESTAMPTZ` | — | Não | `now()` | Data de criação do perfil. |
| `updated_at` | `TIMESTAMPTZ` | — | Não | `now()` | Data da última atualização cadastral. |

---

#### Tabela: `audit_logs`
| Campo | Tipo PostgreSQL | Chave | Nulo? | Valor Padrão | Descrição de Negócio |
| :--- | :--- | :---: | :---: | :--- | :--- |
| `id` | `BIGSERIAL` | **PK** | Não | Auto-incremento | Identificador sequencial do registro de acesso/auditoria. |
| `user_id` | `UUID` | **FK** | Sim | `NULL` | Aponta para `profiles(id)` (`ON DELETE SET NULL`). |
| `ip_address` | `VARCHAR(45)` | — | Não | — | Endereço IP de origem (IPv4/IPv6), exigido pelo Marco Civil da Internet (Art. 15). |
| `user_agent` | `TEXT` | — | Sim | `NULL` | Identificação do navegador/dispositivo cliente. |
| `route` | `TEXT` | — | Não | — | Rota ou endpoint requisitado (verificação `(f)` do `RNF06`). |
| `action` | `TEXT` | — | Não | — | Operação realizada (`'LOGIN'`, `'ACCESS_DENIED'`, `'CONFIRM_ALERT'`, `'EXPORT_CSV'`). |
| `result` | `VARCHAR(30)` | — | Não | — | Resultado da requisição (`'SUCCESS'`, `'HTTP_401'`, `'HTTP_403'`, `'INVALID_CREDENTIALS'`). |
| `details` | `JSONB` | — | Sim | `NULL` | Contexto adicional da operação (ex.: justificativa de reprocessamento D-1 — `RN01`). |
| `created_at` | `TIMESTAMPTZ` | — | Não | `now()` | Carimbo de data/hora oficial do evento em UTC. |

---

## 6. Decisões Arquiteturais e Políticas de Governança

### 6.1 Chaves Primárias: Hibridismo entre `UUID` e `BIGSERIAL`
* **Entidades Cadastrais, Operacionais e Analíticas (`locations`, `assets`, `asset_thresholds`, `devices`, `alerts`, `daily_consolidations`, `profiles`):**  
  Utilizam identificadores universais **`UUID v4`**, prevenindo enumeração sequencial de rotas na API/frontend e facilitando referências distribuídas.
* **Entidades de Alta Frequência (`telemetry`, `audit_logs`):**  
  Utilizam inteiros de 64 bits **`BIGSERIAL`**, reduzindo o tamanho das páginas de índice B-Tree (8 bytes contra 16 bytes do UUID) e otimizando a escrita contínua (*append-only*).

### 6.2 Controle de Acesso Baseado em Papéis (RBAC / RLS) — Aderência ao Quadro 3 (`RNF06`)
As políticas de *Row Level Security* (RLS) aplicam diretamente no PostgreSQL as regras do **Quadro 3 (Seção 3.3.3.2 do IoTDoc)**:
1. **Cadastro de locais, ativos, dispositivos e limiares (`locations`, `assets`, `devices`, `asset_thresholds`):** escrita (`INSERT`, `UPDATE`, `DELETE`) restrita exclusivamente ao perfil `facilities_coordinator` (`RF02`, `RF08`, `RNF07`).
2. **Fila de alertas e confirmação (`alerts`):** leitura permitida apenas a `maintenance_technician` e `facilities_coordinator` (bloqueada para `sustainability_consultant`); confirmação de recebimento (`UPDATE`) permitida ao `maintenance_technician` (com escalonamento automático via `service_role` após 30 minutos).
3. **Painéis consolidados D-1 e ESG (`daily_consolidations`):** leitura permitida apenas a `facilities_coordinator` e `sustainability_consultant` (bloqueada para `maintenance_technician`, conforme `RN01` e Quadro 3).
4. **Registro de acessos (`audit_logs`):** inserção restrita ao backend (`service_role`) para evitar falsificação de registros por clientes, e leitura bloqueada para todos os perfis na interface, ficando restrita à auditoria direta no banco (`Seção 3.3.3.2`).

### 6.3 Política de Governança e Retenção de Dados (LGPD e Marco Civil)
Em conformidade com a Política de Privacidade (Seção 3.1.6 do IoTDoc):
1. **Registros de Conexão e Acesso (`audit_logs`):** retidos pelo prazo legal obrigatório de **6 meses (180 dias)** conforme o Artigo 15 da Lei nº 12.965/2014 (Marco Civil da Internet), com descarte automatizado após esse período (`RNF06`).
2. **Séries Temporais de Telemetria Bruta (`telemetry`):** retidas por **12 meses** para auditorias sazonais e certificações ESG (LEED e AQUA-HQE), permanecendo os dados agregados em `daily_consolidations` desvinculados de dados pessoais (Art. 12 da LGPD).
3. **Direitos do Titular e Descarte de Contas (`profiles`):** exclusão em até 30 dias após o encerramento de vínculo contratual, preservando a integridade histórica de alertas e logs de auditoria por meio de `ON DELETE SET NULL`.

---

## 7. Rastreabilidade com os Requisitos, Regras de Negócio e Testes do Projeto

| Requisito / Regra | Caso de Teste / Verificação Associada | Mecanismo Implementado na Modelagem (`database/schema.sql`) |
| :--- | :--- | :--- |
| **RF01** (Autenticação e Controle de Acesso por Perfil — RBAC) | `RN01`, `RNF04`, `RNF06` (verificações `a`, `b`, `c`, `f`) | Tabela `profiles` vinculada a `auth.users`, ENUM `user_role` com os 3 perfis do projeto, função `current_user_role()` e políticas RLS espelhando o Quadro 3. |
| **RF02** (Cadastro de Devices e Associação de Ativos Prediais) | `RN03`, `RN07`, `RNF07`, `RNF08` (verificações `a` e `b`) | Tabelas `locations`, `assets` e `devices` com restrições `UNIQUE` em `device_code`, `mac_address` e `asset_code`, além de escrita restrita ao `Coordenador de Facilities`. |
| **RF03 / RF05** (Buffer Offline em microSD e Ingestão MQTT JSON) | `RN07`, `RNF03`, `RNF05`, `CT26`, `CT29`, `CT30`, `CT32` | Tabela `telemetry` com `recorded_at` (`timestamp_coleta`), `boot_id`, `amostra`, `uptime_s` e constraint `uq_telemetry_dedup` para recepção FIFO sem duplicidade. |
| **RF04** (Coleta Não Invasiva Multi-Sensor e Utilities) | `RN03`, `RNF05`, `RNF08`, `CT18`, `CT22`, `CT27`, `CT28`, `CT29`, `CT38`, `CT39` | Modelagem multi-grandeza em `telemetry` (`sensor_id`, `tipo_medicao`, `valor`, `unidade`, `pulsos`) suportando água, corrente, energia, temperatura, vibração, ambiente, ocupação e vazamento. |
| **RF06** (Validação de Dados e Isolamento de Falhas de Sensoriamento) | `RN08`, `RNF01`, `CT08`, `CT11`, `CT14`, `CT15`, `CT23`, `CT31`, `CT32`, `CT36` | Tipo `telemetry_status` (`STATUS_NORMAL` e `STATUS_SENSOR_FAULT`), limites físicos em `asset_thresholds` e separação entre `valid_samples_count` e `fault_samples_count` em `daily_consolidations`. |
| **RF07** (Monitoramento em Tempo Real do Estado de Ativos Críticos) | `RN03`, `RN07`, `RNF02`, `RNF04`, `CT01`, `CT02`, `CT04`, `CT05`, `CT16`, `CT17` | Tabela `assets` com `is_tier_1`, `specialty`, `operational_status` (`Normal`, `Atenção`, `Crítico`, `Desconectado`) e `last_communication_at` (*heartbeat* de 90 s). |
| **RF08** (Detecção de Anomalias Operacionais e Geração de Alertas) | `RN01`, `RN02`, `RN03`, `RNF01`, `RNF02`, `RNF07`, `CT02`, `CT03`, `CT06`, `CT19`, `CT20` | Tabelas `asset_thresholds` (limiares configuráveis sem regravar firmware, SLA de 30 min e histerese de 60 min) e `alerts` (fila ordenada por severidade e *Tier 1*). |
| **RF09** (Emissão de Ficha Técnica Padronizada e Histórico de Eventos) | `RN02`, `RN04`, `RNF03`, `CT04` | Campos `measured_value`, `acknowledged_by`, `acknowledged_at`, `technical_notes` e `resolved_at` em `alerts`, sustentando a impressão/PDF sem acionar o sistema de OS externo da JLL. |
| **RF10 / RF11** (Consolidação Diária em D-1 e Dashboards Gerenciais) | `RN01`, `RN04`, `RN06`, `RNF01`, `RNF05` | Tabela `daily_consolidations` com `reference_date` (BRT), `water_consumption_m3`, `energy_consumption_kwh`, `operating_hours`, `reprocessed_at` e constraint `UNIQUE (reference_date, asset_id)` para *upsert*. |
| **RF12 / RF13** (Indicadores ESG Normalizados, Benchmarking e Exportação `.CSV`) | `RN05`, `RNF01`, `RNF03`, `RNF04`, `RNF06`, `CT18` | Colunas `area_m2` e `occupants_count` em `locations` e `avg_occupants` em `daily_consolidations` para cálculo de `EUI` e `WUI` (*per capita* e por `m²`) e exportação padronizada. |
| **Auditoria e Segurança (`RNF06`)** | LGPD (Art. 18 e 46) e Marco Civil da Internet (Art. 15) | Tabela `audit_logs` registrando `user_id`, `ip_address`, `route`, `action`, `result` e `created_at`, com retenção de 6 meses e RLS ativo em todas as tabelas. |
