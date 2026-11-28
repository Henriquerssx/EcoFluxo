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
| 28/11/2026 | 0.11 | Heitor Goulart | Preenchimento da Seção 5 (Guia de Operação) em linguagem simples: ligar e desligar, leitura do display e dos LEDs sem internet, painel por perfil, recebimento e atendimento de alertas pelo app de campo, diferença entre alerta, aviso e teste do LED, e tabela "o que aparece, o que quer dizer e o que fazer" (Card #179) |

---

## 1. Componentes e Recursos

> 📌 **Cronograma de Preenchimento:**
> * **Rascunho / Planejamento:** Sprint 3 - Definição dos componentes, sensores e arquitetura de rede.
> * **Entrega Oficial e Consolidada:** Sprint 4.
> * **Refinamento Final:** Sprint 5.

### 1.1. Componentes Externos

A solução EcoFluxo integra sensores para monitoramento operacional dos ativos prediais, combinando diferentes abordagens de medição. É importante destacar que **nem todos os sensores da solução são não invasivos**: enquanto o sensoriamento elétrico adota medição não invasiva (sensor de corrente tipo split-core SCT-013, sem necessidade de seccionar cabos), a medição hidrométrica do protótipo atual utiliza o sensor de fluxo em linha YF-S201 (**invasivo**, rosqueado diretamente na tubulação de água), escolha adotada pela viabilidade econômica e custo de aquisição significativamente mais acessível para a bancada em comparação a medidores ultrassônicos externos (*clamp-on*).

O sistema conta ainda com um controlador local responsável por ler e processar os dados no próprio ambiente (ESP32), um painel local de diagnóstico rápido e uma plataforma em nuvem acessível pelo celular ou computador. Abaixo estão detalhados os componentes físicos fornecidos no kit (Figura 1 e Tabela 1), os equipamentos utilizados por cada perfil de usuário e os serviços digitais que sustentam o funcionamento do sistema.

*Figura 1: Protótipo de bancada da solução EcoFluxo com todos os sensores (Sprint 3).*
![Figura 1 - Protótipo de bancada com todos os sensores](../assets/computacao/prototipo-mqtt/prototipo-completo.jpg)
*Fonte: Elaborado pelos autores (2026).*

**Tabela 1: Componentes de Hardware Incluídos no Kit**

| Item | Componente / Descrição | Imagem | Quantidade | Aplicação Operacional e Especificações Técnicas |
| :---: | :--- | :---: | :---: | :--- |
| **1** | ESP32 DevKit (ESP-WROOM-32) | <img src="../assets/manual/esp32.png" alt="ESP32 DevKit" width="80"> | 1x | **Módulo central de controle e transmissão sem fio:** Coleta os sinais de todos os sensores conectados, processa as regras de alerta locais e transmite os dados via Wi-Fi 2.4 GHz para a nuvem. |
| **2** | Sensor de Fluxo de Água YF-S201 (1/2") | <img src="../assets/manual/sensor-agua.png" alt="Sensor YF-S201" width="80"> | 1x | **Medição hidrométrica em linha:** Instalado diretamente na tubulação de água (rosca padrão de 1/2" BSP). Mede o consumo contínuo e a vazão em tempo real (faixa de trabalho: 1 a 30 L/min, pulsos por efeito Hall) para detecção de anomalias e vazamentos no edifício. |
| **3** | Sensor de Corrente Não Invasivo SCT-013-030 (30 A / 1 V) | <img src="../assets/manual/sensor-corrente-nao-invasivo.png" alt="Sensor SCT-013-030" width="80"> | 1x | **Monitoramento elétrico sem interrupção de circuito:** Sensor tipo alicate bipartido (*split-core*). Abraça o condutor de fase no quadro elétrico de motores, chillers e bombas sem necessidade de seccionar cabos ou desenergizar o maquinário. Medição de corrente alternada de 0 a 30 A (saída em tensão de 1 V, com resistor *burden* interno). |
| **4** | Sensor de Tensão AC ZMPT101B | <img src="../assets/manual/zmpt101b.png" alt="Sensor ZMPT101B" width="80"> | 1x | **Medição de tensão elétrica alternada:** Módulo transformador isolado de tensão AC (0 a 250 V) utilizado em conjunto com o `SCT-013-030` para cálculo de potência ativa e energia consumida. |
| **5** | Sensor de Vazamento (Nível de Água / Chuva) | <img src="../assets/manual/sensor-vazamento.png" alt="Sensor de Vazamento" width="80"> | 1x | **Detecção de vazamentos em salas técnicas:** Módulo condutivo com comparador LM393 que identifica presença de água ou gotejamento próximo a bombas, bandejas de condensado e tubulações. |
| **6** | Sensor Ambiental AHT10 | <img src="../assets/manual/sensor-ambiental.png" alt="Sensor AHT10" width="80"> | 1x | **Sensoriamento climático das salas técnicas:** Monitora a temperatura (-40 a +85 °C, precisão ±0,3 °C) e a umidade relativa (0 a 100%, precisão ±2%) do ambiente via barramento I2C (`Wire1`, endereço `0x38`), permitindo correlacionar a sobrecarga do ar-condicionado com o clima externo. |
| **7** | Sensor de Distância Laser ToF VL53L0X | <img src="../assets/manual/vl53l0x.png" alt="Sensor VL53L0X" width="80"> | 1x | **Contagem de passagens no ambiente:** Sensor óptico *Time-of-Flight* via barramento I2C (`0x29`, alcance de até 2 m) utilizado para contar passagens de pessoas sem uso de câmera, apoiando indicadores por ocupante (RF12). |
| **8** | Sensor de Temperatura com Sonda Inox DS18B20 *(Planejado)* | <img src="../assets/manual/sensor-temperatura-sonda.png" alt="Sensor DS18B20" width="80"> | 1x | **Monitoramento térmico industrial (planejado):** Sonda digital blindada em cápsula de aço inoxidável à prova d'água com cabo de 1 metro (faixa: -55 °C a +125 °C, protocolo 1-Wire). Fixada em dutos de climatização ou tubulações hidráulicas para avaliar o aquecimento de compressores de HVAC e trocadores de calor. |
| **9** | Acelerômetro e Giroscópio MPU-6050 (GY-521) | <img src="../assets/manual/acelerometro.png" alt="MPU-6050" width="80"> | 1x | **Medição de vibração mecânica em bancada:** Módulo instalado na protoboard e conectado via I2C (`0x68`). O firmware usa os três eixos do acelerômetro para calcular a aceleração RMS por eixo e a resultante, em g. |
| **10** | Sensor Ultrassônico HC-SR04 *(Planejado)* | <img src="../assets/manual/hc-sr04.png" alt="Sensor HC-SR04" width="80"> | 1x | **Medição de nível de reservatório (planejado):** Sensor ultrassônico de distância (2 cm a 400 cm) previsto para monitoramento de nível de água em reservatórios. |
| **11** | Módulo Adaptador I2C com Display LCD 16x2 | <img src="../assets/manual/modulo-adaptador.png" alt="Display LCD 16x2 I2C" width="80"> | 1x | **Painel local de diagnóstico rápido:** Display de duas linhas por 16 colunas (com módulo I2C no endereço `0x27`). Permite ao técnico checar no próprio local da máquina as medições instantâneas, o acumulado e o status de funcionamento, sem depender de celular ou rede externa. |
| **12** | Módulo Leitor de Cartão MicroSD (SPI) | <img src="../assets/manual/leitor-cartao-sd.png" alt="Módulo MicroSD" width="80"> | 1x | **Gravação local de segurança (contingência):** Em caso de falha ou oscilação na rede Wi-Fi predial, registra as amostras em arquivo CSV local via barramento SPI, preservando os registros de consumo até o restabelecimento da conexão. |
| **13** | Resistores de 10 kΩ (1/4 W) | <img src="../assets/manual/resistor-10k.png" alt="Resistor 10 kΩ" width="80"> | 7x | **Divisor de tensão, filtro RC e polarização:** Inclui **2 × 10 kΩ em série** (20 kΩ equivalentes) no divisor do `YF-S201` (reduzindo 5 V para ~3,33 V no ESP32), **2 × 10 kΩ** no filtro RC do botão de troca de tela, **2 × 10 kΩ** no divisor do `ZMPT101B` e **1 × 10 kΩ** na polarização (*bias*) do `SCT-013-030`. |
| **14** | Resistor de 6,8 kΩ (1/4 W) | <img src="../assets/manual/resistor-6k8.png" alt="Resistor 6,8 kΩ" width="80"> | 1x | **Polarização do sensor de corrente:** Compõe, com um resistor de 10 kΩ e o capacitor de 10 µF, a polarização do `SCT-013-030` no `GPIO 39`. |
| **15** | Capacitor Cerâmico 100 nF | <img src="../assets/manual/capacitor-100nf.png" alt="Capacitor 100 nF" width="80"> | 1x | **Filtro RC anti-trepidação (*debouncing*):** Associado aos resistores de 10 kΩ no `GPIO 35`, estabiliza o sinal do botão de troca de tela contra ruídos mecânicos de contato. |
| **16** | Botão Tátil (*Push Button*) 6×6 mm | <img src="../assets/manual/botao-tactil.png" alt="Botão Tátil 6x6mm" width="80"> | 1x | **Troca de tela no display LCD:** Alterna localmente entre as telas de medição no `GPIO 35`, permitindo ao técnico visualizar cada grandeza no painel do dispositivo. |
| **17** | Conector Jack P2 3,5 mm Fêmea | <img src="../assets/manual/jack-p2.png" alt="Conector Jack P2" width="80"> | 1x | **Interface de conexão do SCT-013-030:** Conector fêmea para protoboard que recebe o plugue P2 do sensor de corrente não invasivo. |
| **18** | Cabo de Alimentação com Plugue 2P (para ZMPT101B) | <img src="../assets/manual/cabo-plugue-2p.png" alt="Cabo com Plugue 2P" width="80"> | 1x | **Ligação do primário do sensor de tensão:** Cabo isolado com plugue 2P para conectar o módulo `ZMPT101B` à tomada/rede AC durante ensaios de bancada. |
| **19** | Minibomba DC 3-6V *(Material de demonstração)* | <img src="../assets/manual/minibomba-dc.png" alt="Minibomba DC" width="80"> | 1x | **Dispositivo de recirculação para testes de bancada:** Bomba submersível de corrente contínua em baixa tensão (3 a 6V) que circula a água em circuito fechado para validação, treinamento e simulação de fluxo em laboratório. |
| **20** | Fonte de Alimentação USB 5V 2A *(Material de demonstração)* | <img src="../assets/manual/fonte-de-alimentacao.png" alt="Fonte USB 5V" width="80"> | 1x | **Alimentação da minibomba:** Adaptador bivolt padrão (100-240V AC para 5V DC a 2A) com cabo USB, dedicado à minibomba do circuito de demonstração (o ESP32 é alimentado pelo cabo USB). |
| **21** | Cartão MicroSD 16GB (FAT32) | <img src="../assets/manual/cartao-microsd.png" alt="Cartão MicroSD" width="80"> | 1x | **Memória física de contingência (FAT32):** Armazena localmente as medições em CSV e as mantém durante quedas de rede; a sincronização posterior com a plataforma está prevista. |
| **22** | Conjunto de LEDs de Sinalização e Resistores Limitadores | <img src="../assets/manual/leds-sinalizacao.png" alt="LEDs e Resistores" width="80"> | 1 conj. | **Sinalizadores visuais rápidos de estado:** 5 LEDs de 5mm (Verde, Amarelo, Vermelho, Azul e Branco) acompanhados de **4 × resistores de 220 Ω** (Verde, Amarelo, Vermelho e Branco) e **1 × resistor de 100 Ω** (Azul). |
| **23** | Protoboard (830 pontos) e Cabos Jumpers | <img src="../assets/manual/protoboard-jumpers.png" alt="Protoboard e Jumpers" width="80"> | 1 conj. | **Plataforma de conexões e barramentos:** Base de encaixe rápido com 830 pontos e jumpers macho-macho e macho-fêmea para interligação modular e segura de todos os componentes de bancada. |
| **24** | Capacitor Eletrolítico 10 µF × 16 V | <img src="../assets/manual/capacitor-10uf.png" alt="Capacitor eletrolítico 10 µF" width="80"> | 1x | **Estabilização da polarização do SCT-013-030:** Ligado em paralelo com o resistor de 6,8 kΩ, do nó de polarização ao GND (polo negativo no GND), estabiliza a tensão de referência do sensor de corrente no `GPIO 39`. |

> **Componentes auxiliares e notas de montagem da bancada:**
> * **Resistores e capacitores (itens 13, 14, 15, 22 e 24):** Na montagem física em bancada, não se utiliza resistor avulso de 20 kΩ; o valor equivalente é obtido com **2 × resistores de 10 kΩ em série** no divisor de tensão do `YF-S201`. O kit de passivos segue exatamente o BOM atualizado (`7 × 10 kΩ`, `1 × 6,8 kΩ`, `4 × 220 Ω`, `1 × 100 Ω`, `1 × capacitor cerâmico de 100 nF` e `1 × capacitor eletrolítico de 10 µF`). Como o `SCT-013-030` já possui resistor *burden* interno (saída 1 V), não é necessário resistor externo de 33 Ω.
> * **Material de demonstração (circuito hidráulico de bancada):** Para demonstração do fluxo de água em circuito fechado, o conjunto de recirculação inclui **1 × Módulo Relé 1 Canal 5V (JQC-3FF)**, **1 × Minibomba DC 3-6V**, **1 × Diodo 1N4007** (proteção da bomba), **1 m de mangueira de silicone transparente (6-8 mm)**, **2 × conectores/espigões 1/2" BSP**, **1 × Fonte USB 5V 2A** e **1 × reservatório plástico reaproveitado (garrafa PET de 2 L)**.
> * **Sensores planejados:** Os sensores `DS18B20` (temperatura por sonda) e `HC-SR04` (nível ultrassônico) constam no BOM como **planejados** para expansão futura do protótipo.
> * **Simulação de carga (Wokwi/bancada):** O kit inclui ainda **1 × potenciômetro de 10 kΩ** para simulação de carga em bancada e **1 × cabo USB de dados** para alimentação e gravação do ESP32.

<br>

#### 1.1.1. Dispositivos Complementares de Interface (Hardware do Usuário)

| Dispositivo | Perfil de Usuário | Finalidade Operacional |
| :--- | :--- | :--- |
| **Smartphone (Android / iOS)** | Técnico de Manutenção Predial | Acesso móvel à fila operacional de alertas em tempo real e confirmação rápida de atendimento em campo (RF01, RF07). |
| **Computador / Estação de Trabalho Desktop** | Coordenador de *Facilities* | Monitoramento consolidado D-1 de ativos prediais, identificação de anomalias operacionais e geração de relatórios de manutenção (RF01, RF10). |
| **Computador / Estação de Trabalho Desktop** | Consultor de Sustentabilidade | Acompanhamento de indicadores ESG normalizados (EUI em kWh/m² e WUI em m³/m²), comparação entre edifícios e exportação de dados em `.csv` (RF01, RF12, RF13). |

<br>

#### 1.1.2. Serviços em Nuvem, Softwares e Ambientes de Desenvolvimento

| Serviço / Software | Tipo | Finalidade na Solução |
| :--- | :--- | :--- |
| **Supabase** | Banco de Dados e Autenticação em Nuvem | Armazena o histórico de medições em banco PostgreSQL, valida o acesso dos usuários (tokens JWT, previsto para o protótipo online) e garante o isolamento dos dados de cada cliente (*Row Level Security* - RLS). |
| **Vercel** | Hospedagem do Painel Web | Vai manter disponível na internet a aplicação web da plataforma EcoFluxo acessada por computadores e celulares, com atualização contínua e segura. |
| **EMQX Cloud** | Servidor de Mensagens (*Broker* MQTT) | Recebe e encaminha em tempo real as mensagens de medição enviadas pelos controladores ESP32 e os comandos de alerta enviados pela plataforma. |
| **Backend EcoFluxo (Node.js / Express)** | Servidor da Plataforma | Recebe as medições do broker, grava no Supabase e entrega os dados ao painel web e ao assistente Luna. |
| **Google Gemini** | Assistente Luna | Responde às perguntas feitas ao assistente da plataforma, por texto ou por voz. |
| **Arduino IDE 2.x / arduino-cli** | Ferramenta de Gravação e Manutenção | Programa utilizado pela equipe técnica responsável para atualizar e gravar o software embarcado (firmware C++) nos controladores ESP32, quando necessário. |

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

Descreva passo a passo como configurar os dispositivos IoT utilizando os equipamentos devidos (ex.: smartphone/computador acessando o servidor embarcado ou a página na nuvem). Utilize fotografias, prints de tela e/ou desenhos técnicos para ilustrar o processo de configuração.

1. **Passo 1:** Energizar o dispositivo no local de instalação.
2. **Passo 2:** Conectar-se ao Access Point gerado pelo dispositivo (ex.: via Wi-Fi Manager).
3. **Passo 3:** Inserir credenciais da rede local Wi-Fi e configurações do Broker MQTT (Endereço, Porta, Tópicos).
4. **Passo 4:** Validar o recebimento dos primeiros pacotes no Dashboard/Servidor NUVEM.

---

## 5. Guia de Operação

> 📌 **Cronograma de Preenchimento:**
> * **Entrega Oficial e Consolidada:** Sprint 4.
> * **Refinamento Final:** Sprint 5.

Esta parte é para o dia a dia, depois que o dispositivo já está instalado e configurado (Seções 3 e 4). Ela mostra como ligar e desligar o dispositivo, como ler o display e o painel, como receber e atender um alerta e o que fazer quando algo sai do normal.

### 5.1. Ligar e desligar

* **Para ligar:** coloque o cabo USB do dispositivo no carregador e o carregador na tomada. Por último, coloque na tomada o cabo de força do sensor de tensão (`ZMPT101B`). Em uns 10 segundos, o display começa a mostrar as medições.
* **Para desligar:** tire da tomada o cabo de força do sensor de tensão e depois o carregador do dispositivo.
* **Depois de uma queda de energia:** não precisa fazer nada. O dispositivo volta sozinho quando a energia volta e continua somando a água e a energia de onde parou, porque os totais ficam guardados no cartão de memória.

> ⚠️ Antes de mexer em qualquer fio ou sensor, desligue o dispositivo. O sensor de tensão fica ligado à tomada de 127 V.

### 5.2. Ler o display e os LEDs no local

O display e os LEDs funcionam **mesmo sem internet**. Por isso, em casas de máquinas e subsolos com sinal fraco, eles são a forma mais rápida de saber como está o equipamento.

* **Display:** cada toque curto no botão passa para a próxima tela. Cada sensor tem a sua tela, e o número no fim da primeira linha (por exemplo, `1/3`) mostra em qual tela daquele sensor você está. A lista de telas está na Tabela 6 (Seção 3.6).
* **LEDs:** com tudo funcionando, só o verde fica aceso (o branco pisca o tempo todo nesta versão, e isso é normal). As outras combinações estão na Tabela 7 (Seção 3.6).
* **Sem internet:** se o LED amarelo estiver aceso, o dispositivo está sem Wi-Fi. Ele continua medindo, mostrando os valores no display e guardando tudo no cartão de memória. Essas medições, porém, **não chegam ao painel** nesta versão: elas ficam só no cartão.

**Leitura certa ou falha?** Zero pode ser uma leitura certa: com a água parada, a vazão é zero; com o equipamento desligado, a corrente fica perto de zero. Uma falha sempre aparece como `SEM LEITURA`, `FALHA` no display ou LED vermelho piscando. A única exceção é o sensor de água: se o fio dele soltar, ele também mostra zero. Na dúvida, abra uma torneira do ramal: se a vazão continuar zero com a água passando, o sensor está com problema.

### 5.3. Acompanhar pelo painel

Entre no painel com o seu e-mail e a sua senha (Seção 4.4). Cada perfil vê uma tela diferente:

* **Gestor(a) de facilities:** na **Visão geral** (Figura 22), o consumo de energia e de água das últimas 24 horas, os alertas abertos e quantos equipamentos estão fora do normal. Os **Alertas recentes** ficam à direita (Figura 24). Em **Ativos**, a lista de equipamentos com o estado de cada um; em **Alertas**, todos os alertas e avisos, com filtros. Um aviso como **"Bancada sem conexão"** no topo quer dizer que o painel parou de receber medições do dispositivo.
* **Consultor(a) de sustentabilidade:** nos **Indicadores de consumo**, a energia e a água por hora e quantas leituras foram válidas (Figura 25). As leituras com falha de sensor ficam de fora dos totais. Em **Comparar edifícios** e **Exportar CSV**, a comparação entre prédios e o arquivo com os dados.
* **Técnico(a) de manutenção:** o app de campo, explicado na Seção 5.4.

*Figura 24: Visão geral do gestor, com o consumo de energia e os alertas recentes.*
![Figura 24 - Visão geral com alertas recentes](../assets/manual/operacao/painel-alertas-recentes.jpeg)
*Fonte: Elaborado pelos autores (2026).*

*Figura 25: Indicadores de consumo do consultor, com a energia e a água por hora.*
![Figura 25 - Indicadores de consumo](../assets/manual/operacao/painel-indicadores.jpeg)
*Fonte: Elaborado pelos autores (2026).*

### 5.4. Receber e atender um alerta (técnico)

**Como o alerta chega.** Quando uma medição passa do limite (Seção 4.6), a plataforma abre um alerta. Três coisas acontecem juntas:

1. O alerta aparece na hora no app de campo do técnico responsável pelo prédio e no painel do gestor. Para receber na hora, **deixe o painel aberto no celular**: o alerta aparece na tela sem precisar recarregar a página.
2. No dispositivo, o **LED verde fica aceso e o amarelo começa a piscar**.
3. O alerta entra na fila **Alertas** do app, com os críticos primeiro e o ar-condicionado na frente dos outros equipamentos.

**Como atender.** No app de campo:

1. Abra **Alertas** e toque no alerta. Abre a **ficha do equipamento**, com o local, o que foi detectado, a leitura que disparou o alerta e o limite configurado.
2. Toque em **Iniciar atendimento**. O alerta passa a ficar no seu nome, e o gestor vê que alguém está cuidando dele.
3. Vá até o equipamento e resolva o problema.
4. Toque em **Registrar correção**, escreva o que foi feito e o número da OS no sistema da JLL, e toque em **Concluir**. A plataforma só guarda o número da OS; ela não abre nem fecha OS.
5. Quando o último alerta daquele dispositivo é resolvido, o LED amarelo para de piscar.

> **Atenção ao prazo:** um alerta de **Atenção** que ninguém assumir vira **Crítico** depois de um tempo (30 minutos, se o gestor não mudou o prazo em Limites de alerta). Se a medição piorar, o mesmo alerta também vira Crítico.

**Alerta, aviso ou teste?**

* **Alerta:** algo passou do limite e precisa de ação. Acende o LED amarelo piscando no dispositivo e precisa de atendimento no app.
* **Aviso de comunicação:** o painel ficou um tempo sem receber medições do dispositivo. É só informativo: não acende o LED e se resolve sozinho quando as medições voltam. Confira o Wi-Fi do local (Tabela 7).
* **Aviso da gestão:** um recado do gestor para os técnicos do prédio. Aparece na fila como **"Aviso da gestão"** e é atendido do mesmo jeito que um alerta.
* **Teste do LED:** a equipe técnica pode acender o LED amarelo de propósito, para testar o dispositivo. Se o LED estiver piscando e **não houver nenhum alerta aberto** para aquele equipamento no app, é um teste ou o alerta local de temperatura alta da bancada (35 °C ou mais). Não é preciso registrar atendimento: confirme com a equipe técnica.

### 5.5. Problemas comuns e o que fazer

A Tabela 9 junta as situações mais comuns do dia a dia. Comece sempre pelo que aparece no dispositivo (display e LEDs), porque ele funciona mesmo sem internet.

**Tabela 9: O que aparece, o que quer dizer e o que fazer**

| O que aparece | O que quer dizer | O que fazer |
| :--- | :--- | :--- |
| LED verde aceso e amarelo piscando, com alerta no app | Alerta do equipamento: uma medição passou do limite | Atender pelo app (Seção 5.4). |
| LED verde aceso e amarelo piscando, **sem** alerta no app | Teste do LED pela equipe técnica ou temperatura alta na bancada | Confirmar com a equipe técnica. Não precisa registrar atendimento. |
| `SEM LEITURA` numa tela do display | O sensor daquela tela não está lendo | Desligar o dispositivo, conferir os fios daquele sensor (Seção 2) e ligar de novo. Se continuar, chamar a equipe técnica. |
| `SD!` no fim da segunda linha do display | O cartão de memória não está gravando | Desligar, tirar e recolocar o cartão, e ligar de novo. Se voltar, chamar a equipe técnica. Enquanto isso, nada fica guardado se a internet cair. |
| LED amarelo aceso (sem piscar) | Sem Wi-Fi | Conferir se o Wi-Fi do prédio está funcionando. Se a senha ou a rede mudou, refazer a Seção 4.2. |
| LEDs amarelo e azul acesos | Com Wi-Fi, mas sem chegar ao servidor | Conferir se o Wi-Fi tem internet. Se tiver, pedir à TI do prédio para liberar o acesso (Seção 4.3). |
| "Bancada sem conexão" ou equipamento `Desconectado` no painel | O painel parou de receber medições | Ir até o dispositivo e olhar os LEDs: amarelo ou amarelo e azul, ver as duas linhas de cima; display apagado, ver a linha de baixo. |
| Vazão zero com a torneira aberta | O sensor de água não está mandando sinal | Conferir o fio amarelo do sensor e a seta do corpo (sentido da água). Se continuar, chamar a equipe técnica. |
| LED vermelho piscando | Falha de sensor ou medição acima do que o sensor aguenta | Ver qual tela mostra `SEM LEITURA` ou `FALHA` e seguir a linha correspondente. Se não achar, chamar a equipe técnica. |
| Display e LEDs apagados | O dispositivo está sem energia | Conferir a tomada, o carregador e o cabo USB. |
| LEDs verde e vermelho piscando juntos | O dispositivo reiniciou várias vezes seguidas | Chamar a equipe técnica. |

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