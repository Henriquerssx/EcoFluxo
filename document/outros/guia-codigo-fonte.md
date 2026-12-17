# Código-fonte

Código do projeto EcoFluxo, organizado por camada e, dentro de cada camada, por versão do protótipo. Cada versão corresponde a uma seção da [documentação](../documentacao.md).

```
src/
└── firmware/
    ├── prototipo-wokwi/     # Sprint 1 · seção 3.4.1 · simulação no Wokwi
    │   ├── prototipo-wokwi.ino
    │   ├── sketch.yaml
    │   ├── diagram.json
    │   └── libraries.txt
    └── prototipo-fisico/    # Sprint 2 em diante · seções 3.4.2 a 3.4.5 · ESP32 em bancada
        └── sketch/          # Pasta do sketch (aberta no Arduino IDE)
            ├── sketch.ino, sketch.yaml, config.h, segredos.example.h
            ├── sensor.h, sensores.h/.cpp, sensor_agua.h/.cpp, sensor_energia.h/.cpp
            ├── sensor_vazamento.h/.cpp, sensor_ambiente.h/.cpp, sensor_presenca.h/.cpp
            ├── sensor_vibracao.h/.cpp, sensor_ultrassom.h/.cpp
            ├── armazenamento.h/.cpp, saidas.h/.cpp, botao.h/.cpp, alerta.h/.cpp
            ├── rede.h/.cpp, telemetria.h/.cpp, comandos.h/.cpp, envio.h/.cpp, portal.h/.cpp
            ├── barramento.h/.cpp, adc_compartilhado.h/.cpp, reinicio.h/.cpp
            └── hora.h/.cpp, ciclo.h
```

## firmware/prototipo-wokwi

Protótipo inicial no simulador Wokwi: um ESP32 DevKit monitora um equipamento de ar-condicionado (HVAC-01) e um hidrômetro (AGUA-01), com botões no lugar dos sensores, LEDs de estado e um display LCD 16x2.

| Arquivo | Conteúdo |
|---|---|
| `prototipo-wokwi.ino` | Firmware do ESP32 (classes `Botao`, `Led`, `MonitorHVAC` e `MedidorAgua`) |
| `sketch.yaml` | Configuração padrão da placa (`esp32:esp32:esp32`) |
| `diagram.json` | Circuito montado no Wokwi (componentes e ligações) |
| `libraries.txt` | Bibliotecas que o Wokwi instala ao abrir o projeto (`LiquidCrystal I2C`) |

Para executar, abra o projeto em https://wokwi.com/projects/478420812394755073 ou crie um projeto ESP32 no Wokwi e substitua os três arquivos pelos desta pasta.

## firmware/prototipo-fisico

Firmware do protótipo de bancada com os sensores reais do BOM (seção 3.1.7). Na sprint 2, o protótipo físico implementa o medidor de água: um ESP32 mede o volume que passa por um sensor de fluxo YF-S201 e, a cada 10 segundos, exibe o consumo do período, o volume acumulado e o status da leitura em um display LCD 16x2 I2C, além de gravar as medições em um arquivo CSV no cartão microSD. Cinco LEDs sinalizam o estado do sistema. O limite de consumo, os alertas e os indicadores (como o WUI) não são calculados no dispositivo: ficam a cargo da plataforma. A documentação está em [`document/documentacao.md`](../documentacao.md). O guia de montagem e gravação está em [`montagem-prototipo-fisico.md`](./montagem-prototipo-fisico.md).

| Item | Conteúdo |
|---|---|
| Microcontrolador | ESP32 (placa padrão `esp32:esp32:esp32`, core 3.3.12) |
| Sensor | Fluxo de água YF-S201 no GPIO 27, com divisor de tensão (R1 interno de 10 kΩ e R2 externo de 20 kΩ) que reduz o sinal de 5 V para cerca de 3,3 V |
| Medidor de vazão ultrassônico | TUF-2000M com transdutores externos TM-1. Comunica via Modbus RTU (9600 baud, 8N1, endereço 1) por RS485, com conversor TTL-RS485 XY-K485 de direção automática. O conversor usa 3,3 V e se conecta à UART2 do ESP32 (TXD no GPIO 14/RX, RXD no GPIO 15/TX). Disponível nos perfis `PERFIL_ULTRASSOM` e `PERFIL_DEV`. |
| Sensor de energia | Corrente SCT-013 30A/1V, por jack P2: ponta no VN e manga no nó de polarização de cerca de 1,34 V, formado por divisor de 10 kΩ e 6,8 kΩ ligado ao 3,3 V, com capacitor de 10 µF. Não usa I2C |
| Sensor de temperatura e umidade | Módulo AHT10, por I2C no segundo barramento (`Wire1`), separado do LCD e compartilhado com os sensores de presença e vibração: SDA no GPIO 16, SCL no GPIO 17 e VIN no 3,3 V, no endereço fixo `0x38` |
| Sensor de presença | VL53L0X (distância a laser, endereço `0x29`), no segundo barramento I2C (`Wire1`), compartilhado com o AHT10 e o MPU-6050: SDA no GPIO 16, SCL no GPIO 17 e VIN no 3,3 V. XSHUT e GPIO1 sem ligação |
| Sensor de vibração | MPU-6050 (GY-521) no `Wire1`, endereço `0x68`. Usa `PERFIL_DEV` ou `PERFIL_VIBRACAO` e calcula a aceleração RMS por eixo e a resultante em g. |
| Sensor de tensão | Módulo ZMPT101B, com VCC no 5 V (VIN) e saída OUT no pino VP (GPIO 36, ADC1) por divisor de 10 kΩ e 10 kΩ, com nível de cerca de 1 V no pino. Borne do primário ligado à fase e ao neutro da rede (127 V) por cabo com plugue |
| Saídas | LCD 16x2 I2C (GPIO 21 e 22, endereço `0x27`), LEDs verde (33), amarelo (25), vermelho (26), azul (32) e branco (4, indica o perfil compilado) |
| Armazenamento | Cartão microSD via SPI (CS 5, SCK 18, MOSI 23, MISO 19), formatado em FAT32 |
| Amostragem | A cada 10 s (RP10 e RP13), com vazão, volume do período e volume acumulado |
| Registro | Um CSV por sensor (`/telemetria_agua.csv`, `/telemetria_ambiente.csv`, `/telemetria_vazamento.csv`…); no de água, três linhas por período, nas colunas dos RF04, RF05 e RF13 |
| Status | `STATUS_NORMAL` ou `STATUS_SENSOR_FAULT` |
| Comunicação | Wi-Fi 2,4 GHz e MQTT sobre TLS (porta 8883) com QoS 1, pelo cliente MQTT do ESP-IDF; convenção de tópicos abaixo |

| Arquivo (`sketch/`) | Conteúdo |
|---|---|
| `sketch.ino` | Esqueleto: fechamento do período, watchdog, `setup()` e `loop()` |
| `config.h` | Perfil do dispositivo e parâmetros do ciclo (`INTERVALO_MS`, tolerância da janela, watchdog) |
| `sensor.h` | Contrato comum de sensor (`Sensor`, `Medicao` e `Leitura`) |
| `sensores.h` / `.cpp` | Lista dos sensores do perfil escolhido |
| `sensor_agua.h` / `.cpp` | Sensor YF-S201: contagem de pulsos, calibração, vazão, volume e falha de vazão |
| `sensor_energia.h` / `.cpp` | Corrente pelo SCT-013 30A/1V e tensão pelo ZMPT101B: corrente RMS, tensão RMS, potência ativa e energia acumulada |
| `sensor_vazamento.h` / `.cpp` | Sensor de vazamento (nível de água): estado seco ou molhado, com histerese, e falha de sinal instável |
| `sensor_ambiente.h` / `.cpp` | Sensor AHT10 no `Wire1`: temperatura e umidade relativa |
| `sensor_presenca.h` / `.cpp` | Sensor VL53L0X no `Wire1`: contagem de passagens pelo feixe a cada período |
| `sensor_vibracao.h` / `.cpp` | MPU-6050 no `Wire1`: leitura da FIFO em tarefa própria, amostragem a 500 Hz e cálculo da aceleração RMS por ciclo. |
| `sensor_ultrassom.h` / `.cpp` | TUF-2000M na `Serial2` por Modbus RTU: leitura de vazão, velocidade e qualidade do sinal a cada 1 s e volume calculado pela vazão. |
| `botao.h` / `.cpp` | Botão de troca de tela do LCD, com *debouncing* por hardware (filtro RC) e histerese na leitura por ADC |
| `alerta.h` / `.cpp` | Alerta no dispositivo (verde aceso e amarelo piscando), ligado por comando MQTT ou pelo limiar local de temperatura |
| `armazenamento.h` / `.cpp` | Cartão microSD: criação do CSV, gravação do ciclo e restauração da contagem |
| `saidas.h` / `.cpp` | LCD, LEDs de estado, buzzer ativo (ON/OFF no GPIO 13) e lógica de combinação das falhas |
| `hora.h` / `.cpp` | Fuso horário (BRT) e montagem do `timestamp_coleta` |
| `ciclo.h` | Identificação de um período fechado (amostra, uptime e hora) |
| `rede.h` / `.cpp` | Wi-Fi e MQTT: conexão, reconexão automática e publicação com QoS 1, em tarefas próprias, fora do `loop()` |
| `telemetria.h` / `.cpp` | Publicações MQTT do dispositivo (telemetria e evento do botão), todas com QoS 1 e payload JSON |
| `comandos.h` / `.cpp` | Validação e execução dos comandos recebidos em `{base}/comando` |
| `envio.h` / `.cpp` | Envio da telemetria a partir do cartão microSD: cada linha só conta como enviada depois do `PUBACK`, retoma de onde parou após uma queda e negocia as lacunas com a plataforma (`sync/pedido`, `sync/resposta` e `telemetria/lote`) |
| `portal.h` / `.cpp` | Página do portal de configuração do Wi-Fi: DNS cativo, servidor web na porta 80 com a lista de redes encontradas (marcando as não suportadas), teste da rede antes de gravar com progresso Wi-Fi → IP → broker (`/status`), código da sessão em cada pedido que altera algo e atendimento só pela rede do portal |
| `barramento.h` / `.cpp` | Segundo barramento I2C (`Wire1`), só em 3,3 V, compartilhado entre os sensores de ambiente, presença e vibração |
| `adc_compartilhado.h` / `.cpp` | Acesso ao ADC dividido entre tarefas (botão, energia e vazamento) |
| `reinicio.h` / `.cpp` | Motivo do reinício, contador de reinícios seguidos por watchdog e verificação do heap |
| `segredos.example.h` | Modelo dos dados de acesso do Wi-Fi e do broker, só com valores de exemplo; a cópia preenchida (`segredos.h`) fica fora do Git |
| `sketch.yaml` | Placa padrão para o `arduino-cli` |

Dependências externas: **LiquidCrystal I2C** (Frank de Brabander), **Adafruit AHTX0** e **VL53L0X** (Pololu). As bibliotecas `SD`, `SPI` e `WiFi` e o cliente MQTT do ESP-IDF (`mqtt_client.h`) já vêm com o pacote ESP32.

### Comunicação MQTT

O cliente MQTT do ESP-IDF foi escolhido no lugar do PubSubClient porque publica com QoS 1, isto é, o broker confirma cada mensagem (PUBACK), o que a fila do cartão microSD precisa para só avançar depois do recebimento (RF03 e RF05). Ele também faz TLS, envia a mensagem de `offline` quando a conexão cai sem aviso e reconecta sozinho numa tarefa própria. Assim, uma queda do Wi-Fi ou do broker não interrompe a medição, o cartão, o LCD nem o botão, e não aciona o watchdog.

**Convenção de tópicos:** `jll/{propriedade}/{ativo}/{subtopico}`, com `{propriedade}` e `{ativo}` definidos em `config.h` (`MQTT_PROPRIEDADE` e `MQTT_ATIVO`). Os valores atuais, `predio-01` e `bancada-01`, são provisórios até o cadastro dos ativos (RF02).

| Subtópico | Sentido | QoS | Retido | Conteúdo |
|---|---|:---:|:---:|---|
| `status` | ESP32 → broker | 1 | Sim | `online` ao conectar; `offline`, publicado pelo broker (*Last Will*), quando a conexão cai |
| `telemetria` | ESP32 → broker | 1 | Não | JSON com os campos do RF05: `device_id`, `sensor_id`, `timestamp_coleta`, `tipo_medicao`, `valor`, `unidade` e `status` |
| `evento/botao` | ESP32 → broker | 1 | Não | JSON com o número do acionamento e a tela exibida no LCD |
| `comando` | broker → ESP32 | 1 | Sim | JSON `{"comando":"led_alerta","acao":"ligar"\|"desligar"}`; também aceita `buzzer` para testes manuais |
| `comando/buzzer` | broker → ESP32 | 1 | Sim | JSON `{"comando":"buzzer","acao":"on","alerta_id":"<id>"}` ou `{"comando":"buzzer","acao":"off"}` (também aceita `"ON"`/`"OFF"` e `"ligar"`/`"desligar"`, `alerta_id` opcional); aviso curto sem retain: `{"comando":"buzzer","acao":"bipe","vezes":2}` (2 bipes em Atenção, 3 em Crítico) |
| `evento/buzzer` | ESP32 → broker | 1 | Sim | JSON com o modo do buzzer (`continuo`, `aviso` ou `desligado`), publicado a cada mudança |
| `evento/sd` | ESP32 → broker | 1 | Sim | JSON com o estado do cartão (`ok` ou `falha`, com o motivo) |
| `sync/pedido` | ESP32 → broker | 1 | Não | Pergunta qual a última amostra gravada de cada sensor |
| `sync/resposta` | broker → ESP32 | 1 | Não | Última amostra gravada e até 5 intervalos que faltam, por sensor |
| `telemetria/lote` | ESP32 → broker | 1 | Não | Várias linhas pendentes do cartão de um sensor numa só mensagem; o `PUBACK` confirma todas |

Exemplo com os valores atuais: `jll/predio-01/bancada-01/status`. Para acompanhar tudo do dispositivo num cliente como o MQTTX Web, assine `jll/predio-01/bancada-01/#`.

**Broker:** EMQX Cloud (plano Serverless, deployment `jll-ecofluxo`), só com TLS. A configuração do broker, os usuários, as permissões e o uso do MQTTX Web estão na seção 3.4.3.22 da [documentação](../documentacao.md), e os testes CT47, CT49 e CT54, na seção 3.4.3.27.

**Dados de acesso:** copie `sketch/segredos.example.h` para `sketch/segredos.h` e troque os valores de exemplo pelo Wi-Fi (rede reserva, usada só enquanto nenhuma rede for salva pelo portal), pela senha da rede do portal de configuração (`SENHA_AP_PORTAL`, de 8 a 63 caracteres), pelo endereço do broker (`mqtts://...:8883`), pelo usuário e senha do dispositivo e pelo certificado da CA do broker, como descrito na seção 3.4.3.22. O `segredos.h` está no `.gitignore` (confira com `git check-ignore src/firmware/prototipo-fisico/sketch/segredos.h`), e nenhuma senha é impressa na serial. Sem esse arquivo, a compilação para com uma mensagem indicando o modelo.

**Sinalização:** amarelo aceso indica que o ESP32 está sem Wi-Fi, e amarelo com azul, que há Wi-Fi mas não há conexão com o broker. Nos dois casos, a medição e a gravação no cartão continuam, e a reconexão é automática.

Para compilar e gravar, abra `firmware/prototipo-fisico/sketch/sketch.ino` no Arduino IDE com a placa "ESP32 Dev Module", ou, a partir de `src/firmware/prototipo-fisico`, use o `arduino-cli`:

```
arduino-cli compile sketch
arduino-cli upload -p <PORTA> sketch
```

Impacto em memória (perfil de água, compilação com a placa "ESP32 Dev Module"): 374.149 bytes de flash (28% do limite do perfil) e 25.680 bytes de RAM estática (7%).

Limitações desta versão: a telemetria é publicada por MQTT, a hora vem do NTP e, após uma queda, as linhas pendentes do cartão são reenviadas com sincronização (seção 3.4.4.8 da documentação). Não há filtro de ruído nem detecção de fio rompido, pois um período sem pulsos é indistinguível de um período sem consumo. Se o cartão estiver ausente ou falhar, as medições do período não são retidas em memória.

## Próximas camadas

O backend (`src/backend/`), que recebe as mensagens do broker e é o único serviço que grava no banco, e o painel (`src/frontend/`) têm pastas próprias ao lado de `firmware/`; o backend tem um README com as instruções de execução.
