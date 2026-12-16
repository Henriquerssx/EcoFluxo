# Protótipo físico — Montagem e execução

Guia da bancada com ESP32, sensor YF-S201, sensor de vazamento, sensor de corrente SCT-013, sensor de tensão ZMPT101B, sensor ambiental AHT10, sensor de distância VL53L0X, sensor de vibração MPU-6050, medidor de vazão ultrassônico TUF-2000M, LCD 16×2 I2C, módulo microSD, cinco LEDs e botão de troca de tela e de configuração do Wi-Fi. O funcionamento, a modularização e os casos de teste estão na [seção 3.4.2 da documentação](../documentacao.md#342-protótipo-físico-do-projeto-offline-sprint-2).

## Materiais e conexões

| Material | Quantidade |
|---|---:|
| ESP32 com cabo USB de dados | 1 |
| Sensor YF-S201 | 1 |
| Sensor de nível de água e chuva (saída analógica) | 1 |
| Sensor de corrente não invasivo SCT-013 30A/1V | 1 |
| Conector jack de áudio P2 3,5 mm fêmea, 3 pinos | 1 |
| Módulo sensor de tensão ZMPT101B (transformador 2 mA : 2 mA e amplificador LM358) | 1 |
| Cabo com plugue de tomada para o primário do ZMPT101B | 1 |
| Sensor ambiental AHT10 | 1 |
| Sensor de distância a laser VL53L0X (I2C) | 1 |
| Acelerômetro MPU-6050 (módulo GY-521) | 1 |
| Medidor de vazão ultrassônico TUF-2000M com transdutores TM-1 e gel acoplante | 1 conjunto |
| Módulo conversor TTL para RS485 com controle automático de direção (XY-K485) | 1 |
| LCD 16×2 com adaptador I2C | 1 |
| Módulo leitor microSD e cartão FAT32 | 1 conjunto |
| LEDs verde, amarelo, vermelho, azul e branco | 1 de cada |
| Resistores de 220 Ω | 4 |
| Resistor de 100 Ω | 1 |
| Resistores de 10 kΩ | 7 |
| Resistor de 6,8 kΩ | 1 |
| Botão tátil (push button) | 1 |
| Buzzer | 1 |
| Capacitor de 100 nF | 1 |
| Capacitor eletrolítico de 10 µF | 1 |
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

| Pino do módulo | Ligação |
|---|---|
| + (VCC) | 3,3 V |
| − (GND) | GND comum |
| S (sinal) | GPIO 34 |

Alimentar o módulo pelo pino de 3,3 V, e não pelo de 5 V. O módulo aceita de 3 a 5 V, e, em 3,3 V, a tensão em S não ultrapassa o limite de entrada do ESP32, sem necessidade de adequação de nível. O GPIO 34 é somente entrada e não possui pull-up/pull-down interno.

O firmware lê o sinal a cada 10 s, em mV no pino, e classifica a placa como **SECO** ou **MOLHADO** por limiar com histerese (`LIMIAR_MOLHADO_MV` e `LIMIAR_SECO_MV`, em `sensor_vazamento.cpp`). Os valores do limiar (500 mV para molhado e 300 mV para voltar a seco) foram obtidos por medição da equipe na bancada, com a placa seca e com uma gota sobre as trilhas. Para conferir ou repetir a medição, anotar o sinal exibido no LCD e no CSV nessas duas condições. A gota permanece na placa até secar, e o estado MOLHADO se mantém durante esse tempo.

### Sensor de corrente SCT-013 30A/1V

O SCT-013 30A/1V é um transformador de corrente não invasivo com resistor de carga interno: entrega 1 V RMS para 30 A RMS. Ele deve abraçar um único condutor de uma carga controlada; abraçar o cabo inteiro (fase e neutro juntos) resulta em leitura próxima de zero.

O plugue do sensor entra em um jack P2 de 3 pinos. A ponta (tip) vai ao GPIO 39 (VN), e a manga vai a um divisor de tensão que desloca o sinal para o meio da faixa do conversor analógico-digital:

```text
3,3 V ── 10 kΩ ──┬── 6,8 kΩ ──┬── GND
                 │           │
                 │       10 µF (em paralelo com o 6,8 kΩ do GND)
                 │           │
          manga do jack     GND

ponta (tip) do jack ──────────────── GPIO 39 (VN)
```

| Componente | Ligação |
|---|---|
| Resistor de 10 kΩ | Do 3,3 V ao nó de bias |
| Resistor de 6,8 kΩ | Do nó de bias ao GND |
| Capacitor de 10 µF | Do nó de bias ao GND, com o polo negativo no GND |
| Manga do jack | Nó de bias (cerca de 1,34 V) |
| Ponta (tip) do jack | GPIO 39 (VN) |

O divisor deve ser ligado ao 3,3 V, e não ao 5 V. O GPIO 39 pertence ao ADC1, é somente entrada e não possui pull-up/pull-down interno.

O nível DC medido no nó de bias aparece na tela 4 da energia no LCD (primeiro número depois de `DC`, em mV) e deve ficar próximo de 1340 mV. A corrente é marcada como falha quando alguma amostra sai da faixa em que o conversor do ESP32 é confiável (150 mV a 2450 mV, segundo a documentação da Espressif), quando o nível DC sai de 1040 mV a 1640 mV ou quando a corrente passa de 30 A. Com o nível em cerca de 1,34 V, próximo ao meio da faixa confiável, a medição vai até cerca de 24 A RMS; acima disso, o período é marcado como falha.

### Sensor de tensão ZMPT101B

O módulo ZMPT101B mede a tensão da rede (127 V) por um transformador de tensão de 2 mA : 2 mA, que isola o primário do circuito do ESP32, seguido de um amplificador LM358 com ganho ajustável pelo trimpot da placa. **O borne do primário fica na tensão da rede:** montar e desmontar com a tomada desenergizada, conferir na placa o resistor em série com o primário, isolar o borne e não tocar na placa energizada. O GND do ESP32 não deve ser ligado à rede.

O LM358 não leva a saída até a alimentação: alimentado em 5 V, a saída fica centrada próximo ao meio da alimentação e pode passar da faixa confiável do conversor. Por isso, a saída passa por um divisor de 10 kΩ / 10 kΩ antes do GPIO 36:

```text
ZMPT101B VCC ─────────────────── 5 V (VIN)
ZMPT101B GND ─────────────────── GND
ZMPT101B OUT ── 10 kΩ ──┬── 10 kΩ ── GND
                        │
                     GPIO 36 (VP)

Borne do primário ── fase e neutro da rede (127 V)
```

| Componente | Ligação |
|---|---|
| VCC do módulo | 5 V (VIN) |
| GND do módulo | GND |
| Resistor de 10 kΩ | Da saída OUT ao GPIO 36 |
| Resistor de 10 kΩ | Do GPIO 36 ao GND |
| Borne do primário | Fase e neutro da rede, pelo cabo com plugue |

O GPIO 36 pertence ao ADC1, é somente entrada e não possui pull-up/pull-down interno. O nível DC no GPIO 36 aparece na tela 4 da energia no LCD (segundo número depois de `DC`, em mV); o valor medido na bancada foi de cerca de 1 V.

Ajuste do ganho: com a rede ligada, girar o trimpot até a linha 2 da tela 4 (`Pico mínimo-máximomV`) mostrar uma excursão de cerca de 400 mV para cada lado do nível DC, sem que os valores parem de crescer ao girar o trimpot (sinal de saturação do LM358). Depois de mexer no trimpot, a calibração da tensão deve ser refeita.

A tensão é marcada como falha quando alguma amostra sai de 150 mV a 2450 mV, quando o nível DC sai de 700 mV a 1600 mV ou quando a tensão passa de 250 V. Uma falha da tensão ou da corrente marca as quatro medições do período como `STATUS_SENSOR_FAULT`, e a energia desse período não entra no total.

### Medição de energia

O firmware amostra a corrente e a tensão de forma alternada por 10 ciclos da rede (60 Hz) a cada segundo e grava a cada 10 s, em `/telemetria_energia.csv`:

| `tipo_medicao` | Unidade | Coluna `pulsos` |
|---|---|---|
| `corrente_rms` | A | 0 |
| `tensao_rms` | V | 0 |
| `potencia_ativa` | W | 0 |
| `energia_acumulada` | Wh | Energia acumulada em décimos de Wh, usada para retomar o total após reinício |

A potência ativa é a média do produto instantâneo da tensão pela corrente, e a energia de cada período é a potência ativa multiplicada pela duração do período. Potência negativa indica o SCT-013 abraçando o condutor no sentido contrário: inverter o sensor ou trocar `SENTIDO_CORRENTE` para `-1.0f`. Potência negativa não desconta energia.

Telas do LCD:

| Tela | Linha 1 | Linha 2 |
|---|---|---|
| 1 | `Potencia` e contador `1/4` | Potência ativa (`156.2 W`), ou `SEM LEITURA` |
| 2 | `Tensao/Corr` e contador `2/4` | Tensão e corrente (`127.0 V 1.23 A`), ou `FALHA TENSAO`, `FALHA CORRENTE`, `FALHA TENS+CORR` ou `SEM LEITURA` |
| 3 | `Energia` e contador `3/4` | Energia acumulada (`12.3 Wh`) |
| 4 | Ajuste: nível DC da corrente e da tensão, em mV (`DC 1340/1000`) e contador `4/4` | Menor e maior amostra da tensão, em mV (`Pico 620-1380mV`) |

O contador ocupa as colunas 13 a 16 da linha 1 e indica a posição da tela entre as quatro telas da energia. A partir de 10 A, a corrente da tela 2 é exibida com uma casa decimal (`30.0 A`). As abreviações das telas de ajuste (`DC`, `Pico`) estão na etiqueta da frente da bancada ([`etiqueta-legenda-display.svg`](../../assets/manual/operacao/etiqueta-legenda-display.svg)).

Calibração, em `sensor_energia.cpp`:

1. Com o SCT-013 no jack e sem carga, anotar a corrente exibida e registrá-la em `RUIDO_RMS_A`, que é subtraída das leituras.
2. Com uma carga conhecida ou com um alicate amperímetro como referência, ajustar `FATOR_CALIBRACAO` pela razão entre a corrente de referência e a corrente exibida.
3. Com o primário do ZMPT101B desligado da rede, anotar a tensão exibida e registrá-la em `RUIDO_RMS_V`.
4. Com o primário ligado à rede e um multímetro na mesma tomada, ajustar `VOLTS_REDE_POR_VOLT_PINO` para o valor atual multiplicado pela razão entre a tensão do multímetro e a tensão exibida.
5. Com uma carga resistiva (por exemplo, um aquecedor ou uma lâmpada incandescente), conferir se a potência ativa é positiva e próxima do produto da tensão pela corrente.

### Display LCD I2C

| LCD | ESP32 |
|---|---|
| VCC / GND | 5 V / GND |
| SDA | GPIO 21 |
| SCL | GPIO 22 |

O adaptador I2C do LCD possui resistores de pull-up de cerca de 4,7 kΩ entre SDA/SCL e o próprio VCC, de modo que, alimentado em 5 V, ele eleva as linhas do barramento a 5 V, tensão acima do limite do ESP32. Utilizar conversor de nível quando disponível. Por esse motivo, o AHT10 não compartilha este barramento. O endereço padrão é `0x27`, definido em `LCD_ENDERECO`, no arquivo `saidas.cpp`; ajustar ao endereço real do módulo. Se o fundo acender sem texto, conferir o endereço, os fios e o contraste no potenciômetro do adaptador.

### Sensor ambiental AHT10

O AHT10 mede temperatura e umidade relativa e responde no endereço I2C fixo `0x38`. O firmware grava a cada 10 s, em `/telemetria_ambiente.csv`, a temperatura (`temperatura_ambiente`, em °C, unidade `C` no CSV) e a umidade relativa (`umidade_relativa`, em `%`). O LCD mostra a tela `Temp. e umidade`, com `24.3°C  55%` na segunda linha. O sensor usa o barramento I2C secundário `Wire1`, de 3,3 V, compartilhado com o VL53L0X e o MPU-6050 e separado do barramento do LCD.

| AHT10 | Ligação |
|---|---|
| VCC / GND | 3,3 V / GND (nunca 5 V) |
| SDA | GPIO 16 |
| SCL | GPIO 17 |

O firmware utiliza o segundo controlador I2C do ESP32 (`Wire1`) nos GPIO 16 e 17, livres no módulo ESP32-WROOM-32U. Em módulos ESP32-WROVER, esses pinos são ocupados pela PSRAM e devem ser substituídos em `sensor_ambiente.cpp`. Nenhum resistor adicional é ligado ao barramento do LCD.

Na inicialização, a serial informa o sensor e o endereço. A leitura é marcada como falha (`STATUS_SENSOR_FAULT`) quando o sensor não responde no I2C ou quando a temperatura ou a umidade saem da faixa de operação (−40 °C a 85 °C e 0 % a 100 %); nesse caso, o LCD exibe `SEM LEITURA` e o firmware tenta reconectar o sensor a cada período.

### Sensor de presença VL53L0X

O VL53L0X é um sensor de distância a laser (tempo de voo) que responde no endereço I2C fixo `0x29`. Ele é instalado atravessando uma passagem (porta ou corredor) e conta as passagens pelo feixe, sem câmera e sem identificar pessoas. Como um único sensor não distingue o sentido, o firmware grava passagens por período, e não entradas, saídas nem ocupação.

| VL53L0X | Ligação |
|---|---|
| VIN / GND | 3,3 V / GND |
| SDA | GPIO 16 |
| SCL | GPIO 17 |
| XSHUT e GPIO1 | Sem ligação |

O sensor compartilha o segundo barramento I2C (`Wire1`) de 3,3 V com o AHT10 e o MPU-6050. Os módulos ligam-se em paralelo aos mesmos GPIO 16 e 17, e o firmware coordena o acesso ao barramento. Em módulos ESP32-WROVER, esses pinos são ocupados pela PSRAM.

O firmware grava a cada 10 s, em `/telemetria_presenca.csv`, a medição `passagens` (unidade `un`). A contagem recomeça do zero a cada período, sem total acumulado. Uma passagem é contada quando algo fica a menos de 1000 mm do sensor por 2 leituras seguidas; a seguinte só é contada depois que o feixe fica livre (distância acima de 1100 mm ou nada no alcance) por 2 leituras seguidas. Uma pessoa parada no feixe conta uma vez, e pessoas muito juntas podem contar como uma. Os valores `LIMIAR_MM`, `HISTERESE_MM` e `AMOSTRAS_CONFIRMA` estão em `sensor_presenca.cpp`; ajustar `LIMIAR_MM` à distância até a parede ou o batente oposto da passagem.

O LCD mostra uma tela: a linha 1 traz as passagens do período (`Passagens 3`, ou `Passagens --` em falha) e a linha 2, a última distância lida (`Distancia 850mm`, ou `Distancia --` sem alvo ou em falha). A leitura é marcada como falha (`STATUS_SENSOR_FAULT`) quando o sensor não responde, quando há erro de leitura ou quando nenhuma leitura é concluída no período; nesse caso, os LEDs amarelo, vermelho e azul acendem em conjunto e o firmware tenta reconectar o sensor a cada segundo. Na inicialização, a serial informa `VL53L0X no endereco 0x29` ou a falha.

### Sensor de vibração MPU-6050 (GY-521)

| Pino do GY-521 | Ligação |
|---|---|
| VCC | 3,3 V |
| GND | GND comum |
| SDA | GPIO 16 (`Wire1`) |
| SCL | GPIO 17 (`Wire1`) |
| AD0 | GND (endereço I2C `0x68`) |
| INT, XDA e XCL | Sem ligação |

O módulo compartilha o barramento com o AHT10 (`0x38`) e o VL53L0X (`0x29`). Para a conferência inicial, abra o monitor serial e procure a mensagem `MPU-6050 (vibracao) no endereco 0x68`. Confira os valores RMS por eixo e a resultante em **g** no arquivo `/telemetria_vibracao.csv`, quando o microSD estiver disponível.

### Medidor de vazão ultrassônico TUF-2000M

&ensp;O TUF-2000M mede a vazão e o volume de água por tempo de trânsito, com dois transdutores TM-1 (DN50 a DN700) fixados na parede externa do tubo, sem corte da tubulação. O medidor se comunica por RS485 com o protocolo Modbus RTU, e o conversor XY-K485 adapta esse barramento à UART de 3,3 V do ESP32. O conversor alterna sozinho entre transmissão e recepção, sem pino DE/RE.

| Conversor XY-K485 | Ligação |
|---|---|
| VCC | 3,3 V |
| GND | GND comum (ESP32 e medidor) |
| TXD | GPIO 14 (RX da UART2) |
| RXD | GPIO 15 (TX da UART2) |
| A | A(+) do RS485 do medidor |
| B | B(−) do RS485 do medidor |

&ensp;Alimentar o conversor pelo pino de 3,3 V, e não pelo de 5 V, para que o sinal entregue ao GPIO 14 não ultrapasse o limite de entrada do ESP32. O GND comum entre o ESP32 e o medidor é necessário mesmo com o sinal diferencial; sem ele, a comunicação apresenta erros de CRC. O GPIO 15 é pino de *strapping* do ESP32: como saída ligada à entrada do conversor, permanece em nível alto na inicialização e não altera o boot. O ruído gerado no barramento durante o boot é descartado pelo medidor na verificação do CRC.

```text
ESP32 GPIO 14 (RX) ── TXD ┐               ┌── A(+) ── TUF-2000M
ESP32 GPIO 15 (TX) ── RXD ├── XY-K485 ────┤
3,3 V ─────────────── VCC │               └── B(−) ── TUF-2000M
GND ───────────────── GND ┘ ──────────────────── GND do medidor
```

**Instalação dos transdutores**

&ensp;Fixar os transdutores em um trecho reto de tubo cheio de água, com diâmetro dentro da faixa do TM-1, de preferência com pelo menos 10 diâmetros de tubo reto antes e 5 depois dos transdutores. Limpar a superfície do tubo e aplicar gel acoplante entre cada transdutor e o tubo. A distância entre os transdutores é a informada pelo medidor no menu M25, depois de configurados os parâmetros da tubulação.

**Configuração no medidor**

| Menu | Parâmetro | Valor |
|---|---|---|
| M11 | Diâmetro externo do tubo | Medido no tubo da bancada |
| M12 | Espessura da parede | Medida no tubo da bancada |
| M14 | Material do tubo | Conforme o tubo |
| M20 | Tipo de fluido | Água |
| M23 | Tipo de transdutor | TM-1 |
| M24 | Método de montagem | Conforme a fixação (V ou Z) |
| M25 | Espaçamento dos transdutores | Somente leitura: valor a usar na fixação |
| M46 | Endereço Modbus | 1 (`ENDERECO_TUF`) |
| M62 | Porta serial | 9600, 8N1 |
| M63 | Protocolo | MODBUS-RTU |
| M90 | Intensidade e qualidade do sinal | Somente leitura: conferência da instalação |

&ensp;O endereço e a velocidade da porta estão definidos em `sensor_ultrassom.cpp` (`ENDERECO_TUF` e `BAUD`) e devem coincidir com o M46 e o M62.

**Medições e telas**

&ensp;O firmware lê o medidor a cada 1 s e, a cada ciclo de 10 s, grava em `/telemetria_ultrassom.csv`, com `sensor_id` igual a `TUF-2000M`:

| `tipo_medicao` | Unidade | Conteúdo |
|---|---|---|
| `vazao_instantanea` | m3/h | Vazão instantânea |
| `velocidade_fluxo` | m/s | Velocidade da água no tubo |
| `qualidade_sinal` | 0-99 | Qualidade do sinal ultrassônico recebido |
| `volume_periodo` | m3 | Volume calculado pela vazão durante o ciclo |
| `volume_acumulado` | m3 | Soma do volume calculado desde a instalação |

&ensp;O volume acumulado fica gravado em mL na coluna `pulsos` do cartão microSD e é restaurado após cada reinício do ESP32, de modo que a contagem não recomeça do zero quando o dispositivo é desligado. O `volume_periodo` soma apenas as amostras válidas do ciclo: leituras com erro grave, sinal abaixo do mínimo ou vazão abaixo do corte de ruído, como com a água parada, não entram na soma.

| Tela | Linha 1 | Linha 2 |
|---|---|---|
| 1 | `Agua total` e contador `1/3` | Volume acumulado (`345.678 L`) |
| 2 | `Vazao` e contador `2/3` | Vazão em L/min (`20.57 L/min`), ou `SEM LEITURA` |
| 3 | Ajuste: qualidade do sinal (`Sinal 85`) e contador `3/3` | Código de erro do medidor (`Erro 0000`) ou `Sem Modbus` |

O volume do período e a velocidade do fluxo continuam indo para a plataforma; saíram só do display, para cada linha caber em 16 colunas com a unidade por extenso.

**Falhas**

&ensp;O ciclo é marcado como `STATUS_SENSOR_FAULT`, e o LCD exibe `SEM LEITURA`, nas seguintes situações:

| Situação | LEDs |
|---|---|
| Medidor sem resposta ao Modbus (prazo esgotado, CRC inválido, exceção ou resposta fora do formato) | Amarelo, vermelho e azul |
| Erro grave informado pelo medidor (sem sinal, tubo vazio, hardware ou memória) ou velocidade acima de 32 m/s | Vermelho |

&ensp;Sinal baixo, sinal de baixa qualidade ou ajuste de ganho do receptor geram apenas aviso na serial. Na inicialização, a serial exibe `TUF-2000M (Modbus, endereco 1): totalizador em m3, multiplicador N (nao usado no volume)` ou `!!! TUF-2000M nao respondeu`, seguido do motivo provável, e depois `TUF-2000M: volume pela vazao a cada 1000 ms`, com o corte de vazão e o sinal mínimo.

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

A tabela de estados e o significado do LED branco estão em [Funcionamento e sinalizações](../documentacao.md#3423-funcionamento-e-sinalizações). Com o portal de configuração do Wi-Fi aberto, o LED verde permanece aceso e o azul pisca a cada 0,5 s ([Configurar o Wi-Fi](#configurar-o-wi-fi)).

### Buzzer ativo

O buzzer ativo é ligado entre o `GPIO 13` e o `GND` (sinal contínuo em nível alto, sem necessidade de PWM):

| Buzzer | ESP32 |
|---|---|
| Positivo (`+` / sinal) | GPIO 13 |
| Negativo (`−`) | GND comum |

Na inicialização, o firmware mantém o `GPIO 13` em nível baixo (desligado). O acionamento ON/OFF ocorre via comando MQTT retido no tópico `{base}/comando/buzzer` (`{"comando":"buzzer","acao":"on","alerta_id":"<id>"}` para ligar e `{"comando":"buzzer","acao":"off"}` para desligar; `alerta_id` é opcional e o firmware também aceita `"ON"`/`"OFF"`, `"ligar"`/`"desligar"` e mensagens no tópico `{base}/comando`), com verificação de estado para evitar reacionar se já estiver ligado ou desligar novamente se já estiver desligado. Ao receber `on`, o buzzer toca continuamente por **5 segundos** e desliga automaticamente (sem bloquear o `loop()`, mantendo o LED de alerta aceso até a resolução; se chegar `off` antes dos 5 s, desliga imediatamente). A plataforma dispara automaticamente o comando `on` retido em alertas de severidade **Crítico** e `off` retido quando não restam alertas Críticos abertos para o dispositivo, garantindo sincronização após quedas de rede ou reinício do ESP32 sem re-tocar o mesmo alerta em reconexões.

&ensp;Nos avisos de cartão microSD, de falha de sensor e da gestão, a plataforma publica no mesmo tópico `{"comando":"buzzer","acao":"bipe","vezes":2}`, sem retenção. O buzzer toca então por **5 segundos** grupos de bipes curtos (100 ms ligado e 100 ms desligado), separados por pausas de 700 ms: 2 bipes por grupo em avisos de Atenção e 3 em avisos Críticos. O toque contínuo do alerta Crítico tem prioridade: com ele em curso, o aviso é ignorado.

&ensp;A cada mudança, o ESP32 publica em `{base}/evento/buzzer`, com retenção, o que o buzzer está tocando (`{"device_id":"esp32-bancada-01","modo":"continuo","uptime_s":1234}`, com `modo` igual a `continuo`, `aviso` ou `desligado`). O backend disponibiliza esse estado a clientes autenticados com perfil de gestor por meio do evento SSE `buzzer` na rota `/api/eventos`.

### Botão de troca de tela

Cada toque curto no botão passa o LCD para a tela seguinte e, após a última, retorna à primeira. Manter o botão pressionado por 10 s abre o portal de configuração do Wi-Fi, descrito em [Configurar o Wi-Fi](#configurar-o-wi-fi). O circuito utiliza dois resistores de 10 kΩ e um capacitor de 100 nF, que formam um filtro RC contra a trepidação do contato:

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

O firmware lê a tensão do pino pelo conversor analógico-digital e aplica dois limiares: o botão é considerado pressionado quando a tensão cai abaixo de 1500 mV e solto quando a tensão volta a superar 2200 mV. O toque curto é contado uma única vez, no momento em que o botão é solto. Quando o botão permanece pressionado por 10 s, o firmware abre ou fecha o portal do Wi-Fi no mesmo instante, e esse toque não troca a tela. Os limiares estão definidos em `botao.cpp`, e o tempo de 10 s, em `TEMPO_SEGURAR_PORTAL_MS` no `config.h`. As telas ficam disponíveis após o fechamento do primeiro período de medição; antes disso, o LCD mantém a tela de abertura.

## Preparar e gravar o firmware

1. Instalar na Arduino IDE o pacote de placas **ESP32** e as bibliotecas **LiquidCrystal I2C**, de Frank de Brabander, **Adafruit AHTX0**, com as dependências **Adafruit Unified Sensor**, **Adafruit BusIO** e **Adafruit SH110X** (esta última exigida pelo pacote), e **VL53L0X**, de Pololu (necessária nos perfis com o sensor de presença). `SD`, `SPI`, `Wire`, `WiFi`, `WebServer`, `DNSServer` e `Preferences` acompanham o pacote ESP32. O TUF-2000M não utiliza biblioteca: a leitura Modbus RTU fica em `sensor_ultrassom.cpp`.
2. Abrir [sketch/sketch.ino](../../src/firmware/prototipo-fisico/sketch/sketch.ino). Manter os arquivos `.h` e `.cpp` na mesma pasta.
3. Copiar o `segredos.example.h` para `segredos.h`, na mesma pasta, e preencher os valores: a rede Wi-Fi reserva (`WIFI_SSID` e `WIFI_SENHA`), a senha da rede do portal de configuração (`SENHA_AP_PORTAL`, de 8 a 63 caracteres) e os dados do broker, conforme a [seção 3.4.3.22 da documentação](../documentacao.md#34322-configuração-do-broker-e-do-cliente-de-testes). O `segredos.h` não é versionado no Git, e a compilação não prossegue sem ele.
4. Selecionar a placa correspondente e a porta USB. O padrão do projeto é **ESP32 Dev Module**.
5. Escolher o perfil em `#define PERFIL` no [config.h](../../src/firmware/prototipo-fisico/sketch/config.h), compilar e gravar. A troca de perfil exige nova compilação e gravação. Perfis implementados:

   | Perfil | Sensores | CSV no cartão | LED branco |
   |---|---|---|---|
   | `PERFIL_AGUA` | YF-S201 | `/telemetria_agua.csv` | Aceso fixo |
   | `PERFIL_ENERGIA` | SCT-013 e ZMPT101B | `/telemetria_energia.csv` | Aceso fixo |
   | `PERFIL_VAZAMENTO` | Vazamento | `/telemetria_vazamento.csv` | Aceso fixo |
   | `PERFIL_AGUA_VAZAMENTO` | YF-S201 e vazamento | Os dois arquivos | Aceso fixo |
   | `PERFIL_AMBIENTE` | AHT10 | `/telemetria_ambiente.csv` | Aceso fixo |
   | `PERFIL_PRESENCA` | VL53L0X | `/telemetria_presenca.csv` | Aceso fixo |
   | `PERFIL_VIBRACAO` | MPU-6050 | `/telemetria_vibracao.csv` | Aceso fixo |
   | `PERFIL_ULTRASSOM` | TUF-2000M | `/telemetria_ultrassom.csv` | Aceso fixo |
   | `PERFIL_DEV` (padrão) | SCT-013, ZMPT101B, vazamento, AHT10, VL53L0X, MPU-6050 e TUF-2000M | Seis arquivos: energia, vazamento, ambiente, presença, vibração e ultrassom | Piscando (1 s) |

   O `PERFIL_DEV` exige os sensores listados para esse perfil. Um módulo habilitado e ausente faz o sensor correspondente sinalizar falha. Para medir vazão com o YF-S201, selecione `PERFIL_AGUA` ou `PERFIL_AGUA_VAZAMENTO`. Para testar apenas o TUF-2000M, selecione `PERFIL_ULTRASSOM`.

   O LCD mostra as telas dos sensores do perfil (duas para o YF-S201, quatro para a energia (SCT-013 e ZMPT101B), uma para o vazamento, uma para o sensor ambiental, uma para a presença, três para a vibração e três para o medidor ultrassônico), seguidas das telas reservadas aos sensores ainda sem firmware. O botão de troca de tela alterna entre elas.
6. Abrir o Monitor Serial em **115200 baud**. O ciclo está configurado para 10 s.

Com `arduino-cli` e as dependências instaladas, executar a partir desta pasta:

```sh
arduino-cli compile sketch
arduino-cli upload -p <PORTA> sketch
```

A configuração da placa está em [sketch.yaml](../../src/firmware/prototipo-fisico/sketch/sketch.yaml).

## Configurar o Wi-Fi

O ESP32 conecta-se apenas a redes de 2,4 GHz protegidas por nome e senha. A rede é escolhida pelo celular, sem nova compilação, por meio do portal de configuração:

1. Manter o botão pressionado por 10 s. O LCD passa a exibir `Wi-Fi EcoFluxo` e `4.3.2.1`, o LED verde permanece aceso e o azul pisca.
2. No celular, conectar-se à rede `EcoFluxo`, com a senha definida em `SENHA_AP_PORTAL` no `segredos.h`.
3. A página de configuração abre automaticamente. Caso não abra, acessar `http://4.3.2.1` no navegador.
4. Escolher a rede na lista **Rede** ou digitar o nome dela em **Ou digite o nome da rede**, informar a senha e tocar em **Testar e salvar**. A senha fica vazia apenas em redes abertas. O botão **Procurar redes de novo** atualiza a lista. A lista só mostra redes de 2,4 GHz e marca como não suportadas as corporativas (WPA2-Enterprise) e as de segurança antiga (WEP/WPA).
5. O ESP32 testa a rede antes de salvar, e a página mostra as etapas **Rede Wi-Fi → Endereço IP → Plataforma**. Se uma falhar, a página indica qual e por quê, e permite tentar de novo sem reiniciar; a rede salva não muda.
6. Com as três etapas aprovadas, a página mostra **Conectado e salvo**, e a rede `EcoFluxo` sai do ar em cerca de 8 s, com o ESP32 já conectado à rede escolhida. O Monitor Serial exibe `Portal: rede <nome> testada e salva`.

Sem uma rede salva, o portal fecha sozinho após 5 min, e o ESP32 volta a usar a rede anterior. Manter o botão pressionado por mais 10 s também fecha o portal. Enquanto o portal está aberto, a medição, a gravação no cartão e o LCD continuam em funcionamento, e os ciclos desse intervalo ficam gravados no cartão e são enviados à plataforma quando a conexão com o broker for restabelecida ([Envio dos dados à plataforma](#envio-dos-dados-à-plataforma)).

A rede salva pelo portal fica gravada na memória não volátil do ESP32 (NVS) e é mantida após reinícios e após nova gravação do firmware, desde que a opção de apagar toda a flash antes da gravação esteja desativada na Arduino IDE. Enquanto nenhuma rede tiver sido salva pelo portal, o ESP32 usa a rede reserva definida no `segredos.h`.

## Envio dos dados à plataforma

&ensp;O cartão microSD é a origem dos dados enviados à plataforma. Cada ciclo é gravado primeiro no CSV do sensor, e o firmware lê as linhas do cartão e as publica no broker com QoS 1. Uma linha só é considerada enviada depois da confirmação do broker (PUBACK). Sem a confirmação em 15 s (`ENVIO_PRAZO_PUBACK_MS`), ou após uma queda da conexão, o envio retorna à última linha confirmada e a reenvia. As linhas saem em ordem de `amostra`, entre todos os sensores, com até 8 mensagens aguardando confirmação ao mesmo tempo (`ENVIO_JANELA`).

&ensp;Com os dados em dia, cada linha é publicada em `{base}/telemetria`. Quando um sensor acumula mais de 32 linhas pendentes (`ENVIO_LOTE_MIN`), por exemplo após um período sem rede, as linhas desse sensor são agrupadas em mensagens de até 2 KB em `{base}/telemetria/lote`, com até 4 lotes aguardando confirmação (`ENVIO_JANELA_LOTE`). Ao alcançar o fim do backlog, o envio volta ao tópico de mensagens individuais. Os valores ficam no `config.h`.

&ensp;A base dos tópicos é `jll/{propriedade}/{ativo}`, definida por `MQTT_PROPRIEDADE` e `MQTT_ATIVO` no `config.h`. O usuário do ESP32 e o usuário do backend no broker precisam de permissão para os tópicos abaixo:

| Tópico | Direção | Conteúdo |
|---|---|---|
| `{base}/telemetria` | ESP32 para plataforma | Uma linha do CSV por mensagem |
| `{base}/telemetria/lote` | ESP32 para plataforma | Várias linhas de um mesmo sensor por mensagem |
| `{base}/sync/pedido` | ESP32 para plataforma | Pedido de sincronização, com `device_id` e `boot_id` |
| `{base}/sync/resposta` | Plataforma para ESP32 | Último `boot_id` e, por sensor, a última `amostra` gravada e até 5 intervalos ausentes |
| `{base}/evento/sd` | ESP32 para plataforma | Estado do cartão microSD, publicado com retenção |
| `{base}/evento/buzzer` | ESP32 para plataforma | Modo atual do buzzer (`continuo`, `aviso` ou `desligado`), publicado com retenção |

&ensp;O backend só aceita `sync/pedido`, `telemetria`, `telemetria/lote`, `evento/sd` e `evento/buzzer` de um `device_id` vindos do tópico do próprio dispositivo, cadastrado em `devices.topico_mqtt` (bancada: `jll/predio-01/bancada-01`). Ao trocar `MQTT_PROPRIEDADE` ou `MQTT_ATIVO`, atualize também o cadastro.

### Sincronização com a plataforma

&ensp;A cada conexão com o broker, o ESP32 publica um pedido em `{base}/sync/pedido` e o repete a cada 30 s (`SYNC_REPETE_MS`) até receber a resposta. A plataforma responde em `{base}/sync/resposta` com a última `amostra` gravada no banco para cada sensor e com até 5 intervalos ausentes nas últimas 17.280 amostras (48 h com ciclo de 10 s). O ESP32 localiza essas linhas no cartão, reenvia os intervalos ausentes e continua a partir da amostra seguinte à última gravada no banco. Ao alcançar o fim dos arquivos, um novo pedido confere se ainda falta alguma linha. Intervalos que não existem no cartão são ignorados até a próxima conexão. Sem nada a enviar, a serial exibe `Envio: em dia com a plataforma`.

&ensp;Com o envio em dia, o ESP32 repete a conferência a cada 10 minutos (`SYNC_PERIODICO_MS`). Se o backend perdeu linhas já confirmadas pelo broker, por exemplo ao reiniciar com leituras na fila, a resposta traz o intervalo que falta e o envio volta a buscá-lo no cartão.

&ensp;Após uma queda da conexão sem reinício do ESP32, ou após um reinício sem corte de energia, o envio retoma a partir da posição guardada na memória (`Envio: retomando do cursor guardado`) enquanto aguarda a resposta. Após um corte de energia, essa posição não é mantida, e o envio do backlog aguarda a resposta da plataforma (`Envio: sem cursor guardado, aguardando a sincronizacao`). Nesse intervalo, a serial exibe `pendente=?`.

### Hora das leituras gravadas sem hora

&ensp;Sem sincronização NTP, o ciclo é gravado com `timestamp_coleta` vazio e `hora_valida = 0`. Ao enviar uma linha do boot atual depois de obter a hora, o firmware calcula a hora da coleta a partir do `uptime_s` da linha. Linhas de boots anteriores são enviadas sem hora, e a plataforma registra provisoriamente a hora de chegada até reconstruí-la.

&ensp;Para a reconstrução, a primeira gravação de cada boot em cada CSV começa com uma linha `motivo_reinicio`, com unidade `cod` e, no valor, o código do motivo do reinício informado pelo ESP32. Essa linha não é uma medição e não aparece nos painéis. Quando um boot posterior obtém a hora, a plataforma posiciona os boots anteriores sem hora:

| Motivo do reinício entre os boots | Posicionamento | Origem da hora |
|---|---|---|
| Software, falha do programa ou watchdog (códigos 3 a 7) | Boot encadeado ao vizinho, sem intervalo desligado | `reconstruida`, com erro inferior a um ciclo |
| Energia ligada, queda de tensão, pino EN ou desconhecido | Boot posicionado logo após o fim do último boot com hora, sem ultrapassar o início do boot seguinte | `estimada` |

&ensp;Cada leitura registra a origem da hora (`dispositivo`, `reconstruida`, `estimada` ou `recepcao`; as gravadas antes da migração do banco ficam como `legado`), o que permite distinguir a hora medida da hora estimada nas análises.

### Cartão vazio ou de outro dispositivo

&ensp;Quando o cartão não contém linhas do dispositivo, a numeração de `amostra` e de `boot_id` é definida pela plataforma, para não repetir números já gravados no banco. Até a resposta da sincronização, os ciclos são gravados em arquivos provisórios (`/prov_{arquivo}.csv`) e não são enviados. Com a resposta, a serial exibe `Numeracao pela plataforma: boot_id=..., proxima amostra ...` e `Cartao vazio: copiando o provisorio para o CSV definitivo, renumerado`. As linhas são copiadas para o CSV definitivo com a numeração da plataforma, o provisório é apagado e a serial exibe `Copia do provisorio concluida`. Um corte de energia durante a cópia reinicia a cópia no boot seguinte, sem perda de linhas. Antes de apagar os provisórios, o firmware grava a marca `/copia_ok`: se a energia cair enquanto eles são apagados, o boot seguinte só termina de apagá-los, sem refazer a cópia, e o CSV definitivo fica intacto.

&ensp;Arquivos de outro dispositivo ou com conteúdo ilegível são preservados com o nome `/antigo_{arquivo}.csv`, e a serial exibe `Cartao com dados de outro dispositivo: preservados em ...`. Esses arquivos não são enviados nem apagados pelo firmware.

### Falha do cartão

&ensp;Com o cartão ausente, sem gravação ou com gravação incompleta, cada ciclo é publicado diretamente da memória em `{base}/telemetria`, sem reenvio em caso de perda. Os ciclos desse intervalo não são gravados no cartão quando ele volta a funcionar. Se o cartão não foi lido desde o início e a plataforma ainda não respondeu à sincronização, nada é publicado (`MQTT=SEM_NUMERACAO`), pois a numeração do dispositivo ainda não está definida.

&ensp;Cada mudança no estado do cartão é publicada em `{base}/evento/sd`, com retenção. Se o broker estiver fora no momento da mudança, a publicação ocorre na conexão seguinte. A falha abre um aviso de nível Atenção na categoria Comunicação da plataforma, resolvido quando o cartão volta a funcionar (`"estado":"ok"`).

| Motivo | Situação |
|---|---|
| `ausente` | Cartão não detectado |
| `abrir` | Erro ao criar ou abrir um arquivo |
| `incompleto` | Gravação incompleta no último ciclo |
| `degradado` | Cartão desativado após ciclo de reinícios por watchdog |

### Indicações na serial

&ensp;Ao fim de cada ciclo, a serial exibe o estado do envio:

| Indicação | Significado |
|---|---|
| `pendente=N` | Cartão em funcionamento; estimativa de linhas gravadas e ainda sem confirmação do broker |
| `pendente=?` | Cartão em funcionamento; envio aguardando a resposta da sincronização |
| `MQTT=x/y` | Cartão em falha; mensagens entregues ao cliente MQTT neste ciclo / medições do ciclo |
| `MQTT=OFF` | Cartão em falha e broker desconectado; o ciclo não é enviado |
| `MQTT=SEM_NUMERACAO` | Cartão em falha e numeração ainda não definida; o ciclo não é enviado |

## Conferência inicial e problemas comuns

Antes de passar água, conferir polaridade dos LEDs, alimentação, GND comum, fios de sinal e conexões hidráulicas. Na inicialização, observar a mensagem do LCD e acompanhar os diagnósticos na serial.

| Sintoma | Conferir |
|---|---|
| LCD iluminado, sem texto | Contraste, endereço I2C e SDA/SCL |
| `LCD=ERRO` | Alimentação, GND, fios e endereço do LCD |
| `SD=ERRO` | FAT32, cartão, alimentação e pinagem SPI |
| Sem pulsos com água passando | Alimentação do sensor, sinal, sentido do fluxo e ar na tubulação |
| Vazamento sempre SECO com a placa molhada | Alimentação do módulo no 3,3 V, GPIO 34 e calibração do limiar |
| Vazamento oscilando entre SECO e MOLHADO | Fio solto no GPIO 34 e calibração do limiar |
| `Vazamento` / `FALHA SENSOR` no LCD | Fio solto no GPIO 34 (sinal instável) ou sinal em curto com a alimentação |
| LEDs verde e vermelho com `Cartao desligado` | Ciclo de reinícios por watchdog: conferir o cartão e a serial, e reiniciar pelo EN |
| `FALHA CORRENTE` com o primeiro valor de `DC` (tela 4) longe de 1340 mV | Divisor ligado ao 3,3 V, resistores, capacitor e manga do jack |
| Corrente próxima de zero com carga ligada | Sensor abraçando um único condutor, plugue encaixado e ponta do jack no GPIO 39 |
| Corrente diferente de zero sem carga | Plugue do sensor no jack e calibração de `RUIDO_RMS_A` |
| `FALHA TENSAO` com o segundo valor de `DC` (tela 4) longe de 1000 mV | Alimentação do ZMPT101B no 5 V, GND comum, divisor e fio no GPIO 36 |
| Tensão próxima de zero com a rede ligada | Plugue na tomada, borne do primário e trimpot no mínimo |
| Tensão que não acompanha o multímetro | Saturação do LM358: reduzir o ganho no trimpot e recalibrar |
| Potência ativa negativa | Sentido do SCT-013 no condutor ou `SENTIDO_CORRENTE` |
| Ambiente sempre `SEM LEITURA` | Alimentação da placa no 3,3 V, SDA no GPIO 16, SCL no GPIO 17 e pinos soldados na placa |
| Presença sempre `Passagens --` e LEDs amarelo, vermelho e azul acesos | VL53L0X montado (obrigatório no `PERFIL_DEV`), alimentação no 3,3 V, SDA no GPIO 16 e SCL no GPIO 17 |
| `TUF-2000M nao respondeu` ou `Sem Modbus` no LCD | Medidor ligado, TXD do conversor no GPIO 14 e RXD no GPIO 15, fios A e B não invertidos, GND comum, endereço no M46, 9600 8N1 no M62 e Modbus RTU no M63 |
| `CRC invalido` na serial | GND comum entre o ESP32 e o medidor, emendas dos fios A e B e configuração 9600 8N1 no M62 |
| `excecao do medidor` na serial | Protocolo Modbus RTU no M63 |
| Ultrassom com `SEM LEITURA` e LED vermelho, com o Modbus respondendo | Código de erro na terceira tela do medidor no LCD (`Erro`): tubo sem água, transdutores sem gel ou fora do espaçamento do M25 |
| `AVISO: TUF-2000M com sinal baixo/ruim` | Gel acoplante, alinhamento e espaçamento dos transdutores (M25) e qualidade do sinal no M90 |
| LED não acende | Polaridade, resistor, GPIO e contato na protoboard |
| Botão não troca a tela | Fechamento do primeiro período, ligação do R1 ao 3,3 V, GPIO 35 e posição do capacitor |
| Um acionamento avança mais de uma tela | Valor do capacitor e ligação do R2 entre o botão e o GPIO 35 |
| Segurar o botão não abre o portal | Botão mantido pressionado, sem soltar, por 10 s, ligação do R1 ao 3,3 V e GPIO 35 |
| Celular conectado à rede `EcoFluxo` sem abrir a página | Acessar `http://4.3.2.1` no navegador |
| LED amarelo aceso após salvar a rede | Senha da rede, rede de 2,4 GHz e alcance do sinal; abrir o portal novamente para corrigir |
| `pendente=?` permanente com o broker conectado | Backend em execução e permissão do usuário do ESP32 para assinar `{base}/sync/resposta` |
| `pendente=N` sem diminuir | Conexão com o broker e permissão para publicar em `{base}/telemetria` e `{base}/telemetria/lote` |
| `PUBACK fora do prazo` repetido na serial | Sinal do Wi-Fi e disponibilidade do broker |
| `MQTT=SEM_NUMERACAO` | Cartão inserido e lido; após a primeira resposta da sincronização, os ciclos voltam a ser publicados |
| Arquivo `/antigo_*.csv` no cartão | Cartão vindo de outro dispositivo; copiar os arquivos antes de reutilizar o cartão |

As explicações do ciclo de medição e da organização dos arquivos ficam na documentação principal. Os registros de execução dos testes também são mantidos nela.

