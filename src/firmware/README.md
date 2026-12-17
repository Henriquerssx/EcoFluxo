# EcoFluxo · Firmware (ESP32)

&ensp;Esta pasta reúne o código completo do firmware da solução IoT **EcoFluxo** (Grupo HydroVolt · parceria JLL), dividido entre o **protótipo físico modular** (ESP32 em bancada com sensores reais, microSD, LCD, LEDs, portal Wi-Fi e MQTT sobre TLS) e o **protótipo simulado no Wokwi** (Sprint 1).

* **Protótipo físico (`prototipo-fisico/sketch/`):** firmware C++ modular compilado na Arduino IDE 2.x ou `arduino-cli` (`esp32:esp32:esp32`), com seleção de perfil em `config.h`, gravação contínua em cartão microSD (FAT32), publicação MQTT com TLS (`QoS 1`), sincronização horária por NTP, portal cativo de configuração Wi-Fi e watchdog de tarefas.
* **Protótipo simulado (`prototipo-wokwi/`):** versão de validação inicial para execução direta no simulador Wokwi.

---

## Como funciona

```text
  Sensores (I2C Wire1 / ADC / Pulso / RS485 Modbus) ──► ESP32 (sketch.ino + tarefas FreeRTOS)
                                             │
                                             ├──► Cartão microSD (FAT32 / CSV local + reenvio FIFO)
                                             ├──► LCD 16×2 (I2C Wire) + 5 LEDs + Buzzer + Botão
                                             └──► Wi-Fi 2,4 GHz ─► EMQX Cloud (MQTTS :8883, QoS 1)
                                                                       │
                                                                       ▼
                                                        Backend EcoFluxo / Dashboard
```

1. A cada ciclo (`INTERVALO_MS = 10 s` em bancada; `30 s` previstos em operação), o `sketch.ino` lê todos os sensores do perfil escolhido em `config.h`.
2. Leituras fisicamente impossíveis recebem `STATUS_SENSOR_FAULT` e são gravadas sem contaminar os acumulados (`RF04`, `RF06`, `RN08`).
3. Cada medição é salva em arquivo `.csv` no cartão microSD (contingência offline, `RF03` / `RN07` / `RNF05`) e, quando há conexão ativa, publicada em JSON no broker MQTT (`jll/{propriedade}/{ativo}/telemetria` ou `telemetria/lote`, `RF05`) com confirmação `PUBACK`.
4. O relógio é sincronizado por NTP (`pool.ntp.br` / `a.st1.ntp.br`, UTC-3). Enquanto não há hora válida, `boot_id` e `uptime_s` permitem reconstruir a cronologia.
5. O botão físico (`GPIO 35`) tem duas funções: **toque curto** alterna a tela do LCD; **segurar por 10 s** abre ou fecha o portal cativo de configuração Wi-Fi (rede `EcoFluxo`, página `http://4.3.2.1`, credencial salva na NVS).
6. O Watchdog (`esp_task_wdt`) monitora `loop()` e as tarefas dos sensores de energia, presença, vibração, ultrassom e botão; em caso de travamento, reinicia o ESP32 e restaura os contadores do microSD.

> **Comportamento em queda de conexão (offline):** durante uma queda de Wi-Fi ou MQTT, o firmware continua operando localmente e **as leituras ficam gravadas no cartão microSD**, desde que a gravação no cartão esteja funcionando normalmente (cartão FAT32 inserido e sem falha de escrita, ou seja, sem o aviso `Cartao SD: ERRO` alternando no LCD). **Quando a conexão retorna, o módulo `envio.cpp` negocia o ponto de retomada com a plataforma (`sync/pedido` → `sync/resposta`) e reenvia automaticamente as leituras pendentes em ordem cronológica (FIFO)**, individualmente ou em lotes (`telemetria/lote`), avançando o cursor apenas após o `PUBACK` (`QoS 1`).

---

## Estrutura de pastas

> **Importante:** todos os arquivos `.ino`, `.cpp` e `.h` dentro de `prototipo-fisico/sketch/` precisam permanecer na mesma pasta para que a Arduino IDE e o `arduino-cli` os compilem em conjunto.

```text
src/firmware/
├── README.md                         # Este guia: compilação, gravação, bibliotecas e segurança
├── prototipo-wokwi/                  # Simulação inicial (Sprint 1)
│   ├── prototipo-wokwi.ino           # Firmware da simulação (compatível com Arduino IDE e Wokwi)
│   ├── sketch.yaml                   # Configuração padrão da placa (esp32:esp32:esp32)
│   ├── diagram.json                  # Circuito no Wokwi
│   └── libraries.txt                 # Lista de bibliotecas do Wokwi (LiquidCrystal I2C)
└── prototipo-fisico/                 # Protótipo físico modular (Sprints 2 a 4)
    ├── testes/                       # Testes unitários (Unity + g++); não vão para o ESP32
    │   ├── rodar_testes.sh           # Compila e roda todos os testes_*.cpp e a suíte de segurança (tests/)
    │   ├── testes_tempo.cpp          # Estrutura Espera (tempo.h) e virada do millis()
    │   ├── testes_formato.cpp        # Linha do CSV e JSON de telemetria (formato.cpp) contra a referência
    │   ├── testes_restauracao.cpp    # Restauração da contagem pelo fim do CSV (ultimaLinhaDoTipo)
    │   ├── testes_sensores.cpp       # Falhas de cada sensor (calculo_*.cpp e modbus.cpp): limites, flag, total e volta ao normal
    │   ├── testes_busca.cpp          # Fechamento dos laços da busca no CSV (leitura_csv.cpp), com erros de leitura
    │   ├── testes_prazos.cpp         # Prazos de PUBACK e sincronização (prazos_envio.h) na virada do millis()
    │   ├── testes_envio.cpp          # Envio pelo cartão e sincronização (envio.cpp), com cartão e broker simulados
    │   ├── referencia/               # referencia_json.h: JSON gerado pelo firmware anterior à unificação do formato
    │   ├── captura/                  # capturar_json.sh: gera a referência (fora do CI)
    │   └── unity/                    # Unity v2.7.0 (unity.c, unity.h, unity_internals.h e licença MIT)
    ├── tests/                        # Suíte de segurança (#275); não vai para o ESP32
    │   ├── test_seguranca_firmware.cpp # Rede, portal, comandos, saídas e envio contra os stubs
    │   ├── stubs/                    # APIs mínimas do Arduino e do ESP32 (também usadas pelo testes_envio.cpp)
    │   └── README.md                 # Cobertura e execução da suíte
    └── sketch/
        ├── sketch.ino                # Esqueleto principal: setup, loop, ciclo e watchdog
        ├── sketch.yaml               # Placa padrão (esp32:esp32:esp32) e perfil ci com versões fixas
        ├── config.h                  # Seleção de perfil (#define PERFIL), pinos e parâmetros
        ├── segredos.example.h        # Modelo de credenciais sem segredos reais (copiar para segredos.h)
        ├── ciclo.h                   # Identificação de períodos fechados
        ├── tempo.h                   # Esperas por tempo decorrido, seguras na virada do millis()
        ├── hora.h / hora.cpp         # Fuso horário (UTC-3) e carimbo NTP
        ├── reinicio.h / reinicio.cpp # Motivo de reset, modo degradado e heap mínimo
        ├── sensor.h                  # Contrato comum (classe abstrata Sensor)
        ├── sensores.h / sensores.cpp # Registro dos sensores ativos por perfil
        ├── sensor_agua.h / .cpp      # Vazão e volume — YF-S201 (GPIO 27)
        ├── sensor_energia.h / .cpp   # Corrente e tensão RMS — SCT-013 30A/1V (GPIO 39) e ZMPT101B (GPIO 36)
        ├── sensor_vazamento.h / .cpp # Detecção de vazamento analógico (GPIO 34)
        ├── sensor_ambiente.h / .cpp  # Temperatura e umidade — AHT10 (I2C Wire1, 0x38)
        ├── sensor_presenca.h / .cpp  # Contagem de passagens — VL53L0X (I2C Wire1, 0x29)
        ├── sensor_vibracao.h / .cpp  # Aceleração RMS por eixo — MPU-6050 / GY-521 (I2C Wire1, 0x68)
        ├── sensor_ultrassom.h / .cpp # Vazão e volume: TUF-2000M (Modbus RTU via TTL-RS485, RX GPIO 14 / TX GPIO 15)
        ├── calculo_<sensor>.h / .cpp # Lógica de cada sensor sem Arduino.h: janela, limites, falhas e linhas do LCD
        ├── modbus.h / modbus.cpp     # Pedido, CRC16 e validação da resposta Modbus RTU, sem Arduino.h
        ├── barramento.h / .cpp       # Barramento I2C secundário (Wire1), mutex e recuperação de trava
        ├── adc_compartilhado.h / .cpp# Trava de acesso compartilhado ao ADC
        ├── formato.h / formato.cpp   # Linha do CSV e JSON de telemetria, sem Arduino.h (coberto pelos testes unitários)
        ├── leitura_csv.h / .cpp      # Leitura de linha e busca por amostra no CSV, sem Arduino.h (o cartão entra por interface)
        ├── armazenamento.h / .cpp    # Cartão microSD (SPI/FAT32): CSV e restauração de contadores
        ├── saidas.h / saidas.cpp     # Display LCD 16×2 (I2C Wire, 0x27), 5 LEDs de estado e buzzer ativo (GPIO 13)
        ├── botao.h / botao.cpp       # Botão com filtro RC: troca de tela e abertura do portal Wi-Fi
        ├── rede.h / rede.cpp         # Wi-Fi 2,4 GHz, esp_mqtt (TLS/QoS 1), NTP, NVS e controle do portal
        ├── portal.h / portal.cpp     # Portal cativo Wi-Fi (AP EcoFluxo, DNS cativo e servidor web)
        ├── telemetria.h / .cpp       # Publicação MQTT de medições e eventos (o JSON da telemetria vem de formato.cpp)
        ├── envio.h / envio.cpp       # Envio da telemetria a partir do cartão (PUBACK, sync/pedido, sync/resposta e telemetria/lote)
        ├── prazos_envio.h            # Prazos do envio e da sincronização, seguros na virada do millis()
        ├── comandos.h / comandos.cpp # Validação e execução de comandos recebidos via MQTT (led_alerta e buzzer ON/OFF)
        └── alerta.h / alerta.cpp     # Controle de LEDs de alerta por comando MQTT e limiar local
```

---

## Bibliotecas e versões

### 1. Pacote de placas (Board Manager)

| Pacote | Autor / Origem | Placa / FQBN | Versão |
| :--- | :--- | :--- | :---: |
| **esp32** | Espressif Systems | `ESP32 Dev Module` (`esp32:esp32:esp32`) | **`3.3.12`** |

> **Índice de placas da Espressif:** caso o pacote `esp32` ainda não apareça no Gerenciador de Placas de uma instalação nova, utilize a URL oficial `https://espressif.github.io/arduino-esp32/package_esp32_index.json` (veja o passo a passo na seção de configuração abaixo).

### 2. Bibliotecas externas (Arduino Library Manager)

| Biblioteca | Autor | Versão de referência | Uso no firmware |
| :--- | :--- | :---: | :--- |
| **LiquidCrystal_I2C** | Martin Kubovčík e Frank de Brabander | **`2.0.0`** | Display LCD 16×2 I2C (`saidas.cpp` e `prototipo-wokwi/prototipo-wokwi.ino`) |
| **Adafruit AHTX0** | Adafruit | **`2.0.6`** | Sensor de temperatura e umidade AHT10 (`sensor_ambiente.cpp`) |
| **Adafruit Unified Sensor** | Adafruit | **`1.1.15`** | Dependência da `Adafruit AHTX0` |
| **Adafruit BusIO** | Adafruit | **`1.17.4`** | Dependência da `Adafruit AHTX0` |
| **Adafruit SH110X** | Adafruit | **`2.1.15`** | Dependência exigida pelo pacote `Adafruit AHTX0` |
| **VL53L0X** | Pololu | **`1.3.1`** | Sensor de distância/presença VL53L0X (`sensor_presenca.cpp`) |

> **Observação sobre o sensor de vibração (`MPU-6050`):** o módulo `sensor_vibracao.cpp` realiza leitura direta dos registradores e da FIFO via `Wire.h` e **não requer biblioteca externa**.

> **Observação sobre o medidor ultrassônico (`TUF-2000M`):** o módulo `sensor_ultrassom.cpp` implementa um leitor Modbus RTU mínimo (função `03` e CRC16) sobre a `Serial2` e **não requer biblioteca externa**. No medidor, configurar `M62 = 9600 8N1`, `M63 = MODBUS-RTU` e `M46 = 1`; o volume é calculado pelo ESP32 a partir da vazão, sem usar o totalizador do medidor. Perfil: `PERFIL_ULTRASSOM` (ou `PERFIL_DEV`).

### 3. Bibliotecas nativas (já incluídas no pacote `esp32` `3.3.12`)

Não exigem instalação separada: `Arduino.h`, `Wire.h`, `SPI.h`, `SD.h`, `WiFi.h`, `WebServer.h`, `DNSServer.h`, `Preferences.h`, `mqtt_client.h` (`esp_mqtt` do ESP-IDF), `cJSON.h`, `esp_task_wdt.h`, `esp_timer.h`, `esp_system.h`, `esp_heap_caps.h`, `esp_attr.h`, `esp_log.h` e `time.h`.

---

## Proteção de credenciais (`segredos.h` e `.gitignore`)

Em conformidade com o **RNF06**, nenhuma senha de Wi-Fi, credencial do broker MQTT ou certificado real é versionado no GitLab:

1. O repositório versiona apenas o arquivo modelo [`prototipo-fisico/sketch/segredos.example.h`](prototipo-fisico/sketch/segredos.example.h), contendo exclusivamente *placeholders*.
2. O arquivo real `segredos.h` está bloqueado no [`.gitignore`](../../.gitignore) da raiz do repositório e **nunca** deve ser enviado ao Git.
3. Caso `segredos.h` ainda não tenha sido criado localmente, `rede.cpp` emite um aviso de compilação (`#warning`) e utiliza automaticamente `segredos.example.h` (apenas *placeholders*) para permitir verificar o firmware na Arduino IDE sem expor credenciais, validando em tempo de compilação que `SENHA_AP_PORTAL` tenha entre 8 e 63 caracteres. Antes de gravar no hardware físico, copie `segredos.example.h` para `segredos.h` e preencha os dados reais.

**Campos a preencher no `segredos.h` local:**

| Constante | Descrição |
| :--- | :--- |
| `WIFI_SSID` / `WIFI_SENHA` | Rede Wi-Fi 2,4 GHz reserva (usada enquanto nenhuma rede tiver sido salva pelo portal cativo). |
| `SENHA_AP_PORTAL` | Senha WPA2 da rede `EcoFluxo` criada pelo portal cativo de configuração (8 a 63 caracteres). |
| `MQTT_URI` | Endereço TLS do broker na porta `8883` (ex.: `mqtts://kf92b66e.ala.us-east-1.emqxsl.com:8883`). |
| `MQTT_USUARIO` / `MQTT_SENHA` | Credencial individual do dispositivo criada no EMQX Cloud (*Access Control > Authentication*). |
| `MQTT_CA_CERT` | Certificado CA do broker (`emqxsl-ca.crt`, formato PEM, disponível em *Deployment Overview*). |

---

## Configuração, compilação e gravação

> **Atenção, ordem de implantação (a partir da Sprint 5):** atualize o **backend** antes de gravar este firmware no ESP32. O firmware envia um número de pedido (`pedido`) na sincronização do microSD (`{base}/sync/pedido`) e só aceita a resposta que devolve esse número. O backend anterior não devolve o campo, então, com ele, o ESP32 descarta todas as respostas e a sincronização nunca se completa. As leituras continuam gravadas no cartão, e o envio segue pelo cursor local enquanto ele é válido. Mas depois de um corte de energia, sem cursor válido, o que ficou no cartão não é reenviado até o backend ser atualizado. O backend novo continua respondendo como antes ao firmware anterior, então atualizar o backend primeiro não quebra nada.

### Pré-requisitos
* **Arduino IDE 2.x** ou **`arduino-cli`** instalado;
* Cabo USB de dados conectado ao ESP32 (driver CP210x ou CH340, conforme a placa);
* Cartão microSD formatado em **FAT32** (para gravação local de contingência);
* Credenciais do broker EMQX Cloud obtidas conforme a [seção 3.4.3.22 da documentação](../../document/documentacao.md#34322-configuração-do-broker-e-do-cliente-de-testes).

### 1. Criar o arquivo de credenciais local

Copie o modelo para `segredos.h` na mesma pasta `sketch/` e preencha os valores reais:

```sh
cp src/firmware/prototipo-fisico/sketch/segredos.example.h \
   src/firmware/prototipo-fisico/sketch/segredos.h
```

### 2. Escolher o perfil de sensores

Abra [`prototipo-fisico/sketch/config.h`](prototipo-fisico/sketch/config.h) e ajuste `#define PERFIL` de acordo com os sensores ligados à bancada (a troca de perfil exige nova compilação e gravação).

### 3. Compilar e gravar via Arduino IDE 2.x

1. Caso o pacote **esp32** ainda não apareça em uma instalação nova da IDE, adicione antes o índice de placas da Espressif:
   * Abra **Arquivo > Preferências** (no macOS, **Arduino IDE > Settings...**).
   * No campo **URLs Adicionais para Gerenciadores de Placas** (*Additional Boards Manager URLs*), adicione:
     ```text
     https://espressif.github.io/arduino-esp32/package_esp32_index.json
     ```
     *(Se já houver outras URLs no campo, separe-as por vírgula ou insira uma por linha pelo ícone ao lado do campo.)*
   * Clique em **OK**, abra **Ferramentas > Placa > Gerenciador de Placas...**, busque por **esp32** (*by Espressif Systems*) e instale a versão **`3.3.12`**.
2. Em **Gerenciador de Bibliotecas**, instale:
   * **LiquidCrystal_I2C** (`2.0.0`, Martin Kubovčík e Frank de Brabander);
   * **Adafruit AHTX0** (`2.0.6`, aceitando as dependências `Adafruit Unified Sensor`, `Adafruit BusIO` e `Adafruit SH110X`);
   * **VL53L0X** (`1.3.1`, Pololu).
3. Abra o arquivo [`src/firmware/prototipo-fisico/sketch/sketch.ino`](prototipo-fisico/sketch/sketch.ino).
4. Selecione a placa **ESP32 Dev Module** e a porta serial USB conectada.
5. Clique em **Verificar** (compilar) e depois em **Carregar** (gravar no ESP32).
6. Abra o **Monitor Serial** em **`115200 baud`** para acompanhar o boot, a leitura dos sensores e a conexão Wi-Fi/MQTT.

### 4. Compilar e gravar via `arduino-cli`

Se o pacote `esp32` ainda não aparecer em uma instalação nova do `arduino-cli`, adicione o índice de placas da Espressif (execute `arduino-cli config init` antes caso ainda não exista um `arduino-cli.yaml`) e instale o core e as bibliotecas (apenas na primeira vez):

```sh
arduino-cli config add board_manager.additional_urls \
  https://espressif.github.io/arduino-esp32/package_esp32_index.json
arduino-cli core update-index
arduino-cli core install esp32:esp32@3.3.12
arduino-cli lib install "LiquidCrystal_I2C@2.0.0"
arduino-cli lib install "Adafruit AHTX0@2.0.6"
arduino-cli lib install "Adafruit Unified Sensor@1.1.15"
arduino-cli lib install "Adafruit BusIO@1.17.4"
arduino-cli lib install "Adafruit SH110X@2.1.15"
arduino-cli lib install "VL53L0X@1.3.1"
```

A partir de `src/firmware/prototipo-fisico/`, compile e grave usando o FQBN definido em [`sketch.yaml`](prototipo-fisico/sketch/sketch.yaml):

```sh
cd src/firmware/prototipo-fisico
arduino-cli compile sketch
arduino-cli upload -p <PORTA_SERIAL> sketch
arduino-cli monitor -p <PORTA_SERIAL> -c baudrate=115200
```

*(Substitua `<PORTA_SERIAL>` pela porta do seu sistema, como `COM3` no Windows, `/dev/ttyUSB0` no Linux ou `/dev/cu.usbserial-*` no macOS.)*

### 5. Configurar Wi-Fi em campo (Portal Cativo)

Se precisar trocar a rede Wi-Fi sem regravar o firmware:
1. Segure o botão físico (`GPIO 35`) por **10 segundos** até abrir a rede **`EcoFluxo`**.
2. Conecte-se pelo celular ou computador usando a senha definida em `SENHA_AP_PORTAL` e acesse **`http://4.3.2.1`**.
3. Escolha uma rede **Wi-Fi 2,4 GHz** na lista ou digite o nome dela (redes ocultas ou que não aparecem), informe a senha e toque em **Testar e salvar**. A lista marca as redes **corporativas (WPA2-Enterprise)** e as de segurança antiga (WEP/WPA) como não suportadas, sem permitir escolhê-las. Redes de 5 GHz não aparecem, porque o rádio do ESP32 só opera em 2,4 GHz.
4. Antes de gravar, o ESP32 **testa a rede** e a página `/status` mostra o progresso: **Wi-Fi (senha aceita) → IP obtido → plataforma conectada** (broker com TLS e assinaturas confirmadas). Se uma etapa falhar, a página indica qual, explica a causa (senha recusada, rede não encontrada ou só 5 GHz, segurança não suportada, sem DHCP, porta 8883 bloqueada) e permite tentar de novo **sem reiniciar**; a rede salva antes continua valendo. Se só a etapa da plataforma falhar, dá para usar a rede assim mesmo (as leituras ficam no microSD até o broker voltar).
5. Com as três etapas aprovadas, a rede vai para a NVS num registro único (versão, SSID, senha e verificação, gravados numa só operação) e o portal fecha em 8 s, com o ESP32 já conectado. Sem salvar, o portal fecha automaticamente após 5 minutos sem atividade.

Segurança do portal: ele só atende pela própria rede `EcoFluxo` (nunca pela rede do prédio durante o teste), o DNS cativo fica desligado durante o teste e todo pedido que altera algo leva um código da sessão, gerado a cada abertura pelo botão físico. Sem o código válido, o pedido é recusado e a rede salva não muda.

### 6. Executar o protótipo simulado (Wokwi)

O simulador da Sprint 1 está disponível online em [wokwi.com/projects/478420812394755073](https://wokwi.com/projects/478420812394755073) e espelhado localmente em [`prototipo-wokwi/`](prototipo-wokwi/) (`prototipo-wokwi.ino`, `sketch.yaml`, `diagram.json` e `libraries.txt`), podendo também ser verificado diretamente na Arduino IDE ou com `arduino-cli compile src/firmware/prototipo-wokwi`.

### 7. Testes unitários e compilação no CI

Os testes de [`prototipo-fisico/testes/`](prototipo-fisico/testes/) usam a biblioteca **Unity** (v2.7.0, copiada em `testes/unity/`) e são compilados com `g++`. Entra nos testes o código do `sketch/` que compila sem `Arduino.h` (`tempo.h`, `formato`, `calculo_<sensor>`, `modbus`, `leitura_csv` e `prazos_envio.h`) e, no `testes_envio.cpp`, o `envio.cpp` inteiro, com os stubs de `tests/stubs/` no lugar das APIs do Arduino e do ESP32 e com o cartão e o broker simulados na memória. Cada sensor tem duas partes: o `sensor_<sensor>.cpp`, com o acesso ao hardware (interrupção, tarefa, I2C, ADC, Modbus e logs), e o `calculo_<sensor>.cpp`, com a lógica testada no PC. A Unity não é gravada no ESP32 e não altera flash nem RAM do dispositivo.

```sh
sh src/firmware/prototipo-fisico/testes/rodar_testes.sh
```

O script também compila e roda a suíte de segurança de `tests/` (`test_seguranca_firmware.cpp`, #275): `rede.cpp`, `portal.cpp`, `comandos.cpp`, `saidas.cpp` e `envio.cpp` contra os stubs de `tests/stubs/`, com o `segredos.h` local, se existir, ou o `segredos.example.h` (caso do CI). A suíte para na primeira asserção que falhar.

O script exige `gcc` e `g++` no PATH (no Windows, por exemplo, MSYS2 com o pacote `mingw-w64-ucrt-x86_64-gcc`, ou um contêiner `gcc:14`) e termina com código diferente de zero se algum teste falhar. Para um teste novo, basta criar `testes/testes_<assunto>.cpp` com um `main` que chame `UNITY_BEGIN()`, `RUN_TEST(...)` e `UNITY_END()`.

O `testes_formato.cpp` compara o JSON de telemetria, byte a byte, com `testes/referencia/referencia_json.h`, gerado a partir do `telemetria.cpp` antes da unificação do formato. Cada caso traz a entrada e o payload esperado, pela RAM e pelo cartão. A referência é gerada por `testes/captura/capturar_json.sh`, que não roda no CI. O script compila o `telemetria.cpp` sem alterações, com um `Arduino.h` mínimo. Para conferir uma mudança no formato sem sobrescrever a referência:

```sh
sh src/firmware/prototipo-fisico/testes/captura/capturar_json.sh /tmp/ref.h
diff src/firmware/prototipo-fisico/testes/referencia/referencia_json.h /tmp/ref.h
```

No GitLab, o `.gitlab-ci.yml` roda dois jobs do firmware a cada push:

* **`firmware_tests`:** imagem `gcc:14`, executa o `rodar_testes.sh` (testes unitários e suíte de segurança).
* **`firmware_build`:** instala o `arduino-cli` 1.6.0, copia `segredos.example.h` para `segredos.h` só dentro do job e compila com o perfil `ci` do `sketch.yaml`, que fixa o core `esp32:esp32` 3.3.12 e as bibliotecas. O tamanho do binário aparece no log (`Sketch uses ... bytes`). Para reproduzir localmente: `arduino-cli compile --profile ci sketch`, a partir de `src/firmware/prototipo-fisico/`.

---

## Referências relacionadas

* [Guia de montagem do protótipo físico](../../document/outros/montagem-prototipo-fisico.md) — esquema elétrico, resistores, divisores de tensão e testes de bancada.
* [Guia do código-fonte](../../document/outros/guia-codigo-fonte.md) — visão consolidada da arquitetura de firmware e software.
* [Manual de Instruções (Seção 1.2 — Requisitos de Conectividade)](../../document/TemplateManual.md) — requisitos de Wi-Fi 2,4 GHz, portas de firewall, EMQX Cloud e dashboard.
* [Documentação principal (Seção 3.4.3.22)](../../document/documentacao.md#34322-configuração-do-broker-e-do-cliente-de-testes) — configuração do broker EMQX Cloud, credenciais e ACLs.

---

## Problemas comuns

| Sintoma | Causa e solução |
| :--- | :--- |
| Aviso de compilação citando `segredos.h` ausente | A verificação na IDE conclui com *placeholders* (`segredos.example.h`), mas para gravar e conectar no hardware real copie `segredos.example.h` para `segredos.h` dentro de `prototipo-fisico/sketch/` e preencha os campos. |
| Erro `static_assert` em `SENHA_AP_PORTAL` | A senha do portal cativo (WPA2) precisa ter entre **8 e 63 caracteres**. |
| Erro de compilação por biblioteca ausente (`Adafruit_SH110X.h`, `VL53L0X.h`, `LiquidCrystal_I2C.h`) | Instale todas as bibliotecas externas listadas na tabela acima (incluindo `Adafruit SH110X`, exigida pelo pacote `Adafruit AHTX0`). |
| ESP32 não conecta ao Wi-Fi | Confirme que a rede é **2,4 GHz** com SSID e senha padrão (redes puras de 5 GHz, 802.1X corporativo e portal cativo externo não são suportados). Pelo portal, o teste da rede mostra em qual etapa a conexão falha (Wi-Fi, IP ou plataforma). |
| Status do dispositivo no broker fica `sem_comando` | O ESP32 conectou ao broker, mas a ACL recusou a assinatura de `comando`, `comando/buzzer` ou `sync/resposta`. Confira as regras do usuário do dispositivo no EMQX ([documentação, Seção 3.4.3.22](../../document/documentacao.md#34322-configuração-do-broker-e-do-cliente-de-testes)). O `online` só é publicado depois que o broker confirma as três assinaturas. |
| Falha no upload via porta USB | Verifique o cabo de dados, instale o driver USB-Serial (CP210x/CH340) e, se necessário, mantenha o botão **BOOT** pressionado ao iniciar a gravação. |
| Erro de cartão (`Cartao SD: ERRO` alternando na linha 2 do LCD) | Formate o cartão microSD em **FAT32** e confira as conexões SPI (`CS=5`, `SCK=18`, `MISO=19`, `MOSI=23`). Enquanto houver falha de escrita no microSD, as leituras de períodos sem conexão não ficam salvas localmente. |
| Desconexão frequente no MQTT | Verifique no firewall da rede a liberação das portas **TCP `8883`** (EMQX Cloud) e **UDP `123`** (NTP), e valide o certificado `MQTT_CA_CERT` em `segredos.h`. Durante quedas de conexão, as leituras continuam sendo gravadas no microSD (se o cartão estiver funcionando) e são sincronizadas e reenviadas automaticamente ao reconectar (`envio.cpp`). |