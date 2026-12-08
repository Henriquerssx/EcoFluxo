<div align="center">
  <img src="./assets/readme/cima.png" alt="Internet das Coisas - Módulo 4"><br>
  <img src="./assets/readme/baixo.png" alt="HydroVolt e Inteli"><br>
  <img src="./assets/readme/integrantes.png" alt="Integrantes"><br>
  <table>
    <tr>
      <td align="center"><a href="https://www.linkedin.com/in/ana-clara-silvestre-328706326/" target="_blank"><img src="./assets/readme/ana-clara.png" alt="Ana Clara Silvestre" width="120"><br></a></td>
      <td align="center"><a href="https://www.linkedin.com/in/fabianadsouza/" target="_blank"><img src="./assets/readme/fabiana.png" alt="Fabiana Souza" width="120"><br></a></td>
      <td align="center"><a href="https://www.linkedin.com/in/heitor-goulart/" target="_blank"><img src="./assets/readme/heitor.png" alt="Heitor Goulart" width="120"><br></a></td>
      <td align="center"><a href="https://www.linkedin.com/in/jos%C3%A9-henrique-sant-ana-arruda-25568835a/" target="_blank"><img src="./assets/readme/jose-henrique.png" alt="José Sant Ana" width="120"><br></a></td>
      <td align="center"><a href="https://www.linkedin.com/in/laizaguimaraes/" target="_blank"><img src="./assets/readme/laiza.png" alt="Laiza Guimarães" width="120"><br></a></td>
      <td align="center"><a href="https://www.linkedin.com/in/lorena-cordeiro-kopke/" target="_blank"><img src="./assets/readme/lorena.png" alt="Lorena Kopke" width="120"><br></a></td>
      <td align="center"><a href="https://www.linkedin.com/in/nathielegoncalves/" target="_blank"><img src="./assets/readme/nathiele.png" alt="Nathiele Gonçalves" width="120"><br></a></td>
    </tr>
  </table>
  <img src="./assets/readme/final.png" alt="HydroVolt e Inteli">
</div>

## Professores:

### Orientadora

- [Julia Stateri](https://www.linkedin.com/in/juliastateri/)

### Instrutores

- [Heloisa Caroline de Souza Pereira Candello](https://www.linkedin.com/in/heloisacandello/)
- [Henrique Mohallem Paiva](https://www.linkedin.com/in/henrique-mohallem-paiva-6854b460/)
- [José Roberto Cândido da Silva](https://www.linkedin.com/in/roberto-c%C3%A2ndido-450582a0/)
- [Laíza Ribeiro Silva](https://www.linkedin.com/in/laizaribeiro/)
- [Marcelo de Paula do Desterro Gorini](https://www.linkedin.com/in/marcelodesterro/)

## Descrição

&nbsp;&nbsp;&nbsp;&nbsp;A EcoFluxo é uma plataforma de Internet das Coisas (IoT) para a gestão predial, desenvolvida pelo grupo HydroVolt em parceria com a JLL, empresa global de serviços imobiliários e de gestão de *facilities*. Hoje, na maioria dos edifícios gerenciados pela JLL, o consumo de água e energia é apurado de forma manual e a manutenção segue cronogramas fixos, o que gera falhas descobertas tarde, manutenções desnecessárias e dificuldade para comparar edifícios e comprovar metas de sustentabilidade.

&nbsp;&nbsp;&nbsp;&nbsp;A EcoFluxo reúne em um só lugar o monitoramento dos equipamentos críticos, o consumo de água e energia e os indicadores ESG, e se organiza em cinco pilares.

**1. Perfis e visões separadas (RF01 / RN01)**
- **Técnico de Manutenção (celular):** vê apenas a fila operacional de alertas em tempo real.
- **Coordenador de Facilities (computador):** acessa painéis e relatórios consolidados em D-1 (fechamento do dia anterior).
- **Consultor de Sustentabilidade (computador):** acessa os indicadores ESG, a comparação entre edifícios e a exportação dos dados.
- Qualquer tentativa de acessar a rota de outro perfil é bloqueada com erro HTTP 403.

**2. Coleta segura e resiliente (RF02, RF03, RF04 / RN03, RN07)**
- **Não invasiva:** sensores de contato e *split-core*, que preservam a garantia de *chillers*, bombas e quadros elétricos, com leituras a cada 30 s no MVP (10 s na bancada). No MVP, o ESP32 opera em redes Wi-Fi 2,4 GHz WPA2-PSK (SSID e senha, sem login individual 802.1X ou portal cativo externo).
- **Contingência offline:** durante quedas de Wi-Fi ou broker, o ESP32 grava as leituras no cartão microSD (FAT32) e, ao reconectar, sincroniza e reenvia os dados em ordem cronológica (FIFO), sem duplicar registros no banco (`uq_telemetry_dedup`). O fluxo está implementado, validado em testes automatizados e comprovado em bancada (`CS05`), restando o ensaio de 24 h (`RNF05`).

**3. Filtro de dados espúrios (RF05, RF06 / RN08)**
- Leituras fisicamente impossíveis ou de sensores desconectados recebem a marcação `STATUS_SENSOR_FAULT`.
- Elas ficam salvas para auditoria, mas são obrigatoriamente excluídas das médias e do cálculo de consumo de água e energia.

**4. Alertas e respeito ao sistema legado (RF07, RF08, RF09 / RN02, RN03)**
- **Limites de alerta (HVAC, criticidade máxima):** desvio de +10% gera Atenção; desvio de +15% ou temperatura acima de 85 °C gera Crítico; 90 segundos sem sinal deixam o equipamento como Desconectado.
- **Supressão:** uma janela de 60 minutos evita notificações repetidas da mesma falha.
- **Confirmação:** o técnico confirma que recebeu o alerta; se ninguém confirmar em 30 minutos, o alerta passa a Crítico e o Coordenador de Facilities é avisado.
- **Sem ordens de serviço próprias:** a plataforma gera uma ficha técnica em PDF para impressão, mas não abre chamados, para não conflitar com o sistema de chamados que a JLL já usa.

**5. Indicadores ESG e dashboards (RF10, RF11, RF12, RF13 / RN05, RN06)**
- **Consolidação D-1:** processada às 00:00 e disponibilizada às 06:00 (horário de Brasília).
- **Falha × desperdício:** os gráficos sobrepõem as falhas dos equipamentos à curva de consumo, mostrando o impacto em kWh e m³, sem estimar custos em reais enquanto não houver tarifa oficial.
- **Comparação justa:** a plataforma bloqueia comparações entre edifícios que usem bases diferentes (por exemplo, consumo por pessoa contra consumo por área).
- **Exportação:** download completo em planilha do Excel (`.xlsx`) ou em `.csv` (UTF-8).

&nbsp;&nbsp;&nbsp;&nbsp;Na sprint 1, a lógica de alertas foi validada em um protótipo no simulador Wokwi, com ESP32, botões, LEDs e display, que monitora um equipamento de ar-condicionado (HVAC-01) e um hidrômetro (AGUA-01). Na sprint 2, o medidor de água foi montado em bancada, com ESP32, sensor YF-S201, LCD, microSD e LEDs. Na sprint 3, a bancada recebeu os sensores de vazamento, corrente, tensão, ambiente e presença e passou a publicar as medições por MQTT no broker EMQX Cloud. Na sprint 4, entraram o sensor de vibração MPU-6050, o medidor de vazão ultrassônico TUF-2000M, o portal de configuração do Wi-Fi, o buzzer de alerta e o reenvio das medições guardadas no cartão após uma queda; o sistema completo foi validado em seis cenários de teste (CS01 a CS06), e o painel e a API foram publicados na Vercel. A documentação completa está em [document/documentacao.md](document/documentacao.md).

## Link de demonstração

&nbsp;&nbsp;&nbsp;&nbsp;A plataforma web está publicada na Vercel com proxy `/api/*` (`BACKEND_URL`) apontando para o backend HTTPS em produção e validado em `/api/saude` (`HTTP 200 {"ok":true}`), login (e-mail/senha e Google OAuth) e consultas ao Supabase:

- **Painel web publicado (Vercel):** https://ecofluxog1-wflc.vercel.app/ *(integrado ao backend HTTP em https://ecofluxog1.vercel.app/)*
- **Simulação da Sprint 1 (Wokwi):** https://wokwi.com/projects/478420812394755073

> **Status da integração MQTT em nuvem:** na publicação atual em modo *serverless* na Vercel, a interface web, a autenticação e os painéis sobre o Supabase estão operacionais, mas a **ingestão MQTT contínua (`EMQX Cloud :8883`) e a validação em produção de telemetria/alertas ao vivo da bancada** permanecem pendentes de um contêiner persistente (*always-on* no Render ou execução local via `docker compose up` / `npm start` durante o uso do ESP32).

&nbsp;&nbsp;&nbsp;&nbsp;O vídeo de demonstração final da EcoFluxo será incluído na sprint 5.

## Estrutura de pastas

&nbsp;&nbsp;&nbsp;&nbsp;A organização principal do repositório é:

```text
.
├── assets/               # Imagens usadas na documentação, no manual e no README
├── database/             # Scripts SQL do banco Supabase (schema, seeds, migrações, retenção e testes)
├── document/             # Documentação do projeto (documentacao.md e TemplateManual.md)
│   └── outros/           # Guias de marca, plataforma/infraestrutura, Docker, nuvem, código-fonte e montagem
├── src/                  # Código-fonte completo da solução (web e firmware embarcado)
├── .gitlab-ci.yml        # Pipeline CI: varredura de segredos, auditoria, testes do backend e typecheck do frontend
├── docker-compose.yml    # Orquestração Docker do backend (MQTT + API + notificações) e do dashboard
├── render.yaml           # Blueprint de deploy do backend Docker no Render (nuvem)
└── README.md             # Guia introdutório e instruções de execução da solução
```

&nbsp;&nbsp;&nbsp;&nbsp;Dentro de `src/`, o código está separado por camada e por versão do protótipo (detalhes em [guia-codigo-fonte.md](document/outros/guia-codigo-fonte.md)):

```text
src/
├── backend/                     # Servidor Express (Node.js 22): ingestão MQTT, motor de notificações/alertas, API e Luna
│   ├── config/                  # Leitura e validação de variáveis de ambiente (.env)
│   ├── controllers/             # Controladores HTTP (alertas, ativos, auth, 2FA, OAuth, SSE, limites, fechamento, Luna)
│   ├── database/                # Cliente Supabase (service_role, exclusivo do servidor)
│   ├── middlewares/             # Controle de acesso RBAC (RF01), CSRF e auditoria (RNF06)
│   ├── models/                  # Regras puras (telemetria, alertas, limiares, sessão, TOTP, sustentabilidade, sensores)
│   ├── repositories/            # Consultas e persistência nas tabelas telemetry, devices, assets e alerts
│   ├── routes/                  # Definição das rotas /api/*
│   ├── scripts/                 # Criação de usuários de teste e relatórios de validação de entrega
│   ├── services/                # Cliente MQTT (EMQX), ingestão, motor de alertas/avisos, SSE, LED/buzzer e Luna
│   ├── tests/                   # Suíte de testes automatizados (node --test)
│   ├── .env.example             # Modelo das variáveis de ambiente do backend
│   ├── Dockerfile               # Imagem Docker multi-stage do backend
│   └── README.md                # Documentação técnica completa da plataforma (API, segurança, alertas, PWA e deploy)
├── frontend/                    # Dashboard web (Next.js 15, TypeScript, Tailwind CSS e PWA offline)
│   ├── app/                     # Páginas por perfil (gestor, consultor ESG, técnico), login, recuperação e 2FA
│   ├── components/              # Componentes do dashboard, gráficos, alertas/avisos/notificações e interface da Luna
│   ├── lib/                     # Cliente da API/SSE, sessão/RBAC, PWA/IndexedDB, traduções (pt/en) e exportação CSV/XLSX
│   ├── public/                  # Manifesto PWA, service worker (sw.js) e ícones
│   ├── middleware.ts            # Guard de autenticação e isolamento de rotas por perfil (HTTP 403)
│   ├── next.config.ts           # Proxy reverso (/api/* -> BACKEND_URL), CSP, HSTS e cabeçalhos PWA
│   ├── vercel.json              # Configuração de deploy e cabeçalhos PWA na Vercel
│   ├── .env.example             # Modelo da variável BACKEND_URL
│   ├── Dockerfile               # Imagem Docker multi-stage standalone do dashboard
│   └── README.md                # Guia de estrutura, execução local, Docker e deploy na Vercel do dashboard
└── firmware/
    ├── README.md                # Compilação, gravação, bibliotecas e proteção de credenciais do firmware
    ├── prototipo-wokwi/         # Sprint 1: simulação no Wokwi (seção 3.4.1)
    │   ├── prototipo-wokwi.ino  # Firmware do ESP32 (compatível com Arduino IDE e Wokwi)
    │   ├── sketch.yaml          # Configuração da placa (esp32:esp32:esp32)
    │   ├── diagram.json         # Circuito montado no Wokwi
    │   └── libraries.txt        # Bibliotecas usadas pelo Wokwi
    └── prototipo-fisico/        # Sprint 2 em diante: ESP32 em bancada com sensores reais (seções 3.4.2 a 3.4.5)
```

### Organização dos componentes da solução web

&nbsp;&nbsp;&nbsp;&nbsp;Para evitar duplicação de ingestão no banco e manter uma arquitetura limpa para Docker e nuvem, os três componentes centrais da solução web estão organizados e documentados da seguinte forma:

| Componente web | Localização no repositório / serviço | Responsabilidade e guia dedicado |
|---|---|---|
| **Broker MQTT e Ingestão** | **EMQX Cloud Serverless** (broker gerenciado em nuvem via MQTT/TLS porta `8883`, QoS 1 — sem broker local) + cliente, ingestão e sincronização em `src/backend/services/` (`mqttService.js`, `ingestaoService.js`, `syncService.js`, `cartaoSdService.js`) e modelo de configuração em `src/backend/.env.example` | Assina efetivamente (com `MQTT_TOPICO_BASE=jll`, em `mqttService.js`) os tópicos `jll/+/+/telemetria`, `jll/+/+/telemetria/lote`, `jll/+/+/status`, `jll/+/+/evento/botao`, `jll/+/+/evento/sd`, `jll/+/+/evento/buzzer` e `jll/+/+/sync/pedido`, aplica desduplicação (`uq_telemetry_dedup`) e persiste no Supabase. Guias: [src/backend/README.md](src/backend/README.md) e [infraestrutura_nuvem_card133.md](document/outros/infraestrutura_nuvem_card133.md). |
| **Dashboard (Painel Web / PWA)** | Diretório dedicado [`src/frontend/`](src/frontend/) (`app/`, `components/`, `lib/`, `public/`, `middleware.ts`, `next.config.ts`, `vercel.json`, `Dockerfile`) | Interface web responsiva em Next.js 15 com controle de acesso por perfil (`RF01`), gráficos, fechamento D-1, indicadores ESG, exportação CSV/XLSX, agente IA Luna e modo offline/PWA. Guia: [src/frontend/README.md](src/frontend/README.md). |
| **Sistema de Notificações, Alertas e Atuação** | Motor de regras, alertas, avisos, eventos em tempo real (SSE) e comandos MQTT (LED/buzzer) em `src/backend/` (`models/alerta.js`, `models/regrasAlerta.js`, `repositories/alertaRepository.js`, `services/motorAlertasService.js`, `services/alertasService.js`, `services/avisosService.js`, `services/eventosService.js`, `services/luzAlertaService.js`, `controllers/alertasController.js`, `controllers/eventosController.js`, `controllers/limitesController.js`, `controllers/luzAlertaController.js`) + interface de notificações em `src/frontend/components/` (`Alertas.tsx`, `Avisos.tsx`, `LuzAlerta.tsx`, `Campo.tsx`) | Avalia cada leitura contra os limiares (`RF08`), aplica histerese e escalonamento em 30 min, envia notificações ao vivo via SSE (`/api/eventos`) e publica comandos retidos de LED (`{base}/comando`) e buzzer (`{base}/comando/buzzer`) para o ESP32 via MQTT. Guia: seção "Alertas e visão do técnico" em [src/backend/README.md](src/backend/README.md). |

## Configuração para desenvolvimento e execução do código

&nbsp;&nbsp;&nbsp;&nbsp;O protótipo simulado não precisa de instalação local. As instruções específicas de cada módulo ficam em:
- **Firmware ESP32:** [src/firmware/README.md](src/firmware/README.md) e [guia de montagem](document/outros/montagem-prototipo-fisico.md)
- **Backend, MQTT e Sistema de Notificações:** [src/backend/README.md](src/backend/README.md)
- **Dashboard (Painel Web / PWA):** [src/frontend/README.md](src/frontend/README.md)
- **Docker e Infraestrutura em Nuvem (Render + Vercel):** [infraestrutura_docker_card132.md](document/outros/infraestrutura_docker_card132.md) e [infraestrutura_nuvem_card133.md](document/outros/infraestrutura_nuvem_card133.md)
- **Manual de Instruções:** [document/TemplateManual.md](document/TemplateManual.md)

### Pré-requisitos e dependências

- **Git**, para clonar o repositório.
- **Node.js 22+** com `npm`, para executar o backend (`Express`, `mqtt`, `@supabase/supabase-js`, `jose`, `helmet`, `zod`, `express-rate-limit`) e o dashboard (`Next.js 15`, `React 19`, `TypeScript`, `Tailwind CSS`) localmente e rodar os testes.
- **Docker Desktop / Docker Engine** com plugin **Docker Compose**, para subir backend e dashboard integrados em containers.
- **Serviços gerenciados em nuvem (plano gratuito):** projeto no **Supabase** (PostgreSQL + Auth) e instância no **EMQX Cloud Serverless** (broker MQTT/TLS porta `8883` com usuário do backend autorizado para `Subscribe` e `Publish` em `jll/#`).
- **Opcional:** chave da API do **Google Gemini** (Luna com IA), credenciais **Google OAuth 2.0** (botão *Entrar com Google*), conta gratuita no [Wokwi](https://wokwi.com/) (simulação da Sprint 1) e [MQTTX Web](https://mqttx.app/web-client) (testes manuais no broker).

### 1. Baixar o código

```sh
git clone https://git.inteli.edu.br/graduacao/2026-2b/t26/g01.git
cd g01
```

### 2. Executar a simulação (Sprint 1 — Wokwi)

1. Acesse o projeto no Wokwi: https://wokwi.com/projects/478420812394755073
2. Clique no botão verde de iniciar a simulação.

&nbsp;&nbsp;&nbsp;&nbsp;Para rodar a partir do repositório, crie um projeto ESP32 no Wokwi e substitua `sketch.ino`, `diagram.json` e `libraries.txt` pelos arquivos de `src/firmware/prototipo-wokwi/` (`prototipo-wokwi.ino` no lugar de `sketch.ino`). O firmware usa a placa ESP32 DevKit e as bibliotecas `Wire` e `LiquidCrystal_I2C`.

### 3. Testar o protótipo simulado

&nbsp;&nbsp;&nbsp;&nbsp;Com a simulação rodando, use os botões e o potenciômetro para simular os sensores e o técnico. A situação aparece nos LEDs e no display, e as notificações aparecem no Serial Monitor.

| Entrada | O que simula |
|---|---|
| E01 (vibração) e E02 (temperatura) | Problema no ar-condicionado HVAC-01; os dois juntos deixam a situação crítica |
| E03 (reconhecer) | O técnico confirma que viu o alerta |
| E04 (falha de sensor) | Perda de comunicação com os sensores |
| E05 (pulso de água) | Passagem de 10 litros pelo hidrômetro AGUA-01 |
| E06 (potenciômetro) | Carga de uso do HVAC-01, de 0 a 100% |

&nbsp;&nbsp;&nbsp;&nbsp;Os 25 casos de teste executados no Wokwi estão descritos na seção 3.4.1.10 da [documentação](document/documentacao.md).

### 4. Executar os componentes da solução web localmente (sem Docker)

1. **Banco de dados (Supabase):** no *SQL Editor* do Supabase, execute `database/schema.sql`, `database/seeds.sql`, `database/fechamento-diario.sql`, `database/migracao-mfa-2fa.sql`, `database/migracao-sensor-ultrassonico.sql` e `database/retencao-auditoria.sql` (para bancos já existentes antes do microSD, use `database/migracao-envio-sd.sql` conforme [src/backend/README.md](src/backend/README.md)).
2. **Broker MQTT (EMQX Cloud):** confirme no painel do EMQX Cloud Serverless o endereço TLS (`mqtts://<host>:8883`) e a regra de autorização (`Subscribe` e `Publish` em `jll/#`) para o usuário do backend. Para simular leituras e alertas sem o ESP32, publique no tópico `jll/predio-01/bancada-01/telemetria` pelo [MQTTX Web](https://mqttx.app/web-client).
3. **Configurar variáveis de ambiente do backend:** copie o modelo e preencha credenciais reais sem versionar o `.env` (protegido pelo `.gitignore` e validado pelo `.gitlab-ci.yml`):

```sh
cp src/backend/.env.example src/backend/.env
```

&nbsp;&nbsp;&nbsp;&nbsp;Principais variáveis (`src/backend/.env.example`): `SUPABASE_URL`, `SUPABASE_CHAVE_SERVICO`, `MQTT_URL`, `MQTT_USUARIO`, `MQTT_SENHA`, `MQTT_CLIENT_ID`, `MQTT_TOPICO_BASE`, `MQTT_PREFIXO_PADRAO`, `SESSAO_SEGREDO` (≥ 32 chars), `MFA_CHAVE_CRIPTO` (≥ 32 chars), `PAINEL_URL`, além das opcionais `GEMINI_API_KEY`, `GOOGLE_CLIENT_ID` e `GOOGLE_CLIENT_SECRET`.

4. **Subir o Backend (Ingestão MQTT, API e Sistema de Notificações):**

```sh
cd src/backend
npm install
npm run usuarios:teste   # cria os 3 perfis de teste (gestor, consultor e técnico)
npm start                # API em http://127.0.0.1:3000/api (saúde em /api/saude)
```

5. **Subir o Dashboard (Painel Web / PWA) em outro terminal:**

```sh
cd src/frontend
npm install
# Opcional: cp .env.example .env.local (padrão BACKEND_URL=http://127.0.0.1:3000)
npm run build
npm start                # painel em http://localhost:3001 (ou npm run dev para desenvolvimento)
```

6. **Validar testes automatizados e tipagem:**

```sh
cd src/backend && npm test             # suíte de testes unitários e de integração (sem banco/broker)
cd ../frontend && npm run typecheck    # verificação de tipos TypeScript
```

### 5. Executar a plataforma completa com Docker Compose

&nbsp;&nbsp;&nbsp;&nbsp;O arquivo [`docker-compose.yml`](docker-compose.yml) sobe o **backend** (`src/backend`, responsável pela ingestão MQTT no EMQX Cloud, persistência no Supabase, motor de notificações/alertas, API e Luna) e o **dashboard** (`src/frontend`, Next.js) integrados na rede privada `ecofluxo-net`, com imagens *multi-stage*, *healthcheck* e reinício automático (`restart: unless-stopped`). O broker oficial é o EMQX Cloud Serverless (MQTT/TLS na porta `8883`) e apenas o backend grava no banco, evitando duplicação de telemetria.

1. Copie o arquivo de variáveis de ambiente do backend e preencha suas credenciais (o `.env` é ignorado pelo Git e pelo `.dockerignore`, nunca entrando nas imagens):

```sh
cp src/backend/.env.example src/backend/.env
```

> **Obrigatório no Docker (`RNF06`):** como o contêiner `ecofluxo-backend` roda com `NODE_ENV=production`, a validação *fail-fast* exige `SESSAO_SEGREDO` (e `MFA_CHAVE_CRIPTO` para 2FA/MFA) preenchidos com **no mínimo 32 caracteres** e diferentes dos valores de exemplo. Sem isso, o backend não inicializa nem atinge o estado `healthy`, impedindo o `ecofluxo-frontend` de subir. Gere segredos seguros com:
> ```sh
> node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
> ```

2. Na raiz do repositório, valide o Compose, construa as imagens e suba os serviços:

```sh
docker compose config --quiet      # valida a sintaxe do docker-compose.yml
docker compose up -d --build       # constrói e sobe ecofluxo-backend e ecofluxo-frontend
docker compose ps                  # verifica se ambos os containers estão healthy
docker compose logs -f backend     # acompanha a conexão MQTT e a ingestão
```

3. Acesse o painel em `http://127.0.0.1:3001` (com login obrigatório por perfil — `RF01`). A porta `3000` do backend permanece restrita à rede interna `ecofluxo-net`; o painel repassa `/api/*` para o backend (por exemplo, `http://127.0.0.1:3001/api/saude`).
4. Para encerrar os containers:

```sh
docker compose down
```

> Não execute o backend via `npm start` ao mesmo tempo que o Docker Compose: duas instâncias com o mesmo `MQTT_CLIENT_ID` derrubam uma à outra no broker EMQX Cloud. Para detalhes completos de variáveis, usuários de teste e arquitetura Docker, consulte [src/backend/README.md](src/backend/README.md) e [infraestrutura_docker_card132.md](document/outros/infraestrutura_docker_card132.md).

### 6. Deploy em nuvem (Vercel + Render)

&nbsp;&nbsp;&nbsp;&nbsp;A publicação do dashboard Next.js/PWA (`src/frontend`) roda na **Vercel** com HTTPS automático e rewrite `/api/*` direcionado para `BACKEND_URL`. Como o repositório oficial está no GitLab institucional (`git.inteli.edu.br`), o deploy é feito via **repositório espelho no GitHub** contendo apenas a solução web (sem credenciais), **ou** via imagem Docker (`linux/amd64`) no Docker Hub + Vercel CLI:

1. **Backend persistente no Render (`render.yaml`, recomendado para ingestão MQTT contínua 24/7):**
   - Conecte o repositório espelho no GitHub (ou publique a imagem `linux/amd64` no Docker Hub com `docker build --platform linux/amd64 -t <usuario>/ecofluxo-backend:latest ./src/backend && docker push <usuario>/ecofluxo-backend:latest`).
   - Crie o **Web Service** no Render via **New > Blueprint** (`render.yaml`) ou **New > Web Service** com runtime **Docker**, *Root Directory* `src/backend` e *Health Check Path* `/api/saude`.
   - Cadastre no cofre do backend as variáveis de ambiente (`SUPABASE_URL`, `SUPABASE_CHAVE_SERVICO`, `MQTT_URL`, `MQTT_USUARIO`, `MQTT_SENHA`, `MQTT_CLIENT_ID=ecofluxo-backend-cloud-01`, `SESSAO_SEGREDO`, `MFA_CHAVE_CRIPTO`, `TRUST_PROXY=1`, `PAINEL_URL` e opcionais).
   - *(Alternativa atualmente publicada para MVP web/API: backend HTTP em modo serverless na Vercel em https://ecofluxog1.vercel.app/, que atende `/api/*`, autenticação e leitura do Supabase, mantendo pendente um contêiner persistente para ingestão MQTT contínua em nuvem.)*
2. **Dashboard na Vercel (`src/frontend`):**
   - Importe o repositório na Vercel definindo **Root Directory** = `src/frontend`, configure **`BACKEND_URL`** com o endereço HTTPS público do backend (sem barra no final; atualmente `https://ecofluxog1.vercel.app`) e faça **Redeploy sem cache** sempre que alterar `BACKEND_URL` (o Next.js grava o rewrite `/api/*` no build).
3. **Fechar a integração HTTPS e validar:** atualize `PAINEL_URL` no backend com `https://ecofluxog1-wflc.vercel.app`, cadastre `https://ecofluxog1-wflc.vercel.app/redefinir-senha` no Supabase (*Redirect URLs*), cadastre `https://ecofluxog1-wflc.vercel.app/api/auth/google/callback` no Google Cloud Console (se usar login Google) e valide `https://ecofluxog1-wflc.vercel.app/api/saude` (`HTTP 200 {"ok":true}`).

&nbsp;&nbsp;&nbsp;&nbsp;Passo a passo completo e checklist de validação pós-deploy em [infraestrutura_nuvem_card133.md](document/outros/infraestrutura_nuvem_card133.md).

## Histórico de lançamentos

- 0.1.0 — 23/10/2026 — Entendimento do negócio e do usuário: contexto da indústria, 5 Forças de Porter, SWOT, Canvas de proposta de valor, matriz de riscos, política de privacidade, BOM e personas; requisitos funcionais, regras de negócio e matriz de rastreabilidade; e protótipo inicial no Wokwi.
- 0.2.0 — 06/11/2026 — Jornada do usuário e storyboard, requisitos não funcionais, protótipo físico offline e casos de teste de bancada.
- 0.3.0 — 20/11/2026 — Metodologia RM-ODP, arquitetura da solução, protótipo com MQTT e I2C, Manual de Instruções (versão inicial) e anexo do circuito RC.
- 0.4.0 — 04/12/2026 — Solução web completa no GitLab: backend Express com ingestão MQTT/TLS, motor de alertas/notificações em tempo real (SSE + LED/buzzer), fechamento D-1, suporte ao sensor ultrassônico TUF-2000M, autenticação RBAC + Google OAuth + 2FA/MFA, agente IA Luna, dashboard Next.js/PWA offline, Docker Compose multi-stage e deploy em nuvem (Render + Vercel).

## Licença

<a href="https://git.inteli.edu.br/graduacao/2026-2b/t26/g01.git">EcoFluxo</a> ©️ 2026 by <a href="https://git.inteli.edu.br/graduacao/2026-2b/t26/g01.git">INTELI</a>, <a href="https://www.linkedin.com/in/ana-clara-silvestre-328706326/">Ana Clara da Silva Silvestre</a>, <a href="https://www.linkedin.com/in/fabianadsouza/">Fabiana Dias de Souza</a>, <a href="https://www.linkedin.com/in/heitor-goulart/">Heitor de Camargo Goulart</a>, <a href="https://www.linkedin.com/in/jos%C3%A9-henrique-sant-ana-arruda-25568835a/">José Henrique Sant Ana Arruda</a>, <a href="https://www.linkedin.com/in/laizaguimaraes/">Laiza Fernandes Guimarães</a>, <a href="https://www.linkedin.com/in/lorena-cordeiro-kopke/">Lorena Cordeiro Kopke</a>, <a href="https://www.linkedin.com/in/nathielegoncalves/">Nathiele Laisa de Mello Gonçalves</a> is licensed under <a href="https://creativecommons.org/licenses/by/4.0/">Creative Commons Attribution 4.0 International</a><img src="https://mirrors.creativecommons.org/presskit/icons/cc.svg" alt="" style="max-width: 1em;max-height:1em;margin-left: .2em;"><img src="https://mirrors.creativecommons.org/presskit/icons/by.svg" alt="" style="max-width: 1em;max-height:1em;margin-left: .2em;">

&nbsp;&nbsp;&nbsp;&nbsp;A licença vale apenas para o material produzido pelo grupo. Marcas, dados e documentos da JLL pertencem à empresa e não estão incluídos nela.
