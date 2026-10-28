# Protótipo físico: medidor de água com ESP32 e sensor YF-S201

Firmware do protótipo de bancada (ESP32 com os sensores reais listados no BOM, seção 3.1.7 da [documentação](../../../document/documentacao.md)).

A pasta será preenchida a partir da sprint 2, acompanhando as seções 3.4.2 (protótipo físico offline), 3.4.3 (MQTT e I2C), 3.4.4 (protótipo físico online) e 3.4.5 (protótipo final).




&ensp;Este documento descreve o protótipo físico de medição de consumo de água do projeto. O protótipo mede o volume de água que passa por um sensor de fluxo e acende um LED vermelho quando o volume acumulado ultrapassa um limite pré-definido (X litros). O microcontrolador utilizado é o ESP32.

## 1. Materiais

| Item | Quantidade |
|---|---|
| ESP32 (placa de desenvolvimento, com cabo USB) | 1 |
| Sensor de fluxo de água YF-S201 (possui resistor R1 de 10 kΩ interno) | 1 |
| Resistor de 10 kΩ (dois, ligados em série, formam o R2 de 20 kΩ) | 2 |
| Resistor de 220 Ω (R3, associado ao LED) | 1 |
| LED vermelho | 1 |
| Protoboard e fios | 1 conjunto |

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

&ensp;Observações sobre a montagem:

- O resistor R1 não é adicionado pelo montador: ele já está dentro do sensor, entre o fio vermelho e o fio amarelo.
- O resistor R2 é o único resistor externo do divisor de tensão (20 kΩ, formado por dois resistores de 10 kΩ em série). Ele é ligado entre o fio amarelo (junto ao GPIO 27) e o GND.
- O fio amarelo é ligado diretamente ao GPIO 27.
- Todos os pontos de GND do ESP32 correspondem ao mesmo ponto elétrico.
- O LED possui polaridade: a perna longa (+) é ligada ao resistor R3 e a perna curta (−) ao GND.
- O corpo do sensor possui uma seta, que deve apontar no sentido do fluxo da água.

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
1 pulso ≈ 2,2 mL
```

## 4. Funcionamento do sistema

&ensp;O fluxo geral do sistema é o seguinte:

```
água → hélice → sensor Hall → pulsos no fio amarelo → divisor R1/R2 (3,3 V)
     → GPIO 27 → contagem de pulsos → litros → comparação com o limite → GPIO 26 → LED
```

### 4.1 Geração dos pulsos

&ensp;A água faz girar uma hélice que contém um ímã. A cada volta, o sensor Hall altera o sinal do fio amarelo entre nível alto (R1 puxa o sinal para cima) e nível baixo (o sensor puxa o sinal para 0 V). Cada transição de alto para baixo corresponde a um pulso.

### 4.2 Condicionamento do sinal

&ensp;O sinal de 5 V do sensor passa pelo divisor de tensão formado por R1 e R2, sendo reduzido para cerca de 3,3 V antes de chegar ao GPIO 27 do ESP32.

### 4.3 Medição e comparação

&ensp;O ESP32 conta os pulsos recebidos no GPIO 27, converte a contagem em litros (450 pulsos por litro) e compara o volume acumulado com o limite configurado.

### 4.4 Saída

- LED: o GPIO 26 liga o LED vermelho quando o volume acumulado atinge o limite e o mantém apagado antes disso.
- Monitor Serial (115200 baud): exibe os pulsos contados, os litros acumulados e a indicação de que o limite foi ou não ultrapassado.

## 5. Tensões esperadas

&ensp;Medidas com multímetro em DC, ponta preta no GND:

| Ponto | Tensão |
|---|---|
| Fio vermelho / pino 5V | cerca de 5 V |
| Qualquer GND | 0 V |
| Fio amarelo = GPIO 27 (nível alto) | cerca de 3,3 V |
| Fio amarelo = GPIO 27 (nível baixo) | cerca de 0 V |
| GPIO 26 com LED ligado | cerca de 3,3 V |
| GPIO 26 com LED desligado | 0 V |
| Sobre o LED aceso | cerca de 2 V |

&ensp;Com água passando, o multímetro indica um valor intermediário (por exemplo, entre 1 V e 2 V), pois exibe a média dos pulsos.

## 6. Limitações

- O sistema mede o volume acumulado desde que a placa foi ligada. Após o limite ser ultrapassado, o LED permanece aceso até o botão EN (reset) da placa ser pressionado.
- O valor de 450 pulsos por litro é aproximado. Para calibrar, deve-se passar exatamente 1 litro pelo sensor e anotar a quantidade de pulsos contados.
- A faixa de vazão do sensor é de cerca de 1 a 30 L/min.
- Não há filtro de ruído no protótipo.
- Uma lâmpada de tomada (110/220 V) não pode ser ligada diretamente ao ESP32 e exigiria um módulo relé, com os cuidados de segurança inerentes à rede elétrica.
