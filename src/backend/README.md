# EcoFluxo · Backend da plataforma

Servidor da plataforma EcoFluxo (HydroVolt, para a JLL). Ele recebe as leituras da bancada pelo broker MQTT, grava no Supabase e entrega os dados para o painel web (`src/frontend`) e para a Luna, a agente de IA.

## Fluxo

```
ESP32 ──MQTT/TLS──> EMQX Cloud ──> backend (ingestão) ──> Supabase ──> API ──> painel (Next.js)
                                                                        └──> Luna (Google Gemini)
```

- O backend assina `jll/+/+/telemetria`, `status` e `evento/botao`. O dispositivo é identificado pelo `device_id` do JSON (`devices.device_code`).
- Cada leitura vai para o ativo do seu sensor, no mesmo local do dispositivo:

  | Ativo | Sensores |
  |---|---|
  | Caixa d'água | vazão (YF-S201) e vazamento |
  | Caixa de energia | SCT-013 + ZMPT101B |
  | Ar-condicionado | temperatura e umidade (AHT10) |
  | Presença de pessoas | VL53L0X |

- Um ativo fica **Desconectado** após 3 ciclos sem leitura. Leituras com `STATUS_SENSOR_FAULT` são gravadas, mas ficam fora dos totais.
- Limiares e geração de alertas ficam para a próxima sprint. Por enquanto, a tabela `alerts` só é lida.

## Estrutura

| Pasta | Conteúdo |
|---|---|
| `config/` | Leitura do `.env` |
| `database/` | Cliente do Supabase (chave `service_role`, só no servidor) |
| `models/` | Regras puras: validação da telemetria, estado do ativo, consolidação por ativo, alertas |
| `repositories/` | Consultas às tabelas (`telemetry`, `devices`, `assets`, `alerts`) |
| `services/` | Ingestão MQTT, cálculos do painel (consumo por hora, disponibilidade), telas, Luna e voz |
| `controllers/` e `routes/` | API HTTP |
| `tests/` | Testes com `node --test`, sem banco |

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

## Como rodar

1. Copie `.env.example` para `.env` e preencha:
   - Supabase: `SUPABASE_URL` e `SUPABASE_CHAVE_SERVICO`;
   - EMQX: `MQTT_URL`, `MQTT_USUARIO` e `MQTT_SENHA`, com um usuário próprio que tenha permissão de assinar `jll/#`;
   - Gemini: `GEMINI_API_KEY`.

   O `.env` não vai para o Git.
2. Instale e inicie:
   ```
   npm install
   npm start        # API em http://127.0.0.1:3000/api
   npm test         # testes
   ```
3. No banco, cadastre o local da bancada, os 4 ativos e o dispositivo `esp32-bancada-01` (`sampling_interval_s = 10`), todos no mesmo local.

O painel fica em `src/frontend` (`npm run build` e `npm start`, porta 3001) e repassa `/api/*` para este servidor. O backend precisa ficar rodando para receber as mensagens do broker.
