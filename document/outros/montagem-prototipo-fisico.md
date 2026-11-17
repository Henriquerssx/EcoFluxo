# Protótipo físico — Montagem e execução

Guia da bancada com ESP32, sensor YF-S201, LCD 16×2 I2C, módulo microSD, cinco LEDs e botão de troca de tela. O funcionamento, a modularização e os casos de teste estão na [seção 3.4.2 da documentação](../documentacao.md#342-protótipo-físico-do-projeto-offline-sprint-2).

## Materiais e conexões

| Material | Quantidade |
|---|---:|
| ESP32 com cabo USB de dados | 1 |
| Sensor YF-S201 | 1 |
| Módulo sensor de nível de água (sensor de vazamento, pinos S, + e −) | 1 |
| LCD 16×2 com adaptador I2C | 1 |
| Módulo leitor microSD e cartão FAT32 | 1 conjunto |
| LEDs verde, amarelo, vermelho, azul e branco | 1 de cada |
| Resistores de 220 Ω | 4 |
| Resistor de 100 Ω | 1 |
| Resistores de 10 kΩ | 4 |
| Botão táctil (push button) | 1 |
| Capacitor de 100 nF | 1 |
| Protoboard e jumpers | 1 conjunto |
| Mangueiras ou tubulação e conexões compatíveis | Conforme a bancada |

### Alimentação e organização

Montar com todas as fontes desconectadas. A placa recebe alimentação pelo USB; o YF-S201, o LCD e o módulo SD utilizam 5 V, e o sensor de vazamento utiliza 3,3 V na montagem descrita. Conferir a função do pino 5 V/VIN da placa e a alimentação aceita pelos módulos reais.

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

### Sensor de vazamento

| Pino | Ligação |
|---|---|
| + | 3,3 V |
| − | GND comum |
| S | GPIO 34 |

O GPIO 34 funciona apenas como entrada e pertence ao ADC1, que continua disponível com o Wi-Fi ativo. O pino S fornece uma tensão analógica que aumenta conforme a área molhada das trilhas.

Alimentar o módulo pelo pino de 3,3 V, e não pelo de 5 V. O módulo aceita de 3 a 5 V, e, em 3,3 V, a tensão em S não ultrapassa o limite de entrada do ESP32, sem necessidade de adequação de nível.

Posicionar a placa sensora no ponto mais baixo junto ao equipamento, com as trilhas voltadas para cima, e manter o módulo e os fios longe da água.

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

A tabela de estados e o significado do LED branco estão em [Funcionamento e sinalizações](../documentacao.md#3423-funcionamento-e-sinalizações).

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
2. Abrir [sketch/sketch.ino](../../src/firmware/prototipo-fisico/sketch/sketch.ino). Manter os arquivos `.h` e `.cpp` na mesma pasta.
3. Selecionar a placa correspondente e a porta USB. O padrão do projeto é **ESP32 Dev Module**.
4. Confirmar `#define PERFIL PERFIL_AGUA` em [config.h](../../src/firmware/prototipo-fisico/sketch/config.h), compilar e gravar. Somente o perfil de água está implementado; a troca de perfil exige nova compilação e gravação.
5. Abrir o Monitor Serial em **115200 baud**. O ciclo está configurado para 10 s.

Com `arduino-cli` e as dependências instaladas, executar a partir desta pasta:

```sh
arduino-cli compile sketch
arduino-cli upload -p <PORTA> sketch
```

A configuração da placa está em [sketch.yaml](../../src/firmware/prototipo-fisico/sketch/sketch.yaml).

## Conferência inicial e problemas comuns

Antes de passar água, conferir polaridade dos LEDs, alimentação, GND comum, fios de sinal e conexões hidráulicas. Na inicialização, observar a mensagem do LCD e acompanhar os diagnósticos na serial.

| Sintoma | Conferir |
|---|---|
| LCD iluminado, sem texto | Contraste, endereço I2C e SDA/SCL |
| `LCD=ERRO` | Alimentação, GND, fios e endereço do LCD |
| `SD=ERRO` | FAT32, cartão, alimentação e pinagem SPI |
| Sem pulsos com água passando | Alimentação do sensor, sinal, sentido do fluxo e ar na tubulação |
| LED não acende | Polaridade, resistor, GPIO e contato na protoboard |
| Botão não troca a tela | Fechamento do primeiro período, ligação do R1 ao 3,3 V, GPIO 35 e posição do capacitor |
| Um acionamento avança mais de uma tela | Valor do capacitor e ligação do R2 entre o botão e o GPIO 35 |

As explicações do ciclo de medição e da organização dos arquivos ficam na documentação principal. Os registros de execução dos testes também são mantidos nela.
