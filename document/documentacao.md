# Documentação IoTDoc - Módulo 4 - Inteli

**_Os trechos em itálico servem apenas como guia para o preenchimento da seção. Por esse motivo, não devem fazer parte da documentação final_**

## Nome do Grupo

#### Nomes dos integrantes do grupo

<img src="../assets/inteli.png">

## Sumário

[1. Introdução](#c1)

[2. Metodologia](#c2)

[3. Desenvolvimento e Resultados](#c3)

[4. Conclusões e Recomendações](#c4)

[5. Referências](#c5)

<br>


# <a name="c1"></a>1. Introdução (sprint 1)

A Jones Lang LaSalle Incorporated (JLL) é uma corporação global de serviços imobiliários comerciais e gestão de investimentos, integrante do ranking Fortune 500 e com presença em mais de 80 países [(JLL, 2024a)](https://ir.jll.com/overview/). No Brasil, a companhia atua no mercado imobiliário corporativo com sede em São Paulo e escritório no Rio de Janeiro [(JLL, 2024b)](https://www.jll.com/pt-br/sobre-a-jll). Sua principal área de atuação concentra-se na gestão integrada de propriedades e *facilities* (*Workplace Management*), posicionando-se no mercado corporativo pela aplicação de inteligência operacional, inovação e sustentabilidade ambiental (ESG), com foco na eficiência de recursos e na descarbonização do ambiente construído [(JLL, 2024c)](https://www.jll.com/en-us/newsroom).

No âmbito da gestão predial, o acompanhamento dos ativos críticos de infraestrutura e a apuração do consumo de utilidades (água e energia elétrica) ocorrem predominantemente de forma manual, descentralizada e fragmentada (INTELI, 2024). As rotinas de manutenção apoiam-se em cronogramas preventivos estáticos e recomendações genéricas de fabricantes, desconsiderando as condições dinâmicas de operação das instalações. Esse modelo analógico e reativo resulta na realização de manutenções preventivas desnecessárias, ocorrência de falhas operacionais inesperadas e lentidão na identificação de anomalias, vazamentos e desperdícios de recursos (INTELI, 2024).

Esse panorama impõe desafios expressivos para a atuação da JLL como gestora predial. As falhas imprevistas e os reparos corretivos emergenciais elevam os custos operacionais suportados por seus clientes corporativos, além de aumentarem o risco de paralisações que afetam diretamente as atividades de trabalho. Para a JLL, a persistência dessas ineficiências e a fragmentação dos registros dificultam a avaliação comparativa de desempenho (*benchmarking*) entre os edifícios gerenciados e prejudicam a comprovação de conformidade com critérios de certificações sustentáveis, como o LEED (*Leadership in Energy and Environmental Design*), limitando o valor agregado e a competitividade de seus serviços no mercado (INTELI, 2024).

## 1.1 Objetivos

### Objetivo Geral

O objetivo geral da JLL consiste em aprimorar a eficiência da gestão predial oferecida aos seus clientes corporativos, reduzindo os custos operacionais por eles suportados, minimizando falhas e interrupções em equipamentos essenciais, otimizando o consumo de água e energia elétrica e impulsionando o atingimento de metas de sustentabilidade em todo o portfólio gerenciado.

### Objetivos Específicos

Para alcançar o objetivo geral, no contexto do projeto, destacam-se os seguintes objetivos específicos:

- **Reduzir custos de manutenção para os clientes:** Diminuir despesas operacionais decorrentes de intervenções preventivas desnecessárias e de manutenções corretivas emergenciais, mitigando o desgaste precoce de ativos críticos de infraestrutura;
- **Aumentar a confiabilidade e a continuidade operacional:** Elevar a confiabilidade dos equipamentos essenciais e minimizar interrupções imprevistas nas instalações ocupadas pelos clientes corporativos;
- **Otimizar o consumo de utilidades e prevenir desperdícios:** Aperfeiçoar a gestão do consumo de água e energia elétrica nos edifícios gerenciados, prevenindo desperdícios e vazamentos que oneram os custos dos clientes;
- **Aprimorar o acompanhamento e a avaliação de desempenho (*benchmarking*):** Padronizar a comparação do desempenho operacional e ambiental entre diferentes propriedades e portfólios, facilitando a conformidade com critérios de certificações sustentáveis (como o LEED) e diretrizes ESG;
- **Qualificar a tomada de decisão:** Aprimorar a governança e a tomada de decisões estratégicas e operacionais pelas equipes de gestão de *facilities*, com base em informações precisas e consistentes sobre o uso de recursos e a integridade predial;
- **Promover a expansão das operações com qualidade e escalabilidade:** Viabilizar a ampliação dos serviços de gestão predial para novos ativos, regiões e contratos com maior eficiência operacional, diferenciação de mercado e alto padrão de conformidade.


## 1.2 Proposta da solução

A solução proposta consiste no desenvolvimento de uma plataforma digital baseada em Internet das Coisas (IoT) voltada à gestão integrada de *facilities* prediais no portfólio corporativo gerenciado pela JLL (INTELI, 2024). Sua finalidade primordial é unificar, em um único ecossistema digital, o monitoramento contínuo da integridade operacional de ativos críticos de infraestrutura, o acompanhamento do consumo de utilidades (água e energia elétrica) e a consolidação de indicadores de sustentabilidade, viabilizando uma governança predial orientada a dados (INTELI, 2024).

Para responder ao cenário de apuração manual, descentralizada e fragmentada descrito na introdução, a plataforma automatiza a captura contínua de parâmetros operacionais e de consumo nos edifícios. Esse fluxo contínuo de dados substitui as rotinas de manutenção preventivas rígidas e estáticas por um modelo de manutenção preditiva, no qual eventuais anomalias de funcionamento, indícios de desgaste prematuro em maquinários essenciais ou oscilações atípicas no consumo de recursos são identificados precocemente (INTELI, 2024). Essa abordagem atende diretamente aos objetivos de negócio estabelecidos na seção 1.1, mitigando paradas operacionais não planejadas, reduzindo despesas com intervenções corretivas emergenciais e prevenindo desperdícios hídricos e energéticos.

Em consonância com as necessidades da parceira, a proposta adota uma concepção modular e escalável, permitindo sua implantação progressiva de acordo com os diferentes níveis de maturidade tecnológica dos clientes corporativos atendidos pela JLL (INTELI, 2024). A solução contempla interfaces visuais intuitivas e notificações automáticas estruturadas para atender aos diversos públicos de interesse: equipes técnicas de manutenção, para acompanhamento imediato de falhas operacionais; gestores de contratos e *facilities*, para controle de desempenho, custos e níveis de serviço por propriedade; e consultores de sustentabilidade e lideranças executivas, para avaliação de relatórios consolidados e estabelecimento de parâmetros de comparação (*benchmarking*) entre edifícios do portfólio, subsidiando o cumprimento de metas socioambientais e diretrizes de certificações como o LEED (INTELI, 2024).

## 1.3 Justificativa

A gestão eficiente e ininterrupta de infraestruturas prediais é estratégica para a sustentabilidade, a reputação e a competitividade das operações da JLL. Em edifícios corporativos e comerciais de grande porte, paralisações imprevistas em ativos operacionais essenciais comprometem diretamente as atividades dos ocupantes, prejudicando a continuidade de suas operações e gerando elevados custos decorrentes de manutenções corretivas emergenciais e falhas evitáveis (INTELI, 2024). Paralelamente, a ausência de medições contínuas de consumo de água e energia elétrica resulta em desperdícios invisíveis de recursos e dificulta a comprovação de métricas ambientais exigidas por clientes e investidores institucionais.

Sob a perspectiva dos impactos gerados, a solução proposta proporciona benefícios em três dimensões complementares:
- **Operacional:** viabiliza a transição de um paradigma reativo para uma gestão preditiva orientada a dados, aumentando a confiabilidade dos ativos prediais e fornecendo visibilidade tempestiva para apoiar tomadas de decisões ágeis e fundamentadas pelas equipes de *facilities* (INTELI, 2024);
- **Financeiro:** apresenta elevado potencial para reduzir custos operacionais a partir da diminuição de falhas críticas, da eliminação de manutenções preventivas redundantes e da contenção de desperdícios e vazamentos nas redes de utilidades (INTELI, 2024);
- **Ambiental:** atua como um habilitador estratégico para as metas corporativas de sustentabilidade (ESG) e para a conformidade com certificações internacionais, como o LEED, apoiando o uso eficiente de recursos hídricos e a redução da pegada de carbono associada ao ambiente construído, em alinhamento aos Objetivos de Desenvolvimento Sustentável da ONU (ODS 6, 7, 11, 12 e 13) (INTELI, 2024).

Frente ao processo tradicional praticado na maioria dos edifícios, marcado por apurações manuais, descentralizadas e sem integração direta de dados, a solução diferencia-se pela automatização da captura de informações e pela capacidade de emissão de alertas precoces de anomalias (INTELI, 2024). Ademais, enquanto o mercado frequentemente recorre a ferramentas isoladas e fragmentadas de múltiplos fornecedores, o projeto destaca-se ao reunir manutenção, utilidades e sustentabilidade em um único ecossistema digital integrado (INTELI, 2024). Essa integração atende à expectativa da JLL de diminuir a dependência de plataformas terceiras, estabelecendo uma base escalável que fortalece sua proposta de valor e amplia sua diferenciação competitiva no setor de *facilities management* (INTELI, 2024).

A modularidade da proposta confere flexibilidade para que o modelo seja progressivamente estendido a novas propriedades, regiões geográficas e perfis de clientes sob administração da JLL (INTELI, 2024). Cabe destacar que os ganhos de eficiência operacional e as economias financeiras projetadas constituem benefícios esperados a partir do diagnóstico de negócio do parceiro, devendo suas taxas exatas de retorno e validação prática serem consolidadas ao longo dos testes e resultados das etapas experimentais do projeto.

# <a name="c2"></a>2. Metodologia (sprint 3)

_Descreva as etapas da metodologia RM-ODP que foram utilizadas para o desenvolvimento, citando o referencial teórico. Você deve apenas enunciar os métodos, sem dizer ainda como ele foi aplicado e quais resultados obtidos._

# <a name="c3"></a>3. Desenvolvimento e Resultados 

## 3.1. Domínio de Fundamentos de Negócio

_Link para os templates de negócios: https://drive.google.com/drive/folders/1lTqisJ_gxxtc5J5aXM8ula2kQ4MsII_M?usp=sharing_

### 3.1.1. Contexto da Indústria (sprint 1)	

_O aluno deve fornecer informações sobre a concorrência (mínimo 3 competidores - 1 parágrafo; modelo de negócio - 1 parágrafo, e tendências - 1 parágrafo). Considere o setor do parceiro. Por exemplo, se o parceiro for a Rede Gazeta, o setor de Televisão.<br>
<br>
A análise de 5 forças deve ser feita considerando também o parceiro, o aluno deve preencher o template disponibilizado. No link a seguir há indicações de como avaliar as 5 forças: https://rockcontent.com/br/blog/5-forcas-de-porter/_

### 3.1.2. Análise SWOT (sprint 1)	

_A entrega deve ser realizada no formato de quadrante (template), semelhante ao template disponibilizado. Em forças e fraquezas considerar aspectos internos e em oportunidades e ameaças, aspectos externos. Essa análise deve ser feita com relação ao parceiro, por exemplo a Rede Gazeta._   

### 3.1.3. Descrição da Solução a ser Desenvolvida (sprint 1)	

#### 3.1.3.1 Qual é o problema a ser resolvido

#### 3.1.3.2 Qual a solução proposta (visão de negócios)

#### 3.1.3.3 Como a solução proposta deverá ser utilizada

#### 3.1.3.4 Quais os benefícios trazidos pela solução proposta

#### 3.1.3.5 Qual será o critério de sucesso e qual medida será utilizada para o avaliar
	
### 3.1.4. Value Proposition Canvas (sprint 1)	

_O Canvas da proposta de valor deve ser feito considerando a solução que vocês estão desenvolvendo. Usar o template disponível no drive da turma._     

### 3.1.5. Matriz de Riscos (sprint 1)	

_A Matriz de Risco deve ser desenhada considerando o projeto que os alunos estão criando. Deve ser entregue no template disponível no drive da turma. Os alunos devem enumerar os riscos, distribuí-los na matriz e justificar suas decisões._     

### 3.1.6. Política de Privacidade de acordo com a LGPD (sprint 1)	

_A Política de privacidade para o projeto de acordo com a LGPD deve ser escrita considerando o projeto que os alunos estão criando. Os pontos a seguir precisam ser apresentados. O aluno pode utilizar  o Gerador de Política de Privacidade (https://www.nuvemshop.com.br/ferramentas/gerador-politica-de-privacidade), criado pela Nuvemshop e, de acordo com a empresa, já adaptado a LGPD para ter uma prévia e ajustar de acordo com o seu projeto._

#### 3.1.6.1 Informações gerais sobre a empresa / organização

#### 3.1.6.2 Informações sobre o tratamento de dados

#### 3.1.6.3 Quais são os dados coletados

#### 3.1.6.4 Onde os dados são coletados 

#### 3.1.6.5 Para quais finalidades os dados serão utilizadas

#### 3.1.6.6 Onde os dados ficam armazenados 

#### 3.1.6.7 Qual o período de armazenamento dos dados (retenção)

#### 3.1.6.8 Uso de cookies e/ou tecnologias semelhantes

#### 3.1.6.9 Com quem esses dados são compartilhados (parceiros, fornecedores, subcontratados)

#### 3.1.6.10 Informações sobre medidas de segurança adotadas pela empresa

#### 3.1.6.11 Orientações sobre como a empresa/organização atende aos direitos dos usuários

#### 3.1.6.12 Informações sobre como o titular de dados pode solicitar e exercer os seus direitos

#### 3.1.6.13 Informações de contato do Data Protection Officer (DPO) ou encarregado de proteção de dados da organização


### 3.1.7. Bill of Material (BOM) (sprint 1)
_BOM (Bill of Material) pode ser definido como uma lista completa de materiais, que detalha todos os itens necessários para construir, fabricar ou reparar um produto. Deve-se preencher o template fornecido.




## 3.2. Domínio de Fundamentos de Experiência de Usuário 

### 3.2.1. Personas (sprint 1)	

_Coloque aqui suas Personas (seguindo as instruções na descrição do artefato)_

### 3.2.2. Jornada do Usuário e Storyboard (sprint 2)	

_Coloque aqui seu Mapa de Jornada do Usuário (seguindo as instruções na descrição do artefato)_

_Coloque aqui seu Storyboard (seguindo as instruções na descrição do artefato)_

## 3.3. Solução Técnica	

_Nesta seção, detalhe a especificação da solução, de acordo com o disposto nas subseções._

### 3.3.1. Requisitos Funcionais (sprint 1, refinar e atualizar até sprint 5)

Os requisitos funcionais a seguir definem o comportamento esperado e as capacidades operacionais da plataforma IoT de gestão predial da JLL para a entrega do MVP (Sprint 1). O escopo contempla o monitoramento contínuo de ativos críticos (sistemas de climatização HVAC, chillers, bombas e quadros elétricos), o acompanhamento do consumo de utilidades (água e energia elétrica), a detecção de anomalias com emissão de alertas e o fornecimento de dados para benchmarking de sustentabilidade.

A especificação descreve o que o sistema deve fazer em termos de entradas, saídas e critérios de aceitação objetivos, separando as funcionalidades das metas quantitativas de desempenho e latência, que serão detalhadas na Sprint 2 na seção de Requisitos Não Funcionais. A rastreabilidade com as regras de negócio da JLL (RN01 a RN08) é indicada na tabela a seguir.

#### Matriz de Requisitos Funcionais (MVP)

| ID | Nome | Descrição | Ator ou componente | Entradas | Saídas | Critério de aceitação | Prioridade | Regra de negócio relacionada |
|:---:|:---|:---|:---|:---|:---|:---|:---:|:---:|
| **RF01** | **Autenticação e Controle de Acesso por Perfil (RBAC)** | O sistema deve autenticar usuários por meio de credenciais exclusivas (identificador e senha) e restringir o acesso a módulos, telas e operações conforme o perfil operacional atribuído (`Técnico de Campo`, `Gestor de Facilities`, `Consultor de Sustentabilidade`). | Módulo de Controle de Acesso / Usuário | Identificador de usuário (e-mail corporativo), senha de acesso e rota/operação requisitada na interface. | Sessão autenticada ativa com concessão de acesso ao escopo autorizado, ou recusa com mensagem informativa de falha de autenticação / código HTTP 403 (Acesso Negado) para rotas não autorizadas. | O sistema valida a identidade contra o repositório de usuários, autorizando exclusivamente credenciais ativas e corretas; o perfil `Técnico de Campo` acessa exclusivamente a interface móvel com a fila operacional de alertas e chamados; o perfil `Gestor de Facilities` acessa o painel gerencial desktop com histórico e consolidações; qualquer tentativa de acesso a recursos fora do escopo do perfil resulta em bloqueio com código HTTP 403. | Alta (MVP) | `RN01` |
| **RF02** | **Cadastro e Associação de Dispositivos e Ativos Prediais** | O sistema deve permitir o registro unívoco de dispositivos IoT em campo (`device_id` e endereço MAC) e sua associação lógica aos respectivos sensores instalados, aos ativos prediais monitorados (HVAC/chillers, bombas de água, quadros de energia, ramais/hidrômetros) e à localização física hierárquica (propriedade, bloco, andar e ambiente). | Gestor de Facilities / Administrador do Sistema | Identificador exclusivo do dispositivo (`device_id`), endereço físico MAC, lista de sensores acoplados com tipos de grandeza, identificador do ativo (`asset_id`), classificação de criticidade (Tier 1 ou standard) e localização física. | Registro persistido no catálogo de dispositivos e mapeamento relacional entre ativo, dispositivo e sensor gravado na base de dados. | O sistema recusa o cadastro e sinaliza erro caso o `device_id` ou o endereço MAC já existam na base de dados; toda telemetria recebida com um dado par (`device_id`, `sensor_id`) é resolvida pelo backend para o respectivo ativo predial cadastrado (`asset_id`) e sua localização física correspondente. | Alta (MVP) | `RN03`, `RN07` |
| **RF03** | **Conectividade Wi-Fi e Contingência com Buffer Offline** | O dispositivo IoT deve manter conexão sem fio com a rede Wi-Fi corporativa configurada, executar tentativas periódicas automáticas de reconexão sob perda de enlace e armazenar localmente as medições em memória não volátil (buffer offline) durante períodos de desconexão, retransmitindo o lote retido em ordem cronológica com marcação temporal original após a recuperação da rede. | Dispositivo IoT / Firmware do Microcontrolador | Credenciais de rede Wi-Fi (SSID e senha), status do enlace de rede e leituras de telemetria adquiridas durante a desconexão. | Enlace Wi-Fi restabelecido, descarregamento (*flush*) sequencial das telemetrias acumuladas contendo os timestamps originais de aquisição e identificadores de sequência para evitar duplicações no backend. | Durante a desconexão da rede Wi-Fi, o dispositivo continua registrando amostras com timestamps originais de aquisição gerados localmente e armazena os dados em memória não volátil (capacidade preliminar dimensionada para até 1.000 amostras); após a reconexão, as telemetrias retidas são retransmitidas em ordem cronológica (FIFO), contendo identificador único de mensagem ou timestamp que permite ao backend registrar as leituras sem criar entradas duplicadas no banco de dados. | Alta (MVP) | `RN07` |
| **RF04** | **Coleta Não Invasiva de Leituras Operacionais e Utilities** | O sistema deve coletar periodicamente, por meio de sensoriamento estritamente não invasivo em campo, grandezas operacionais de maquinários críticos e consumos de utilidades, contemplando: temperatura de superfície/carcaça (°C), corrente elétrica eficaz/RMS (A), vibração mecânica (aceleração em g ou velocidade RMS em mm/s), vazão instantânea de água (m³/h ou L/min), volume acumulado de água (m³) e consumo acumulado de energia elétrica ativa (kWh). | Sensores / Dispositivo IoT (Hardware de Campo) | Sinais analógicos ou digitais gerados por transdutores compatíveis (transformadores de corrente split-core, sensores térmicos de contato, acelerômetros, medidores de pulso volumétrico e medidores elétricos de energia) e relógio do microcontrolador. | Estrutura interna contendo identificador do sensor (`sensor_id`), tipo da grandeza física (`tipo_medicao`), valor quantificado (`valor`), unidade padronizada (`unidade`) e horário da captura (`timestamp`). | O sensoriamento adquire cada grandeza com transdutor compatível sem abertura estrutural ou perfuração invasiva que viole garantias de fábrica de chillers, bombas ou quadros elétricos; leituras com valores elétricos nulos/NaN ou com grandezas cujas unidades não estejam mapeadas no catálogo são descartadas na aquisição; o ciclo nominal de amostragem opera no intervalo preliminar de 30 segundos (parametrizável conforme o tipo de ativo). | Alta (MVP) | `RN03` |
| **RF05** | **Formatação, Publicação e Ingestão de Telemetria MQTT** | O dispositivo IoT deve empacotar os registros de telemetria coletados em mensagens leves no formato JSON e publicá-las em tópicos no broker MQTT, cabendo à plataforma central subscrever os tópicos correspondentes, decodificar a mensagem, extrair os metadados de identificação e persistir os registros para processamento. | Dispositivo IoT (Publicador MQTT) / Plataforma Central (Assinante MQTT) | Dados estruturados no dispositivo contendo identificador do dispositivo (`device_id`), carimbo de data/hora em padrão ISO 8601 (`timestamp`), vetor de medições com tipo, valor numérico e unidade, e código de diagnóstico de integridade do hardware (`status`). | Mensagem publicada no broker MQTT e registros decodificados persistidos na camada de armazenamento da plataforma. | A mensagem transmitida pelo dispositivo contém payload JSON válido com todos os campos obrigatórios (`device_id`, `timestamp`, `tipo_medicao`, `valor`, `unidade`, `status`); a plataforma central decodifica a mensagem recebida e persiste os dados associados à origem; a adoção de QoS 1 com PUBACK, a estrutura de tópicos `jll/{propriedade}/{ativo}/telemetria` e a base de séries temporais constituem escolhas arquiteturais preliminares do projeto para o MVP, pendentes de homologação final de infraestrutura. | Alta (MVP) | `RN07`, `RN08` |
| **RF06** | **Validação de Dados e Isolamento de Falhas de Sensoriamento** | O sistema deve validar sintática e semanticamente todas as telemetrias recebidas na ingestão, diferenciando leituras fisicamente impossíveis ou corrompidas (falha de hardware/sensor) de leituras atípicas que representem anomalias operacionais reais, atribuindo a flag `STATUS_SENSOR_FAULT` aos dados impossíveis, mantendo o registro bruto para auditoria e excluindo-os compulsoriamente dos cálculos de consumo e benchmarking. | Pipeline de Validação de Dados (Backend) | Pacotes brutos de telemetria ingeridos e tabela de limites físicos absolutos de sensoriamento (e.g. temperatura entre -20°C e 150°C, corrente >= 0A). | Registros válidos liberados para o pipeline analítico; registros com falha física marcados com `STATUS_SENSOR_FAULT`, armazenados em log de auditoria técnica e excluídos dos totalizadores de consumo. | O validador intercepta valores fisicamente impossíveis ou ausentes (e.g., temperatura de carcaça de 999°C ou leitura nula por desconexão elétrica), gravando o registro bruto com a flag `STATUS_SENSOR_FAULT` em log de falhas de hardware; consultas e rotinas de cálculo de médias, consumo acumulado e EUI/WUI excluem compulsoriamente os registros com essa flag, sem descartar a linha bruta necessária para auditoria; leituras atípicas porém fisicamente plausíveis (e.g., sobrecorrente de pico) não recebem a flag de falha de sensor e são encaminhadas para avaliação de anomalia operacional. | Alta (MVP) | `RN08` |
| **RF07** | **Monitoramento em Tempo Real do Estado de Ativos Críticos** | O sistema deve monitorar e apresentar o estado operacional dos ativos prediais (com prioridade para equipamentos críticos Tier 1 como HVAC, chillers e bombas) e a conectividade dos dispositivos de campo, categorizando a condição do equipamento nos estados `Normal`, `Atenção`, `Crítico` ou `Desconectado`, com base em regras de transição explícitas. | Módulo de Monitoramento / Equipe Técnica e Gestores | Telemetrias validadas recebidas dos sensores, limiares operacionais cadastrados do ativo e timestamp da última mensagem de telemetria transmitida (*heartbeat*). | Indicador visual de estado do ativo atualizado na interface (`Normal`, `Atenção`, `Crítico` ou `Desconectado`) acompanhado da data/hora da última comunicação. | O sistema avalia as regras de transição de estado: transita para `Normal` quando todos os parâmetros monitorados estão dentro da faixa nominal; transita para `Atenção` quando qualquer parâmetro atinge limiar de alerta preliminar; transita para `Crítico` quando parâmetros atingem condições de risco operacional grave; transita para `Desconectado` quando o tempo decorrido desde a última transmissão ultrapassa o limiar de tolerância configurado (parâmetro preliminar de 3 ciclos nominais sem telemetria); a interface reflete a nova condição de estado assim que processada pelo backend. | Alta (MVP) | `RN03`, `RN07` |
| **RF08** | **Detecção de Anomalias Operacionais e Geração de Alertas** | O sistema deve avaliar continuamente as telemetrias válidas recebidas frente aos parâmetros operacionais cadastrados para cada ativo, detectando violações de limiares de segurança, gerando eventos de alerta com nível de severidade e notificando os usuários conforme seus papéis (fila de trabalho móvel para técnicos e painel gerencial para gestores). | Motor de Regras e Alertas (Backend) / Técnicos e Gestores | Telemetrias operacionais aprovadas pelo validador e limiares de severidade cadastrados para o ativo. | Evento de alerta gerado com identificador único, ativo associado, grandeza violada, valor medido, nível de severidade e notificação visual direcionada na interface. | A identificação de parâmetro fora dos limites nominais gera um registro de alerta no banco de dados e adiciona a notificação visual na lista de ocorrências do usuário; os limiares de referência adotados no kickoff para HVAC (+10% para atenção, +15% ou temperatura > 85°C para crítico) constituem parâmetros preliminares de calibração que devem ser parametrizáveis por tipo de equipamento; alertas classificados como críticos são apresentados com destaque visual imediato para a equipe técnica de campo. | Alta (MVP) | `RN01`, `RN02`, `RN03` |
| **RF09** | **Emissão de Ficha Técnica Padronizada e Histórico de Eventos** | O sistema deve permitir a consulta ao histórico de anomalias e eventos operacionais por meio de filtros e disponibilizar a geração de uma ficha técnica padronizada em formato para impressão/PDF ao selecionar um alerta, contendo dados do ativo, localização, leitura anômala causadora e formulário para registro manual de atendimento pela equipe de manutenção, sem criar workflow autônomo de ordens de serviço. | Módulo Operacional / Técnico de Manutenção ou Gestor | Parâmetros de busca (intervalo de datas, ativo, severidade) ou seleção de um alerta específico. | Tabela paginada com registros históricos de ocorrências ou documento formatado (layout para impressão/PDF) contendo os dados do ativo, localização predial (edifício, bloco, andar), valor medido no disparo, data/hora da ocorrência e campos para anotação da intervenção física. | O histórico retorna os eventos filtrados correspondentes aos critérios de busca; a geração da ficha padronizada renderiza todos os campos de identificação do evento e do equipamento sem acionar chamadas a sistemas externos de ordens de serviço ou criar concorrência com o sistema corporativo legado de chamados da JLL, atendendo integralmente à restrição de negócio da `RN02`. | Média (MVP) | `RN02` |
| **RF10** | **Consolidação Diária de Consumos e Desempenho em D-1** | O sistema deve executar rotina automática de consolidação diária agregando os volumes de consumo de água (m³), o consumo de energia elétrica (kWh) e as horas de operação dos ativos por setor e propriedade, referenciada ao fuso horário oficial de Brasília (BRT, UTC-3), tratando dados que cheguem com atraso e prevenindo duplicidades em reprocessamentos. | Serviço Agendador de Consolidação (Backend) | Amostras válidas de telemetria coletadas na janela compreendida entre as 00:00:00 e as 23:59:59 (BRT) do dia anterior (D-1). | Registros consolidados diários persistidos na base analítica por ativo, setor e edifício para disponibilização gerencial. | A rotina consolida os dados válidos do dia D-1 utilizando o fuso horário oficial (BRT); registros de telemetria que cheguem com atraso (decorrentes de descarregamento de buffer offline) são integrados aos totais diários correspondentes sem duplicação de medições, por meio de chaves exclusivas de identificador da amostra/timestamp; o horário de execução às 00:00:00 BRT e a disponibilização dos relatórios às 06:00:00 BRT representam parâmetros preliminares de negócio da equipe, sujeitos a confirmação com as rotinas operacionais da JLL. | Alta (MVP) | `RN01` |
| **RF11** | **Dashboards Gerenciais e Representação Gráfica Temporal** | O sistema deve fornecer painéis de controle visuais (dashboards) em ambiente web apresentando gráficos de séries temporais de parâmetros operacionais (temperatura, corrente, vibração) e consumo de utilidades (água em m³ e energia em kWh), permitindo a seleção de ativos, grandezas e intervalos de tempo, e exibindo os eventos de anomalia sobrepostos à curva de consumo na mesma linha temporal quando houver dados suficientes. | Módulo de Dashboards (Frontend Web) / Gestor de Facilities | Seleção de propriedade, ativo, grandezas físicas e intervalo de datas desejado. | Gráficos interativos de séries temporais (linhas e barras) com eixos dimensionados, unidades de engenharia identificadas e marcadores visuais de ocorrências de anomalia mecânica sobre a linha do tempo de consumo. | O painel renderiza os dados históricos solicitados exibindo com precisão valor numérico, data/hora e unidade de medida em cada ponto da série temporal; quando existirem eventos de anomalia registrados no período, o gráfico apresenta marcadores visuais sobrepostos à curva de consumo para permitir análise comparativa pela equipe técnica, sem inferir causalidade definitiva de forma automatizada no escopo do MVP. | Alta (MVP) | `RN01`, `RN03`, `RN06` |
| **RF12** | **Indicadores ESG Normalizados e Benchmarking de Consumo** | O sistema deve calcular indicadores de intensidade de consumo energético e hídrico aplicando normalização por ocupante e por área construída, e disponibilizar funcionalidade de comparação básica de desempenho (*benchmarking*) entre propriedades do portfólio da JLL que compartilhem a mesma metodologia de apuração. | Módulo de Sustentabilidade / Consultor JLL e Gestor de Contratos | Consumo mensal consolidado de energia (kWh) e água (m³), total médio de colaboradores alocados e área construída útil ($m^2$) de cada edifício selecionado. | Indicadores de intensidade calculados (energético per capita em $\text{kWh/colaborador}$, energético por área em $\text{kWh/m}^2$, hídrico per capita em $\text{m}^3\text{/colaborador}$ e hídrico por área em $\text{m}^3\text{/m}^2$) e gráfico comparativo com classificação de eficiência entre propriedades com dados compatíveis. | O sistema calcula separadamente os indicadores per capita e por área conforme os critérios definidos na regra de negócio RN05; caso os dados de ocupação não estejam disponíveis para um edifício, o sistema omite o cálculo per capita e sinaliza explicitamente a ausência do dado, restringindo o benchmarking entre propriedades exclusivamente à métrica comum disponível (ou per capita, ou área), prevenindo rankings distorcidos ou incomparáveis. | Alta (MVP) | `RN05` |
| **RF13** | **Exportação de Séries Históricas e Telemetria em Formato .CSV** | O sistema deve permitir a exportação dos dados de medições de telemetria, indicadores consolidados de utilidades e histórico de anomalias em arquivos tabulares padronizados com extensão `.csv`, contendo metadados de identificação, cabeçalhos explicativos e codificação de caracteres padronizada para auditorias externas e análises em ferramentas de BI. | Usuário (Gestor / Consultor) / Módulo de Exportação | Seleção de propriedade, intervalo de datas, tipo de conjunto de dados a exportar (telemetria de ativos, consumo de utilidades ou histórico de alertas) e comando de exportação. | Arquivo tabular com extensão `.csv` em codificação UTF-8 e delimitador padronizado disponibilizado para download. | O arquivo gerado contém cabeçalho estruturado com colunas para identificador do ativo/dispositivo, data/hora em formato ISO 8601, grandeza, unidade de medida, valor numérico e rótulo de validação (`STATUS_NORMAL` ou `STATUS_SENSOR_FAULT`), sendo legível e interpretável sem truncamento de caracteres em softwares de planilha convencionais; a funcionalidade é parte integrante do escopo mínimo sustentado pelo TAPI da JLL. | Alta (MVP) | N/A (Funcionalidade sustentada diretamente pela especificação do MVP no documento TAPI da JLL) |

### 3.3.2. Regras de Negócio (sprint 1, refinar até sprint 5)

As regras de negócio a seguir definem as políticas de governança, restrições operacionais e lógicas de decisão da plataforma de monitoramento predial e telemetria IoT. O levantamento foi realizado a partir das entrevistas oficiais de alinhamento (*Kickoff*) com os executivos e engenheiros da **JLL**, garantindo alinhamento aos processos corporativos da contratante.

---

#### 3.3.2.1. Matriz Corporativa de Regras de Negócio da JLL

| ID | Regra de Negócio (Enunciado Normativo) | Condição de Aplicação | Entradas & Saídas | Restrições & Exceções | Impacto & Critério de Validação | Fonte & Status |
|:---:|---|---|---|---|---|:---:|
| **RN01** | **Segregação de Interfaces por Perfil Operacional:** A aplicação DEVE fornecer visões distintas conforme o papel do usuário: para **Técnicos de Campo**, a interface deve ser prioritariamente móvel (*mobile-first*), em tempo real e restrita a listas de alertas acionáveis, sem exibição de gráficos pesados; para **Gestores de Facilities**, a interface deve operar em desktop com dados consolidados em **D-1** (fechamento diário), análise de tendências e gráficos históricos. | Renderização de telas no front-end após autenticação do usuário. | **E:** Perfil (`TECNICO`, `GESTOR`), telemetria bruta e base histórica consolidada.<br>**S:** Interface móvel de alertas (Técnico) ou dashboard analítico em D-1 (Gestor). | Vedada a renderização de gráficos complexos no mobile. Permitida a impressão física da ficha de chamado quando acessado via PC. | **Impacto:** Sobrecarga de dados para técnicos em trânsito e lentidão de resposta.<br>**Validação:** Inspeção de UI comprovando ausência de gráficos no perfil técnico móvel e presença de KPIs D-1 no perfil gestor. | Kickoff JLL (Grupo 1 e 4)<br><br>**Aprovada** |
| **RN02** | **Desacoplamento do Sistema Corporativo de Ordens de Serviço (OS):** Ao identificar anomalia ou violação de parâmetros operacionais, a plataforma DEVE emitir alertas e notificações imediatas à equipe, sendo VEDADA a criação de workflow autônomo completo de OS no MVP, prevenindo concorrência ou canibalização com a plataforma legada de chamados da JLL. | Detecção de anomalia ou ultrapassagem de limiares operacionais. | **E:** Evento de anomalia (`device_id`, `ativo`, `severidade`, `timestamp`).<br>**S:** Notificação push/e-mail para equipe de plantão e ficha padronizada para impressão. | A integração automática via API com o sistema corporativo de OS da JLL fica postergada para fases futuras. | **Impacto:** Conflito de processos internos e retrabalho de preenchimento para a equipe técnica.<br>**Validação:** Alerta gerado e despachado sem bloqueio ou dependência de criação de ticket em software externo. | Kickoff JLL (Grupo 4)<br><br>**Aprovada** |
| **RN03** | **Priorização Crítica de Sistemas HVAC / Climatização:** Equipamentos de ar-condicionado central, chillers e bombas de água gelada DEVEM ser classificados com nível de criticidade máxima (*Tier 1*). O sensoriamento deve coletar temperatura, vibração e corrente elétrica de maneira estritamente **não invasiva**, sem violar garantias ou integridade física do maquinário. | Cadastro de equipamentos, definição de rotinas de monitoramento e cálculo de risco. | **E:** Tipo de ativo (`HVAC_CHILLER`, `BOMBA`), temperatura (°C), corrente (A), vibração.<br>**S:** Classificação de severidade 'Crítica' e limiares de tolerância mais restritivos. | Veda-se perfuração, desmontagem estrutural ou intervenção elétrica interna que invalide garantias do fabricante. | **Impacto:** Paradas não programadas em ambientes críticos (ex: Data Centers de clientes corporativos como Bradesco).<br>**Validação:** Simulação de sobreaquecimento em chiller gerando alerta crítico em menos de 30 segundos. | Kickoff JLL (Grupo 2 e 5)<br><br>**Aprovada** |
| **RN04** | **Aderência aos Ciclos Padronizados de Manutenção Preventiva:** O acompanhamento preditivo e o histórico de intervenções DEVEM sincronizar-se com os ciclos de manutenção preventiva contratuais adotados pela JLL no mercado imobiliário: **trimestral (3 meses), semestral (6 meses) e anual (12 meses)**. | Módulo de cadastro de ativos e planejamento de intervenções preventivas. | **E:** Data da última manutenção preventiva, periodicidade contratual, horímetro do ativo.<br>**S:** Indicador de contagem regressiva para próxima revisão e alerta de vencimento. | A periodicidade base pode ser ajustada conforme estipulações de contratos específicos de cada cliente. | **Impacto:** Não conformidade contratual com clientes corporativos e perda de garantia de fábrica dos ativos.<br>**Validação:** Verificação em banco de dados do cálculo correto da data da próxima preventiva para ativos cadastrados. | Kickoff JLL (Grupo 2 e 4)<br><br>**Aprovada** |
| **RN05** | **Normalização de Consumo por Colaborador/Ocupante (Benchmarking ESG):** As comparações de consumo de utilidades (energia em kWh e água em m³) entre diferentes edifícios corporativos DEVEM ser normalizadas pelo número de colaboradores alocados ($\text{Consumo} / \text{Colaboradores}$), e não exclusivamente por área útil ($\text{m}^2$), neutralizando distorções causadas pelo regime híbrido de trabalho. | Geração de relatórios de sustentabilidade, comparação entre condomínios e metas ESG. | **E:** Consumo total mensal medido, total de colaboradores alocados no edifício.<br>**S:** Índices de eficiência: $\text{kWh/colaborador}$ e $\text{m}^3\text{/colaborador}$, ranking comparativo. | Em edifícios sem contagem de ocupantes, o sistema permite cálculo provisório por $\text{m}^2$, exigindo sinalização explícita de ressalva. | **Impacto:** Distorção de diagnósticos de eficiência energética e comprometimento de certificações ambientais (LEED).<br>**Validação:** Conferência matemática dos cálculos em relatórios de sustentabilidade confrontados com dados brutos. | Kickoff JLL (Grupo 1 e 5)<br><br>**Aprovada** |
| **RN06** | **Correlação Analítica entre Manutenção e Metas de Utilidades:** O painel analítico DEVE disponibilizar relatórios consolidados de conversão que evidenciem a correlação direta entre o estado de desgaste/anomalia dos equipamentos e o desperdício financeiro de água e energia elétrica. | Painel de controle analítico do gestor de contratos e facilities. | **E:** Histórico de eventos de anomalia mecânica, curvas de consumo horário de energia e água.<br>**S:** Gráfico de correlação no dashboard demonstrando o desvio de consumo antes e após o reparo. | No MVP, a correlação é representada pela sobreposição temporal de eventos de falha sobre a curva de consumo. | **Impacto:** Falta de justificativa financeira para investimentos preventivos e gestão fragmentada entre manutenção e ESG.<br>**Validação:** Exibição gráfica no front-end correlacionando picos de consumo a ativos com status de anomalia. | Kickoff JLL (Grupo 1)<br><br>**Aprovada** |
| **RN07** | **Tolerância a Infraestruturas Prediais com Baixa Conectividade:** Os dispositivos de campo e gateways DEVEM implementar armazenamento temporário local (*offline buffer*) em memória não-volátil, tolerando grandes distâncias físicas, shafts blindados e instabilidades prolongadas na rede Wi-Fi corporativa. | Coleta e transmissão de telemetria em ambientes prediais remotos (subsolos, casas de máquinas). | **E:** Leituras brutas coletadas, status da conexão com o broker MQTT.<br>**S:** Envio em tempo real sob conexão estável; enfileiramento não-volátil (SPIFFS/NVS) sob queda e retransmissão sequencial após reconexão. | Dispositivos com limitação de memória devem descartar leituras redundantes preservando picos e anomalias. | **Impacto:** Lacunas de dados no histórico operacional, inviabilizando a análise retroativa de causas-raiz de falhas.<br>**Validação:** Simulação de corte de rede Wi-Fi por 30 minutos em bancada, com validação de reenvio sem perda de pacotes. | Kickoff JLL (Grupo 1)<br><br>**Aprovada** |
| **RN08** | **Isolamento de Telemetrias Espúrias e Dados Inconsistentes:** Pacotes de dados com valores fora dos limites físicos nominais do equipamento DEVEM receber a flag `STATUS_SENSOR_FAULT`, ser registrados em log de anomalia de sensor e ser **excluídos de cálculos de médias prediais e benchmarking**, aguardando definição oficial da JLL quanto ao método definitivo de imputação. | Ingestão e tratamento inicial de telemetria no pipeline de backend. | **E:** Payload MQTT com leituras fora dos limites nominais ou dados corrompidos.<br>**S:** Registro marcado com falha de sensor; notificação de calibração; exclusão de cálculos de consumo. | O método definitivo de substituição ou interpolação de dados ausentes permanece formalmente como pendência técnica. | **Impacto:** Geração de alarmes falsos de vazamento ou sobrecarga causados por defeito eletrônico de sensores.<br>**Validação:** Testes unitários comprovando que leituras com a flag não afetam as médias consolidadas de consumo. | Kickoff JLL (Grupo 5)<br><br>⚠️ **Pendente** |

---

#### 3.3.2.2. Parâmetros e Limiares Operacionais de Referência

Para garantir a implementação assertiva das regras de negócio pela equipe de desenvolvimento, adotam-se os seguintes parâmetros objetivos:

1. **Janela de Fechamento D-1 (RN01):** Consolidação dos dados de consumo e desempenho executada diariamente às **00:00:00**, disponibilizando os relatórios consolidados do dia anterior às 06:00:00 para os gestores.
2. **Critério de Anomalia Térmica em HVAC (RN03):** Alerta em nível de atenção (*Warning*) disparado para variações térmicas superiores a **+10%** em relação ao histórico nominal do chiller; nível crítico (*Critical*) disparado para variações acima de **+15%** ou temperatura de carcaça superior a **85°C**.
3. **Fórmula de Normalização ESG (RN05):**
   $$\text{Índice Energético Per Capita} = \frac{\text{Consumo Elétrico Total do Período (kWh)}}{\text{Média de Colaboradores Alocados no Período}}$$
4. **Buffer Local de Comunicação (RN07):** Capacidade de armazenamento mínimo em memória SPIFFS do microcontrolador para retenção de até **1.000 amostras** locais (equivalente a 8 horas de contingência sem rede com amostragem a cada 30 segundos).

---

#### 3.3.2.3. Gestão de Pendências e Validação com Stakeholders (Card #10)

| Item Pendente | Regra | Ponto de Incerteza | Ação Mitigadora da Equipe (Grupo 01) | Responsável JLL |
|:---|:---:|---|---|:---:|
| **Tratamento de Dados Ausentes / Inconsistentes** | `RN08` | A JLL confirmou no kickoff que o tratamento de dados ausentes permanece *em aberto*. | Isolamento de telemetrias espúrias via tag `STATUS_SENSOR_FAULT`, sem realizar interpolação arbitrária no MVP. | Engenharia de Operações da JLL |

---

#### 3.3.2.4. Checklist de Aceite do Card #10 (DoD) para a Reviewer (Ana)

- [x] Regras de negócio formalizadas com linguagem normativa (DEVE / VEDADO) e identificadores únicos (`RN01` a `RN08`).
- [x] Rastreabilidade direta com os apontamentos oficiais do Kickoff da JLL (Grupos 1, 2, 4 e 5).
- [x] Especificação completa de condições, entradas, saídas, restrições, impactos e critérios de validação.
- [x] Definição objetiva de parâmetros técnicos e limiares operacionais.
- [x] Registro formal e transparente da pendência em aberto com a JLL (`RN08`).
- [ ] **Aprovação da Reviewer (Ana):** `[ ] Aprovado  [ ] Ajustes Solicitados`

### 3.3.3. Requisitos Não Funcionais — 8 Eixos ISO/IEC 25010 (sprints 2 a 5)

*Preencha os 8 eixos. Cada eixo deve ter ao menos um RNF verificável (com métrica, limite ou critério concreto) ou justificativa explícita de ausência. Evolua do conceitual (sprint 2) ao técnico mensurável (sprint 5).*

| Eixo                     | Requisito | Métrica / Critério | Justificativa |
|--------------------------|-----------|--------------------|---------------|
| USAB — Usabilidade       | ...       | ...                | ...           |
| CONF — Confiabilidade    | ...       | ...                | ...           |
| DES — Desempenho         | ...       | p95 < X ms         | ...           |
| SUP — Suportabilidade    | ...       | ...                | ...           |
| SEG — Segurança          | ...       | ...                | ...           |
| CAP — Capacidade         | ...       | ...                | ...           |
| REST — Restrições Design | ...       | ...                | ...           |
| ORG — Organizacionais    | ...       | ...                | ...           |


### 3.3.4. Matriz de Rastreabilidade (RTM) (sprints 1 a 5)

_A RTM consolida a rastreabilidade completa do sistema. Um elo quebrado invalida toda a cadeia — mantenha-a atualizada a cada sprint. Referencie os casos de testes a partir das tabelas definidas na seção 3.4.x_

| Persona | RF    | RN   | Caso de Teste | Evidência        |
|---------|-------|------|---------------|------------------|
| ...     | RF001 | RN01 | CT02  | print, log, relatório de cobertura |


### 3.3.5. Arquitetura da Solução (sprint 3)

_Vídeo de explicação sobre a arquitetura da solução: (coloque aqui o link do vídeo)_

_Descreva a arquitetura técnica da solução de forma detalhada (visão de arquitetura).

Justifique como a arquitetura suporta os requisitos funcionais e não funcionais.

O diagrama de arquitetura deve:_
- _Mostrar microcontroladores, incluindo descrições de sua função no sistema (por exemplo: "Irá processar o sinal dos sensores a cada X minutos")_
- _Mostrar sensores, incluindo descrição de função e especificações técnicas do tipo de informação que será coletada_
- _Mostrar apresentadores de informação (displays), incluindo descrição de que tipo de informação será apresentada (por exemplo, "Mostrar temperatura dos sensores")_
- _Mostrar atuadores, caso existam na solução, incluindo descrições do que irão acionar (por exemplo, "Ligar motor de irrigação durante x minutos")_
- _Mostrar o broker MQTT e o dashboard que é a interface do usuário_
- _Mostrar ligações entre os elementos (com fio ou sem fio) – incluindo conexões com sensores e atuadores, conexão com WiFi, entre outros_


### 3.3.6. Arquitetura do Protótipo(sprint 4)	

_Vídeo de explicação sobre a arquitetura do protótipo físico: (coloque aqui o link do vídeo)_

_Descreva as tecnologias utilizadas de forma detalhada (visão de tecnologia).

Descreva a arquitetura usando um diagrama de blocos similar à visão anterior, porém especificando as tecnologias utilizadas. O diagrama de arquitetura deve:_
- _Mostrar microcontroladores, incluindo descrições de sua função no sistema (por exemplo: "Irá processar o sinal dos sensores a cada X minutos")_
- _Mostrar sensores, incluindo descrição de função e especificações técnicas do tipo de informação que será coletada_
- _Mostrar apresentadores de informação (displays), incluindo descrição de que tipo de informação será apresentada (por exemplo, "Mostrar temperatura dos sensores")_
- _Mostrar atuadores, caso existam na solução, incluindo descrições do que irão acionar (por exemplo, "Ligar motor de irrigação durante x minutos")_
- _Mostrar o broker MQTT e o dashboard que é a interface do usuário_
- _Mostrar ligações entre os elementos (com fio ou sem fio) – incluindo conexões com sensores e atuadores, conexão com WiFi, entre outros._
_Faça uma tabela dos possíveis componentes utilizados. Todos os componentes devem estar presentes na arquitetura._

| **Componente** | **Descrição** | **Tipo** | 
|----------|----------|----------|
|E.g. ESP32 WROOM 32 Devkit|E.g. Trata-se de um microcontrolador amplamente usado na indústria e em projetos educacionais, que possui interfaces mais amigáveis para conexão de componentes diversos...|E.g. Microcontrolador|
|E.g. sensor XPTO|E.g. Este sensor mede o sinal de XYZ em unidades q/s, e possui tolerância de abcd...|E.g. Sensor|

### 3.3.7. Arquitetura Refinada da Solução (sprint 5)	

_Descreva a revisão da arquitetura técnica da solução de forma detalhada (visão de arquitetura). <br>

Justifique como a arquitetura suporta os requisitos funcionais e não funcionais. <br>

A revisão deverá incluir comentários sobre cada ponto levantado, mostrando como os ajustes foram realizados, além da descrição da arquitetura revisada._


## 3.4. Resultados	

_Nesta seção, detalhe os resultados obtidos com a implementação, de acordo com o disposto nas subseções._

### 3.4.1.Protótipo Inicial do Projeto usando o Simulador Wokwi (sprint 1)

_Preencha aqui o link para o protótipo inicial no Wokwi_

_Abaixo você deve registrar diversas situações de teste, indicando exemplos de leitura (entrada) e escrita (saída) apresentadas pelo seu sistema no simulador. Estes registros serão utilizados para testar seus componentes, portanto, descreva várias situações, incluindo não apenas casos de sucesso, mas também de possíveis falhas nas leituras de entradas e saídas. <br>
Siga as nomenclaturas e convenções já utilizadas anteriormente, e não se esqueça dos alinhamentos de negócios e experiência do usuário para pensar em situações representativas. Inclua figuras do simulador e descreva os testes realizados para ilustrar o funcionamento do protótipo simulado. A tabela a seguir serve como exemplo._

**CT#** | **Bloco** | **Componente de entrada** | **Leitura da entrada** | **Componente de saída** | **Leitura da saída** | **Descrição**
|----------|----------|----------|----------|----------|----------|----------|
|CT01|ex. medidor de umidade relativa do ar|ex. “sensor de umidade XPTO”| < 100 | ex. led amarelo | piscante em intervalo de 1s | quando a umidade está baixa, o led amarelo pisca

### 3.4.2. Protótipo Físico do Projeto (offline) (sprint 2)	

_Aqui você deve registrar diversas situações de teste, indicando exemplos de leitura (entrada) e escrita (saída) apresentadas pelo seu sistema físico. Estes registros serão utilizados para testar seus componentes, portanto, descreva várias situações, incluindo não apenas casos de sucesso, mas também de possíveis falhas nas leituras de entradas e saídas. <br>
Siga as nomenclaturas e convenções já utilizadas anteriormente, e não se esqueça dos alinhamentos de negócios e experiência do usuário para pensar em situações representativas. Inclua figuras do protótipo físico e descrições dos testes realizados para ilustrar o funcionamento do protótipo. Continue a numeração de CT a partir da tabela anterior. A tabela a seguir serve como exemplo._

**CT#** | **Descrição** | **Pré-condição** | **Procedimento de teste** | **Pós-condição/Resultado esperado** | **Observações** (opcional)
|----------|----------|----------|----------|----------|----------|
|CT11|ex. Verificação de conexão de rede bem-sucedida. | ex. O dispositivo está desligado.| ex. Ligue o dispositivo, aguarde alguns segundos e verifique se ele estabelece uma conexão bem-sucedida com a rede Wi-Fi. | ex. O LED verde indicador de conexão acende de forma contínua, sinalizando uma conexão bem-sucedida à rede. |

### 3.4.3. Protótipo do Projeto com MQTT e I2C (sprint 3)	

_Aqui você deve registrar diversas situações de uso de seu sistema como um todo, indicando exemplos de ação do usuário e resposta do sistema, apontando como o ambiente deverá estar configurado para receber a ação e produzir a resposta. Estes registros serão utilizados para testar seu sistema, portanto, descreva várias situações, incluindo não apenas casos de sucesso, mas também de falha nos comportamentos do sistema. <br>
Siga as nomenclaturas e convenções já utilizadas anteriormente, e não se esqueça dos alinhamentos de negócios e experiência do usuário para pensar em situações representativas. Inclua figuras do protótipo físico e dashboards, além de descrições dos testes realizados para ilustrar o funcionamento do protótipo. Continue a numeração de CT a partir da tabela anterior. A tabela a seguir serve como exemplo._

**CT#** | **Configuração do ambiente** | **Ação do usuário** | **Resposta esperada do sistema** 
|----------|----------|----------|----------|
|CT21|ex. precisa de um computador conectado na interface, dois ou mais dispositivos que simulem o posicionamento de um item X no espaço físico etc. | ex. usuário logado busca a localização do item X, que está ativo e operando normalmente | ex. interface do sistema acessa os dados da última localização registrada do item X e apresenta, constando local e horário de última atualização | 

### 3.4.4. Protótipo Físico do Projeto (online) (sprint 4)	

_Aqui você deve registrar diversas situações de uso de seu sistema como um todo, indicando exemplos de ação do usuário e resposta do sistema, apontando como o ambiente deverá estar configurado para receber a ação e produzir a resposta. Estes registros serão utilizados para testar seu sistema, portanto, descreva várias situações, incluindo não apenas casos de sucesso, mas também de falha nos comportamentos do sistema. <br>
**Desta vez, utilize diagramas de sequência UML para descrever os fluxos de teste do sistema.** <br>
Siga as nomenclaturas e convenções já utilizadas anteriormente, e não se esqueça dos alinhamentos de negócios e experiência do usuário para pensar em situações representativas. Inclua figuras do protótipo físico e dashboards, além de descrições dos testes realizados para ilustrar o funcionamento do protótipo._

### 3.4.5. Protótipo Final do Projeto (sprint 5)	

_Registre as situações de uso do sistema revisadas utilizando a modelagem UML para descrever os fluxos de teste. <br>
Também inclua figuras da versão final do protótipo físico e dashboards, além de descrições dos testes realizados para ilustrar o funcionamento do protótipo._

## <a name="c4"></a>4. Conclusões e Recomendações

_Escreva, de forma resumida, sobre os principais resultados do seu projeto e faça recomendações formais ao seu parceiro de projeto em relação ao uso dessa solução. Você pode aproveitar este espaço para comentar sobre possíveis materiais extras._

## <a name="c5"></a>5. Referências

_Incluir as principais referências de seu projeto, para que seu parceiro possa consultar caso ele se interessar em aprofundar. Um exemplo de referência de livro e de site: <br>
LUCK, Heloisa. Liderança em gestão escolar. 4. ed. Petrópolis: Vozes, 2010. <br>
SOBRENOME, Nome. Título do livro: subtítulo do livro. Edição. Cidade de publicação: Nome da editora, Ano de publicação. <br>
Disponível em: https://adalove.inteli.edu.br/feed. Acesso em: 1 out. 2023 <br>
Disponível em: LINK DO SITE. Acesso em: Dia Mês Ano_
