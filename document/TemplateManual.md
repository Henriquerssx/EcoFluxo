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
| DD/MM/AAAA | 1.0 | [Nome] | Primeira versão completa do manual (Sprint 4) |
| DD/MM/AAAA | 2.0 | [Nome] | Reversão/Refinamento final do manual pós-testes (Sprint 5) |

---

## 1. Componentes e Recursos

> 📌 **Cronograma de Preenchimento:**
> * **Rascunho / Planejamento:** Sprint 3 - Definição dos componentes, sensores e arquitetura de rede.
> * **Entrega Oficial e Consolidada:** Sprint 4.
> * **Refinamento Final:** Sprint 5.

### 1.1. Componentes Externos

A solução EcoFluxo integra dispositivos de sensoriamento não invasivo, nós de processamento em borda (ESP32), interface local de diagnóstico e uma camada em nuvem conectada a interfaces de usuário para operação e auditoria predial. Abaixo estão detalhados os componentes físicos fornecidos no kit de bancada/instalação, os dispositivos de acesso operacional dos usuários e a infraestrutura de software e serviços em nuvem.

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
| **Supabase** | Backend as a Service (BaaS) / Banco de Dados | Banco de dados relacional PostgreSQL para persistência de telemetria, autenticação com tokens JWT e isolamento de acesso via *Row Level Security* (RLS). |
| **Vercel** | Hospedagem em Nuvem | Plataforma de hospedagem e deployment contínuo do frontend da aplicação web da plataforma EcoFluxo. |
| **Eclipse Mosquitto / HiveMQ Cloud** | Broker MQTT | Roteamento assíncrono de mensagens de telemetria e notificações de anomalia dos dispositivos ESP32 para a nuvem. |
| **Arduino IDE 2.x / VS Code (PlatformIO)** | IDE de Desenvolvimento | Ambiente para desenvolvimento, compilação e gravação do firmware C++ nos microcontroladores ESP32. |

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
    * Telemetria contínua: `jll/{propriedade_id}/{ativo_id}/telemetria` (com dados canônicos: `device_id`, `sensor_id`, `timestamp_coleta`, `tipo_medicao`, `valor`, `unidade`, `status`).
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
> * **Rascunho / Planejamento:** Sprint 3 - Definição dos cuidados, grupos de materiais e diretrizes de descarte consciente.
> * **Entrega Oficial e Consolidada:** Sprint 4 - Alinhado com os conteúdos de sustentabilidade e impacto ambiental da tecnologia (Semana 7).
> * **Refinamento Final:** Sprint 5.

Em consonância com as diretrizes de responsabilidade socioambiental (ESG) adotadas pela JLL e com as metas de certificação ambiental predial (como o selo *LEED - Leadership in Energy and Environmental Design*), o encerramento do ciclo de vida útil da plataforma EcoFluxo prioriza a mitigação de impactos ambientais, a destinação para logística reversa e a reciclagem de matérias-primas críticas. 

O descarte dos dispositivos desta solução observa os princípios da Política Nacional de Resíduos Sólidos (**Lei Federal nº 12.305/2010**, regulamentada pelo Decreto nº 10.240/2020) e as diretrizes técnicas da norma **ABNT NBR 16156:2013** (*Resíduos de equipamentos eletroeletrônicos - Requisitos para atividade de manufatura reversa*).

### 6.1. Cuidados e Procedimentos para Desinstalação Segura
Antes de qualquer triagem ou encaminhamento para descarte, os procedimentos de desinstalação técnica devem ser executados na seguinte ordem:

1. **Desenergização Elétrica Prévia:** Desconectar a fonte de alimentação USB 5V da tomada predial e remover o cabo do conector micro-USB do ESP32.
2. **Remoção Segura dos Sensores Não Invasivos:** Abrir a trava mecânica do núcleo bipartido (*split-core*) do sensor de corrente SCT-013 instalado no condutor de fase do quadro elétrico. Não é necessário seccionar a rede predial, mas a remoção deve ser realizada com equipamentos de proteção individual (EPIs) adequados conforme a norma NR-10.
3. **Desconexão Hidráulica e Purga:** Fechar o registro de bloqueio da linha de água antes da remoção mecânica do sensor de fluxo YF-S201. Esgotar o volume residual de líquido da tubulação e mangueiras para evitar contato acidental de umidade com as placas de circuito.
4. **Remoção da Sonda Térmica:** Retirar a sonda de temperatura blindada DS18B20 dos dutos/tubulações e secar a cápsula metálica antes do acondicionamento.
5. **Sanitização da Mídia de Dados:** Retirar o cartão MicroSD do módulo SPI para formatação segura e sanitização dos dados de telemetria operacional antes do reaproveitamento ou destruição do componente (em conformidade com as boas práticas da LGPD).

### 6.2. Matriz de Classificação de Resíduos e Descarte Consciente

A tabela a seguir relaciona cada componente da solução EcoFluxo (especificados na Seção 1.1) ao seu respectivo grupo material, classificação normativa e canal de destinação adequada:

| Grupo de Componentes | Componentes Abrangidos | Tipo de Material | Classificação Técnica / Norma | Instrução de Descarte Consciente |
| :--- | :--- | :--- | :--- | :--- |
| **Placas Eletrônicas e Semicondutores** | ESP32 DevKit, módulo LCD I2C, módulo leitor MicroSD, módulo relé 5V, sensores BME280 e MPU-6050 | Fibra de vidro (FR-4), resina epóxi, cobre, estanho, silício e soldas | Resíduo de Equipamento Eletroeletrônico (E-Lixo / REEE) - ABNT NBR 16156 | Encaminhar a Ecopontos certificados ou cooperativas de manufatura reversa especializadas em E-lixo. Proibido descarte em aterro sanitário ou lixo comum devido à presença de traços de metais pesados em soldas e circuitos integrados. |
| **Módulos Eletromecânicos e Motores** | Minibomba DC 3-6V, bobina do relé | Aço silício, enrolamento de cobre e ímãs permanentes | E-Lixo / Sucata Mecatrônica | Desmontar e separar os componentes metálicos internos (cobre e ferro) para reciclagem siderúrgica especializada. |
| **Sensores com Elementos Metálicos** | Sonda inox DS18B20, conectores rápidos e adaptadores espigão 1/2" | Aço Inoxidável (AISI 304), latão e ligas metálicas | Sucata Metálica Não Ferrosa / Ferrosa | Limpar resíduos de poeira e fluidos e encaminhar a postos de reciclagem de metais e sucata de inox (100% recicláveis com baixo gasto energético de refusão). |
| **Cabos, Jumpers e Fiação Elétrica** | Cabos de interconexão, jumpers macho-macho / macho-fêmea, cabo micro-USB | Condutores de cobre eletrolítico estanhado e isolamento em PVC | Sucata de Fiação e Termoplásticos | Encaminhar a centros de reciclagem de fiação para decapagem mecânica, separando a capa de PVC do cobre metálico de alta pureza. |
| **Corpos Plásticos, Mangueiras e Conectores** | Corpo do sensor YF-S201, mangueiras flexíveis, protoboard | Poliamida / Nylon (PA66), silicone atóxico, plástico ABS | Polímeros Industriais Termoplásticos e Termorrígidos | Identificar o símbolo de reciclagem da resina. O corpo do sensor YF-S201 e protoboard (ABS) devem ir para coleta seletiva de plásticos industriais; mangueiras de silicone devem ser descartadas em recicladores de elastômeros. |
| **Resistores, LEDs e Componentes Passivos** | Resistores de filme de carbono (10k, 20k, 220R, 100R) e LEDs coloridos 5mm | Cerâmica, filme metálico, termofixos e epóxi ótico | E-Lixo Miúdo | Descartar conjuntamente com as sobras de placas de circuito impresso na fração de REEE para tratamento térmico ou segregação mecânica. |
| **Equipamentos de Conversão e Alimentação** | Fonte de alimentação USB 5V 2A | Plásticos, transformador de ferrite, capacitores eletrolíticos e cabos | Equipamentos de Linha Verde / Marrom | Encaminhar a pontos de coleta de logística reversa de eletrodomésticos e eletrônicos para reaproveitamento dos transformadores e placas de potência. |
| **Mídia de Armazenamento Digital** | Cartão MicroSD | Resina epóxi e pastilha de silício (NAND Flash) | REEE de Pequeno Porte | Efetuar sanitização lógica de dados (sobrescrita) antes do descarte. Caso danificado, quebrar fisicamente e destinar à fração de lixo eletrônico. |

### 6.3. Canais de Logística Reversa e Economia Circular
Para garantir que a destinação ocorra sem custos adicionais à administração do edifício e em conformidade com as auditorias ambientais da JLL:

1. **Ecopontos Municipais e Redes de Logística Reversa:** Nos municípios que contam com programas públicos e privados de coleta de E-lixo (ex.: entidades gestoras como Green Eletron e ABREE), o técnico de manutenção deve registrar o lote de componentes substituídos e entregá-los no ponto credenciado mais próximo.
2. **Reaproveitamento e Economia Circular:** Componentes modulares intactos (como o display LCD, a protoboard, o microcontrolador ESP32 e o sensor BME280) devem ser testados em bancada, higienizados e realocados em kits reservas de manutenção predial antes de se cogitar o descarte final.
3. **Auditoria e Certificações Prediais:** Todas as baixas patrimoniais e destinações para reciclagem devem ser arquivadas na plataforma EcoFluxo para subsidiar auditorias de certificações ambientais (como o selo LEED O+M - Operação e Manutenção) do ativo imobiliário gerenciado.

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