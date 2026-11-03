# Pendências do protótipo físico (sketch.ino x documentação)

Registro das divergências entre `src/firmware/prototipo-fisico/sketch/sketch.ino` e `document/documentacao.md`, e do que ficou em aberto. Nada foi alterado na documentação. Ela será ajustada depois.

## 1. Divergências a resolver na documentação

### 1.1 Intervalo de amostragem
- RF04 (seção 3.3.1) e RTM (3.3.4): ciclo nominal de **30 s**, parametrizável.
- RF07 e RTM: Desconectado após **90 s / 3 ciclos** (coerente com 30 s).
- RP10, RP13, Tabelas 10 e 12 e CT18 a CT21 (seção 3.4.1): períodos de **10 s**.
- Decisão tomada no firmware: **10 s** (`INTERVALO_MS`), igual ao Wokwi. Com 10 s, 3 ciclos correspondem a 30 s, e não a 90 s.
- A fazer: alinhar RF04, RF07 e RTM com os 10 s, ou justificar que o protótipo usa um valor reduzido, como já é feito no RP03 (15 s no lugar de 30 min).

### 1.2 Armazenamento local
- BOM (3.1.7, observações): buffer do RF03 "na memória flash do próprio ESP32, sem uso de cartão microSD".
- RF03: "memória não volátil", até 1.000 amostras.
- Decisão tomada: o protótipo usa o **microSD**. O módulo SD não está no BOM.
- A fazer: incluir o módulo microSD e o cartão no BOM e ajustar o RF03 e as observações do BOM.

### 1.3 Pulso x litros
- RP10 e CT18 descrevem 1 pulso = 10 L (simulado).
- O YF-S201 físico usa cerca de 450 pulsos/L (cerca de 2,2 mL por pulso).
- A fazer: registrar a diferença na seção 3.4.2.

### 1.4 Pinagem do protótipo físico x Wokwi
- O SD usa GPIO 19 e 23, reservados no Wokwi ao LED de água (S06) e ao LED azul (S04).
- O sensor (GPIO 27) e o LED vermelho (GPIO 26) coincidem com os botões E03 e E04 do Wokwi.
- A fazer: documentar o mapa de pinos do protótipo físico.

### 1.5 README do protótipo físico
- `src/firmware/prototipo-fisico/README.md` ainda descreve o LED aceso por limite de litros e o contador sem reset. O firmware agora usa o LED para falha de sensor, e o limite é calculado na plataforma.

### 1.6 Conectividade: o parceiro não quer Wi-Fi, quer chip SIM
- Informação do parceiro: a conectividade do dispositivo deve ser por **chip SIM** (rede celular), e não por Wi-Fi.
- A documentação ainda parte do Wi-Fi:
  - RF03: "conexão sem fio com a rede Wi-Fi corporativa", credenciais SSID e senha como entrada, reconexão Wi-Fi e retransmissão após o restabelecimento do enlace;
  - RTM (3.3.4), RF03: "perda de sinal Wi-Fi";
  - seção "Evolução para instalação em campo" do BOM: lista "Wi-Fi, 4G ou LoRaWAN" como opções;
  - seção 3.4.3 (protótipo com MQTT) e 3.4.4 (protótipo online): ainda sem texto definido sobre o meio de transmissão.
- A fazer na documentação: reescrever RF03, a entrada do RF03 (no lugar de SSID e senha, os dados do chip SIM) e o texto da RTM, e registrar a decisão do parceiro com a fonte (reunião ou documento).
- Impactos a decidir (nada disso foi deduzido nem implementado):
  - Hardware: o BOM não tem módem celular nem chip SIM. Falta definir o módulo (modelo, tecnologia de rede, alimentação e pinos) e o plano de dados da operadora.
  - Hora real: o plano de NTP via Wi-Fi do item 2.1 muda. Verificar se a hora virá da rede celular (por exemplo, pelo módem) ou de NTP sobre o enlace celular.
  - Credenciais: SSID e senha deixam de existir, mas surgem o APN, usuário e senha da operadora e o PIN do chip. O risco de guardar segredos em texto aberto (CLAUDE.md) continua, e é preciso perguntar antes de decidir onde guardá-los.
  - Memória e processamento do ESP32: a pilha do módem e a biblioteca de comunicação aumentam o uso de RAM e flash. Medir antes de adotar.
  - Consumo de dados: o payload MQTT precisa ser enxuto e enviado em lote, para limitar o custo do plano (CLAUDE.md).
  - Pinagem: o módulo celular usará uma UART e possivelmente outros pinos. Rever o conflito já registrado no item 1.4.
  - Simulação: o Wokwi não simula o módulo celular. Definir como testar o enlace na sprint 3.
  - Papel do SD: com a rede celular sujeita a falhas, o SD continua sendo o buffer offline do RF03 e do RN07.

## 2. Pendências de implementação

### 2.1 Hora real (somente estrutura implementada)
- O firmware já grava `boot_id`, `uptime_s`, `timestamp_coleta` (vazio sem hora) e `hora_valida`.
- Falta: sincronização da hora na sprint 3, junto com o MQTT. O plano original era NTP via Wi-Fi, mas o parceiro não quer Wi-Fi (item 1.6). A fonte da hora precisa ser redefinida para o enlace celular. O ESP32 perde a hora sem energia e sem rede, e a hora só volta com a rede ou um RTC externo (não previsto no BOM).
- Credenciais: o risco de guardar segredos em texto aberto precisa ser decidido. Com chip SIM, são o APN, usuário, senha e PIN, e não mais SSID e senha. O `CLAUDE.md` exige perguntar antes.
- O backend deve reconstruir a hora das linhas sem `hora_valida`, usando `boot_id` e `uptime_s`.

### 2.2 Identificadores
- `DEVICE_ID` e `SENSOR_ID` estão como `DEVICE_PENDENTE` e `SENSOR_PENDENTE`. Falta o esquema de nomes (RF02, RF05).

### 2.3 Formato do CSV
- Delimitador (vírgula) e formato "longo" (3 linhas por ciclo: vazão, volume do período, volume acumulado) adotados. O RF13 só diz "delimitador padronizado". Confirmar.
- Colunas além do RF13: `amostra`, `boot_id`, `uptime_s`, `hora_valida` e `pulsos`. Confirmar.
- Arquivo novo `/telemetria.csv`. O `/dados.csv` antigo (esquema diferente) não foi tocado.

### 2.4 Falha de sensor (`STATUS_SENSOR_FAULT`)
Critérios implementados:
- vazão acima de 30 L/min (limite físico do sensor);
- janela de medição maior que 15 s (loop atrasado ou amostra perdida).

Provisórios, a confirmar:
- tolerância da janela (15 s);
- uso do teto nominal de 30 L/min sem margem, embora a precisão listada seja de ±10%.

Falhas **não detectáveis só com pulsos** (zero pulsos é consumo normal, RP12):
- sensor desconectado ou fio rompido;
- hélice travada;
- pino preso em nível fixo.

Alternativa: cruzar com outro sinal, como a bomba ligada (K1 do BOM) sem pulsos. Decidir. Não implementado.

Casos de teste CT23 a CT37 escritos no README da pasta, ainda sem resultado obtido. Passar para a seção 3.4.2 da documentação depois de executados.

Leitura com falha: gravada com a flag, fora do total acumulado, LED vermelho piscando e LCD com "SEM LEITURA".

Sem filtro de ruído de hardware ou software na ISR. O ruído só é pego se ultrapassar o teto de vazão.

### 2.5 Parâmetros provisórios definidos por mim
Confirmar:
- Watchdog de 20 s (`WDT_TIMEOUT_S`).
- Piscar do LED a 200 ms (`LED_FALHA_MS`).
- Hora mínima válida 1700000000 (`HORA_MINIMA_VALIDA`).
- Offset fixo -03:00 no timestamp (BRT sem horário de verão).
- LED vermelho como indicador de falha de sensor, conforme S03 (Tabela 8).
- Tempo de alternância das combinações de LEDs com várias falhas (`ROTACAO_LED_MS`, 2 s) e duração do teste de lâmpadas na inicialização (`TESTE_LAMPADAS_MS`, 1 s).
- Mapa de LEDs de estado (verde GPIO 33, amarelo GPIO 25, vermelho GPIO 26, azul GPIO 32) e tabela de combinações (README, seção 4.5): escolhidos com o usuário, mas não confirmados com a documentação. Conferir contra a Tabela 8 e os LEDs S04 e S06 do Wokwi, e documentar o mapa de pinos (item 1.4).
- Os GPIO 25, 32 e 33 foram escolhidos por estarem livres no circuito e fora dos pinos de boot e de flash. Confirmar o modelo exato da placa.
- Valores dos resistores dos LEDs (220 Ω e 100 Ω) baseados em Vf típica: conferir a Vf dos LEDs usados.
- LED branco (GPIO 4): indica o perfil compilado (água: aceso fixo, energia: apagado, os dois: piscando). Falta definir o valor do resistor, conferindo a Vf do LED usado, e o período do piscar do perfil dev (`LED_BRANCO_MS`, 1 s, provisório). O GPIO 4 foi informado pelo usuário e está livre no mapa de pinos atual. Incluir o LED branco no BOM e no mapa de pinos (item 1.4).

### 2.5.1 Estados de LED reservados (não detectáveis hoje)
- A e A + Z: falha de conexão e envio (depende do chip SIM e do MQTT, item 1.6).
- R: sensor sem sinal, desconectado ou travado (item 2.4).
- O LCD não alterna o texto das falhas simultâneas: mostra só o estado do ciclo (NORMAL ou SEM LEITURA). Decidir se deve alternar.

### 2.6 Retenção de dados (RF03, RN07)
- Com o SD ausente, o LCD mostra `SD!` na linha 2, mas as amostras do período não são retidas (não há buffer em RAM). O número da amostra continua subindo, então a lacuna fica visível na série.
- Não implementados: conectividade (chip SIM, conforme o item 1.6), reconexão, JSON, MQTT QoS 1, buffer FIFO de 1.000 amostras e retransmissão cronológica (sprints 3 e 4).
- O heartbeat para o estado Desconectado do RF07 depende do MQTT.

### 2.6.1 Requisitos não funcionais
- A seção 3.3.3 da documentação não tem nenhum RNF definido (os 8 eixos estão com `...`). Faltam, entre outros, o eixo de usabilidade (legibilidade das sinalizações de LED e LCD), o de confiabilidade (watchdog, restauração da contagem) e o de capacidade (volume gravado no cartão).
- O README do protótipo cita a lacuna na seção de rastreabilidade (seção 7). Definir os RNFs e atualizar essa seção.

### 2.6.2 Sensor de energia (próxima sprint)
- O código está organizado para receber um segundo sensor sem alterar o esqueleto (README, seção 4.9). Falta o sensor em si. Os perfis `PERFIL_ENERGIA` e `PERFIL_DEV` de `config.h` interrompem a compilação até ele existir.
- A definir quando o sensor for escolhido:
  - modelo, interface (ADC, UART ou I2C) e pinos, verificando conflito com o I2C do LCD (GPIO 21 e 22) e com os pinos já usados;
  - medições geradas e unidades (por exemplo tensão, corrente, potência e energia acumulada), e qual delas fecha o ciclo do sensor para a restauração após reinício;
  - falhas de medição próprias e as combinações de LEDs delas (hoje a água usa R + Z);
  - o que a coluna `pulsos` do CSV representa para esse sensor (hoje é a contagem de pulsos da água);
  - `SENSOR_ID` do sensor (item 2.2) e texto do LCD.
- Decisões de arquitetura em aberto, hoje com um comportamento padrão:
  - Um CSV para todos os sensores (`/telemetria.csv`, distinguidos por `sensor_id` e `tipo_medicao`) ou um arquivo por sensor. Hoje há um arquivo só, e a restauração lê o fim dele atrás da última linha de cada sensor.
  - LCD com vários sensores: hoje alterna um sensor por período. Decidir se deve alternar por tempo ou mostrar os dois.
  - A falha de janela atrasada (loop atrasado ou amostra perdida) é tratada como do ciclo, e invalida a leitura de todos os sensores do perfil.
  - O título do LCD na abertura (`TITULO_LCD`) está definido só para o perfil de água.
- Limites do contrato atual, a revisar se o sensor exigir mais: até 4 medições (`MAX_MEDICOES`), 4 tipos de falha (`MAX_FALHAS_SENSOR`) e 23 caracteres por linha de texto do LCD por sensor.
- O período de registro (`INTERVALO_MS`) é único para todos os sensores. Confirmar se o sensor de energia segue os 10 s.

### 2.7 Lógica movida para a plataforma
- Limite de consumo, consumo alto (RP11), suspeita de vazamento (RP12) e WUI (RP13).
- O LCD mostra período, total e status (NORMAL ou SEM LEITURA).

## 3. Fontes dos limites do YF-S201
A documentar nas referências (ABNT) quando a documentação for atualizada:
- [Fondyes YF-S201 Datasheet V1.0](https://media.tindie.com/datasheets/43212/2026-07-23-13-37-35/Fondyes_YF-S201_Datasheet_V1.0.pdf)
- [YF-S201 Datasheet (Phipps Electronics)](https://www.phippselectronics.com/wp-content/uploads/2024/04/YF-S201-Datasheet.pdf)
- [YF-S201 Water Flow Measurement Sensor (Components101)](https://components101.com/sensors/yf-s201-water-flow-measurement-sensor)

Valores usados:
- faixa de 1 a 30 L/min;
- F = 7,5 x Q (L/min);
- cerca de 450 pulsos/L;
- precisão de ±10%.

Divergências entre as fontes (tensão de operação de 4,5 a 24 V ou 5 a 18 V, e pressão máxima de 1,75 ou 2,0 MPa) não afetam o firmware. Conferir no datasheet da unidade comprada.

Os valores vêm do resumo de uma busca na web, não da leitura integral dos PDFs. Conferir nos documentos antes de citar.

