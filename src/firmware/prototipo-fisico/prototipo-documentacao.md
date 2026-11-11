# Protótipo físico — Montagem e execução

Guia da bancada com ESP32, sensor YF-S201, sensor de vazamento, LCD 16×2 I2C, módulo microSD e cinco LEDs. O funcionamento, a modularização e os casos de teste estão na [seção 3.4.2 da documentação](../../../document/documentacao.md#342-protótipo-físico-do-projeto-offline-sprint-2).

## Materiais e conexões

| Material | Quantidade |
|---|---:|
| ESP32 com cabo USB de dados | 1 |
| Sensor YF-S201 | 1 |
| Sensor de nível de água e chuva (saída analógica), com divisor de tensão no sinal | 1 |
| LCD 16×2 com adaptador I2C | 1 |
| Módulo leitor microSD e cartão FAT32 | 1 conjunto |
| LEDs verde, amarelo, vermelho, azul e branco | 1 de cada |
| Resistores de 220 Ω | 4 |
| Resistor de 100 Ω | 1 |
| Resistores de 10 kΩ | 2 |
| Protoboard e jumpers | 1 conjunto |
| Mangueiras ou tubulação e conexões compatíveis | Conforme a bancada |

### Alimentação e organização

Montar com todas as fontes desconectadas. A placa recebe alimentação pelo USB; sensor, LCD e módulo SD utilizam 5 V na montagem descrita. Conferir a função do pino 5 V/VIN da placa e a alimentação aceita pelos módulos reais.

Compartilhar o GND entre todos os componentes e conferir possíveis interrupções nos barramentos da protoboard. Identificar os jumpers e manter a eletrônica protegida da água. Fechar a água e desligar todas as fontes antes de alterar conexões.

### Sensor YF-S201 e adequação do sinal

| Fio | Ligação |
|---|---|
| Vermelho | 5 V |
| Preto | GND comum |
| Amarelo | GPIO 27, no nó de sinal do circuito abaixo |

Na unidade descrita, o pull-up interno de 10 kΩ e dois resistores externos de 10 kΩ em série formam a adequação do sinal:

```text
5 V ── pull-up interno de 10 kΩ ──┬── amarelo / GPIO 27
                                 │
                               10 kΩ
                                 │
                               10 kΩ
                                 │
                                GND
```

O nível alto nominal desse circuito é aproximadamente 3,33 V. Confirmar o circuito da unidade utilizada e a tensão do sinal antes de conectar ao ESP32; outra configuração de saída exige adequação correspondente.

Fixar as conexões hidráulicas, orientar a seta do sensor no sentido do fluxo e eliminar o ar da tubulação antes de medir.

### Sensor de vazamento (nível de água e chuva)

| Pino do módulo | Ligação |
|---|---|
| + (VCC) | 5 V |
| − (GND) | GND comum |
| S (sinal) | GPIO 34, por divisor de tensão |

Alimentado em 5 V, o sinal do módulo pode passar de 3,3 V quando a placa está molhada. O divisor de tensão mantém a tensão no GPIO 34 dentro do limite do ESP32; conferir com multímetro, com a placa molhada, antes de ligar o sinal ao pino. O GPIO 34 é somente entrada e não possui pull-up/pull-down interno.

O firmware lê o sinal a cada 10 s, em mV no pino, e classifica a placa como **SECO** ou **MOLHADO** por limiar com histerese (`LIMIAR_MOLHADO_MV` e `LIMIAR_SECO_MV`, em `sensor_vazamento.cpp`). Os valores do limiar são provisórios. Para calibrar, anotar o sinal exibido no LCD e no CSV com a placa seca e depois com uma gota sobre as trilhas, e ajustar o limiar entre os dois valores. A gota permanece na placa até secar, e o estado MOLHADO se mantém durante esse tempo.

### Display LCD I2C

| LCD | ESP32 |
|---|---|
| VCC / GND | 5 V / GND |
| SDA | GPIO 21 |
| SCL | GPIO 22 |

Conferir os níveis dos sinais I2C e utilizar conversor quando necessário. O endereço padrão é `0x27`, definido em `LCD_ENDERECO`, no arquivo `saidas.cpp`; ajustar ao endereço real do módulo. Se o fundo acender sem texto, conferir o endereço, os fios e o contraste no potenciômetro do adaptador.

### Módulo microSD

| Módulo | ESP32 |
|---|---|
| VCC / GND | 5 V / GND, para módulo compatível |
| CS | GPIO 5 |
| SCK | GPIO 18 |
| MOSI | GPIO 23 |
| MISO | GPIO 19 |

Utilizar cartão FAT32 com backup. A alimentação de 5 V se refere ao módulo leitor adequado, não ao cartão avulso. Conferir a adaptação dos sinais SPI para o ESP32. Durante a preparação da montagem, inserir ou retirar o cartão com o equipamento desligado.

### LEDs

Cada LED possui resistor próprio. Ligar o GPIO ao resistor e ao ânodo; o cátodo vai ao GND:

```text
GPIO ── resistor ── ânodo (+) LED cátodo (−) ── GND
```

| LED | GPIO | Resistor |
|---|---:|---:|
| Verde | 33 | 220 Ω |
| Amarelo | 25 | 220 Ω |
| Vermelho | 26 | 220 Ω |
| Azul | 32 | 100 Ω |
| Branco | 4 | 220 Ω |

A tabela de estados e o significado do LED branco estão em [Funcionamento e sinalizações](../../../document/documentacao.md#3423-funcionamento-e-sinalizações).

## Preparar e gravar o firmware

1. Instalar na Arduino IDE o pacote de placas **ESP32** e a biblioteca **LiquidCrystal I2C**, de Frank de Brabander. `SD`, `SPI` e `Wire` acompanham o pacote ESP32.
2. Abrir [sketch/sketch.ino](sketch/sketch.ino). Manter os arquivos `.h` e `.cpp` na mesma pasta.
3. Selecionar a placa correspondente e a porta USB. O padrão do projeto é **ESP32 Dev Module**.
4. Escolher o perfil em `#define PERFIL` no [config.h](sketch/config.h), compilar e gravar. A troca de perfil exige nova compilação e gravação. Perfis implementados:

   | Perfil | Sensores | CSV no cartão | LED branco |
   |---|---|---|---|
   | `PERFIL_AGUA` | YF-S201 | `/telemetria_agua.csv` | Aceso fixo |
   | `PERFIL_VAZAMENTO` (padrão) | Vazamento | `/telemetria_vazamento.csv` | Piscando lento (1 s) |
   | `PERFIL_AGUA_VAZAMENTO` | YF-S201 e vazamento | Os dois arquivos | Piscando rápido (250 ms) |

   O LCD mostra uma tela por sensor. A troca de tela será feita pelo botão, ainda não implementado; até lá, o LCD mostra a tela do primeiro sensor do perfil.
5. Abrir o Monitor Serial em **115200 baud**. O ciclo está configurado para 10 s.

Com `arduino-cli` e as dependências instaladas, executar a partir desta pasta:

```sh
arduino-cli compile sketch
arduino-cli upload -p <PORTA> sketch
```

A configuração da placa está em [sketch.yaml](sketch/sketch.yaml).

## Conferência inicial e problemas comuns

Antes de passar água, conferir polaridade dos LEDs, alimentação, GND comum, fios de sinal e conexões hidráulicas. Na inicialização, observar a mensagem do LCD e acompanhar os diagnósticos na serial.

| Sintoma | Conferir |
|---|---|
| LCD iluminado, sem texto | Contraste, endereço I2C e SDA/SCL |
| `LCD=ERRO` | Alimentação, GND, fios e endereço do LCD |
| `SD=ERRO` | FAT32, cartão, alimentação e pinagem SPI |
| Sem pulsos com água passando | Alimentação do sensor, sinal, sentido do fluxo e ar na tubulação |
| Vazamento sempre SECO com a placa molhada | Alimentação do módulo, divisor, GPIO 34 e calibração do limiar |
| Vazamento oscilando entre SECO e MOLHADO | Fio solto no GPIO 34 e calibração do limiar |
| LED não acende | Polaridade, resistor, GPIO e contato na protoboard |

As explicações do ciclo de medição e da organização dos arquivos ficam na documentação principal. Os registros de execução dos testes também são mantidos nela.
