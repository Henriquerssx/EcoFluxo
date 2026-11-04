# Protótipo físico: medidor de água com ESP32 e sensor YF-S201

Firmware do protótipo de bancada (ESP32 com os sensores reais listados no BOM, seção 3.1.7 da [documentação](../../../document/documentacao.md)).

A pasta será preenchida a partir da sprint 2, acompanhando as seções 3.4.2 (protótipo físico offline), 3.4.3 (MQTT e I2C), 3.4.4 (protótipo físico online) e 3.4.5 (protótipo final).

&ensp;Este documento descreve o protótipo físico de medição de consumo de água do projeto. O protótipo mede o volume de água que passa por um sensor de fluxo e, a cada 10 segundos, exibe o consumo do período, o volume acumulado e o status da leitura em um display LCD, além de gravar essas medições em um arquivo CSV no cartão microSD. Quatro LEDs coloridos sinalizam o estado do sistema por combinações, e um LED branco indica a quais sensores essas sinalizações se referem (seção 4.5). O limite de consumo e os alertas não são calculados no dispositivo: ficam a cargo da plataforma. O microcontrolador utilizado é o ESP32.

&ensp;O firmware está modularizado: um esqueleto genérico (ciclo de medição, cartão microSD, saídas e watchdog) trabalha com uma lista de sensores definida por um perfil escolhido em tempo de compilação (`PERFIL_AGUA`, `PERFIL_ENERGIA` ou `PERFIL_DEV`). Nesta versão apenas o perfil de água está disponível, com o sensor YF-S201 cumprindo o contrato comum de sensor, e o sensor de energia será implementado na sprint 3. A organização dos arquivos está na seção 4.9 e o detalhamento da modularização (escolha do perfil, alternativas avaliadas, estado atual, plano de etapas, impacto em memória e decisões pendentes) está na seção 8.

## 1. Materiais

| Item | Quantidade |
|---|---|
| ESP32 (placa de desenvolvimento, com cabo USB) | 1 |
| Sensor de fluxo de água YF-S201 (possui resistor R1 de 10 kΩ interno) | 1 |
| Resistor de 10 kΩ (dois, ligados em série, formam o R2 de 20 kΩ) | 2 |
| Resistor de 220 Ω (LEDs vermelho, amarelo, verde e branco) | 4 |
| Resistor de 100 Ω (LED azul; ver seção 3) | 1 |
| LED vermelho, amarelo, verde e azul | 1 de cada |
| LED branco (indicador do perfil) | 1 |
| Display LCD 16x2 com adaptador I2C (endereço 0x27, alternativa 0x3F) | 1 |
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

     GPIO 26 ──[ 220Ω ]──(+) LED vermelho (−)──── GND
     GPIO 25 ──[ 220Ω ]──(+) LED amarelo  (−)──── GND
     GPIO 33 ──[ 220Ω ]──(+) LED verde    (−)──── GND
     GPIO 32 ──[ 100Ω ]──(+) LED azul     (−)──── GND
     GPIO  4 ──[ 220Ω ]──(+) LED branco   (−)──── GND
```

&ensp;Cada LED tem o seu próprio resistor. Os valores de cada um estão na seção 3.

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

## 3. Divisor de tensão e resistores

&ensp;Os pinos do ESP32 aceitam no máximo 3,3 V, enquanto o sensor YF-S201 entrega sinal de 5 V. Para reduzir o sinal, o resistor R1 (10 kΩ, interno ao sensor) e o resistor R2 (20 kΩ, externo, formado por dois resistores de 10 kΩ em série) formam um divisor de tensão, que entrega cerca de 3,33 V ao GPIO 27 em nível alto:

```
V no GPIO 27 = 5 V × R2 ÷ (R1 + R2) = 5 × 20 ÷ (10 + 20) = 3,33 V
```

&ensp;Cada LED possui o seu próprio resistor, que limita a corrente do pino. Os resistores utilizados são:

| LED | GPIO | Resistor |
|---|---|---|
| Vermelho | 26 | 220 Ω |
| Amarelo | 25 | 220 Ω |
| Verde | 33 | 220 Ω |
| Azul | 32 | 100 Ω |
| Branco | 4 | 220 Ω |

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

&ensp;Vazão abaixo da faixa garantida: quando o período tem pulsos, mas a vazão calculada fica abaixo de 1 L/min (`VAZAO_MIN_LMIN`), a precisão do sensor não é assegurada pelo fabricante. Nesse caso, os pulsos continuam somados ao volume acumulado e o status permanece `STATUS_NORMAL`. O firmware apenas imprime um aviso no Monitor Serial quando a condição começa e quando termina. Não há alteração no CSV, no LCD nem nos LEDs. Período sem pulsos (consumo zero) não gera o aviso.

#### 4.4.1 Limitação na detecção de sensor inoperante

&ensp;O YF-S201 gera pulsos somente quando há passagem de água pela hélice. Assim, um período sem pulsos pode indicar tanto ausência de consumo (por exemplo, no período noturno ou em fins de semana) quanto um defeito no sensor, como fio de sinal rompido, perda de alimentação ou hélice travada. Do ponto de vista do ESP32, as duas situações produzem o mesmo resultado: contagem igual a zero. Por esse motivo, o dispositivo não consegue afirmar, apenas com a contagem de pulsos, se o sensor está funcionando ou não.

&ensp;Para tratar essa limitação, será incluído posteriormente no projeto um aviso na plataforma quando o sensor permanecer inativo, sem registrar pulsos, por um período prolongado. Esse aviso indicará uma suspeita de falha a ser verificada no local, e não uma falha confirmada. O tempo de inatividade que dispara o aviso ainda será definido conforme o perfil de uso do edifício.

### 4.5 Saídas

- **LCD 16x2:** atualizado a cada período. Linha 1: `P:x.xxxL NORMAL` (volume do período e status) ou `SEM LEITURA` durante a falha. Linha 2: `T:x.xxx L` (volume acumulado), seguida de `SD!` quando o ciclo não foi gravado por ausência ou erro do cartão.
- **LEDs de estado:** verde (GPIO 33), amarelo (GPIO 25), vermelho (GPIO 26) e azul (GPIO 32), acesos em combinações que indicam o estado do sistema, conforme a tabela abaixo.
- **LED branco (GPIO 4):** indica o perfil compilado no dispositivo (`config.h`) e, portanto, a quais sensores os demais LEDs se referem. Não faz parte das combinações de falha.
- **Cartão microSD:** um arquivo CSV por sensor (`/telemetria_agua.csv` para o sensor de água e `/telemetria_energia.csv` para o de energia, quando existir), descritos na seção 4.6.
- **Monitor Serial (115200 baud):** na inicialização, uma linha `Reinicio:` com o motivo do último reinício (por exemplo energia ligada, pino EN/RESET ou watchdog) e, se o LCD não responder no I2C, uma mensagem de diagnóstico (repetida só quando o estado do LCD muda). Quando a vazão de um período com pulsos fica abaixo de 1 L/min, imprime também um aviso (seção 4.4), igualmente só na mudança de estado. Depois, uma linha por período, com o número da amostra, as medições de cada sensor (tipo, valor e unidade), o status do sensor e a situação do SD e do LCD. Para a água: `vazao_instantanea`, `volume_periodo` e `volume_acumulado`.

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
| Piscando (1 s) | `PERFIL_DEV` | Os dois sensores estão ativos: os demais LEDs sinalizam de forma geral, e a falha de cada sensor é identificada pela própria combinação |

&ensp;Nesta versão apenas o perfil de água está disponível (seção 4.9), então o LED branco permanece aceso. Durante o teste de lâmpadas o branco acende em qualquer perfil.

&ensp;O vermelho pisca rápido (200 ms) nas combinações que o usam, e os demais LEDs ficam fixos. Com mais de uma falha ativa, as combinações se alternam a cada 2 s, na ordem de prioridade: vazão, janela, cartão, gravação incompleta e LCD. As combinações A, A + Z e R estão reservadas para falhas de conexão e envio e de sensor sem sinal, que ainda não são detectadas.

### 4.6 Registro no cartão microSD

&ensp;Cada sensor grava no seu próprio arquivo: `/telemetria_agua.csv` para o sensor de água e `/telemetria_energia.csv` para o de energia (previsto para a sprint 3). Os dois têm o mesmo cabeçalho e as mesmas colunas, e cada arquivo é criado com cabeçalho caso não exista. O `/dados.csv` de versões anteriores do firmware tem outro esquema de colunas e não é alterado. Nesta versão existe apenas o arquivo de água, e a cada período são gravadas nele três linhas (vazão, volume do período e volume acumulado), com uma única abertura do arquivo:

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

&ensp;A linha `volume_acumulado` é sempre a última do ciclo. Ao iniciar, o firmware lê o fim do arquivo de cada sensor, localiza a última linha completa dessa medição e restaura o total de pulsos de cada sensor. O número da amostra e o `boot_id` são únicos para o dispositivo e valem a maior amostra e o maior `boot_id` (somando 1) encontrados nos arquivos. Com isso, a contagem sobrevive a reinícios sem gravar nada na memória flash do ESP32. Se o cartão for inserido depois do boot, a restauração é feita na primeira gravação bem-sucedida.

&ensp;Estimativa de escrita: cerca de 330 bytes a cada 10 segundos (cerca de 2,8 MB por dia).

### 4.7 Hora real

&ensp;**Implementado:** o fuso horário BRT (-03:00), a montagem do `timestamp_coleta` em ISO 8601, a validação da hora e o registro de `boot_id`, `uptime_s`, `timestamp_coleta` e `hora_valida` no CSV.

&ensp;**A implementar:** a referência de hora, que será implementada junto da conexão. Até lá, o relógio não é sincronizado, de modo que `timestamp_coleta` fica vazio e `hora_valida` é 0. O backend poderá reconstruir a hora das linhas pelo par `boot_id` e `uptime_s`.

### 4.8 Watchdog

&ensp;O firmware usa o Task Watchdog do ESP32, com timeout provisório de 20 segundos, alimentado a cada passagem do `loop()`. Se o programa travar, por exemplo em uma operação do cartão, o ESP32 reinicia e a contagem é restaurada do cartão. Na inicialização, o firmware imprime no Monitor Serial o motivo do último reinício (`esp_reset_reason()`), o que permite distinguir um reinício por watchdog de uma queda de energia. O motivo não é gravado no CSV nem na memória do ESP32.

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

&ensp;O esqueleto (`sketch.ino`, `armazenamento` e `saidas`) trabalha apenas com a lista de sensores do perfil e com o contrato de `sensor.h`. Tudo o que é específico de um sensor fica no arquivo `sensor_xxx` correspondente. Cada sensor informa o seu `sensor_id`, o seu arquivo CSV, as medições de cada período, o texto das duas linhas do LCD, as combinações de LEDs das suas falhas e a medição usada para restaurar a contagem após um reinício. Um novo sensor é incluído criando o seu arquivo e acrescentando uma linha em `sensores.cpp`, sem alterar o esqueleto.

&ensp;O perfil é escolhido em tempo de compilação, em `config.h`. Somente o código dos sensores do perfil entra no binário, e nada sobre o perfil é gravado na memória persistente do ESP32. Nesta versão apenas o perfil `PERFIL_AGUA` está disponível. Os perfis `PERFIL_ENERGIA` e `PERFIL_DEV` interrompem a compilação com uma mensagem, pois o sensor de energia ainda não existe. Quando houver mais de um sensor no perfil, o LCD exibe um sensor por período, em rodízio.

&ensp;A estrutura completa de arquivos, o contrato de sensor e o procedimento para incluir o sensor de energia estão na seção 8.3.

### 4.10 Display LCD 16x2 I2C

&ensp;Instale pela Arduino IDE a biblioteca **LiquidCrystal I2C**, de Frank de Brabander.

&ensp;O módulo I2C do display é ligado ao ESP32 com quatro fios:

| Pino do display | ESP32 |
|---|---|
| SCL | GPIO 22 |
| SDA | GPIO 21 |
| VCC | VIN / 5 V |
| GND | GND |

&ensp;O LCD é atualizado a cada período de 10 segundos. Na primeira linha mostra o volume do período e o status (`P:x.xxxL NORMAL`, ou `SEM LEITURA` durante a falha) e, na segunda, o volume acumulado (`T:x.xxx L`), conforme a seção 4.5. O limite de consumo não é tratado no dispositivo. O firmware usa o endereço I2C `0x27`; se o display não for encontrado, troque o endereço por `0x3F` em `LCD_ENDERECO` (`saidas.cpp`). O firmware verifica periodicamente se o LCD responde nesse endereço e sinaliza a ausência de resposta pelos LEDs (seção 4.5).

&ensp;O sensor YF-S201 fornece aproximadamente 450 pulsos por litro. Esse valor é aproximado e pode exigir calibração (seção 5). Antes de ligar, confirme que os sinais I2C não ultrapassam o nível de tensão permitido pelo ESP32; use conversor de nível lógico se necessário.

&ensp;Se o display não mostrar texto, confira SDA (GPIO 21), SCL (GPIO 22), alimentação, endereço I2C e jumper do backlight; ajuste o contraste pelo potenciômetro azul e reinicie o ESP32 pelo botão EN.

### 4.11 Módulo leitor de cartão microSD

&ensp;O módulo leitor de cartão microSD é o armazenamento local do protótipo, previsto no RF03 e no RN07. Ele grava no cartão as medições de cada período, de modo que os dados ficam guardados mesmo quando o ESP32 é desligado ou reiniciado.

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

&ensp;No código, o cartão é usado em dois momentos:

- **Inicialização (`iniciaSD()`):** chamada no `setup()` e, se o cartão estiver ausente, repetida a cada período, libera qualquer montagem anterior (`SD.end()`, também após uma tentativa que falha), inicia o barramento SPI com os pinos da tabela, monta o cartão pelo pino CS e cria o arquivo CSV de cada sensor do perfil (`/telemetria_agua.csv` no perfil de água) com o cabeçalho, caso ele ainda não exista. Na primeira inicialização bem-sucedida, restaura a contagem de cada sensor lendo o fim do arquivo dele (seção 4.6).
- **Gravação (`gravaCiclo()`):** ao fim de cada período de 10 segundos, para cada sensor do perfil, abre o arquivo dele em modo de acréscimo (`FILE_APPEND`), escreve uma linha para cada medição do sensor (no perfil de água, três linhas: vazão, volume do período e volume acumulado) e fecha o arquivo. Se o cartão estiver ausente, tenta iniciá-lo novamente. As colunas estão descritas na seção 4.6.

&ensp;A Figura 1 mostra o protótipo físico montado, com o módulo microSD no canto superior direito da protoboard, acima do ESP32, junto do display LCD e dos quatro LEDs de estado.

<div align="center">
<sub>Figura 1 – Protótipo físico com o módulo leitor de cartão microSD</sub><br>
<img src="../../../assets/computacao/prototipo-fisico/prototipo-micro-sd.jpg" width="100%"><br>
<sup>Fonte: elaborado pelos autores (2026).</sup>
</div>

&ensp;O Arduino IDE exige que a pasta do sketch tenha o mesmo nome do arquivo `.ino` principal, por isso a pasta se chama `sketch/`. Os arquivos `.h` e `.cpp` devem permanecer nela.

&ensp;Para compilar e gravar:

- **Arduino IDE:** abrir `src/firmware/prototipo-fisico/sketch/sketch.ino`, selecionar a placa "ESP32 Dev Module" e a biblioteca "LiquidCrystal I2C" (Frank de Brabander) instalada.
- **arduino-cli** (a partir da pasta `src/firmware/prototipo-fisico`):

```
arduino-cli compile sketch
arduino-cli upload -p <PORTA> sketch
```

&ensp;A placa padrão vem do `sketch.yaml`. Se o módulo usado não for o ESP32 Dev Module, ajustar o `default_fqbn`.

## 5. Limitações

- O valor de 450 pulsos por litro é aproximado. Para calibrar, deve-se passar exatamente 1 litro pelo sensor e anotar a quantidade de pulsos contados.
- A faixa de vazão do sensor é de cerca de 1 a 30 L/min, e a precisão listada pelos fabricantes é de ±10%.
- Não há detecção automática de fio rompido, desconexão ou circuito aberto no sensor: um período sem pulsos é indistinguível de um período sem consumo, e a verificação dessas falhas depende de inspeção no local ou do aviso de inatividade da plataforma (seção 4.4.1).
- Não há filtro de ruído no protótipo. Ruído só é percebido se a vazão calculada ultrapassar o limite de 30 L/min.
- Se o cartão microSD estiver ausente ou falhar, as medições do período não são retidas em memória. O número da amostra continua aumentando, o que deixa a lacuna visível na série.
- Não há Wi-Fi, MQTT nem hora real nesta versão (sprints 3 e 4).
- O código foi compilado e testado no ESP32. Os casos de teste, descritos na seção 3.4.2 da documentação, ainda não tiveram os resultados registrados.
- Uma lâmpada de tomada (110/220 V) não pode ser ligada diretamente ao ESP32 e exigiria um módulo relé, com os cuidados de segurança inerentes à rede elétrica.

## 6. Sinalizações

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
- **Requisitos não funcionais (RNF):** a seção 3.3.3 ainda não define nenhum RNF, inclusive no eixo de usabilidade (USAB), que seria o aplicável à legibilidade das sinalizações. 

&ensp;Dados que existem apenas no cartão e no Monitor Serial, sem exibição no LCD: vazão instantânea, `boot_id`, `hora_valida` e `timestamp_coleta`. O LCD tem apenas 2 linhas de 16 caracteres, e a vazão não é mostrada porque o volume do período já representa o consumo (RP10).

## 8. Modularização do firmware: perfis de sensor (água, energia e dev)

&ensp;Esta seção explica como o firmware do protótipo físico está organizado para que um mesmo código sirva a ESP32 diferentes: um dedicado ao sensor de água, outro dedicado ao sensor de energia e um terceiro com os dois sensores no mesmo dispositivo (modo dev). Descreve também o que já está pronto, o que falta e as decisões que dependem da equipe.

### 8.1 O problema

&ensp;Na instalação real, os sensores de água e de energia ficariam em lugares diferentes, cada um perto da sua fonte de dados, e cada ponto teria o seu próprio ESP32. Na bancada, isso não é possível: um único ESP32 precisa atender aos dois sensores. A orientação do professor é separar o código por sensor e usar uma configuração que indique qual sensor aquele ESP32 deve executar (água, energia ou os dois, no modo dev).

### 8.2 Como a escolha do perfil funciona

#### 8.2.1 Escolha em tempo de compilação

&ensp;Compilar é converter o código C++ no binário que o ESP32 executa, e isso acontece no computador, antes da gravação. Na escolha em tempo de compilação, o perfil é definido nesse momento. O ESP32 recebe um binário que já contém apenas o código do perfil escolhido e não sabe que o código dos demais sensores existe.

&ensp;O fluxo é o seguinte:

1. Escolher o perfil no arquivo `config.h` (por exemplo, `#define PERFIL PERFIL_AGUA`).
2. Compilar e gravar.
3. O compilador, por meio de `#if`, ignora o código dos sensores que não pertencem ao perfil.
4. O binário gravado no ESP32 contém só o que o perfil pede.

&ensp;Dentro de cada arquivo de sensor, o conteúdo fica protegido por uma diretiva, como no exemplo:

```cpp
// sensor_energia.cpp (previsto para a sprint 3)
#include "config.h"
#if USA_ENERGIA
  // ... código do sensor de energia ...
#endif
```

&ensp;Com o perfil de água, esse arquivo é lido, mas fica vazio para o compilador e não gera nenhum byte no ESP32. Todo o código continua existindo no repositório; a seleção só altera o que entra no binário.

#### 8.2.2 Consequências

- Trocar o perfil de um ESP32 exige alterar o `config.h` e gravar novamente. Não é possível trocar remotamente.
- O `config.h` é um arquivo do código-fonte. Ele não é uma configuração gravada na memória do ESP32.
- No modo dev, os dois códigos entram no mesmo binário. É o único caso em que isso ocorre.

#### 8.2.3 Memória persistente

&ensp;Em nenhum perfil o firmware grava o perfil na memória persistente do ESP32 (NVS, EEPROM ou `Preferences`). O perfil está dentro do próprio binário, que é gravado na flash como qualquer programa. Isso está de acordo com a regra do projeto de guardar na memória persistente apenas o estritamente necessário.

### 8.3 Estrutura de arquivos

#### 8.3.1 Organização

```
src/firmware/prototipo-fisico/
├── README.md
└── sketch/                  (pasta aberta no Arduino IDE)
    ├── sketch.ino           esqueleto: ciclo de medição, watchdog, setup e loop
    ├── sketch.yaml          placa padrão para o arduino-cli
    ├── config.h             perfil do dispositivo e parâmetros do ciclo
    ├── sensor.h             contrato comum de sensor
    ├── sensores.h/.cpp      lista dos sensores do perfil
    ├── sensor_agua.h/.cpp   somente o YF-S201
    ├── armazenamento.h/.cpp cartão microSD: CSV, gravação e restauração
    ├── saidas.h/.cpp        LCD, LEDs de estado e lógica de falhas
    ├── hora.h/.cpp          fuso horário e timestamp
    └── ciclo.h              identificação de um período fechado
```

&ensp;A pasta `sketch/` tem o mesmo nome do arquivo `sketch.ino`, o que o Arduino IDE exige. Os arquivos `.h` e `.cpp` precisam ficar dentro dela. O arquivo do sensor de energia (`sensor_energia.h/.cpp`) será acrescentado na sprint 3.

#### 8.3.2 Esqueleto e peças

&ensp;O esqueleto é formado por `sketch.ino`, `armazenamento` e `saidas`. Ele não conhece nenhum sensor: só percorre a lista `SENSORES` e usa o contrato de `sensor.h`. Cada sensor é uma peça que "personaliza" o esqueleto, informando:

- o `sensor_id` gravado no CSV e o arquivo CSV do sensor (`arquivo`);
- as medições de cada período (tipo, valor, unidade, casas decimais e a coluna `pulsos`);
- se a leitura teve falha (a leitura com falha é gravada com `STATUS_SENSOR_FAULT` e fica fora dos totais);
- as duas linhas de texto do LCD;
- os tipos de falha de medição e a combinação de LEDs de cada um;
- a medição que fecha o ciclo e carrega o estado a restaurar após um reinício.

#### 8.3.3 Contrato comum de sensor

&ensp;Para evitar alocação dinâmica e `virtual`, o contrato é uma estrutura de ponteiros de função, constante e mantida na flash:

```cpp
struct Sensor {
  const char* id;                  // sensor_id no CSV
  const char* arquivo;             // CSV do sensor no cartão
  const char* tipoRestauro;        // última medição do período, usada na restauração
  uint8_t nFalhas;
  const uint8_t* mascaraFalha;     // combinação de LEDs de cada falha
  void (*inicia)();
  void (*captura)(uint32_t decorridoMs, bool janelaAtrasada);
  void (*fecha)(Leitura& r);       // medições e texto do LCD
  void (*restaura)(uint32_t pulsos);
  bool (*falhaAtiva)(uint8_t i);
};
```

&ensp;O ciclo é dividido em `captura` e `fecha`. A `captura` lê e zera o que o sensor acumulou, e roda antes de o cartão ser consultado, para que o tempo gasto no cartão não altere a contagem do período. A `fecha` monta as medições depois que o cartão restaurou o estado do sensor.

&ensp;A lista de sensores é definida pelo perfil:

```cpp
const Sensor* const SENSORES[NUM_SENSORES] = {
#if USA_AGUA
  &sensorAgua,
#endif
};
```

&ensp;O mesmo código comum atende aos três perfis. O perfil apenas define quantos sensores entram na lista. Não existe um programa para o modo dev e outro para os demais.

#### 8.3.4 Para incluir o sensor de energia

1. Criar `sensor_energia.h/.cpp` com uma constante `Sensor sensorEnergia` (com o arquivo `/telemetria_energia.csv`), envolvida em `#if USA_ENERGIA`.
2. Em `sensores.cpp`, acrescentar `&sensorEnergia` à lista, também sob `#if USA_ENERGIA`.
3. Em `config.h`, definir `USA_ENERGIA` para os perfis `PERFIL_ENERGIA` e `PERFIL_DEV` e remover o `#error` correspondente.

&ensp;`sketch.ino`, `armazenamento` e `saidas` não precisam ser alterados, desde que o sensor caiba nos limites do contrato (até 4 medições e 4 tipos de falha por sensor).

### 8.4 Estado atual da modularização

| Parte | Situação |
|---|---|
| `sketch.ino`, `armazenamento`, `saidas` | Esqueleto genérico, trabalham com a lista de sensores. |
| `hora`, `ciclo.h` | Independentes de sensor. |
| `sensor.h`, `sensores.*`, `config.h` | Contrato, lista e seleção de perfil. |
| `sensor_agua.*` | Sensor de água completo, cumprindo o contrato. |
| `sensor_energia.*` | Não existe (previsto para a sprint 3). |

&ensp;Decidido para vários sensores no mesmo dispositivo: cada sensor grava no seu próprio CSV (`/telemetria_agua.csv` e `/telemetria_energia.csv`), e a restauração após reinício lê o fim do arquivo de cada sensor. A amostra e o `boot_id` seguem únicos para o dispositivo.

&ensp;Comportamento adotado para vários sensores no mesmo dispositivo:

- o LCD mostra um sensor por período, em rodízio;
- a janela de medição atrasada invalida a leitura de todos os sensores.

&ensp;Um LED branco (GPIO 4) indica o perfil compilado: aceso fixo para água, apagado para energia e piscando para os dois sensores. Ele diz a quais sensores as demais luzes se referem e já está tratado em `saidas.cpp` para os três perfis.

&ensp;O perfil `PERFIL_ENERGIA` e o `PERFIL_DEV` ainda interrompem a compilação, pois o sensor de energia não existe (previsto para a sprint 3).

### 8.5 Impacto em memória

&ensp;Valores medidos na compilação para o perfil atual, com a placa "ESP32 Dev Module" (core 3.3.12) e a tabela de partições padrão:

| Recurso | Usado | Limite do perfil | Uso |
|---|---|---|---|
| Flash (programa) | 374.029 bytes | 1.310.720 bytes | 28% |
| RAM estática | 25.640 bytes | 327.680 bytes | 7% |

&ensp;Antes da separação em arquivos e do contrato de sensor, o mesmo firmware de água ocupava 372.837 bytes de flash e 25.624 bytes de RAM estática. A organização modular custou 368 bytes de flash (0,03% do limite) e 16 bytes de RAM estática.

&ensp;Os buffers do ciclo (`Leitura` por sensor, cerca de 140 bytes cada) ficam na pilha da tarefa do `loop()` e existem só durante o fechamento do período. O trecho de restauração do cartão lê do fim do CSV de cada sensor, um arquivo por vez, 600 bytes (`200 + 400`), também na pilha. O tamanho não cresce com o número de sensores.

&ensp;Ressalvas:

- Os limites são os do perfil "ESP32 Dev Module", não necessariamente os do módulo físico usado. O modelo exato do módulo e o tamanho da flash devem ser confirmados no datasheet ou na etiqueta.
- A RAM estática não inclui o heap em uso nem a pilha. Esses valores só podem ser medidos em execução.
- A estrutura em arquivos, o `config.h` e o contrato por ponteiros de função não usam `malloc`, `String` nem `virtual`. A tabela do contrato (`Sensor`) fica na flash.
- O maior consumo futuro de memória tende a vir do Wi-Fi e do MQTT previstos para a sprint 3, e não da modularização. Também depende do sensor de energia, cuja biblioteca ainda não é conhecida.

