# Protótipo físico — Montagem e execução

Guia da bancada com ESP32, sensor YF-S201, sensor de vazamento, sensor de corrente SCT-013, LCD 16×2 I2C, módulo microSD, cinco LEDs e botão de troca de tela. O funcionamento, a modularização e os casos de teste estão na [seção 3.4.2 da documentação](../../../document/documentacao.md#342-protótipo-físico-do-projeto-offline-sprint-2).

## Materiais e conexões

| Material | Quantidade |
|---|---:|
| ESP32 com cabo USB de dados | 1 |
| Sensor YF-S201 | 1 |
| Sensor de nível de água e chuva (saída analógica), com divisor de tensão no sinal | 1 |
| Sensor de corrente não invasivo SCT-013 30A/1V | 1 |
| Conector jack de áudio P2 3,5 mm fêmea, 3 pinos | 1 |
| LCD 16×2 com adaptador I2C | 1 |
| Módulo leitor microSD e cartão FAT32 | 1 conjunto |
| LEDs verde, amarelo, vermelho, azul e branco | 1 de cada |
| Resistores de 220 Ω | 4 |
| Resistor de 100 Ω | 1 |
| Resistores de 10 kΩ | 5 |
| Resistor de 6,8 kΩ | 1 |
| Botão táctil (push button) | 1 |
| Capacitor de 100 nF | 1 |
| Capacitor eletrolítico de 10 µF | 1 |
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

### Sensor de corrente SCT-013 30A/1V

O SCT-013 30A/1V é um transformador de corrente não invasivo com resistor de carga interno: entrega 1 V RMS para 30 A RMS. Ele deve abraçar um único condutor de uma carga controlada; abraçar o cabo inteiro (fase e neutro juntos) resulta em leitura próxima de zero. O protótipo não deve ser ligado diretamente à rede elétrica.

O plugue do sensor entra em um jack P2 de 3 pinos. A ponta (tip) vai ao GPIO 14, e a manga vai a um divisor de tensão que desloca o sinal para o meio da faixa do conversor analógico-digital:

```text
3,3 V ── 10 kΩ ──┬── 6,8 kΩ ──┬── GND
                 │           │
                 │       10 µF (em paralelo com o 6,8 kΩ do GND)
                 │           │
          manga do jack     GND

ponta (tip) do jack ──────────────── GPIO 14
```

| Componente | Ligação |
|---|---|
| Resistor de 10 kΩ | Do 3,3 V ao nó de bias |
| Resistor de 6,8 kΩ | Do nó de bias ao GND |
| Capacitor de 10 µF | Do nó de bias ao GND, com o polo negativo no GND |
| Manga do jack | Nó de bias (cerca de 1,34 V) |
| Ponta (tip) do jack | GPIO 14 |

O divisor deve ser ligado ao 3,3 V, e não ao 5 V. O GPIO 14 pertence ao ADC2, que pode ser usado porque o dispositivo não utiliza Wi-Fi.

O firmware amostra o sinal por 10 ciclos da rede (60 Hz) a cada segundo e grava a cada 10 s a corrente eficaz (`corrente_rms`, em A) em `/telemetria_energia.csv`. O LCD mostra a corrente na linha 1 e, na linha 2, o nível DC medido no nó de bias (`DC:` em mV), que deve ficar próximo de 1340 mV.

A leitura é marcada como falha (`STATUS_SENSOR_FAULT`) quando alguma amostra sai da faixa em que o conversor do ESP32 é confiável (150 mV a 2450 mV, segundo a documentação da Espressif), quando o nível DC sai de 1040 mV a 1640 mV ou quando a corrente passa de 30 A. Com o nível em cerca de 1,34 V, próximo ao meio da faixa confiável, a medição vai até cerca de 24 A RMS; acima disso, o período é marcado como falha.

Calibração, em `sensor_energia.cpp`:

1. Com o sensor no jack e sem carga, anotar a corrente exibida e registrá-la em `RUIDO_RMS_A`, que é subtraída das leituras.
2. Com uma carga conhecida ou com um alicate amperímetro como referência, ajustar `FATOR_CALIBRACAO` pela razão entre a corrente de referência e a corrente exibida.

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

### Botão de troca de tela

Cada acionamento do botão passa o LCD para a tela seguinte e, após a última, retorna à primeira. O circuito utiliza dois resistores de 10 kΩ e um capacitor de 100 nF, que formam um filtro RC contra a trepidação do contato:

```text
3,3 V ── R1 10 kΩ ──┬── R2 10 kΩ ──┬── GPIO 35
                    │              │
                  botão         C 100 nF
                    │              │
                   GND            GND
```

| Componente | Ligação |
|---|---|
| R1 (10 kΩ) | Do 3,3 V ao nó entre o botão e o R2 |
| Botão | Do nó entre R1 e R2 ao GND |
| R2 (10 kΩ) | Do nó entre R1 e R2 ao GPIO 35 |
| C (100 nF) | Do GPIO 35 ao GND |

O R1 deve ser ligado ao pino de 3,3 V, e não ao de 5 V, pois o GPIO 35 não tolera tensão acima de 3,3 V. Com o botão solto, o pino permanece em 3,3 V; com o botão pressionado, o capacitor descarrega pelo R2 e o pino vai a 0 V. As constantes de tempo são de 2 ms na subida, (R1 + R2) × C, e de 1 ms na descida, R2 × C.

O firmware lê a tensão do pino pelo conversor analógico-digital e aplica dois limiares: o acionamento é contado quando a tensão cai abaixo de 1500 mV, e um novo acionamento só é aceito depois que a tensão volta a superar 2200 mV. Manter o botão pressionado conta um único acionamento. Os limiares estão definidos em `botao.cpp`. As telas ficam disponíveis após o fechamento do primeiro período de medição; antes disso, o LCD mantém a tela de abertura.

## Preparar e gravar o firmware

1. Instalar na Arduino IDE o pacote de placas **ESP32** e a biblioteca **LiquidCrystal I2C**, de Frank de Brabander. `SD`, `SPI` e `Wire` acompanham o pacote ESP32.
2. Abrir [sketch/sketch.ino](sketch/sketch.ino). Manter os arquivos `.h` e `.cpp` na mesma pasta.
3. Selecionar a placa correspondente e a porta USB. O padrão do projeto é **ESP32 Dev Module**.
4. Escolher o perfil em `#define PERFIL` no [config.h](sketch/config.h), compilar e gravar. A troca de perfil exige nova compilação e gravação. Perfis implementados:

   | Perfil | Sensores | CSV no cartão | LED branco |
   |---|---|---|---|
   | `PERFIL_AGUA` | YF-S201 | `/telemetria_agua.csv` | Aceso fixo |
   | `PERFIL_ENERGIA` (padrão) | SCT-013 | `/telemetria_energia.csv` | Apagado |
   | `PERFIL_VAZAMENTO` | Vazamento | `/telemetria_vazamento.csv` | Piscando lento (1 s) |
   | `PERFIL_AGUA_VAZAMENTO` | YF-S201 e vazamento | Os dois arquivos | Piscando rápido (250 ms) |
   | `PERFIL_DEV` | YF-S201, SCT-013 e vazamento | Os três arquivos | Piscando lento (1 s) |

   O LCD mostra as telas dos sensores do perfil (duas para o YF-S201, uma para o SCT-013 e uma para o vazamento), seguidas das telas reservadas aos sensores ainda sem firmware. O botão de troca de tela alterna entre elas.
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
| Corrente sempre `SEM LEITURA` com `DC:` longe de 1340 mV | Divisor ligado ao 3,3 V, resistores, capacitor e manga do jack |
| Corrente próxima de zero com carga ligada | Sensor abraçando um único condutor, plugue encaixado e ponta do jack no GPIO 14 |
| Corrente diferente de zero sem carga | Plugue do sensor no jack e calibração de `RUIDO_RMS_A` |
| LED não acende | Polaridade, resistor, GPIO e contato na protoboard |
| Botão não troca a tela | Fechamento do primeiro período, ligação do R1 ao 3,3 V, GPIO 35 e posição do capacitor |
| Um acionamento avança mais de uma tela | Valor do capacitor e ligação do R2 entre o botão e o GPIO 35 |

As explicações do ciclo de medição e da organização dos arquivos ficam na documentação principal. Os registros de execução dos testes também são mantidos nela.
