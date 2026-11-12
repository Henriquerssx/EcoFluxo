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

> **Orientação:** Esta tabela deve ser atualizada ao longo de todo o módulo a cada revisão realizada pelo grupo.

| Data | Versão | Autor | Resumo da Atividade / Alterações |
| :---: | :---: | :--- | :--- |
| 10/11/2026 | 0.1 | Grupo HydroVolt | Preenchimento inicial das seções da Sprint 3: cabeçalho, integrantes, componentes do kit com fotos, requisitos de conectividade e plano de descarte consciente (Seções 1 e 6) |
| 11/11/2026 | 0.2 | Grupo HydroVolt | Refinamento da Seção 6 (vida útil, momento de descarte e riscos tóxicos/ambientais), padronização dos sinais de LED, alinhamento de inventário e linguagem voltada ao usuário final |

---

## 1. Componentes e Recursos

> 📌 **Cronograma de Preenchimento:**
> * **Rascunho / Planejamento:** Sprint 3 - Definição dos componentes, sensores e arquitetura de rede.
> * **Entrega Oficial e Consolidada:** Sprint 4.
> * **Refinamento Final:** Sprint 5.

### 1.1. Componentes Externos

A solução EcoFluxo integra sensores para monitoramento operacional dos ativos prediais, combinando diferentes abordagens de medição. É importante destacar que **nem todos os sensores da solução são não invasivos**: enquanto o sensoriamento elétrico adota medição não invasiva (sensor de corrente tipo split-core SCT-013, sem necessidade de seccionar cabos), a medição hidrométrica do protótipo atual utiliza o sensor de fluxo em linha YF-S201 (**invasivo**, rosqueado diretamente na tubulação de água), escolha adotada pela viabilidade econômica e custo de aquisição significativamente mais acessível para a bancada em comparação a medidores ultrassônicos externos (*clamp-on*).

O sistema conta ainda com um controlador local responsável por ler e processar os dados no próprio ambiente (ESP32), um painel local de diagnóstico rápido e uma plataforma em nuvem acessível pelo celular ou computador. Abaixo estão detalhados os componentes físicos fornecidos no kit, os equipamentos utilizados por cada perfil de usuário e os serviços digitais que sustentam o funcionamento do sistema.

*Figura 1: Representação gráfica dos componentes e protótipo de bancada da solução EcoFluxo.*
![Figura 1 - Componentes Incluídos no Kit](../assets/computacao/prototipo-fisico/prototipo.png)
*Fonte: Elaborado pelos autores (2026).*

**Tabela 1: Componentes de Hardware Incluídos no Kit**

| Item | Componente / Descrição | Imagem | Quantidade | Aplicação Operacional e Especificações Técnicas |
| :---: | :--- | :---: | :---: | :--- |
| **1** | ESP32 DevKit (ESP-WROOM-32) | <img src="../assets/manual/esp32.png" alt="ESP32 DevKit" width="80"> | 1x | **Módulo central de controle e transmissão sem fio:** Coleta os sinais de todos os sensores conectados, processa as regras de alerta locais e transmite os dados via Wi-Fi 2.4 GHz e Bluetooth para a nuvem. |
| **2** | Sensor de Fluxo de Água YF-S201 (1/2") | <img src="../assets/manual/sensor-agua.png" alt="Sensor YF-S201" width="80"> | 1x | **Medição hidrométrica em linha:** Instalado diretamente na tubulação de água (rosca padrão de 1/2" BSP). Mede o consumo contínuo e a vazão em tempo real (faixa de trabalho: 1 a 30 L/min, pulsos por efeito Hall) para detecção de anomalias e vazamentos no edifício. |
| **3** | Sensor de Corrente Não Invasivo SCT-013-000 | <img src="../assets/manual/sensor-corrente-nao-invasivo.png" alt="Sensor SCT-013" width="80"> | 1x | **Monitoramento elétrico sem interrupção de circuito:** Sensor tipo alicate bipartido (*split-core*). Abraça o condutor de fase no quadro elétrico de motores, chillers e bombas sem necessidade de seccionar cabos ou desenergizar o maquinário. Medição de corrente alternada até 100A (saída de 50mA). |
| **4** | Sensor de Temperatura com Sonda Inox DS18B20 | <img src="../assets/manual/sensor-temperatura-sonda.png" alt="Sensor DS18B20" width="80"> | 1x | **Monitoramento térmico industrial:** Sonda digital blindada em cápsula de aço inoxidável à prova d'água com cabo de 1 metro (faixa: -55 °C a +125 °C, protocolo 1-Wire). Fixada em dutos de climatização ou tubulações hidráulicas para avaliar o aquecimento de compressores de HVAC e trocadores de calor. |
| **5** | Sensor Ambiental BME280 (GY-BME280) | <img src="../assets/manual/sensor-ambiental.png" alt="Sensor BME280" width="80"> | 1x | **Sensoriamento climático das salas técnicas:** Monitora com alta precisão a temperatura (-40 a 85 °C), a umidade relativa (0 a 100%) e a pressão atmosférica do ambiente via barramento I2C, permitindo correlacionar a sobrecarga do ar-condicionado com o clima externo. |
| **6** | Acelerômetro e Giroscópio MPU-6050 (GY-521) | <img src="../assets/manual/acelerometro.png" alt="MPU-6050" width="80"> | 1x | **Diagnóstico preditivo de vibração mecânica:** Sensor inercial de 6 eixos fixado na carcaça de bombas e compressores via I2C. Identifica oscilações anormais e desalinhamentos mecânicos antes que ocorram paradas emergenciais de equipamentos críticos. |
| **7** | Módulo Adaptador I2C com Display LCD 16x2 | <img src="../assets/manual/modulo-adaptador.png" alt="Display LCD 16x2 I2C" width="80"> | 1x | **Painel local de diagnóstico rápido:** Display de duas linhas por 16 colunas (com módulo I2C no endereço 0x27). Permite ao técnico checar no próprio local da máquina a vazão instantânea, o consumo total acumulado e o status de funcionamento, sem depender de celular ou rede externa. |
| **8** | Módulo Leitor de Cartão MicroSD (SPI) | <img src="../assets/manual/leitor-cartao-sd.png" alt="Módulo MicroSD" width="80"> | 1x | **Gravação local de segurança (contingência):** Em caso de falha ou oscilação na rede Wi-Fi predial, registra as amostras em arquivo CSV local via barramento SPI, preservando os registros de consumo até o restabelecimento da conexão. |
| **9** | Resistor de 10 kΩ | <img src="../assets/manual/resistor-10k.png" alt="Resistor 10 kΩ" width="80"> | 1x | **Elemento de estabilização de sinal (pull-up):** Garante a correta transição de níveis lógicos na entrada do microcontrolador e integra o circuito condicionador de sinal. |
| **10** | Resistor de 20 kΩ | <img src="../assets/manual/resistor-20k.png" alt="Resistor 20 kΩ" width="80"> | 1x | **Proteção elétrica de entrada:** Compõe com o resistor interno do sensor de fluxo um divisor de tensão, atenuando com precisão o pulso de 5V para 3,3V no pino de leitura do ESP32 para evitar queima da placa por sobretensão. |
| **11** | Minibomba DC 3-6V | <img src="../assets/manual/minibomba-dc.png" alt="Minibomba DC" width="80"> | 1x | **Dispositivo de recirculação para testes de bancada:** Bomba submersível de corrente contínua em baixa tensão (3 a 6V) que circula a água em circuito fechado para validação, treinamento e simulação de fluxo em laboratório. |
| **12** | Fonte de Alimentação USB 5V 2A | <img src="../assets/manual/fonte-de-alimentação.png" alt="Fonte USB 5V" width="80"> | 1x | **Alimentação elétrica contínua:** Adaptador bivolt padrão (100-240V AC para 5V DC a 2A) com cabo micro-USB, garantindo o fornecimento contínuo e estável de energia à placa controladora e periféricos. |
| **13** | Cartão MicroSD 8GB/16GB | <img src="../assets/manual/cartao-microsd.png" alt="Cartão MicroSD" width="80"> | 1x | **Memória física de contingência (FAT32):** Armazena até 1.000 medições em fila cronológica (FIFO) durante contingências de rede para posterior sincronização com a plataforma. |
| **14** | Conjunto de LEDs de Sinalização e Resistores | <img src="../assets/manual/leds-sinalizacao.png" alt="LEDs e Resistores" width="80"> | 1 conj. | **Sinalizadores visuais rápidos de estado:** 5 LEDs de 5mm (Verde, Amarelo, Vermelho, Azul e Branco) e resistores limitadores (220 Ω e 100 Ω) que indicam num relance se o sistema está saudável, sem rede, com leitura atrasada ou em estado de alarme. |
| **15** | Protoboard (830 pontos) e Cabos Jumpers | <img src="../assets/manual/protoboard-jumpers.png" alt="Protoboard e Jumpers" width="80"> | 1 conj. | **Plataforma de conexões e barramentos:** Base de encaixe rápido com 830 pontos e jumpers macho-macho e macho-fêmea para interligação modular e segura de todos os componentes de bancada. |

> **Componentes auxiliares e notas de montagem da bancada:**
> * **Resistores (itens 9, 10 e 14):** Na montagem física em bancada, o valor equivalente de 20 kΩ no divisor de tensão do sensor `YF-S201` é obtido associando **2x resistores de 10 kΩ em série** (além do resistor pull-up de 10 kΩ). Os LEDs utilizam `4x resistores de 220 Ω` (Verde, Amarelo, Vermelho e Branco) e `1x de 100 Ω` (Azul). A configuração completa do kit pode incluir ainda resistor de `4,7 kΩ` (pull-up da sonda `DS18B20`), resistor *burden* de `33 Ω` e resistores de `10 kΩ` de polarização para o sensor de corrente `SCT-013-000`.
> * **Módulo Relé 1 Canal 5V (JQC-3FF) e circuito hidráulico de bancada:** Na bancada de testes em circuito fechado, o conjunto inclui um módulo relé 5V para acionamento controlado da minibomba DC, **mangueiras de silicone transparente (6-8 mm)**, **conectores/espigões 1/2" BSP** e um **reservatório plástico reaproveitado (garrafa PET de 2 L)**.
> * **Componentes passivos de proteção e simulação em bancada:** Diodo `1N4007` (proteção contra retorno de corrente da minibomba), capacitor eletrolítico `10 µF / 16 V` (estabilização de sinal), conector jack P2 fêmea (encaixe do `SCT-013`), botões tácteis e potenciômetro de `10 kΩ` para testes e simulações de carga sem depender de maquinário real.
> * **Observação sobre sensores opcionais:** Os sensores `HC-SR04` (medição ultrassônica de nível) e `VL53L1X` (medição a laser/ToF) listados na especificação geral de materiais não acompanham este kit físico atual e só integram o manual caso sejam incorporados a versões futuras do dispositivo.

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
| **Supabase** | Banco de Dados e Autenticação em Nuvem | Armazena o histórico de medições em banco PostgreSQL, valida o acesso dos usuários (tokens JWT) e garante o isolamento dos dados de cada cliente (*Row Level Security* - RLS). |
| **Vercel** | Hospedagem do Painel Web | Mantém disponível na internet a aplicação web da plataforma EcoFluxo acessada por computadores e celulares, com atualização contínua e segura. |
| **Eclipse Mosquitto / HiveMQ Cloud** | Servidor de Mensagens (*Broker* MQTT) | Recebe e encaminha em tempo real as mensagens de medição e os alertas enviados pelos controladores ESP32 para a nuvem. |
| **Arduino IDE 2.x / VS Code (PlatformIO)** | Ferramenta de Gravação e Manutenção | Programa utilizado pela equipe técnica responsável para atualizar e gravar o software embarcado (firmware C++) nos controladores ESP32, quando necessário. |

### 1.2. Requisitos de Conectividade
*Abaixo estão listadas as redes, protocolos de comunicação, barramentos de hardware e especificações de backend necessários para a operação contínua e segura da plataforma EcoFluxo.*

* **Redes e Comunicação Sem Fio:**
  * **Wi-Fi Predial 802.11 b/g/n (2.4 GHz):** O dispositivo conecta-se à rede sem fio local de automação predial da JLL. A infraestrutura de TI do edifício deve garantir cobertura de sinal nas salas técnicas e liberar rede na frequência de 2.4 GHz (o microcontrolador não opera em redes puras de 5 GHz).
  * **Memória de Contingência contra Quedas de Rede (Buffer Offline):** Caso o sinal Wi-Fi caia ou oscile, a operação da máquina não é interrompida. O ESP32 armazena automaticamente até 1.000 medições no cartão MicroSD local em sistema de fila cronológica (FIFO) e retransmite tudo em lote assim que a conexão retornar, sem duplicar dados nem perder registros de consumo.

* **Protocolos de Aplicação e Transporte:**
  * **MQTT v3.1.1 (Message Queuing Telemetry Transport):** Protocolo leve e assíncrono para publicação contínua de medições (a cada 10 a 30 segundos) e disparo imediato de notificações de alerta. Utiliza nível de garantia de entrega **QoS 1** (garantindo que nenhuma leitura crítica seja perdida no trajeto).
  * **HTTP / HTTPS (REST):** Protocolo web padrão para requisições seguras entre a interface do usuário (computador e celular) e o backend em nuvem (Supabase / Vercel), com autenticação criptografada por tokens JWT em cookies seguros.
  * **NTP (Network Time Protocol):** Sincronização horária automática via internet (porta UDP 123 sincronizada com servidores oficiais `pool.ntp.br`), garantindo que todos os carimbos de data/hora (*timestamp*) estejam no fuso de Brasília (UTC-3), facilitando a auditoria de turnos pela equipe de manutenção.

* **Barramentos e Conexões Físicas Locais:**
  * **Barramento I2C (100 kHz):** Comunicação simultânea de alta velocidade entre o ESP32, o Display LCD 16x2 (endereço `0x27`), o sensor ambiental BME280 (`0x76`) e o sensor de vibração MPU-6050 (`0x68`) utilizando apenas duas linhas de sinal (GPIO 21 SDA e GPIO 22 SCL).
  * **Barramento SPI:** Linhas de leitura e escrita dedicada (GPIOs 5, 18, 23 e 19) para comunicação direta com o módulo de cartão MicroSD.
  * **Barramento 1-Wire:** Comunicação digital de fio único com resistor de pull-up para leitura da sonda de temperatura blindada DS18B20.

* **Requisitos de Infraestrutura / Liberações de Rede (TI do Edifício):**
  * **Broker MQTT:** Eclipse Mosquitto (testes locais) ou HiveMQ Cloud (servidor em nuvem gerenciado).
  * **Portas a liberar na rede predial:**
    * **Porta 1883 (TCP):** Comunicação MQTT padrão para testes de bancada em rede local.
    * **Porta 8883 (TCP com TLS/SSL):** Canal seguro e criptografado para transmissão de telemetria em produção.
    * **Porta 443 (HTTPS):** Acesso à interface web e APIs em nuvem.
  * **Estrutura de Tópicos MQTT:**
    * Telemetria contínua: `jll/{propriedade_id}/{ativo_id}/telemetria` (contendo os campos padrão de leitura: `device_id`, `sensor_id`, `timestamp_coleta`, `tipo_medicao`, `valor`, `unidade`, `status`).
    * Fila de alertas e ocorrências: `jll/{propriedade_id}/{ativo_id}/alertas`.

---

## 2. Guia de Montagem

> 📌 **Cronograma de Preenchimento:**
> * **Entrega Oficial e Consolidada:** Sprint 4 - O protótipo físico estará montado e integrado.
> * **Refinamento Final:** Sprint 5.

Descreva passo a passo como montar fisicamente os dispositivos IoT de sua solução, mencionando os componentes listados na Seção 1. Utilize diagramas, esquemáticos elétricos (Fritzing/Wokwi) e fotografias para ilustrar o processo de montagem. Liste também todas as ferramentas necessárias.

*Figura 2: Exemplo de representação das ferramentas e insumos necessários para a montagem (Excl.).*
![Figura 2 - Ferramentas e Insumos Não Incluídos](templates/M04/images/imagem2.JPG)  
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

1. **Desenergização Total (Desligar da Tomada):** Desligue a fonte de alimentação USB 5V da tomada elétrica e desconecte o cabo do ESP32 antes de tocar nas placas ou módulos.
2. **Remoção Segura do Sensor Elétrico (NR-10):** Utilize luvas isolantes para destravar e abrir a garra bipartida (*split-core*) do sensor SCT-013 no quadro elétrico. Como o sensor é não invasivo, não há necessidade de cortar cabos nem interromper o circuito principal, mas a área energizada exige atenção às normas de segurança.
3. **Fechamento da Água e Esvaziamento das Mangueiras (Purga):** Feche o registro da tubulação de água antes de desrosquear o sensor de fluxo YF-S201. Esgote toda a água restante das mangueiras para evitar respingos em placas eletrônicas e curtos-circuitos residuais durante o transporte.
4. **Retirada da Sonda Térmica e Módulos:** Remova a sonda metálica DS18B20 dos dutos de ar-condicionado e seque a cápsula de aço inox. Desencaixe os módulos da protoboard com cuidado para não entortar pinos que possam ser reutilizados.
5. **Proteção e Sanitização de Dados (LGPD):** Remova o cartão MicroSD e realize a limpeza completa (formatação para apagar todos os arquivos) antes do descarte. Caso o cartão esteja corrompido e não permita leitura, inutilize-o fisicamente antes de entregá-lo como lixo eletrônico.

### 6.3. Materiais, Vida Útil Estimada, Riscos e Método de Descarte

A tabela a seguir detalha todos os materiais físicos utilizados no MVP, indicando **quando** o componente deve ser substituído/descartado (vida útil), os **riscos específicos** caso seja descartado errado e **como fazer** o descarte correto na prática:

| Material | Vida útil estimada | Riscos do Descarte Incorreto | Método de Descarte |
| :--- | :--- | :--- | :--- |
| **Placas Eletrônicas e Semicondutores**<br>*(ESP32 DevKit, Display LCD 16x2 I2C, Leitor MicroSD, Módulo Relé 5V, sensores BME280 e MPU-6050 - Fibra de vidro FR-4, resina epóxi, cobre, estanho, silício e soldas)* | **5 a 10 anos** de operação contínua.<br>*Momento do descarte:* quando houver oxidação irreversível por umidade, queima de regulador de tensão, perda permanente de Wi-Fi ou falha definitiva de leitura nos barramentos (I2C/SPI). | Contém **metais pesados** (traços de chumbo, estanho e cobre) e **retardantes de chama bromados (BFRs)** que contaminam lençóis freáticos por lixiviação e emitem gases tóxicos se incinerados. | **Não jogar no lixo comum.** Acondicionar em caixa seca/antiestática para evitar quebra e entregar em **Ecopontos** ou empresas certificadas em manufatura reversa de E-Lixo (REEE - ABNT NBR 16156). |
| **Sensor de Fluxo de Água (YF-S201)**<br>*(Corpo em poliamida/nylon PA66, hélice com ímã de neodímio, sensor de efeito Hall e placa resinada)* | **3 a 5 anos** (~30.000 a 50.000 horas de fluxo).<br>*Momento do descarte:* travamento irreversível da hélice por incrustação calcária, desgaste do eixo ou desvio de calibração superior a ±10% na medição de litros. | O corpo plástico demora séculos para se decompor gerando **microplásticos**, enquanto o conjunto magnético interno e o circuito Hall contêm metais pesados que contaminam o solo. | Escoar toda a água residual, embalar em saco plástico limpo e encaminhar para ponto de coleta de **E-Lixo (REEE)** para separação mecânica do polímero PA66, do ímã e da placa eletrônica. |
| **Sensor de Corrente Não Invasivo (SCT-013)**<br>*(Núcleo magnético de ferrite/aço silício, enrolamento de cobre, resistor interno e carcaça em plástico ABS)* | **10 a 15 anos** (sensor passivo sem partes móveis).<br>*Momento do descarte:* quebra da trava mecânica bipartida (impedindo fechamento perfeito do núcleo) ou ressecamento/rompimento do isolamento do cabo. | Risco de contaminação do solo por metais do núcleo de ferrite e cobre, além de degradação lenta da carcaça em ABS em aterros comuns. | Enrolar o cabo sem dobrar o plugue P2 e encaminhar para coleta de **E-Lixo / Sucata Eletromecânica**, onde o núcleo de ferrite e o fio de cobre são recuperados integralmente. |
| **Sonda de Temperatura Inox (DS18B20)**<br>*(Cápsula em aço inoxidável AISI 304, resina epóxi vedante, chip térmico interno e cabo PVC)* | **5 a 8 anos** em operação térmica predial.<br>*Momento do descarte:* perda de vedação (infiltração de umidade na cápsula), rachadura do cabo ou falha contínua com aviso `SEM LEITURA` no visor LCD (registrado como `STATUS_SENSOR_FAULT` no sistema). | O cabo de PVC libera **dioxinas tóxicas** se queimado, e o chip semicondutor selado na ponta contém elementos nocivos ao solo se descartado em aterros sem triagem. | Secar a sonda e descartar como **Resíduo Eletroeletrônico (E-Lixo)** em ponto autorizado para separação do aço inox reciclável e da fração eletrônica. |
| **Minibomba Submersível DC (3-6V)**<br>*(Motor elétrico interno com bobina de cobre, ímãs permanentes, eixo e carcaça plástica)* | **1 a 3 anos** (~2.000 a 5.000 horas em bancada).<br>*Momento do descarte:* perda acentuada da pressão/vazão nominal, travamento do rotor ou superaquecimento da carcaça durante o acionamento. | Risco de oxidação acelerada das bobinas de cobre e liberação de resíduos de lubrificantes internos do motor no solo ou na água em caso de descarte em lixo comum. | Secar completamente a bomba por 24 horas antes de embalar e destinar à **coleta de E-Lixo / Sucata Mecatrônica** para recuperação de cobre e polímeros. |
| **Fonte de Alimentação USB (5V 2A)**<br>*(Transformador de ferrite, placa de potência, capacitores eletrolíticos e carcaça termoplástica)* | **3 a 5 anos** em operação ininterrupta (24/7).<br>*Momento do descarte:* aquecimento anormal ao toque, queda de tensão abaixo de 4,7V (causando reinícios espontâneos no ESP32) ou estufamento/ruído interno. | **Risco químico imediato:** capacitores eletrolíticos rompidos vazam **eletrólitos tóxicos e corrosivos** no solo, além de possuírem metais pesados na placa de potência. | **Nunca abrir a carcaça da fonte** (risco de choque elétrico residual nos capacitores). Entregar inteira em postos de **logística reversa de eletroeletrônicos** (coletores em lojas ou Ecopontos). |
| **Cartão de Memória MicroSD (8GB/16GB)**<br>*(Pastilha de silício NAND Flash, contatos banhados a ouro/cobre e encapsulamento em resina epóxi)* | **3 a 5 anos** (~10.000 a 100.000 ciclos de escrita, considerando ~2,8 MB/dia).<br>*Momento do descarte:* quando ocorrerem erros contínuos de escrita/montagem (LEDs **Verde + Amarelo** ou **Verde + Amarelo + Azul** acesos e aviso `SD!` no visor LCD mesmo após reformatar em FAT32). | Acúmulo de microresíduos semicondutores não biodegradáveis com traços metálicos e **risco de vazamento de dados operacionais** do edifício (violação à LGPD) se descartado intacto. | Realizar formatação segura (sobrescrita) antes do descarte. Se inoperante, quebrar fisicamente o chip e depositar em **coletores de E-Lixo de pequeno porte**. |
| **Cabos, Jumpers, Protoboard e Componentes Passivos**<br>*(Cobre estanhado, isolamento em PVC, plástico ABS, LEDs, resistores, diodo 1N4007, capacitor eletrolítico 10 µF, conector P2, botões tácteis e potenciômetro)* | **5 a 10 anos** (ou após dezenas de remontagens).<br>*Momento do descarte:* oxidação severa dos pinos causando mau contato, perda de pressão nos contatos metálicos da protoboard, queima dos LEDs/diodo, estufamento do capacitor ou fios quebrados internamente. | Queima irregular de cabos de PVC emite **gás clorídrico e dioxinas cancerígenas**; o cobre oxidado e o fluido do capacitor eletrolítico contaminam o solo se jogados em aterros comuns. | Separar cabos e jumpers para **cooperativas de reciclagem de fiação** (recuperação do cobre). Protoboards, capacitores, semicondutores passivos e LEDs queimados devem ser depositados juntos na fração de **E-Lixo**. |
| **Mangueiras de Silicone, Conectores BSP e Reservatório de Bancada**<br>*(Silicone flexível atóxico, plástico/latão dos espigões de 1/2" e garrafa PET de 2 L)* | **2 a 4 anos** de exposição hidráulica (reservatório PET reaproveitado até apresentar fissuras ou opacidade).<br>*Momento do descarte:* ressecamento, perda de elasticidade, fissuras com vazamento nas conexões ou acúmulo irreversível de algas/biofilme interno. | Elastômeros e plásticos não degradáveis que entopem redes pluviais e contribuem para a poluição física do solo e corpos d'água por décadas. | Higienizar e secar para remover água e resíduos biológicos. Encaminhar o reservatório PET para **coleta seletiva de plásticos**, mangueiras para **reciclagem de elastômeros/polímeros** e conectores metálicos para **coleta seletiva de metais**. |

### 6.4. Logística Reversa, Economia Circular e Auditoria ESG (JLL)

Para assegurar que o descarte não gere passivos ambientais ao edifício e gere valor para os relatórios de sustentabilidade:

1. **Canais Oficiais de Logística Reversa:** Todo o E-Lixo segregado deve ser entregue pelo técnico em pontos de coleta geridos por entidades homologadas pelo Ministério do Meio Ambiente (como **Green Eletron** e **ABREE**) ou em Ecopontos municipais, sem custo adicional para a administração predial.
2. **Reuso e Economia Circular (Antes do Descarte):** Caso apenas um sensor tenha atingido o fim da vida útil (ex.: desgaste da hélice do YF-S201), **não descarte o conjunto inteiro**. Módulos saudáveis como o ESP32, display LCD, protoboard e sensor BME280 devem ser testados em bancada, higienizados e mantidos no estoque de reposição do edifício.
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