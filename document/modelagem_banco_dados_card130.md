# Documentação Técnica — Card #130
## Modelagem Conceitual, Lógica e Física do Banco de Dados IoT (EcoFluxo)

**Projeto:** EcoFluxo | **Grupo:** 1 — HydroVolt | **Cliente Parceiro:** JLL  
**Sprint:** 03 | **Card de Referência:** `#130 — SP03: Modelagem do banco de dados da solução IoT`  
**Revisor(a) da Entrega:** Ana  
**Data:** 16/11/2026 | **Versão:** 1.0 (Final)

---

## 1. Introdução e Contexto do Projeto

O sistema **EcoFluxo** tem como objetivo central o monitoramento em tempo real do balanço hídrico, predição antecipada de anomalias (microvazamentos noturnos) e detecção de falhas físicas de instrumentação nas instalações prediais corporativas operadas pela **JLL**.

Para suportar essa missão crítica, a modelagem de banco de dados foi concebida sob os seguintes pilares de engenharia de software e requisitos de negócio:
1. **Alta Frequência de Ingestão de Séries Temporais:** Capacidade de armazenar e indexar fluxos contínuos de medições de pressão hidrostática (bar) e vazão de água (L/min) emitidos periodicamente pelos nós sensores ESP32.
2. **Integridade Referencial e Tolerância a Falhas:** Rastreabilidade entre leituras elétricas brutas do conversor analógico-digital (ADC) e alertas preditivos de manutenção.
3. **Conformidade Regulatória (LGPD e Marco Civil da Internet):** Segregação formal entre telemetrias operacionais e registros de conexão/acesso com trilha de auditoria (Artigo 15 da Lei Federal nº 12.965/2014).
4. **Viabilidade Econômica (Custo Zero em Nuvem):** Arquitetura 100% suportada no nível gratuito permanente (*Free Tier*) do **Supabase (PostgreSQL 15+)**, dispensando custos com infraestrutura na fase de MVP e validação operacional.

---

## 2. Modelo Conceitual de Dados

O modelo conceitual abstrai o domínio de negócios da JLL e as interações do ecossistema IoT, definindo as entidades centrais, seus atributos essenciais e suas relações semânticas.

### 2.1 Entidades do Domínio

* **Localidade (`locations`):** Representa o espaço físico predial monitorado (torres comerciais, prumadas hidráulicas, barriletes técnicos ou subsolos de bombas).
* **Dispositivo Sensor (`devices`):** Representa a unidade de hardware físico (nó microcontrolador ESP32 equipado com transdutor de pressão e sensor de fluxo de água).
* **Telemetria (`telemetry`):** Representa a série temporal de medições colhidas em campo a cada ciclo de amostragem (pressão, vazão, volume acumulado e status do hardware).
* **Alerta / Incidente (`alerts`):** Representa eventos anômalos detectados pelo algoritmo preditivo (ex: `CT-NEG-003` - microvazamento noturno) ou pelo circuito eletrônico (ex: `CT-HW-023` - cabo rompido / pino flutuante).
* **Perfil de Operador (`profiles`):** Mapeia os colaboradores autorizados da JLL conforme a matriz de personas e papéis ocupacionais (Estratégico, Tático e Operacional).
* **Log de Auditoria (`audit_logs`):** Registra as ações de acesso e comandos operacionais realizados no sistema para conformidade jurídica e segurança cibernética.

### 2.2 Regras de Negócio e Cardinalidades

1. **Localidade x Dispositivo (1 : N):**
   * *Regra:* Uma localidade predial pode abrigar zero ou múltiplos dispositivos sensores instalados em suas prumadas, mas cada dispositivo está fisicamente alocado em no máximo uma localidade por vez.
2. **Dispositivo x Telemetria (1 : N):**
   * *Regra:* Um dispositivo sensor emite milhares de registros de telemetria ao longo de sua vida útil. Cada registro de telemetria pertence obrigatoriamente e exclusivamente a um único dispositivo sensor.
3. **Dispositivo x Alerta (1 : N):**
   * *Regra:* Um dispositivo sensor pode originar múltiplos alertas ao longo do tempo. Todo alerta está vinculado de forma estrita ao dispositivo que detectou a anomalia.
4. **Perfil x Alerta (0..1 : N):**
   * *Regra:* Um alerta pode ser criado automaticamente pelo sistema sem operador atribuído (estado `PENDENTE`). Posteriormente, ele pode ser assumido, analisado ou resolvido por um operador específico (`acknowledged_by`).
5. **Perfil x Log de Auditoria (0..1 : N):**
   * *Regra:* Um operador autenticado gera múltiplos registros de auditoria em suas sessões de trabalho. Registros de auditoria de tentativas de acesso não autenticadas podem possuir o identificador de operador nulo.

---

## 3. Modelo Lógico e Processo de Normalização

O modelo relacional foi normalizado para assegurar a eliminação de redundâncias indesejadas, preservar a integridade referencial e otimizar as consultas de leitura da interface gráfica.

### 3.1 Prova de Normalização (Formas Normais)

#### Primeira Forma Normal (1FN)
* **Critério:** Todos os atributos contêm apenas valores atômicos (indivisíveis) e não existem grupos de repetição ou listas embutidas nas colunas transacionais.
* **Aplicação no EcoFluxo:**
  * As leituras de sensores (`pressure_bar`, `flow_rate_lmin`, `adc_raw_value`) são colunas escalares independentes com tipos de dados precisos (`NUMERIC`, `INTEGER`), eliminando o armazenamento de strings concatenadas ou listas de leituras.
  * O campo `details` na tabela `audit_logs` faz uso de `JSONB` estritamente para metadados complementares variáveis de navegação, mantendo todos os campos essenciais de auditoria (IP, timestamp, ação) atômicos.

#### Segunda Forma Normal (2FN)
* **Critério:** O modelo atende à 1FN e todos os atributos não-chave dependem funcionalmente da totalidade da chave primária (ausência de dependências parciais).
* **Aplicação no EcoFluxo:**
  * Todas as tabelas possuem chaves primárias simples (`UUID` ou `BIGSERIAL`), não existindo chaves primárias compostas com atributos dependentes apenas de parte da chave.

#### Terceira Forma Normal (3FN)
* **Critério:** O modelo atende à 2FN e nenhum atributo não-chave depende transitivamente de outro atributo não-chave (ausência de dependências transitivas).
* **Aplicação no EcoFluxo:**
  * Informações descritivas do edifício e setor predial (`building_name`, `floor_sector`) pertencem exclusivamente à entidade `locations`. A tabela de dispositivos referencia apenas `location_id`, e a tabela de telemetria referencia apenas `device_id`. Dessa forma, nenhuma informação predial é duplicada nas séries temporais de alta frequência.

---

## 4. Diagrama Entidade-Relacionamento (DER)

A notação gráfica abaixo utiliza o padrão *Crow's Foot* (Pé de Galinha) para ilustrar todas as entidades, seus tipos de dados e os relacionamentos com suas respectivas restrições de chave primária (PK) e estrangeira (FK):

```mermaid
erDiagram
    LOCATIONS ||--o{ DEVICES : "abriga (1:N)"
    DEVICES ||--o{ TELEMETRY : "gera (1:N)"
    DEVICES ||--o{ ALERTS : "dispara (1:N)"
    PROFILES ||--o{ ALERTS : "trata (1:N)"
    PROFILES ||--o{ AUDIT_LOGS : "origina (1:N)"

    LOCATIONS {
        uuid id PK "Identificador único do local"
        text name "Nome do barrilete / prumada"
        text building_name "Nome do edifício corporativo"
        text floor_sector "Andar ou setor de instalação"
        text description "Detalhes técnicos da área"
        timestamptz created_at "Data/hora de criação"
    }

    DEVICES {
        uuid id PK "Identificador interno do nó"
        varchar device_code UK "Código do sensor (ECO-ESP32-XXX)"
        uuid location_id FK "Vínculo com localidade predial"
        device_status status "Estado operacional do hardware"
        varchar mac_address "MAC address Wi-Fi físico"
        varchar firmware_version "Versão do firmware embarcado"
        varchar ip_address "Endereço IP na rede predial"
        timestamptz last_ping "Timestamp do último heartbeat"
        boolean is_active "Flag de habilitação do nó"
        timestamptz created_at "Data de inclusão"
        timestamptz updated_at "Data de modificação"
    }

    TELEMETRY {
        bigserial id PK "Chave sequencial de alta performance"
        uuid device_id FK "Dispositivo IoT emissor"
        numeric pressure_bar "Pressão hidrostática em bar"
        numeric flow_rate_lmin "Vazão instantânea (L/min)"
        numeric accumulated_volume_m3 "Volume acumulado medido (m³)"
        integer adc_raw_value "Leitura ADC bruta (0 a 4095)"
        device_status hardware_status "Diagnóstico físico da leitura"
        timestamptz recorded_at "Momento da amostragem"
    }

    ALERTS {
        uuid id PK "Identificador do evento"
        uuid device_id FK "Dispositivo com anomalia"
        alert_severity severity "Nível de gravidade do alerta"
        varchar title "Título do incidente"
        text message "Descrição do diagnóstico"
        varchar code "Código da regra acionada"
        alert_status status "Estado do fluxo de resolução"
        uuid acknowledged_by FK "Operador responsável"
        timestamptz acknowledged_at "Data de reconhecimento"
        timestamptz resolved_at "Data de finalização"
        timestamptz created_at "Data de disparo"
    }

    PROFILES {
        uuid id PK "ID referenciando auth.users"
        text full_name "Nome completo do colaborador"
        text email UK "E-mail corporativo JLL"
        user_role role "Perfil de acesso (RBAC)"
        text phone "Telefone para plantão"
        timestamptz created_at "Data de cadastro"
        timestamptz updated_at "Data de alteração"
    }

    AUDIT_LOGS {
        bigserial id PK "ID sequencial do registro"
        uuid user_id FK "Operador autenticado"
        varchar ip_address "IP de origem (Marco Civil)"
        text user_agent "Navegador ou cliente emissor"
        text action "Ação realizada no sistema"
        jsonb details "Metadados do evento"
        timestamptz created_at "Data e hora exata (UTC)"
    }
```

---

## 5. Dicionário de Dados Completo

### 5.1 Tipos Enumerados (Custom ENUM Types)

Para resguardar a integridade semântica dos dados e evitar valores inconsistentes, foram definidos tipos enumerados nativos do PostgreSQL:

* **`user_role`:**
  * `'property_manager'`: Perfil Estratégico (acesso a relatórios consolidados de sustentabilidade e balanço financeiro).
  * `'facilities_supervisor'`: Perfil Tático (gestão de limiares, análise gráfica cruzada e aprovação de vistorias).
  * `'field_technician'`: Perfil Operacional (recebimento de alertas de campo e registro de intervenções no barrilete).
  * `'admin'`: Administrador da plataforma técnica.
* **`device_status`:**
  * `'OPERACIONAL'`: Nó sensor operando dentro dos parâmetros elétricos e hidráulicos normais.
  * `'FALHA_CABO_ROMPIDO'`: Condição de circuito aberto no ADC ($ADC < 80$, conforme `CT-HW-023`).
  * `'FALHA_CURTO_CIRCUITO'`: Condição de saturação no ADC ($ADC > 4020$, conforme `CT-HW-023`).
  * `'FALHA_I2C_LCD'`: Ausência de resposta do periférico de display local no barramento I2C.
  * `'OFFLINE'`: Ausência de comunicação ou perda de sinal Wi-Fi/MQTT prolongada.
* **`alert_severity`:**
  * `'BAIXA'`, `'MEDIA_PREDITIVA'`, `'ALTA'`, `'CRITICA'`.
* **`alert_status`:**
  * `'PENDENTE'`, `'EM_ANALISE'`, `'RESOLVIDO'`, `'FALSO_POSITIVO'`.

---

### 5.2 Estrutura das Tabelas

#### Tabela: `locations`
| Campo | Tipo PostgreSQL | Chave | Nulo? | Valor Padrão | Descrição de Negócio |
| :--- | :--- | :---: | :---: | :--- | :--- |
| `id` | `UUID` | **PK** | Não | `gen_random_uuid()` | Chave primária universal do local. |
| `name` | `TEXT` | — | Não | — | Nome descritivo da instalação (ex: 'Barrilete Principal - Prumada A'). |
| `building_name` | `TEXT` | — | Não | — | Nome da torre ou edifício corporativo da JLL. |
| `floor_sector` | `TEXT` | — | Sim | `NULL` | Andar ou pavimento específico de medição. |
| `description` | `TEXT` | — | Sim | `NULL` | Anotações sobre ramais hidráulicos e registros de fechamento. |
| `created_at` | `TIMESTAMPTZ` | — | Não | `now()` | Registro temporal da criação do local. |

---

#### Tabela: `devices`
| Campo | Tipo PostgreSQL | Chave | Nulo? | Valor Padrão | Descrição de Negócio |
| :--- | :--- | :---: | :---: | :--- | :--- |
| `id` | `UUID` | **PK** | Não | `gen_random_uuid()` | Chave primária universal do nó sensor. |
| `device_code` | `VARCHAR(50)` | **UK** | Não | — | Identificador alfanumérico único gravado no equipamento. |
| `location_id` | `UUID` | **FK** | Sim | `NULL` | Aponta para `locations(id)` (`ON DELETE SET NULL`). |
| `status` | `device_status` | — | Não | `'OPERACIONAL'` | Estado elétrico e de conectividade do nó. |
| `mac_address` | `VARCHAR(17)` | — | Sim | `NULL` | Endereço físico MAC da placa de rede Wi-Fi do ESP32. |
| `firmware_version`| `VARCHAR(20)`| — | Não | `'v2.0'` | Versão atual do firmware com WDT e tolerância a falhas. |
| `ip_address` | `VARCHAR(45)` | — | Sim | `NULL` | Endereço IP atribuído pelo roteador da rede predial. |
| `last_ping` | `TIMESTAMPTZ` | — | Sim | `NULL` | Último sinal de presença recebido. |
| `is_active` | `BOOLEAN` | — | Não | `true` | Determina se os dados enviados pelo sensor devem ser processados. |
| `created_at` | `TIMESTAMPTZ` | — | Não | `now()` | Timestamp de registro no inventário. |
| `updated_at` | `TIMESTAMPTZ` | — | Não | `now()` | Timestamp de alteração cadastral. |

---

#### Tabela: `telemetry`
| Campo | Tipo PostgreSQL | Chave | Nulo? | Valor Padrão | Descrição de Negócio |
| :--- | :--- | :---: | :---: | :--- | :--- |
| `id` | `BIGSERIAL` | **PK** | Não | Auto-incremento | Chave sequencial numérica de 64 bits de alta velocidade. |
| `device_id` | `UUID` | **FK** | Não | — | Aponta para `devices(id)` (`ON DELETE CASCADE`). |
| `pressure_bar` | `NUMERIC(5,2)` | — | Não | — | Pressão manométrica medida na tubulação em bar (0.00 a 10.00). |
| `flow_rate_lmin` | `NUMERIC(6,2)` | — | Não | `0.00` | Vazão instantânea de água em litros por minuto. |
| `accumulated_volume_m3`| `NUMERIC(10,4)`| — | Não | `0.0000` | Volume total de água acumulado no ponto de medição ($m^3$). |
| `adc_raw_value` | `INTEGER` | — | Sim | `NULL` | Leitura bruta do conversor A/D (0 a 4095) para telemetria diagnóstica. |
| `hardware_status`| `device_status`| — | Não | `'OPERACIONAL'` | Classificação de integridade apurada pelo firmware no ciclo. |
| `recorded_at` | `TIMESTAMPTZ` | — | Não | `now()` | Timestamp original em que a leitura foi realizada pelo hardware. |

*Estratégia de Índices:*
* `CREATE INDEX idx_telemetry_device_time ON public.telemetry (device_id, recorded_at DESC);`  
  *Justificativa:* Otimiza consultas filtradas por dispositivo ordenadas no tempo (necessárias para gráficos de dashboard e cálculos de derivada de pressão).
* `CREATE INDEX idx_telemetry_recorded_at ON public.telemetry (recorded_at DESC);`  
  *Justificativa:* Otimiza varreduras analíticas de séries temporais globais do edifício.

---

#### Tabela: `alerts`
| Campo | Tipo PostgreSQL | Chave | Nulo? | Valor Padrão | Descrição de Negócio |
| :--- | :--- | :---: | :---: | :--- | :--- |
| `id` | `UUID` | **PK** | Não | `gen_random_uuid()` | Identificador universal do incidente. |
| `device_id` | `UUID` | **FK** | Não | — | Aponta para `devices(id)` (`ON DELETE CASCADE`). |
| `severity` | `alert_severity`| — | Não | — | Grau de impacto operacional do alerta. |
| `title` | `VARCHAR(150)` | — | Não | — | Título conciso para notificação no painel ou aplicativo. |
| `message` | `TEXT` | — | Não | — | Laudo descritivo com contexto técnico do problema. |
| `code` | `VARCHAR(50)` | — | Sim | `NULL` | Código padronizado da regra violada (ex: `MICROVAZAMENTO_PREDITIVO`). |
| `status` | `alert_status` | — | Não | `'PENDENTE'` | Estágio atual no ciclo de vida do incidente. |
| `acknowledged_by`| `UUID` | **FK** | Sim | `NULL` | Aponta para `profiles(id)` (`ON DELETE SET NULL`). |
| `acknowledged_at`| `TIMESTAMPTZ`| — | Sim | `NULL` | Momento em que o técnico iniciou o atendimento. |
| `resolved_at` | `TIMESTAMPTZ` | — | Sim | `NULL` | Momento da conclusão da intervenção corretiva. |
| `created_at` | `TIMESTAMPTZ` | — | Não | `now()` | Data/hora de disparo do alarme. |

*Estratégia de Índices:*
* `CREATE INDEX idx_alerts_status ON public.alerts (status, severity);`  
  *Justificativa:* Acelera as consultas da tela inicial da Supervisora de Facilities para triagem de alertas pendentes de maior severidade.

---

#### Tabela: `profiles`
| Campo | Tipo PostgreSQL | Chave | Nulo? | Valor Padrão | Descrição de Negócio |
| :--- | :--- | :---: | :---: | :--- | :--- |
| `id` | `UUID` | **PK** / **FK**| Não | — | Referência direta ao usuário autenticado (`auth.users(id)`). |
| `full_name` | `TEXT` | — | Não | — | Nome completo do usuário. |
| `email` | `TEXT` | **UK** | Não | — | E-mail corporativo utilizado para login. |
| `role` | `user_role` | — | Não | `'field_technician'` | Papel de acesso no modelo RBAC (*Role-Based Access Control*). |
| `phone` | `TEXT` | — | Sim | `NULL` | Contato telefônico para alertas urgentes em plantão. |
| `created_at` | `TIMESTAMPTZ` | — | Não | `now()` | Registro de criação do perfil. |
| `updated_at` | `TIMESTAMPTZ` | — | Não | `now()` | Registro de atualização cadastral. |

---

#### Tabela: `audit_logs`
| Campo | Tipo PostgreSQL | Chave | Nulo? | Valor Padrão | Descrição de Negócio |
| :--- | :--- | :---: | :---: | :--- | :--- |
| `id` | `BIGSERIAL` | **PK** | Não | Auto-incremento | Sequencial único do log de auditoria. |
| `user_id` | `UUID` | **FK** | Sim | `NULL` | Aponta para `profiles(id)` (`ON DELETE SET NULL`). |
| `ip_address` | `VARCHAR(45)` | — | Não | — | Endereço IP do cliente (IPv4 ou IPv6), exigido pelo Marco Civil. |
| `user_agent` | `TEXT` | — | Sim | `NULL` | Identificação do navegador/dispositivo que efetuou a requisição. |
| `action` | `TEXT` | — | Não | — | Ação executada (ex: `LOGIN`, `RESOLVER_ALERTA`, `EXPORTAR_CSV`). |
| `details` | `JSONB` | — | Sim | `NULL` | Payload com contexto da operação em formato semi-estruturado. |
| `created_at` | `TIMESTAMPTZ` | — | Não | `now()` | Carimbo de data/hora oficial do evento em UTC. |

---

## 6. Decisões Arquiteturais e Políticas de Governança

### 6.1 Chaves Primárias: Hibridismo entre `UUID` e `BIGSERIAL`
* **Entidades Cadastrais e de Negócio (`locations`, `devices`, `alerts`, `profiles`):**  
  Utilizam identificadores universais **`UUID v4`**. Isso impede ataques de enumeração direta de URLs no frontend e facilita a geração de IDs únicos por sistemas distribuídos ou clientes em contingência offline sem risco de colisão.
* **Entidades de Séries Temporais e Auditoria (`telemetry`, `audit_logs`):**  
  Utilizam inteiros de 64 bits **`BIGSERIAL`**. Essa escolha reduz o tamanho em disco dos nós das árvores de índices B-Tree (8 bytes contra 16 bytes do UUID), viabilizando taxas superiores de inserção sequencial contínua (*append-only*).

### 6.2 Política de Governança e Retenção de Dados (LGPD e Marco Civil)
Em estreita consonância com o documento de governança aprovado na Sprint 2:
1. **Logs de Conexão e Acesso (`audit_logs`):**  
   Retidos pelo prazo obrigatório de **6 meses (180 dias)** conforme determinação expressa do Artigo 15 da Lei nº 12.965/2014 (Marco Civil da Internet), com rotina de expurgo automático programado.
2. **Séries Temporais de Telemetria Bruta (`telemetry`):**  
   Retenção de dados brutos por **12 meses**. Após esse período, os dados sofrem agregação estatística mensal e eliminação de leituras em nível de segundo, resguardando o histórico para auditorias ESG (certificações LEED e AQUA-HQE) sem sobrecarregar o espaço em nuvem.
3. **Anonimização de Titulares de Dados:**  
   Em caso de solicitação DSR (*Data Subject Request*) com base no Artigo 18 da LGPD, a exclusão lógica do operador na tabela `profiles` preserva o histórico de auditoria mediante desassociação da chave estrangeira (`ON DELETE SET NULL`).

---

## 7. Rastreabilidade com os Requisitos do Projeto

| Requisito do Projeto | Regra de Negócio / Teste Associado | Mecanismo Implementado na Modelagem |
| :--- | :--- | :--- |
| **RF01** (Coleta Periódica de Telemetria) | `RN01`, `RN02`, `RP01` | Tabela `telemetry` com granularidade de tempo real e índice `idx_telemetry_device_time`. |
| **RF02** (Sinalização de Falhas de Hardware) | `RN03`, `RP04`, `CT-HW-023` | Tipo `device_status` com corte para cabo rompido / curto e geração de incidentes na tabela `alerts`. |
| **Predição Hidráulica** | `CT-NEG-003` (Microvazamento Noturno) | Tabela `alerts` com severidade `MEDIA_PREDITIVA` e código de evento `MICROVAZAMENTO_PREDITIVO`. |
| **RF03 / RF05** (Resiliência e Reconexão) | `RN04` (Fila de Contingência Local) | Campo `telemetry.recorded_at` preserva o timestamp original de hardware, permitindo recepção em lote ordenado após restauração do enlace. |
| **Auditoria e Segurança** | LGPD e Marco Civil (Art. 15) | Tabelas `audit_logs` e `profiles` integradas com políticas ativas de *Row Level Security* (RLS). |

---
**Conclusão do Card #130:**  
A modelagem encontra-se concluída, formalmente documentada e validada segundo os mais rigorosos padrões de engenharia de software e banco de dados relacionais.
