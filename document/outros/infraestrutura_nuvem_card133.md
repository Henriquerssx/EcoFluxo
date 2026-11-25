# Documentação Técnica — Card #133
## Implementação e Configuração da Infraestrutura em Nuvem da Solução IoT (EcoFluxo)

**Projeto:** EcoFluxo | **Grupo:** 1 — HydroVolt | **Cliente Parceiro:** JLL  
**Sprint:** 03 | **Card de Referência:** `#133 — SP03: Implementação e configuração da infraestrutura em nuvem da solução IoT`  
**Revisor(a) da Entrega:** Ana  
**Data:** 17/11/2026 | **Versão:** 1.1 (atualizada em 25/11/2026 pelo card `#180 — SP04: Corrigir falha no banco de dados da plataforma`)

---

## 1. Arquitetura em Nuvem e Topologia de Rede

Em alinhamento integral com a seção `3.3.5 (Arquitetura da Solução)` da documentação do projeto, a infraestrutura em nuvem da plataforma **EcoFluxo** foi estruturada em serviços gerenciados (*Serverless / PaaS*) de alta disponibilidade, garantindo **custo zero (R$ 0,00)** na fase de MVP e operação segura com criptografia de ponta a ponta.

```mermaid
flowchart LR
    ESP["ESP32 DevKitC<br/>(Campo JLL)"] -->|"Wi-Fi + MQTT/TLS :8883<br/>QoS 1 + ACL por tópico"| BROKER["Broker MQTT em Nuvem<br/>(EMQX Cloud Serverless)"]
    BROKER -->|"MQTT/TLS :8883<br/>Assinatura jll/+/+/telemetria"| ING["Backend da Plataforma<br/>(Express, src/backend)"]
    ING -->|"HTTPS / PostgREST<br/>Service / Anon Key"| SUPA[("Supabase Cloud<br/>PostgreSQL 15 - sa-east-1")]
    SUPA -->|"HTTPS"| VERCEL["Plataforma Web / Mobile<br/>(Vercel Edge Network)"]
    VERCEL -->|"HTTPS"| USER["Operadores JLL<br/>(Técnico, Coordenador, Consultor)"]
```

---

## 2. Serviços Provisionados e Matriz de Custos (R$ 0,00)

| Camada | Provedor / Serviço | Região / Plano | Recursos Provisionados | Custo Mensal |
| :--- | :--- | :--- | :--- | :---: |
| **Banco de Dados, API & Realtime** | **Supabase Cloud** (PostgreSQL 15) | `sa-east-1` (São Paulo, BR) — *Free Tier* | 500 MB DB, 50.000 MAU Auth, PostgREST API, WebSockets Realtime, RLS nativo. | **R$ 0,00** |
| **Broker MQTT Gerenciado** | **EMQX Cloud** (Serverless) | `us-east-1` (AWS) — plano gratuito | Porta TLS `8883` (e `8084` WSS), 1 milhão de minutos de sessão e 1 GB/mês de tráfego, ACL por usuário. | **R$ 0,00** |
| **Hospedagem Frontend Web/Mobile** | **Vercel** | Edge Global — *Hobby Tier* | Deploy contínuo via Git, HTTPS automático com certificado SSL, suporte a Next.js/React. | **R$ 0,00** |

---

## 3. Configuração Detalhada por Serviço

### 3.1 Banco de Dados e Backend-as-a-Service (Supabase — Já Ativo)
* **Endpoint Provisionado:** `https://<project-ref>.supabase.co` *(configurado privadamente via variável `SUPABASE_URL` no `.env`, sem expor o identificador direto na documentação versionada)*.
* **Região:** `sa-east-1` (São Paulo), assegurando baixa latência para os dispositivos instalados no Brasil.
* **Esquema Aplicado:** Scripts [`database/schema.sql`](../../database/schema.sql) e [`database/seeds.sql`](../../database/seeds.sql) executados e homologados.
* **Segurança:** *Row Level Security* (RLS) habilitado em todas as **9 tabelas públicas** (`profiles`, `locations`, `assets`, `asset_thresholds`, `devices`, `telemetry`, `alerts`, `daily_consolidations`, `audit_logs`).

### 3.2 Broker MQTT em Nuvem com TLS (EMQX Cloud)
Para comunicação segura entre o ESP32 em campo e o backend da plataforma (atendendo ao **`RF05`** e **`RNF06`**):
1. **Protocolo e Criptografia:** Tráfego exclusivamente cifrado via **MQTT over TLS na porta `8883`** (`MQTT_USE_TLS=true`).
2. **Controle de Acesso (ACL):**
   * Credencial do ESP32 (`esp32-bancada-01`) com permissão de publicar e assinar em `jll/predio-01/bancada-01/#` e credencial do cliente de testes (`mqttx-web`) em `jll/#`, conforme a seção 3.4.3.22 da documentação.
   * O backend precisa de uma credencial própria com permissão de assinatura em `jll/#`.
3. **Integração com o Backend:** O backend (`src/backend`) é o único serviço que assina o broker e grava no Supabase (card `#180`). O endereço e a credencial do EMQX Cloud ficam em `src/backend/.env` (`MQTT_URL`, `MQTT_USUARIO`, `MQTT_SENHA`), lido pelo [`docker-compose.yml`](../../docker-compose.yml) da raiz, sem broker local:
   ```bash
   docker compose up -d --build
   ```

### 3.3 Hospedagem da Aplicação Web (Vercel)
Configuração de variáveis de ambiente obrigatórias no painel da Vercel (**Project Settings > Environment Variables**) para conexão segura com o Supabase (alinhadas ao [`.env.example`](../../.env.example)):
* `NEXT_PUBLIC_SUPABASE_URL` *(correspondente a `SUPABASE_URL`)*
* `NEXT_PUBLIC_SUPABASE_ANON_KEY` *(correspondente a `SUPABASE_ANON_KEY`)*

*(Nenhuma chave `service_role` ou senha de banco é exposta ao frontend.)*

---

## 4. Segurança em Nuvem e Gestão de Segredos (`RNF06`)

1. **Zero Credenciais no Repositório:** Todas as chaves reais ficam isoladas no arquivo local `.env` (ignorado pelo [`.gitignore`](../../.gitignore)) e nos cofres de variáveis de ambiente da Vercel/Supabase. O repositório versiona apenas o modelo [`.env.example`](../../.env.example).
2. **Criptografia em Trânsito:**
   * Dispositivo $\leftrightarrow$ Broker MQTT: **TLS 1.2/1.3 (Porta 8883)**.
   * Backend $\leftrightarrow$ Supabase: **HTTPS (TLS)**.
3. **Conformidade LGPD e Marco Civil (Art. 15):** Banco de dados em região brasileira (`sa-east-1`); a telemetria passa pelo broker EMQX nos Estados Unidos (`us-east-1`) com trilha de auditoria em `public.audit_logs`.

---

## 5. Rastreabilidade com Requisitos da Solução

| Requisito | Atendimento na Infraestrutura em Nuvem |
| :--- | :--- |
| **`RF03` / `RN07`** | Broker MQTT em nuvem com `QoS 1` (`PUBACK`) garante confirmação de entrega ao esvaziar o buffer offline do microSD. |
| **`RF05`** | Ingestão via tópicos hierárquicos `jll/{propriedade}/{ativo}/telemetria` sobre TLS 8883 e persistência no Supabase. |
| **`RNF02`** | Região `sa-east-1` + entrega por SSE do backend dimensionados para latência ponta a ponta $\le 5\text{ s}$ (p95). |
| **`RNF06`** | TLS 8883, HTTPS, RLS ativo em 100% das tabelas, ACL por tópico e zero segredos versionados no Git. |
| **`RNF08`** | Infraestrutura PaaS/Serverless permite escalar novos edifícios JLL apenas cadastrando dispositivos, sem provisionar novos servidores. |
