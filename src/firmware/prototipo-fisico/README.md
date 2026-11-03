# Protótipo físico: medidor de água com ESP32 e sensor YF-S201

Firmware do protótipo de bancada (ESP32 com os sensores reais listados no BOM, seção 3.1.7 da [documentação](../../../document/documentacao.md)).

A pasta será preenchida a partir da sprint 2, acompanhando as seções 3.4.2 (protótipo físico offline), 3.4.3 (MQTT e I2C), 3.4.4 (protótipo físico online) e 3.4.5 (protótipo final).

&ensp;Este documento descreve o protótipo físico de medição de consumo de água do projeto. O protótipo mede o volume de água que passa por um sensor de fluxo e, a cada 10 segundos, exibe o consumo do período, o volume acumulado e o status da leitura em um display LCD, além de gravar essas medições em um arquivo CSV no cartão microSD. Quatro LEDs coloridos sinalizam o estado do sistema por combinações, e um LED branco indica a quais sensores essas sinalizações se referem (seção 4.5). O limite de consumo e os alertas não são calculados no dispositivo: ficam a cargo da plataforma. O microcontrolador utilizado é o ESP32.

&ensp;As divergências entre este protótipo e o documento principal, bem como as decisões ainda abertas, estão registradas em [contexto/pendencias-prototipo-fisico.md](../../../contexto/pendencias-prototipo-fisico.md).

## 1. Materiais

| Item | Quantidade |
|---|---|
| ESP32 (placa de desenvolvimento, com cabo USB) | 1 |
| Sensor de fluxo de água YF-S201 (possui resistor R1 de 10 kΩ interno) | 1 |
| Resistor de 10 kΩ (dois, ligados em série, formam o R2 de 20 kΩ) | 2 |
| Resistor de 220 Ω (R3, LED vermelho; também usado no amarelo e no verde comum) | 1 a 3 |
| Resistor de 100 Ω (LED azul e verde de alto brilho; ver seção 3.2) | 1 a 2 |
| LED vermelho, amarelo, verde e azul | 1 de cada |
| LED branco (indicador do perfil, com resistor próprio de valor a confirmar) | 1 |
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

                                               GPIO 26 ──[ R3 220Ω ]──(+) LED vermelho (−)── GND
                                               GPIO 25 ──[ 220Ω ]──(+) LED amarelo (−)── GND
                                               GPIO 33 ──[ 220Ω ]──(+) LED verde (−)──── GND
                                               GPIO 32 ──[ 100Ω ]──(+) LED azul (−)───── GND
                                               GPIO  4 ──[  R  ]──(+) LED branco (−)──── GND   (R a confirmar)
```

&ensp;Cada LED tem o seu próprio resistor. Os valores de 220 Ω e 100 Ω dependem da tensão direta de cada LED (seção 3.2).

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
- Os LEDs possuem polaridade: a perna longa (+) é ligada ao resistor e a perna curta (−) ao GND.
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

### 3.2 Resistores dos LEDs

```
R = (V_pino − V_LED) ÷ I
R3 (vermelho) = (3,3 − 2,0) ÷ 0,010 = 130 Ω
```

&ensp;Para o LED vermelho, adota-se o valor comercial de 220 Ω (faixas vermelho, vermelho, marrom), que resulta em corrente de cerca de 6 mA, com brilho adequado e segurança para o pino. A tensão direta (Vf) varia com a cor, e os valores abaixo são típicos de LEDs comuns, devendo ser conferidos no LED usado (datasheet ou teste de diodo do multímetro):

| LED | Vf típica | Resistor | Corrente aproximada |
|---|---|---|---|
| Vermelho | 2,0 V | 220 Ω | 6 mA |
| Amarelo | 2,1 V | 220 Ω | 5,5 mA |
| Verde comum | 2,1 V | 220 Ω | 5,5 mA |
| Verde de alto brilho | 3,0 V | 100 Ω | 3 mA |
| Azul | 3,0 a 3,2 V | 100 Ω | 1 a 3 mA |

&ensp;A Vf do LED azul fica próxima dos 3,3 V do pino, de modo que, com 220 Ω, o brilho é muito baixo. Se o azul ainda ficar fraco com 100 Ω, pode-se reduzir para 68 Ω ou 47 Ω. Não se deve usar resistor abaixo de 47 Ω sem medir a Vf do LED.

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
     → LCD, cartão microSD (CSV), LEDs de estado e Monitor Serial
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

&ensp;A leitura com falha é gravada no cartão com a flag (não é descartada), não é somada ao volume acumulado, faz o LED vermelho piscar (combinações R+Z ou A+R, seção 4.5) e o LCD exibir "SEM LEITURA". Caso contrário, o status é `STATUS_NORMAL`.

&ensp;A ausência de pulsos não é tratada como falha, pois representa consumo zero, situação normal. Por isso, sensor desconectado, hélice travada e pino preso em nível fixo não são detectados apenas com a contagem de pulsos (ver pendências).

### 4.5 Saídas

- **LCD 16x2:** atualizado a cada período. Linha 1: `P:x.xxxL NORMAL` (volume do período e status) ou `SEM LEITURA` durante a falha. Linha 2: `T:x.xxx L` (volume acumulado), seguida de `SD!` quando o ciclo não foi gravado por ausência ou erro do cartão.
- **LEDs de estado:** verde (GPIO 33), amarelo (GPIO 25), vermelho (GPIO 26) e azul (GPIO 32), acesos em combinações que indicam o estado do sistema, conforme a tabela abaixo.
- **LED branco (GPIO 4):** indica o perfil compilado no dispositivo (`config.h`) e, portanto, a quais sensores os demais LEDs se referem. Não faz parte das combinações de falha.
- **Cartão microSD:** arquivo `/telemetria.csv`, descrito na seção 4.6.
- **Monitor Serial (115200 baud):** uma linha por período, com o número da amostra, as medições de cada sensor (tipo, valor e unidade), o status do sensor e a situação do SD e do LCD. Para a água: `vazao_instantanea`, `volume_periodo` e `volume_acumulado`.

&ensp;Combinações dos LEDs (V verde, A amarelo, R vermelho, Z azul):

| Combinação | Significado | Condição |
|---|---|---|
| V | Sistema saudável e ciclo gravado | Nenhuma falha ativa |
| V + A | Funcionando, mas sem gravar no cartão | Cartão ausente, FAT32 incorreto ou erro ao abrir o arquivo |
| V + A + Z | Funcionando, gravação incompleta no cartão | O cartão não aceitou a linha inteira (por exemplo, cartão cheio) |
| V + Z | Funcionando, LCD sem resposta | Sem resposta no endereço I2C do LCD |
| R + Z | Falha de medição: vazão acima do limite | Vazão acima de 30 L/min |
| A + R | Falha de medição: janela atrasada | Janela de medição maior que 15 s |
| V + A + R + Z + B | Teste de lâmpadas | Cerca de 1 s após a inicialização, com os 5 LEDs |
| Nenhum aceso | Sem energia ou ESP32 travado | Não é um estado do código |

&ensp;LED branco (B), independente das combinações acima:

| Branco | Perfil | Significado |
|---|---|---|
| Aceso fixo | `PERFIL_AGUA` | Os demais LEDs se referem somente ao sensor de água |
| Apagado | `PERFIL_ENERGIA` | Os demais LEDs se referem somente ao sensor de energia |
| Piscando (1 s, valor provisório) | `PERFIL_DEV` | Os dois sensores estão ativos: os demais LEDs sinalizam de forma geral, e a falha de cada sensor é identificada pela própria combinação |

&ensp;Nesta versão apenas o perfil de água está disponível (seção 4.9), então o LED branco permanece aceso. Durante o teste de lâmpadas o branco acende em qualquer perfil.

&ensp;O vermelho pisca rápido (200 ms, valor provisório) nas combinações que o usam, e os demais LEDs ficam fixos. Com mais de uma falha ativa, as combinações se alternam a cada 2 s (valor provisório), na ordem de prioridade: vazão, janela, cartão, gravação incompleta e LCD. As combinações A, A + Z e R estão reservadas para falhas de conexão e envio e de sensor sem sinal, que ainda não são detectadas.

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

### 4.9 Organização do código

&ensp;O firmware fica na subpasta `sketch/`, dividido em arquivos compilados juntos:

| Arquivo | Responsabilidade |
|---|---|
| `sketch.yaml` | Configuração do projeto para o `arduino-cli` (placa padrão `esp32:esp32:esp32`) |
| `sketch.ino` | Esqueleto: fechamento do período, watchdog, `setup()` e `loop()`. Não conhece nenhum sensor |
| `config.h` | Perfil do dispositivo (`PERFIL_AGUA`, `PERFIL_ENERGIA` ou `PERFIL_DEV`) e parâmetros do ciclo (`INTERVALO_MS`, tolerância da janela, watchdog) |
| `sensor.h` | Contrato que todo sensor cumpre (`struct Sensor`, `Medicao` e `Leitura`) |
| `sensores.h` / `.cpp` | Lista dos sensores do perfil escolhido |
| `sensor_agua.h` / `.cpp` | Sensor de água YF-S201: pino, calibração, contagem de pulsos, vazão, volume e falha de vazão |
| `armazenamento.h` / `.cpp` | Cartão microSD: criação do CSV, gravação das linhas do ciclo e restauração da contagem de cada sensor |
| `saidas.h` / `.cpp` | LCD, LEDs de estado e lógica de combinação das falhas (dos sensores e do sistema) |
| `hora.h` / `.cpp` | Fuso horário (BRT) e montagem do `timestamp_coleta` |
| `ciclo.h` | Identificação de um período fechado (amostra, uptime e hora) |

&ensp;O esqueleto (`sketch.ino`, `armazenamento` e `saidas`) trabalha apenas com a lista de sensores do perfil e com o contrato de `sensor.h`. Tudo o que é específico de um sensor fica no arquivo `sensor_xxx` correspondente. Cada sensor informa o seu `sensor_id`, as medições de cada período, o texto das duas linhas do LCD, as combinações de LEDs das suas falhas e a medição usada para restaurar a contagem após um reinício. Um novo sensor é incluído criando o seu arquivo e acrescentando uma linha em `sensores.cpp`, sem alterar o esqueleto.

&ensp;O perfil é escolhido em tempo de compilação, em `config.h`. Somente o código dos sensores do perfil entra no binário, e nada sobre o perfil é gravado na memória persistente do ESP32. Nesta versão apenas o perfil `PERFIL_AGUA` está disponível. Os perfis `PERFIL_ENERGIA` e `PERFIL_DEV` interrompem a compilação com uma mensagem, pois o sensor de energia ainda não existe. Quando houver mais de um sensor no perfil, o LCD exibe um sensor por período, em rodízio.

&ensp;O Arduino IDE exige que a pasta do sketch tenha o mesmo nome do arquivo `.ino` principal, por isso a pasta se chama `sketch/`. Os arquivos `.h` e `.cpp` devem permanecer nela.

&ensp;Para compilar e gravar:

- **Arduino IDE:** abrir `src/firmware/prototipo-fisico/sketch/sketch.ino`, selecionar a placa "ESP32 Dev Module" e a biblioteca "LiquidCrystal I2C" (Frank de Brabander) instalada.
- **arduino-cli** (a partir da pasta `src/firmware/prototipo-fisico`):

```
arduino-cli compile sketch
arduino-cli upload -p <PORTA> sketch
```

&ensp;A placa padrão vem do `sketch.yaml`. Se o módulo usado não for o ESP32 Dev Module, ajustar o `default_fqbn`.

## 5. Tensões esperadas

&ensp;Medidas com multímetro em DC, ponta preta no GND:

| Ponto | Tensão |
|---|---|
| Fio vermelho / pino 5V | cerca de 5 V |
| Qualquer GND | 0 V |
| Fio amarelo = GPIO 27 (nível alto) | cerca de 3,3 V |
| Fio amarelo = GPIO 27 (nível baixo) | cerca de 0 V |
| GPIO 4, 25, 26, 32 ou 33 com o LED aceso | cerca de 3,3 V |
| GPIO 4, 25, 26, 32 ou 33 com o LED apagado | 0 V |
| Sobre um LED vermelho, amarelo ou verde comum aceso | cerca de 2 V |
| Sobre um LED azul aceso | cerca de 3 V |

&ensp;Com água passando, o multímetro indica um valor intermediário (por exemplo, entre 1 V e 2 V), pois exibe a média dos pulsos.

## 6. Limitações

- O valor de 450 pulsos por litro é aproximado. Para calibrar, deve-se passar exatamente 1 litro pelo sensor e anotar a quantidade de pulsos contados.
- A faixa de vazão do sensor é de cerca de 1 a 30 L/min, e a precisão listada pelos fabricantes é de ±10%.
- Não há filtro de ruído no protótipo. Ruído só é percebido se a vazão calculada ultrapassar o limite de 30 L/min.
- Se o cartão microSD estiver ausente ou falhar, as medições do período não são retidas em memória. O número da amostra continua aumentando, o que deixa a lacuna visível na série.
- Não há Wi-Fi, MQTT nem hora real nesta versão (sprints 3 e 4).
- O código foi escrito, mas ainda não foi compilado nem testado no ESP32.
- Uma lâmpada de tomada (110/220 V) não pode ser ligada diretamente ao ESP32 e exigiria um módulo relé, com os cuidados de segurança inerentes à rede elétrica.

## 7. Sinalizações

&ensp;A Tabela 1 resume o que cada saída visual indica. O fundo azul do LCD é apenas a luz de fundo (`lcd.backlight()`) e não representa status.

| Situação | LED vermelho (GPIO 26) | LCD linha 1 | LCD linha 2 | Monitor Serial |
|---|---|---|---|---|
| Inicialização (até o 1º período) | Apagado | `Medidor de agua` | `SD: OK` ou `SD: ERRO` | Mensagem do SD |
| Operação normal | Apagado | `P:x.xxxL NORMAL` | `T:x.xxx L` | `STATUS_NORMAL`, `SD=OK` |
| Falha de sensor (`STATUS_SENSOR_FAULT`) | Piscando rápido | `SEM LEITURA` | `T:x.xxx L` | `STATUS_SENSOR_FAULT` |
| Cartão ausente ou com erro | Sem alteração | Sem alteração | `T:x.xxx L SD!` | `SD=ERRO` |

&ensp;Rastreabilidade das sinalizações com os requisitos da documentação (seções 3.3.1 e 3.3.2):

- **Falha de sensor (LED piscando, `SEM LEITURA`, flag no CSV):** `RF04` (leitura com falha é transmitida com `status = STATUS_SENSOR_FAULT`), `RF06` (isolamento de falhas de sensoriamento) e `RN08` (leitura espúria rotulada e fora do total). Equivalem às saídas S03 e S07 do Wokwi e às regras RP06 e RP14.
- **Status exibido no LCD (`NORMAL` ou `SEM LEITURA`):** `RF07` (estado do ativo apresentado em tempo real). No protótipo, apenas o estado Normal e a indicação de falha de leitura são exibidos localmente.
- **Aviso `SD!`:** `RF03` e `RN07` (retenção local das amostras). O aviso indica que o ciclo não foi retido, e a retenção em memória durante a ausência do cartão não está implementada.
- **Requisitos não funcionais (RNF):** a seção 3.3.3 ainda não define nenhum RNF, inclusive no eixo de usabilidade (USAB), que seria o aplicável à legibilidade das sinalizações. A lacuna está registrada em [pendencias-prototipo-fisico.md](pendencias-prototipo-fisico.md).

&ensp;Dados que existem apenas no cartão e no Monitor Serial, sem exibição no LCD: vazão instantânea, `boot_id`, `hora_valida` e `timestamp_coleta`. O LCD tem apenas 2 linhas de 16 caracteres, e a vazão não é mostrada porque o volume do período já representa o consumo (RP10).

## 8. Casos de teste

&ensp;Os casos abaixo seguem a numeração da seção 3.4.1 (CT01 a CT22), continuando a partir do CT23, e servem de base para a seção 3.4.2 da documentação. A coluna "Resultado obtido" está em branco: os testes ainda não foram executados na bancada. Cada caso parte do sistema recém-ligado com cartão microSD formatado em FAT32, exceto quando indica outro caso como ponto de partida.

| CT | Tipo | Situação | Procedimento | Saída esperada | Critério de aprovação | Resultado obtido |
|:---:|:---:|:---|:---|:---|:---|:---|
| **CT23** | Sucesso | Inicialização com cartão | Ligar o ESP32 com o cartão inserido | LCD com `SD: OK`, e `/telemetria.csv` criado com o cabeçalho | Arquivo existe e a 1ª linha é o cabeçalho de 12 colunas | |
| **CT24** | Sucesso | Sem consumo de água | Aguardar 2 períodos (20 s) sem passar água | Linhas com vazão 0,00, volume 0,000 e `STATUS_NORMAL`; LCD `P:0.000L NORMAL` | 3 linhas por período, status normal, total inalterado | |
| **CT25** | Sucesso | Consumo de 1 litro | Passar 1 L de água pelo sensor | `pulsos` do período próximo de 450 e `volume_acumulado` próximo de 1,000 L | Volume dentro de ±10% (precisão do sensor) | |
| **CT26** | Sucesso | Leitura em planilha | Abrir o CSV em um software de planilha | Colunas separadas por vírgula, sem perda de caracteres | Arquivo abre sem erro e as 12 colunas ficam legíveis | |
| **CT27** | Limite | Hora não sincronizada | Ligar o ESP32 e ler o CSV | `timestamp_coleta` vazio e `hora_valida` igual a 0 | `boot_id` e `uptime_s` preenchidos | |
| **CT28** | Falha | Vazão acima de 30 L/min | Injetar pulsos acima de 225 Hz no GPIO 27 (gerador de sinais) | `STATUS_SENSOR_FAULT`, LED vermelho piscando e LCD `SEM LEITURA` | Linhas gravadas com a flag e `volume_acumulado` inalterado | |
| **CT29** | Falha | Recuperação após falha | A partir do CT28, cessar a injeção e aguardar 1 período | LED apaga e LCD volta a `NORMAL` | Status volta a `STATUS_NORMAL` no período seguinte | |
| **CT30** | Falha | Fio amarelo desconectado | Remover o fio amarelo do GPIO 27 com o sistema ligado | Sem pulsos; status `STATUS_NORMAL` (limitação conhecida, ver pendências) | Registrar o comportamento observado | |
| **CT31** | Falha | Alimentação do sensor removida | Desligar o fio vermelho e depois o preto do sensor, em testes separados | Sem pulsos; status `STATUS_NORMAL` (limitação conhecida) | Registrar o nível do pino e o comportamento | |
| **CT32** | Falha | Cartão ausente na inicialização | Ligar o ESP32 sem o cartão | LCD `SD: ERRO` e, depois, `SD!` na linha 2 | Nenhum travamento e `SD=ERRO` no Serial | |
| **CT33** | Falha | Cartão inserido depois | A partir do CT32, inserir o cartão | `SD!` some e as gravações recomeçam | Arquivo criado e `amostra` com lacuna visível | |
| **CT34** | Falha | Cartão removido em operação | Remover o cartão durante o funcionamento | `SD!` no LCD e `SD=ERRO` no Serial | Sem travamento e sem reinício do ESP32 | |
| **CT35** | Sucesso | Reinício com restauração | Passar água, anotar o total, reiniciar pelo botão EN e aguardar 1 período | `boot_id` aumenta em 1, `amostra` continua e o total parte do valor anterior | Total e `amostra` coerentes com os anteriores | |
| **CT36** | Falha | Linha incompleta no fim do CSV | Cortar a energia durante a gravação e religar | A restauração usa a última linha `volume_acumulado` completa | Sem travamento e contagem retomada | |
| **CT37** | Falha | Watchdog | Inserir temporariamente um laço infinito no `loop()` | O ESP32 reinicia após cerca de 20 s | `boot_id` aumenta em 1 e a contagem é restaurada | |

&ensp;Não foi incluído caso de teste para o detector de bomba ligada sem pulsos, porque ele não foi implementado (ver pendências).
