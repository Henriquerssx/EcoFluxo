# Protótipo físico: medidor de água com ESP32 e sensor YF-S201

Firmware do protótipo de bancada (ESP32 com os sensores reais listados no BOM, seção 3.1.7 da [documentação](../../../document/documentacao.md)).

A pasta será preenchida a partir da sprint 2, acompanhando as seções 3.4.2 (protótipo físico offline), 3.4.3 (MQTT e I2C), 3.4.4 (protótipo físico online) e 3.4.5 (protótipo final).

&ensp;Este documento descreve o protótipo físico de medição de consumo de água do projeto. O protótipo mede o volume de água que passa por um sensor de fluxo e, a cada 10 segundos, exibe o consumo do período, o volume acumulado e o status da leitura em um display LCD, além de gravar essas medições em um arquivo CSV no cartão microSD. O limite de consumo e os alertas não são calculados no dispositivo: ficam a cargo da plataforma. O microcontrolador utilizado é o ESP32.

&ensp;As divergências entre este protótipo e o documento principal, bem como as decisões ainda abertas, estão registradas em [contexto/pendencias-prototipo-fisico.md](../../../contexto/pendencias-prototipo-fisico.md).

## 1. Materiais

| Item | Quantidade |
|---|---|
| ESP32 (placa de desenvolvimento, com cabo USB) | 1 |
| Sensor de fluxo de água YF-S201 (possui resistor R1 de 10 kΩ interno) | 1 |
| Resistor de 10 kΩ (dois, ligados em série, formam o R2 de 20 kΩ) | 2 |
| Resistor de 220 Ω (R3, associado ao LED) | 1 |
| LED vermelho | 1 |
| Display LCD 16x2 com adaptador I2C (endereço 0x27, alternativa 0x3F) | 1 |
| Módulo leitor de cartão microSD (SPI) | 1 |
| Cartão microSD formatado em FAT32 | 1 |
| Protoboard e fios | 1 conjunto |

&ensp;O módulo microSD ainda não consta no BOM da documentação principal (ver pendências).

## 2. Esquema de ligação

```
 YF-S201                                       ESP32
 ┌──────────────────┐
 │ Vermelho (5 V) ──┼───────────────────────── 5V (VIN)
 │      │           │
 │   [R1 10kΩ]      │   (resistor INTERNO do sensor, pull-up)
 │      │           │
 │ Amarelo (sinal) ─┼──────────┬────────────── GPIO 27
 │                  │          │
 │ Preto (GND) ─────┼──────────│────────────── GND
 └──────────────────┘     [R2 20kΩ]  (EXTERNO: 2 de 10kΩ em série)
                              │
                             GND

                                               GPIO 26 ──[ R3 220Ω ]──(+) LED (−)── GND
```

&ensp;Ligações do display LCD I2C e do módulo microSD:

| Módulo | Pino do módulo | Pino do ESP32 |
|---|---|---|
| LCD I2C | GND | GND |
| LCD I2C | VCC | 5V (VIN) |
| LCD I2C | SDA | GPIO 21 |
| LCD I2C | SCL | GPIO 22 |
| microSD (SPI) | CS | GPIO 5 |
| microSD (SPI) | SCK | GPIO 18 |
| microSD (SPI) | MOSI | GPIO 23 |
| microSD (SPI) | MISO | GPIO 19 |
| microSD (SPI) | VCC | 5V (VIN) |
| microSD (SPI) | GND | GND |

&ensp;Observações sobre a montagem:

- O resistor R1 não é adicionado pelo montador: ele já está dentro do sensor, entre o fio vermelho e o fio amarelo.
- O resistor R2 é o único resistor externo do divisor de tensão (20 kΩ, formado por dois resistores de 10 kΩ em série). Ele é ligado entre o fio amarelo (junto ao GPIO 27) e o GND.
- O fio amarelo é ligado diretamente ao GPIO 27.
- Todos os pontos de GND do ESP32 correspondem ao mesmo ponto elétrico.
- O LED possui polaridade: a perna longa (+) é ligada ao resistor R3 e a perna curta (−) ao GND.
- O corpo do sensor possui uma seta, que deve apontar no sentido do fluxo da água.
- Os GPIO 19 e 23, usados pelo microSD, são reservados a outros componentes no circuito do Wokwi (seção 3.4.1 da documentação). Isso consta nas pendências.

## 3. Cálculos

### 3.1 Divisor de tensão (R1 interno e R2 externo)

&ensp;Os pinos do ESP32 aceitam no máximo 3,3 V, enquanto o sensor entrega sinal de 5 V. Por isso, o sinal precisa ser reduzido. O resistor interno R1 (10 kΩ) e o resistor externo R2 (20 kΩ) formam um divisor de tensão:

```
V no GPIO 27 = 5 V × R2 ÷ (R1 + R2)
             = 5 × 20 ÷ (10 + 20)
             = 3,33 V   (nível alto)
```

- Soma das resistências: 10 kΩ + 20 kΩ = 30 kΩ.
- Corrente em nível alto: 5 V ÷ 30 kΩ ≈ 0,17 mA.
- Em nível baixo, o sensor puxa o fio amarelo para 0 V.

&ensp;A tensão de 3,33 V está acima do mínimo para o ESP32 reconhecer nível alto (cerca de 2,5 V segundo o datasheet), o que garante folga de leitura. Com alimentação USB de 4,7 V, a tensão cai para 3,13 V, ainda adequada.

&ensp;Quanto ao limite superior, 3,33 V é praticamente igual à alimentação do ESP32 (3,3 V). O fabricante tolera nos pinos até cerca de 3,6 V (alimentação + 0,3 V), de modo que o valor está dentro do aceitável. Com USB de 5,1 V, a tensão sobe para 3,4 V, ainda abaixo desse limite.

&ensp;Como alternativa com maior margem de segurança (não obrigatória), um R2 de 15 kΩ a 18 kΩ resulta em cerca de 3,0 a 3,2 V:

```
R2 = 15 kΩ: V = 5 × 15 ÷ (10 + 15) = 3,00 V
R2 = 18 kΩ: V = 5 × 18 ÷ (10 + 18) = 3,21 V
```

&ensp;Não se deve utilizar R2 acima de 20 kΩ: com 22 kΩ, a tensão já ultrapassa 3,4 V.

### 3.2 Resistor do LED

```
R3 = (V_pino − V_LED) ÷ I = (3,3 − 2,0) ÷ 0,010 = 130 Ω
```

&ensp;Adota-se o valor comercial de 220 Ω, que resulta em corrente de cerca de 6 mA, com brilho adequado e segurança para o pino.

### 3.3 Vazão e volume

```
frequência (Hz) = 7,5 × vazão (L/min)
pulsos por litro = 7,5 × 60 = 450
volume (L) = pulsos ÷ 450
vazão (L/min) = pulsos ÷ (7,5 × segundos da janela)
1 pulso ≈ 2,2 mL
```

## 4. Funcionamento do sistema

&ensp;O fluxo geral do sistema é o seguinte:

```
água → hélice → sensor Hall → pulsos no fio amarelo → divisor R1/R2 (3,3 V)
     → GPIO 27 → contagem de pulsos → fechamento do período (10 s)
     → vazão, volume do período e volume acumulado
     → LCD, cartão microSD (CSV), LED (falha) e Monitor Serial
```

### 4.1 Geração dos pulsos

&ensp;A água faz girar uma hélice que contém um ímã. A cada volta, o sensor Hall altera o sinal do fio amarelo entre nível alto (R1 puxa o sinal para cima) e nível baixo (o sensor puxa o sinal para 0 V). Cada transição de alto para baixo corresponde a um pulso.

### 4.2 Condicionamento do sinal

&ensp;O sinal de 5 V do sensor passa pelo divisor de tensão formado por R1 e R2, sendo reduzido para cerca de 3,3 V antes de chegar ao GPIO 27 do ESP32.

### 4.3 Medição por período

&ensp;O ESP32 conta os pulsos recebidos no GPIO 27 por interrupção. A cada 10 segundos (constante `INTERVALO_MS`, conforme as regras RP10 e RP13 do protótipo do Wokwi), o firmware fecha o período e calcula:

- a vazão instantânea, em L/min;
- o volume do período, em litros;
- o volume acumulado, em litros, que não é zerado e é restaurado após reinício (seção 4.6).

&ensp;O cálculo de limites de consumo, consumo alto, suspeita de vazamento e indicadores como o WUI não é feito no dispositivo.

### 4.4 Falha de sensor

&ensp;Uma leitura é marcada com `STATUS_SENSOR_FAULT` quando é fisicamente impossível ou quando o período foi medido fora do prazo:

- vazão calculada acima de 30 L/min, limite da faixa do YF-S201 (que é de 1 a 30 L/min);
- janela de medição maior que 15 segundos, indicando amostra perdida ou loop atrasado (valor provisório).

&ensp;A leitura com falha é gravada no cartão com a flag (não é descartada), não é somada ao volume acumulado, faz o LED vermelho piscar e o LCD exibir "SEM LEITURA". Caso contrário, o status é `STATUS_NORMAL`.

&ensp;A ausência de pulsos não é tratada como falha, pois representa consumo zero, situação normal. Por isso, sensor desconectado, hélice travada e pino preso em nível fixo não são detectados apenas com a contagem de pulsos (ver pendências).

### 4.5 Saídas

- **LCD 16x2:** atualizado a cada período. Linha 1: `P:x.xxxL NORMAL` (volume do período e status) ou `SEM LEITURA` durante a falha. Linha 2: `T:x.xxx L` (volume acumulado).
- **LED vermelho (GPIO 26):** apagado em operação normal e piscando rápido (200 ms, valor provisório) durante a falha de sensor.
- **Cartão microSD:** arquivo `/telemetria.csv`, descrito na seção 4.6.
- **Monitor Serial (115200 baud):** uma linha por período, com o número da amostra, a vazão, o volume acumulado, o status e a situação do SD.

### 4.6 Registro no cartão microSD

&ensp;O arquivo `/telemetria.csv` é criado com cabeçalho caso não exista. O `/dados.csv` de versões anteriores do firmware tem outro esquema de colunas e não é alterado. A cada período são gravadas três linhas (vazão, volume do período e volume acumulado), com uma única abertura do arquivo:

| Coluna | Conteúdo |
|---|---|
| `amostra` | Número do período, contínuo entre reinícios |
| `boot_id` | Número da inicialização do dispositivo |
| `uptime_s` | Segundos desde o boot |
| `timestamp_coleta` | Data e hora ISO 8601 em BRT (-03:00); vazio quando a hora não é válida |
| `hora_valida` | 1 se o relógio foi sincronizado, 0 caso contrário |
| `device_id`, `sensor_id` | Identificadores (hoje `DEVICE_PENDENTE` e `SENSOR_PENDENTE`) |
| `tipo_medicao` | `vazao_instantanea`, `volume_periodo` ou `volume_acumulado` |
| `valor` | Valor medido |
| `unidade` | `L/min` ou `L` |
| `status` | `STATUS_NORMAL` ou `STATUS_SENSOR_FAULT` |
| `pulsos` | Pulsos que originam o valor (do período, ou o total acumulado válido) |

&ensp;A linha `volume_acumulado` é sempre a última do ciclo. Ao iniciar, o firmware lê o fim do arquivo, localiza a última linha completa dessa medição e restaura o número da amostra, o total de pulsos e o `boot_id` (somando 1). Com isso, a contagem sobrevive a reinícios sem gravar nada na memória flash do ESP32. Se o cartão for inserido depois do boot, a restauração é feita na primeira gravação bem-sucedida.

&ensp;Estimativa de escrita: cerca de 330 bytes a cada 10 segundos (cerca de 2,8 MB por dia).

### 4.7 Hora real

&ensp;Nesta versão existe apenas a estrutura: o relógio ainda não é sincronizado, de modo que `timestamp_coleta` fica vazio e `hora_valida` é 0. O backend poderá reconstruir a hora das linhas pelo par `boot_id` e `uptime_s`. A sincronização por NTP via Wi-Fi está prevista para a sprint 3, junto com o MQTT.

### 4.8 Watchdog

&ensp;O firmware usa o Task Watchdog do ESP32, com timeout provisório de 20 segundos, alimentado a cada passagem do `loop()`. Se o programa travar, por exemplo em uma operação do cartão, o ESP32 reinicia e a contagem é restaurada do cartão.

## 5. Tensões esperadas

&ensp;Medidas com multímetro em DC, ponta preta no GND:

| Ponto | Tensão |
|---|---|
| Fio vermelho / pino 5V | cerca de 5 V |
| Qualquer GND | 0 V |
| Fio amarelo = GPIO 27 (nível alto) | cerca de 3,3 V |
| Fio amarelo = GPIO 27 (nível baixo) | cerca de 0 V |
| GPIO 26 com LED ligado (falha de sensor, durante o pisca) | cerca de 3,3 V |
| GPIO 26 com LED desligado | 0 V |
| Sobre o LED aceso | cerca de 2 V |

&ensp;Com água passando, o multímetro indica um valor intermediário (por exemplo, entre 1 V e 2 V), pois exibe a média dos pulsos.

## 6. Limitações

- O valor de 450 pulsos por litro é aproximado. Para calibrar, deve-se passar exatamente 1 litro pelo sensor e anotar a quantidade de pulsos contados.
- A faixa de vazão do sensor é de cerca de 1 a 30 L/min, e a precisão listada pelos fabricantes é de ±10%.
- Não há filtro de ruído no protótipo. Ruído só é percebido se a vazão calculada ultrapassar o limite de 30 L/min.
- Se o cartão microSD estiver ausente ou falhar, as medições do período não são retidas em memória. O número da amostra continua aumentando, o que deixa a lacuna visível na série.
- Não há Wi-Fi, MQTT nem hora real nesta versão (sprints 3 e 4).
- O código foi escrito, mas ainda não foi compilado nem testado no ESP32.
- Uma lâmpada de tomada (110/220 V) não pode ser ligada diretamente ao ESP32 e exigiria um módulo relé, com os cuidados de segurança inerentes à rede elétrica.
