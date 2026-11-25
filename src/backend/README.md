# EcoFluxo · Plataforma (backend e painel)

&ensp; Este guia explica como a plataforma EcoFluxo funciona e como executá-la do zero. A plataforma recebe as medições da bancada (ESP32) pelo broker MQTT, grava no banco Supabase e mostra os dados no painel web, onde a Luna, agente de IA, responde perguntas sobre eles.

&ensp; A plataforma tem duas partes, que rodam juntas:

- **Backend** (`src/backend`, esta pasta): servidor em Node.js com Express. Assina o broker, grava as leituras no banco e oferece a API usada pelo painel e pela Luna.
- **Painel** (`src/frontend`): aplicação web em Next.js, com as telas Visão geral, Ativos e Alertas e a Luna.

## Como funciona

```text
ESP32 ──MQTT/TLS──> EMQX Cloud ──> backend (ingestão) ──> Supabase ──> API ──> painel (Next.js)
                                                                        └──> Luna (Google Gemini)
```

1. O ESP32 publica uma medição por sensor a cada 10 s no tópico `jll/predio-01/bancada-01/telemetria`, no broker EMQX Cloud.
2. O backend assina `jll/+/+/telemetria`, `status` e `evento/botao`, confere se o JSON tem os campos obrigatórios e identifica o dispositivo pelo `device_id` (coluna `devices.device_code` no banco).
3. Cada medição é gravada na tabela `telemetry`, no ativo do seu sensor:

   | Ativo | Sensores |
   |---|---|
   | Caixa d'água | vazão (YF-S201) e vazamento |
   | Caixa de energia | corrente (SCT-013) e tensão (ZMPT101B) |
   | Ar-condicionado | temperatura e umidade (AHT10) |
   | Presença de pessoas | VL53L0X |

4. O painel pede os dados à API e se atualiza sozinho quando chega uma leitura nova (eventos em tempo real).

&ensp; Regras importantes:

- O backend é o **único** serviço que grava no banco. Dois serviços gravando ao mesmo tempo duplicariam leituras.
- Um ativo fica **Desconectado** após 3 ciclos sem leitura (30 s com o ciclo de 10 s da bancada).
- Leituras com `STATUS_SENSOR_FAULT` são gravadas para auditoria, mas ficam fora dos totais e das médias.
- Limiares e geração de alertas ficam para a próxima sprint. Por enquanto, a tabela `alerts` só é lida.
- O consumo por hora usa horas cheias do relógio (14:00 às 15:00, por exemplo), calculado a partir dos valores acumulados que o ESP32 envia.

## Estrutura de pastas

```text
src/
├── backend/                # Servidor da plataforma (esta pasta)
│   ├── config/                 # Leitura do .env
│   ├── controllers/            # Tratamento das requisições e respostas HTTP
│   ├── database/               # Cliente do Supabase (chave service_role, só no servidor)
│   ├── models/                 # Regras puras: validação da telemetria, estado e consolidação por ativo
│   ├── repositories/           # Consultas às tabelas telemetry, devices, assets e alerts
│   ├── routes/                 # Rotas da API (/api/*)
│   ├── services/               # Ingestão MQTT, cálculos do painel, telas, Luna e voz
│   ├── tests/                  # Testes automatizados (node --test, sem banco)
│   ├── server.js               # Ponto de entrada
│   ├── .env.example            # Modelo das variáveis de ambiente
│   └── Dockerfile              # Imagem do backend
└── frontend/               # Painel web
    ├── app/                    # Páginas: Visão geral (/), Ativos (/ativos) e Alertas (/alertas)
    ├── components/             # Telas, gráficos e a Luna (components/luna)
    ├── lib/                    # Chamadas à API, formatação, preferências e tipos
    ├── next.config.ts          # Repasse de /api/* para o backend
    └── Dockerfile              # Imagem do painel
```

&ensp; Na raiz do repositório ficam o `docker-compose.yml`, que sobe as duas partes com Docker, e a pasta `database/`, com os scripts SQL do banco.

## Configuração para desenvolvimento e execução do código

&ensp; Esta seção descreve o passo a passo para baixar, configurar, executar e validar a plataforma em uma máquina local. Ao final, qualquer pessoa deve conseguir receber as medições do broker, vê-las no painel e rodar os testes.

### Pré-requisitos

- Git, para clonar o repositório.
- Node.js 22 ou superior, com `npm`.
- Um projeto no [Supabase](https://supabase.com/) (o plano gratuito basta).
- Acesso ao broker EMQX Cloud do projeto, com um usuário para o backend (seção 3.4.3.22 da [documentação](../../document/documentacao.md)).
- Opcional: uma chave da API do Google Gemini, para a Luna responder com IA. Sem ela, a Luna responde com regras locais.
- Opcional: Docker Desktop, para subir tudo com um comando.
- Para testar sem o ESP32: o [MQTTX Web](https://mqttx.app/web-client), cliente MQTT no navegador.

### 1. Baixar o código

```sh
git clone https://git.inteli.edu.br/graduacao/2026-2b/t26/g01.git
cd g01
```

### 2. Preparar o banco de dados

&ensp; No Supabase, abra o `SQL Editor` e execute, nesta ordem:

1. `database/schema.sql`: cria as tabelas, os tipos e as regras de acesso.
2. `database/seeds.sql`: cadastra o local da bancada, os 4 ativos (caixa d'água, caixa de energia, ar-condicionado e presença de pessoas) e o dispositivo `esp32-bancada-01`. Antes de executar, troque o `mac_address` de exemplo (`AA:BB:CC:DD:EE:FF`) pelo MAC real do ESP32. O script pode ser executado de novo sem duplicar nada.

&ensp; Sem o dispositivo cadastrado, o backend recebe as mensagens, mas não grava: o `device_id` aparece em `naoCadastrados`, na rota `/api/saude`.

### 3. Configurar as variáveis de ambiente

&ensp; O backend lê as variáveis do arquivo `src/backend/.env`. Copie o modelo e preencha:

```sh
cd src/backend
cp .env.example .env
```

```env
PORTA=3000
HOST=127.0.0.1

SUPABASE_URL=https://SEU_PROJETO.supabase.co
SUPABASE_CHAVE_SERVICO=CHAVE_SERVICE_ROLE

MQTT_URL=mqtts://ENDERECO_DO_BROKER:8883
MQTT_USUARIO=USUARIO_DO_BACKEND
MQTT_SENHA=SENHA_DO_BACKEND
MQTT_CLIENT_ID=ecofluxo-backend-01
MQTT_TOPICO_BASE=jll

HEARTBEAT_S=90

GEMINI_API_KEY=CHAVE_DO_GEMINI
GEMINI_MODELO=gemini-3.5-flash-lite
GEMINI_MODELO_VOZ=gemini-3.8-flash-lite-tts
GEMINI_VOZ=Kore
```

&ensp; Descrição das variáveis:

- `PORTA` e `HOST`: endereço da API. O padrão `127.0.0.1:3000` deixa a API visível só na própria máquina.
- `SUPABASE_URL`: endereço do projeto, em Supabase > `Project Settings` > `API`.
- `SUPABASE_CHAVE_SERVICO`: chave `service_role` (secreta), na mesma tela. Ela ignora as regras de acesso do banco, por isso fica só no servidor e nunca vai para o painel.
- `MQTT_URL`: endereço do broker com TLS, no formato `mqtts://<endereço>:8883`, em EMQX Cloud > `Overview`.
- `MQTT_USUARIO` e `MQTT_SENHA`: usuário próprio do backend no EMQX, com permissão para **assinar** `jll/#` (EMQX > `Access Control`).
- `MQTT_CLIENT_ID`: identificação do backend no broker. Com um valor fixo, o broker guarda as mensagens enquanto o backend está desligado por pouco tempo.
- `MQTT_TOPICO_BASE`: primeiro nível dos tópicos, sem barra: `jll`.
- `HEARTBEAT_S`: segundos sem leitura até um ativo sem dispositivo cadastrado ficar Desconectado. Com dispositivo, vale 3 vezes o `sampling_interval_s` do cadastro.
- `GEMINI_API_KEY`: chave do Google AI Studio (`Get API key`). Opcional.
- `GEMINI_MODELO`, `GEMINI_MODELO_VOZ` e `GEMINI_VOZ`: modelo de texto, modelo de voz e voz feminina da Luna. Os valores do modelo já funcionam.

&ensp; O `.env` está no `.gitignore` e não vai para o repositório. Nunca coloque chaves reais no `.env.example`.

&ensp; O painel não precisa de `.env` para rodar na mesma máquina: por padrão, ele repassa `/api/*` para `http://127.0.0.1:3000`. Para outro endereço, defina `BACKEND_URL` (modelo em `src/frontend/.env.example`) **antes** do `npm run build`, porque o Next grava esse repasse no build.

### 4. Instalar as dependências

```sh
cd src/backend
npm install

cd ../frontend
npm install
```

### 5. Executar a plataforma

&ensp; Use dois terminais, a partir da raiz do repositório.

&ensp; Terminal 1, backend:

```sh
cd src/backend
npm start
```

&ensp; Terminal 2, painel:

```sh
cd src/frontend
npm run build
npm start
```

&ensp; Com os valores padrão, a plataforma fica disponível em:

```text
http://localhost:3001            # painel
http://127.0.0.1:3000/api/saude  # estado do broker, da ingestão, do banco e da Luna
```

&ensp; No terminal do backend, a conexão certa aparece assim:

```text
[http] API em http://127.0.0.1:3000/api
[mqtt] conectado ao broker; assinando jll/+/+/telemetria, jll/+/+/status, jll/+/+/evento/botao
```

&ensp; Para desenvolver com recarga automática, use `npm run dev` nas duas pastas no lugar de `npm start` (no painel, sem o `npm run build`).

#### Com Docker

&ensp; Com o `src/backend/.env` preenchido, na raiz do repositório:

```sh
docker compose up -d --build      # backend + painel em http://127.0.0.1:3001
docker compose logs -f backend    # acompanhar a ingestão
docker compose down               # parar
```

&ensp; No Docker, a porta 3000 do backend não fica aberta na máquina: só o painel a acessa, pela rede interna. A API passa pelo painel, então o estado do fluxo fica em `http://127.0.0.1:3001/api/saude` (e não na porta 3000).

&ensp; Use o Docker **ou** o `npm start`, nunca os dois ao mesmo tempo: os dois usariam o mesmo `MQTT_CLIENT_ID`, e o broker derruba uma das conexões.

### 6. Executar os testes

```sh
cd src/backend
npm test
```

&ensp; Os testes cobrem a validação da telemetria, o estado dos ativos, a consolidação por ativo e os cálculos do painel. Eles não usam o banco nem o broker, então rodam sem o `.env`. Para conferir os tipos do painel, use `npm run typecheck` em `src/frontend`.

### 7. Validar o fluxo completo

&ensp; Com o backend e o painel rodando, ligue o ESP32 da bancada ou simule uma leitura pelo MQTTX Web:

1. Conecte o MQTTX Web ao EMQX Cloud com a credencial de testes (seção 3.4.3.22 da documentação).
2. Publique no tópico `jll/predio-01/bancada-01/telemetria`, com QoS 1:

   ```json
   {"device_id":"esp32-bancada-01","sensor_id":"YF-S201","timestamp_coleta":"","tipo_medicao":"vazao_instantanea","valor":4.5,"unidade":"L/min","status":"STATUS_NORMAL","amostra":1,"boot_id":1,"hora_valida":false}
   ```

3. Confira o resultado:

| Onde | O que deve aparecer |
|---|---|
| `http://127.0.0.1:3000/api/saude` (com Docker, porta `3001`) | `ingestao.gravadas` aumenta e `naoCadastrados` fica vazio |
| Painel, tela **Ativos** | Caixa d'água com a vazão de 4,5 L/min |
| Supabase, tabela `telemetry` | Uma linha nova do sensor `YF-S201` |
| Painel, botão da Luna | Resposta a "Qual a vazão agora?" |

&ensp; Com `hora_valida: false`, o backend usa a hora de chegada da mensagem.

## API

| Rota | O que devolve |
|---|---|
| `GET /api/visao-geral` | Consumo de energia e água em 24 h, alertas, mapa de ocorrências, disponibilidade, ativos e medições |
| `GET /api/ativos` | Ativos com estado e a última leitura de cada sensor |
| `GET /api/alertas` | Alertas dos últimos 30 dias |
| `POST /api/luna` | Resposta da Luna para `{ pergunta, historico }`: o Gemini consulta os dados por ferramentas |
| `POST /api/luna/voz` | Fala da Luna em WAV (voz feminina do Gemini) |
| `GET /api/eventos` | Eventos em tempo real (SSE) para o painel se atualizar |
| `GET /api/saude` | Estado do broker, da ingestão, do banco e da Luna |

## Banco e volume de dados

- Com todos os sensores, o ESP32 gera cerca de 4.300 linhas por hora ligado. O Supabase gratuito tem 500 MB, que bastam para semanas de testes.
- A mesma leitura nunca entra duas vezes: a tabela `telemetry` tem uma restrição única (`uq_telemetry_dedup`) por dispositivo, sensor, medição, horário, `boot_id` e amostra.
- Para apagar leituras antigas, execute `database/limpeza-telemetria.sql` no SQL Editor do Supabase. Ele mostra o tamanho do banco antes de apagar e remove as leituras com mais de 3 dias.

## Problemas comuns

| Sintoma | Causa e solução |
|---|---|
| `[mqtt] o broker recusou a assinatura de: ...` | O usuário do backend não tem permissão de assinatura. No EMQX, em `Access Control` > `Authorization`, permita `Subscribe` em `jll/#` para ele e reinicie o backend. |
| `[banco] não configurado` | `SUPABASE_URL` ou `SUPABASE_CHAVE_SERVICO` vazios ou com o valor de exemplo no `.env`. |
| `[ingestão] dispositivo "..." não está na tabela devices` | O `device_id` não está cadastrado. Execute o `database/seeds.sql` (passo 2). |
| `[ingestão] telemetria ignorada em ...` | O JSON publicado não tem algum campo obrigatório; a mensagem diz qual. |
| Painel abre, mas sem dados | O backend não está rodando ou o painel foi compilado com outro `BACKEND_URL`. Inicie o backend e refaça o `npm run build`. |
| O backend se desconecta e reconecta sem parar | Há outra cópia do backend (Docker ou outro terminal) com o mesmo `MQTT_CLIENT_ID`. Deixe só uma. |
| A Luna responde sem IA | `GEMINI_API_KEY` ausente ou cota gratuita do Gemini esgotada. As respostas locais continuam funcionando. |
