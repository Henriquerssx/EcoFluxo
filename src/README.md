# Código-fonte

Código do projeto EcoFluxo, organizado por camada e, dentro de cada camada, por versão do protótipo. Cada versão corresponde a uma seção da [documentação](../document/documentacao.md).

```
src/
└── firmware/
    ├── prototipo-wokwi/     # Sprint 1 · seção 3.4.1 · simulação no Wokwi
    │   ├── sketch.ino
    │   ├── diagram.json
    │   └── libraries.txt
    └── prototipo-fisico/    # Sprint 2 em diante · seções 3.4.2 a 3.4.5 · ESP32 em bancada
        ├── prototipo-documentacao.md   # Guia de montagem e gravação
        └── sketch/          # Pasta do sketch (aberta no Arduino IDE)
            ├── sketch.ino, sketch.yaml, config.h
            ├── sensor.h, sensores.h/.cpp, sensor_agua.h/.cpp
            ├── armazenamento.h/.cpp, saidas.h/.cpp
            └── hora.h/.cpp, ciclo.h
```

## firmware/prototipo-wokwi

Protótipo inicial no simulador Wokwi: um ESP32 DevKit monitora um equipamento de ar-condicionado (HVAC-01) e um hidrômetro (AGUA-01), com botões no lugar dos sensores, LEDs de estado e um display LCD 16x2.

| Arquivo | Conteúdo |
|---|---|
| `sketch.ino` | Firmware do ESP32 (classes `Botao`, `Led`, `MonitorHVAC` e `MedidorAgua`) |
| `diagram.json` | Circuito montado no Wokwi (componentes e ligações) |
| `libraries.txt` | Bibliotecas que o Wokwi instala ao abrir o projeto (`LiquidCrystal I2C`) |

Para executar, abra o projeto em https://wokwi.com/projects/478420812394755073 ou crie um projeto ESP32 no Wokwi e substitua os três arquivos pelos desta pasta.

## firmware/prototipo-fisico

Firmware do protótipo de bancada com os sensores reais do BOM (seção 3.1.7). Na sprint 2, o protótipo físico implementa o medidor de água: um ESP32 mede o volume que passa por um sensor de fluxo YF-S201 e, a cada 10 segundos, exibe o consumo do período, o volume acumulado e o status da leitura em um display LCD 16x2 I2C, além de gravar as medições em um arquivo CSV no cartão microSD. Cinco LEDs sinalizam o estado do sistema. O limite de consumo, os alertas e os indicadores (como o WUI) não são calculados no dispositivo: ficam a cargo da plataforma. A documentação está em [`document/documentacao.md`](../document/documentacao.md). O guia de montagem e gravação está em [`prototipo-documentacao.md`](firmware/prototipo-fisico/prototipo-documentacao.md).

| Item | Conteúdo |
|---|---|
| Microcontrolador | ESP32 (placa padrão `esp32:esp32:esp32`, core 3.3.12) |
| Sensor | Fluxo de água YF-S201 no GPIO 27, com divisor de tensão (R1 interno de 10 kΩ e R2 externo de 20 kΩ) que reduz o sinal de 5 V para cerca de 3,3 V |
| Sensor de energia | Corrente SCT-013 30A/1V, por jack P2: ponta no VN e manga no nó de polarização de cerca de 1,34 V, formado por divisor de 10 kΩ e 6,8 kΩ ligado ao 3,3 V, com capacitor de 10 µF. Não usa I2C |
| Sensor de temperatura e umidade | Módulo AHT10, por I2C no segundo barramento (`Wire1`), separado do LCD e compartilhado com o sensor de presença: SDA no GPIO 16, SCL no GPIO 17 e VIN no 3,3 V, no endereço fixo `0x38` |
| Sensor de presença | VL53L0X (distância a laser, endereço `0x29`), no segundo barramento I2C (`Wire1`), compartilhado com o AHT10: SDA no GPIO 16, SCL no GPIO 17 e VIN no 3,3 V. XSHUT e GPIO1 sem ligação |
| Sensor de tensão | Módulo ZMPT101B, com VCC no 5 V (VIN) e saída OUT no pino VP (GPIO 36, ADC1) por divisor de 10 kΩ e 10 kΩ, com nível de cerca de 1 V no pino. Borne do primário ligado à fase e ao neutro da rede (127 V) por cabo com plugue |
| Saídas | LCD 16x2 I2C (GPIO 21 e 22, endereço `0x27`), LEDs verde (33), amarelo (25), vermelho (26), azul (32) e branco (4, indica o perfil compilado) |
| Armazenamento | Cartão microSD via SPI (CS 5, SCK 18, MOSI 23, MISO 19), formatado em FAT32 |
| Amostragem | A cada 10 s (RP10 e RP13), com vazão, volume do período e volume acumulado |
| Registro | `/telemetria_agua.csv`, três linhas por período, nas colunas dos RF04, RF05 e RF13 |
| Status | `STATUS_NORMAL` ou `STATUS_SENSOR_FAULT` |

| Arquivo (`sketch/`) | Conteúdo |
|---|---|
| `sketch.ino` | Esqueleto: fechamento do período, watchdog, `setup()` e `loop()` |
| `config.h` | Perfil do dispositivo e parâmetros do ciclo (`INTERVALO_MS`, tolerância da janela, watchdog) |
| `sensor.h` | Contrato comum de sensor (`Sensor`, `Medicao` e `Leitura`) |
| `sensores.h` / `.cpp` | Lista dos sensores do perfil escolhido |
| `sensor_agua.h` / `.cpp` | Sensor YF-S201: contagem de pulsos, calibração, vazão, volume e falha de vazão |
| `armazenamento.h` / `.cpp` | Cartão microSD: criação do CSV, gravação do ciclo e restauração da contagem |
| `saidas.h` / `.cpp` | LCD, LEDs de estado e lógica de combinação das falhas |
| `hora.h` / `.cpp` | Fuso horário (BRT) e montagem do `timestamp_coleta` |
| `ciclo.h` | Identificação de um período fechado (amostra, uptime e hora) |
| `sketch.yaml` | Placa padrão para o `arduino-cli` |

Dependência externa: biblioteca **LiquidCrystal I2C** (Frank de Brabander). As bibliotecas `SD` e `SPI` já vêm com o pacote ESP32.

Para compilar e gravar, abra `firmware/prototipo-fisico/sketch/sketch.ino` no Arduino IDE com a placa "ESP32 Dev Module", ou, a partir de `src/firmware/prototipo-fisico`, use o `arduino-cli`:

```
arduino-cli compile sketch
arduino-cli upload -p <PORTA> sketch
```

Impacto em memória (perfil de água, compilação com a placa "ESP32 Dev Module"): 374.017 bytes de flash (28% do limite do perfil) e 25.640 bytes de RAM estática (7%).

Limitações desta versão: sem conectividade (Wi-Fi, MQTT ou chip SIM) nem hora real, sem filtro de ruído e sem detecção de fio rompido, pois um período sem pulsos é indistinguível de um período sem consumo. Se o cartão estiver ausente ou falhar, as medições do período não são retidas em memória.

## Próximas camadas

Quando o projeto tiver backend e frontend (sprints 3 a 5), cada um ganha a sua pasta ao lado de `firmware/`, por exemplo `src/backend/` e `src/frontend/`.
