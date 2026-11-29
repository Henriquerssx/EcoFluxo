# MANUAL DE INSTRUÇÕES - EcoFluxo

**Parceiro de Negócio:** JLL (Jones Lang LaSalle)<br>
**Grupo:** HydroVolt (Grupo 1)<br>
**Instituição:** Inteli - Instituto de Tecnologia e Liderança<br>
**Integrantes:**
- [Ana Clara Silvestre](https://www.linkedin.com/in/ana-clara-silvestre-328706326/)
- [Fabiana Souza](https://www.linkedin.com/in/fabianadsouza/)
- [Heitor Goulart](https://www.linkedin.com/in/heitor-goulart/)
- [José Sant Ana](https://www.linkedin.com/in/jos%C3%A9-henrique-sant-ana-arruda-25568835a/)
- [Laiza Guimarães](https://www.linkedin.com/in/laizaguimaraes/)
- [Lorena Kopke](https://www.linkedin.com/in/lorena-cordeiro-kopke/)
- [Nathiele Gonçalves](https://www.linkedin.com/in/nathielegoncalves/)

---

## 📋 Controle do Documento & Histórico de Revisões

| Data | Versão | Autor | Resumo da Atividade / Alterações |
| :---: | :---: | :--- | :--- |
| 10/11/2026 | 0.1 | Grupo HydroVolt | Preenchimento inicial das seções da Sprint 3: cabeçalho, integrantes, componentes do kit com fotos, requisitos de conectividade e plano de descarte consciente (Seções 1 e 6) |
| 11/11/2026 | 0.2 | Grupo HydroVolt | Refinamento da seção 6, alinhamento do inventário ao BOM e adequação da linguagem ao usuário |
| 18/11/2026 | 0.3 | Grupo HydroVolt | Atualização do kit conforme BOM revisado: troca do BME280 pelo AHT10, especificação do SCT-013-030 (30 A / 1 V), inclusão do ZMPT101B (e cabo), sensor de vazamento, VL53L0X, botão, jack P2, passivos atualizados, pinagem I2C (`Wire` e `Wire1`) e seção de descarte |
| 19/11/2026 | 0.4 | Grupo HydroVolt | Revisão final da Sprint 3: barramentos I2C, tópicos MQTT, ferramenta de gravação, itens planejados sinalizados, capacitor eletrolítico de 10 µF (item 24) e fotos do AHT10, do SCT-013-030 e dos capacitores |

| 24/11/2026 | 0.5 | Laiza Guimarães | Preenchimento e consolidação da Seção 1.2 (Requisitos de Conectividade): tipo de Wi-Fi, necessidade de internet, endereço e portas do broker MQTT (EMQX Cloud), tabela de liberação de portas para TI e navegadores compatíveis com o dashboard (Card #159) |
| 26/11/2026 | 0.9 | Heitor Goulart | Atualização da Seção 1.1 (nomes, códigos, quantidades e imagens alinhados à tabela de componentes, MPU-6050 montado em bancada com aceleração RMS, legenda da Figura 1 e mudanças desde a v1) e preenchimento da Seção 4 em linguagem simples (configuração do Wi-Fi pelo celular, conferência da conexão pelos LEDs, login no painel por perfil, conferência do equipamento e limites de alerta, com prints do painel) (Card #178) |

---

## 1. Componentes e Recursos

> 📌 **Cronograma de Preenchimento:**
> * **Rascunho / Planejamento:** Sprint 3 - Definição dos componentes, sensores e arquitetura de rede.
> * **Entrega Oficial e Consolidada:** Sprint 4.
> * **Refinamento Final:** Sprint 5.

### 1.1. Componentes Externos

A solução EcoFluxo integra sensores para monitoramento operacional dos ativos prediais, combinando diferentes abordagens de medição. É importante destacar que **nem todos os sensores da solução são não invasivos**: enquanto o sensoriamento elétrico adota medição não invasiva (transformador de corrente tipo *split-core* `SCT-013-030`, sem necessidade de seccionar cabos), a medição hidrométrica do protótipo atual utiliza o sensor de vazão em linha `YF-S201` (**invasivo**, rosqueado diretamente na tubulação de água), escolha adotada pela viabilidade econômica e custo de aquisição significativamente mais acessível para a bancada em comparação a medidores ultrassônicos externos (*clamp-on*).

O sistema conta ainda com um controlador local responsável por ler e processar os dados no próprio ambiente (ESP32), um painel local de diagnóstico rápido e uma plataforma em nuvem acessível pelo celular ou computador. Abaixo estão detalhados os componentes físicos fornecidos no kit (Figura 1 e Tabela 1), os equipamentos utilizados por cada perfil de usuário e os serviços digitais que sustentam o funcionamento do sistema. Os nomes e os códigos entre parênteses são os mesmos da tabela de componentes da arquitetura ([seção 3.3.6 da documentação](documentacao.md#tabela-de-componentes-da-arquitetura-do-protótipo)) e do Guia de Montagem (Seção 2).

*Figura 1: Protótipo de bancada da solução EcoFluxo na Sprint 3. Aparecem o ESP32, os LEDs, o botão, o display LCD, o leitor microSD, o sensor de vazão YF-S201, o sensor de vazamento, o sensor de tensão ZMPT101B, o sensor ambiental AHT10 e o sensor de distância VL53L0X. O MPU-6050, montado na Sprint 4, não aparece nesta foto (ver o Passo 10 da Seção 2).*
![Figura 1 - Protótipo de bancada na Sprint 3](../assets/computacao/prototipo-mqtt/prototipo-completo.jpg)
*Fonte: Elaborado pelos autores (2026).*

**Tabela 1: Componentes de Hardware Incluídos no Kit**

| Item | Componente (código) | Imagem | Quantidade | Aplicação Operacional e Especificações Técnicas |
| :---: | :--- | :---: | :---: | :--- |
| **1** | ESP32 DevKitC / ESP-WROOM-32 (`U1`) | <img src="../assets/manual/esp32.png" alt="ESP32 DevKitC" width="80"> | 1 | **Módulo central de controle e transmissão sem fio:** coleta os sinais de todos os sensores conectados, processa as regras de alerta locais e transmite os dados via Wi-Fi 2,4 GHz para a nuvem. |
| **2** | Sensor de Vazão de Água `YF-S201` (`FS1`) | <img src="../assets/manual/sensor-agua.png" alt="Sensor YF-S201" width="80"> | 1 | **Medição hidrométrica em linha:** instalado diretamente na tubulação de água (rosca de 1/2" BSP). Mede a vazão em tempo real e o volume consumido (faixa de trabalho: 1 a 30 L/min, pulsos por efeito Hall) para detecção de anomalias e vazamentos no edifício. |
| **3** | Transformador de Corrente `SCT-013-030` (`SCT1`) | <img src="../assets/manual/sensor-corrente-nao-invasivo.png" alt="Sensor SCT-013-030" width="80"> | 1 | **Monitoramento elétrico sem interrupção de circuito:** sensor tipo alicate bipartido (*split-core*) que abraça o condutor de fase no quadro elétrico de motores, *chillers* e bombas, sem seccionar cabos nem desenergizar o maquinário. Mede corrente alternada de 0 a 30 A (saída de 1 V com resistor *burden* interno; no protótipo, confiável até cerca de 24 A). |
| **4** | Sensor de Tensão AC `ZMPT101B` (`V1`) | <img src="../assets/manual/zmpt101b.png" alt="Sensor ZMPT101B" width="80"> | 1 | **Medição de tensão elétrica alternada:** módulo transformador isolado de tensão AC (0 a 250 V), usado em conjunto com o `SCT-013-030` para calcular a potência ativa e a energia consumida. |
| **5** | Sensor de Vazamento / Nível de Água (`LK1`) | <img src="../assets/manual/sensor-vazamento.png" alt="Sensor de vazamento" width="80"> | 1 | **Detecção de vazamentos em salas técnicas:** placa condutiva com comparador `LM393` que identifica presença de água ou gotejamento próximo a bombas, bandejas de condensado e tubulações. |
| **6** | Sensor Ambiental `AHT10` (`ENV1`) | <img src="../assets/manual/sensor-ambiental.png" alt="Sensor AHT10" width="80"> | 1 | **Sensoriamento climático das salas técnicas:** monitora a temperatura (-40 a +85 °C, precisão ±0,3 °C) e a umidade relativa (0 a 100%, precisão ±2%) do ambiente via barramento I2C (`Wire1`, endereço `0x38`), permitindo correlacionar a sobrecarga do ar-condicionado com o clima. |
| **7** | Sensor de Distância Laser ToF `VL53L0X` (`TOF1`) | <img src="../assets/manual/vl53l0x.png" alt="Sensor VL53L0X" width="80"> | 1 | **Contagem de passagens no ambiente:** sensor óptico *Time-of-Flight* via barramento I2C (`0x29`, alcance de até 2 m), usado para contar passagens de pessoas sem câmera, apoiando indicadores por ocupante (RF12). |
| **8** | Acelerômetro e Giroscópio `MPU-6050 / GY-521` (`VIB1`) | <img src="../assets/manual/acelerometro.png" alt="MPU-6050" width="80"> | 1 | **Medição de vibração mecânica (montado em bancada):** conectado via I2C (`Wire1`, endereço `0x68`). Lê o acelerômetro de 3 eixos a 500 amostras por segundo (o giroscópio fica desligado) e, a cada 10 s, calcula a **aceleração RMS** de cada eixo e a resultante, em g. O RMS é a intensidade média da vibração no período, já sem a parte constante da gravidade: quanto mais o equipamento vibra (desbalanceamento, folga ou desgaste de rolamento), maior o valor. |
| **9** | Display LCD 16×2 (`HD44780`) + Adaptador I2C `PCF8574` (`S07`) | <img src="../assets/manual/modulo-adaptador.png" alt="Display LCD 16x2 I2C" width="80"> | 1 conj. | **Painel local de diagnóstico rápido:** display de duas linhas por 16 colunas, com adaptador I2C no endereço `0x27`. Permite ao técnico consultar no local as medições de cada sensor e o estado do dispositivo, sem depender de celular ou rede. |
| **10** | LEDs Difusos 5 mm (`S01`, `S02`, `S03`, `S04`, `S06`) | <img src="../assets/manual/leds-sinalizacao.png" alt="LEDs de sinalização" width="80"> | 5 (1 por cor) | **Sinalizadores visuais de estado:** verde (`S01`, normal), amarelo (`S02`, alerta, sem Wi-Fi ou cartão), vermelho (`S03`, falha de sensor), azul (`S04`, sem servidor e erros) e branco (`S06`, perfil do dispositivo). As combinações estão no Guia de Instalação (Seção 3.6). |
| **11** | Botão Tátil (*Push Button*) 6×6 mm (`BTN1`) | <img src="../assets/manual/botao-tactil.png" alt="Botão tátil" width="80"> | 1 | **Troca de tela e configuração do Wi-Fi:** um toque curto troca a tela do display; segurar por 10 s abre o portal de configuração do Wi-Fi (Seção 4). |
| **12** | Módulo Leitor microSD SPI (`SD1`) + Cartão 16 GB | <img src="../assets/manual/leitor-cartao-sd.png" alt="Leitor microSD" width="80"> <img src="../assets/manual/cartao-microsd.png" alt="Cartão microSD" width="80"> | 1 conj. | **Gravação local de contingência:** o leitor (barramento SPI) grava as medições em arquivos CSV no cartão de 16 GB formatado em FAT32, que as preserva durante quedas da rede. O reenvio automático desses dados para a plataforma está previsto para versões futuras. |
| **13** | Resistores de 10 kΩ (1/4 W, 5%) (`R1` a `R7`) | <img src="../assets/manual/resistor-10k.png" alt="Resistor 10 kΩ" width="80"> | 7 | **Divisores, filtro e polarização:** `R1` e `R2` no divisor do `YF-S201` (reduzem 5 V para cerca de 3,3 V), `R3` e `R4` no filtro do botão, `R5` e `R6` no divisor do `ZMPT101B` e `R7` na polarização (*bias*) do `SCT-013-030`. |
| **14** | Resistor de 6,8 kΩ (1/4 W, 5%) (`R8`) | <img src="../assets/manual/resistor-6k8.png" alt="Resistor 6,8 kΩ" width="80"> | 1 | **Polarização do sensor de corrente:** forma, com o `R7` e o `C2`, o nó de *bias* do `SCT-013-030` no `GPIO 39`. |
| **15** | Resistores de 220 Ω (`R9` a `R12`) e 100 Ω (`R13`) | <img src="../assets/manual/leds-sinalizacao.png" alt="Resistores dos LEDs" width="80"> | 5 (4 × 220 Ω; 1 × 100 Ω) | **Limitação de corrente dos LEDs:** 220 Ω nos LEDs verde, amarelo, vermelho e branco, e 100 Ω no azul. |
| **16** | Capacitores 100 nF (`C1`) e 10 µF × 16 V (`C2`) | <img src="../assets/manual/capacitor-100nf.png" alt="Capacitor 100 nF" width="80"> <img src="../assets/manual/capacitor-10uf.png" alt="Capacitor 10 µF" width="80"> | 2 (1 de cada) | **Filtragem:** o `C1` (cerâmico) forma o filtro contra trepidação do botão no `GPIO 35`; o `C2` (eletrolítico, negativo no GND) estabiliza a polarização do `SCT-013-030` no `GPIO 39`. |
| **17** | Conector Jack P2 3,5 mm Fêmea (`J1`) | <img src="../assets/manual/jack-p2.png" alt="Conector jack P2" width="80"> | 1 | **Conexão do SCT-013-030:** conector fêmea para protoboard que recebe o plugue P2 do sensor de corrente. |
| **18** | Cabo de Força 2P (1,5 m) e Cabo USB de Dados | <img src="../assets/manual/cabo-plugue-2p.png" alt="Cabo com plugue 2P" width="80"> | 2 (1 de cada) | **Alimentação e ligações:** o cabo de força com plugue 2P liga o primário do `ZMPT101B` à tomada; o cabo USB de dados alimenta o ESP32 em 5 V e serve para gravar o software. |
| **19** | Protoboard 830 pontos (`PB1`) e Jumpers | <img src="../assets/manual/protoboard-jumpers.png" alt="Protoboard e jumpers" width="80"> | 1 conj. | **Plataforma de conexões:** protoboard de 830 furos, 40 jumpers macho-macho e 40 macho-fêmea de 20 cm, com GND comum a todos os módulos. |
| **20** | Potenciômetro Linear 10 kΩ (`B10K`, `E06`) | <img src="../assets/manual/potenciometro.svg" alt="Potenciômetro 10 kΩ" width="80"> | 1 | **Simulação de carga:** usado nos testes de bancada e na simulação do Wokwi para variar a carga de um equipamento. O software do protótipo físico atual não lê o potenciômetro, por isso ele não aparece no Guia de Montagem. |
| **21** | Sonda de Temperatura `DS18B20` (`T1`) *(Planejado)* | <img src="../assets/manual/sensor-temperatura-sonda.png" alt="Sonda DS18B20" width="80"> | 1 | **Monitoramento térmico por contato (planejado):** sonda digital em cápsula de aço inoxidável à prova d'água, com cabo de 1 m (faixa de -55 °C a +125 °C, protocolo 1-Wire), prevista para dutos de climatização e tubulações. |
| **22** | Sensor Ultrassônico `HC-SR04` (`US1`) *(Planejado)* | <img src="../assets/manual/hc-sr04.png" alt="Sensor HC-SR04" width="80"> | 1 | **Medição de nível de reservatório (planejado):** sensor ultrassônico de distância (2 cm a 400 cm) previsto para medir o nível de água em reservatórios. |
| **23** | Conjunto Hidráulico de Recirculação (`K1`, `P1`, `D1`) *(Material de demonstração)* | <img src="../assets/manual/minibomba-dc.png" alt="Minibomba DC" width="80"> <img src="../assets/manual/fonte-de-alimentacao.png" alt="Fonte USB 5 V" width="80"> | 1 conj. | **Circulação de água para testes de bancada:** relé 5 V (`K1`), minibomba DC de 3 a 6 V (`P1`), diodo `1N4007` de proteção (`D1`), fonte USB 5 V / 2 A só para a bomba, 1 m de mangueira, 2 espigões de 1/2" e um reservatório de 2 L. Faz a água passar pelo `YF-S201` em circuito fechado e não é ligado ao ESP32. |

<br>

#### 1.1.1. Dispositivos de Acesso (Smartphones e Desktops)

| Dispositivo | Perfil de Usuário | Finalidade Operacional |
| :--- | :--- | :--- |
| **Smartphone (Android / iOS)** | Técnico de Manutenção Predial | Acesso móvel à fila operacional de alertas em tempo real e confirmação rápida de atendimento em campo (RF01, RF07). Também é usado para configurar o Wi-Fi do dispositivo (Seção 4). |
| **Computador / Estação de Trabalho Desktop** | Coordenador de *Facilities* | Monitoramento consolidado D-1 de ativos prediais, identificação de anomalias operacionais e geração de relatórios de manutenção (RF01, RF10). |
| **Computador / Estação de Trabalho Desktop** | Consultor de Sustentabilidade | Acompanhamento de indicadores ESG normalizados (EUI em kWh/m² e WUI em m³/m²), comparação entre edifícios e exportação de dados em `.csv` (RF01, RF12, RF13). |

<br>

#### 1.1.2. Serviços em Nuvem, Rede, Softwares e Ambientes de Desenvolvimento

| Serviço / Software | Tipo | Finalidade na Solução |
| :--- | :--- | :--- |
| **Rede Sem Fio / Ponto de Acesso Wi-Fi 2,4 GHz** | Rede do Edifício | Liga o dispositivo à internet. Os requisitos da rede estão na Seção 1.2.1. |
| **Broker MQTT (EMQX Cloud Serverless)** | Servidor de Mensagens | Recebe e encaminha em tempo real as mensagens de medição enviadas pelos dispositivos e os comandos de alerta enviados pela plataforma. |
| **Backend (Node.js / Express)** | Servidor da Plataforma | Recebe as medições do broker, grava no banco de dados e entrega os dados ao painel web e ao assistente Luna. |
| **Banco de Dados (Supabase / PostgreSQL)** | Banco de Dados em Nuvem | Armazena o histórico de medições em PostgreSQL, com isolamento dos dados de cada cliente (*Row Level Security* - RLS). Também guarda as contas de acesso ao painel, com o perfil de cada pessoa. |
| **Dashboard Web e Mobile (Next.js / React na Vercel)** | Painel da Plataforma | Aplicação web acessada pelo navegador do computador ou do celular, com login por perfil, visão geral, ativos, alertas e limites de alerta (Seções 4.4 a 4.6). A publicação na Vercel está em andamento. |
| **Google Gemini** | Assistente Luna | Responde às perguntas feitas ao assistente da plataforma, por texto ou por voz. |
| **Arduino IDE 2.x / arduino-cli** | Ferramenta de Gravação e Manutenção | Programa usado pela equipe técnica para atualizar e gravar o software embarcado (firmware C++) nos ESP32, quando necessário. |

<br>

#### 1.1.3. O Que Mudou Desde a V1

A v1 do manual é a versão 0.4, entregue na Sprint 3 (19/11/2026). Desde então, a Seção 1.1 mudou nestes pontos:

* **MPU-6050:** deixou de ser planejado e foi montado na bancada. Agora mede a vibração como aceleração RMS (item 8).
* **Nomes e códigos:** todos os componentes passaram a usar os nomes e os códigos da tabela de componentes da arquitetura, os mesmos do Guia de Montagem.
* **Itens agrupados como na tabela de componentes:** leitor e cartão microSD (item 12), capacitores (item 16), cabos de força e USB (item 18) e as peças do conjunto hidráulico de demonstração (item 23). Os LEDs (item 10) e os resistores dos LEDs (item 15) passaram a ser itens separados.
* **Potenciômetro (`E06`):** que antes só aparecia nas notas, entrou na tabela (item 20).
* **Serviços (Seção 1.1.2):** entraram a rede Wi-Fi do edifício e o banco de dados com o nome da tabela de componentes; o serviço de ingestão em Python saiu, porque o backend passou a receber as medições diretamente.
* **Figura 1:** a legenda passou a indicar quais componentes a foto mostra.

### 1.2. Requisitos de Conectividade
*Esta seção detalha o tipo de rede sem fio, a necessidade de internet, os endereços e portas de comunicação, os navegadores compatíveis e as conexões locais necessários para instalar e operar a plataforma EcoFluxo de forma contínua e segura.*

#### 1.2.1. Rede Wi-Fi Suportada pelo Dispositivo
- **Padrão e frequência:** O controlador ESP32 conecta-se exclusivamente a redes Wi-Fi na frequência de **2,4 GHz** (padrão **IEEE 802.11 b/g/n**). Redes que operam apenas em **5 GHz não são compatíveis** com o dispositivo.
- **Tipo de autenticação:** A rede deve utilizar nome da rede (SSID) e senha padrão (**WPA2/WPA3 Pessoal**). Redes corporativas que exigem login individual com usuário e senha ou certificado digital (autenticação *Enterprise* / 802.1X) **não são aceitas**.
- **Cobertura no local de instalação:** Antes de fixar o equipamento, confirme que o sinal Wi-Fi de 2,4 GHz chega com estabilidade até a sala técnica, casa de máquinas ou quadro elétrico onde o módulo será instalado.

#### 1.2.2. Necessidade de Conexão com a Internet e Contingência Offline
- **Conexão com a internet obrigatória para operação em nuvem:** **Sim**, a rede Wi-Fi utilizada pelo dispositivo precisa ter acesso ativo à internet para:
1. Enviar em tempo real as medições coletadas para o servidor de mensagens (**broker MQTT**) na nuvem;
2. Sincronizar automaticamente a data e a hora do dispositivo via internet (**NTP**), garantindo o registro correto dos horários de cada leitura no fuso de Brasília (UTC-3);
3. Permitir que técnicos, coordenadores e consultores acessem o **painel web (dashboard)** e os dados armazenados na plataforma em nuvem.
- **Funcionamento durante quedas de Wi-Fi ou internet (contingência local):** Se o Wi-Fi ou a internet falharem temporariamente, **a máquina monitorada continua operando normalmente** e o dispositivo não perde os registros: o ESP32 segue exibindo os valores no visor LCD local e gravando as medições em ordem cronológica no cartão **MicroSD (FAT32)** interno. *(A retransmissão automática desses dados gravados no cartão após o restabelecimento da conexão está prevista para versões futuras.)*

#### 1.2.3. Endereço e Porta do Broker MQTT (Comunicação em Tempo Real)
- **Serviço utilizado:** **EMQX Cloud** (plano *Serverless*, instância `jll-ecofluxo`, hospedada na região AWS `us-east-1`), com comunicação criptografada (TLS/SSL) e usuário e senha individuais para cada dispositivo.
- **Endereço e porta para o dispositivo (ESP32) e servidor da plataforma:** `mqtts://kf92b66e.ala.us-east-1.emqxsl.com`, **porta `8883`** (TCP sobre TLS/SSL, utilizando o certificado de autoridade `emqxsl-ca.crt` / DigiCert Global Root G2).
- **Endereço e porta para acompanhamento técnico via navegador (MQTTX Web):** `wss://kf92b66e.ala.us-east-1.emqxsl.com` (caminho `/mqtt`), **porta `8084`** (WebSocket seguro / WSS).
- **Comportamento de comunicação:** O dispositivo utiliza o protocolo **MQTT v3.1.1** com garantia de entrega **QoS 1** (o servidor confirma o recebimento de cada mensagem) e envia medições a cada **10 segundos** na configuração de bancada (com intervalo de 30 segundos previsto para operação contínua). O único comando recebido pelo equipamento destina-se ao alerta luminoso nos LEDs (`led_alerta`), sem atuação direta nem desligamento de máquinas prediais.
- **Estrutura de tópicos MQTT:**
- **Telemetria contínua:** `jll/{propriedade_id}/{ativo_id}/telemetria` (campos: `device_id`, `sensor_id`, `timestamp_coleta`, `tipo_medicao`, `valor`, `unidade`, `status`).
- **Estado de conexão:** `jll/{propriedade_id}/{ativo_id}/status` (`online` ou `offline`).
- **Evento do botão físico:** `jll/{propriedade_id}/{ativo_id}/evento/botao`.
- **Comando recebido pelo dispositivo:** `jll/{propriedade_id}/{ativo_id}/comando` (`led_alerta`).

#### 1.2.4. Resumo de Endereços e Portas para Liberação pela TI do Edifício
Caso a rede predial possua bloqueios ou *firewall*, a equipe de TI deve liberar o acesso de saída (*outbound*) aos seguintes destinos:

| Serviço / Finalidade | Endereço / Servidor | Protocolo e Porta | Quem Utiliza |
| :--- | :--- | :--- | :--- |
| **Broker MQTT (Telemetria e Comandos)** | `kf92b66e.ala.us-east-1.emqxsl.com` | **TCP `8883`** (MQTT com TLS/SSL) | Dispositivo ESP32 e Backend |
| **Broker MQTT (Diagnóstico Web - MQTTX)** | `kf92b66e.ala.us-east-1.emqxsl.com` (`/mqtt`) | **TCP `8084`** (WSS - WebSocket TLS) | Navegador da equipe técnica (testes) |
| **Sincronização de Relógio (NTP)** | `pool.ntp.br` e `a.st1.ntp.br` | **UDP `123`** (NTP, fuso UTC-3) | Dispositivo ESP32 |
| **Dashboard Web e APIs em Nuvem** | Plataforma Web (Vercel) e Banco (Supabase) | **TCP `443`** (HTTPS) | Navegador dos usuários e Servidor |

#### 1.2.5. Navegadores e Requisitos para Acesso ao Dashboard Web
- **Navegadores compatíveis (em uma das duas versões mais recentes de cada):**
- **Computador (Windows, macOS ou Linux):** **Google Chrome** ou **Microsoft Edge**.
- **Celular Android:** **Google Chrome**.
- **iPhone (iOS):** **Safari**.
- **Requisitos de acesso:** Conexão ativa com a internet (protocolo **HTTPS**, porta **443**), **cookies habilitados** no navegador (necessários para manter o login seguro da sessão) e tela com largura mínima de **360 px** (a interface adapta-se de celulares a monitores desktop sem rolagem horizontal).
- **Endereço de acesso:** O painel web (hospedado na **Vercel**) deve ser acessado pelo link oficial do ambiente publicado fornecido pela equipe técnica ou coordenação responsável pela implantação.

#### 1.2.6. Checklist Rápido de Conectividade Antes da Instalação
1. Confirmar que há rede Wi-Fi **2,4 GHz** com nome (SSID) e senha no local de instalação do sensor.
2. Verificar se a rede possui **acesso à internet** e se as portas **8883 (TCP)**, **123 (UDP)** e **443 (TCP)** estão liberadas pela TI do edifício.
3. Garantir que o usuário possui um dos **navegadores compatíveis** (Chrome, Edge ou Safari atualizados) com cookies habilitados para acessar o dashboard.

#### 1.2.7. Barramentos e Conexões Físicas Locais (Hardware do Dispositivo)
- **Barramento I2C Principal (`Wire` - 100 kHz):** Comunicação entre o ESP32 e o Display LCD 16×2 (endereço `0x27`) utilizando `GPIO 21` (SDA) e `GPIO 22` (SCL).
- **Barramento I2C Secundário (`Wire1` - 100 kHz):** Barramento dedicado para o sensor ambiental `AHT10` (endereço `0x38`), o sensor de distância `VL53L0X` (`0x29`) e o sensor de vibração `MPU-6050` (`0x68`) nos pinos `GPIO 16` (SDA) e `GPIO 17` (SCL).
- **Barramento SPI (`VSPI`):** Linhas de leitura e escrita dedicadas (`CS = GPIO 5`, `SCK = GPIO 18`, `MISO = GPIO 19`, `MOSI = GPIO 23`) para comunicação direta com o módulo de cartão MicroSD.
- **Entradas Analógicas (ADC) e Digitais:** `YF-S201` (`GPIO 27` com divisor `2 × 10 kΩ`), botão de troca de tela (`GPIO 35` com filtro RC `2 × 10 kΩ + 100 nF`), `SCT-013-030` (`GPIO 39`), `ZMPT101B` (`GPIO 36`) e sensor de vazamento (`GPIO 34`).
- **Barramento 1-Wire (planejado):** Comunicação digital de fio único prevista para a sonda de temperatura blindada `DS18B20`.

---

## 2. Guia de Montagem

> 📌 **Cronograma de Preenchimento:**
> * **Entrega Oficial e Consolidada:** Sprint 4 - O protótipo físico estará montado e integrado.
> * **Refinamento Final:** Sprint 5.

Descreva passo a passo como montar fisicamente os dispositivos IoT de sua solução, mencionando os componentes listados na Seção 1. Utilize diagramas, esquemáticos elétricos (Fritzing/Wokwi) e fotografias para ilustrar o processo de montagem. Liste também todas as ferramentas necessárias.

*Fonte: Exemplo, 2026.*

**Tabela de Ferramentas e Insumos Exclusos (Exemplo de Preenchimento):**

| Item | Ferramenta / Insumo | Quantidade Recomendada | Aplicação no Processo de Montagem |
| :---: | :--- | :---: | :--- |
| **1** | Furadeira Elétrica | 1x | Perfuração da superfície para fixação das bases. |
| **2** | Buchas de Fixação | Conforme necessidade | Suporte de fixação em paredes ou pisos rígidos. |
| **3** | Parafusos Phillips | Conforme necessidade | Fixação física do suporte. |
| **4** | Lápis de Marcação | 1x | Demarcação dos pontos de furação na superfície. |
| **5** | Chave de Fenda Plana ($\ominus$) | 1x | Ajuste e aperto de parafusos de fenda simples. |
| **6** | Chave de Fenda Cruzada ($\oplus$ / Phillips) | 1x | Ajuste de parafusos de cabeça cruzada. |
| **7** | Punção / Perfurador Guia | 1x | Marcação inicial de centro antes de furar. |

### Passo a Passo para Montagem Física:
1. **Etapa 1:** Marque o local de fixação utilizando o lápis de marcação.
2. **Etapa 2:** Realize a perfuração na superfície com a furadeira e insira as buchas de fixação.
3. **Etapa 3:** Fixe a base circular alinhando os parafusos e utilizando a chave de fenda adequada ($\oplus$ ou $\ominus$).
4. **Etapa 4:** Faça as conexões elétricas e encaixe os módulos nos divisores de sinal/alimentação.

---

## 3. Guia de Instalação

> 📌 **Cronograma de Preenchimento:**
> * **Entrega Oficial e Consolidada:** Sprint 4.
> * **Refinamento Final:** Sprint 5.

Descreva passo a passo como instalar os dispositivos IoT no espaço físico adequado, conectando-os à rede, de acordo com o que foi levantado com seu parceiro de projeto.

* **Posicionamento e Alcance:** Especifique propriedades, limites e alcance do dispositivo em relação ao espaço destinado (ex.: distância máxima do roteador, altura de fixação).
* **Grau de Proteção e Ambiente:** Especificações de proteção elétrica/invólucro (ex.: grau IP contra água e poeira em ambiente externo).
* **Instalação do Firmware/Software:** Especifique como gravar ou atualizar os softwares no microcontrolador/dispositivo.

---

## 4. Guia de Configuração

> 📌 **Cronograma de Preenchimento:**
> * **Entrega Oficial e Consolidada:** Sprint 4.
> * **Refinamento Final:** Sprint 5.

Nesta parte você coloca o dispositivo na internet e confere se os dados estão chegando ao painel. Você só vai precisar de um celular. São quatro etapas: ligar o dispositivo ao Wi-Fi do prédio (4.2), conferir se ele chegou ao servidor (4.3), entrar no painel (4.4) e encontrar o equipamento (4.5). No fim, a Seção 4.6 mostra como o gestor ajusta os limites de alerta.

### 4.1. O que você precisa

* O dispositivo já montado e instalado (Seções 2 e 3).
* Um celular com Wi-Fi.
* O nome e a senha do Wi-Fi do prédio. A rede precisa ser de **2,4 GHz**. Redes só de 5 GHz e redes em que cada pessoa entra com o próprio usuário e senha não funcionam (Seção 1.2.1). Na dúvida, pergunte à TI do prédio.
* A senha da rede **EcoFluxo**. É a rede que o próprio dispositivo cria durante a configuração. A equipe técnica entrega essa senha junto com o dispositivo; por segurança, ela não aparece neste manual.
* O link do painel EcoFluxo e o seu login (e-mail e senha), que a equipe técnica ou a coordenação passam para você.

### 4.2. Ligar o dispositivo ao Wi-Fi do prédio

1. Ligue o dispositivo (Seção 3.5) e espere uns 10 segundos, até aparecerem números no display.
2. Aperte o botão e **segure por 10 segundos**, sem soltar. O display passa a mostrar `Wi-Fi EcoFluxo` e `4.3.2.1`, o LED verde fica aceso e o azul começa a piscar (Figura 18). O dispositivo continua medindo normalmente enquanto isso.
3. No celular, abra o Wi-Fi e entre na rede **EcoFluxo**, com a senha que a equipe técnica passou.
4. A página de configuração abre sozinha (Figura 19). Se não abrir, abra o navegador do celular e digite `http://4.3.2.1`. Se aparecer "Procurando redes...", espere alguns segundos.
5. Em **Rede encontrada**, escolha o Wi-Fi do prédio. O número ao lado do nome mostra a força do sinal: quanto mais perto de zero, mais forte (por exemplo, -58 é mais forte que -74). Se a rede não aparecer, toque em **Procurar redes de novo**. Se for uma rede escondida, digite o nome dela em **Ou digite o nome da rede**.
6. Digite a senha do Wi-Fi em **Senha** e toque em **Salvar e conectar**.
7. A página mostra **Rede salva** (Figura 20). Em uns 2 segundos, a rede EcoFluxo some e o dispositivo entra no Wi-Fi do prédio, sem precisar reiniciar. O celular volta sozinho para a rede dele.
8. Olhe os LEDs: o azul para de piscar. Se o LED amarelo acender, o dispositivo não conseguiu entrar no Wi-Fi. As causas mais comuns são senha errada, rede de 5 GHz ou sinal fraco no local. Repita a partir do passo 2.

*Figura 18: Display e LEDs com a configuração do Wi-Fi aberta.*
![Figura 18 - Display com a configuração do Wi-Fi aberta](../assets/manual/configuracao/lcd-portal-aberto.svg)
*Fonte: Elaborado pelos autores (2026).*

*Figura 19: Página de configuração do Wi-Fi no celular (reprodução com nomes de rede de exemplo).*
![Figura 19 - Página de configuração do Wi-Fi](../assets/manual/configuracao/portal-pagina.png)
*Fonte: Elaborado pelos autores (2026).*

*Figura 20: Confirmação de que a rede foi salva.*
![Figura 20 - Rede salva](../assets/manual/configuracao/portal-rede-salva.png)
*Fonte: Elaborado pelos autores (2026).*

> **Bom saber:**
> * O dispositivo guarda a rede salva. Ela continua valendo depois de desligar o dispositivo.
> * Se você abrir a configuração e não salvar nada, ela fecha sozinha depois de 5 minutos e o dispositivo volta para a rede de antes. Para fechar antes, segure o botão por mais 10 segundos.
> * Se a página mostrar **Senha inválida**, confira a senha (ela tem de 8 a 63 caracteres), toque em **Voltar** e digite de novo.

### 4.3. Conferir se o dispositivo chegou ao servidor

Aqui não há nada para configurar: o endereço do servidor que recebe as medições já vem gravado no dispositivo. Assim que entra no Wi-Fi, ele acerta o relógio pela internet, se conecta ao servidor e passa a mandar as medições a cada 10 segundos. Se o servidor cair, o dispositivo tenta de novo sozinho.

Para saber se deu certo, olhe os LEDs e compare com a Tabela 8. O LED branco pisca o tempo todo nesta versão, e isso é normal.

**Tabela 8: LEDs durante a configuração**

| O que você vê | O que quer dizer | O que fazer |
| :--- | :--- | :--- |
| Só o verde aceso (fora o branco) | Tudo conectado | Seguir para a Seção 4.4. |
| Amarelo aceso | O dispositivo não entrou no Wi-Fi | Refazer a Seção 4.2. Conferir se a rede é de 2,4 GHz, se a senha está certa e se o sinal chega ao local. |
| Amarelo e azul acesos | O Wi-Fi funciona, mas o dispositivo não chega ao servidor | Conferir se o Wi-Fi tem internet. Se tiver, pedir à TI do prédio para liberar o acesso do dispositivo (veja o quadro abaixo). |
| Verde aceso e azul piscando | A configuração do Wi-Fi ainda está aberta | Terminar a Seção 4.2 ou segurar o botão por 10 segundos para fechar. |

> **Para a TI do prédio:** o dispositivo precisa de saída liberada para o servidor `kf92b66e.ala.us-east-1.emqxsl.com` na porta `8883` (TCP) e para os servidores de horário na porta `123` (UDP). A lista completa está na Seção 1.2.4.

### 4.4. Entrar no painel

1. No celular ou no computador, abra o link do painel EcoFluxo. Use o Chrome ou o Edge no computador, o Chrome no Android ou o Safari no iPhone (Seção 1.2.5).
2. Na tela de entrada (Figura 21), digite o seu **e-mail institucional** e a sua **senha** e toque em **Entrar**. O painel não tem cadastro: as contas são criadas pela equipe técnica, já com o perfil de cada pessoa.
3. Se esqueceu a senha, toque em **Esqueceu a senha?** e siga o e-mail que você vai receber.
4. Cada perfil entra direto na sua própria tela:
   * **Gestor(a) de facilities:** a **Visão geral** (Figura 22), com o consumo, os alertas e o estado dos equipamentos do prédio.
   * **Consultor(a) de sustentabilidade:** os **Indicadores de consumo**, com a comparação entre prédios e a exportação dos dados.
   * **Técnico(a) de manutenção:** a tela de campo, com os alertas que esperam atendimento.

*Figura 21: Tela de entrada do painel EcoFluxo.*
![Figura 21 - Tela de entrada do painel](../assets/manual/configuracao/painel-login.jpeg)
*Fonte: Elaborado pelos autores (2026).*

*Figura 22: Visão geral do painel, no perfil de gestor(a) de facilities.*
![Figura 22 - Visão geral do painel](../assets/manual/configuracao/painel-visao-geral.jpeg)
*Fonte: Elaborado pelos autores (2026).*

### 4.5. Encontrar o equipamento e conferir os dados

1. No perfil de gestor(a), toque em **Ativos**, no menu de cima.
2. Procure na lista o equipamento que o dispositivo está medindo.
3. Na coluna **Atualizado**, o horário deve ser de poucos segundos atrás, e o estado não pode ser `Desconectado`.
4. Toque no equipamento para ver os detalhes. Confira se os valores batem com os do display do dispositivo.

Se aparecer o aviso **"Bancada sem conexão"** na Visão geral (como na Figura 22) ou se o equipamento continuar como `Desconectado`, olhe os LEDs do dispositivo (Tabela 8) e confira o Wi-Fi do prédio. Se o equipamento nem aparecer na lista, peça à coordenação de *facilities* para cadastrar o dispositivo.

### 4.6. Ajustar os limites de alerta (gestor)

Os limites dizem a partir de que valor uma medição vira alerta. Só o perfil de gestor(a) pode mudar.

1. No menu da esquerda, toque em **Limites de alerta** (Figura 23).
2. Cada medição mostra uma barra com três faixas: verde (**Normal**, sem alerta), amarela (**Atenção**, alerta para o técnico) e vermelha (**Crítico**, alerta com prioridade).
3. Toque em **Editar** na medição que quer mudar, ajuste os valores e salve.
4. O valor novo já vale a partir da próxima leitura, sem mexer no dispositivo. Enquanto ninguém mudar, valem os valores-padrão das normas, que aparecem ao lado de cada medição.

*Figura 23: Tela de limites de alerta, com as faixas de cada medição.*
![Figura 23 - Limites de alerta](../assets/manual/configuracao/painel-limites.jpeg)
*Fonte: Elaborado pelos autores (2026).*

---

## 5. Guia de Operação

> 📌 **Cronograma de Preenchimento:**
> * **Entrega Oficial e Consolidada:** Sprint 4.
> * **Refinamento Final:** Sprint 5.

Descreva os fluxos de operação entre interface e dispositivos IoT. Utilize fotografias, prints de tela e/ou desenhos técnicos para ilustrar os processos.

* **Leitura de Sensores:** Indique o funcionamento das telas e como fazer a leitura dos dados coletados pelos sensores em tempo real.
* **Acionamento de Atuadores:** Descreva como disparar ações no ambiente através dos atuadores (ex.: botões no dashboard, regras automáticas).
* **Reconhecimento de Estados do Sistema:** Explique os sinalizadores do sistema (ex.: LEDs de status indicando conexão Wi-Fi, erros ou transmissão de dados).
* **Tratamento de Imprecisões e Erros:** Indique informações relacionadas à imprecisão de leituras/localizações e como o usuário deve contornar tais situações.

---

## 6. Como Descartar Este Dispositivo

> 📌 **Cronograma de Preenchimento:**
> * **Rascunho / Planejamento:** Sprint 3 - Definição dos materiais do MVP, vida útil estimada, riscos de toxicidade e orientações práticas de descarte consciente.
> * **Entrega Oficial e Consolidada:** Sprint 4 - Alinhado com os conteúdos de sustentabilidade e impacto ambiental da tecnologia (Semana 7).
> * **Refinamento Final:** Sprint 5.

Alinhado aos compromissos socioambientais (ESG) da JLL e aos requisitos de certificações prediais (como o selo *LEED O+M - Operação e Manutenção*), nenhum componente da plataforma EcoFluxo deve ser descartado no lixo comum ao fim de sua operação.

Este plano foi estruturado para orientar o **Técnico de Manutenção Predial** na desinstalação segura em campo e apoiar a **Coordenadora de Facilities** e o **Consultor de Sustentabilidade** na gestão do ciclo de vida e rastreabilidade ambiental dos ativos, em conformidade com a Política Nacional de Resíduos Sólidos (**Lei Federal nº 12.305/2010**, Decreto nº 10.240/2020) e com a norma técnica **ABNT NBR 16156:2013** (*Manufatura reversa de resíduos eletroeletrônicos*).

### 6.1. Riscos do Descarte Incorreto (Materiais Tóxicos e Impacto Ambiental Imediato)

O descarte de equipamentos eletrônicos no lixo comum, em aterros sanitários ou a sua queima irregular gera riscos graves e imediatos à saúde pública e ao meio ambiente:

* **Contaminação de Solo e Lençóis Freáticos por Metais Pesados:** Placas de circuito impresso (ESP32, sensores, módulos e display LCD) contêm soldas metálicas e microcomponentes com traços de **chumbo, estanho, cádmio, níquel e cobre**. Quando expostos à chuva e ao chorume em aterros comuns, esses metais lixiviam (escorrem com a água para o solo) e contaminam rios e lençóis freáticos de forma irreversível, acumulando-se nos seres vivos (efeito bioacumulativo).
* **Emissão de Gases Cancerígenos (Dioxinas e Furanos):** Os fios, jumpers e cabos USB possuem revestimento em **PVC (policloreto de vinila)**, e as placas eletrônicas contêm **retardantes de chama bromados (BFRs)**. Se queimados em descartes clandestinos, liberam fumaça altamente tóxica composta por dioxinas, furanos e ácido clorídrico, causando danos respiratórios imediatos e poluição atmosférica persistente.
* **Vazamento de Eletrólitos e Risco Químico Imediato:** Fontes de alimentação (5V 2A) contêm **capacitores eletrolíticos** com fluidos químicos ácidos/corrosivos que causam queimaduras químicas em contato com a pele e contaminação imediata do solo em caso de rompimento físico da carcaça.
* **Microplásticos e Degradação Lenta:** Invólucros de plásticos industriais (poliamida PA66, ABS e silicone) levam séculos para se decompor e fragmentam-se em microplásticos nocivos à fauna caso não sejam triados para reciclagem mecânica.

### 6.2. Orientações Práticas para Desinstalação Segura (Passo a Passo para o Técnico)

Antes de encaminhar qualquer peça para descarte ou substituição, o técnico de manutenção deve executar os seguintes cuidados em campo:

1. **Desenergização Total (Desligar da Tomada):** Desligue a fonte de alimentação USB 5V e o cabo com plugue 2P do módulo `ZMPT101B` da tomada elétrica, e desconecte o cabo do ESP32 antes de tocar nas placas ou módulos.
2. **Remoção Segura do Sensor Elétrico (NR-10):** Utilize luvas isolantes para destravar e abrir a garra bipartida (*split-core*) do sensor `SCT-013-030` no quadro elétrico. Como o sensor é não invasivo, não há necessidade de cortar cabos nem interromper o circuito principal, mas a área energizada exige atenção às normas de segurança.
3. **Fechamento da Água e Esvaziamento das Mangueiras (Purga):** Feche o registro da tubulação de água antes de desrosquear o sensor de fluxo YF-S201. Esgote toda a água restante das mangueiras para evitar respingos em placas eletrônicas e curtos-circuitos residuais durante o transporte.
4. **Retirada da Sonda Térmica e Módulos:** Remova a sonda metálica DS18B20 (planejada para etapas futuras), se estiver instalada, dos dutos de ar-condicionado e seque a cápsula de aço inox. Desencaixe os módulos da protoboard com cuidado para não entortar pinos que possam ser reutilizados.
5. **Proteção e Sanitização de Dados (LGPD):** Remova o cartão MicroSD e realize a limpeza completa (formatação para apagar todos os arquivos) antes do descarte. Caso o cartão esteja corrompido e não permita leitura, inutilize-o fisicamente antes de entregá-lo como lixo eletrônico.

### 6.3. Materiais, Vida Útil Estimada, Riscos e Método de Descarte

A tabela a seguir detalha todos os materiais físicos utilizados no MVP, indicando **quando** o componente deve ser substituído/descartado (vida útil), os **riscos específicos** caso seja descartado errado e **como fazer** o descarte correto na prática:

| Material | Vida útil estimada | Riscos do Descarte Incorreto | Método de Descarte |
| :--- | :--- | :--- | :--- |
| **Placas Eletrônicas e Semicondutores**<br>*(ESP32 DevKit, Display LCD 16x2 I2C, Leitor MicroSD, Módulo Relé 5V, sensores AHT10, VL53L0X, ZMPT101B, sensor de vazamento, MPU-6050 e o sensor planejado HC-SR04 - Fibra de vidro FR-4, resina epóxi, cobre, estanho, silício e soldas)* | **5 a 10 anos** de operação contínua.<br>*Momento do descarte:* quando houver oxidação irreversível por umidade, queima de regulador de tensão, perda permanente de Wi-Fi ou falha definitiva de leitura nos barramentos (I2C/SPI). | Contém **metais pesados** (traços de chumbo, estanho e cobre) e **retardantes de chama bromados (BFRs)** que contaminam lençóis freáticos por lixiviação e emitem gases tóxicos se incinerados. | **Não jogar no lixo comum.** Acondicionar em caixa seca/antiestática para evitar quebra e entregar em **Ecopontos** ou empresas certificadas em manufatura reversa de E-Lixo (REEE - ABNT NBR 16156). |
| **Sensor de Fluxo de Água (YF-S201)**<br>*(Corpo em poliamida/nylon PA66, hélice com ímã de neodímio, sensor de efeito Hall e placa resinada)* | **3 a 5 anos** (~30.000 a 50.000 horas de fluxo).<br>*Momento do descarte:* travamento irreversível da hélice por incrustação calcária, desgaste do eixo ou desvio de calibração superior a ±10% na medição de litros. | O corpo plástico demora séculos para se decompor gerando **microplásticos**, enquanto o conjunto magnético interno e o circuito Hall contêm metais pesados que contaminam o solo. | Escoar toda a água residual, embalar em saco plástico limpo e encaminhar para ponto de coleta de **E-Lixo (REEE)** para separação mecânica do polímero PA66, do ímã e da placa eletrônica. |
| **Sensor de Corrente Não Invasivo (SCT-013-030)**<br>*(Núcleo magnético de ferrite/aço silício, enrolamento de cobre, resistor interno e carcaça em plástico ABS)* | **10 a 15 anos** (sensor passivo sem partes móveis).<br>*Momento do descarte:* quebra da trava mecânica bipartida (impedindo fechamento perfeito do núcleo) ou ressecamento/rompimento do isolamento do cabo. | Risco de contaminação do solo por metais do núcleo de ferrite e cobre, além de degradação lenta da carcaça em ABS em aterros comuns. | Enrolar o cabo sem dobrar o plugue P2 e encaminhar para coleta de **E-Lixo / Sucata Eletromecânica**, onde o núcleo de ferrite e o fio de cobre são recuperados integralmente. |
| **Sonda de Temperatura Inox (DS18B20)** *(planejada)*<br>*(Cápsula em aço inoxidável AISI 304, resina epóxi vedante, chip térmico interno e cabo PVC)* | **5 a 8 anos** em operação térmica predial.<br>*Momento do descarte:* perda de vedação (infiltração de umidade na cápsula), rachadura do cabo ou falha contínua com aviso `SEM LEITURA` no visor LCD (registrado como `STATUS_SENSOR_FAULT` no sistema). | O cabo de PVC libera **dioxinas tóxicas** se queimado, e o chip semicondutor selado na ponta contém elementos nocivos ao solo se descartado em aterros sem triagem. | Secar a sonda e descartar como **Resíduo Eletroeletrônico (E-Lixo)** em ponto autorizado para separação do aço inox reciclável e da fração eletrônica. |
| **Minibomba Submersível DC (3-6V)**<br>*(Motor elétrico interno com bobina de cobre, ímãs permanentes, eixo e carcaça plástica)* | **1 a 3 anos** (~2.000 a 5.000 horas em bancada).<br>*Momento do descarte:* perda acentuada da pressão/vazão nominal, travamento do rotor ou superaquecimento da carcaça durante o acionamento. | Risco de oxidação acelerada das bobinas de cobre e liberação de resíduos de lubrificantes internos do motor no solo ou na água em caso de descarte em lixo comum. | Secar completamente a bomba por 24 horas antes de embalar e destinar à **coleta de E-Lixo / Sucata Mecatrônica** para recuperação de cobre e polímeros. |
| **Fonte de Alimentação USB (5V 2A)**<br>*(Transformador de ferrite, placa de potência, capacitores eletrolíticos e carcaça termoplástica)* | **3 a 5 anos** em operação ininterrupta (24/7).<br>*Momento do descarte:* aquecimento anormal ao toque, queda de tensão abaixo de 4,7V (causando falhas na minibomba) ou estufamento/ruído interno. | **Risco químico imediato:** capacitores eletrolíticos rompidos vazam **eletrólitos tóxicos e corrosivos** no solo, além de possuírem metais pesados na placa de potência. | **Nunca abrir a carcaça da fonte** (risco de choque elétrico residual nos capacitores). Entregar inteira em postos de **logística reversa de eletroeletrônicos** (coletores em lojas ou Ecopontos). |
| **Cartão de Memória MicroSD (16GB)**<br>*(Pastilha de silício NAND Flash, contatos banhados a ouro/cobre e encapsulamento em resina epóxi)* | **3 a 5 anos** (~10.000 a 100.000 ciclos de escrita, considerando ~2,8 MB/dia no perfil de água).<br>*Momento do descarte:* quando ocorrerem erros contínuos de escrita/montagem (LEDs **Verde + Amarelo** ou **Verde + Amarelo + Azul** acesos e aviso `SD!` no visor LCD mesmo após reformatar em FAT32). | Acúmulo de microrresíduos semicondutores não biodegradáveis com traços metálicos e **risco de vazamento de dados operacionais** do edifício (violação à LGPD) se descartado intacto. | Realizar formatação segura (sobrescrita) antes do descarte. Se inoperante, quebrar fisicamente o chip e depositar em **coletores de E-Lixo de pequeno porte**. |
| **Cabos, Jumpers, Protoboard e Componentes Passivos**<br>*(Cobre estanhado, isolamento em PVC, cabo com plugue 2P do ZMPT101B, plástico ABS, LEDs, resistores de 10 kΩ, 6,8 kΩ, 220 Ω e 100 Ω, diodo 1N4007, capacitor cerâmico 100 nF, capacitor eletrolítico 10 µF, conector jack P2, botão tátil e potenciômetro)* | **5 a 10 anos** (ou após dezenas de remontagens).<br>*Momento do descarte:* oxidação severa dos pinos causando mau contato, perda de pressão nos contatos metálicos da protoboard, queima dos LEDs/diodo ou fios quebrados internamente. | Queima irregular de cabos de PVC emite **gás clorídrico e dioxinas cancerígenas**; o cobre oxidado contamina o solo se jogado em aterros comuns. | Separar cabos e jumpers para **cooperativas de reciclagem de fiação** (recuperação do cobre). Protoboards, capacitores, semicondutores passivos e LEDs queimados devem ser depositados juntos na fração de **E-Lixo**. |
| **Mangueiras de Silicone, Conectores BSP e Reservatório de Bancada**<br>*(Silicone flexível atóxico, plástico/latão dos espigões de 1/2" e garrafa PET de 2 L)* | **2 a 4 anos** de exposição hidráulica (reservatório PET reaproveitado até apresentar fissuras ou opacidade).<br>*Momento do descarte:* ressecamento, perda de elasticidade, fissuras com vazamento nas conexões ou acúmulo irreversível de algas/biofilme interno. | Elastômeros e plásticos não degradáveis que entopem redes pluviais e contribuem para a poluição física do solo e corpos d'água por décadas. | Higienizar e secar para remover água e resíduos biológicos. Encaminhar o reservatório PET para **coleta seletiva de plásticos**, mangueiras para **reciclagem de elastômeros/polímeros** e conectores metálicos para **coleta seletiva de metais**. |

### 6.4. Logística Reversa, Economia Circular e Auditoria ESG (JLL)

Para assegurar que o descarte não gere passivos ambientais ao edifício e gere valor para os relatórios de sustentabilidade:

1. **Canais Oficiais de Logística Reversa:** Todo o E-Lixo segregado deve ser entregue pelo técnico em pontos de coleta geridos por entidades homologadas pelo Ministério do Meio Ambiente (como **Green Eletron** e **ABREE**) ou em Ecopontos municipais, sem custo adicional para a administração predial.
2. **Reuso e Economia Circular (Antes do Descarte):** Caso apenas um sensor tenha atingido o fim da vida útil (ex.: desgaste da hélice do YF-S201), **não descarte o conjunto inteiro**. Módulos saudáveis como o ESP32, display LCD, protoboard e sensor AHT10 devem ser testados em bancada, higienizados e mantidos no estoque de reposição do edifício.
3. **Registro para Auditoria LEED / ESG:** A Coordenadora de *Facilities* e o Consultor de Sustentabilidade devem registrar a data de substituição e o comprovante/protocolo de entrega nos pontos de logística reversa, garantindo comprovação documental para auditorias de certificações prediais (**LEED O+M**).

---

## 7. Troubleshooting

> 📌 **Cronograma de Preenchimento:**
> * **Entrega Oficial e Consolidada:** Sprint 4.
> * **Refinamento Final:** Sprint 5 - Atualização com base nos problemas encontrados durante os testes de guerrilha com usuários.

Liste as situações de falha mais comuns da sua solução (tais como falta de conectividade, falta de bateria, componente inoperante etc.) e indique ações para solução desses problemas.

| # | Problema | Possível Solução |
| :---: | :--- | :--- |
| **1** | Falta de conectividade com a rede Wi-Fi | Verificar se as credenciais cadastradas estão corretas e aproximar o dispositivo do roteador. |
| **2** | Perda de comunicação com o Broker MQTT | Checar o endereço e porta do servidor broker na Seção 4 e reiniciar o microcontrolador. |
| **3** | Sensor apresentando dados zerados ou inconsistentes | Verificar se há jumpers soltos no circuito conforme o Guia de Montagem (Seção 2). |
| **4** | Atuador não responde aos comandos da interface | Confirmar se a alimentação do módulo atuador está ligada e se os tópicos MQTT estão alinhados. |
| **5** | Dispositivo não liga / Ausência de energia | Verificar a integridade dos cabos de alimentação, tomada ou nível de carga da bateria. |

<br><br>