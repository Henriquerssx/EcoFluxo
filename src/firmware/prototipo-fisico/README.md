# Protótipo físico: medidor de água com ESP32 e sensor YF-S201

Firmware do protótipo de bancada (ESP32 com os sensores reais listados no BOM, seção 3.1.7 da [documentação](../../../document/documentacao.md)).

&ensp;Este documento descreve o protótipo físico de medição de consumo de água do projeto. O protótipo mede o volume de água que passa por um sensor de fluxo, mostra a leitura em um display LCD e acende um LED vermelho quando o volume acumulado ultrapassa um limite pré-definido (X litros). O microcontrolador utilizado é o ESP32.

## 1. Materiais

| Item | Quantidade |
|---|---|
| ESP32 (placa de desenvolvimento, com cabo USB) | 1 |
| Sensor de fluxo de água YF-S201 (possui resistor R1 de 10 kΩ interno) | 1 |
| Resistor de 10 kΩ (dois, ligados em série, formam o R2 de 20 kΩ) | 2 |
| Resistor de 220 Ω (R3, associado ao LED) | 1 |
| LED vermelho | 1 |
| Display LCD 16x2 com módulo I2C (PCF8574) | 1 |
| Módulo leitor de cartão microSD (SPI) | 1 |
| Cartão microSD formatado em FAT32 | 1 |
| Protoboard e fios | 1 conjunto |

&ensp;O módulo microSD e o cartão constam na Tabela 3 do BOM (seção 3.1.7 da documentação principal).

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
- Display LCD 16x2 I2C: mostra o volume medido e se o consumo está dentro do limite.

### 4.5 Display LCD 16x2 I2C

Instale pela Arduino IDE a biblioteca **LiquidCrystal I2C**, de Frank de Brabander.

O módulo I2C do display é ligado ao ESP32 com quatro fios:

| Pino do display | ESP32 |
|---|---|
| SCL | GPIO 22 |
| SDA | GPIO 21 |
| VCC | VIN / 5 V |
| GND | GND |

Na primeira linha, o LCD mostra o volume em litros; na segunda, “Dentro do limite” ou “LIMITE ATINGIDO”. O limite pode ser ajustado no código. O módulo geralmente usa o endereço I2C `0x27`; confirme-o com um scanner I2C se o display não for encontrado.

O sensor YF-S201 fornece aproximadamente 450 pulsos por litro. O código filtra pulsos muito baixos e reinicia a contagem após cerca de cinco segundos sem fluxo. Esses valores são aproximados e podem exigir calibração. Antes de ligar, confirme que os sinais I2C não ultrapassam o nível de tensão permitido pelo ESP32; use conversor de nível lógico se necessário.

Se o display não mostrar texto, confira SDA (GPIO 21), SCL (GPIO 22), alimentação, endereço I2C e jumper do backlight; ajuste o contraste pelo potenciômetro azul e reinicie o ESP32 pelo botão EN.

### 4.6 Módulo leitor de cartão microSD

&ensp;O módulo leitor de cartão microSD é o armazenamento local do protótipo, previsto no RF03 e no RN07. Ele grava as medições no cartão, de modo que os dados ficam guardados mesmo quando o ESP32 é desligado ou reiniciado.

&ensp;Nesta versão, o protótipo funciona totalmente offline: como ainda não há conexão de rede nem MQTT, todas as medições ficam registradas apenas no cartão. Quando a conectividade for implementada, o cartão passará a ser o buffer offline do RF03, guardando as leituras durante as quedas de rede para que sejam retransmitidas depois. Essa retransmissão ainda não está implementada.

&ensp;Não é necessário instalar biblioteca: as bibliotecas `SD` e `SPI` já vêm com o pacote ESP32 da Arduino IDE.

&ensp;O módulo é ligado ao barramento SPI padrão do ESP32 (VSPI) com seis fios:

| Pino do módulo | ESP32 |
|---|---|
| CS | GPIO 5 |
| SCK | GPIO 18 |
| MOSI | GPIO 23 |
| MISO | GPIO 19 |
| VCC | VIN / 5 V |
| GND | GND |

&ensp;Antes do primeiro uso, o cartão deve ser formatado em FAT32.

&ensp;A Figura 1 mostra o protótipo físico montado, com o módulo microSD no canto superior direito da protoboard, acima do ESP32, junto do display LCD e dos quatro LEDs de estado.

<div align="center">
<sub>Figura 1 – Protótipo físico com o módulo leitor de cartão microSD</sub><br>
<img src="../../../assets/computacao/prototipo-fisico/prototipo-micro-sd.jpg" width="100%"><br>
<sup>Fonte: elaborado pelos autores (2026).</sup>
</div>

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

- O volume e o alerta são reiniciados após cerca de cinco segundos sem fluxo detectado.
- O valor de 450 pulsos por litro é aproximado. Para calibrar, deve-se passar exatamente 1 litro pelo sensor e anotar a quantidade de pulsos contados.
- A faixa de vazão do sensor é de cerca de 1 a 30 L/min.
- Pulsos abaixo do filtro configurado podem ser ignorados, especialmente em vazões muito baixas.
- Uma lâmpada de tomada (110/220 V) não pode ser ligada diretamente ao ESP32 e exigiria um módulo relé, com os cuidados de segurança inerentes à rede elétrica.
