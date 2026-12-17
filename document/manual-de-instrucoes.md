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

## Controle do documento e histórico de revisões

| Data | Versão | Autor | Resumo da atividade / alterações |
| :---: | :---: | :--- | :--- |
| 10/11/2026 | 0.1 | Grupo HydroVolt | Preenchimento inicial das seções da Sprint 3: cabeçalho, integrantes, componentes do kit com fotos, requisitos de conectividade e plano de descarte consciente (Seções 1 e 6) |
| 11/11/2026 | 0.2 | Grupo HydroVolt | Refinamento da seção 6, alinhamento do inventário ao BOM e adequação da linguagem ao usuário |
| 18/11/2026 | 0.3 | Grupo HydroVolt | Atualização do kit conforme BOM revisado: troca do BME280 pelo AHT10, especificação do SCT-013-030 (30 A / 1 V), inclusão do ZMPT101B (e cabo), sensor de vazamento, VL53L0X, botão, jack P2, passivos atualizados, pinagem I2C (`Wire` e `Wire1`) e seção de descarte |
| 19/11/2026 | 0.4 | Grupo HydroVolt | Revisão final da Sprint 3: barramentos I2C, tópicos MQTT, ferramenta de gravação, itens planejados sinalizados, capacitor eletrolítico de 10 µF (item 24) e fotos do AHT10, do SCT-013-030 e dos capacitores |
| 24/11/2026 | 0.5 | Grupo HydroVolt | Preenchimento e consolidação da Seção 1.2 (Requisitos de Conectividade): tipo de Wi-Fi, necessidade de internet, endereço e portas do broker MQTT (EMQX Cloud), tabela de liberação de portas para TI e navegadores compatíveis com o dashboard |
| 24/11/2026 | 0.6 | Grupo HydroVolt | Preenchimento da Seção 3 (Guia de Instalação): local e fixação do módulo central, alimentação, posicionamento de cada sensor, conferência da instalação pelo display, LEDs e dashboard, e gravação do firmware |
| 25/11/2026 | 0.7 | Grupo HydroVolt | Preenchimento da Seção 2 (Guia de Montagem): ferramentas, esquemático geral, tabela de pinos conferida com o firmware e passo a passo ilustrado com avisos de cuidado |
| 26/11/2026 | 0.8 | Grupo HydroVolt | Correções nas Seções 2 e 3: figuras legíveis no celular, esquemático geral na vertical, fotos da bancada e conferência antes de energizar em cada passo da montagem; diferenças entre bancada e campo, conferência do microSD e da última comunicação no painel, leitura válida e quando chamar a equipe técnica; display ligado por conversor de nível, conferência do YF-S201 de reposição e instruções com referências localizáveis na bancada e no formato "onde olhar, o que esperar e o que fazer" |
| 26/11/2026 | 0.9 | Grupo HydroVolt | Atualização da Seção 1.1 (nomes, códigos, quantidades e imagens alinhados à tabela de componentes, MPU-6050 montado em bancada com aceleração RMS, legenda da Figura 1 e mudanças desde a v1) e preenchimento da Seção 4 em linguagem simples (configuração do Wi-Fi pelo celular, conferência da conexão pelos LEDs, login no painel por perfil, conferência do equipamento e limites de alerta, com prints do painel) |
| 28/11/2026 | 0.10 | Grupo HydroVolt | Atualização das Seções 2 e 3 conforme o firmware novo (contador nas telas do display e nota sobre o buzzer reservado no GPIO 13) e linguagem mais simples nas instruções |
| 28/11/2026 | 0.11 | Grupo HydroVolt | Preenchimento da Seção 5 (Guia de Operação) em linguagem simples: ligar e desligar, leitura do display e dos LEDs sem internet, painel por perfil, recebimento e atendimento de alertas pelo app de campo, diferença entre alerta, aviso e teste do LED, e tabela "o que aparece, o que quer dizer e o que fazer" |
| 30/11/2026 | 0.12 | Grupo HydroVolt | Atualização das Seções 1.2, 2.3 e 5 para incluir o buzzer ativo no `GPIO 13` (alerta sonoro contínuo ON/OFF por comando MQTT em alertas Críticos) |
| 01/12/2026 | 0.13 | Grupo HydroVolt | Revisão completa da Seção 6 (Como Descartar Este Dispositivo) com linguagem voltada ao usuário final: análise de reutilização, reciclagem e descarte especial por componente, recomendações dos fabricantes, cuidados de segurança e limpeza de dados, pontos de coleta e referências normativas; adequação de linguagem da Seção 1.1 e remoção da minibomba |
| 02/12/2026 | 0.14 | Grupo HydroVolt | Inclusão do buzzer ativo (`BZ1`) na Tabela 1 (Seção 1.1) e na tabela de descarte (Seção 6.3), esclarecimento sobre o carregador USB não incluído no kit na Seção 6.3 e atualização dos links diretos de conformidade ambiental da Espressif e da STMicroelectronics na Seção 6.6 |
| 03/12/2026 | 0.15 | Grupo HydroVolt | Ajuste final das Seções 1, 2, 4 e 5 conforme a solução atual: buzzer (5 segundos em alerta Crítico e bipes curtos em avisos) com imagem na Tabela 1, no Passo 2 e no esquemático geral; conversor de nível na Tabela 1; reenvio automático das medições guardadas no cartão; painel com publicação na Vercel prevista; verificação em 2 etapas e instalação do app no celular (Seção 4.4); envio pendente no app de campo; linguagem simples nas Seções 1.1 e 1.2, com quadros "Para a TI do prédio" |
| 03/12/2026 | 0.16 | Grupo HydroVolt | Correções da revisão do manual: medidor ultrassônico TUF-2000M, transdutores TM-1 e conversor XY-K485 na Tabela 1, no Guia de Montagem (novo Passo 11, Tabela 3, esquemático geral e perfil do software de bancada), na instalação (Seção 3.4.8 e Tabelas 6 e 7) e nos problemas comuns; bipes dos avisos descritos como grupos repetidos por 5 segundos (Tabelas 1, 3 e 10 e Seções 1.2.3 e 5.4) |
| 04/12/2026 | 0.17 | Grupo HydroVolt | Revisão final da Sprint 4: retirada dos sensores planejados `DS18B20` e `HC-SR04`; perfil padrão `PERFIL_DEV` com o `TUF-2000M` como medidor de vazão; novos textos do portal Wi-Fi (Seção 4.2); painel publicado na Vercel; potenciômetro só na simulação; conferência do painel por perfil (Seção 3.6); LEDs do cartão gravado em parte (Tabela 7); desligamento do `TUF-2000M` (Seções 5.1 e 6.2); `XY-K485`, conversor de nível lógico e devolução do `TUF-2000M` à JLL na Tabela 11 (Seção 6); alinhamento do cronograma da Seção 7; nomes dos perfis iguais aos do painel e títulos em caixa de frase |
| 09/12/2026 | 1.0 | Grupo HydroVolt | Consolidação final para publicação: preenchimento integral da Seção 7 (Troubleshooting), remoção do bloco provisório de cronograma e de referências internas de sprint no corpo do texto, revisão de seções/subseções e atualização dos links de conformidade ambiental da TDK (RoHS II e REACH) na Seção 6.6 |
| 13/12/2026 | 1.1 | Grupo HydroVolt | Sprint 5 (ocorrência de usabilidade da tarefa de Wi-Fi): o portal de configuração (Seção 4.2) passa a testar a rede antes de salvar, mostrando o progresso Wi-Fi → IP → plataforma e a etapa da falha; redes corporativas e de segurança antiga marcadas como não suportadas; campo para digitar o nome da rede; nova Tabela 8 com as mensagens de falha (tabelas seguintes renumeradas); novas linhas na Seção 7.2 |
| 14/12/2026 | 1.2 | Grupo HydroVolt | Sprint 5 (ocorrência de usabilidade da tarefa de alertas): contador regressivo do escalonamento no cartão do alerta, com "Prazo encerrado" ao zerar e "Escalonado ao coordenador" quando a plataforma registra (Seção 5, passo 4 da chegada de um alerta) |
| 14/12/2026 | 1.3 | Grupo HydroVolt | Sprint 5 (ocorrência de usabilidade da tarefa de trocar a tela): rótulos do display padronizados (nome da grandeza na linha 1, valor com unidade ou estado na linha 2), aviso do cartão por extenso (`Cartao SD: ERRO`) no lugar de `SD!`, Tabela 6 reescrita e etiqueta da bancada com a legenda (Figura 18a) |
| 15/12/2026 | 1.4 | Grupo HydroVolt | Respostas às devolutivas dos professores sobre o manual: descarte mais específico na Seção 6, com o localizador da Green Eletron e a categoria a escolher, a lista do que ela aceita, os Ecopontos corrigidos (só recebem recicláveis comuns), a Cataki, o aviso de que Green Eletron e ABREE não emitem certificado para empresas e a nova Tabela 12 (onde entregar cada item e o que fazer antes); conversor de nível coerente em todo o manual, com o display ligado direto ao `ESP32` como na bancada e na placa, e aviso no Passo 4 para medir `SDA` e `SCL` e usar o conversor só se o adaptador puxar para 5 V; caminho do técnico pelo celular na Seção 4.5 (Início → quadro Estado dos ativos) |
| 15/12/2026 | 1.5 | Grupo HydroVolt | Revisão final do manual: comportamentos conferidos com o firmware e o painel (buzzer ao reiniciar com alerta Crítico aberto, causa do modo degradado, portal que desconecta o Wi-Fi do prédio, LEDs amarelo e azul sem servidor, mensagens do painel e nomes dos perfis); Tabela 8 completa com as mensagens do portal; prints do painel atualizados (Figuras 22 a 26); coerência entre tabelas, seções e figuras (Passo 1 e esquemático com o `XY-K485`, Tabela 11 sem Ecoponto); termos padronizados (painel, quadro, sensor de vazão, microSD, placa de encaixe) e títulos e cabeçalhos em caixa de frase; nova Seção 5.6 (manutenção periódica) |
| 16/12/2026 | 1.6 | Grupo HydroVolt | Detalhes conferidos com o firmware e o painel: medidor ultrassônico ligado por último (Seção 3.5), aviso do cartão em toda a segunda linha do display, `Passagens --` na falha do `VL53L0X` e LED amarelo aceso com o vermelho piscando no ciclo atrasado (Seção 3.6 e Tabela 10), quatro coisas acontecendo quando o alerta chega e título do aviso da gestão escrito pelo gestor (Seção 5.4); Figuras 20 e 21 refeitas com a página atual do portal Wi-Fi (**Testar e salvar**, campo **Ou digite o nome da rede** e tela **Conectado e salvo**) |
| 16/12/2026 | 1.7 | Grupo HydroVolt | Montagem na placa de circuito impresso: Guia de montagem (Seção 2) refeito para a placa-base e os quatro módulos já soldados, com o esquemático da placa-base (Figura 2), a Tabela 3 com a ordem dos pinos de cada conector, os Passos 1 a 9 e as fotos das placas (Figuras 3 a 7); Figura 1 trocada pela foto da montagem completa, com os componentes numerados (atende à devolutiva sobre a foto com o `MPU-6050` e o `TUF-2000M`); Tabela 1 com as placas e os cabos no lugar dos resistores, capacitores, jack e protoboard; protoboard retirada da Tabela 4, da Seção 3.2, da Tabela 10 e das Seções 6 e 7; aviso de que a versão entregue não tem caixa de proteção (*case*), com a caixa IP65 prevista para a instalação definitiva; figuras seguintes renumeradas (Figuras 8 a 16) |
| 17/12/2026 | 1.8 | Grupo HydroVolt | Revisão final da Sprint 5: "sensor de vazão" padronizado (Seções 1.1, 5.2 e 5.5); encaixe do sensor de corrente no jack do módulo de energia (Seção 3.4.2); tempo do teste do portal ("Leva até 1 minuto") e Tabela 8 renomeada, com três linhas de "Antes do teste" (rede não escolhida, senha com mais de 63 caracteres e rede WPA2-Enterprise) (Seção 4.2); placas de circuito impresso e cabos no lugar da protoboard nas orientações de retirada e de reaproveitamento (Seções 6.2 e 6.5); termos internos do firmware trocados por descrições simples na resolução de problemas e contatos de escalonamento definidos como TI do edifício e equipe técnica EcoFluxo / HydroVolt (Seções 7.3 a 7.5) |
| 17/12/2026 | 1.9 | Grupo HydroVolt | Revisão da seção 7 com diagnóstico do alerta sonoro e registro de ocorrências para a equipe técnica. |

---

## 1. Componentes e recursos

Esta seção apresenta todos os componentes físicos do kit EcoFluxo, os equipamentos e serviços usados por cada perfil e os requisitos de conectividade necessários para operar a solução no edifício.

### 1.1. Componentes externos

O EcoFluxo mede o consumo de água e de energia e o estado dos equipamentos do prédio, como bombas, motores e ar-condicionado. Quase todos os sensores são **não invasivos**: o sensor de corrente (`SCT-013-030`), por exemplo, abraça o fio sem cortar nada e sem desligar o equipamento. A exceção é o sensor de vazão (`YF-S201`), que é **invasivo**: ele é rosqueado no cano, no lugar de um trecho da tubulação. Ele foi escolhido para o protótipo por custar bem menos que os medidores que ficam por fora do cano. Um desses medidores, o ultrassônico `TUF-2000M`, também faz parte do kit: os dois transdutores dele (`TM-1`) são presos por fora do cano, com gel, sem cortar a tubulação.

O kit tem um módulo central (o `ESP32`), que lê os sensores e manda os dados pela internet, um display e luzes (LEDs) para consultar tudo no próprio local, e uma plataforma na nuvem, que se abre pelo celular ou pelo computador. A Figura 1 mostra o protótipo montado e a Tabela 1 lista cada peça do kit. Depois vêm o celular e o computador de cada perfil (Seção 1.1.1) e os serviços que funcionam por trás da plataforma (Seção 1.1.2). Os códigos entre parênteses, como `U1`, são os mesmos da tabela de componentes da arquitetura ([seção 3.3.6 da documentação](documentacao.md#tabela-de-componentes-da-arquitetura-do-protótipo)) e do **Guia de montagem (Seção 2)**, onde estão os pinos e as ligações de cada peça.

<div align="center">

*Figura 1: Protótipo EcoFluxo montado na placa de circuito impresso, com os componentes numerados: 1. sensor de tensão ZMPT101B; 2. sensor de corrente SCT-013-030; 3. sensor de vazamento; 4. sensor de vazão YF-S201; 5. módulo de ambiente, com o AHT10, o VL53L0X e o MPU-6050; 6. medidor ultrassônico TUF-2000M; 7. transdutores TM-1 do TUF-2000M; 8. placa-base com o ESP32 e o buzzer; 9. placa de interface, com os LEDs e o botão; 10. display LCD; 11. conversor XY-K485.*

![Figura 1 - Protótipo EcoFluxo montado na placa de circuito impresso](../assets/computacao/prototipo-final/montagem-geral-anotada.svg)

*Fonte: Elaborado pelos autores (2026).*

</div>

**Tabela 1: Componentes de hardware incluídos no kit**

| Item | Componente (código) | Imagem | Quantidade | Aplicação operacional |
| :---: | :--- | :---: | :---: | :--- |
| **1** | Controlador Wi-Fi ESP32 DevKitC (`U1`) | <img src="../assets/manual/esp32.png" alt="ESP32 DevKitC" width="80"> | 1 | **Módulo central de controle e transmissão sem fio:** coleta as leituras de todos os sensores conectados, aciona os alertas locais e envia os dados via Wi-Fi 2,4 GHz para a nuvem. |
| **2** | Sensor de Vazão de Água `YF-S201` (`FS1`) | <img src="../assets/manual/sensor-agua.png" alt="Sensor YF-S201" width="80"> | 1 | **Medição hidrométrica em linha:** instalado diretamente na tubulação de água (rosca de 1/2"). Mede a vazão em tempo real e o volume consumido (1 a 30 L/min) para identificar anomalias e vazamentos no edifício. |
| **3** | Sensor de Corrente Tipo Garra `SCT-013-030` (`SCT1`) | <img src="../assets/manual/sensor-corrente-nao-invasivo.png" alt="Sensor SCT-013-030" width="80"> | 1 | **Monitoramento elétrico sem interrupção de circuito:** garra articulada que abraça o fio de alimentação no quadro elétrico de motores, *chillers* e bombas, sem cortar cabos nem desligar o equipamento. Mede corrente alternada de 0 a 30 A (confiável até cerca de 24 A no protótipo). |
| **4** | Sensor de Tensão Elétrica `ZMPT101B` (`V1`) | <img src="../assets/manual/zmpt101b.png" alt="Sensor ZMPT101B" width="80"> | 1 | **Medição de tensão da rede elétrica:** módulo isolado (0 a 250 V) ligado à tomada e usado junto com o sensor de corrente para calcular a potência e o consumo de energia do equipamento. |
| **5** | Sensor de Vazamento / Nível de Água (`LK1`) | <img src="../assets/manual/sensor-vazamento.png" alt="Sensor de vazamento" width="80"> | 1 | **Detecção de vazamentos em salas técnicas:** placa sensora colocada no piso que identifica presença de água ou gotejamento próximo a bombas, bandejas de condensado e tubulações. |
| **6** | Sensor Ambiental `AHT10` (`ENV1`) | <img src="../assets/manual/sensor-ambiental.png" alt="Sensor AHT10" width="80"> | 1 | **Monitoramento climático das salas técnicas:** acompanha a temperatura (-40 a +85 °C) e a umidade relativa (0 a 100%) do ambiente, permitindo relacionar a sobrecarga do ar-condicionado às condições da sala. |
| **7** | Sensor de Contagem de Passagens `VL53L0X` (`TOF1`) | <img src="../assets/manual/vl53l0x.png" alt="Sensor VL53L0X" width="80"> | 1 | **Contagem de passagens no ambiente:** sensor óptico a laser com alcance de até 2 m, instalado em portas ou corredores para contar passagens de pessoas sem uso de câmera, apoiando indicadores por ocupante. |
| **8** | Sensor de Vibração `MPU-6050` (`VIB1`) | <img src="../assets/manual/acelerometro.png" alt="MPU-6050" width="80"> | 1 | **Medição de vibração mecânica (montado em bancada):** fixado na carcaça de motores ou bombas para medir a intensidade média da vibração a cada 10 segundos, ajudando a identificar desbalanceamento, folga ou desgaste de rolamentos. |
| **9** | Visor LCD 16×2 com Adaptador (`S07`) | <img src="../assets/manual/modulo-adaptador.png" alt="Display LCD 16×2 I2C" width="80"> | 1 conj. | **Painel local de diagnóstico rápido:** tela de duas linhas que permite ao técnico consultar no próprio local as leituras de cada sensor e o estado do dispositivo, sem depender de celular ou internet. |
| **10** | Luzes Indicadoras, LEDs 5 mm (`S01`, `S02`, `S03`, `S04`, `S06`) | <img src="../assets/manual/leds-sinalizacao.png" alt="LEDs de sinalização" width="80"> | 5 (1 por cor) | **Sinalizadores visuais de estado:** verde (normal), amarelo (alerta, sem Wi-Fi ou cartão), vermelho (falha de sensor), azul (sem servidor e erros) e branco (perfil de sensores gravado). As combinações estão no Guia de instalação (Seção 3.6). |
| **11** | Botão Tátil 6×6 mm (`BTN1`) | <img src="../assets/manual/botao-tactil.png" alt="Botão tátil" width="80"> | 1 | **Troca de tela e configuração do Wi-Fi:** um toque curto muda a tela do visor; segurar por 10 segundos abre o portal de configuração do Wi-Fi pelo celular (Seção 4). |
| **12** | Leitor de Cartão microSD (`SD1`) + Cartão 16 GB | <img src="../assets/manual/leitor-cartao-sd.png" alt="Leitor microSD" width="80"> <img src="../assets/manual/cartao-microsd.png" alt="Cartão microSD" width="80"> | 1 conj. | **Gravação local de contingência:** grava automaticamente as medições em arquivos CSV no cartão de 16 GB, preservando o histórico durante quedas de Wi-Fi ou internet. Quando a conexão volta, o dispositivo manda sozinho para a plataforma o que ficou guardado. |
| **13** | Placa-Base de Circuito Impresso | <img src="../assets/computacao/prototipo-final/pcb-placa-base-face-componentes.jpeg" alt="Placa-base" width="80"> | 1 | **Centro das ligações do dispositivo:** recebe o `ESP32 DevKitC`, o leitor de cartão e o buzzer e tem um conector para cada módulo ou sensor (`J3` a `J10`). Chega já soldada (Seção 2). |
| **14** | Placa de Interface | <img src="../assets/computacao/prototipo-final/pcb-interface-face-componentes.jpeg" alt="Placa de interface" width="80"> | 1 | **Interface local:** reúne os cinco LEDs com os seus resistores, o botão com o filtro contra trepidação e o conector do display. Liga ao `J5` da placa-base (Passo 3 da Seção 2). |
| **15** | Módulo de Energia | <img src="../assets/computacao/prototipo-final/pcb-energia-face-componentes.jpeg" alt="Módulo de energia" width="80"> | 1 | **Condicionamento dos sinais de energia:** recebe o `ZMPT101B` e o jack P2 do `SCT-013-030` e ajusta os dois sinais para níveis seguros ao controlador. Liga ao `J6` da placa-base (Passo 4 da Seção 2). |
| **16** | Módulo de Ambiente | <img src="../assets/computacao/prototipo-final/pcb-modulo-ambiente-face-componentes.jpeg" alt="Módulo de ambiente" width="80"> | 1 | **Base dos sensores do ambiente:** recebe o `AHT10`, o `VL53L0X` e o `MPU-6050`, que dividem os mesmos fios. Liga ao `J8` da placa-base (Passo 5 da Seção 2). |
| **17** | Módulo de Água por Pulso | <img src="../assets/computacao/prototipo-final/pcb-modulo-agua-face-componentes.jpeg" alt="Módulo de água" width="80"> | 1 | **Ligação do sensor de vazão:** recebe os fios do `YF-S201` e reduz os pulsos de 5 V do sensor para um nível seguro ao controlador. Liga ao `J10` da placa-base (Passo 6 da Seção 2). |
| **18** | Cabo de Força 2P (1,5 m) e Cabo USB de Dados | <img src="../assets/manual/cabo-plugue-2p.png" alt="Cabo com plugue 2P" width="80"> | 2 (1 de cada) | **Alimentação e atualização:** o cabo de força liga o sensor de tensão à tomada; o cabo USB alimenta o módulo central (ligado a um carregador de tomada 5 V) e permite atualizações pela equipe técnica. |
| **19** | Cabos de Ligação (*Jumpers*) | <img src="../assets/manual/cabos-jumpers.png" alt="Cabos de ligação" width="80"> | 1 conj. | **Ligação entre as placas:** cabos que ligam cada módulo e sensor ao seu conector na placa-base, pino 1 com pino 1, sem necessidade de solda (Seção 2). |
| **20** | Ajustador Giratório, Potenciômetro (`E06`) | <img src="../assets/manual/potenciometro.svg" alt="Potenciômetro 10 kΩ" width="80"> | 1 | **Simulação de carga em testes:** usado na simulação do Wokwi para variar a carga de um equipamento. Não é lido no uso normal em campo, por isso não entra no Guia de montagem. |
| **21** | Sinalizador Sonoro, Buzzer Ativo (`BZ1`) | <img src="../assets/manual/buzzer.svg" alt="Buzzer ativo" width="80"> | 1 | **Aviso sonoro no local:** toca por 5 segundos e para sozinho quando a plataforma abre um alerta Crítico, e, quando chega um aviso, repete grupos de bipes curtos por 5 segundos (2 bipes por grupo, ou 3 se o aviso for Crítico). Não mexe nos equipamentos do prédio (Seções 2.4 e 5.4). |
| **22** | Medidor de Vazão Ultrassônico `TUF-2000M` com Transdutores `TM-1` (`UF1`) | <img src="../assets/manual/tuf-2000m.svg" alt="Medidor TUF-2000M com transdutores TM-1" width="80"> | 1 conj. | **Medição de água sem cortar o cano:** os dois transdutores `TM-1` são presos por fora do tubo (canos de DN50 a DN700), com gel acoplante, e o medidor calcula a vazão pelo ultrassom que atravessa a água; o dispositivo calcula o volume a partir dela. Conversa com o ESP32 pelo conversor `XY-K485` (Passo 8 da Seção 2 e Seção 3.4.8). |
| **23** | Conversor TTL–RS485 `XY-K485` (`CV1`) | <img src="../assets/manual/xy-k485.svg" alt="Conversor XY-K485" width="80"> | 1 | **Ligação do medidor ultrassônico ao ESP32:** traduz os fios A e B do `TUF-2000M` para os pinos do ESP32. É alimentado no 3,3 V, nunca no 5 V (Passo 8 da Seção 2). |

<br>

#### 1.1.1. Celular e computador de cada perfil

| Aparelho | Quem usa | Para que serve |
| :--- | :--- | :--- |
| **Celular (Android ou iPhone)** | Técnico(a) de manutenção | Receber os alertas na hora, registrar no local o que foi feito em cada atendimento e configurar o Wi-Fi do dispositivo (Seções 4 e 5.4). |
| **Computador** | Gestor(a) de *facilities* | Acompanhar o consumo e o estado dos equipamentos do prédio, ver os alertas e quem está atendendo cada um e ajustar os limites de alerta (Seções 4.6 e 5.3). |
| **Computador** | Consultor(a) de sustentabilidade ESG | Ver o consumo de energia e de água por área do prédio, comparar prédios e baixar os dados em planilha (`.xlsx` ou `.csv`) (Seção 5.3). |

<br>

#### 1.1.2. Serviços em nuvem, rede, softwares e ambientes de desenvolvimento

Quem usa o dispositivo não precisa configurar nenhum destes serviços: eles já funcionam por trás da plataforma. A lista serve para a equipe técnica e para a TI do prédio.

| Serviço / software | Tipo | Finalidade na solução |
| :--- | :--- | :--- |
| **Rede Sem Fio / Ponto de Acesso Wi-Fi 2,4 GHz** | Rede do Edifício | Liga o dispositivo à internet. Os requisitos da rede estão na Seção 1.2.1. |
| **Broker MQTT (EMQX Cloud Serverless)** | Servidor de Mensagens | Recebe e encaminha em tempo real as mensagens de medição enviadas pelos dispositivos e os comandos de alerta enviados pela plataforma. |
| **Backend (Node.js / Express)** | Servidor da Plataforma | Recebe as medições do broker, grava no banco de dados e entrega os dados ao painel web e ao assistente Luna. A parte que atende o painel fica publicada na nuvem, na Vercel; a parte que recebe as medições do broker precisa ficar em execução contínua num servidor, e a publicação dela na nuvem está prevista. |
| **Banco de Dados (Supabase / PostgreSQL)** | Banco de Dados em Nuvem | Guarda o histórico das medições e as contas de acesso ao painel, com o perfil de cada pessoa. Os dados de cada cliente ficam separados dos outros. |
| **Painel web e mobile (Next.js / React)** | Painel da Plataforma | Aplicação web acessada pelo navegador do computador ou do celular, com login por perfil, visão geral, ativos, alertas e limites de alerta (Seções 4.4 a 4.6). O painel está publicado na Vercel, e a equipe técnica fornece o link de acesso. Em navegadores compatíveis, o painel pode ser instalado como um app. |
| **Google Gemini** | Assistente Luna | Responde às perguntas feitas ao assistente da plataforma, por texto ou por voz. |
| **Arduino IDE 2.x / arduino-cli** | Ferramenta de Gravação e Manutenção | Programa usado pela equipe técnica para atualizar e gravar o software embarcado (firmware C++) nos ESP32, quando necessário. |

<br>

#### 1.1.3. O que mudou desde a primeira entrega (v0.4)

A primeira entrega do manual é a versão 0.4, publicada em 19/11/2026. Desde então, a Seção 1.1 mudou nestes pontos:

* **MPU-6050:** deixou de ser planejado e foi montado na bancada. Agora mede a vibração como aceleração RMS (item 8).
* **Nomes e códigos:** todos os componentes passaram a usar os códigos da tabela de componentes da arquitetura, os mesmos do Guia de montagem, com nomes em linguagem simples.
* **Itens agrupados como na tabela de componentes:** leitor e cartão microSD (item 12) e cabos de força e USB (item 18).
* **Placa de circuito impresso:** a protoboard saiu do kit. Os resistores, os capacitores e o jack do sensor de corrente, que eram itens soltos, agora chegam soldados na placa-base e nos quatro módulos (itens 13 a 17), ligados por cabos (item 19). A Figura 1 passou a mostrar a montagem na placa, com os componentes numerados.
* **Potenciômetro (`E06`):** que antes só aparecia nas notas, entrou na tabela (item 20).
* **Buzzer ativo (`BZ1`):** entrou na tabela de componentes (item 21) para o aviso sonoro no local.
* **Medidor ultrassônico `TUF-2000M` (`UF1`) e conversor `XY-K485` (`CV1`):** entraram na tabela (itens 22 e 23). Eles medem a água por fora do cano, sem cortar a tubulação (Passo 8 da Seção 2).
* **Serviços (Seção 1.1.2):** entraram a rede Wi-Fi do edifício e o banco de dados com o nome da tabela de componentes; o serviço de ingestão em Python saiu, porque o backend passou a receber as medições diretamente.
* **Figura 1:** a legenda passou a indicar quais componentes a foto mostra.
* **Linguagem:** a abertura da seção e a Seção 1.1.1 foram reescritas em linguagem simples, sem os códigos de requisito.
* **Sensores planejados:** a sonda de temperatura `DS18B20` e o sensor de nível `HC-SR04`, que estavam na v0.4 como planejados, saíram do kit.

### 1.2. Requisitos de conectividade

Esta seção mostra do que o dispositivo e a plataforma precisam para funcionar: o tipo de Wi-Fi, a internet, o que acontece quando a rede cai e quais navegadores abrem o painel. Cada parte começa pelo que o técnico precisa saber. Os endereços e as portas, que só a TI do prédio usa, ficam nos quadros **"Para a TI do prédio"**.

#### 1.2.1. Rede Wi-Fi suportada pelo dispositivo

* **Só Wi-Fi de 2,4 GHz.** Redes só de 5 GHz não funcionam. A maioria dos roteadores tem as duas faixas; na dúvida, pergunte à TI.
* **Rede com nome e senha.** O dispositivo entra em redes comuns, em que basta escolher o nome da rede e digitar a senha. Não funcionam redes em que cada pessoa entra com o próprio usuário e senha, nem redes que abrem uma página de login antes de liberar a internet, como muitas redes de visitantes.
* **Sinal no local.** O sinal precisa chegar até a sala técnica, a casa de máquinas ou o quadro elétrico onde o dispositivo vai ficar. O teste do sinal está na Tabela 5 (Seção 3.2).

> **Para a TI do prédio:** Wi-Fi IEEE 802.11 b/g/n em 2,4 GHz, com segurança WPA2 Pessoal (WPA2-PSK, senha compartilhada). Não há suporte a WPA2 Enterprise (802.1X) nem a portal cativo.

#### 1.2.2. Internet e o que acontece quando a rede cai

**O Wi-Fi precisa ter internet.** É pela internet que:

1. as medições chegam ao painel, a cada 10 segundos;
2. o dispositivo acerta o relógio pelo horário de Brasília, para cada medição sair com a hora certa;
3. os alertas da plataforma chegam ao dispositivo (LED amarelo e buzzer).

**Se o Wi-Fi ou a internet cair**, o equipamento monitorado continua funcionando normalmente, porque o EcoFluxo só mede: ele não liga nem desliga nada. O dispositivo também continua medindo, mostrando os valores no display e guardando as medições no cartão de memória. Quando a conexão volta, ele manda sozinho para o painel o que ficou guardado, na ordem em que foi medido.

> **Atenção: isso depende do cartão de memória.** Sem o cartão, ou com o aviso `Cartao SD: ERRO` no display, as medições feitas enquanto a rede estava fora se perdem. Confira o cartão na instalação (Seção 3.6, conferência 4).

**Sem Wi-Fi ou sem servidor? Os LEDs mostram a diferença:**

* **LED amarelo aceso:** o dispositivo não entrou no Wi-Fi. Confira se o Wi-Fi do prédio está funcionando e se a senha não mudou. Se mudou, refaça a Seção 4.2.
* **LEDs amarelo e azul acesos:** o Wi-Fi funciona, mas o dispositivo não chega ao servidor. Confira se o Wi-Fi tem internet abrindo uma página qualquer no celular, conectado à mesma rede. Se tiver, peça à TI para liberar os endereços da Seção 1.2.4.

#### 1.2.3. Servidor de mensagens (broker MQTT)

O dispositivo manda as medições para um servidor de mensagens na nuvem, chamado **broker MQTT** (serviço EMQX Cloud). O endereço desse servidor já vem gravado no dispositivo, então **o técnico não precisa configurar nada**. A conexão é protegida por criptografia, e cada dispositivo tem o seu próprio usuário e senha.

Pelo mesmo caminho, a plataforma manda ao dispositivo só dois tipos de sinal: acender o LED amarelo de alerta e tocar o buzzer (5 segundos num alerta Crítico e grupos de bipes curtos, repetidos por 5 segundos, num aviso). Ela **nunca liga nem desliga** os equipamentos do prédio.

> **Para a TI do prédio:**
> * Endereço do broker para o dispositivo e para o servidor da plataforma: `mqtts://kf92b66e.ala.us-east-1.emqxsl.com`, porta `8883` (MQTT v3.1.1 sobre TLS, QoS 1, certificado de autoridade DigiCert Global Root G2).
> * Endereço para testes da equipe técnica pelo navegador (MQTTX Web): `wss://kf92b66e.ala.us-east-1.emqxsl.com:8084/mqtt`.
> * Tópicos de cada dispositivo, dentro de `jll/{propriedade_id}/{ativo_id}/`: `telemetria` e `telemetria/lote` (medições), `status` (online ou offline), `evento/botao`, `evento/sd` (aviso do cartão), `sync/pedido` e `sync/resposta` (reenvio do que ficou no cartão), `comando` (LED), `comando/buzzer` (buzzer) e `evento/buzzer` (o que o buzzer está tocando agora).

#### 1.2.4. Endereços e portas para a TI liberar

Se a rede do prédio tiver bloqueios (*firewall*), a TI precisa liberar a saída para os endereços abaixo. O técnico só precisa entregar esta lista à TI.

| Para que serve | Endereço | Porta | Quem usa |
| :--- | :--- | :--- | :--- |
| **Medições e alertas** (broker MQTT) | `kf92b66e.ala.us-east-1.emqxsl.com` | **`8883`** TCP (MQTT com TLS) | Dispositivo e servidor da plataforma |
| **Acerto do relógio** (NTP) | `pool.ntp.br` e `a.st1.ntp.br` | **`123`** UDP | Dispositivo |
| **Painel e servidor da plataforma** | Vercel e Supabase | **`443`** TCP (HTTPS) | Navegador de quem usa o painel e servidor da plataforma |
| **Testes da equipe técnica** (MQTTX Web, opcional) | `kf92b66e.ala.us-east-1.emqxsl.com` (`/mqtt`) | **`8084`** TCP (WebSocket com TLS) | Navegador da equipe técnica |

#### 1.2.5. Navegadores para abrir o painel

* **Computador (Windows, macOS ou Linux):** Google Chrome ou Microsoft Edge.
* **Celular Android:** Google Chrome.
* **iPhone:** Safari.

Use uma das duas versões mais recentes do navegador, com os cookies permitidos, porque são eles que mantêm você conectado. O painel se ajusta a qualquer tela, do celular ao monitor. O link do painel é passado pela equipe técnica ou pelo(a) gestor(a) de facilities (Seção 4.4).

#### 1.2.6. Checklist antes da instalação

1. Há Wi-Fi de **2,4 GHz**, com nome e senha, funcionando no ponto onde o dispositivo vai ficar.
2. O Wi-Fi tem internet, e a TI liberou as portas **8883** (TCP), **123** (UDP) e **443** (TCP) (Seção 1.2.4).
3. O cartão de memória está encaixado no dispositivo (Seção 1.2.2).
4. Quem vai usar o painel tem um dos navegadores da Seção 1.2.5.

#### 1.2.7. Ligações dentro do dispositivo

As ligações entre o ESP32 e cada sensor (conectores, pinos e endereços) estão na Tabela 3 e no esquemático da placa-base (Figura 2), no Guia de montagem (Seção 2).

---

## 2. Guia de montagem

Este guia mostra como montar o dispositivo EcoFluxo a partir dos componentes do kit (Seção 1.1), sem precisar abrir o código. O circuito fica numa placa-base e em quatro módulos de circuito impresso (interface, energia, ambiente e água), que chegam já soldados. Montar é encaixar o ESP32, o leitor de cartão e o buzzer na placa-base, ligar cada módulo à placa-base por cabos e encaixar os sensores. A versão entregue não tem caixa de proteção (*case*): as placas ficam abertas, e a caixa IP65 está prevista para a instalação definitiva (Seção 3.2). Os códigos dos componentes entre parênteses, como `U1`, são os mesmos da tabela de componentes da arquitetura ([seção 3.3.6 da documentação](documentacao.md#tabela-de-componentes-da-arquitetura-do-protótipo)), e os dos conectores, como `J5`, são os dos arquivos das placas ([seção 3.4.5.1 da documentação](documentacao.md#3451-placas-de-circuito-impresso-do-protótipo-físico)).

> **Cuidados que valem para toda a montagem:**
> * **Nunca monte com energia ligada.** Antes de encaixar ou tirar qualquer cabo, desconecte o cabo USB do `ESP32 DevKitC` e tire da tomada o cabo de força do `ZMPT101B`.
> * **Pino 1 com pino 1.** Cada cabo liga um pino do conector da placa-base ao pino de mesmo número no conector do módulo, sem cruzar: o 1 com o 1, o 2 com o 2, e assim por diante (Tabela 3). Na face do cobre, o pino 1 de cada conector é o da ilha quadrada.
> * **Confira a alimentação de cada módulo.** Alguns componentes usam **3,3 V** e outros usam **5 V** (Tabela 3). Um cabo fora de ordem pode levar 5 V a um componente de 3,3 V e queimar o componente ou o `ESP32`.
> * **Identifique os cabos.** Em cada ligação, mantenha a mesma ordem de cores nas duas pontas e etiquete o grupo de cabos com o nome do conector (`J5`, `J6` etc.).

### 2.1. Ferramentas e materiais

Além dos componentes do kit, a montagem usa as ferramentas e os materiais da Tabela 2. Separe tudo antes de começar.

**Tabela 2: Ferramentas e materiais para a montagem**

| Item | Ferramenta / material | Quantidade | Uso na montagem |
| :---: | :--- | :---: | :--- |
| **1** | Componentes do kit (Tabela 1) | 1 conj. | Placas e sensores montados nos Passos 1 a 9 (Figuras 3 a 7). |
| **2** | Computador com porta USB | 1x | Alimentar o `ESP32 DevKitC` na primeira energização e acompanhar as mensagens do dispositivo. |
| **3** | Multímetro | 1x | Conferir se não há curto-circuito entre o 3,3 V, o 5 V e o GND antes de ligar (Passo 9). |
| **4** | Chave de fenda pequena | 1x | Apertar o borne do primário do `ZMPT101B` e ajustar o contraste do display no trimpot do adaptador I2C. |
| **5** | Fita isolante ou tubo termorretrátil | Conforme necessidade | Isolar o borne do primário do `ZMPT101B` (Passo 4). |
| **6** | Etiquetas ou fita crepe com caneta | Conforme necessidade | Identificar os cabos de cada conector da placa-base. |

### 2.2. Esquemático da placa-base

A Figura 2 mostra a placa-base: o `ESP32 DevKitC (U1)` encaixado nos soquetes `J1` e `J2` e, em volta, os conectores `J3` a `J10`, um para cada módulo ou sensor. O esquemático de cada módulo está na [seção 3.4.5.1 da documentação](documentacao.md#3451-placas-de-circuito-impresso-do-protótipo-físico). Os Passos 1 a 9 detalham cada ligação.

<div align="center">

*Figura 2: Esquemático da placa-base, com o ESP32 (J1 e J2) e os conectores J3 a J10.*

![Figura 2 - Esquemático da placa-base](../assets/computacao/prototipo-final/pcb-placa-base.svg)

*Fonte: Elaborado pelos autores (2026).*

</div>

O potenciômetro `E06` foi usado só na simulação do Wokwi e não entra nesta montagem.

### 2.3. Tabela de conectores e pinos

A Tabela 3 mostra o que liga em cada conector e a ordem dos pinos, a partir do pino 1. Os pinos do ESP32 são chamados pelo número impresso na placa: `GPIO 33`, por exemplo, é o pino marcado com **33**. Os pinos são os mesmos usados pelo software do protótipo físico ([`src/firmware/prototipo-fisico/sketch`](../src/firmware/prototipo-fisico/sketch/)).

**Tabela 3: Conectores da placa-base e dos módulos**

| Conector | O que liga | Pinos, a partir do pino 1 | Alimentação e observações |
| :--- | :--- | :--- | :--- |
| **`J1` e `J2` da placa-base** | ESP32 DevKitC / ESP-WROOM-32 (`U1`) | O ESP32 encaixa direto nos dois soquetes: o pino **3V3** no pino 1 do `J1` e o pino **5V** (VIN) no último pino do `J1`. | Alimentado pelo cabo USB. `GPIO 16` e `GPIO 17` precisam estar livres: num módulo ESP32-WROVER eles são ocupados pela memória interna. |
| **`J3` da placa-base** | Leitor microSD SPI (`SD1`) + cartão 16 GB | CS (`GPIO 5`), SCK (`GPIO 18`), MOSI (`GPIO 23`), MISO (`GPIO 19`), 5 V, GND | SPI (`VSPI`), cartão em FAT32. O MOSI passa pelo fio soldado `JP2` da placa-base. |
| **`J4` da placa-base** | Buzzer ativo (`BZ1`) | + (`GPIO 13`), − (GND) | Sem resistor. O lado **+** vem marcado no corpo do buzzer e fica na perna mais longa. |
| **`J5` da placa-base** → `J1` da placa de interface | LEDs, botão e display | 3,3 V, botão (`GPIO 35`), LED azul (`GPIO 32`), LED verde (`GPIO 33`), LED amarelo (`GPIO 25`), LED vermelho (`GPIO 26`), 5 V, LED branco (`GPIO 4`), SDA (`GPIO 21`), SCL (`GPIO 22`), GND | 11 cabos. Na placa de interface, cada LED tem o seu resistor (100 Ω no azul e 220 Ω nos demais), e o botão tem um filtro contra trepidação (`R6`, `R7` e `C1`). |
| **`J2` da placa de interface** | Display LCD 16×2 (`HD44780`) + adaptador I2C `PCF8574` (`S07`) | GND, VCC (5 V), SDA, SCL | 4 cabos, na mesma ordem dos pinos do adaptador. I2C principal (`Wire`), endereço `0x27`. |
| **`J6` da placa-base** → `J1` do módulo de energia | Sensores de tensão e de corrente | 5 V, 3,3 V, tensão (`GPIO 36`), GND, corrente (`GPIO 39`) | 5 cabos. |
| **`U1` do módulo de energia** | Sensor de tensão AC `ZMPT101B` (`V1`) | VCC (5 V), OUT, GND | O OUT passa por dois resistores de 10 kΩ antes de chegar ao `GPIO 36`. O borne do primário liga ao cabo de força 2P (tomada de 127 V). |
| **`J2` do módulo de energia** | Jack P2 do transformador de corrente `SCT-013-030` (`SCT1`) | Ponta (*tip*, `GPIO 39`), manga (*sleeve*) | O jack fica fora da placa, preso por dois fios soldados no `J2`. A manga fica em cerca de 1,34 V (polarização, ou *bias*), pelos resistores de 10 kΩ e 6,8 kΩ e pelo capacitor de 10 µF do módulo. O anel do jack não é usado. |
| **`J7` da placa-base** | Conversor TTL–RS485 `XY-K485` (`CV1`) | GND, VCC (3,3 V), RXD do conversor (`GPIO 15`), TXD do conversor (`GPIO 14`) | 4 cabos, sem módulo. **A ordem não é a dos pinos do conversor** (VCC, TXD, RXD, GND): siga esta coluna. Sempre no **3,3 V**, nunca no 5 V. Pelo TXD o ESP32 recebe e pelo RXD ele envia. O conversor troca sozinho entre enviar e receber: não tem pino DE/RE. |
| — | Medidor de vazão ultrassônico `TUF-2000M` (`UF1`) | A(+) e B(−) nos bornes A e B do `XY-K485`; GND junto com o GND do `XY-K485` (pino 1 do `J7`) | O GND do medidor vai ao mesmo GND do ESP32; sem ele, a comunicação falha. No medidor: endereço 1, 9600 bps, 8N1 e protocolo Modbus RTU (Seção 3.4.8). Alimentado à parte, conforme o manual do fabricante. |
| **`J8` da placa-base** → `J1` do módulo de ambiente | Sensores do I2C secundário (`Wire1`) | GND, 3,3 V, SCL (`GPIO 17`), SDA (`GPIO 16`) | 4 cabos. Nunca no 5 V. |
| **`U1`, `U2` e `U3` do módulo de ambiente** | Sensor ambiental `AHT10` (`ENV1`), sensor de distância `VL53L0X` (`TOF1`) e acelerômetro `MPU-6050 / GY-521` (`VIB1`) | Cada sensor encaixa no seu soquete na ordem dos pinos dele: `AHT10` SDA, SCL, GND, VIN; `VL53L0X` XSHUT, GPIO1, SDA, SCL, GND, VIN; `GY-521` INT, AD0, XCL, XDA, SDA, SCL, GND, VCC | Endereços `0x38`, `0x29` e `0x68`. No `GY-521`, o AD0 já vai ao GND pela placa. XSHUT, GPIO1, INT, XCL e XDA ficam sem ligação. |
| **`J9` da placa-base** | Sensor de vazamento / nível de água (`LK1`) | − (GND), + (3,3 V), S (`GPIO 34`) | 3 cabos, sem módulo, na mesma ordem dos pinos do sensor. Sempre no 3,3 V. A placa sensora liga ao módulo comparador pelos dois fios dela. |
| **`J10` da placa-base** → `J1` do módulo de água | Sensor de vazão de água `YF-S201` (`FS1`) | GND, 5 V, pulso (`GPIO 27`) | 3 cabos. Não troque com o cabo do `J9`, que também tem 3 pinos: o pino 2 do `J10` tem 5 V. |
| **`J2` do módulo de água** | Fios do `YF-S201` | Preto (GND), vermelho (5 V), amarelo (pulso) | O pulso passa por dois resistores de 10 kΩ, que reduzem os pulsos de 5 V do sensor para um nível seguro para o `ESP32`. Isso depende do resistor interno de 10 kΩ do sensor testado: numa peça de reposição, confira a saída antes de ligar (Passo 6). |

> **Buzzer ativo:** fica em silêncio ao ligar o dispositivo. Ele toca por **5 segundos** e para sozinho quando a plataforma abre um alerta **Crítico**. Quando chega um aviso, ele repete grupos de bipes curtos por **5 segundos**: **2 bipes** por grupo, ou **3** se o aviso for Crítico (Seção 5.4).

> **Software de bancada:** o perfil padrão (`PERFIL_DEV`) lê os sensores da bancada com o `TUF-2000M` como medidor de vazão. Se faltar um sensor habilitado, a tela dele pode mostrar `SEM LEITURA` e os LEDs podem indicar falha (Tabela 7). O `YF-S201` é lido nos perfis `PERFIL_AGUA` ou `PERFIL_AGUA_VAZAMENTO`. Para montar só parte dos sensores, a equipe técnica grava o perfil de software que corresponde a eles (Seção 3.7).

### 2.4. Passo a passo

Cada passo diz o que encaixar ou ligar, mostra a foto da placa daquele passo e termina com uma conferência visual, feita antes de seguir para o próximo passo e **sem energia**.

#### Passo 1: Conferir as placas e encaixar o ESP32

1. Separe a placa-base e os quatro módulos (interface, energia, ambiente e água). Confira se nenhuma solda está solta ou encostando na solda vizinha.
2. Confira os quatro fios soldados por cima da placa-base (`JP1`, `JP2`, `JP3` e `JP5`). Eles completam ligações que não cabem nas trilhas: o 3,3 V dos conectores `J7`, `J8` e `J9`, o MOSI do leitor de cartão e o pulso da água.
3. Encaixe o `ESP32 DevKitC (U1)` nos soquetes `J1` e `J2`, com o conector USB virado para a borda da placa, como na Figura 3. O pino **3V3** do ESP32 fica no pino 1 do `J1`.

<div align="center">

*Figura 3: Placa-base com o ESP32, o leitor microSD e o buzzer encaixados, ligada à placa de interface e ao display.*

![Figura 3 - Placa-base](../assets/computacao/prototipo-final/pcb-placa-base-face-componentes.jpeg)

*Fonte: Elaborado pelos autores (2026).*

</div>

**Confira antes de seguir:** nenhum pino do ESP32 ficou fora do soquete; com o multímetro em continuidade, o pino 3V3 do ESP32 **não apita** com o pino 5V nem com o GND.

#### Passo 2: Encaixar o leitor microSD e o buzzer

1. Encaixe o leitor de cartão (`SD1`) no `J3`, com o pino CS do leitor no pino 1 (ordem na Tabela 3).
2. Encaixe o buzzer (`BZ1`) no `J4`, com o lado **+** no pino 1.
3. Encaixe o cartão de 16 GB formatado em FAT32 no leitor.

**Confira antes de seguir:** os nomes impressos no leitor (CS, SCK, MOSI, MISO, VCC e GND) seguem a ordem do `J3`; o **+** do buzzer está no pino 1 do `J4`.

> **Atenção:** coloque e retire o cartão somente com o dispositivo desligado.

#### Passo 3: Ligar a placa de interface e o display

1. Ligue o `J5` da placa-base ao `J1` da placa de interface com 11 cabos, pino 1 com pino 1 (Tabela 3).
2. Ligue o `J2` da placa de interface ao adaptador I2C do display (`S07`) com 4 cabos: GND, VCC, SDA e SCL, na mesma ordem dos pinos do adaptador.
3. Se no Passo 9 o fundo do display acender sem texto, gire devagar o trimpot azul do adaptador com a chave de fenda até as letras aparecerem.

> **Antes de ligar o SDA e o SCL:** com o display alimentado e esses dois cabos ainda soltos, meça com o multímetro a tensão entre SDA e GND e entre SCL e GND. Se der perto de 5 V, o adaptador tem resistores que puxam as linhas para 5 V. Nesse caso, ligue o SDA e o SCL por um conversor de nível bidirecional 3,3 V ↔ 5 V, com o lado de 3,3 V no ESP32 e o de 5 V no display. Na montagem validada da bancada e da placa, o display foi ligado direto.

<div align="center">

*Figura 4: Placa de interface, com os LEDs branco, vermelho, amarelo, verde e azul, o botão e os conectores J1 (11 pinos, em cima) e J2 (display, à esquerda).*

![Figura 4 - Placa de interface](../assets/computacao/prototipo-final/pcb-interface-face-componentes.jpeg)

*Fonte: Elaborado pelos autores (2026).*

</div>

**Confira antes de seguir:** a ordem das cores dos 11 cabos é a mesma nas duas pontas; o VCC do display está no pino 2 do `J2` da placa de interface (5 V).

#### Passo 4: Ligar o módulo de energia e os sensores de tensão e de corrente

1. Ligue o `J6` da placa-base ao `J1` do módulo de energia com 5 cabos, pino 1 com pino 1.
2. Com o cabo de força **fora da tomada**, prenda os dois fios do cabo de força 2P no borne do primário do `ZMPT101B (V1)` com a chave de fenda e isole o borne com fita isolante ou termorretrátil.
3. Ligue o VCC, o OUT e o GND do `ZMPT101B` ao `U1` do módulo de energia, nessa ordem.
4. Confira se o jack P2 está preso pelos dois fios ao `J2` do módulo e encaixe nele o plugue P2 do `SCT-013-030 (SCT1)`.

<div align="center">

*Figura 5: Módulo de energia, com os cabos do ZMPT101B, os fios do jack do SCT-013-030 e os cinco cabos que vão à placa-base.*

![Figura 5 - Módulo de energia](../assets/computacao/prototipo-final/pcb-energia-face-componentes.jpeg)

*Fonte: Elaborado pelos autores (2026).*

</div>

**Confira antes de seguir:** o OUT do `ZMPT101B` está no pino 2 do `U1`; o borne do primário está apertado e isolado; nenhum fio do cabo de força encosta nas placas.

> **Rede elétrica:** o borne do primário fica na tensão da tomada (127 V). Não toque na placa com o cabo ligado, não ligue o GND do `ESP32` à rede e só coloque o cabo na tomada no fim do Passo 9.

#### Passo 5: Ligar o módulo de ambiente

1. Encaixe o `AHT10 (ENV1)`, o `VL53L0X (TOF1)` e o `MPU-6050 (VIB1)` nos soquetes `U1`, `U2` e `U3` do módulo de ambiente. Confira se os nomes dos pinos de cada sensor seguem a ordem da Tabela 3.
2. Ligue o `J8` da placa-base ao `J1` do módulo com 4 cabos, pino 1 com pino 1.

<div align="center">

*Figura 6: Módulo de ambiente com o MPU-6050 (em cima), o VL53L0X (placa roxa) e o AHT10 encaixados.*

![Figura 6 - Módulo de ambiente](../assets/computacao/prototipo-final/pcb-modulo-ambiente-face-componentes.jpeg)

*Fonte: Elaborado pelos autores (2026).*

</div>

**Confira antes de seguir:** nenhum sensor ficou deslocado um pino no soquete; o cabo do `J8` não foi trocado com o do `J7`, que também tem 4 pinos.

> **Alimentação:** estes três sensores usam somente 3,3 V. Não ligue nenhum deles ao 5 V nem ao barramento do display (`GPIO 21` e `GPIO 22`).

#### Passo 6: Ligar o módulo de água e o sensor de vazão YF-S201

1. Confira se os fios do `YF-S201 (FS1)` estão no `J2` do módulo de água na ordem preto (GND), vermelho (5 V) e amarelo (pulso).
2. Ligue o `J10` da placa-base ao `J1` do módulo com 3 cabos, pino 1 com pino 1.

Os dois resistores do módulo só reduzem o sinal para um nível seguro porque o sensor usado nos testes tem, por dentro, um resistor de 10 kΩ entre o fio amarelo e os 5 V. Outros lotes do `YF-S201` podem ter um resistor interno diferente ou nenhum. **Se for usar uma peça de reposição**, confira a saída antes de ligá-la ao ESP32: ligue o `J10` sem o cabo do pino 3 (pulso) e meça com o multímetro a tensão entre o pino 3 do `J1` do módulo e o GND enquanto a água passa pelo sensor (ou girando a hélice com um sopro). O valor mais alto deve ficar perto de 3,3 V e nunca acima disso. Se passar de 3,3 V ou ficar sempre em 0 V, não ligue o cabo do pino 3 e chame a equipe técnica para ajustar os resistores.

<div align="center">

*Figura 7: Módulo de água por pulso, com os dois resistores de 10 kΩ e o sensor YF-S201 ao fundo.*

![Figura 7 - Módulo de água](../assets/computacao/prototipo-final/pcb-modulo-agua-face-componentes.jpeg)

*Fonte: Elaborado pelos autores (2026).*

</div>

**Confira antes de seguir:** o fio amarelo do sensor está no pino 3 do `J2` do módulo; o cabo do `J10` não foi trocado com o do `J9`.

> **Alimentação:** mantenha as placas longe da tubulação e da água.

#### Passo 7: Ligar o sensor de vazamento

1. Ligue o módulo comparador do sensor (`LK1`) ao `J9` da placa-base com 3 cabos: **−** no pino 1, **+** no pino 2 (3,3 V) e **S** no pino 3.
2. Ligue a placa sensora ao módulo comparador pelos dois fios que acompanham o sensor. Na Figura 1, o sensor é a marcação 3.

**Confira antes de seguir:** o **+** do sensor está no pino 2 do `J9`, e o cabo está no `J9`, e não no `J10`.

> **Alimentação:** o `J9` tem 3,3 V, e não 5 V. Assim o sinal do sensor nunca passa do limite do `GPIO 34`.

#### Passo 8: Ligar o medidor ultrassônico TUF-2000M

O medidor `TUF-2000M (UF1)` chega ao ESP32 por dois fios (A e B), passando pelo conversor `XY-K485 (CV1)` (marcações 6, 7 e 11 da Figura 1). Os transdutores `TM-1` só são presos no cano na hora da instalação (Seção 3.4.8).

1. Ligue o `XY-K485` ao `J7` da placa-base com 4 cabos: GND no pino 1, VCC no pino 2 (3,3 V), **RXD no pino 3** e **TXD no pino 4**.
2. Ligue o **A** do conversor ao **A(+)** do medidor e o **B** ao **B(−)**.
3. Ligue um fio do GND do medidor ao GND do ESP32, junto com o GND do `XY-K485` (pino 1 do `J7`). Sem esse fio, a comunicação falha mesmo com A e B certos.
4. O medidor é alimentado à parte, conforme o manual do fabricante. A montagem completa dele (gel, distância dos transdutores e menus) está no [guia de montagem do protótipo físico](outros/montagem-prototipo-fisico.md#medidor-de-vazão-ultrassônico-tuf-2000m).

**Confira antes de seguir:** o VCC do conversor está no pino 2 do `J7` (3,3 V); o RXD está no pino 3 e o TXD no pino 4, e não na ordem impressa no conversor; o A está no A(+) e o B no B(−); o GND do medidor está ligado.

> **Alimentação:** ligue o VCC do `XY-K485` só no **3,3 V**. No 5 V, o conversor manda 5 V para o `GPIO 14` e pode queimar o ESP32.

#### Passo 9: Conferir a montagem e ligar pela primeira vez

1. Compare cada cabo com a Tabela 3: pino 1 com pino 1 em todos os conectores, o cabo do vazamento no `J9` e o da água no `J10`.
2. Com tudo desligado, coloque o multímetro em continuidade no `J6` da placa-base e confira que **não há** continuidade entre o pino 1 (5 V) e o pino 4 (GND), entre o pino 2 (3,3 V) e o pino 4, nem entre o pino 1 e o pino 2.
3. Ligue o cabo USB do `ESP32 DevKitC` ao computador. Todos os LEDs devem acender juntos por cerca de 1 segundo, e o display deve mostrar `Todos sensores` e `Cartao SD: OK`. Se algo não acontecer, desligue o cabo e volte ao passo daquele componente.
4. Por último, coloque o cabo de força do `ZMPT101B` na tomada e ligue a alimentação do `TUF-2000M`.
5. Siga a conferência da Seção 3.6 para confirmar que cada sensor está lendo. A Figura 1 mostra a montagem completa.

> O dispositivo já sai da bancada com o software gravado. Gravar ou atualizar o software é tarefa da equipe técnica (Seção 3.7).

---

## 3. Guia de instalação

Este guia é para quem vai instalar o EcoFluxo no edifício, normalmente o técnico de manutenção predial. O dispositivo chega montado (Seção 2) e com o software já gravado: instalar significa escolher o local, fixar o módulo central, posicionar cada sensor no equipamento, ligar e conferir se está tudo funcionando. Nos edifícios da JLL, esses pontos ficam em casas de máquinas, salas técnicas e quadros elétricos, perto dos equipamentos monitorados (climatização, *chillers*, bombas e quadros).

> **Segurança antes de começar:**
> * O `Transformador de Corrente SCT-013-030` é instalado dentro do quadro elétrico e o `Sensor de Tensão AC ZMPT101B` é ligado à tomada. Mexer no quadro elétrico é tarefa de profissional habilitado (**NR-10**), com luvas isolantes e, sempre que possível, com o circuito desligado.
> * Para instalar sensores acima de 2 m do piso, siga a **NR-35** (trabalho em altura).
> * Antes de mexer na tubulação de água, feche o registro.

**Protótipo de bancada ou instalação definitiva**

Este guia descreve a instalação do **protótipo de bancada**, que é a versão entregue nesta etapa do projeto. A instalação definitiva em campo, nos edifícios da JLL, depende de uma versão adaptada do dispositivo, que ainda não foi construída. A Tabela 4 mostra o que muda entre as duas; a evolução completa está na [documentação do projeto](documentacao.md#evolução-para-instalação-em-campo).

**Tabela 4: Diferenças entre o protótipo de bancada e a instalação definitiva em campo**

| Aspecto | Protótipo de bancada (versão entregue) | Instalação definitiva em campo (prevista) |
| :--- | :--- | :--- |
| **Montagem** | Placa-base e quatro módulos de circuito impresso, ligados por cabos *jumper* curtos; o módulo central fica ao lado do equipamento. | Placa de circuito impresso industrial, com conectores presos. |
| **Proteção** | Sem caixa e sem grau IP: só ambiente interno, seco e abrigado. | Caixa com proteção contra poeira e umidade (IP65). |
| **Alimentação** | Cabo USB ligado a um carregador ou a um computador. | Fonte industrial. |
| **Corrente** | `SCT-013-030`, confiável até cerca de 24 A. | Sensor dimensionado para a corrente do equipamento. |
| **Vibração** | `MPU-6050`, sensor de bancada. | Acelerômetro industrial. |
| **Rede** | Wi-Fi de 2,4 GHz. | Conectividade planejada para o local (Wi-Fi, 4G ou LoRaWAN). |

### 3.1. Antes de ir ao local

Confira estes itens antes de levar o dispositivo ao ponto de instalação:

1. **Equipamento definido:** confirme com o(a) gestor(a) de facilities qual equipamento este dispositivo vai monitorar. Quem cadastra o dispositivo na plataforma é a equipe técnica.
2. **Rede:** confirme que há Wi-Fi de **2,4 GHz** com senha no local e que a TI liberou as portas da Seção 1.2.4 (checklist da Seção 1.2.6).
3. **Tomadas:** são necessárias duas tomadas perto do ponto de instalação, uma para o carregador USB do `ESP32 DevKitC` e outra para o plugue do `ZMPT101B`. O medidor `TUF-2000M` também precisa de alimentação, conforme o manual do fabricante: confira antes da visita se será preciso uma terceira tomada.
4. **Cartão de memória:** confira se o cartão de memória de 16 GB está encaixado no leitor de cartão (`SD1`). Ele guarda as medições quando a rede cai, e só deve ser colocado ou retirado com o dispositivo desligado.
5. **Material de fixação:** abraçadeiras de nylon, fita dupla face de alta fixação, fita veda-rosca, chave de grifo ou inglesa, luvas isolantes e um celular com acesso ao painel.

### 3.2. Onde instalar o módulo central

O módulo central é a placa-base com o `ESP32 DevKitC (U1)`, o leitor de cartão e o buzzer, junto com a placa de interface (LEDs e botão) e o display LCD (`S07`). Escolha o local seguindo a Tabela 5.

**Tabela 5: Critérios para escolher o local do módulo central**

| Critério | O que observar |
| :--- | :--- |
| **Perto do equipamento** | No protótipo, os sensores são ligados ao módulo central por fios curtos (*jumpers*). Por isso, o módulo fica ao lado do equipamento monitorado, e não em outra sala. |
| **Fora do equipamento** | Fixe o módulo na parede ou em uma estrutura ao lado, e nunca sobre o equipamento. A vibração de motores e bombas solta os *jumpers*, e furar o equipamento faz perder a garantia do fabricante. |
| **Local seco** | Mantenha o módulo longe de respingos, de bandejas de condensado e do piso que pode alagar. Se houver tubulação de água por perto, instale o módulo acima dela ou ao lado, nunca embaixo. |
| **Sinal de Wi-Fi** | No ponto exato da instalação, conecte o celular à rede de 2,4 GHz e abra uma página qualquer. Se ela demorar ou não carregar, o sinal não serve: escolha outro ponto ou peça um repetidor à TI. |
| **Visível e alcançável** | Deixe o display e os LEDs à altura dos olhos e o botão ao alcance da mão, porque é por eles que o técnico confere o estado do dispositivo no local. |

**Grau de proteção:** o protótipo atual **não tem caixa de proteção** e, por isso, não tem grau IP. Ele só pode ser instalado em **ambiente interno, seco e abrigado**. Para a instalação definitiva em campo estão previstas uma caixa com proteção contra poeira e umidade (**IP65**) e uma fonte industrial.

**Fixação:** prenda a placa-base e os módulos em uma superfície plana com fita dupla face, perto o bastante uns dos outros para que os cabos entre eles não fiquem esticados. Prenda os cabos com abraçadeiras para que nenhum fio fique esticado ou solto.

### 3.3. Alimentação

1. O `ESP32 DevKitC` é alimentado pelo **cabo USB de dados** do kit, ligado a um carregador USB na tomada. O carregador **não faz parte do kit** e precisa fornecer **5 V e pelo menos 1 A**, porque o ESP32 tem picos de cerca de 0,5 A ao transmitir pelo Wi-Fi, somados ao consumo do display, do cartão e dos sensores. Carregadores de menos de 1 A podem fazer o dispositivo reiniciar sozinho. Durante os testes, o cabo também pode ser ligado a um computador.
2. Ligue o carregador somente depois de posicionar todos os sensores (Seção 3.4).
3. Se a energia cair, o dispositivo desliga e volta a funcionar sozinho quando a energia retorna. O total acumulado de água e de energia é retomado a partir do cartão de memória.

### 3.4. Posicionamento de cada sensor

Siga as orientações abaixo para posicionar corretamente cada sensor no ponto de medição, respeitando os cuidados de segurança (NR-10, NR-35 e fechamento de registros) e os limites operacionais de cada módulo.

#### 3.4.1. Sensor de vazão de água YF-S201 (FS1)

* **Onde:** na tubulação de água do ramal que será medido (rosca de 1/2"). Este é o único sensor **invasivo** do kit: ele entra no lugar de um trecho do cano, então a instalação deve ser feita por quem tem prática com encanamento.
* **Como instalar:** feche o registro, aplique fita veda-rosca nas duas pontas e rosqueie o sensor com a **seta do corpo apontando no sentido em que a água corre**. Com a seta ao contrário, o sensor não mede corretamente.
* **Depois de instalar:** abra o registro devagar e deixe a água correr por alguns segundos para tirar o ar da tubulação. Confira se não há gotejamento nas roscas.
* **Limites:** o sensor mede de **1 a 30 L/min**. Abaixo de 1 L/min, a precisão não é garantida; acima de 30 L/min, o dispositivo marca a leitura como falha.

#### 3.4.2. Transformador de corrente SCT-013-030 (SCT1)

* **Onde:** no quadro elétrico, no cabo que alimenta o equipamento monitorado (motor, bomba ou *chiller*).
* **Como instalar:** abra a garra do sensor e abrace **somente o fio de fase**. Se a garra abraçar o cabo inteiro, com fase e neutro juntos, a leitura fica perto de zero. Feche a garra até ouvir o clique da trava e encaixe o plugue P2 no jack do módulo de energia.
* **Sentido:** se a potência aparecer negativa no display (Seção 3.6), basta virar o sensor no fio.
* **Limites:** o sensor aceita até 30 A, mas no protótipo a medição é confiável até cerca de **24 A**. Para equipamentos com corrente maior, é preciso um sensor de outro modelo.

#### 3.4.3. Sensor de tensão AC ZMPT101B (V1)

* **Onde:** o plugue do sensor vai em uma tomada de 127 V, de preferência do mesmo circuito do equipamento monitorado, para que a potência calculada corresponda a ele.
* **Cuidados:** a placa do sensor fica ligada à rede elétrica. Encaixe e retire o plugue sem tocar na placa e mantenha o borne isolado. O sensor mede até 250 V.

#### 3.4.4. Sensor de vazamento / nível de água (LK1)

* **Onde:** no piso, no ponto mais baixo onde a água se acumula primeiro, por exemplo junto à base da bomba, embaixo da bandeja de condensado ou abaixo das conexões da tubulação.
* **Como instalar:** deite a placa sensora no piso com as trilhas metálicas para cima e prenda as bordas com fita, sem cobrir as trilhas. O módulo pequeno ligado a ela (comparador) fica em local elevado, fora do alcance da água.

#### 3.4.5. Sensor ambiental AHT10 (ENV1)

* **Onde:** no ar da sala, para medir a temperatura e a umidade do ambiente, e não a do equipamento.
* **Cuidados:** mantenha o sensor longe de saídas de ar-condicionado, da carcaça de motores, do sol direto e do próprio `ESP32 DevKitC`, que esquenta um pouco durante o uso. Não encoste o sensor em superfícies quentes.

#### 3.4.6. Sensor de distância laser ToF VL53L0X (TOF1)

* **Onde:** na lateral de uma porta ou corredor, com o feixe atravessando a passagem na horizontal, apontado para o batente ou a parede do lado oposto.
* **Altura:** na altura do tronco de um adulto. Assim o feixe pega o corpo, que passa uma vez só. Mais baixo, ele pega as pernas, que passam pelo feixe uma de cada vez e podem gerar contagem dobrada; mais alto, pode não pegar pessoas baixas. O feixe se abre em um cone de cerca de 25°, e a altura certa deve ser confirmada no local com algumas passagens de teste (Seção 3.6).
* **Largura da passagem:** o sensor conta uma pessoa quando algo passa a menos de **1 m** dele. Em passagens mais largas que isso, a equipe técnica precisa ajustar o limite no software antes da instalação.
* **Cuidados:** mantenha a lente limpa, sem sol direto, e não deixe nada parado no caminho do feixe (vaso, caixa, porta que fica aberta). Esse sensor conta passagens, mas não identifica pessoas nem diferencia entrada de saída.

#### 3.4.7. Acelerômetro e giroscópio MPU-6050 / GY-521 (VIB1)

* **Onde:** na carcaça do motor ou da bomba, o mais perto possível do mancal (a peça que apoia o eixo). É por ele que a vibração do eixo chega à carcaça, e é nesse ponto que a norma de avaliação de vibração em máquinas (ISO 20816) indica fazer a medição.
* **Como instalar:** limpe a superfície e prenda o sensor de forma **rígida**, com abraçadeira ou fita dupla face de alta fixação, sem furar o equipamento. Se o sensor ficar com folga, ele mede o balanço da própria placa, e não a vibração da máquina. Prenda também o cabo, para que ele não seja puxado pelo movimento.
* **Observação:** o MPU-6050 é um sensor de bancada. Na instalação definitiva, ele deve ser trocado por um acelerômetro industrial.

#### 3.4.8. Medidor de vazão ultrassônico TUF-2000M (UF1)

* **Onde:** num trecho **reto** do cano de água, que fique sempre cheio, com diâmetro entre DN50 e DN700 (a faixa dos transdutores `TM-1`). O ideal é ter, em linha reta, pelo menos 10 vezes o diâmetro do cano antes dos transdutores e 5 vezes depois, longe de curvas, registros e bombas.
* **Como instalar:** limpe a superfície do cano, passe gel acoplante em cada transdutor e prenda os dois por fora do tubo, sem cortar nada. A distância entre eles é a que o medidor mostra no menu **M25**, depois de preencher os dados do cano.
* **Configuração no medidor:** diâmetro externo (M11), espessura da parede (M12), material (M14), fluido água (M20), transdutor TM-1 (M23) e montagem em V ou em Z (M24). Para conversar com o dispositivo: endereço 1 (M46), 9600 bps e 8N1 (M62) e protocolo MODBUS-RTU (M63). Antes de começar a medir, faça o zero do medidor (M42) com o cano cheio e o registro fechado.
* **Conferência:** o menu **M90** mostra a qualidade do sinal. O mesmo número aparece no display do dispositivo (tela `Sinal` do `TUF-2000M` na Tabela 6).
* **Alimentação:** o medidor é alimentado à parte, conforme o manual do fabricante.

O passo a passo completo, com a tabela de menus, está no [guia de montagem do protótipo físico](outros/montagem-prototipo-fisico.md#medidor-de-vazão-ultrassônico-tuf-2000m).

### 3.5. Ligar o dispositivo

1. Confira se o cartão de memória está encaixado, se os sensores habilitados estão conectados e, no perfil padrão, se o medidor `TUF-2000M` está conectado (ele é ligado por último, Seção 5.1).
2. Ligue o carregador USB na tomada. Todos os LEDs acendem juntos por cerca de 1 segundo (teste das lâmpadas).
3. O display mostra `Todos sensores` na primeira linha e `Cartao SD: OK` na segunda. Se aparecer `Cartao SD: ERRO`, desligue o dispositivo, reencaixe o cartão e ligue de novo.
4. Cerca de 10 segundos depois, o display passa a mostrar as medições.
5. Se for a primeira vez que o dispositivo é usado nesta rede Wi-Fi, configure a rede seguindo o Guia de configuração (Seção 4) e depois volte para a Seção 3.6.

### 3.6. Como saber se a instalação está correta

Faça as cinco conferências abaixo, na ordem. Cada uma diz onde olhar, o que esperar e o que fazer se algo sair do esperado. Basta olhar o dispositivo e o celular, sem nenhuma ferramenta.

**1. LEDs**
* **Onde olhar:** nos cinco LEDs do dispositivo.
* **O que esperar:** o **LED verde aceso fixo** e o **LED branco piscando a cada 1 segundo**. O branco piscando é normal nesta versão: ele indica que o dispositivo está usando o perfil padrão (`PERFIL_DEV`).
* **Se estiver diferente:** procure a combinação na Tabela 7 e siga a coluna "O que fazer".

**2. Telas do display**
* **Onde olhar:** no display. Cada toque curto no botão passa para a tela seguinte.
* **O que esperar:** cada tela mostra os valores da Tabela 6, e o teste rápido de cada sensor dá o resultado indicado.
* **Se estiver diferente:** se uma tela mostrar `SEM LEITURA`, confira os cabos daquele sensor (Seção 2). Se continuar, chame a equipe técnica.

**Tabela 6: Telas do display e teste rápido de cada sensor**

Em todas as telas, a **linha 1** diz o que é medido e a **linha 2** mostra o valor com a unidade (por exemplo, `156.2 W`) ou um estado por extenso (por exemplo, `SEM LEITURA`). O número `1/3` no canto direito de uma das linhas mostra em qual tela daquele sensor você está: `1/3` é a primeira de três. O display não tem acentos, por isso aparece `Agua`, `Tensao` e `Vazao`. As abreviações e unidades estão explicadas na **etiqueta da frente da bancada** (Figura 8). As telas "Alternativa" só aparecem nas montagens com `YF-S201` (perfis `PERFIL_AGUA` e `PERFIL_AGUA_VAZAMENTO`).

| Tela no perfil padrão | Sensor | O que aparece | Teste rápido |
| :---: | :--- | :--- | :--- |
| Alternativa (1/2) | Vazão de água (`YF-S201`) | `Agua total   1/2` / `12.345 L` | Abra uma torneira do ramal: o total deve subir. |
| Alternativa (2/2) | Vazão de água (`YF-S201`) | `Vazao        2/2` / `1.25 L/min` | Com a torneira aberta, a vazão deve ficar acima de zero. |
| **1** | Energia (`SCT-013-030` e `ZMPT101B`) | `Potencia     1/4` / `156.2 W` | Com o equipamento ligado, a potência deve ser **positiva** (sem sinal de menos). |
| **2** | Energia (`SCT-013-030` e `ZMPT101B`) | `Tensao/Corr  2/4` / `127.0 V 1.23 A` | A tensão deve ficar perto de 127 V, e a corrente sobe com o equipamento ligado. Se aparecer `FALHA TENSAO`, `FALHA CORRENTE` ou `FALHA TENS+CORR`, confira o sensor indicado. |
| **3** | Energia (`SCT-013-030` e `ZMPT101B`) | `Energia      3/4` / `12.3 Wh` | Com o equipamento ligado, o número deve subir aos poucos. |
| **4** | Energia (`SCT-013-030` e `ZMPT101B`) | Tela de ajuste: `DC 1340/1000 4/4` / `Pico 620-1380mV` | Tela da equipe técnica: não precisa conferir nada nela. |
| **5** | Vazamento (`LK1`) | `Vazamento` / `Seco 120 mV` | Pingue uma gota de água nas trilhas da placa: a tela muda para `VAZAMENTO!` / `MOLHADO 850 mV`. Seque a placa depois, porque ela continua marcando vazamento enquanto estiver molhada. |
| **6** | Temperatura e umidade (`AHT10`) | `Temp. e umidade` / `24.3°C  55%` | Os valores devem ser parecidos com os de um termômetro da sala. |
| **7** | Passagem de pessoas (`VL53L0X`) | `Passagens 0` / `Distancia 1350mm` | Com a passagem livre, a distância deve ser maior que 1100 mm, ou aparecer como `Distancia --` se a parede do outro lado estiver longe. Passe na frente do sensor: a contagem sobe. |
| **8** | Vibração (`MPU-6050`) | `Vibracao     1/3` / `0.012 g` | Com o equipamento ligado, o número deve ser maior do que com ele desligado. |
| **9** | Vibração (`MPU-6050`) | Em cada direção (X, Y e Z, nessa ordem; `.010` = 0,010 g): `Vibracao XYZ 2/3` / `.010 .008 .005 g` | Nenhum teste: tela só para consulta. |
| **10** | Vibração (`MPU-6050`) | Tela de ajuste: `Gravidade 1.00 g` / `NORMAL       3/3` | Com o equipamento desligado, a gravidade deve ficar perto de **1.00 g**. Isso mostra que o sensor está lendo certo. |
| **11** | Vazão ultrassônica (`TUF-2000M`) | `Agua total   1/3` / `345.678 L` | Com água passando no cano, o total deve subir aos poucos. Ele só soma com sinal 60 ou mais (tela 13) e vazão acima de 0,5 L/min. |
| **12** | Vazão ultrassônica (`TUF-2000M`) | `Vazao        2/3` / `20.57 L/min` | Com água passando no cano, a vazão deve ficar acima de zero. |
| **13** | Vazão ultrassônica (`TUF-2000M`) | Tela de ajuste: `Sinal 85     3/3` / `Erro 0000` | Quanto mais perto de 99 o sinal, melhor, e o erro deve ficar em `0000`. Se aparecer `Sem Modbus`, o dispositivo não está conversando com o medidor (Tabela 7). |

> Se a segunda linha de qualquer tela alternar com `Cartao SD: ERRO`, o cartão de memória não está gravando. Desligue o dispositivo e reencaixe o cartão.

<div align="center">

*Figura 8: Etiqueta da frente da bancada, com a legenda do display (imprimir em 120 × 80 mm).*

![Figura 8 - Etiqueta com a legenda do display](../assets/manual/operacao/etiqueta-legenda-display.svg)

*Fonte: Elaborado pelos autores (2026).*

</div>

**3. Conexão com a internet**
* **Onde olhar:** nos LEDs amarelo e azul.
* **O que esperar:** nenhum dos dois aceso.
* **Se estiver diferente:** **amarelo aceso sozinho** quer dizer que o dispositivo não entrou no Wi-Fi: refaça a configuração da Seção 4 ou procure um ponto com sinal melhor. **Amarelo e azul acesos** quer dizer que o Wi-Fi funciona, mas o dispositivo não chega ao servidor: peça à TI do edifício para liberar a porta **8883** (Seção 1.2.4).

**4. Cartão de memória**
* **Onde olhar:** no display, logo ao ligar, e na segunda linha de qualquer tela.
* **O que esperar:** `Cartao SD: OK` ao ligar e nenhum aviso `Cartao SD: ERRO` depois. Sem o cartão funcionando, as medições feitas enquanto a rede estiver fora do ar são perdidas.
* **Se estiver diferente:** desligue o dispositivo, reencaixe o cartão e ligue de novo. Se o aviso voltar, chame a equipe técnica.

**5. Painel**
* **Onde olhar:** no painel da plataforma EcoFluxo, pelo celular ou pelo computador. No perfil do técnico, veja o quadro **Estado dos ativos** na tela **Início**; no perfil do gestor, abra a aba **Ativos** e localize o equipamento monitorado.
* **O que esperar:** o equipamento não aparece como `Desconectado`, e a última leitura é de poucos segundos atrás (no técnico, ao lado do valor ou, se todos os ativos estiverem normais, a frase **"Todos os ativos estão normais."**; no gestor, na coluna **Atualizado**). No gestor, tocando no equipamento, o campo **Comunicação** mostra o mesmo horário.
* **Se estiver diferente:** se o equipamento continuar como `Desconectado`, confira o Wi-Fi do local (conferência 3). Se ele nem aparecer na lista, peça à equipe técnica para cadastrar o dispositivo.

Se as cinco conferências derem certo, a instalação está concluída. Deixe o dispositivo funcionando por 2 minutos e confira se o LED verde continua aceso, sem nenhum LED vermelho piscando.

**Tabela 7: Combinações de LEDs durante a instalação**

| LEDs acesos | O que significa | O que fazer |
| :--- | :--- | :--- |
| Verde fixo (com o branco piscando) | Tudo funcionando | Nada. |
| Amarelo | Sem Wi-Fi | Configurar a rede (Seção 4) ou melhorar o sinal no local. |
| Amarelo + azul | Com Wi-Fi, mas sem conexão com o servidor | Pedir à TI a liberação da porta 8883 e conferir se a rede tem internet. |
| Verde + amarelo (e `Cartao SD: ERRO` no display) | Cartão de memória ausente ou com erro | Desligar, reencaixar o cartão e ligar de novo. |
| Verde + amarelo + azul | O cartão de memória gravou só parte das medições (por exemplo, cartão cheio) | Desligar, reencaixar o cartão e ligar de novo. Se continuar, trocar o cartão ou chamar a equipe técnica. |
| Verde + azul | Display sem resposta | Conferir os cabos entre a placa de interface e o display (Passo 3 da Seção 2). |
| Amarelo + azul + vermelho piscando | Sensor ambiental, de distância ou de vibração sem resposta, ou medidor ultrassônico sem comunicação (`Sem Modbus` na tela `Sinal` do display) | Ver qual tela mostra `SEM LEITURA` (no `VL53L0X`, `Passagens --`) e conferir os cabos desse sensor. No `TUF-2000M`, conferir também se ele está ligado, os fios A e B (sem inverter), o GND comum e os menus M46, M62 e M63 (Seção 3.4.8). |
| Vermelho piscando | Sinal fora do esperado num sensor: energia (inclusive corrente acima de cerca de 24 A), vazamento (sinal instável ou sensor solto), vibração, ou erro grave do medidor ultrassônico (sem sinal ou cano vazio) | Ver a tela desse sensor (Tabela 6) e conferir os cabos. No `TUF-2000M`, conferir se o cano está cheio, o gel e a distância entre os transdutores (Seção 3.4.8). |
| Azul + vermelho piscando | Leitura acima do limite do sensor (vazão, corrente, tensão ou vibração) | Conferir se o sensor é adequado ao equipamento (Seção 3.4). |
| Amarelo + vermelho piscando | Ciclo de medição atrasado | Desligar e ligar de novo. Se continuar, chamar a equipe técnica. |
| Verde + vermelho piscando, alternando com verde + amarelo (e `Cartao desligado` ao ligar) | O dispositivo reiniciou várias vezes seguidas | Chamar a equipe técnica. |
| Verde + amarelo piscando | Alerta aberto pela plataforma ou temperatura alta na bancada (35 °C ou mais) | Não é defeito de instalação (ver Seção 5.4). |
| Verde + azul piscando | Portal de configuração do Wi-Fi aberto | Terminar a configuração (Seção 4). |

> Quando há mais de um problema ao mesmo tempo, as combinações se alternam a cada 2 segundos.

#### Como reconhecer uma leitura válida

Uma leitura é válida quando a tela do sensor mostra um número, e não `SEM LEITURA`, `--` ou `FALHA`, e o LED vermelho não está piscando. **Zero também pode ser uma leitura válida:** com a água parada, a tela `Vazao` mostra `0.00 L/min` (tanto no medidor ultrassônico quanto no `YF-S201`), e com o equipamento desligado a corrente fica perto de zero. Uma falha sempre aparece como `SEM LEITURA`, `FALHA` ou LED vermelho piscando.

A exceção é o sensor de vazão `YF-S201`: se o fio amarelo se soltar, ele também mostra zero. Por isso, abra uma torneira do ramal (teste da Tabela 6). Se a vazão continuar em zero com a água passando, confira o Passo 6 da Seção 2.

#### Quando chamar a equipe responsável

Chame a equipe técnica responsável pelo dispositivo quando:

* o LED verde ficar aceso com o vermelho piscando, ou o display mostrar `Cartao desligado` ao ligar, sinal de que o dispositivo reiniciou várias vezes seguidas;
* um sensor continuar em `SEM LEITURA` depois de conferir os cabos dele (Seção 2);
* o LED amarelo aceso com o vermelho piscando voltar depois de desligar e ligar o dispositivo;
* os valores continuarem fora do esperado depois de conferir o posicionamento (Seção 3.4), por exemplo uma tensão longe de 127 V ou uma potência negativa mesmo depois de virar o `SCT-013-030`, o que pede nova calibração;
* for preciso trocar os sensores lidos ou ajustar algum limite, o que exige gravar o software de novo (Seção 3.7).

### 3.7. Software do dispositivo

O dispositivo sai da bancada com o software gravado. No perfil padrão (`PERFIL_DEV`), a vazão é medida pelo `TUF-2000M`. A equipe técnica seleciona `PERFIL_AGUA` ou `PERFIL_AGUA_VAZAMENTO` nas montagens com `YF-S201`. A troca da rede Wi-Fi é feita pelo celular, sem regravar o software (Seção 4).

Gravar ou atualizar o software é tarefa da equipe técnica responsável. Isso é necessário, por exemplo, para trocar o conjunto de sensores lidos, ajustar o limite de distância do `VL53L0X` ou recalibrar a medição de energia. A gravação é feita pelo cabo USB, com o Arduino IDE 2.x ou o `arduino-cli`, seguindo o passo a passo do [guia do protótipo físico](outros/montagem-prototipo-fisico.md#preparar-e-gravar-o-firmware). A rede Wi-Fi salva continua gravada no dispositivo depois de uma nova gravação do software.

---

## 4. Guia de configuração

Nesta parte você coloca o dispositivo na internet e confere se os dados estão chegando ao painel. Você só vai precisar de um celular. São quatro etapas: ligar o dispositivo ao Wi-Fi do prédio (4.2), conferir se ele chegou ao servidor (4.3), entrar no painel (4.4) e encontrar o equipamento (4.5). No fim, a Seção 4.6 mostra como o gestor ajusta os limites de alerta.

### 4.1. O que você precisa

* O dispositivo já montado e instalado (Seções 2 e 3).
* Um celular com Wi-Fi.
* O nome e a senha do Wi-Fi do prédio. A rede precisa ser de **2,4 GHz**. Redes só de 5 GHz e redes em que cada pessoa entra com o próprio usuário e senha não funcionam (Seção 1.2.1). Na dúvida, pergunte à TI do prédio.
* A senha da rede **EcoFluxo**. É a rede que o próprio dispositivo cria durante a configuração. A equipe técnica entrega essa senha junto com o dispositivo; por segurança, ela não aparece neste manual.
* O link do painel EcoFluxo e o seu login (e-mail e senha), que a equipe técnica ou o(a) gestor(a) de facilities passam para você.

### 4.2. Ligar o dispositivo ao Wi-Fi do prédio

1. Ligue o dispositivo (Seção 3.5) e espere uns 10 segundos, até aparecerem números no display.
2. Aperte o botão e **segure por 10 segundos**, sem soltar. O display passa a mostrar `Wi-Fi EcoFluxo` e `4.3.2.1`, o LED verde fica aceso e o azul começa a piscar (Figura 9). O dispositivo continua medindo normalmente enquanto isso e guarda as medições no cartão. Até a configuração terminar, o painel pode mostrar o equipamento como `Desconectado`.
3. No celular, abra o Wi-Fi e entre na rede **EcoFluxo**, com a senha que a equipe técnica passou.
4. A página de configuração abre sozinha (Figura 10). Se não abrir, abra o navegador do celular e digite `http://4.3.2.1`. Se aparecer "Procurando redes...", espere alguns segundos.
5. Em **Rede**, escolha o Wi-Fi do prédio. A lista só mostra redes de **2,4 GHz**, as únicas que o dispositivo aceita. O número ao lado do nome mostra a força do sinal: quanto mais perto de zero, mais forte (por exemplo, -58 é mais forte que -74).
   * Redes **corporativas** (que pedem usuário e certificado, como WPA2-Enterprise) e redes com segurança antiga (WEP ou WPA) aparecem em cinza, com o aviso "não suportada", e não podem ser escolhidas. Peça à TI uma rede de 2,4 GHz com senha simples (WPA2 Pessoal).
   * Se a rede não aparecer, toque em **Procurar redes de novo**. Redes de **5 GHz** e redes ocultas não aparecem na lista. Nesse caso, digite o nome da rede em **Ou digite o nome da rede**. Se ela for só de 5 GHz, o teste vai avisar.
6. Digite a senha do Wi-Fi em **Senha** e toque em **Testar e salvar**.
7. A página mostra o teste em três etapas, que vão sendo marcadas: **1. Rede Wi-Fi (senha aceita)**, **2. Endereço IP obtido** e **3. Plataforma EcoFluxo conectada**. Leva até 1 minuto. Se o celular sair da rede EcoFluxo durante o teste, conecte de novo e abra `http://4.3.2.1`: a página volta no ponto em que estava.
8. Quando as três etapas ficam marcadas, a página mostra **Conectado e salvo** (Figura 11). Em uns 8 segundos, a rede EcoFluxo some e o dispositivo continua no Wi-Fi do prédio, sem reiniciar. O celular volta sozinho para a rede dele, e o LED azul para de piscar.
9. Se uma etapa falhar, a página marca **em qual** e explica o que fazer (Tabela 8). A rede que estava salva não muda. Toque em **Tentar de novo**, corrija e envie outra vez, sem reiniciar o dispositivo.

**Tabela 8: O que a página mostra quando a rede não é aceita ou o teste falha**

| Etapa | Mensagem | O que fazer |
| :--- | :--- | :--- |
| Antes do teste | Escolha uma rede da lista ou digite o nome dela | Escolha a rede na lista ou digite o nome em **Ou digite o nome da rede**. |
| Antes do teste | A senha de rede tem no máximo 63 caracteres | Confira a senha: ela tem no máximo 63 caracteres. |
| Antes do teste | Esta rede pede usuário e certificado (WPA2-Enterprise) | A rede é corporativa. Use uma rede de 2,4 GHz com senha simples (WPA2 Pessoal) ou peça à TI uma rede para dispositivos. |
| 1. Rede Wi-Fi | A rede recusou a senha | Confira maiúsculas, minúsculas e números e tente de novo. |
| 1. Rede Wi-Fi | O medidor não encontrou a rede | A rede está longe, desligada ou é só de 5 GHz. Aproxime o dispositivo do roteador ou peça à TI uma rede de 2,4 GHz. |
| 1. Rede Wi-Fi | Tipo de segurança que o EcoFluxo não aceita | A rede é corporativa (usuário e certificado) ou usa WEP/WPA antigos. Use uma rede de 2,4 GHz com senha simples (WPA2 Pessoal). |
| 1. Rede Wi-Fi | O medidor não conseguiu entrar na rede em 20 s | Confira se a rede é de 2,4 GHz e se o sinal chega até o local. |
| 2. Endereço IP | O roteador não entregou um endereço | A rede pode estar cheia ou bloquear aparelhos novos. Fale com a TI do prédio. |
| 3. Plataforma | A rede funciona, mas o medidor não alcançou a plataforma | O firewall pode bloquear a porta 8883. Peça à TI para liberar a saída nessa porta. Se precisar, toque em **Usar esta rede assim mesmo**: as medições ficam no cartão e sobem quando a conexão voltar. |
| 3. Plataforma | A plataforma recusou os comandos deste medidor | Avise a equipe técnica. Dá para usar a rede assim mesmo: as medições continuam chegando. |
| Durante o teste | A conexão com a rede caiu durante o teste | Aproxime o dispositivo do roteador e tente de novo. |
| 3. Plataforma (ao salvar) | O medidor não conseguiu salvar a rede na memória | Tente de novo. |

<div align="center">

*Figura 9: Display e LEDs com a configuração do Wi-Fi aberta.*

![Figura 9 - Display com a configuração do Wi-Fi aberta](../assets/manual/configuracao/lcd-portal-aberto.svg)

*Fonte: Elaborado pelos autores (2026).*

</div>

<div align="center">

*Figura 10: Página de configuração do Wi-Fi no celular (reprodução com nomes de rede de exemplo).*

![Figura 10 - Página de configuração do Wi-Fi](../assets/manual/configuracao/portal-pagina.png)

*Fonte: Elaborado pelos autores (2026).*

</div>

<div align="center">

*Figura 11: Confirmação de que a rede foi testada e salva (reprodução com nome de rede de exemplo).*

![Figura 11 - Conectado e salvo](../assets/manual/configuracao/portal-rede-salva.png)

*Fonte: Elaborado pelos autores (2026).*

</div>

> **Bom saber:**
> * O dispositivo guarda a rede salva. Ela continua valendo depois de desligar o dispositivo.
> * Se você abrir a configuração e não salvar nada, ela fecha sozinha depois de 5 minutos e o dispositivo volta para a rede de antes. Para fechar antes, segure o botão por mais 10 segundos.
> * Se a página mostrar **Senha inválida**, confira a senha (ela tem de 8 a 63 caracteres), toque em **Voltar** e digite de novo.
> * Se a página mostrar **Sessão expirada**, a configuração foi fechada e aberta de novo pelo botão. Abra `http://4.3.2.1` outra vez e repita. Por segurança, cada abertura vale só para aquela vez.
> * Redes ocultas (sem nome visível) não aparecem na lista. Digite o nome exato em **Ou digite o nome da rede**, junto com a senha, e toque em **Testar e salvar**.

### 4.3. Conferir se o dispositivo chegou ao servidor

Aqui não há nada para configurar: o endereço do servidor que recebe as medições já vem gravado no dispositivo. Assim que entra no Wi-Fi, ele acerta o relógio pela internet, se conecta ao servidor e passa a mandar as medições a cada 10 segundos. Se o servidor cair, o dispositivo tenta de novo sozinho.

Para saber se deu certo, olhe os LEDs e compare com a Tabela 9. O LED branco pisca o tempo todo nesta versão, e isso é normal.

**Tabela 9: LEDs durante a configuração**

| O que você vê | O que quer dizer | O que fazer |
| :--- | :--- | :--- |
| Só o verde aceso (fora o branco) | Tudo conectado | Seguir para a Seção 4.4. |
| Amarelo aceso | O dispositivo não entrou no Wi-Fi | Refazer a Seção 4.2. Conferir se a rede é de 2,4 GHz, se a senha está certa e se o sinal chega ao local. |
| Amarelo e azul acesos | O Wi-Fi funciona, mas o dispositivo não chega ao servidor | Conferir se o Wi-Fi tem internet. Se tiver, pedir à TI do prédio para liberar o acesso do dispositivo (veja o quadro abaixo). |
| Verde aceso e azul piscando | A configuração do Wi-Fi ainda está aberta | Terminar a Seção 4.2 ou segurar o botão por 10 segundos para fechar. |

> **Para a TI do prédio:** o dispositivo precisa de saída liberada para o servidor `kf92b66e.ala.us-east-1.emqxsl.com` na porta `8883` (TCP) e para os servidores de horário na porta `123` (UDP). A lista completa está na Seção 1.2.4.

### 4.4. Entrar no painel

1. No celular ou no computador, abra o link do painel EcoFluxo. Use o Chrome ou o Edge no computador, o Chrome no Android ou o Safari no iPhone (Seção 1.2.5).
2. Na tela de entrada (Figura 12), digite o seu **e-mail institucional** e a sua **senha** e toque em **Entrar**. O painel não tem cadastro: as contas são criadas pela equipe técnica, já com o perfil de cada pessoa.
3. Se a sua conta tiver a verificação em 2 etapas ligada (veja abaixo), o painel pede um código logo depois da senha. Abra o aplicativo autenticador no celular, digite o código de 6 dígitos que aparece nele e toque em **Verificar**. Sem o celular, toque em **Usar código de recuperação** e digite um dos seus códigos de recuperação.
4. Se esqueceu a senha, toque em **Esqueceu a senha?** e siga o e-mail que você vai receber. Se a sua conta Google estiver cadastrada na plataforma, você também pode entrar pelo botão **Entrar com Google**. No primeiro acesso, ele pode pedir a senha da EcoFluxo.
5. Cada perfil entra direto na sua própria tela:
   * **Gestor(a) de facilities:** a **Visão geral** (Figura 13), com o consumo, os alertas e o estado dos equipamentos do prédio.
   * **Consultor(a) de sustentabilidade ESG:** os **Indicadores de consumo**, com o consumo de energia e de água e o botão **Exportar dados**.
   * **Técnico(a) de manutenção:** a tela de campo, com os alertas que esperam atendimento.

<div align="center">

*Figura 12: Tela de entrada do painel EcoFluxo.*

![Figura 12 - Tela de entrada do painel](../assets/manual/configuracao/painel-login.jpeg)

*Fonte: Elaborado pelos autores (2026).*

</div>

<div align="center">

*Figura 13: Visão geral do painel, no perfil de gestor(a) de facilities.*

![Figura 13 - Visão geral do painel](../assets/manual/configuracao/painel-visao-geral.jpeg)

*Fonte: Elaborado pelos autores (2026).*

</div>

**Proteger a conta com a verificação em 2 etapas (opcional, recomendado)**

Com a verificação em 2 etapas, além da senha, o painel pede um código que só aparece no seu celular. Assim, ninguém entra na sua conta só com a senha. Para ligar:

1. Instale no celular um aplicativo autenticador, como o Google Authenticator ou o Authy.
2. Abra a tela **Segurança da conta (2FA)**. No computador, clique no círculo com as suas iniciais, no canto de cima à direita, e depois em **Segurança (2FA)**. No app de campo do técnico, abra a aba **Conta** e toque em **Segurança da conta (2FA)**.
3. Toque em **Ativar verificação em 2 etapas**. Aparece um QR Code: leia o QR Code com o aplicativo autenticador.
4. Digite o código de 6 dígitos que o aplicativo mostra e toque em **Confirmar e ativar 2FA**.
5. O painel mostra **8 códigos de recuperação**, uma única vez. Toque em **Copiar os 8 códigos** e guarde-os em lugar seguro. Cada código vale uma vez e serve para entrar se você perder o celular.

**Instalar o app no celular (opcional)**

O painel pode ficar na tela inicial do celular, como um aplicativo. Ele abre direto, sem precisar digitar o link no navegador. No app de campo do técnico, se aparecer o botão **Instalar o app no celular** na aba **Conta**, toque nele e confirme. No computador, o botão **Instalar app** aparece no topo do painel, só no perfil de técnico. O botão só aparece quando o navegador permite a instalação. No iPhone, ele não aparece: use o Safari, toque em **Compartilhar** e depois em **Adicionar à Tela de Início**.

### 4.5. Encontrar o equipamento e conferir os dados

**No celular (técnico)**

1. No app de campo, na tela **Início**, veja o quadro **Estado dos ativos**.
2. Os equipamentos fora do normal aparecem primeiro. Se o seu estiver normal, toque em **ativos normais** para abrir a lista. Se todos estiverem normais, o quadro mostra só **"Todos os ativos estão normais."**, sem o horário, e isso já confirma que o dispositivo está mandando as medições.
3. Ao lado do nome aparecem a medição principal e há quanto tempo ela chegou. Deve ser de poucos segundos atrás, e o estado não pode ser `Desconectado`.
4. Confira se o valor bate com o do display do dispositivo.

**No painel (gestor)**

1. No perfil de gestor(a), toque em **Ativos**, no menu de cima.
2. Procure na lista o equipamento que o dispositivo está medindo.
3. Na coluna **Atualizado**, o horário deve ser de poucos segundos atrás, e o estado não pode ser `Desconectado`.
4. Toque no equipamento para ver os detalhes. Confira se os valores batem com os do display do dispositivo.

Se aparecer o aviso **"Bancada sem conexão"** no topo da Visão geral ou dos Indicadores (como na Figura 16) ou se o equipamento continuar como `Desconectado`, olhe os LEDs do dispositivo (Tabela 9) e confira o Wi-Fi do prédio. Se o equipamento nem aparecer na lista, peça à equipe técnica para cadastrar o dispositivo.

### 4.6. Ajustar os limites de alerta (gestor)

Os limites dizem a partir de que valor uma medição vira alerta. Só o perfil de gestor(a) pode mudar.

1. No menu da esquerda, toque em **Limites de alerta** (Figura 14).
2. Cada medição mostra uma barra com três faixas: verde (**Normal**, sem alerta), amarela (**Atenção**, alerta para o técnico) e vermelha (**Crítico**, alerta com prioridade).
3. Toque em **Editar** na medição que quer mudar, ajuste os valores e toque em **Salvar limite**.
4. O valor novo já vale a partir da próxima leitura, sem mexer no dispositivo. Enquanto ninguém mudar, valem os valores-padrão das normas, que aparecem na barra de cada medição. O alerta local de temperatura da bancada (35 °C, Tabela 7) é fixo no dispositivo e não muda por esta tela.

<div align="center">

*Figura 14: Tela de limites de alerta, com as faixas de cada medição.*

![Figura 14 - Limites de alerta](../assets/manual/configuracao/painel-limites.jpeg)

*Fonte: Elaborado pelos autores (2026).*

</div>

---

## 5. Guia de operação

Esta parte é para o dia a dia, depois que o dispositivo já está instalado e configurado (Seções 3 e 4). Ela mostra como ligar e desligar o dispositivo, como ler o display e o painel, como receber e atender um alerta e o que fazer quando algo sai do normal.

### 5.1. Ligar e desligar

* **Para ligar:** coloque o cabo USB do dispositivo no carregador e o carregador na tomada. Por último, coloque na tomada o cabo de força do sensor de tensão (`ZMPT101B`) e ligue a alimentação do medidor ultrassônico (`TUF-2000M`). Em uns 10 segundos, o display começa a mostrar as medições.
* **Para desligar:** tire da tomada o cabo de força do sensor de tensão, desligue a alimentação do medidor ultrassônico (`TUF-2000M`) e, por último, tire o carregador do dispositivo.
* **Depois de uma queda de energia:** não precisa fazer nada. O dispositivo volta sozinho quando a energia volta e continua somando a água e a energia de onde parou, porque os totais ficam guardados no cartão de memória.

> **Atenção:** antes de mexer em qualquer fio ou sensor, desligue o dispositivo. O sensor de tensão fica ligado à tomada de 127 V.

### 5.2. Ler o display e os LEDs no local

O display e os LEDs funcionam **mesmo sem internet**. Por isso, em casas de máquinas e subsolos com sinal fraco, eles são a forma mais rápida de saber como está o equipamento.

* **Display:** cada toque curto no botão passa para a próxima tela. Cada sensor tem a sua tela, e o número no fim de uma das linhas (por exemplo, `1/3`) mostra em qual tela daquele sensor você está. A lista de telas está na Tabela 6 (Seção 3.6).
* **LEDs:** com tudo funcionando, só o verde fica aceso (o branco pisca o tempo todo nesta versão, e isso é normal). As outras combinações estão na Tabela 7 (Seção 3.6).
* **Sem internet:** se o LED amarelo estiver aceso, o dispositivo está sem Wi-Fi. Ele continua medindo, mostrando os valores no display e guardando tudo no cartão de memória. Quando a conexão volta, ele manda sozinho para o painel o que ficou guardado. Por isso o cartão precisa estar funcionando: com o aviso `Cartao SD: ERRO` no display, o que for medido sem internet se perde.

**Leitura certa ou falha?** Zero pode ser uma leitura certa: com a água parada, a vazão é zero; com o equipamento desligado, a corrente fica perto de zero. Uma falha sempre aparece como `SEM LEITURA`, `FALHA` no display ou LED vermelho piscando. A única exceção é o sensor de vazão `YF-S201`: se o fio dele soltar, ele também mostra zero. Na dúvida, abra uma torneira do ramal: se a vazão continuar zero com a água passando, o sensor está com problema.

### 5.3. Acompanhar pelo painel

Entre no painel com o seu e-mail e a sua senha (Seção 4.4). Cada perfil vê uma tela diferente:

* **Gestor(a) de facilities:** na **Visão geral** (Figura 13), o consumo de energia e de água das últimas 24 horas, os alertas abertos e quantos equipamentos estão fora do normal. Os **Alertas recentes** ficam à direita (Figura 15). Em **Ativos**, a lista de equipamentos com o estado de cada um; em **Alertas**, todos os alertas e avisos, com filtros. Um aviso como **"Bancada sem conexão"** no topo quer dizer que o painel parou de receber medições do dispositivo. Em **Fechamento de ontem** (menu da esquerda), o consumo do dia anterior de cada prédio.
* **Consultor(a) de sustentabilidade ESG:** nos **Indicadores de consumo**, a energia e a água por hora e quantas leituras foram válidas (Figura 16). As leituras com falha de sensor ficam de fora dos totais. Em **Comparar edifícios** e **Exportar dados**, a comparação entre prédios e o arquivo com os dados, em planilha do Excel (`.xlsx`) ou `.csv`. Em **Validar fatura**, a fatura de energia ou de água comparada com o consumo medido e a tarifa contratada.
* **Técnico(a) de manutenção:** o app de campo, explicado na Seção 5.4.

<div align="center">

*Figura 15: Visão geral do gestor, com o consumo de energia e os alertas recentes.*

![Figura 15 - Visão geral com alertas recentes](../assets/manual/operacao/painel-alertas-recentes.jpeg)

*Fonte: Elaborado pelos autores (2026).*

</div>

<div align="center">

*Figura 16: Indicadores de consumo do consultor, com a energia e a água das últimas 24 horas.*

![Figura 16 - Indicadores de consumo](../assets/manual/operacao/painel-indicadores.jpeg)

*Fonte: Elaborado pelos autores (2026).*

</div>

### 5.4. Receber e atender um alerta (técnico)

**Como o alerta chega.** Quando uma medição passa do limite (Seção 4.6), a plataforma abre um alerta. Quatro coisas acontecem juntas:

1. O alerta aparece na hora no app de campo do técnico responsável pelo prédio e no painel do gestor. Para receber na hora, **deixe o painel aberto no celular**: o alerta aparece na tela sem precisar recarregar a página.
2. No dispositivo, o **LED verde fica aceso e o amarelo começa a piscar**. Se o alerta for **Crítico**, o **buzzer também toca por 5 segundos** e para sozinho. O LED continua piscando até o alerta ser resolvido, e o buzzer só toca de novo se aparecer outro alerta Crítico ou se o alerta subir para Crítico. Religar o dispositivo com o alerta aberto faz o LED voltar a piscar, mas não toca o buzzer.
3. O alerta entra na fila **Alertas** do app, com os críticos primeiro e o ar-condicionado na frente dos outros equipamentos.
4. Enquanto um alerta de **Atenção** aguarda atendimento, o quadro mostra **"Escala em mm:ss"**, contando para baixo. É o tempo que falta para ele subir para **Crítico** e ir ao coordenador: 30 minutos, ou o prazo que a gestão cadastrou para aquele limite. O contador fica em âmbar nos últimos 5 minutos e some quando alguém toca em **Confirmar atendimento**. Ao chegar a zero, o quadro mostra **"Prazo encerrado"**. Em até uns 15 segundos, a plataforma registra o escalonamento e o quadro troca sozinho para **"Escalonado ao coordenador"**. Se o técnico confirmar antes disso, o alerta não escala. Sem internet, o quadro continua em "Prazo encerrado" até a conexão voltar. Alertas que já abrem como Crítico e avisos não têm contador.

**Como atender.** No app de campo:

1. Abra **Alertas** e toque no alerta. Abre a **ficha do equipamento**, com o local, o que foi detectado, a leitura que disparou o alerta e o limite configurado.
2. Toque em **Confirmar atendimento**. O alerta passa a ficar no seu nome, e o gestor vê que alguém está cuidando dele.
3. Vá até o equipamento e resolva o problema.
4. Toque em **Registrar correção**, escreva o que foi feito e o número da OS no sistema da JLL, e toque em **Concluir atendimento**. A plataforma só guarda o número da OS; ela não abre nem fecha OS. Se não houver sinal no local, pode registrar assim mesmo: o app guarda a correção no celular, mostra **Envio pendente** e envia sozinho quando a conexão voltar.
5. Quando o último alerta daquele dispositivo é resolvido, o LED amarelo para de piscar.

> **Atenção ao prazo:** um alerta de **Atenção** que ninguém assumir vira **Crítico** depois de um tempo (30 minutos, se o gestor não mudou o prazo em Limites de alerta). Se a medição piorar, o mesmo alerta também vira Crítico. Nos dois casos, o buzzer toca por 5 segundos.

**Alerta, aviso ou teste?**

* **Alerta:** algo passou do limite e precisa de ação. Acende o LED amarelo piscando no dispositivo (e, se for Crítico, o buzzer toca por 5 segundos) e precisa de atendimento no app.
* **Aviso de comunicação:** o painel ficou um tempo sem receber medições do dispositivo. É só informativo: não acende o LED, não toca o buzzer e se resolve sozinho quando as medições voltam. Confira o Wi-Fi do local (Tabela 7).
* **Aviso da gestão:** um recado do gestor para os técnicos do prédio. Aparece na fila com o título escrito pelo gestor e, ao abrir, com a etiqueta **"Aviso da gestão"**, e é atendido do mesmo jeito que um alerta. O dispositivo repete grupos de **2 bipes curtos** (3, se o aviso for Crítico) por 5 segundos, sem acender o LED.
* **Aviso do cartão de memória:** o cartão parou de gravar. Aparece na fila como **"Falha identificada no cartão microSD"**, e o dispositivo repete grupos de **2 bipes curtos** por 5 segundos. Siga a linha do `Cartao SD: ERRO` na Tabela 10. O aviso some sozinho quando o cartão volta a gravar e fica 5 minutos sem falhar.
* **Aviso de falha no sensor:** um sensor ficou 3 leituras seguidas sem ler. Aparece na fila como **"Falha no sensor"**, com o nome do sensor, e o dispositivo repete grupos de **2 bipes curtos** por 5 segundos. Siga a linha do `SEM LEITURA` na Tabela 10. O aviso some sozinho quando o sensor volta a ler.
* **Teste do LED:** a equipe técnica ou o(a) gestor(a) (quadro **Luz de alerta**, na tela **Ativos**) pode acender o LED amarelo de propósito, para testar o dispositivo. Se o LED estiver piscando e **não houver nenhum alerta aberto** para aquele equipamento no app, é um teste ou o alerta local de temperatura alta da bancada (35 °C ou mais). Não é preciso registrar atendimento: confirme com a equipe técnica.

> **Bipes dos avisos:** cada aviso toca por 5 segundos, em grupos de bipes curtos com uma pausa entre um grupo e outro. Se o buzzer já estiver tocando por um alerta Crítico, o aviso não toca: o alerta Crítico tem prioridade.

### 5.5. Problemas comuns e o que fazer

A Tabela 10 junta as situações mais comuns do dia a dia. Comece sempre pelo que aparece no dispositivo (display e LEDs), porque ele funciona mesmo sem internet.

**Tabela 10: O que aparece, o que quer dizer e o que fazer**

| O que aparece | O que quer dizer | O que fazer |
| :--- | :--- | :--- |
| LED verde aceso e amarelo piscando, com alerta no app | Alerta do equipamento: uma medição passou do limite | Atender pelo app (Seção 5.4). |
| LED verde aceso e amarelo piscando, **sem** alerta no app | Teste do LED pela equipe técnica ou temperatura alta na bancada | Confirmar com a equipe técnica. Não precisa registrar atendimento. |
| Buzzer tocando por uns 5 segundos e parando sozinho | Alerta **Crítico** aberto para este dispositivo | Abrir o alerta Crítico no app e atender na hora (Seção 5.4). Se não houver alerta Crítico aberto, confirmar com o(a) gestor(a) ou a equipe técnica, porque pode ser um teste. |
| Grupos de 2 ou 3 bipes curtos, repetidos por uns 5 segundos | Chegou um aviso: da gestão, do cartão de memória ou de falha num sensor | Abrir a fila **Alertas** no app e ver o aviso (Seção 5.4). |
| `SEM LEITURA` numa tela do display | O sensor daquela tela não está lendo | Desligar o dispositivo, conferir os fios daquele sensor (Seção 2) e ligar de novo. Se continuar, chamar a equipe técnica. |
| `Sem Modbus` no display, na tela `Sinal` do medidor ultrassônico | O dispositivo não está conversando com o medidor ultrassônico `TUF-2000M` | Conferir se o medidor está ligado, os fios A e B (sem inverter), o GND comum e os menus M46, M62 e M63 (Seção 3.4.8). Se continuar, chamar a equipe técnica. |
| `Cartao SD: ERRO` alternando na segunda linha do display | O cartão de memória não está gravando | Desligar, tirar e recolocar o cartão, e ligar de novo. Se voltar, chamar a equipe técnica. Enquanto isso, nada fica guardado se a internet cair. |
| LED amarelo aceso (sem piscar) | Sem Wi-Fi | Conferir se o Wi-Fi do prédio está funcionando. Se a senha ou a rede mudou, refazer a Seção 4.2. |
| LEDs amarelo e azul acesos | Com Wi-Fi, mas sem chegar ao servidor | Conferir se o Wi-Fi tem internet. Se tiver, pedir à TI do prédio para liberar o acesso (Seção 4.3). |
| "Bancada sem conexão" ou equipamento `Desconectado` no painel | O painel parou de receber medições | Ir até o dispositivo e olhar os LEDs: amarelo ou amarelo e azul, ver as duas linhas de cima; display apagado, ver a linha **Display e LEDs apagados**. |
| Vazão zero com a torneira aberta (`YF-S201`) | O sensor de vazão não está mandando sinal | Conferir o fio amarelo do sensor e a seta do corpo (sentido da água). Se continuar, chamar a equipe técnica. |
| LED vermelho piscando | Falha de sensor ou medição acima do que o sensor aguenta | Ver qual tela mostra `SEM LEITURA` ou `FALHA` e seguir a linha correspondente. Se não achar, chamar a equipe técnica. |
| Display e LEDs apagados | O dispositivo está sem energia | Conferir a tomada, o carregador e o cabo USB. |
| LED verde aceso e vermelho piscando | O dispositivo reiniciou várias vezes seguidas | Chamar a equipe técnica. |

### 5.6. Manutenção periódica

O dispositivo não tem peça para trocar em data fixa. As conferências abaixo podem entrar na rotina de manutenção preventiva do prédio (trimestral, semestral ou anual) e valem também depois de qualquer mudança no local, como obra, troca do equipamento monitorado ou troca do roteador. Faça com o dispositivo ligado, olhando o display (Tabela 6) e os LEDs (Tabela 7).

* **Sensor de passagens (`VL53L0X`):** limpe a lente e confira se nada ficou parado no caminho do feixe (Seção 3.4.6). Com a passagem livre, a tela `Passagens` deve mostrar a distância maior que 1100 mm.
* **Placa de vazamento (`LK1`):** a tela `Vazamento` deve mostrar `Seco`. Se a placa ficou molhada, seque, porque ela continua marcando vazamento enquanto estiver molhada.
* **Medidor ultrassônico (`TUF-2000M`):** na tela `Sinal` do display (ou no menu **M90**), o sinal deve ficar em 60 ou mais. Se caiu, limpe o cano, passe gel acoplante de novo nos transdutores `TM-1` e confira a distância do menu **M25** (Seção 3.4.8).
* **Sensor de vibração (`MPU-6050`):** confira se ele continua preso sem folga ao equipamento. Com o equipamento desligado, a tela de ajuste deve mostrar `Gravidade` perto de **1.00 g** (Tabela 6, tela 10).
* **Sensor de corrente (`SCT-013-030`):** confira se a garra continua fechada, com a trava encaixada, em volta só do fio de fase (Seção 3.4.2).
* **Medição de energia:** compare a tensão e a corrente da tela `Tensao/Corr` com um multímetro ou alicate. Se estiverem diferentes, chame a equipe técnica para recalibrar e não gire o trimpot do `ZMPT101B` (Seção 7.3).
* **Cartão de memória:** nenhuma tela deve alternar com `Cartao SD: ERRO`. Se os LEDs verde, amarelo e azul acenderem juntos, o cartão gravou só parte das medições (por exemplo, cartão cheio): siga a Tabela 7.
* **LED de alerta:** peça ao(à) gestor(a) para testar pelo quadro **Luz de alerta**, na tela **Ativos** (Seção 5.4), e confira se o LED amarelo pisca.
* **Wi-Fi:** se a senha ou a rede do prédio mudou, refaça a Seção 4.2.

Se alguma conferência falhar, siga a Tabela 10 ou a Seção 7.

---

## 6. Como descartar este dispositivo

Alinhado aos compromissos socioambientais (ESG) da JLL e às certificações prediais (como o selo *LEED O+M - Operação e Manutenção*), **nenhum componente eletrônico da solução EcoFluxo deve ser descartado no lixo comum** ao final de sua vida útil.

Este guia foi escrito para apoiar o(a) **Técnico(a) de manutenção** na retirada segura do equipamento em campo e orientar o(a) **Gestor(a) de facilities** e o(a) **Consultor(a) de sustentabilidade ESG** na escolha correta entre **reutilizar**, **reciclar** ou encaminhar para **descarte especial de lixo eletrônico**. Todas as recomendações seguem a legislação brasileira de resíduos sólidos (**Lei Federal nº 12.305/2010**, **Decreto nº 10.240/2020** e **Decreto nº 10.936/2022**), a proteção de dados (**Lei nº 13.709/2018, LGPD**) e a norma técnica **ABNT NBR 16156:2013**.

> **Sobre pilhas e baterias:** O equipamento atual **não utiliza pilhas nem baterias**: ele funciona ligado à energia elétrica por meio de cabo USB conectado a um carregador (fonte) USB de tomada (5 V). Caso versões futuras passem a usar baterias recarregáveis ou nobreak, elas deverão ser retiradas antes do descarte do aparelho e entregues separadamente em coletores próprios para pilhas e baterias (conforme a **Resolução CONAMA nº 401/2008**), evitando risco de incêndio e vazamento químico.

### 6.1. Riscos do descarte incorreto (impactos ambientais e à saúde)

Descartar componentes eletrônicos no lixo comum ou submetê-los à queima irregular gera riscos diretos à saúde e ao meio ambiente:

* **Contaminação do solo e da água:** Placas eletrônicas e sensores contêm metais e soldas (como cobre, estanho e possíveis traços de metais pesados, como chumbo e cádmio) que, em aterros comuns, podem escorrer com a água da chuva e contaminar o solo e os lençóis freáticos.
* **Liberação de gases tóxicos:** Cabos revestidos em plástico (PVC) e placas eletrônicas liberam fumaça altamente tóxica (como dioxinas) quando queimados de forma inadequada.
* **Risco de corte e vazamento químico:** O **visor LCD** possui lâmina de vidro com cristal líquido (com risco de corte e vazamento se quebrado), enquanto o **carregador USB de tomada** e pequenos capacitores internos armazenam líquido químico corrosivo (eletrólito) que pode vazar caso sejam rompidos ou abertos.
* **Acúmulo de plásticos no ambiente:** Carcaças e suportes plásticos levam décadas a séculos para se decompor e geram poluição caso não sejam encaminhados corretamente.

### 6.2. Orientações práticas para retirada segura (passo a passo)

Antes de guardar uma peça para reaproveitamento ou encaminhá-la para descarte, o técnico de manutenção deve seguir estas etapas em campo:

1. **Desenergização total:** Desligue da tomada o cabo de força do sensor de tensão elétrica (`ZMPT101B`), a alimentação do medidor ultrassônico (`TUF-2000M`) e o carregador USB do dispositivo, desconectando o cabo USB do controlador principal (`ESP32`) antes de manusear qualquer peça.
2. **Retirada segura do sensor de corrente (NR-10):** Utilize luvas isolantes para destravar e abrir a garra do sensor de corrente elétrica (`SCT-013-030`) no quadro de energia. Como o sensor apenas abraça o fio, não há necessidade de cortar cabos nem interromper o circuito principal.
3. **Fechamento da água e secagem:** Feche o registro da tubulação antes de desrosquear o sensor de vazão de água (`YF-S201`). Escoe toda a água restante e seque completamente as peças molhadas (incluindo o sensor de vazamento) antes de embalar.
4. **Desmontagem cuidadosa para reaproveitamento:** Desencaixe os sensores e o visor das placas e dos cabos sem forçar os pinos, protegendo o vidro do visor LCD e a lente do sensor de contagem de passagens (`VL53L0X`).
5. **Proteção e limpeza de dados (LGPD):**
   * **Cartão de memória (microSD):** Retire o cartão e realize a formatação completa para apagar os registros de consumo salvos. Se o cartão estiver danificado e não puder ser lido, inutilize-o fisicamente antes de depositá-lo no coletor de lixo eletrônico.
   * **Controlador principal (`ESP32`):** Como o equipamento armazena na memória interna o nome e a senha da rede Wi-Fi do edifício e a senha de acesso ao servidor de mensagens, solicite à equipe técnica responsável o apagamento completo da memória (não basta trocar a rede Wi-Fi) antes de descartar ou repassar o controlador.

### 6.3. Possibilidades de reutilização, reciclagem e descarte por componente

Antes de descartar qualquer item, siga esta ordem de prioridade:

1. **Reutilizar:** se o componente ainda funciona, limpe, teste e mantenha-o como peça de reposição.
2. **Reciclar:** separe eventuais embalagens ou peças puramente plásticas/metálicas (sem eletrônica) para a coleta seletiva.
3. **Descarte especial (lixo eletrônico):** entregue todo item que contenha placas, fios, chips, visor ou carregador em um ponto oficial de coleta de eletrônicos.

A Tabela 11 reúne o destino adequado dos itens do equipamento (correspondentes à Tabela 1, Seção 1.1), sinalizando também o carregador USB usado na alimentação (não incluído no kit):

**Tabela 11: Vida útil, riscos e descarte de cada material do kit**

| Material / item do kit | Vida útil estimada | Riscos do descarte incorreto | Reutilização e reciclagem | Método de descarte |
| :--- | :--- | :--- | :--- | :--- |
| **Controlador Principal e Sensores Eletrônicos**<br>*Controlador Wi-Fi (`ESP32`), sensor de temperatura e umidade (`AHT10`), sensor de contagem de passagens (`VL53L0X`), sensor de vibração (`MPU-6050`), sensor de tensão elétrica (`ZMPT101B`), sensor de vazamento, leitor de cartão de memória e conversor RS485 (`XY-K485`).*<br>*(Placas eletrônicas com metais, plástico e microchips)* | **5 a 10 anos**.<br>*Momento do descarte:* oxidação por umidade, perda definitiva de Wi-Fi, dano elétrico ou aviso contínuo de `SEM LEITURA` no visor (com LED vermelho piscando) após conferência das conexões. | **Risco tóxico e ambiental:** placas e soldas podem liberar metais (cobre, estanho e possíveis traços de metais pesados, como chumbo e cádmio) no solo e nos lençóis freáticos; se queimadas, emitem gases tóxicos (como dioxinas). | **Reutilização (Alta):** peças funcionais podem ser reaproveitadas em outros pontos ou no estoque de reposição.<br>**Reciclagem:** feita apenas por recicladoras de lixo eletrônico para recuperação de metais. | **Descarte Especial (Lixo Eletrônico).**<br>Confirmar a limpeza da memória do controlador, acondicionar em caixa ou embalagem seca e entregar em ponto de coleta (**Green Eletron** ou **ABREE**). |
| **Visor LCD 16×2 (Painel Local de Leitura)**<br>*(Vidro com cristal líquido, iluminação interna e pequena placa eletrônica)* | **5 a 8 anos**.<br>*Momento do descarte:* tela ilegível, falha permanente de caracteres ou rachadura no vidro. | **Risco imediato (corte e químico):** a quebra do vidro oferece risco de ferimento e exposição ao cristal líquido, além de resíduos metálicos da placa. | **Reutilização (Alta):** enquanto o visor estiver íntegro, pode ser reaproveitado em outro conjunto.<br>**Reciclagem:** realizada em triagem especializada de eletrônicos. | **Descarte Especial (Lixo Eletrônico, Frágil).**<br>**Não quebrar o vidro.** Proteger em papelão ou caixa rígida e entregar em ponto de coleta de lixo eletrônico. |
| **Sensor de Vazão de Água (`YF-S201`)**<br>*(Corpo de plástico resistente, pequena hélice com ímã e circuito eletrônico interno)* | **3 a 5 anos**.<br>*Momento do descarte:* travamento irreversível da hélice por incrustação ou perda de precisão na medição. | **Contaminação e microplásticos:** o corpo plástico leva décadas a séculos para se decompor, e o circuito interno com ímã pode contaminar o solo em aterros comuns. | **Reutilização (Média):** se limpo e medindo corretamente, pode ser reutilizado em outra tubulação ou bancada.<br>**Reciclagem:** plástico, ímã e parte eletrônica são separados em recicladoras de eletrônicos. | **Descarte Especial (Lixo Eletrônico).**<br>Escoar toda a água, secar completamente e entregar em ponto de coleta de lixo eletrônico. |
| **Sensor de Corrente Elétrica, Tipo Garra (`SCT-013-030`)**<br>*(Carcaça plástica, núcleo magnético, fio de cobre interno e cabo com conector)* | **10 a 15 anos** (sem partes móveis).<br>*Momento do descarte:* quebra da trava da garra (impedindo o fechamento completo) ou ressecamento/dano no cabo. | **Contaminação por metais e plástico:** desperdício e oxidação de cobre e núcleo magnético no solo, além de degradação lenta da carcaça plástica. | **Reutilização (Muito Alta):** longa vida útil; pode ser facilmente remanejado para outro quadro elétrico.<br>**Reciclagem:** alto aproveitamento do cobre e do núcleo metálico em pontos de lixo eletrônico. | **Descarte Especial (Lixo Eletrônico).**<br>Enrolar o cabo sem dobrar o conector e encaminhar a um ponto de coleta de lixo eletrônico. |
| **Cartão de Memória microSD**<br>*(Chip de memória, contatos metálicos e corpo plástico)* | **3 a 5 anos**.<br>*Momento do descarte:* aviso contínuo `Cartao SD: ERRO` no visor (com LEDs verde e amarelo acesos) mesmo após reencaixar e formatar o cartão. | **Resíduo eletrônico e risco de dados:** material não biodegradável com traços metálicos e risco de exposição de dados operacionais do edifício (LGPD) se descartado sem limpeza. | **Reutilização (Alta):** após formatação completa, pode ser utilizado em outros equipamentos enquanto saudável.<br>**Reciclagem:** recuperação de metais em coletores de pequenos eletrônicos. | **Descarte Especial (Lixo Eletrônico + Proteção de Dados).**<br>Formatar antes de descartar; caso esteja inoperante, inutilizar fisicamente o cartão e depositar em coletor de lixo eletrônico. |
| **Carregador / Fonte USB de Tomada (5 V)** *(não incluído no kit, usado na alimentação do dispositivo)*<br>*(Carcaça plástica, transformador e componentes elétricos internos)* | **3 a 5 anos**.<br>*Momento do descarte:* aquecimento anormal, ruído estranho, deformação na carcaça ou falha na alimentação do dispositivo. | **Risco químico e elétrico imediato:** componentes internos (capacitores) podem vazar líquido químico corrosivo (eletrólito) e reter carga elétrica se a carcaça for aberta ou rompida. | **Reutilização (Alta):** enquanto íntegro e estável, pode alimentar outros dispositivos USB.<br>**Reciclagem:** cobre e plásticos recuperados na reciclagem de eletrônicos. | **Descarte Especial (Lixo Eletrônico, Atenção).**<br>**Nunca abrir a carcaça.** Entregar inteiro em ponto de coleta de eletrônicos ou loja parceira. |
| **Pequenos Componentes do Circuito**<br>*Luzes indicadoras (LEDs), sinalizador sonoro (buzzer ativo, `BZ1`), botão de troca de tela, ajustador giratório (potenciômetro), conector do sensor de corrente e pequenas peças eletrônicas de apoio (resistores e capacitores).* | **5 a 10 anos**.<br>*Momento do descarte:* luz queimada, falha no buzzer ou no botão, ou oxidação/quebra dos terminais. | **Risco químico e ambiental:** pequenos capacitores podem vazar líquido químico corrosivo (eletrólito) se esmagados, e terminais metálicos e chips contaminam o solo em aterros. | **Reutilização (Alta):** peças intactas podem ser mantidas no estoque de reposição.<br>**Reciclagem:** processadas junto a pequenas sucatas eletrônicas. | **Descarte Especial (Lixo Eletrônico).**<br>Reunir as peças em embalagem ou recipiente fechado (sem esmagar os capacitores) e entregar junto ao lixo eletrônico. |
| **Placas de Circuito Impresso, Cabos de Ligação e Cabos**<br>*Placa-base e módulos (placas com trilhas de cobre e componentes soldados), cabos de ligação, cabo USB e cabo de força do sensor de tensão (cobre e plástico PVC).* | **5 a 10 anos**.<br>*Momento do descarte:* trilha ou solda danificada, conectores frouxos causando mau contato ou danos no revestimento dos cabos. | **Risco atmosférico e ambiental:** a queima irregular de cabos de PVC libera gases tóxicos (como dioxinas); o cobre e os plásticos levam décadas a séculos para se degradar em aterros comuns. | **Reutilização (Muito Alta):** cabos de ligação e cabo USB são facilmente reutilizados em novas montagens, e uma placa sem defeito pode ser guardada como peça de reposição.<br>**Reciclagem:** alto aproveitamento do cobre em cooperativas ou pontos de lixo eletrônico. | **Descarte Especial (Lixo Eletrônico / Reciclagem de Cabos).**<br>Nunca queimar fios ou cabos. Entregar em pontos de lixo eletrônico ou cooperativas licenciadas de reciclagem de fiação. |

O medidor de vazão ultrassônico `TUF-2000M`, com os transdutores `TM-1`, foi cedido pela JLL e não deve ser descartado junto com o kit: ao fim da vida útil ou do projeto, ele deve ser devolvido à JLL, que segue a própria política de descarte de equipamentos eletrônicos.

A Tabela 12 indica onde entregar cada item e o que fazer antes da entrega (endereços e links na Seção 6.5):

**Tabela 12: Onde entregar cada item e o que fazer antes**

| Item | Reciclável? | Onde entregar | Antes de entregar |
| :--- | :--- | :--- | :--- |
| `ESP32`, sensores e módulos (`AHT10`, `VL53L0X`, `MPU-6050`, `ZMPT101B`, vazamento, leitor microSD, `XY-K485`), display LCD, `YF-S201`, `SCT-013-030`, placa-base, módulos de circuito impresso e pequenos componentes | Sim, como lixo eletrônico (metais das placas, cobre e plástico) | Recicladora certificada (ABNT NBR 16156), com CDF. Em pequena quantidade, perguntar no ponto da Green Eletron ou da ABREE, porque módulos soltos não estão na [lista oficial](https://greeneletron.org.br/lista-completa). | Apagar a memória do ESP32 (Seção 6.2); escoar e secar o `YF-S201`; proteger o display sem quebrar o vidro; juntar as peças pequenas numa caixa fechada. |
| Cartão microSD | Sim. Está na lista oficial ("cartão de memória") | Ponto da Green Eletron ou da ABREE | Formatar. Se não funcionar, inutilizar o cartão (Seção 6.2). |
| Cabo USB, fios de ligação e cabo de força do `ZMPT101B` | Sim. "Cabos e conectores" estão na lista oficial | Ponto da Green Eletron ou da ABREE | Enrolar. Nunca queimar. |
| Carregador USB (não vem no kit) | Sim. "Carregadores" estão na lista oficial | Ponto da Green Eletron ou da ABREE | Entregar inteiro, sem abrir. |
| Embalagens (papelão e plástico) | Sim | Coleta seletiva, Ecoponto ou catador pelo app Cataki | Separar dos eletrônicos, limpas e secas. |
| `TUF-2000M` e transdutores `TM-1` | Não se descarta | Devolver à JLL | Separar do kit, para não ir junto no descarte. |

### 6.4. Orientações dos fabricantes

Os principais chips eletrônicos do dispositivo, fabricados por **Espressif** (controlador Wi-Fi `ESP32`), **STMicroelectronics** (sensor de contagem de passagens `VL53L0X`) e **TDK InvenSense** (sensor de vibração `MPU-6050`), contam com páginas públicas de conformidade ambiental (listadas na Seção 6.6). Considerando também os demais módulos do kit, como os sensores da **YHDC** (`SCT-013-030`) e **Aosong** (`AHT10`), valem dois cuidados práticos:

* **Conformidade nos chips, mas cautela com módulos genéricos:** Os grandes fabricantes de chips adotam padrões internacionais (como a diretiva europeia **RoHS** e o regulamento **REACH**), que restringem chumbo, mercúrio e cádmio na fabricação dos chips. No entanto, como o protótipo utiliza módulos montados por terceiros, o chip seguir essas normas **não garante** que a placa inteira e a solda também estejam isentas dessas substâncias.
* **Descarte obrigatório como lixo eletrônico:** Independentemente da certificação do chip, placas, módulos, cabos e visor contêm metais recuperáveis e materiais potencialmente poluentes e **nunca devem ser descartados no lixo comum**, devendo ser encaminhados à reciclagem especializada de eletroeletrônicos conforme a legislação brasileira (Seção 6.6).

### 6.5. Pontos de coleta, logística reversa e registro ambiental (ESG / LEED)

Para realizar o descarte correto sem custo adicional e manter a rastreabilidade ambiental do edifício:

1. **Pontos de coleta gratuitos (pequenas quantidades):**
   * **Green Eletron:** no [localizador](https://greeneletron.org.br/localizador), digite o endereço e escolha a categoria **Eletroeletrônico**. A [lista do que é aceito](https://greeneletron.org.br/lista-completa) inclui cabos e conectores, carregadores e cartões de memória.
   * **ABREE:** consulte locais de recebimento pelo CEP em [abree.org.br/pontos-de-recebimento](https://abree.org.br/pontos-de-recebimento).
   * **Ecopontos municipais:** recebem papelão, plástico, vidro e metal, como as embalagens do kit, mas não eletrônicos. Em São Paulo, os endereços estão na [página da prefeitura](https://prefeitura.sp.gov.br/web/subprefeituras/w/ecoponto-estacao-de-entrega-voluntaria-de-inserviveis); em outras cidades, consulte o site da prefeitura. Para embalagens, também dá para chamar um catador pelo app [Cataki](https://www.cataki.org/).
2. **Descarte em maior volume (edifícios e condomínios JLL):**
   * Quando houver substituição de vários kits no mesmo prédio, acione uma empresa especializada em reciclagem de eletrônicos certificada pela norma **ABNT NBR 16156:2013**, que realiza a retirada segura e emite o **Certificado de Destinação Final (CDF)**. Os pontos da Green Eletron e da ABREE atendem o consumidor doméstico e não emitem certificado para empresas; por isso, para o comprovante da JLL, use a recicladora certificada.
3. **Priorização do reaproveitamento:**
   * Se apenas um sensor parar de funcionar, **não descarte o kit inteiro**. Separe as peças que continuam operando (controlador, visor, sensor de corrente, placas de circuito impresso e cabos) para o estoque de reposição técnica.
4. **Registro para auditorias ambientais (LEED / ESG):**
   * O(A) gestor(a) de facilities e o(a) consultor(a) de sustentabilidade ESG devem arquivar a data da troca, o registro do que foi reutilizado ou descartado e o comprovante de entrega (ou CDF) do ponto de coleta, garantindo comprovação documental para auditorias de sustentabilidade (**LEED O+M**).

### 6.6. Fontes e referências utilizadas

* **Lei Federal nº 12.305/2010 (Política Nacional de Resíduos Sólidos, PNRS):** determina a responsabilidade compartilhada e a logística reversa obrigatória para produtos eletroeletrônicos ([planalto.gov.br](https://www.planalto.gov.br/ccivil_03/_ato2007-2010/2010/lei/l12305.htm)).
* **Decreto Federal nº 10.240/2020:** regulamenta os pontos de coleta e o sistema de logística reversa de eletroeletrônicos no Brasil ([planalto.gov.br](https://www.planalto.gov.br/ccivil_03/_ato2019-2022/2020/decreto/d10240.htm)).
* **Decreto Federal nº 10.936/2022:** atualiza a regulamentação da PNRS e o Programa Nacional de Logística Reversa ([planalto.gov.br](https://www.planalto.gov.br/ccivil_03/_ato2019-2022/2022/decreto/D10936.htm)).
* **Lei Federal nº 13.709/2018 (LGPD):** fundamenta o apagamento de dados do cartão de memória e do controlador antes do descarte.
* **Resolução CONAMA nº 401/2008:** regras para descarte seguro de pilhas e baterias (aplicável caso versões futuras utilizem bateria).
* **Norma ABNT NBR 16156:2013:** requisitos ambientais, de segurança e rastreabilidade para empresas de reciclagem de lixo eletrônico.
* **Itens aceitos nos pontos da Green Eletron:** lista do Anexo I do Decreto nº 10.240/2020 ([greeneletron.org.br/lista-completa](https://greeneletron.org.br/lista-completa)).
* **Ecopontos da cidade de São Paulo:** endereços e materiais aceitos ([prefeitura.sp.gov.br](https://prefeitura.sp.gov.br/web/subprefeituras/w/ecoponto-estacao-de-entrega-voluntaria-de-inserviveis)).
* **Cataki:** aplicativo gratuito que conecta quem tem recicláveis a catadores ([cataki.org](https://www.cataki.org/)).
* **Entidades Gestoras Oficiais de Logística Reversa:** Green Eletron ([greeneletron.org.br](https://greeneletron.org.br)) e ABREE ([abree.org.br](https://abree.org.br)).
* **Portais de Conformidade Ambiental dos Fabricantes de Chips:** Espressif Systems: controlador Wi-Fi `ESP32` ([espressif.com/en/support/documents/certificates](https://www.espressif.com/en/support/documents/certificates)); STMicroelectronics: sensor de contagem de passagens `VL53L0X` ([st.com/content/st_com/en/about/quality-and-reliability/product-environmental-compliance.html](https://www.st.com/content/st_com/en/about/quality-and-reliability/product-environmental-compliance.html)); TDK / TDK InvenSense: sensor de vibração `MPU-6050` ([conformidade RoHS II](https://www.tdk-electronics.tdk.com/en/176040/company/sustainability/environmental-protection/rohs-ii) e [conformidade REACH](https://www.tdk-electronics.tdk.com/en/180310/company/sustainability/environmental-protection/reach)). Demais módulos (como `SCT-013-030` da YHDC e `AHT10` da Aosong) são tratados por precaução sob as mesmas regras de descarte de lixo eletrônico.

---

## 7. Troubleshooting

Esta seção consolida o diagnóstico rápido e as ações corretivas para as falhas mais frequentes de energia, conectividade, sensores, cartão de memória e acesso ao painel web, complementando o resumo operacional da **Seção 5.5 (Tabela 10)** e as **Tabelas 7 e 9**.

> **Regra de ouro antes de mexer no hardware:** se precisar desconectar ou reencaixar fios, sensores ou o cartão microSD, **desligue primeiro a alimentação** (cabo USB do `ESP32`, fonte do `TUF-2000M` e cabo de força do `ZMPT101B` da tomada de 127 V).

### 7.1. Energia, inicialização e display local

| Sintoma | Causa provável | O que fazer |
| :--- | :--- | :--- |
| **Display e todos os LEDs apagados** | Ausência de alimentação elétrica, cabo USB somente de carga (ou com mau contato) ou carregador abaixo de 5 V / 1 A | Conferir a tomada, trocar o cabo USB por um cabo de dados íntegro e usar carregador USB de **5 V e pelo menos 1 A** (Seção 3.3). |
| **LED verde aceso e vermelho piscando** | Três reinícios seguidos do `ESP32` por travamento do programa (watchdog ou falha do programa); queda de energia ou da fonte não conta | Desligar da tomada, inspecionar se não há fios soltos ou curto entre `3,3 V`, `5 V` e `GND` (Seção 2, Passo 9) e acionar a equipe técnica. |
| **Display aceso, mas sem texto ou com quadrados escuros** | Trimpot de contraste atrás do módulo I2C do LCD desajustado ou falha nos fios `SDA`/`SCL` (`GPIO 21`/`22`) | Girar suavemente o trimpot azul atrás do LCD até o texto aparecer. Se continuar em branco, desligar o kit e conferir alimentação `5 V` no LCD e os fios `SDA`/`SCL` (Passo 3 da Seção 2). |
| **Botão de troca de tela não responde** | Mau contato no botão (`GPIO 35`), no filtro RC da placa de interface (`R6`/`R7`/`C1`) ou nos cabos do `J5`, ou botão pressionado por tempo longo (abrindo o portal Wi-Fi) | Dar um **toque curto** para alternar telas; para abrir/fechar o portal Wi-Fi, segurar por **10 segundos**. Se não responder, desligar a energia e conferir o Passo 3 da Seção 2. |
| **Um sensor ou o display sem energia, com os cabos no conector certo** | Cabo entre a placa-base e o módulo fora de ordem (pino 1 fora do pino 1) ou fio soldado da placa-base solto: o `JP1` leva o 3,3 V ao `J7` e ao `J8`, e o `JP3` ao `J9` | Desligar e conferir a ordem dos cabos com a Tabela 3. Com o multímetro em continuidade, conferir se o pino 2 do `J7`, do `J8` e do `J9` apita com o pino 3V3 do ESP32. Se não apitar, chamar a equipe técnica para refazer a solda do fio (Passos 1 e 9 da Seção 2). |
| **Sensores do `Wire1` (`GPIO 16`/`17`) sem resposta, com os fios certos** | Placa com módulo `ESP32-WROVER`, em que os `GPIO 16` e `17` são usados pela memória interna | Usar o `ESP32 DevKitC` com módulo `ESP-WROOM-32`, como na Tabela 3. |

### 7.2. Conectividade Wi-Fi, portal de configuração e comunicação MQTT

| Sintoma | Causa provável | O que fazer |
| :--- | :--- | :--- |
| **LED amarelo aceso fixo (sem piscar)** | Dispositivo desconectado do Wi-Fi: rede fora do ar, senha alterada ou tentativa de uso de rede incompatível (5 GHz exclusiva, 802.1X/Enterprise com login individual ou portal cativo externo) | Confirmar que a rede é **Wi-Fi 2,4 GHz com segurança WPA2-PSK** (SSID + senha). Se a rede ou a senha mudou, segurar o botão por 10 s e reconfigurar pelo portal `EcoFluxo` (Seção 4.2). |
| **Rede `EcoFluxo` não aparece ou página `http://4.3.2.1` não abre** | Botão solto antes dos 10 s, portal fechado automaticamente após 5 min de inatividade ou celular redirecionando para dados móveis (4G/5G) | Segurar o botão por 10 s até o display indicar o portal aberto. No celular, desligar os dados móveis temporariamente, conectar à rede `EcoFluxo` (senha entregue pela equipe técnica, Seção 4.1) e abrir `http://4.3.2.1` diretamente no navegador (sem `https://`). |
| **Mensagem "Senha inválida" no portal Wi-Fi** | Senha digitada fora da faixa aceita pelo padrão WPA2 (menos de 8 ou mais de 63 caracteres) | Tocar em **Voltar** e digitar a senha correta da rede 2,4 GHz (entre 8 e 63 caracteres). |
| **Teste do portal falha na etapa 1 (Rede Wi-Fi)** | Senha errada, rede só de 5 GHz, fora de alcance, ou rede corporativa (WPA2-Enterprise) ou com WEP/WPA antigos | Seguir a mensagem da página (Tabela 8). A rede salva não muda; tocar em **Tentar de novo** sem reiniciar o dispositivo. |
| **Teste do portal falha na etapa 2 (Endereço IP)** | Rede associada, mas o DHCP do roteador não entregou endereço (rede cheia ou filtro por endereço MAC) | Pedir à TI do prédio para liberar o dispositivo na rede e tentar de novo. |
| **Teste do portal falha na etapa 3 (Plataforma)** | Wi-Fi e IP funcionam, mas a saída na porta **TCP `8883`** está bloqueada, ou o broker recusou os tópicos do dispositivo | Pedir à TI a liberação da porta 8883 (Seção 1.2.4). Se necessário, usar **Usar esta rede assim mesmo**: as medições ficam no cartão até a conexão voltar. |
| **Página do portal mostra "Sessão expirada"** | O portal foi fechado e aberto de novo pelo botão (cada abertura gera um código novo) ou a página ficou aberta de uma vez anterior | Abrir `http://4.3.2.1` de novo e repetir a operação. |
| **LEDs amarelo e azul acesos juntos** | Conectado ao Wi-Fi do prédio, mas sem alcançar o broker MQTT (`EMQX Cloud`) | Verificar se o Wi-Fi tem acesso à internet. Se tiver, solicitar à **TI do prédio** a liberação de saída na porta **TCP `8883`** (`kf92b66e.ala.us-east-1.emqxsl.com`), conforme a Seção 1.2.4. A porta **UDP `123`** (NTP) serve só para acertar o relógio e não acende esses LEDs. |

### 7.3. Sensores, medidor ultrassônico (`TUF-2000M`) e cartão microSD

| Sintoma | Causa provável | O que fazer |
| :--- | :--- | :--- |
| **`SEM LEITURA` ou `FALHA` no display + LED vermelho piscando** | Sensor desconectado, cabo solto do módulo de ambiente (`GPIO 16`/`17`) ou valor físico fora da faixa permitida | Identificar no display qual sensor acusa erro, desligar a energia e conferir as ligações na **Tabela 3 (Seção 2.3)**. O sistema isola automaticamente a leitura inválida para não distorcer as médias de consumo. |
| **`Sem Modbus` na tela `Sinal` do medidor `TUF-2000M`** | Medidor desligado, fios `A(+)`/`B(−)` invertidos no conversor `XY-K485`, falta de `GND` comum ou parâmetros Modbus alterados no medidor | Confirmar que o `TUF-2000M` está energizado, conferir `A→A(+)`, `B→B(−)`, `GND` comum e `VCC` do `XY-K485` em **3,3 V** (nunca 5 V). No painel do medidor, conferir os menus **`M46 = 1`**, **`M62 = 9600 8N1`** e **`M63 = MODBUS-RTU`** (Seção 3.4.8). |
| **Vazão zerada com água passando (`YF-S201` ou `TUF-2000M`)** | No `YF-S201`: sentido da seta invertido ou fio de sinal (`GPIO 27`) solto (o LED verde continua aceso, porque o dispositivo não percebe o fio solto; [CT36](documentacao.md#ct36)). No `TUF-2000M`: falta de gel acoplante, espaçamento incorreto entre transdutores (`M25`) ou tubulação com ar | No `YF-S201`, conferir a seta no sentido do fluxo e os fios e cabos do módulo de água (Passo 6). No `TUF-2000M`, reaplicar gel acoplante, ajustar a distância conforme o menu **M25** e verificar a qualidade de sinal no display do medidor. |
| **Vazão do `YF-S201` zerada ou errada logo depois de montar ou trocar o sensor** | Fios do sensor fora de ordem no `J2` do módulo de água, cabo do `J10` fora de ordem ou trocado com o do `J9`. Numa peça de reposição, o resistor interno do sensor pode ser diferente do testado. O sinal no `GPIO 27` fica sempre em 0 V ou passa de 3,3 V, o que pode danificar o `ESP32`. | Desligar e conferir a ligação com o Passo 6 e a Figura 7 (Seção 2). Antes de religar o cabo do pino 3 (pulso) do `J10`, medir com o multímetro entre o pino 3 do `J1` do módulo de água e o GND com a água passando: o valor mais alto deve ficar perto de 3,3 V e nunca acima. Se passar de 3,3 V ou ficar sempre em 0 V, não ligar o sensor e chamar a equipe técnica. |
| **Volume de água do `YF-S201` menor que o real** | O `YF-S201` tem erro de até ±15% no volume: nos testes, 1 L foi registrado como 0,866 L ([CT27](documentacao.md#ct27)). Abaixo de 1 L/min, a precisão não é garantida ([CT28](documentacao.md#ct28)). | Diferenças de até ±15% são normais. Acima disso, chamar a equipe técnica. |
| **Potência elétrica exibida com sinal negativo (`SCT-013-030`)** | Garra do transformador de corrente instalada no sentido invertido | Seguir a **NR-10**, abrir a garra do `SCT-013-030` e garantir que ela abrace **apenas o cabo de fase** no sentido correto (Seção 3.4.2). |
| **Corrente ou potência perto de zero com o equipamento ligado (`SCT-013-030`)** | A garra abraça o cabo inteiro, com fase e neutro juntos | Seguir a **NR-10**, abrir a garra e prender só no fio de fase (Seção 3.4.2). |
| **`FALHA TENSAO` ou `FALHA TENS+CORR` por um ciclo, voltando ao normal em seguida** | Contato instável no sensor de tensão `ZMPT101B`. Nos testes, uma perda breve de contato marcou com falha as medições de energia daquele ciclo ([CT50](documentacao.md#ct50)). | Desligar, reencaixar os cabos do `ZMPT101B` no `U1` do módulo de energia (Passo 4 da Seção 2) e conferir se o plugue está firme na tomada. Se repetir, chamar a equipe técnica. |
| **Tensão ou corrente diferente da medida com multímetro ou alicate** | Os fatores de calibração da tensão e da corrente ainda são provisórios, e qualquer ajuste no trimpot do `ZMPT101B` exige nova calibração. Nos testes, a corrente foi comparada com o alicate só em ordem de grandeza ([CT41](documentacao.md#ct41)). | Anotar os dois valores e chamar a equipe técnica para recalibrar. Não girar o trimpot do `ZMPT101B`. |
| **Aviso `Cartao SD: ERRO` alternando na segunda linha do display (LEDs verde e amarelo acesos)** | Cartão microSD ausente, mal encaixado ou formatado fora do padrão **FAT32** | Desligar o dispositivo, retirar e reencaixar o cartão microSD com firmeza. Se o aviso retornar, testar o cartão em um computador e formatá-lo em **FAT32** (lembrando que, enquanto o aviso `Cartao SD: ERRO` estiver aparecendo, medições feitas sem internet não ficam guardadas localmente). |
| **`Cartao SD: ERRO` ao ligar, ou que não some com o cartão encaixado** | Mau contato do leitor microSD no `J3` ou fio soldado `JP2` (MOSI) solto na placa-base. Nos testes na protoboard, um fio solto impediu o cartão de ser reconhecido ([CT34](documentacao.md#ct34)), e o fio MISO (`GPIO 19`) solto deu o mesmo aviso ([CT35](documentacao.md#ct35)). | Desligar, reencaixar com firmeza o leitor no `J3` (Passo 2 da Seção 2) e ligar de novo. Enquanto isso, o dispositivo continua medindo, mas não guarda nada no cartão. |
| **Medições offline ainda não apareceram no painel após a internet voltar** | O dispositivo está sincronizando e reenviando em lotes as medições guardadas no cartão microSD | Aguardar alguns ciclos com o LED verde aceso (sem o aviso `Cartao SD: ERRO`). O reenvio é automático e protegido contra duplicação no banco; caso não sincronize após alguns minutos, conferir os LEDs amarelo e azul (comunicação com o broker) e acionar a equipe técnica. |

### 7.4. Painel web, acesso, alertas e aplicativo offline (PWA)

| Sintoma | Causa provável | O que fazer |
| :--- | :--- | :--- |
| **Erro de permissão (`Acesso negado` / HTTP 403) ao abrir uma página** | Tentativa de acessar rota pertencente a outro perfil (por exemplo, Técnico tentando abrir relatórios ESG ou Fechamento) | Usar o menu próprio do seu perfil (**Técnico(a) de manutenção**, **Gestor(a) de facilities** ou **Consultor(a) de sustentabilidade ESG**). Caso o papel cadastrado esteja incorreto, solicitar ajuste à equipe técnica. |
| **"Esta conta Google não está cadastrada na plataforma" ao clicar em *Entrar com Google*** | O e-mail da conta Google ainda não foi pré-cadastrado na plataforma | Solicitar à equipe responsável o pré-cadastro do e-mail institucional no perfil correspondente ou utilizar o login por e-mail e senha cadastrado. |
| **Código da verificação em 2 etapas (2FA) recusado** | Relógio do celular dessincronizado, código já utilizado na mesma janela de 30 s (cada código vale uma vez só) ou bloqueio temporário após 5 tentativas incorretas | Ativar a data/hora automática no celular, aguardar o próximo código de 6 dígitos no app autenticador ou usar um dos **8 códigos de recuperação** de uso único salvos na ativação. |
| **Equipamento marcado como `Desconectado` no painel** | Mais de **3 ciclos de leitura** sem receber telemetria do dispositivo: 30 s na bancada (ciclo de 10 s) ou 90 s se o ciclo do dispositivo não estiver cadastrado. Também acontece com a ingestão MQTT temporariamente inativa | Ir até o dispositivo e checar os LEDs (Seção 7.2). Se o dispositivo estiver com LED verde normal e a plataforma em nuvem estiver em modo apenas web (*serverless*), confirmar com a equipe técnica se o serviço persistente de ingestão MQTT está ativo. |
| **Buzzer tocando ou LED amarelo piscando sem alerta novo visível no app** | Alerta Crítico (5 s contínuos), aviso (grupos de bipes por 5 s), teste da luz de alerta pelo(a) gestor(a) (quadro **Luz de alerta**) ou limite local de temperatura da bancada | Atualizar a fila **Alertas** no app (Seção 5.4). Se houver alerta aberto, confirmar o atendimento dentro do prazo (**30 minutos**, se o gestor não mudou em Limites de alerta), para evitar escalonamento automático ao Coordenador. Se não houver alerta aberto, confirmar com o(a) gestor(a) se houve teste da luz de alerta. |
| **Ação registrada no celular aparece como "envio pendente" (modo offline PWA)** | O celular estava sem internet no momento da confirmação do atendimento ou do registro da correção | Não fechar nem limpar os dados do navegador/app. Assim que o celular reconectar à internet, o aplicativo sincroniza automaticamente a fila pendente com o servidor. Também dá para tocar em **Sincronizar agora**. |

#### Como conferir o alerta sonoro

Se um alerta aparecer no painel e a bancada ficar em silêncio, confira a gravidade e o horário da ocorrência. Na bancada, o comando de alerta **Crítico** aciona o buzzer por **5 segundos**. O som termina mesmo que o alerta continue aberto. Consulte a fila no celular para verificar se ainda há atendimento pendente.

Se você acompanhou a abertura de um alerta crítico e não ouviu o toque, confira o horário da última comunicação do dispositivo. Anote o equipamento, o horário, a gravidade e o estado dos LEDs. Envie essas informações à equipe técnica para que ela compare o comando enviado com os registros de início e fim do toque, conforme o [teste do buzzer (CT58)](documentacao.md#ct58).

### 7.5. Fluxo de escalonamento e quando acionar a equipe técnica

Siga esta ordem para agilizar a resolução em campo:

1. **Verificação local pelo Técnico de Manutenção (5 minutos):** conferir energia/carregador, encaixe do cartão microSD, estado dos LEDs e mensagens no display LCD (Tabelas 7, 9 e 10 e Seções 7.1 a 7.3).
2. **Acionamento da TI do edifício:** quando o LED amarelo permanecer fixo por restrição de rede Wi-Fi (802.1X/5 GHz) ou quando os LEDs amarelo e azul permanecerem acesos juntos (liberação da porta **TCP `8883`**, Seção 1.2.4).
3. **Acionamento da equipe técnica EcoFluxo / HydroVolt:** quando houver reinícios repetidos (LED verde aceso e vermelho piscando), `SEM LEITURA` / `Sem Modbus` persistentes após conferência de cabos, falha de cartão após formatação FAT32, erro persistente de login/2FA ou divergência de leitura em relação a instrumento calibrado.

> **O que informar ao abrir chamado para a equipe técnica:** nome do edifício e do equipamento monitorado, data/hora aproximada do ocorrido, foto legível da tela do display e dos LEDs acesos e, se o problema for no painel, captura da mensagem exibida no navegador ou celular.
