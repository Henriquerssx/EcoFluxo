# Documentação IoTDoc - Módulo 4 - Inteli

## Grupo HydroVolt | Plataforma EcoFluxo

### Integrantes

- Ana Clara da Silva Silvestre
- Fabiana Dias de Souza
- Heitor de Camargo Goulart
- José Henrique Sant Ana Arruda
- Laiza Fernandes Guimarães
- Lorena Cordeiro Kopke
- Nathiele Laisa de Mello Gonçalves

<img src="../assets/inteli.png" alt="Logo Inteli">

## Sumário

- [1. Introdução](#c1)
  - [1.1. Objetivos](#11-objetivos)
  - [1.2. Proposta da solução](#12-proposta-da-solução)
  - [1.3. Justificativa](#13-justificativa)
- [2. Metodologia](#c2)
  - [2.1. Fundamentos e Estrutura da Metodologia RM-ODP](#21-fundamentos-e-estrutura-da-metodologia-rm-odp)
  - [2.2. Etapas de Especificação: As Cinco Visões do RM-ODP](#22-etapas-de-especificação-as-cinco-visões-do-rm-odp)
  - [2.3. Correspondências entre Visões, Rastreabilidade e Conformidade](#23-correspondências-entre-visões-rastreabilidade-e-conformidade)
- [3. Desenvolvimento e Resultados](#c3)
  - [3.1. Domínio de Fundamentos de Negócio](#31-domínio-de-fundamentos-de-negócio)
    - [3.1.1. Contexto da Indústria](#311-contexto-da-indústria)
    - [3.1.2. Análise SWOT](#312-análise-swot)
    - [3.1.3. Descrição da Solução a ser Desenvolvida](#313-descrição-da-solução-a-ser-desenvolvida)
    - [3.1.4. Value Proposition Canvas](#314-value-proposition-canvas)
    - [3.1.5. Matriz de Riscos](#315-matriz-de-riscos)
    - [3.1.6. Política de Privacidade de acordo com a LGPD](#316-política-de-privacidade-de-acordo-com-a-lgpd)
    - [3.1.7. Bill of Material (BOM)](#317-bill-of-material-bom)
    - [3.1.8. Business plan: viabilidade em budgets menores](#318-business-plan-viabilidade-em-budgets-menores)
  - [3.2. Domínio de Fundamentos de Experiência de Usuário](#32-domínio-de-fundamentos-de-experiência-de-usuário)
    - [3.2.1. Personas](#321-personas)
    - [3.2.2. Jornada do Usuário e Storyboard](#322-jornada-do-usuário-e-storyboard)
  - [3.3. Solução Técnica](#33-solução-técnica)
    - [3.3.1. Requisitos Funcionais](#331-requisitos-funcionais)
    - [3.3.2. Regras de Negócio](#332-regras-de-negócio)
    - [3.3.3. Requisitos Não Funcionais: 8 Eixos ISO/IEC 25010](#333-requisitos-não-funcionais-8-eixos-isoiec-25010)
    - [3.3.4. Matriz de Rastreabilidade (RTM)](#334-matriz-de-rastreabilidade-rtm)
    - [3.3.5. Arquitetura da Solução](#335-arquitetura-da-solução)
    - [3.3.6. Arquitetura do Protótipo](#336-arquitetura-do-protótipo)
    - [3.3.7. Arquitetura Refinada da Solução](#337-arquitetura-refinada-da-solução)
  - [3.4. Resultados](#34-resultados)
    - [3.4.1. Protótipo Inicial do Projeto usando o Simulador Wokwi](#341-protótipo-inicial-do-projeto-usando-o-simulador-wokwi)
    - [3.4.2. Protótipo Físico do Projeto (offline)](#342-protótipo-físico-do-projeto-offline)
    - [3.4.3. Protótipo do Projeto com MQTT e I2C](#343-protótipo-do-projeto-com-mqtt-e-i2c)
    - [3.4.4. Protótipo Físico do Projeto (online)](#344-protótipo-físico-do-projeto-online)
    - [3.4.5. Protótipo Final do Projeto](#345-protótipo-final-do-projeto)
- [4. Conclusões e Recomendações](#c4)
- [5. Referências](#c5)
- [6. Anexos](#c6)
  - [6.1. Análise experimental de Circuito RC](#61-análise-experimental-de-circuito-rc)

<br>

# <a name="c1"></a>1. Introdução

&nbsp;&nbsp;&nbsp;&nbsp;A Jones Lang LaSalle Incorporated (JLL) é uma corporação global de serviços imobiliários comerciais e gestão de investimentos, integrante do ranking Fortune 500 e com presença em mais de 80 países [<sup>1</sup>](#r1). No Brasil, a companhia atua no mercado imobiliário corporativo com sede em São Paulo e escritório no Rio de Janeiro [<sup>2</sup>](#r2). Sua principal área de atuação é a gestão integrada de propriedades e *facilities* (*Workplace Management*), e a empresa se posiciona no mercado pela inovação e pela sustentabilidade (ESG), com foco na eficiência de recursos e na descarbonização do ambiente construído [<sup>1</sup>](#r1).

&nbsp;&nbsp;&nbsp;&nbsp;Na gestão predial, o acompanhamento dos equipamentos críticos e do consumo de água e energia ainda é feito, na maioria dos edifícios, de forma manual e descentralizada. As rotinas de manutenção apoiam-se em cronogramas preventivos estáticos e recomendações genéricas de fabricantes, sem considerar como cada equipamento está operando. Isso gera manutenções preventivas desnecessárias, falhas operacionais inesperadas e demora para identificar anomalias, vazamentos e desperdícios de recursos [<sup>1</sup>](#r1).

&nbsp;&nbsp;&nbsp;&nbsp;As falhas imprevistas e os reparos corretivos emergenciais elevam os custos operacionais suportados por seus clientes corporativos, além de aumentarem o risco de paralisações que afetam diretamente as atividades de trabalho. Para a JLL, os registros fragmentados dificultam a avaliação comparativa de desempenho (*benchmarking*) entre os edifícios gerenciados e prejudicam a comprovação de conformidade com critérios de certificações sustentáveis, como o LEED (*Leadership in Energy and Environmental Design*), o que reduz a competitividade dos seus serviços [<sup>1</sup>](#r1).

## 1.1. Objetivos

### Objetivo Geral

&nbsp;&nbsp;&nbsp;&nbsp;O objetivo geral da JLL é aprimorar a eficiência da gestão predial oferecida aos seus clientes corporativos, reduzindo os custos operacionais por eles suportados, minimizando falhas e interrupções em equipamentos essenciais, otimizando o consumo de água e energia elétrica e avançando nas metas de sustentabilidade em todo o portfólio gerenciado.

### Objetivos Específicos

&nbsp;&nbsp;&nbsp;&nbsp;Os objetivos específicos são:

- **Reduzir custos de manutenção para os clientes:** Diminuir gastos com preventivas desnecessárias e corretivas emergenciais;
- **Aumentar a confiabilidade e a continuidade operacional:** Reduzir interrupções imprevistas nos equipamentos essenciais dos clientes;
- **Otimizar o consumo de utilidades e prevenir desperdícios:** Identificar cedo desperdícios e vazamentos de água e energia;
- **Aprimorar o acompanhamento e a avaliação de desempenho (*benchmarking*):** Padronizar a comparação de desempenho entre edifícios, facilitando a conformidade com critérios de certificações sustentáveis (como o LEED) e diretrizes ESG;
- **Qualificar a tomada de decisão:** Dar às equipes de *facilities* informações confiáveis sobre o consumo e o estado dos equipamentos;
- **Promover a expansão das operações com qualidade e escalabilidade:** Levar o serviço a novos ativos, regiões e contratos com a mesma eficiência.

## 1.2. Proposta da solução

&nbsp;&nbsp;&nbsp;&nbsp;A solução proposta, chamada EcoFluxo, é uma plataforma de Internet das Coisas (IoT) voltada à gestão integrada de *facilities* prediais no portfólio corporativo gerenciado pela JLL. Ela reúne, em um só lugar, o monitoramento contínuo dos equipamentos críticos, o acompanhamento do consumo de utilidades (água e energia elétrica) e os indicadores de sustentabilidade [<sup>1</sup>](#r1).

&nbsp;&nbsp;&nbsp;&nbsp;A plataforma automatiza a captura contínua de parâmetros operacionais e de consumo nos edifícios. Com esses dados, a manutenção deixa de seguir só o calendário e passa a se basear na condição dos equipamentos, primeiro passo para a manutenção preditiva: anomalias de funcionamento, sinais de desgaste ou consumo atípico são identificados cedo [<sup>1</sup>](#r1). Isso atende aos objetivos da seção 1.1, reduzindo paradas operacionais não planejadas e despesas com intervenções corretivas emergenciais e prevenindo desperdícios hídricos e energéticos.

&nbsp;&nbsp;&nbsp;&nbsp;A proposta é modular e escalável, o que permite sua implantação progressiva de acordo com os diferentes níveis de maturidade tecnológica dos clientes corporativos atendidos pela JLL. A solução tem uma visão para cada público: técnicos de manutenção, que recebem os alertas de falha; coordenadores de *facilities*, que acompanham o desempenho de cada edifício; e consultores de sustentabilidade, que comparam os edifícios do portfólio (*benchmarking*) e preparam relatórios para certificações como o LEED [<sup>1</sup>](#r1).

## 1.3. Justificativa

&nbsp;&nbsp;&nbsp;&nbsp;A gestão eficiente dos edifícios é estratégica para a sustentabilidade, a reputação e a competitividade das operações da JLL. Em edifícios de grande porte, paradas imprevistas em equipamentos essenciais interrompem as atividades dos ocupantes e geram custos altos com reparos emergenciais [<sup>1</sup>](#r1). Além disso, sem medição contínua de água e energia, os desperdícios passam despercebidos e fica difícil comprovar as metas ambientais exigidas por clientes e investidores.

&nbsp;&nbsp;&nbsp;&nbsp;A solução traz benefícios em três dimensões [<sup>1</sup>](#r1):

- **Operacional:** troca a manutenção reativa pela baseada na condição dos equipamentos, aumentando a confiabilidade dos equipamentos e dando às equipes de *facilities* informação a tempo de decidir;
- **Financeiro:** pode reduzir custos com menos falhas críticas, menos preventivas redundantes e menos desperdícios e vazamentos;
- **Ambiental:** apoia as metas ESG e certificações como o LEED, com uso eficiente da água e menor pegada de carbono, em alinhamento aos Objetivos de Desenvolvimento Sustentável da ONU (ODS 6, 7, 11, 12 e 13) [<sup>60</sup>](#r60).

&nbsp;&nbsp;&nbsp;&nbsp;A solução se diferencia por automatizar a coleta de dados e emitir alertas antes das falhas, e por reunir manutenção, consumo e sustentabilidade em uma única plataforma, enquanto o mercado usa ferramentas separadas de vários fornecedores. Essa integração também diminui a dependência da JLL em relação a plataformas de terceiros e fortalece sua diferenciação no setor [<sup>1</sup>](#r1).

&nbsp;&nbsp;&nbsp;&nbsp;Os ganhos de eficiência e as economias são benefícios esperados a partir do diagnóstico da JLL e só poderão ser medidos depois da implantação em edifícios reais (seção 3.1.3.5).

# <a name="c2"></a>2. Metodologia

&nbsp;&nbsp;&nbsp;&nbsp;O desenvolvimento de sistemas distribuídos abertos e heterogêneos, categoria na qual se enquadram as plataformas baseadas em Internet das Coisas (IoT), por integrarem dispositivos de borda com recursos limitados, redes de comunicação sujeitas a intermitências e serviços de armazenamento e processamento em nuvem, demanda abordagens metodológicas capazes de organizar decisões técnicas e organizacionais em diferentes níveis de abstração. Para estruturar a concepção, a especificação e a evolução desse tipo de arquitetura sem acoplar precocemente o domínio do problema a uma tecnologia específica, adota-se como referência metodológica o **RM-ODP (*Reference Model of Open Distributed Processing*)**, normatizado pela série de padrões internacionais **ISO/IEC 10746** (equivalente às Recomendações ITU-T X.901 a X.904) [<sup>40</sup>](#r40), [<sup>41</sup>](#r41), [<sup>42</sup>](#r42), [<sup>43</sup>](#r43).

## 2.1. Fundamentos e Estrutura da Metodologia RM-ODP

&nbsp;&nbsp;&nbsp;&nbsp;O RM-ODP estabelece um modelo de referência padronizado para a especificação de sistemas distribuídos que precisam operar de forma aberta, interoperável, portável e escalável entre componentes heterogêneos [<sup>40</sup>](#r40), [<sup>44</sup>](#r44). Em vez de impor um ciclo de vida rígido ou uma notação gráfica única, a metodologia fundamenta-se na orientação a objetos e no princípio da **separação de interesses (*separation of concerns*)**, dividindo a complexidade de um sistema distribuído em perspectivas complementares que permitem analisar, de maneira independente, porém coerente, os propósitos de negócio, a semântica dos dados, a decomposição lógica, a infraestrutura de distribuição e as escolhas tecnológicas [<sup>42</sup>](#r42), [<sup>45</sup>](#r45).

&nbsp;&nbsp;&nbsp;&nbsp;A norma **ISO/IEC 10746** organiza o arcabouço teórico e metodológico do RM-ODP em quatro partes complementares, das quais as Partes 1 a 3 concentram o modelo conceitual e a estrutura de visões adotados como referência prática na especificação arquitetural, enquanto a Parte 4 provê o embasamento formal de sua semântica:

- **Parte 1: Visão Geral (*Overview*, ISO/IEC 10746-1):** apresenta a motivação do modelo, os conceitos introdutórios de processamento distribuído aberto e o guia de utilização das demais partes da norma [<sup>40</sup>](#r40);
- **Parte 2: Fundamentos (*Foundations*, ISO/IEC 10746-2):** define o vocabulário analítico e os conceitos básicos de modelagem orientados a objetos (como objeto, interface, ação, interação, estado, tipo, classe, contrato e domínio), além das regras conceituais para avaliação de conformidade [<sup>41</sup>](#r41);
- **Parte 3: Arquitetura (*Architecture*, ISO/IEC 10746-3):** estabelece o núcleo metodológico da especificação arquitetural por meio das **cinco visões (*viewpoints*)**, de suas respectivas linguagens de especificação, das regras de correspondência entre visões, das funções ODP e das transparências de distribuição [<sup>42</sup>](#r42);
- **Parte 4: Semântica Arquitetural (*Architectural Semantics*, ISO/IEC 10746-4):** atua como base teórica e formal da norma ao expressar os conceitos de modelagem definidos nas Partes 2 e 3 por meio de técnicas de descrição formal (*Formal Description Techniques*, FDTs), conferindo rigor e ausência de ambiguidade à semântica das especificações, ainda que sua formalização matemática não precise ser aplicada diretamente em modelagens não formais [<sup>43</sup>](#r43).

&nbsp;&nbsp;&nbsp;&nbsp;Segundo Putman [<sup>44</sup>](#r44) e Linington *et al.* [<sup>45</sup>](#r45), o emprego do RM-ODP como metodologia de engenharia de sistemas consiste em conduzir a análise e o projeto ao longo de cinco etapas conceituais, denominadas **visões (*viewpoints*)**, mantendo explicitação formal das correspondências entre elas. Embora a exposição lógica parta dos objetivos organizacionais até a seleção de artefatos tecnológicos, as etapas podem ser refinadas de forma iterativa e incremental, assegurando que alterações em requisitos de negócio ou em restrições físicas sejam propagadas de maneira rastreável por toda a arquitetura [<sup>44</sup>](#r44), [<sup>45</sup>](#r45).

## 2.2. Etapas de Especificação: As Cinco Visões do RM-ODP

&nbsp;&nbsp;&nbsp;&nbsp;Cada visão do RM-ODP constitui uma abstração parcial quanto ao recorte de interesses, porém completa para todo o sistema sob essa perspectiva, dispondo de uma linguagem própria (*viewpoint language*) voltada aos interesses de determinados grupos de partes interessadas (*stakeholders*) [<sup>42</sup>](#r42), [<sup>45</sup>](#r45). A seguir são enunciadas as cinco etapas metodológicas e seus respectivos propósitos.

### 2.2.1. Visão Empresarial (*Enterprise Viewpoint*)

&nbsp;&nbsp;&nbsp;&nbsp;A **Visão Empresarial** concentra-se no contexto organizacional e de negócio no qual o sistema está inserido, respondendo *por que* o sistema existe, *para quem* ele gera valor e *quais políticas* governam sua operação [<sup>42</sup>](#r42), [<sup>44</sup>](#r44). Sua linguagem de especificação modela **comunidades** (conjuntos de entidades reunidas para atingir um objetivo comum), **papéis** desempenhados por atores humanos, unidades organizacionais e sistemas ou dispositivos, processos de negócio, contratos de serviço e políticas expressas em termos de **obrigações**, **permissões** e **proibições** [<sup>41</sup>](#r41), [<sup>42</sup>](#r42).

&nbsp;&nbsp;&nbsp;&nbsp;**Propósito metodológico:** delimitar o escopo do problema, explicitar os objetivos estratégicos e operacionais das partes interessadas, mapear fluxos de trabalho e regras de negócio e estabelecer os critérios de sucesso e restrições regulatórias ou contratuais que orientarão todas as decisões técnicas subsequentes [<sup>44</sup>](#r44), [<sup>45</sup>](#r45).

### 2.2.2. Visão de Informação (*Information Viewpoint*)

&nbsp;&nbsp;&nbsp;&nbsp;A **Visão de Informação** trata da semântica dos dados e das regras de processamento informacional do sistema, respondendo *o que* o sistema precisa representar, validar e preservar ao longo do tempo, de forma totalmente independente da tecnologia de armazenamento ou da distribuição física [<sup>42</sup>](#r42), [<sup>44</sup>](#r44). Para isso, modela **objetos de informação** e seus relacionamentos por meio de três categorias de esquemas [<sup>42</sup>](#r42), [<sup>45</sup>](#r45):

- **Esquemas invariantes (*invariant schemata*):** regras e predicados que devem permanecer sempre verdadeiros no domínio, como restrições de integridade e limites físicos válidos;
- **Esquemas estáticos (*static schemata*):** fotografia da estrutura e do estado válido da informação em determinado instante;
- **Esquemas dinâmicos (*dynamic schemata*):** regras que definem as transições de estado admissíveis e os eventos capazes de alterar a informação ao longo do ciclo de vida dos dados.

&nbsp;&nbsp;&nbsp;&nbsp;**Propósito metodológico:** construir um entendimento comum e livre de ambiguidades sobre as entidades informacionais, os dicionários de dados, os fluxos de informação, as políticas de qualidade, retenção e privacidade, bem como as condições sob as quais os registros permanecem íntegros e consistentes [<sup>42</sup>](#r42), [<sup>45</sup>](#r45).

### 2.2.3. Visão Computacional (*Computational Viewpoint*)

&nbsp;&nbsp;&nbsp;&nbsp;A **Visão Computacional** realiza a decomposição funcional lógica do sistema em componentes distribuíveis, respondendo *como* as funcionalidades se organizam e interagem sem ainda definir em quais máquinas físicas serão executadas ou quais protocolos específicos transportarão os dados [<sup>42</sup>](#r42), [<sup>44</sup>](#r44). Nessa etapa, o sistema é especificado como um conjunto de **objetos computacionais** encapsulados que interagem exclusivamente por meio de **interfaces tipadas**, classificadas em interfaces operacionais (requisição e resposta), de fluxo (*stream*, troca contínua de dados) e de sinal (*signal*, notificações atômicas de eventos), mediante contratos de ligação lógica (*binding*) [<sup>42</sup>](#r42), [<sup>45</sup>](#r45).

&nbsp;&nbsp;&nbsp;&nbsp;**Propósito metodológico:** modularizar o comportamento funcional do sistema, definir contratos de serviço e de comunicação entre módulos produtores e consumidores, e assegurar que a lógica da aplicação permaneça portável e desacoplada da infraestrutura subjacente [<sup>44</sup>](#r44), [<sup>45</sup>](#r45).

### 2.2.4. Visão de Engenharia (*Engineering Viewpoint*)

&nbsp;&nbsp;&nbsp;&nbsp;A **Visão de Engenharia** especifica os mecanismos e a infraestrutura necessários para suportar a execução distribuída dos objetos computacionais definidos na etapa anterior, respondendo *onde* os componentes residem e *como* a comunicação distribuída é gerenciada diante de restrições reais de rede, concorrência e falhas [<sup>42</sup>](#r42), [<sup>44</sup>](#r44). Sua linguagem organiza o ambiente distribuído em **nós** (recursos computacionais físicos ou virtuais), **cápsulas** (espaços de endereçamento), **agrupamentos (*clusters*)** e **objetos básicos de engenharia (*basic engineering objects*, BEOs)** interligados por **canais de comunicação** compostos por *stubs*, *binders*, objetos de protocolo e interceptadores [<sup>42</sup>](#r42), [<sup>45</sup>](#r45).

&nbsp;&nbsp;&nbsp;&nbsp;Um conceito central dessa visão é o conjunto de **transparências de distribuição**, que abstraem complexidades operacionais da rede para a lógica da aplicação: transparência de **acesso**, **localização**, **migração**, **realocação**, **replicação**, **persistência**, **falha** e **transação** [<sup>40</sup>](#r40), [<sup>42</sup>](#r42).

&nbsp;&nbsp;&nbsp;&nbsp;**Propósito metodológico:** projetar a topologia de implantação distribuída (borda, rede e servidor/nuvem), especificar estratégias de sincronização, armazenamento temporário, tolerância a falhas, segurança de canal e desempenho, e traduzir requisitos não funcionais de qualidade de serviço em mecanismos arquiteturais concretos [<sup>44</sup>](#r44), [<sup>45</sup>](#r45).

### 2.2.5. Visão Tecnológica (*Technology Viewpoint*)

&nbsp;&nbsp;&nbsp;&nbsp;A **Visão Tecnológica** materializa as especificações anteriores por meio da seleção de padrões, produtos comerciais ou livres, plataformas de hardware, sistemas operacionais, linguagens de programação, protocolos de rede e ferramentas de software, respondendo *com quais* artefatos concretos o sistema será construído e implantado [<sup>42</sup>](#r42), [<sup>44</sup>](#r44). Além de relacionar **objetos tecnológicos** e padrões implementáveis (*implementable standards*), a etapa seleciona os **pontos de referência de conformidade** presentes na especificação arquitetural (programáticos, perceptuais, de intercâmbio e de interoperabilidade) nos quais o comportamento do sistema implementado poderá ser observado e auditado [<sup>41</sup>](#r41), [<sup>42</sup>](#r42).

&nbsp;&nbsp;&nbsp;&nbsp;**Propósito metodológico:** vincular o desenho arquitetural às restrições reais de custo, disponibilidade, compatibilidade elétrica/lógica e manutenibilidade das tecnologias escolhidas, além de fornecer a base objetiva para a realização de testes de conformidade e verificação técnica da solução implementada [<sup>42</sup>](#r42), [<sup>45</sup>](#r45).

## 2.3. Correspondências entre Visões, Rastreabilidade e Conformidade

&nbsp;&nbsp;&nbsp;&nbsp;Embora cada uma das cinco visões possa ser analisada de forma autônoma por especialistas distintos, a metodologia RM-ODP exige a definição explícita de **correspondências (*correspondences*)** entre elementos de visões diferentes, de modo a demonstrar que as especificações permanecem consistentes entre si [<sup>42</sup>](#r42), [<sup>45</sup>](#r45). Por meio dessas correspondências, assegura-se que políticas e papéis da Visão Empresarial sejam preservados nas regras da Visão de Informação, implementados pelas interfaces da Visão Computacional, sustentados pelos canais e transparências da Visão de Engenharia e concretizados pelos componentes da Visão Tecnológica [<sup>44</sup>](#r44), [<sup>45</sup>](#r45).

&nbsp;&nbsp;&nbsp;&nbsp;Associada às declarações de correspondência, a metodologia incorpora o **processo de verificação de conformidade (*conformance testing*)**, fundamentado nos pontos de referência definidos na Visão Tecnológica e nos conceitos formais da Parte 2 da norma [<sup>41</sup>](#r41), [<sup>42</sup>](#r42). Em projetos iterativos de sistemas distribuídos e IoT, essa articulação metodológica possibilita confrontar continuamente os protótipos desenvolvidos com os requisitos funcionais, os atributos de qualidade e as regras de negócio estabelecidas, garantindo integridade arquitetural ao longo de todo o ciclo de desenvolvimento [<sup>44</sup>](#r44), [<sup>45</sup>](#r45).

# <a name="c3"></a>3. Desenvolvimento e Resultados

## 3.1. Domínio de Fundamentos de Negócio

### 3.1.1. Contexto da Indústria

&nbsp;&nbsp;&nbsp;&nbsp;A JLL atua no setor de serviços imobiliários comerciais (*Commercial Real Estate Services*), com foco no segmento de gestão integrada de propriedades e *facilities* (*Integrated Facilities Management*) para clientes corporativos. É um setor global, cada vez mais dependente de dados e tecnologia, no qual poucas multinacionais disputam os grandes contratos.

&nbsp;&nbsp;&nbsp;&nbsp;**Concorrência.** O mercado é liderado por poucas consultorias globais, todas com operação no Brasil. A **CBRE Group**, maior empresa do setor, faturou US$ 40,6 bilhões em 2025, US$ 23,2 bilhões deles em gestão de *facilities* e propriedades, segmento que cresceu 14,9% puxado por *data centers* [<sup>3</sup>](#r3). A **Cushman & Wakefield** faturou US$ 10,3 bilhões (alta de 9%), US$ 3,6 bilhões deles em serviços de *facilities* [<sup>4</sup>](#r4). Já a **Colliers** faturou US$ 5,6 bilhões (alta de 15%) e se diferencia por combinar serviços imobiliários, engenharia e gestão de investimentos [<sup>5</sup>](#r5). A JLL é a segunda maior, com US$ 26,1 bilhões em 2025 [<sup>6</sup>](#r6), e compete pela escala do *Workplace Management*: 264 mil *sites* e 53 mil profissionais de *facilities* [<sup>1</sup>](#r1).

&nbsp;&nbsp;&nbsp;&nbsp;**Modelo de negócio.** O setor é B2B e tem dois tipos de receita. A **transacional** vem de comissões sobre locação, compra e venda de imóveis e depende dos ciclos econômicos e dos juros. A **recorrente** vem de contratos plurianuais em que a empresa administra equipes, fornecedores e manutenção dos edifícios do cliente em troca de taxas, em geral ligadas a acordos de nível de serviço (SLAs) e metas de desempenho. Na JLL, essa receita recorrente é predominante: o segmento *Real Estate Management Services*, que inclui o *Workplace Management*, gerou US$ 20,0 bilhões dos US$ 26,1 bilhões faturados em 2025, crescendo 11% no ano [<sup>6</sup>](#r6). Como poucos fornecedores de escala parecida disputam os contratos, ganha quem consegue mostrar resultados mensuráveis ao cliente, como redução de custos, disponibilidade dos equipamentos e economia de água e energia.

&nbsp;&nbsp;&nbsp;&nbsp;**Tendências.** Três tendências principais orientam a evolução do setor. A primeira é a **digitalização da operação predial com IoT e inteligência artificial**: segundo pesquisa da JLL com mais de 1.500 executivos, 90% das empresas já testam IA, mas só 5% atingiram todos os objetivos, e a qualidade dos dados é a principal barreira [<sup>7</sup>](#r7). A segunda é a **descarbonização e a pressão por critérios ESG**: o setor de edificações e construção responde por 32% do consumo global de energia e 34% das emissões globais de CO₂ [<sup>8</sup>](#r8); por isso, clientes e investidores cobram medição contínua e comprovação de metas, com indicadores como o EUI (*Energy Use Intensity*) e o WUI (*Water Use Intensity*) [<sup>1</sup>](#r1). A terceira é a **troca da manutenção preventiva pela preditiva e a especialização** em nichos críticos, como *data centers* e engenharia [<sup>3</sup>](#r3) e [<sup>5</sup>](#r5). As três apontam para o que este projeto propõe: dados confiáveis de operação e consumo para a gestão preditiva e as metas de sustentabilidade.

#### 3.1.1.1. Análise das 5 Forças de Porter

&nbsp;&nbsp;&nbsp;&nbsp;Para entender o ambiente competitivo em que a JLL está inserida, a equipe aplicou o modelo das Cinco Forças de Porter. Segundo Porter [<sup>9</sup>](#r9), a rentabilidade de um setor não depende apenas da disputa entre concorrentes diretos, mas também do poder de barganha de clientes e fornecedores, da ameaça de novos entrantes e da ameaça de produtos ou serviços substitutos. A análise considera o segmento de gestão integrada de *facilities*, usa dados públicos e informações da reunião com a JLL, classifica cada força como baixa, média ou alta e indica como a plataforma pode ajudar em cada uma. A Figura 1 resume a análise.

<div align="center">
<sub>Figura 1 – Análise das 5 Forças de Porter da JLL</sub><br>
<img src="../assets/negocios/5-forcas-porter.png" alt="Diagrama da análise das 5 Forças de Porter aplicada à JLL" width="100%"><br>
<sup>Fonte: elaborado pelos autores (2026).</sup>
</div>

&nbsp;&nbsp;&nbsp;&nbsp;Em resumo, a rivalidade e o poder dos clientes são altos. A escala da JLL, as barreiras de entrada e o custo de internalizar a gestão predial protegem sua posição, mas a dependência de parceiros de tecnologia e o surgimento de novas empresas focadas nos dados dos edifícios são pontos de atenção. Uma plataforma própria responde a várias dessas forças ao mesmo tempo.

&nbsp;&nbsp;&nbsp;&nbsp;**Rivalidade entre concorrentes (alta).** A JLL disputa os mesmos clientes com CBRE, Cushman & Wakefield e Colliers, que oferecem serviços muito parecidos. Por isso, na hora de fechar ou renovar um contrato, o preço e o custo final para o cliente pesam bastante. A JLL se destaca pela escala e pelas startups parceiras, que cobram menos que os grandes fabricantes. Além disso, os próprios contratos exigem que a JLL apresente pelo menos uma iniciativa de inovação aos clientes, o que leva a disputa também para o campo da tecnologia. Uma plataforma própria reforça essa vantagem, porque permite levar o monitoramento a clientes grandes e pequenos com um custo mais acessível e comprovar os ganhos ao cliente.

&nbsp;&nbsp;&nbsp;&nbsp;**Ameaça de novos entrantes (média).** Entrar nesse mercado exige escala, presença em várias regiões, equipes numerosas e relacionamento de longo prazo com os clientes, o que protege a JLL de novos concorrentes com o mesmo pacote de serviços. O risco maior vem de empresas de tecnologia que entram por partes específicas da operação, como monitoramento de consumo, automação e manutenção preditiva. Essas empresas não substituem a JLL na gestão completa dos edifícios, mas podem capturar parte do valor gerado pelos dados de operação. Ter uma solução própria de monitoramento reduz esse espaço e mantém com a JLL o controle sobre as informações dos clientes.

&nbsp;&nbsp;&nbsp;&nbsp;**Poder de barganha dos fornecedores (médio).** De um lado, a JLL tem muitas opções de mão de obra técnica e de empresas subcontratadas de manutenção, limpeza e serviços prediais, o que limita o poder desses fornecedores. De outro, ela depende de parceiros de tecnologia para oferecer o monitoramento IoT aos clientes [<sup>1</sup>](#r1). Para manter o custo baixo, a JLL dá preferência a startups, já que revender equipamentos de grandes fabricantes pode sair duas ou três vezes mais caro para o cliente depois de somadas as taxas e a margem da operação. A empresa mantém uma base de startups parceiras e troca de fornecedor quando um deles deixa de atender ao que o cliente precisa, o que reduz o poder de cada parceiro. Mesmo assim, essa relação tem riscos: uma startup que cresceu atendendo clientes da JLL passou a cobrar, na renovação do contrato, um valor que já não compensava, e alguns parceiros não liberam acesso aos dados por API, o que impede cruzar essas informações com outros sistemas, como o controle de acesso. Por ser própria e modular, a plataforma deste projeto diminui essa dependência e evita que a JLL fique presa a um fornecedor no futuro.

&nbsp;&nbsp;&nbsp;&nbsp;**Poder de barganha dos clientes (alto).** Os clientes são grandes empresas, com contratos longos e de alto valor, que negociam preço, exigem SLAs e metas de desempenho e comparam fornecedores com facilidade. Há casos em que o mesmo cliente divide seu portfólio entre duas prestadoras, cada uma responsável por uma região do país, e avalia uma em relação à outra. O que mais pesa para eles é o risco de parar a operação: uma falha no ar-condicionado de um galpão logístico ou de um *data center*, por exemplo, pode interromper o trabalho e gerar prejuízo em pouco tempo. Clientes e investidores também cobram redução de custos e comprovação de metas ambientais, como as exigidas pela certificação LEED [<sup>1</sup>](#r1). Por outro lado, trocar de prestador envolve custos e riscos de transição, o que dá alguma estabilidade aos contratos em andamento. Nesse cenário, mostrar com dados a economia gerada e as falhas evitadas fortalece a JLL na hora de negociar e de renovar contratos.

&nbsp;&nbsp;&nbsp;&nbsp;**Ameaça de produtos substitutos (média).** O principal substituto dos serviços da JLL é o próprio cliente cuidar da gestão de seus prédios com uma equipe interna (*in-house*) ou contratar cada serviço diretamente com fornecedores especializados, sem uma gestora integrada. O cliente também pode comprar sistemas de monitoramento direto dos fabricantes ou de startups. Ainda assim, internalizar a gestão exige formar equipes especializadas, administrar vários fornecedores e montar relatórios de consumo e de sustentabilidade, algo caro e difícil de fazer sem a escala da JLL. A solução reforça esse diferencial ao reunir manutenção, consumo e sustentabilidade em um só lugar.

### 3.1.2. Análise SWOT

&nbsp;&nbsp;&nbsp;&nbsp;A análise SWOT organiza, em quatro quadrantes, os fatores que influenciam a atuação de uma empresa. Forças (*Strengths*) e fraquezas (*Weaknesses*) são aspectos internos, que dependem da própria JLL. Oportunidades (*Opportunities*) e ameaças (*Threats*) são aspectos externos, que vêm do mercado, dos clientes e dos concorrentes. A análise usa os dados das seções 3.1.1 e 3.1.1.1 e da reunião de *kickoff* com a JLL. A Figura 2 apresenta a matriz.

<div align="center">
<sub>Figura 2 – Análise SWOT da JLL</sub><br>
<img src="../assets/negocios/analise-swot.png" alt="Matriz SWOT da JLL no contexto de gestão predial e facilities" width="100%"><br>
<sup>Fonte: elaborado pelos autores (2026).</sup>
</div>

&nbsp;&nbsp;&nbsp;&nbsp;**Forças.** A principal força da JLL é a escala. A empresa teve a segunda maior receita entre as consultorias do setor em 2025, e a maior parte dela veio de contratos de gestão predial (seção 3.1.1) [<sup>6</sup>](#r6). Essa receita é recorrente e dá estabilidade ao negócio. A operação de *Workplace Management* gerencia 264 mil *sites* com 53 mil profissionais de *facilities* e 20 mil especialistas em engenharia e tecnologia [<sup>1</sup>](#r1). A JLL também mantém uma base de startups parceiras, que permite levar tecnologia aos clientes a um custo menor do que o dos grandes fabricantes.

&nbsp;&nbsp;&nbsp;&nbsp;**Fraquezas.** Na maioria dos edifícios gerenciados, o consumo de água e energia ainda é apurado de forma manual e descentralizada, e a manutenção segue cronogramas fixos, sem considerar a condição real dos equipamentos [<sup>1</sup>](#r1). O monitoramento IoT existe em poucos projetos e depende de parceiros terceiros, alguns dos quais não liberam acesso aos dados por API. Com os dados fragmentados, fica difícil comparar o desempenho entre edifícios e comprovar metas ambientais, como as exigidas pelo LEED.

&nbsp;&nbsp;&nbsp;&nbsp;**Oportunidades.** O setor passa por uma digitalização com IoT e inteligência artificial, em que a qualidade dos dados é a principal barreira [<sup>7</sup>](#r7), e clientes e investidores cobram cada vez mais metas ESG e certificações como o LEED [<sup>8</sup>](#r8). Há ainda a transição da manutenção preventiva para a preditiva, o crescimento de nichos críticos, como *data centers* [<sup>3</sup>](#r3), e uma grande base de clientes que ainda não tem monitoramento.

&nbsp;&nbsp;&nbsp;&nbsp;**Ameaças.** Como mostra a análise de Porter (seção 3.1.1.1), a rivalidade é alta: CBRE, Cushman & Wakefield e Colliers oferecem serviços parecidos e disputam os mesmos clientes [<sup>3</sup>](#r3), [<sup>4</sup>](#r4), [<sup>5</sup>](#r5). Os clientes têm alto poder de negociação. Startups de tecnologia entram por partes da operação, como monitoramento e manutenção preditiva, e podem capturar o valor dos dados dos edifícios. Já os parceiros de tecnologia podem aumentar preços na renovação ou restringir o acesso aos dados, como já aconteceu com a JLL.

&nbsp;&nbsp;&nbsp;&nbsp;Em resumo, a JLL tem escala e contratos estáveis, mas ainda depende de processos manuais e de parceiros para monitorar os edifícios. A plataforma proposta aproveita a escala da JLL e a demanda por manutenção preditiva e por ESG para reduzir a dependência de fornecedores e comprovar os resultados aos clientes.

### 3.1.3. Descrição da Solução a ser Desenvolvida

#### 3.1.3.1. Qual é o problema a ser resolvido

&nbsp;&nbsp;&nbsp;&nbsp;Na maioria dos edifícios gerenciados pela JLL, o acompanhamento dos equipamentos críticos e do consumo de água e energia ainda depende de anotações manuais e planilhas separadas [<sup>1</sup>](#r1). Como descrito na Introdução, as manutenções seguem cronogramas fixos, sem considerar o estado real de cada equipamento.

&nbsp;&nbsp;&nbsp;&nbsp;Esse modelo pesa tanto para os clientes quanto para a própria JLL. Para o cliente, uma falha em um equipamento crítico pode parar a operação e gerar prejuízo em pouco tempo, além do custo dos reparos emergenciais. Para a JLL, os dados fragmentados dificultam comparar o desempenho entre edifícios e comprovar as metas exigidas pelas certificações ambientais, justamente os resultados que os clientes cobram na hora de negociar e renovar contratos.

&nbsp;&nbsp;&nbsp;&nbsp;Há ainda um problema de dependência. Hoje, a JLL oferece monitoramentos por meio de parceiros terceiros, em um número pequeno de projetos [<sup>1</sup>](#r1). Segundo a própria JLL, essa relação já trouxe aumento de preço na renovação e falta de acesso aos dados por API, e comprar a solução de grandes fabricantes sai mais caro para o cliente (seção 3.1.1.1).

#### 3.1.3.2. Qual a solução proposta (visão de negócios)

&nbsp;&nbsp;&nbsp;&nbsp;A solução é a EcoFluxo, uma plataforma própria de Internet das Coisas (IoT) para a gestão predial, que integra o monitoramento dos equipamentos críticos, o consumo de água e energia e os indicadores de sustentabilidade dos edifícios gerenciados pela JLL. Sensores instalados nos sistemas de climatização (HVAC), *chillers*, bombas e quadros elétricos medem continuamente grandezas como temperatura, corrente elétrica, vibração e consumo, e enviam esses dados para a plataforma. A instalação é não invasiva, ou seja, não exige abrir ou perfurar os equipamentos, o que preserva a garantia dos fabricantes.

&nbsp;&nbsp;&nbsp;&nbsp;Com esses dados, a plataforma identifica cedo sinais de desgaste, funcionamento fora do normal ou consumo atípico e avisa a equipe responsável antes que o problema vire uma falha. Assim, a manutenção passa a considerar a condição real de cada equipamento. Os mesmos dados alimentam relatórios de consumo e de sustentabilidade padronizados, que permitem comparar o desempenho entre edifícios.

&nbsp;&nbsp;&nbsp;&nbsp;Por ser própria e modular, a plataforma pode ser implantada aos poucos, de acordo com o nível de maturidade tecnológica de cada cliente, e diminui a dependência da JLL em relação a fornecedores externos [<sup>1</sup>](#r1). Ela também foi pensada para conviver com os processos que a JLL já usa: gera alertas e uma ficha técnica para o atendimento, mas não substitui o sistema de chamados da empresa. Além disso, enquanto não houver tarifas de energia e água homologadas, o impacto dos desperdícios é apresentado em kWh e m³, e não em reais.

#### 3.1.3.3. Como a solução proposta deverá ser utilizada

&nbsp;&nbsp;&nbsp;&nbsp;A plataforma será usada por três perfis da operação de *facilities*, cada um com uma visão adequada à sua rotina, conforme as personas apresentadas na seção 3.2.1.

&nbsp;&nbsp;&nbsp;&nbsp;O **Técnico de Manutenção** usa a plataforma pelo celular, em campo. Ele recebe em tempo real uma fila de alertas com os equipamentos que apresentaram anomalia, confirma que viu o alerta, vai até o equipamento e registra o atendimento na ficha técnica gerada pela plataforma.

&nbsp;&nbsp;&nbsp;&nbsp;O **Coordenador de *Facilities*** acompanha, pelo computador, o estado dos equipamentos e o consumo de água e energia de cada edifício em painéis com os dados consolidados do dia anterior. Ele usa essas informações para priorizar alertas, planejar manutenções e distribuir as demandas entre os técnicos. Se um alerta ficar 30 minutos sem que o técnico confirme o recebimento, a plataforma o eleva para crítico e avisa o coordenador.

&nbsp;&nbsp;&nbsp;&nbsp;O **Consultor de Sustentabilidade** usa os indicadores de consumo de energia e água por colaborador e por metro quadrado para comparar o desempenho entre os edifícios do portfólio. Ele também exporta o histórico de dados em planilha para montar relatórios ESG e reunir evidências para certificações como o LEED.

#### 3.1.3.4. Quais os benefícios trazidos pela solução proposta

&nbsp;&nbsp;&nbsp;&nbsp;Os benefícios respondem aos problemas da seção 3.1.3.1 e se dividem nas três dimensões da seção 1.3, além de um ganho estratégico.

&nbsp;&nbsp;&nbsp;&nbsp;**Operacional.** Com o monitoramento contínuo e os alertas precoces, a equipe identifica anomalias antes que elas virem falhas e reduz o risco de parada dos equipamentos críticos, que é a principal preocupação dos clientes.

&nbsp;&nbsp;&nbsp;&nbsp;**Financeiro.** Menos manutenções corretivas emergenciais, menos preventivas feitas antes da hora e a detecção mais rápida de vazamentos e desperdícios de água e energia reduzem o custo operacional pago pelo cliente.

&nbsp;&nbsp;&nbsp;&nbsp;**Ambiental.** A medição contínua e padronizada do consumo facilita comparar edifícios, acompanhar metas de redução de consumo e comprovar os requisitos de certificações como o LEED.

&nbsp;&nbsp;&nbsp;&nbsp;**Estratégico.** Ter uma plataforma própria reduz a dependência da JLL em relação a startups e fabricantes, mantém com a empresa o controle sobre os dados dos clientes e permite levar o monitoramento a mais clientes com um custo menor. Com dados sobre a economia gerada e as falhas evitadas, a JLL ganha argumentos comerciais em um mercado disputado.

&nbsp;&nbsp;&nbsp;&nbsp;Esses benefícios ainda são esperados e serão medidos conforme a seção 3.1.3.5.

#### 3.1.3.5. Qual será o critério de sucesso e qual medida será utilizada para o avaliar

&nbsp;&nbsp;&nbsp;&nbsp;Os critérios de sucesso partem dos quatro resultados que o TAPI espera do MVP: monitorar em tempo real o estado dos ativos, consolidar o consumo de água e energia em painéis, gerar notificações automáticas para técnicos e gestores e comparar o consumo entre propriedades. As medidas usam os indicadores que a própria JLL quer acompanhar: EUI, WUI, disponibilidade dos ativos críticos e percentual de dados de consumo capturados de forma automática [<sup>1</sup>](#r1). A Tabela 1 relaciona cada critério à medida que será usada para avaliá-lo.

<div align="center">
<sub>Tabela 1 – Critérios de sucesso e medidas de avaliação</sub>
</div>

| Critério de sucesso | Medida de avaliação | Meta no MVP | Requisitos |
|:---|:---|:---|:---:|
| **Monitorar o estado dos ativos em tempo real** | Percentual de ativos cadastrados com estado atualizado (Normal, Atenção, Crítico ou Desconectado) e disponibilidade dos ativos críticos (tempo em operação sem falha ÷ tempo monitorado) | 100% dos ativos do teste com estado atualizado; ativo sem dados por 3 ciclos marcado como Desconectado | RF07 |
| **Avisar a equipe antes que a anomalia vire falha** | Percentual de anomalias simuladas que geram alerta com a severidade correta e para o perfil certo | 100% dos casos de teste de alerta aprovados, sem alertas repetidos para a mesma anomalia | RF08 |
| **Substituir a apuração manual do consumo** | Percentual de dados de consumo capturados de forma automática (leituras recebidas ÷ leituras esperadas no período, sem as marcadas com `STATUS_SENSOR_FAULT`) | Pelo menos 95% das leituras esperadas em cada dia consolidado | RF04, RF06, RF10 |
| **Comparar edifícios com a mesma régua** | EUI (kWh/m²) e WUI (m³/m²), além dos indicadores por colaborador, calculados para cada edifício | Indicadores calculados para todos os edifícios com dados e comparação bloqueada entre bases diferentes | RF12 |
| **Entregar os dados para relatórios ESG** | Exportação do histórico em `.csv` aberta sem erro em planilha | 100% das exportações de teste abertas sem perda de caracteres | RF13 |
| **Ser fácil de usar para cada perfil** | Percentual de tarefas concluídas sem ajuda nos testes de usabilidade com os três perfis (seção 3.2.1) | Pelo menos 80% das tarefas concluídas sem ajuda | RF01, RF11 |

<div align="center">
<sup>Fonte: elaborado pelos autores (2026).</sup>
</div>

&nbsp;&nbsp;&nbsp;&nbsp;As medidas são verificadas primeiro nos testes do protótipo (seção 3.4) e depois na validação com as equipes técnicas e os gestores de *facilities* da JLL, prevista no TAPI [<sup>1</sup>](#r1). As metas de 95% e 80% foram definidas pela equipe como critérios de aceite da prova de conceito. Nos testes do protótipo, a meta de usabilidade foi atingida, com 83,3% das tarefas concluídas sem dificuldade (seção 3.4.5.5), e todos os casos de teste foram aprovados, incluindo os de alerta; a meta de 95% das leituras em cada dia consolidado ainda depende da conferência de 30 dias contínuos (Tabela 11a). Já a redução de custos e de consumo, citada na seção 3.1.3.4, só poderá ser medida depois que a solução for implantada em edifícios reais, comparando os indicadores antes e depois da instalação.

### 3.1.4. Value Proposition Canvas

&nbsp;&nbsp;&nbsp;&nbsp;O *Value Proposition Canvas* mostra se uma solução atende, de fato, ao que o cliente precisa. Ele tem dois lados. O perfil do cliente reúne as tarefas que ele tenta realizar, as dores que atrapalham essas tarefas e os ganhos que ele espera ter. O mapa de valor reúne os produtos e serviços oferecidos, como eles aliviam essas dores e como criam esses ganhos [<sup>10</sup>](#r10). Neste canvas, o cliente é a operação de *facilities* da JLL, representada pelas três personas (seção 3.2.1). Quando o canvas fala em evitar paradas ou reduzir custos, refere-se aos edifícios dos clientes da JLL, que ela precisa atender bem para renovar os contratos. A Figura 3 apresenta o canvas.

<div align="center">
<sub>Figura 3 – Value Proposition Canvas da plataforma EcoFluxo</sub><br>
<img src="../assets/negocios/canvas-proposta-valor.png" alt="Value Proposition Canvas da plataforma EcoFluxo para a JLL" width="100%"><br>
<sup>Fonte: elaborado pelos autores (2026).</sup>
</div>

&nbsp;&nbsp;&nbsp;&nbsp;**Perfil do cliente.** A principal tarefa da equipe de *facilities* da JLL é manter funcionando os equipamentos críticos dos edifícios que ela administra, como climatização, *chillers*, bombas e quadros elétricos, porque uma parada pode interromper a operação dos clientes da JLL. Além disso, ela precisa planejar as manutenções, acompanhar o consumo de água e energia, comparar os edifícios do portfólio e reunir evidências para relatórios ESG e certificações. As dores vêm da forma como isso é feito hoje: o consumo é levantado à mão, a manutenção segue um calendário fixo e as falhas e os vazamentos só são percebidos depois que acontecem [<sup>1</sup>](#r1). Soma-se a isso a dependência de parceiros de tecnologia (seção 3.1.3.1). Os ganhos que a JLL espera são saber de um problema antes que ele vire falha, ter indicadores padronizados entre os edifícios e comprovar aos seus clientes os ganhos obtidos, o que fortalece a empresa na hora de renovar contratos.

&nbsp;&nbsp;&nbsp;&nbsp;**Mapa de valor.** O mapa de valor foi montado a partir dos requisitos funcionais (seção 3.3.1) e das regras de negócio (seção 3.3.2) do MVP. A solução combina sensores não invasivos que medem temperatura, corrente, vibração e consumo de água e energia (RF04), painéis web com o histórico dos equipamentos e do consumo (RF11), uma fila de alertas para os técnicos, acessível pelo celular (RF08), uma ficha técnica para o atendimento (RF09) e a exportação dos dados em arquivo .csv (RF13). Para aliviar as dores, a plataforma mede o consumo de forma contínua e automática, classifica cada equipamento como normal, em atenção, crítico ou desconectado (RF07) e gera um alerta quando uma leitura sai dos limites cadastrados para aquele equipamento (RF08). Para que os dados sejam confiáveis, a plataforma também separa as leituras com defeito de sensor e guarda as medições quando a rede cai (RF03 e RF06). Para criar ganhos, ela consolida os dados do dia anterior para o planejamento (RF10), mostra o efeito das falhas no consumo em kWh e m³ (RN06) e compara os edifícios com indicadores de consumo por colaborador e por metro quadrado (RF12).

&nbsp;&nbsp;&nbsp;&nbsp;Cada dor do perfil do cliente tem pelo menos um alívio correspondente no mapa de valor, e os ganhos esperados estão ligados a funções que a plataforma vai oferecer. A manutenção preditiva completa, com avisos alinhados aos ciclos de manutenção preventiva da JLL (RN04), fica para depois do MVP. Por isso, esse encaixe ainda precisa ser confirmado nos testes do protótipo e nas validações com a JLL.

### 3.1.5. Matriz de Riscos

&nbsp;&nbsp;&nbsp;&nbsp;A Matriz de Riscos da plataforma EcoFluxo identifica e avalia as ameaças e oportunidades que podem influenciar o desenvolvimento do protótipo.

&nbsp;&nbsp;&nbsp;&nbsp;A matriz segue as diretrizes da ISO 31000:2018 e as boas práticas de gerenciamento de riscos do Project Management Institute [<sup>11</sup>](#r11), [<sup>12</sup>](#r12).

&nbsp;&nbsp;&nbsp;&nbsp;As ameaças envolvem qualidade dos dados, integração dos sistemas, segurança da informação, infraestrutura, organização da equipe e prazos. As oportunidades envolvem acesso antecipado aos dados da JLL, integração e validação antecipadas, troca de conhecimento e reaproveitamento de soluções.

&nbsp;&nbsp;&nbsp;&nbsp;Cada risco foi classificado por probabilidade (10% muito baixa, 30% baixa, 50% moderada, 70% alta e 90% muito alta) e por impacto (de muito baixo a muito alto). São estimativas feitas na Sprint 1; a situação ao final do projeto está resumida no fim desta seção. A Figura 4 apresenta a matriz.

<div align="center">
<sub>Figura 4 – Matriz de Riscos</sub><br>
<img src="../assets/negocios/matriz_de_risco.png" alt="Matriz de Riscos do projeto EcoFluxo com ameaças e oportunidades" width="100%"><br>
<sup>Fonte: elaborado pelos autores (2026).</sup>
</div>

#### 3.1.5.1. Ameaças

**A1 – Atraso na disponibilização dos dados reais da JLL**

- **Probabilidade:** 70% (Alta)
- **Impacto:** Alto

**Descrição:** O desenvolvimento da plataforma depende de dados operacionais reais fornecidos pela JLL para validar indicadores, dashboards e funcionalidades de monitoramento. Caso esses dados sejam disponibilizados tardiamente, a equipe poderá enfrentar dificuldades para realizar as integrações e os testes previstos.

**Justificativa:** A probabilidade foi considerada alta devido à dependência de informações externas ao grupo. O impacto é alto, pois o atraso pode comprometer a validação das funcionalidades com dados reais.

**Plano de ação:** Solicitar antecipadamente as bases necessárias, manter comunicação com a JLL e utilizar dados simulados durante os testes iniciais.

---

**A2 – Dados dos sensores incompletos ou inconsistentes**

- **Probabilidade:** 50% (Moderada)
- **Impacto:** Moderado

**Descrição:** Os dados recebidos dos sensores podem apresentar valores ausentes, duplicados ou inconsistentes, prejudicando a confiabilidade das informações exibidas na plataforma.

**Justificativa:** A probabilidade é moderada, pois a qualidade dos registros depende dos sistemas de origem. O impacto é moderado porque parte das inconsistências pode ser tratada antes da apresentação dos dados.

**Plano de ação:** Implementar validações, padronização de unidades de medida e tratamento de valores ausentes ou inválidos.

---

**A3 – Atraso na entrega do MVP**

- **Probabilidade:** 70% (Alta)
- **Impacto:** Muito alto

**Descrição:** O projeto envolve diferentes funcionalidades, incluindo autenticação, armazenamento de dados, dashboards e alertas. Atrasos em uma dessas frentes podem comprometer a integração e a entrega do protótipo dentro do prazo acadêmico.

**Justificativa:** A probabilidade foi considerada alta devido à quantidade de funcionalidades e às dependências entre elas. O impacto é muito alto porque pode comprometer a entrega final do projeto.

**Plano de ação:** Priorizar as funcionalidades essenciais, dividir as atividades por sprint, estabelecer prazos internos e acompanhar o progresso das entregas.

---

**A4 – Falhas na integração entre frontend, backend e Supabase**

- **Probabilidade:** 50% (Moderada)
- **Impacto:** Alto

**Descrição:** O desenvolvimento paralelo dos componentes da aplicação pode gerar incompatibilidades entre estruturas de dados, requisições e respostas, impedindo a visualização ou o armazenamento correto das medições.

**Justificativa:** A probabilidade é moderada devido à integração de diferentes componentes tecnológicos. O impacto é alto porque essas falhas podem comprometer funcionalidades essenciais da plataforma.

**Plano de ação:** Definir contratos de API, padronizar estruturas de dados e realizar testes de integração desde as primeiras sprints.

---

**A5 – Falhas na geração de alertas**

- **Probabilidade:** 30% (Baixa)
- **Impacto:** Alto

**Descrição:** Erros nas regras de identificação de anomalias podem gerar alertas incorretos ou impedir que situações relevantes sejam identificadas, reduzindo a confiabilidade do monitoramento.

**Justificativa:** A probabilidade foi estimada como baixa considerando a possibilidade de utilizar regras simples e testáveis no MVP. O impacto é alto, pois os alertas são importantes para apoiar o acompanhamento dos equipamentos.

**Plano de ação:** Definir critérios claros para os alertas e testar cenários com medições normais, anormais e valores-limite.

---

**A6 – Falta de comunicação e alinhamento entre integrantes**

- **Probabilidade:** 70% (Alta)
- **Impacto:** Moderado

**Descrição:** A ausência de comunicação entre os integrantes pode gerar divergências na interpretação dos requisitos, atividades duplicadas, retrabalho e dificuldades na integração das funcionalidades.

**Justificativa:** A probabilidade foi considerada alta devido à divisão do desenvolvimento em diferentes frentes. O impacto é moderado, pois reuniões e acompanhamento das tarefas podem permitir correções antes que o problema comprometa a entrega.

**Plano de ação:** Realizar alinhamentos periódicos, registrar decisões e manter o quadro de tarefas atualizado.

---

**A7 – Dependência excessiva de um integrante**

- **Probabilidade:** 50% (Moderada)
- **Impacto:** Muito alto

**Descrição:** A concentração de conhecimento técnico ou de responsabilidades em apenas um integrante pode comprometer o andamento do projeto caso essa pessoa fique indisponível.

**Justificativa:** A probabilidade é moderada, considerando a especialização dos integrantes em determinadas funcionalidades. O impacto é muito alto quando a ausência impede a continuidade de uma parte essencial do sistema.

**Plano de ação:** Compartilhar conhecimentos, documentar implementações, realizar revisões de código e distribuir responsabilidades entre os integrantes.

---

**A8 – Acesso não autorizado aos dados operacionais da JLL**

- **Probabilidade:** 30% (Baixa)
- **Impacto:** Muito alto

**Descrição:** Configurações inadequadas de autenticação, armazenamento de tokens JWT ou permissões do Supabase podem permitir acessos não autorizados às informações operacionais fornecidas pela JLL. Caso essas informações estejam associadas a pessoas identificadas ou identificáveis, também deverão ser observadas as medidas de segurança previstas no artigo 46 da LGPD [<sup>13</sup>](#r13).

**Justificativa:** A probabilidade foi estimada como baixa considerando os mecanismos de segurança planejados. O impacto é muito alto devido à necessidade de preservar a confidencialidade dos dados reais da empresa parceira.

**Plano de ação:** Proteger credenciais, validar os tokens JWT, utilizar cookies HttpOnly com configurações seguras e revisar as permissões de acesso ao banco de dados.

---

**A9 – Indisponibilidade do Supabase ou da Vercel**

- **Probabilidade:** 30% (Baixa)
- **Impacto:** Moderado

**Descrição:** Interrupções nos serviços utilizados para armazenamento e hospedagem podem impedir temporariamente o acesso à aplicação e às informações utilizadas durante os testes.

**Justificativa:** A probabilidade foi considerada baixa por serem serviços gerenciados. O impacto é moderado porque uma interrupção temporária pode prejudicar testes e demonstrações, mas não necessariamente comprometer toda a entrega.

**Plano de ação:** Acompanhar a disponibilidade dos serviços, manter dados de teste autorizados e preparar alternativas para demonstrações.

---

**A10 – Perda irreversível de dados do projeto**

- **Probabilidade:** 10% (Muito baixa)
- **Impacto:** Muito alto

**Descrição:** Falhas de armazenamento, exclusões acidentais ou configurações incorretas podem provocar a perda de registros utilizados no desenvolvimento e na validação do protótipo.

**Justificativa:** A probabilidade foi estimada como muito baixa considerando a adoção planejada de mecanismos de proteção e recuperação. O impacto é muito alto caso as informações perdidas não possam ser recuperadas.

**Plano de ação:** Configurar mecanismos de backup, restringir operações destrutivas e verificar a possibilidade de recuperação dos dados armazenados.

#### 3.1.5.2. Oportunidades

**O1 – Disponibilização antecipada de dados reais e documentação técnica pela JLL**

- **Probabilidade:** 70% (Alta)
- **Impacto:** Muito alto

**Descrição:** A disponibilização antecipada de dados reais dos sensores e de documentação técnica pela JLL poderá permitir que a equipe inicie mais cedo a análise das informações, a definição das estruturas de armazenamento e os testes das funcionalidades de monitoramento.

**Justificativa:** A probabilidade foi estimada como alta considerando a possibilidade de colaboração da empresa parceira durante o desenvolvimento. O impacto é muito alto, pois o acesso antecipado às informações pode reduzir incertezas técnicas, evitar retrabalho e facilitar a validação do MVP.

**Plano de ação:** Manter comunicação frequente com a JLL, organizar antecipadamente as solicitações de dados e documentação e priorizar a análise dos materiais assim que forem disponibilizados.

---

**O2 – Antecipação da integração entre frontend, backend e banco de dados**

- **Probabilidade:** 70% (Alta)
- **Impacto:** Alto

**Descrição:** A conclusão antecipada de componentes essenciais da aplicação poderá permitir que a equipe realize a integração entre frontend, backend e Supabase antes do prazo inicialmente previsto, disponibilizando mais tempo para testes e ajustes.

**Justificativa:** A probabilidade foi considerada alta devido à possibilidade de desenvolver componentes em paralelo e estabelecer contratos de integração desde as primeiras sprints. O impacto é alto, pois a antecipação poderá reduzir problemas de compatibilidade e contribuir para a qualidade da entrega.

**Plano de ação:** Definir contratos de API, estabelecer entregas intermediárias, organizar atividades paralelas e realizar testes de integração assim que os primeiros componentes estiverem disponíveis.

---

**O3 – Validação antecipada do protótipo com a JLL**

- **Probabilidade:** 50% (Moderada)
- **Impacto:** Muito alto

**Descrição:** A possibilidade de apresentar versões parciais da plataforma aos representantes da JLL antes das entregas previstas poderá permitir a identificação antecipada de problemas de usabilidade, inconsistências nos requisitos e oportunidades de melhoria.

**Justificativa:** A probabilidade foi considerada moderada, pois depende da disponibilidade da empresa parceira para participar das validações. O impacto é muito alto, porque as devolutivas antecipadas podem evitar retrabalho e melhorar a adequação do MVP às necessidades dos usuários.

**Plano de ação:** Preparar demonstrações incrementais, organizar os pontos que precisam de validação, registrar as devolutivas recebidas e priorizar as melhorias identificadas.

---

**O4 – Compartilhamento de conhecimento entre os integrantes**

- **Probabilidade:** 50% (Moderada)
- **Impacto:** Alto

**Descrição:** A troca de conhecimentos entre os integrantes responsáveis pelas diferentes frentes do projeto poderá facilitar a resolução de problemas técnicos, melhorar a integração dos componentes e aumentar a autonomia da equipe durante o desenvolvimento.

**Justificativa:** A probabilidade foi considerada moderada porque depende da disponibilidade e da participação dos integrantes nas atividades colaborativas. O impacto é alto, pois o compartilhamento de conhecimento pode reduzir a dependência de pessoas específicas e contribuir para a continuidade das entregas.

**Plano de ação:** Promover revisões de código, sessões de programação em dupla, documentação compartilhada e encontros para apresentação das soluções desenvolvidas.

---

**O5 – Reutilização de componentes e soluções técnicas já desenvolvidas**

- **Probabilidade:** 30% (Baixa)
- **Impacto:** Alto

**Descrição:** A identificação de componentes, estruturas de código ou soluções técnicas previamente desenvolvidas e compatíveis com os requisitos do projeto poderá acelerar a implementação de funcionalidades, reduzindo o tempo necessário para determinadas atividades.

**Justificativa:** A probabilidade foi considerada baixa devido à necessidade de verificar a existência, a compatibilidade e a adequação das soluções disponíveis. O impacto é alto, pois a reutilização poderá reduzir o esforço de desenvolvimento e disponibilizar mais tempo para testes e melhorias do MVP.

**Plano de ação:** Avaliar componentes existentes, identificar possibilidades de reutilização, verificar sua compatibilidade com a arquitetura definida e documentar as adaptações realizadas.

#### 3.1.5.3. Monitoramento e Atualização dos Riscos

&nbsp;&nbsp;&nbsp;&nbsp;Os riscos serão acompanhados a cada sprint, com base no andamento das funcionalidades, nos prazos e nas devolutivas da JLL.

&nbsp;&nbsp;&nbsp;&nbsp;Nos alinhamentos da equipe, a probabilidade e o impacto de cada risco são reavaliados e, se preciso, novas ações são definidas.

&nbsp;&nbsp;&nbsp;&nbsp;Os riscos relacionados à integração dos sistemas, à qualidade dos dados, à segurança da informação e ao cumprimento dos prazos terão atenção especial, por afetarem diretamente a entrega do MVP.

&nbsp;&nbsp;&nbsp;&nbsp;Ao final da Sprint 5, o risco A1 se concretizou e a oportunidade O1 não ocorreu: a JLL não disponibilizou dados operacionais, e o protótipo foi validado com os sensores de bancada montados pela equipe; os dados da JLL serão tratados no piloto. O risco A9 passou a abranger também o Render e o EMQX Cloud, adotados depois da Sprint 1; no plano gratuito do Render, o backend é desligado após cerca de 15 minutos sem requisições e leva alguns segundos para voltar, o que deve ser considerado em demonstrações.

### 3.1.6. Política de Privacidade de acordo com a LGPD

&nbsp;&nbsp;&nbsp;&nbsp;A Política de Privacidade da plataforma EcoFluxo apresenta as diretrizes de utilização e proteção dos dados empregados no protótipo acadêmico desenvolvido pelo Inteli em parceria com a JLL. O documento considera os princípios de finalidade, necessidade, transparência e segurança estabelecidos pela Lei Geral de Proteção de Dados Pessoais (LGPD), Lei nº 13.709/2018 [<sup>13</sup>](#r13).

#### 3.1.6.1. Informações gerais sobre a empresa / organização

&nbsp;&nbsp;&nbsp;&nbsp;A EcoFluxo é um protótipo acadêmico desenvolvido pelo grupo HydroVolt, formado por estudantes do Inteli, em parceria com a JLL. A solução tem como objetivo monitorar equipamentos e o consumo de recursos prediais, disponibilizando informações para técnicos de manutenção, coordenadores de *facilities* e consultores de sustentabilidade por meio de uma aplicação web responsiva.

#### 3.1.6.2. Informações sobre o tratamento de dados

&nbsp;&nbsp;&nbsp;&nbsp;O projeto utiliza dados reais dos sensores de bancada montados pela equipe para desenvolver e testar as funcionalidades de monitoramento; dados de sensores da JLL só serão tratados no piloto. Os usuários do protótipo são fictícios, evitando a coleta intencional de dados pessoais reais. Caso os dados operacionais permitam identificar pessoas, seu tratamento deverá observar as disposições da LGPD [<sup>13</sup>](#r13).

#### 3.1.6.3. Quais são os dados coletados

&nbsp;&nbsp;&nbsp;&nbsp;Serão utilizados dados de sensores, como temperatura e umidade do ambiente, corrente e tensão elétrica, consumo de água e energia, detecção de vazamento e acionamentos do botão do dispositivo, além da contagem de pessoas nos ambientes. Essa contagem é feita por um sensor de distância, sem câmera, e registra apenas o número de pessoas, sem identificar ninguém. Para autenticação, serão criadas três contas fictícias, correspondentes aos perfis Técnico de Manutenção, Coordenador de *Facilities* e Consultor de Sustentabilidade, com e-mail e senha. Além dos dados informados pelo usuário, os serviços de hospedagem podem registrar automaticamente o endereço IP, o navegador utilizado e a data e o horário de cada acesso. A própria plataforma também registra cada login, com sucesso ou não, e cada tentativa de acesso negada, com o usuário, o endereço IP, a data e o horário, a rota acessada e o resultado. Quem entra com a conta Google tem guardados o identificador dessa conta (`google_sub`) e a data do vínculo. Quem ativa a verificação em duas etapas tem guardados o segredo dessa verificação, cifrado, e os códigos de recuperação, só na forma de *hash*. O registro de acessos também guarda o navegador usado e, no login, o domínio do e-mail e o e-mail na forma de *hash*.

#### 3.1.6.4. Onde os dados são coletados

&nbsp;&nbsp;&nbsp;&nbsp;Os dados operacionais serão fornecidos pela JLL, a partir de seus sensores e sistemas de monitoramento; no protótipo, vêm dos sensores de bancada montados pela equipe. As informações dos usuários fictícios serão cadastradas pela equipe de desenvolvimento para realização dos testes.

#### 3.1.6.5. Para quais finalidades os dados serão utilizados

&nbsp;&nbsp;&nbsp;&nbsp;Os dados coletados pela plataforma EcoFluxo possuem finalidades operacionais e de governança estritas, amparadas por bases legais específicas da LGPD [<sup>13</sup>](#r13) e do Marco Civil da Internet (Lei nº 12.965/2014) [<sup>33</sup>](#r33):
1. **Dados Operacionais de Telemetria (vazão, volume, vazamento, corrente, tensão, temperatura, umidade e ocupação):** Coletados sob a base legal do **Legítimo Interesse** (Art. 7º, IX da LGPD) e execução contratual com a JLL, com a finalidade exclusiva de monitorar o funcionamento de maquinários prediais críticos, analisar o balanço hídrico/energético, detectar precocemente vazamentos e anomalias mecânicas, disparar alertas técnicos e gerar relatórios de sustentabilidade e ESG.
2. **Registros de Conexão e Acesso à Aplicação (endereço IP, navegador, data, horário, rotas acessadas e resultado):** Coletados sob a base legal de **Cumprimento de Obrigação Legal** (Art. 7º, II da LGPD c/c **Art. 15 da Lei nº 12.965/2014 (Marco Civil da Internet)** [<sup>33</sup>](#r33)), com a finalidade estrita de rastrear acessos administrativos, mitigar incidentes de segurança cibernética, assegurar a integridade da plataforma e manter registro probatório de intervenções críticas nos equipamentos monitorados.

#### 3.1.6.6. Onde os dados ficam armazenados

&nbsp;&nbsp;&nbsp;&nbsp;Os dados da aplicação serão armazenados no Supabase, com cópia local no cartão microSD do dispositivo, enquanto a plataforma web será hospedada na Vercel. O acesso às informações deverá ser restrito aos usuários e responsáveis autorizados, conforme as permissões estabelecidas no sistema.

#### 3.1.6.7. Qual o período de armazenamento dos dados (retenção) e condições de descarte

&nbsp;&nbsp;&nbsp;&nbsp;O ciclo de vida dos dados na plataforma EcoFluxo obedece às seguintes políticas de retenção e descarte:
1. **Registros de Conexão e Acesso à Aplicação:** São retidos pelo período estrito de **6 meses (180 dias)**, em cumprimento obrigatório ao Artigo 15 da Lei nº 12.965/2014 (Marco Civil da Internet) [<sup>33</sup>](#r33). Ao término desse prazo, os logs de acesso são descartados de forma definitiva e automatizada por uma rotina de expurgo agendada no próprio banco (`pg_cron`, quando a extensão está ativa) ou executada pelo servidor da plataforma.
2. **Séries Temporais de Telemetria dos Sensores:** Os dados brutos de alta frequência são mantidos por até **12 meses** para subsidiar curvas de sazonalidade e auditorias energéticas/hídricas anuais da JLL. Após esse período, as leituras brutas passam por processo de agregação estatística (médias mensais) e desvinculação completa de quaisquer metadados de identificação física ou privativa, tornando-os permanentemente anonimizados nos termos do Art. 12 da LGPD. No protótipo, essa rotina ainda não está automatizada: as leituras antigas são apagadas manualmente pelo script `database/limpeza-telemetria.sql`.
3. **Credenciais e Cadastros de Operadores:** São retidos apenas durante a vigência do contrato ou prestação de serviços com a JLL, sendo eliminados de forma segura em até **30 dias** após o encerramento do vínculo ou revogação formal de acesso solicitada pelo gestor predial. No protótipo, essa exclusão é feita manualmente pela equipe.

#### 3.1.6.8. Uso de cookies e/ou tecnologias semelhantes

&nbsp;&nbsp;&nbsp;&nbsp;A plataforma utilizará cookies para autenticação. Após o login com e-mail e senha, o token JWT será armazenado em um cookie com os atributos HttpOnly, que impede sua leitura direta por scripts executados no navegador, Secure, que faz o cookie ser enviado só por HTTPS, e SameSite, que limita seu envio em requisições vindas de outros sites. O cookie de sessão se chama `ecofluxo_sessao` e vale por 8 horas (ajustável de 1 a 12 horas). No login federado com Google (OAuth 2.0), o servidor também utiliza um cookie temporário `HttpOnly` (`ecofluxo_oauth_google`, com duração de 5 minutos) exclusivamente para validar o estado PKCE/`state` da autenticação antes de emitir o mesmo cookie de sessão. Não está prevista a utilização de cookies para publicidade ou rastreamento comercial [<sup>14</sup>](#r14). Contas com verificação em 2 etapas (2FA/TOTP) recebem, entre a 1ª e a 2ª etapa do login (por senha ou Google OAuth), um cookie temporário `HttpOnly` (`ecofluxo_mfa_pendente`, válido por 5 minutos) que não concede acesso às áreas protegidas até a validação atômica do código. O painel também guarda no navegador o idioma e os ajustes do assistente Luna (*localStorage*), que podem incluir a forma como a pessoa quer ser chamada; a conversa com a Luna, só enquanto a aba estiver aberta (*sessionStorage*); as últimas respostas de cada tela, para abrir sem internet (*Cache Storage*); e, no celular do técnico, os atendimentos registrados sem internet até serem enviados (*IndexedDB*).

#### 3.1.6.9. Com quem esses dados são compartilhados (parceiros, fornecedores, subcontratados)

&nbsp;&nbsp;&nbsp;&nbsp;Os dados serão utilizados pela equipe acadêmica responsável pelo desenvolvimento e pela JLL, conforme as autorizações do projeto. O Supabase, a Vercel e o EMQX Cloud (broker MQTT, que recebe a telemetria dos dispositivos) são utilizados como fornecedores de infraestrutura tecnológica. O EMQX Cloud opera nos Estados Unidos (região `us-east-1`), e a API do Google Gemini também pode processar dados fora do Brasil, o que caracteriza transferência internacional de dados (LGPD, art. 33). As perguntas feitas ao assistente Luna, por texto ou por voz, os dados da plataforma usados na resposta, o perfil e a forma de tratamento da pessoa e até 8 mensagens anteriores da conversa são enviados à API do Google Gemini. O Google também atua como provedor de login, quando a pessoa entra com a conta Google. O Render, que hospeda o backend e a recepção contínua das medições, é fornecedor de infraestrutura. O reconhecimento de voz usa o recurso do próprio navegador e só é ativado quando o usuário toca no microfone. Não está previsto o compartilhamento público dos dados operacionais reais.

&nbsp;&nbsp;&nbsp;&nbsp;Os dados operacionais fornecidos pela JLL serão utilizados exclusivamente para as finalidades acadêmicas autorizadas. O acesso aos arquivos e códigos que contenham informações restritas deverá ser limitado aos integrantes autorizados do projeto, não sendo permitida sua divulgação pública sem autorização da empresa parceira.

#### 3.1.6.10. Informações sobre medidas de segurança adotadas pela empresa

&nbsp;&nbsp;&nbsp;&nbsp;A plataforma utilizará autenticação por e-mail e senha, com tokens JWT armazenados em cookies HttpOnly, além de controle de acesso conforme os perfis Técnico de Manutenção, Coordenador de *Facilities* e Consultor de Sustentabilidade.

&nbsp;&nbsp;&nbsp;&nbsp;Como medidas complementares, deverão ser adotadas:

- **Proteção das credenciais:** as senhas serão guardadas apenas na forma de *hash*, nunca em texto puro;
- **Conexões cifradas:** a plataforma web só aceitará conexões HTTPS, e os dispositivos enviarão os dados ao broker MQTT por conexão cifrada (TLS), cada um com credencial própria e com permissão para publicar só nos tópicos dos seus ativos;
- **Restrição de acesso ao banco de dados:** o banco só poderá ser consultado por usuários autenticados e conforme o perfil, e as chaves secretas (a chave de serviço do banco e as credenciais do broker) não ficarão no código enviado ao navegador nem no repositório do projeto. O navegador não recebe nenhuma chave do banco: todo acesso passa pelo servidor da plataforma, que confere o perfil, e as regras de acesso do banco funcionam como segunda barreira;
- **Controle de permissões:** cada perfil acessará apenas as telas e os dados do seu escopo, conforme o Quadro 3 (seção 3.3.3.2), e as demais tentativas serão recusadas;
- **Registro de acessos:** cada login e cada tentativa de acesso negada serão registrados, conforme a seção 3.1.6.3, e guardados pelo prazo da seção 3.1.6.7, para auditoria.

&nbsp;&nbsp;&nbsp;&nbsp;Essas práticas estão relacionadas às medidas de segurança previstas no artigo 46 da LGPD [<sup>13</sup>](#r13) e serão verificadas pelos testes do requisito não funcional de segurança (RNF06, seção 3.3.3.2).

#### 3.1.6.11. Orientações sobre como a empresa/organização atende aos direitos dos usuários

&nbsp;&nbsp;&nbsp;&nbsp;Em conformidade com o Artigo 18 da LGPD [<sup>13</sup>](#r13), todo titular de dados (como operadores da JLL e técnicos de manutenção cadastrados na plataforma) tem assegurado o direito de obter, mediante requisição expressa: (i) confirmação da existência de tratamento; (ii) acesso aos dados; (iii) correção de dados incompletos, inexatos ou desatualizados; (iv) anonimização, bloqueio ou eliminação de dados desnecessários ou excessivos; e (v) revogação do consentimento, quando aplicável.

#### 3.1.6.12. Informações sobre como o titular de dados pode solicitar e exercer os seus direitos

&nbsp;&nbsp;&nbsp;&nbsp;Para exercer qualquer um dos direitos previstos no Art. 18 da LGPD, o titular deve encaminhar solicitação formal ao canal centralizado de privacidade do projeto:
- **E-mail do Canal de Privacidade:** `privacidade.ecofluxo@hydrovolt.com.br` (com cópia para a encarregada acadêmica designada).
- **Procedimento e SLA de Atendimento:** O titular recebe confirmação de recebimento do protocolo em até **24 horas úteis**. A manifestação formal e o fornecimento de relatório conclusivo ou execução da exclusão/correção requerida serão cumpridos em no máximo **15 dias corridos**, em estrita observância ao **Artigo 19, inciso II da LGPD**.

#### 3.1.6.13. Informações de contato do Data Protection Officer (DPO) ou encarregado de proteção de dados da organização

&nbsp;&nbsp;&nbsp;&nbsp;Em consonância com o Artigo 41 da LGPD [<sup>13</sup>](#r13) [<sup>15</sup>](#r15), a equipe estabelece a governança de privacidade e indica o ponto de contato formal do Encarregado pelo Tratamento de Dados Pessoais (DPO):

- **Encarregada de Proteção de Dados (DPO Acadêmica):** Nathiele Laisa de Mello Gonçalves
- **E-mail Institucional:** nathiele.goncalves@sou.inteli.edu.br
- **Canal de Privacidade do Projeto:** privacidade.ecofluxo@hydrovolt.com.br

&nbsp;&nbsp;&nbsp;&nbsp;O Encarregado atua como canal de comunicação entre os titulares dos dados, a equipe de desenvolvimento da EcoFluxo, os operadores da JLL e a Autoridade Nacional de Proteção de Dados (ANPD), sendo responsável por acolher comunicações, orientar a equipe quanto às práticas de segurança da informação e adotar as providências cabíveis para o pleno cumprimento da legislação.

&nbsp;&nbsp;&nbsp;&nbsp;Esta Política de Privacidade poderá ser atualizada ao longo do desenvolvimento do protótipo, especialmente caso ocorram alterações nas funcionalidades, nos dados utilizados, nas tecnologias de armazenamento ou nas medidas de segurança adotadas. As atualizações serão registradas na documentação do projeto.

### 3.1.7. Bill of Material (BOM)

&nbsp;&nbsp;&nbsp;&nbsp;O BOM (Bill of Material) é a lista completa dos materiais necessários para construir o produto. Neste projeto, ele detalha os componentes do protótipo físico da plataforma EcoFluxo, com quantidade, referência no esquema, modelo e valor estimado de cada item. As Tabelas 2 e 3 reproduzem o template de BOM fornecido, adaptado ao protótipo.

#### Escopo do BOM

&nbsp;&nbsp;&nbsp;&nbsp;O BOM refere-se ao **protótipo de bancada**, que reproduz fisicamente o circuito validado no simulador Wokwi (seção 3.4.1) e o complementa com os sensores reais previstos no requisito RF04. O desenvolvimento do projeto passa por três níveis de maturidade:

1. **Protótipo simulado (Wokwi):** o ESP32 lê entradas simuladas (botões e potenciômetro), aciona LEDs de estado e exibe informações em um display LCD. Serve para validar a lógica do firmware, os estados de alerta e as mensagens, sem depender de sensores físicos.
2. **Protótipo de bancada (escopo deste BOM):** o mesmo circuito, montado em protoboard até a Sprint 4 e, na Sprint 5, em uma placa-base com quatro módulos de circuito impresso (seção 3.4.5.1), com sensores para corrente elétrica (`SCT-013-030` de 30 A / 1 V), tensão elétrica (`ZMPT101B`), vazão de água (`YF-S201`), detecção de vazamento (sensor de nível de água/chuva), temperatura e umidade do ambiente (`AHT10`), que permite relacionar o consumo da climatização às condições do ambiente, contagem de passagens (`VL53L0X`), que associa o consumo de energia à ocupação e alimenta os indicadores por colaborador (RF12), vibração mecânica (`MPU-6050`), incluída na montagem física atual, e vazão e volume de água por medição não invasiva (medidor ultrassônico `TUF-2000M` com transdutores de fixação externa, lido pelo ESP32 por um módulo conversor TTL-RS485). Um módulo leitor de cartão microSD (SPI) realiza o armazenamento local contingencial de telemetrias sob interrupção de enlace de rede (RF03).
3. **Instalação em campo:** aplicação em ativos reais dos edifícios gerenciados pela JLL (HVAC, bombas e quadros elétricos). Esse nível está fora do escopo do MVP, conforme o TAPI [<sup>1</sup>](#r1), que prevê o uso de dispositivos de referência na validação técnica do piloto.

#### Critérios de escolha dos componentes

&nbsp;&nbsp;&nbsp;&nbsp;A seleção dos itens partiu de três critérios: (i) cobrir as grandezas exigidas pelo MVP do TAPI [<sup>1</sup>](#r1), que são consumo de água, temperatura, corrente elétrica e vibração, com geração de alertas e exportação de dados; (ii) reaproveitar o material que a equipe já possui; e (iii) limitar a compra ao mínimo necessário, dado o orçamento restrito do projeto.

&nbsp;&nbsp;&nbsp;&nbsp;Como a lista foi feita para a montagem em protoboard, sem placa de circuito impresso, as categorias do template foram adaptadas. Em vez de capacitores e circuitos integrados SMD, os itens estão organizados por função: microcontrolador, sensores, sinalização e interface, armazenamento local, componentes passivos e diversos. A coluna de referências usa os mesmos identificadores do esquema do Wokwi (E01 a E06 e S01 a S07), de modo que cada linha da lista corresponde a um ponto do circuito.

#### Lista de componentes

<div align="center">
<sub>Tabela 2 – Identificação do BOM</sub>
</div>

| Campo | Valor |
|---|---|
| **Título do projeto** | EcoFluxo - Plataforma IoT para Gestão de *Facilities* (JLL) |
| **Autor** | Grupo HydroVolt |
| **Número do documento** | S/N |
| **Revisão** | 1.0 |
| **Total de componentes do protótipo** | 43 |

<div align="center">
<sup>Fonte: elaborado pelos autores (2026).</sup>
</div>

<div align="center">
<sub>Tabela 3 – Lista de componentes do protótipo de bancada</sub>
</div>

| Item | Qtd. | Referência | Código do componente (fabricante) | Fornecedor / Distribuidor | Data Cotação | Link / Referência da Cotação | Valor unitário (R$) | Valor total (R$) |
| --- | ---: | --- | --- | --- | :---: | :--- | ---: | ---: |
| **Microcontrolador** | | | | | | | | |
| ESP32 DevKit (30/38 pinos) | 1 | U1 | ESP32-DevKitC / ESP-WROOM-32 | CurtoCircuito | 28/10/2026 | [curtocircuito.com.br](https://curtocircuito.com.br) | 50,00 | 50,00 |
| *Somatório* | — | — | — | — | — | — | — | **50,00** |
| **Sensores** | | | | | | | | |
| Sensor de corrente não invasivo SCT-013-030 (30 A / 1 V) | 1 | SCT1 | SCT-013-030 (saída 1 V) | CurtoCircuito | 18/11/2026 | [curtocircuito.com.br](https://curtocircuito.com.br) | 55,00 | 55,00 |
| Sensor de tensão AC ZMPT101B | 1 | V1 | ZMPT101B (0–250 V AC) | RoboCore | 18/11/2026 | [robocore.net](https://robocore.net) | 19,90 | 19,90 |
| Sensor de vazão de água YF-S201 (1/2") | 1 | FS1 | YF-S201 | Baú da Eletrônica | 28/10/2026 | [baudaeletronica.com.br](https://www.baudaeletronica.com.br) | 30,00 | 30,00 |
| Sensor de vazamento (nível de água / chuva) | 1 | LK1 | Módulo sensor de água/chuva (LM393) | Eletrogate | 18/11/2026 | [eletrogate.com](https://www.eletrogate.com) | 9,90 | 9,90 |
| Sensor de temperatura e umidade do ambiente AHT10 | 1 | ENV1 | AHT10 (I2C 0x38) | CurtoCircuito | 18/11/2026 | [curtocircuito.com.br](https://curtocircuito.com.br) | 12,50 | 12,50 |
| Sensor de distância a laser VL53L0X (ToF) para contagem de passagens | 1 | TOF1 | VL53L0X (I2C 0x29) | RoboCore | 28/10/2026 | [robocore.net](https://robocore.net) | 70,00 | 70,00 |
| Acelerômetro/giroscópio MPU-6050 (GY-521) | 1 | VIB1 | MPU-6050 / GY-521 (I2C 0x68) | Baú da Eletrônica | 28/10/2026 | [baudaeletronica.com.br](https://www.baudaeletronica.com.br) | 18,00 | 18,00 |
| Medidor de vazão ultrassônico TUF-2000M com transdutores de fixação externa TM-1 (DN50 a DN700) | 1 | UF1 | TUF-2000M / TM-1 (RS485, Modbus RTU) | Mercado Livre | 02/12/2026 | [mercadolivre.com.br/tuf-2000m](https://produto.mercadolivre.com.br/MLB-2639827233-medidor-fluxo-vazo-ultrassnico-digital-tuf-2000m-50-700mm-_JM) | 1.280,00 | 1.280,00 |
| Módulo conversor TTL para RS485 com controle automático de direção (interface do TUF-2000M) | 1 | CV1 | XY-K485 | CurtoCircuito | 02/12/2026 | [curtocircuito.com.br/xy-k485](https://curtocircuito.com.br/conversor-ttl-para-rs485-xy-k485.html) | 19,90 | 19,90 |
| *Somatório* | — | — | — | — | — | — | — | **1.515,20** |
| **Sinalização e interface** | | | | | | | | |
| LED 5mm verde - S01 Normal | 1 | S01 | LED 5mm difuso verde | CurtoCircuito | 28/10/2026 | [curtocircuito.com.br](https://curtocircuito.com.br) | 0,30 | 0,30 |
| LED 5mm amarelo - S02 Alerta | 1 | S02 | LED 5mm difuso amarelo | CurtoCircuito | 28/10/2026 | [curtocircuito.com.br](https://curtocircuito.com.br) | 0,30 | 0,30 |
| LED 5mm vermelho - S03 Crítico/Falha | 1 | S03 | LED 5mm difuso vermelho | CurtoCircuito | 28/10/2026 | [curtocircuito.com.br](https://curtocircuito.com.br) | 0,30 | 0,30 |
| LED 5mm azul - S04 Comunicação | 1 | S04 | LED 5mm difuso azul | CurtoCircuito | 28/10/2026 | [curtocircuito.com.br](https://curtocircuito.com.br) | 0,30 | 0,30 |
| LED 5mm branco - S06 Perfil | 1 | S06 | LED 5mm branco | CurtoCircuito | 28/10/2026 | [curtocircuito.com.br](https://curtocircuito.com.br) | 0,50 | 0,50 |
| Botão tátil (push button) 6x6mm (troca de tela) | 1 | BTN1 | Chave tátil 6x6x5mm | Baú da Eletrônica | 18/11/2026 | [baudaeletronica.com.br](https://www.baudaeletronica.com.br) | 0,40 | 0,40 |
| Potenciômetro 10kΩ (carga simulada, usado só na simulação do Wokwi) | 1 | E06 | Trimpot/pot linear B10K | Baú da Eletrônica | 28/10/2026 | [baudaeletronica.com.br](https://www.baudaeletronica.com.br) | 3,00 | 3,00 |
| Display LCD 16×2 (HD44780) | 1 | S07 | LCD 1602 (fundo azul) | CurtoCircuito | 28/10/2026 | [curtocircuito.com.br](https://curtocircuito.com.br) | 20,00 | 20,00 |
| Módulo adaptador I2C para LCD (PCF8574) | 1 | S07 | PCF8574 backpack (I2C 0x27) | CurtoCircuito | 28/10/2026 | [curtocircuito.com.br](https://curtocircuito.com.br) | 8,00 | 8,00 |
| Buzzer ativo para sinalização sonora | 1 | BZ1 | Buzzer ativo de 3 V com oscilador, bip contínuo | Mercado Livre | 03/12/2026 | [Mercado Livre – buzzer ativo de 3 V](https://www.mercadolivre.com.br/buzzer-continuo-com-oscilador-3v-pic-arduino/p/MLB2069100785?pdp_filters=item_id%3AMLB1386588709) | 12,69 | 12,69 |
| *Somatório* | — | — | — | — | — | — | — | **45,79** |
| **Armazenamento local** | | | | | | | | |
| Módulo leitor de cartão microSD (SPI) | 1 | SD1 | Módulo micro SD card SPI | CurtoCircuito | 28/10/2026 | [curtocircuito.com.br](https://curtocircuito.com.br) | 50,00 | 50,00 |
| Cartão microSD (16GB FAT32) | 1 | - | Cartão recebido pela equipe | Reaproveitamento / Equipe | 28/10/2026 | Material de Laboratório | 0,00 | 0,00 |
| *Somatório* | — | — | — | — | — | — | — | **50,00** |
| **Componentes passivos** | | | | | | | | |
| Resistor 10kΩ 1/4W (divisores do YF-S201 e do ZMPT101B, filtro RC do botão e bias do SCT-013-030) | 7 | R1 a R7 | Resistor 10kΩ 5% | Baú da Eletrônica | 18/11/2026 | [baudaeletronica.com.br](https://www.baudaeletronica.com.br) | 0,10 | 0,70 |
| Resistor 6,8kΩ 1/4W (bias do SCT-013-030) | 1 | R8 | Resistor 6,8kΩ 5% | Baú da Eletrônica | 18/11/2026 | [baudaeletronica.com.br](https://www.baudaeletronica.com.br) | 0,10 | 0,10 |
| Resistor 220Ω 1/4W (LEDs verde, amarelo, vermelho e branco) | 4 | R9 a R12 | Resistor 220Ω 5% | Baú da Eletrônica | 18/11/2026 | [baudaeletronica.com.br](https://www.baudaeletronica.com.br) | 0,10 | 0,40 |
| Resistor 100Ω 1/4W (LED azul) | 1 | R13 | Resistor 100Ω 5% | Baú da Eletrônica | 18/11/2026 | [baudaeletronica.com.br](https://www.baudaeletronica.com.br) | 0,10 | 0,10 |
| Capacitor cerâmico 100nF (filtro RC do botão) | 1 | C1 | Capacitor disco cerâmico 100nF 50V (104) | Ryndack Componentes | 19/11/2026 | [ryndackcomponentes.com.br/capacitor-disco-ceramico-100nf](https://www.ryndackcomponentes.com.br/capacitor-disco-ceramico-100nf-50v-y5v-104.html) | 0,12 | 0,12 |
| Capacitor eletrolítico 10µF 16V (bias do SCT-013-030) | 1 | C2 | Capacitor eletrolítico 10µF x 16V | Eletrogate | 19/11/2026 | [eletrogate.com/capacitor-eletrolitico-10uf-x-16v](https://www.eletrogate.com/capacitor-eletrolitico-10uf-x-16v) | 0,19 | 0,19 |
| *Somatório* | — | — | — | — | — | — | — | **1,61** |
| **Diversos e infraestrutura** | | | | | | | | |
| Protoboard 830 pontos | 1 | PB1 | Protoboard 830 furos | CurtoCircuito | 28/10/2026 | [curtocircuito.com.br](https://curtocircuito.com.br) | 20,00 | 20,00 |
| Kit jumpers macho-macho (40 un) | 1 | - | Jumper M-M 20cm | CurtoCircuito | 28/10/2026 | [curtocircuito.com.br](https://curtocircuito.com.br) | 12,00 | 12,00 |
| Kit jumpers macho-fêmea (40 un) | 1 | - | Jumper M-F 20cm | CurtoCircuito | 28/10/2026 | [curtocircuito.com.br](https://curtocircuito.com.br) | 12,00 | 12,00 |
| Conector P2 3,5mm fêmea (breakout) para SCT-013-030 | 1 | J1 | Jack P2 estéreo fêmea p/ protoboard | Baú da Eletrônica | 28/10/2026 | [baudaeletronica.com.br](https://www.baudaeletronica.com.br) | 3,00 | 3,00 |
| Cabo de alimentação com plugue 2P (para ZMPT101B) | 1 | - | Cabo força 2P 1,5m | CurtoCircuito | 18/11/2026 | [curtocircuito.com.br](https://curtocircuito.com.br) | 12,00 | 12,00 |
| Cabo USB para ESP32 (micro-USB ou USB-C) | 1 | - | Cabo USB dados | CurtoCircuito | 28/10/2026 | [curtocircuito.com.br](https://curtocircuito.com.br) | 10,00 | 10,00 |
| *Somatório* | — | — | — | — | — | — | — | **69,00** |
| **TOTAL GERAL** | **43** | — | — | — | — | — | — | **R$ 1.731,60** |

<div align="center">
<sup>Fonte: elaborado pelos autores (2026).</sup>
</div>

*Nota metodológica sobre as cotações: Todos os valores unitários foram cotados entre 28/10/2026 e 03/12/2026 em distribuidores e fornecedores formais de componentes eletrônicos atuantes no mercado brasileiro (CurtoCircuito, Baú da Eletrônica, RoboCore, Eletrogate, Ryndack Componentes e Mercado Livre), considerando preços à vista com incidência de tributos (ICMS e IPI). Os links indicados nas linhas da tabela registram a rastreabilidade da origem dos custos estimados para aquisição no território nacional.*

#### Observações

- **Consumo de energia:** a corrente é medida pelo `SCT-013-030` (30 A / 1 V, com resistor *burden* interno, dispensando resistor externo de 33 Ω) e a tensão da rede pelo módulo `ZMPT101B` com cabo e plugue 2P, amostradas na mesma rotina do ESP32 para cálculo da tensão eficaz (RMS), potência ativa e energia ativa acumulada.
- **Medição não invasiva de água:** o medidor ultrassônico `TUF-2000M` (`UF1`) mede a vazão e o volume por transdutores fixados na parede externa do tubo, sem corte da tubulação. Os transdutores `TM-1` atendem a tubos de DN50 a DN700. O medidor se comunica por RS485 com o protocolo Modbus RTU, e o módulo conversor `XY-K485` (`CV1`) adapta esse barramento à UART de 3,3 V do ESP32, alternando sozinho entre transmissão e recepção. No protótipo, o medidor foi cedido pela JLL; o valor da tabela é a cotação de mercado, para estimar o custo de replicar a solução.
- **Armazenamento em caso de queda de rede (RF03):** é feito em um cartão microSD, por meio de um módulo leitor SPI ligado ao ESP32.
- **Segurança:** o `SCT-013-030` é não invasivo e deve abraçar um único condutor de uma carga controlada. O módulo `ZMPT101B` é ligado à rede elétrica de 127 V via cabo com plugue 2P: o transformador do módulo isola o circuito do ESP32, e o primário deve ser montado com a tomada desenergizada e permanecer isolado.
- **Passivos e botão do protótipo físico:** a lista de passivos reflete a montagem real em bancada (`7 × 10 kΩ`, `1 × 6,8 kΩ`, `4 × 220 Ω`, `1 × 100 Ω`, `1 × 100 nF` e `1 × 10 µF`), incluindo os `2 × 10 kΩ` em série no divisor do `YF-S201`, o divisor `10 kΩ` / `10 kΩ` do `ZMPT101B` e o filtro RC (`2 × 10 kΩ` + `100 nF`) do botão tátil de troca de tela (`BTN1`).
- **Display:** na bancada do protótipo e na placa de circuito impresso, o LCD é ligado direto ao ESP32 (SDA no `GPIO 21` e SCL no `GPIO 22`). Se o adaptador I2C tiver resistores de pull-up para 5 V, use um conversor de nível bidirecional entre o adaptador e o ESP32 (seção 3.4.5.1).

#### Evolução para instalação em campo

&nbsp;&nbsp;&nbsp;&nbsp;Em uma instalação real, o protótipo precisaria ser adaptado. Seriam necessários: caixa com proteção contra poeira e umidade (IP65) e fonte industrial; sensores de corrente dimensionados para a carga do equipamento monitorado; sensor de temperatura de contato e acelerômetro industrial no lugar do MPU-6050; placa de circuito impresso industrial no lugar das placas fresadas do protótipo; e conectividade planejada para o ambiente (Wi-Fi, 4G ou LoRaWAN). Essa evolução está prevista como etapa futura do projeto.

### 3.1.8. Business plan: viabilidade em budgets menores

&nbsp;&nbsp;&nbsp;&nbsp;Na Planning da Sprint 5, a JLL pediu que o grupo mostrasse como a EcoFluxo cabe em orçamentos menores: o que custa a configuração de entrada, o que ela entrega e em que condições ela se paga. Esta seção responde em duas partes. A seção 3.1.8.1 levanta o custo inicial e o custo recorrente de uma unidade, e a seção 3.1.8.2 define o pacote mínimo, o público que consegue adotá-lo e as condições de retorno. Os dois cálculos partem do BOM da seção 3.1.7 e usam só valores com fonte.

#### 3.1.8.1. Estrutura de custos da configuração de entrada

&nbsp;&nbsp;&nbsp;&nbsp;Esta seção levanta o custo de implantar uma unidade da EcoFluxo em um ponto de monitoramento, a **configuração de entrada**, separando o **custo inicial** (pago uma vez) do **custo recorrente** (pago todo mês). O levantamento atende ao pedido da JLL de avaliar a viabilidade em orçamentos menores. Cada valor traz fonte, data e premissa. Os valores em dólar foram convertidos a R$ 5,6916 por US$ 1,00 (cerca de R$ 5,69), cotação de 09/12/2026 [<sup>51</sup>](#r51). Nenhum valor vem da transcrição da reunião com a JLL.

##### Custo inicial

&nbsp;&nbsp;&nbsp;&nbsp;O custo inicial parte do BOM da seção 3.1.7 (43 componentes, R$ 1.731,60, cotações de 28/10 a 03/12/2026). Dois passos o atualizam: (i) a lista de componentes que a JLL vai adquirir, enviada pela professora Julia Stateri no Slack em 23/11/2026 [<sup>56</sup>](#r56), que traz um medidor de vazão ultrassônico (módulo `MUF-020M1` com transdutores `TS2`), um conversor RS485 e uma fonte de 24 V; e (ii) os itens de "Evolução para instalação em campo" (caixa IP65, fonte industrial e sensor de corrente dimensionado para a carga).

<div align="center">
<sub>Tabela 3a – Custo inicial da configuração de entrada</sub>
</div>

| Linha | Descrição | Valor (R$) | Fonte e data | Premissa |
| --- | --- | ---: | --- | --- |
| A | BOM do protótipo de bancada (43 componentes) | 1.731,60 | Seção 3.1.7, cotações de 28/10 a 03/12/2026 | Inclui o medidor `TUF-2000M` cotado a R$ 1.280,00 |
| B | Retirar o medidor `TUF-2000M` | −1.280,00 | Seção 3.1.7 (02/12/2026) | O medidor da lista da JLL o substitui |
| C | Medidor de vazão ultrassônico: módulo `MUF-020M1` (24 V, precisão de 1%) com 2 transdutores `TS2` para tubos de DN15 a DN100 | 1.070,32 | [Mercado Livre](https://www.mercadolivre.com.br/medidor-de-fluxo-vazao-ultrassom-digital-15100mm-espessura/up/MLBU4155091394), 09/12/2026 | Preço à vista, sem frete. O anúncio indica 51% de desconto sobre R$ 2.185,00. O anúncio cita a família do `TUF-2000M`, mas não informa se o módulo tem a saída RS485 (Modbus RTU) que o firmware lê. A compatibilidade com o conversor e com o firmware fica a confirmar (ver abaixo) |
| D | Conversor TTL para RS485 | 0,00 | [Mercado Livre](https://www.mercadolivre.com.br/conversor-max3485-serial-ttl-para-rs485/up/MLBU3121481383?pdp_filters=item_id%3AMLB4032145067), 09/12/2026 | O `MAX3485` da lista da JLL estava indisponível. Mantém-se o `XY-K485` já contado na linha A (R$ 19,90) |
| E | Fonte de 24 V / 1 A bivolt (plugue P4) | 36,10 | [Mercado Livre](https://www.mercadolivre.com.br/fonte-alimentacao-24v-1a-plug-p4-bivolt-automatica-110-220v/up/MLBU1643825283?pdp_filters=item_id:MLB1578255957%7Citem_id:MLB1578255957), 09/12/2026 | Alimenta o medidor de vazão |
| | **Subtotal: BOM atualizado com a lista da JLL (A+B+C+D+E)** | **1.558,02** | | |
| F | Caixa plástica IP65 opaca com dobradiça, 200×200×160 mm, Schuhmacher `210816` | 119,90 | [Mercado Livre](https://www.mercadolivre.com.br/caixa-plastica-opaca-com-dobradica-ip65-200x200x160mm/up/MLBU3366302244), 14/12/2026 | Abriga ESP32, conversor e fonte |
| G | Fonte industrial 24 V / 2,5 A (60 W) para trilho DIN, `MDR-60-24` | 139,99 | [Mercado Livre](https://lista.mercadolivre.com.br/fonte-24v-trilho-din-industrial-2-5a), 09/12/2026 | Substitui a fonte da linha E, que sai do total |
| H | Retirar a fonte de 24 V / 1 A (linha E) | −36,10 | Linha E | Ver linha G |
| I | Sensor de corrente `SCT-013-100` (100 A) | 65,90 | [Mercado Livre](https://lista.mercadolivre.com.br/sensor-corrente-sct-013-100a), 09/12/2026 | A carga monitorada é de até 100 A. O sensor substitui o `SCT-013-030` |
| J | Retirar o sensor de corrente `SCT-013-030` | −55,00 | Seção 3.1.7 (18/11/2026) | Ver linha I |
| | **Subtotal: itens de campo (F+G+H+I+J)** | **234,69** | | |
| | **TOTAL DE HARDWARE DA CONFIGURAÇÃO DE ENTRADA** | **R$ 1.792,71** | | |

<div align="center">
<sup>Fonte: elaborado pelos autores (2026).</sup>
</div>

&nbsp;&nbsp;&nbsp;&nbsp;Os itens abaixo fazem parte da configuração de entrada, mas **ainda não têm valor** e ficam como **premissa a confirmar**:

- **Instalação e configuração:** mão de obra para fixar o medidor e a caixa, ligar o sensor de corrente, cadastrar o dispositivo na plataforma e configurar a rede. Falta definir quem executa (equipe da JLL ou terceiro) e o valor da hora;
- **Placa de circuito impresso industrial** no lugar das placas fresadas do protótipo (seções 3.1.7 e 3.4.5.1);
- **Sensor de temperatura de contato e acelerômetro industrial** no lugar do `MPU-6050` (seção 3.1.7);
- **Compatibilidade do medidor da JLL:** o firmware lê o `TUF-2000M` por Modbus RTU, pelo conversor `XY-K485` ([CT55](#ct55)). O anúncio do `MUF-020M1` não informa a saída RS485, o protocolo nem o mapa de registradores. Antes da compra, é preciso confirmar com o vendedor ou na unidade recebida que o módulo tem saída RS485 com Modbus RTU e os mesmos registradores do `TUF-2000M`. Se não tiver, o firmware precisa de outro leitor, ou o medidor precisa ser trocado;
- **Conversor `MAX3485`:** a JLL o listou, mas o anúncio estava indisponível em 09/12/2026. Se for comprado, o `XY-K485` da linha A deixa de ser necessário.

##### Custo recorrente

&nbsp;&nbsp;&nbsp;&nbsp;O custo recorrente cobre conectividade, a nuvem da arquitetura final (EMQX Cloud, Supabase, backend no Render e painel na Vercel), manutenção e reposição de componentes. Há dois cenários: o de **protótipo**, com os planos gratuitos usados hoje na bancada, e o de **produção**, com planos pagos para operar 24 horas por dia na JLL. O cenário de protótipo serve só para testes: o plano gratuito da Vercel é para uso pessoal ou não comercial, e a cota gratuita do EMQX não aguenta uma unidade ligada o mês todo.

<div align="center">
<sub>Tabela 3b – Custo recorrente da configuração de entrada</sub>
</div>

| Item | Protótipo (R$/mês) | Produção (R$/mês) | Produção (R$/ano) | Fonte e data | Premissa |
| --- | ---: | ---: | ---: | --- | --- |
| Conectividade | 0,00 | 0,00 | 0,00 | Arquitetura atual: Wi-Fi 2,4 GHz (seção 3.4.3) | Usa o Wi-Fi que já existe no edifício. Um plano 4G ou LoRaWAN ficaria fora deste valor |
| EMQX Cloud Serverless (broker MQTT) | 0,00 | 0,68 | 8,16 | [EMQX](https://docs.emqx.com/en/cloud/latest/price/pricing.html), 14/12/2026 [<sup>52</sup>](#r52) | A cota gratuita mensal tem 1 milhão de minutos de sessão e 1 GB de tráfego. As sessões comportam 23 clientes conectados sem parar em um mês de 30 dias, ou 22 em um mês de 31 dias. Uma unidade usa 2 conexões (o dispositivo e o backend), então as sessões não custam nada. O tráfego, sim: a telemetria soma cerca de 30 MB por dia (seção 3.4.3.24), e o EMQX conta a entrada (dispositivo) e a saída (backend), cerca de 1,8 GB em 30 dias. Os 0,8 GB acima da cota custam US$ 0,15 por GB (US$ 0,12 por mês). No protótipo, a bancada fica ligada só nos testes e não passa da cota. Cada cliente a mais, como o MQTTX Web, soma outros 0,9 GB por mês |
| Supabase (banco e autenticação) | 0,00 | 142,29 | 1.707,48 | [Supabase](https://supabase.com/pricing), 09/12/2026 [<sup>53</sup>](#r53) | Plano Pro a US$ 25,00 por mês, para uso em produção |
| Backend no Render | 0,00 | 39,84 | 478,08 | [Render](https://render.com/pricing), 09/12/2026 [<sup>54</sup>](#r54), e [documentação do plano gratuito](https://render.com/docs/free), 15/12/2026 | Instância de menos de 1 CPU e 512 MB (plano `0.5c-512mb`) a US$ 7,00 por mês, sem suspensão por inatividade. O plano gratuito suspende após 15 minutos sem requisições e interrompe a ingestão |
| Painel na Vercel | 0,00 | 113,83 | 1.365,96 | [Vercel](https://vercel.com/pricing), 09/12/2026 [<sup>55</sup>](#r55), e [termos de uso, seção 4](https://vercel.com/legal/terms#hobby-plan), 14/12/2026 | O plano Hobby, gratuito, só pode ser usado para fins pessoais ou não comerciais, então vale apenas para o protótipo. A operação para a JLL usa o plano Pro, a US$ 20,00 por mês, com 1 usuário |
| Reposição de componentes | 14,94 | 14,94 | 179,27 | Estimativa da equipe | 10% ao ano sobre o hardware da Tabela 3a (R$ 1.792,71). A confirmar com a JLL |
| Manutenção | — | — | — | A definir | Visitas e calibração, sem valor. A confirmar com a JLL |
| **TOTAL VALORADO** | **14,94** | **311,58** | **3.738,95** | | Diferenças de centavos vêm do arredondamento |

<div align="center">
<sup>Fonte: elaborado pelos autores (2026).</sup>
</div>

&nbsp;&nbsp;&nbsp;&nbsp;Os preços dos serviços de nuvem são tabelas públicas dos fornecedores em dólar. Variam com o câmbio e podem mudar sem aviso. A linha de manutenção entra sem valor porque não há fonte para o custo da hora técnica.

##### Premissas e valores a confirmar

1. O medidor da lista da JLL substitui o `TUF-2000M` do BOM. Se os dois forem usados, soma-se R$ 1.280,00 ao custo inicial.
2. Os preços dos itens de loja são preços à vista, sem frete, lidos em 09/12/2026 (a caixa IP65 da linha F, em 14/12/2026), e mudam com o tempo.
3. O sensor `SCT-013-100` supõe carga de até 100 A. Outra carga pede outro sensor.
4. A reposição de 10% ao ano é estimativa da equipe, sem fonte externa.
5. Instalação, configuração, manutenção, placa de circuito impresso, sensor de contato, acelerômetro industrial e conectividade 4G ou LoRaWAN estão sem valor e dependem de confirmação com a JLL.
6. Os dois cenários de nuvem supõem uma unidade. Cada unidade a mais soma cerca de 1,8 GB de tráfego por mês no EMQX e aumenta o uso do Supabase.
7. O cenário de protótipo não serve para a operação comercial: o plano Hobby da Vercel é só para uso pessoal ou não comercial, e o tráfego de uma unidade ligada o mês todo passa da cota gratuita do EMQX.
8. A compatibilidade do medidor `MUF-020M1` com o conversor RS485 e com o firmware ainda não foi confirmada.

&nbsp;&nbsp;&nbsp;&nbsp;As premissas que não forem confirmadas até a entrega aparecem como recomendação na seção 4.

#### 3.1.8.2. Cenário de entrada e condições de retorno

&nbsp;&nbsp;&nbsp;&nbsp;Esta seção define quando a configuração de entrada é viável: o pacote mínimo, o público que consegue adotá-lo e as condições para que ele se pague. O pacote sai dos sensores e das funções que a prova de conceito (POC) já entrega, e as condições de retorno partem dos custos da seção 3.1.8.1.

##### Pacote mínimo

&nbsp;&nbsp;&nbsp;&nbsp;O pacote mínimo é **uma unidade EcoFluxo em um ponto de monitoramento**, em geral a casa de máquinas, onde ficam as bombas, o quadro elétrico e a entrada de água. Ela usa o hardware da Tabela 3a (R$ 1.792,71) e a plataforma no cenário de produção da Tabela 3b (R$ 311,58 por mês). A Tabela 3c mostra o que o pacote entrega e o que a POC já comprovou de cada item.

<div align="center">
<sub>Tabela 3c – O que o pacote mínimo entrega</sub>
</div>

| Função | Sensor ou recurso | O que a JLL recebe | Requisitos | Comprovação na POC |
| --- | --- | --- | --- | --- |
| Consumo de água | Medidor de vazão ultrassônico, preso por fora do cano | Vazão e volume acumulado em m³, sem cortar a tubulação | [**RF04**](#rf04) | Aprovado com o `TUF-2000M` no [CT55](#ct55). O `MUF-020M1` da lista da JLL, previsto no orçamento, ainda não foi testado, e a compatibilidade dele com o firmware está a confirmar (seção 3.1.8.1) |
| Consumo de energia | `SCT-013-100` (previsto no orçamento) e `ZMPT101B` | Corrente, tensão, potência e energia acumulada em kWh | [**RF04**](#rf04) | Parcial: no [CS03](#cs03), com o `SCT-013-030` da bancada, os valores foram iguais no LCD e no painel, ainda sem comparação com instrumento de referência. O `SCT-013-100` ainda não foi testado e pede nova calibração no firmware |
| Estado do ativo | `AHT10` e `MPU-6050` | Estado Normal, Atenção, Crítico ou Desconectado | [**RF07**](#rf07) | Aprovado no [CS01](#cs01) e no [CS02](#cs02). A vibração está montada, mas ainda sem caso de teste |
| Vazamento no piso | Sensor de nível `LM393` | Alerta de vazamento no celular do técnico | [**RF08**](#rf08) | Aprovado no [CT43](#ct43) |
| Alertas e escalonamento | Motor de regras, LEDs e buzzer | Alerta com severidade no celular do técnico, que sobe para o coordenador após 30 minutos sem confirmação | [**RF08**](#rf08) | Alerta aprovado no [CS02](#cs02). O escalonamento de 30 minutos é coberto pelos testes automatizados do backend (`alertas.test.js`), mas ainda não tem caso de teste em bancada |
| Indicadores ESG normalizados | Tela Comparar edifícios | Energia e água por ocupante e por m², emissões de CO₂e de escopo 2 e índice ponderado | [**RF12**](#rf12), [**RN05**](#rn05) | Implementado na seção 3.4.4.6, com a base de área e ocupação da Tabela 29 |
| Dados sem lacunas | Cartão microSD e reenvio em ordem | Leituras guardadas durante a queda da rede e reenviadas quando ela volta | [**RF03**](#rf03), [**RN07**](#rn07) | Aprovado no [CS05](#cs05) e no [CS06](#cs06) |

<div align="center">
<sup>Fonte: elaborado pelos autores (2026).</sup>
</div>

##### Público que consegue adotar

&nbsp;&nbsp;&nbsp;&nbsp;O público do pacote mínimo são os **edifícios de clientes da JLL que hoje ficam sem monitoramento** porque o orçamento não comporta as soluções de terceiros ou de grandes fabricantes (seção 3.1.3.1). Para esses clientes, uma unidade de R$ 1.792,71 com R$ 311,58 por mês permite começar por um só ponto e ampliar depois. Para adotar o pacote como ele está, o edifício precisa de:

- **Rede Wi-Fi de 2,4 GHz com senha (WPA2-PSK)** alcançando a casa de máquinas ([**RF03**](#rf03)). Sem ela, a unidade precisa de 4G ou LoRaWAN, que estão fora do pacote e do custo da seção 3.1.8.1;
- **Um ativo crítico ou um ramal de água para monitorar**, como uma bomba ou um equipamento de climatização com carga de até 100 A, ou uma tubulação compatível com o medidor ultrassônico;
- **Equipe de *facilities* com um técnico que receba os alertas no celular**, já que a plataforma avisa, mas não abre ordem de serviço ([**RN02**](#rn02));
- **Área útil e média de ocupantes do edifício cadastradas**, para que os indicadores sejam normalizados ([**RN05**](#rn05)).

&nbsp;&nbsp;&nbsp;&nbsp;Edifícios que já têm automação predial com medição de energia e água também podem usar a plataforma, mas o ganho de uma unidade a mais tende a ser menor. Por isso, o pacote mínimo não foi pensado para eles.

##### Condições de retorno

&nbsp;&nbsp;&nbsp;&nbsp;A plataforma mostra o desperdício em kWh e m³, e não em reais, porque não há tarifa contratual do cliente homologada ([**RN06**](#rn06)). Para o business plan, porém, é preciso saber quanto a unidade tem de economizar para se pagar. Por isso, as condições de retorno são calculadas no sentido inverso: em vez de prometer uma economia, elas mostram a **economia mínima que paga o custo**, em kWh ou em m³. A conversão para reais usa tarifas públicas homologadas da cidade de São Paulo, onde fica a bancada (Tabela 3d), e não a tarifa de um cliente.

<div align="center">
<sub>Tabela 3d – Tarifas de referência usadas nas condições de retorno</sub>
</div>

| Utilidade | Tarifa | Valor | Fonte e data | Premissa |
| --- | --- | ---: | --- | --- |
| Energia elétrica | Enel SP, subgrupo B3 (comercial), modalidade convencional: TUSD de R$ 472,42/MWh e TE de R$ 316,96/MWh | R$ 0,78938/kWh | ANEEL, Resolução Homologatória nº 3.596, de 30/06/2026, em vigor de 04/07/2026 a 03/07/2027 [<sup>58</sup>](#r58) | Sem ICMS, PIS/Cofins e bandeira tarifária. Com os tributos, a tarifa paga é maior e a economia necessária, menor. Clientes atendidos em alta tensão (grupo A) ou no mercado livre têm outra tarifa |
| Água e esgoto | Sabesp, capital, categoria comercial, faixa acima de 50 m³/mês: água a R$ 31,84/m³ e esgoto a R$ 31,84/m³ | R$ 63,68/m³ | ARSESP, Deliberação nº 1.749, de 01/12/2025, Tabela 1, em vigor desde 01/01/2026 [<sup>57</sup>](#r57) | Vale para o m³ economizado por um edifício que consome mais de 50 m³ por mês. Supõe esgoto cobrado sobre o mesmo volume de água. Para 2027, a Deliberação ARSESP nº 1.874, de 30/11/2026, reajusta a tabela e troca o PIS/Cofins pelos novos tributos CBS e IBS |

<div align="center">
<sup>Fonte: elaborado pelos autores (2026), com base em <a href="#r57"><sup>57</sup></a> e <a href="#r58"><sup>58</sup></a>.</sup>
</div>

&nbsp;&nbsp;&nbsp;&nbsp;A economia necessária por mês é o custo recorrente da Tabela 3b somado ao hardware da Tabela 3a (R$ 1.792,71) dividido pelo número de meses do retorno. A Tabela 3e mostra essa economia em reais e o que ela representa se vier só de energia, só de água ou de um vazamento contínuo evitado. Na prática, a economia pode vir das duas utilidades juntas, e o que vale é a soma em reais.

<div align="center">
<sub>Tabela 3e – Economia mínima por mês para a configuração de entrada se pagar</sub>
</div>

| Cenário | Objetivo | Economia necessária (R$/mês) | Só em energia (kWh/mês) | Só em água (m³/mês) | Vazamento contínuo equivalente (L/h) |
| --- | --- | ---: | ---: | ---: | ---: |
| Protótipo | Pagar o custo recorrente | 14,94 | 18,9 | 0,23 | 0,33 |
| Protótipo | Pagar também o hardware em 24 meses | 89,64 | 113,6 | 1,41 | 1,96 |
| Protótipo | Pagar também o hardware em 12 meses | 164,33 | 208,2 | 2,58 | 3,58 |
| Produção | Pagar o custo recorrente | 311,58 | 394,7 | 4,89 | 6,80 |
| Produção | Pagar também o hardware em 24 meses | 386,28 | 489,3 | 6,07 | 8,42 |
| Produção | Pagar também o hardware em 12 meses | 460,97 | 584,0 | 7,24 | 10,05 |

<div align="center">
<sup>Fonte: elaborado pelos autores (2026). Energia = R$ ÷ 0,78938; água = R$ ÷ 63,68; vazamento = m³ × 1.000 ÷ 720 h (mês de 30 dias).</sup>
</div>

&nbsp;&nbsp;&nbsp;&nbsp;Por exemplo, no cenário de produção, a unidade paga o custo recorrente se evitar 4,89 m³ de água por mês, o mesmo que um vazamento contínuo de 6,8 L/h passando despercebido. A conta usa os R$ 63,68/m³ de água e esgoto da faixa acima de 50 m³ por mês, então vale para um edifício que continue nessa faixa depois da economia, ou seja, que consuma pelo menos 54,89 m³ por mês antes dela. Se a economia levar o consumo para uma faixa inferior, o m³ economizado nessa faixa vale menos, e a economia necessária em m³ fica maior. Esses números são condições, e não economias medidas. Na bancada, a POC mostrou que detecta a passagem de água ([CT55](#ct55)) e o vazamento no piso ([CT43](#ct43)), mas a economia real só pode ser medida no piloto, comparando o consumo antes e depois da instalação (seção 3.1.3.5). Como a instalação, a configuração, a manutenção e alguns itens de campo ainda estão sem valor (seção 3.1.8.1), a economia necessária real será maior.

&nbsp;&nbsp;&nbsp;&nbsp;Na Review da Sprint 4, os parceiros pediram que o consumo fosse comparado por área e por ocupante, e não em valores brutos. Aplicando a mesma régua ao cenário de produção com retorno em 12 meses e à base da Tabela 29 (10.000 m² e 452 ocupantes), a economia necessária equivale a **0,70 kWh/m²·ano** ou **15,50 kWh/ocupante·ano** em energia, ou a **0,53 L/ocupante·dia** em água. A Tabela 29 é a base de teste da bancada, e não um edifício da JLL. Em um edifício real, basta dividir a economia anual pela área útil e pela média de ocupantes cadastradas ([**RN05**](#rn05)): quanto maior o edifício, menor a economia por m² que paga a unidade.

&nbsp;&nbsp;&nbsp;&nbsp;A unidade também pode se pagar evitando falhas. No cenário de produção, ela custa pelo menos R$ 5.531,66 no primeiro ano (o hardware cotado mais R$ 3.738,95 de custo recorrente estimado) e R$ 3.738,95 nos anos seguintes. Esse é um custo parcial: instalação, configuração, manutenção e os itens de campo ainda sem cotação (placa de circuito impresso, sensor de temperatura de contato e acelerômetro industrial) ficam de fora e podem aumentar a economia necessária. Se os valores da seção 3.1.8.1 mudarem, a Tabela 3e e este valor precisam ser recalculados. Se as manutenções corretivas evitadas no ponto monitorado somarem mais do que isso em um ano, a unidade se paga sem contar a água e a energia. O custo médio de uma intervenção corretiva da JLL não está disponível, então essa condição fica como premissa a confirmar. Como ordem de grandeza, o guia de boas práticas de operação e manutenção do Departamento de Energia dos EUA cita médias de programas de manutenção preditiva na indústria: redução de 25% a 30% nos custos de manutenção, de 70% a 75% nas quebras e de 35% a 45% no tempo de parada [<sup>59</sup>](#r59). São médias da indústria norte-americana, e não resultados da EcoFluxo, e por isso não entram no cálculo.

##### Ganhos não financeiros

&nbsp;&nbsp;&nbsp;&nbsp;Parte do valor da configuração de entrada não aparece nas condições de retorno. Esses ganhos ficam separados do cálculo financeiro:

- **Sustentabilidade:** a medição contínua de energia e de água cobre as duas categorias do LEED v4.1 O+M que a plataforma mede (energia, com 33 pontos, e água, com 15), e a plataforma calcula as emissões de CO₂e de escopo 2 a partir da energia medida (Tabela 31). Isso atende ao pedido dos parceiros, na Review da Sprint 4, de calcular as emissões com os dados já coletados, sem depender de consultoria no fim do ano. A plataforma reúne evidências, mas não certifica o edifício;
- **Prevenção de paradas:** o técnico recebe o alerta antes que a anomalia vire falha nos ativos críticos ([**RN03**](#rn03)), e o coordenador é avisado se ninguém atender. O técnico deixa de saber do problema pela reclamação dos ocupantes (seção 3.2.2);
- **Apoio à manutenção:** o histórico de alertas, o estado de cada ativo e a ficha técnica ([**RF09**](#rf09)) ajudam a planejar as visitas e a investigar falhas que se repetem;
- **Dados confiáveis e da própria JLL:** leituras com falha de sensor ficam fora dos indicadores ([**RN08**](#rn08)), e os dados ficam com a JLL, sem depender de um fornecedor para acessá-los (seção 3.1.3.1).

##### O que já funciona na POC e o que é visão futura

&nbsp;&nbsp;&nbsp;&nbsp;Na Review da Sprint 4, os parceiros pediram que o grupo separasse o que já está pronto do que é visão futura, porque o mercado de *facilities* tem resistência a adotar tecnologia. A Tabela 3f faz essa separação para o cenário de entrada.

<div align="center">
<sub>Tabela 3f – O que a POC já entrega e o que fica para depois</sub>
</div>

| Tema | Já funciona na POC | Visão futura |
| --- | --- | --- |
| Hardware | Uma unidade em placa-base e quatro módulos de circuito impresso, com o `TUF-2000M` e o `SCT-013-030` testados na bancada e os demais sensores da Tabela 3c | O `MUF-020M1` da lista da JLL e o `SCT-013-100` previstos no orçamento, placa de circuito impresso industrial, caixa IP65, sensor de temperatura de contato e acelerômetro industrial (seções 3.1.7 e 3.1.8.1) |
| Conectividade | Wi-Fi de 2,4 GHz com senha e cartão microSD para as quedas de rede | 4G, LoRaWAN ou Wi-Fi corporativo com login individual ([**RF03**](#rf03)) |
| Alertas | Alerta por limite cadastrado, com severidade, escalonamento após 30 minutos, LEDs e buzzer | Manutenção preditiva alinhada aos ciclos de preventiva da JLL ([**RN04**](#rn04)) |
| Consumo e ESG | Consumo em kWh e m³, fechamento do dia anterior, indicadores por ocupante e por m², CO₂e de escopo 2 e exportação | Desperdício em reais, com a tarifa de cada cliente ([**RN06**](#rn06)), e comparação entre edifícios reais da JLL |
| Atendimento | Ficha técnica para o técnico, sem abrir ordem de serviço | Integração com o sistema de chamados da JLL ([**RN02**](#rn02)) |
| Escala | Uma bancada, com a nuvem nos planos gratuitos do cenário de protótipo | Vários pontos e edifícios, com a nuvem nos planos pagos da Tabela 3b |
| Retorno | Condições de retorno calculadas (Tabela 3e) | Economia medida no piloto, antes e depois da instalação |

<div align="center">
<sup>Fonte: elaborado pelos autores (2026).</sup>
</div>

##### Premissas do cenário de entrada

1. As tarifas da Tabela 3d são públicas, da cidade de São Paulo. Em um cliente real, valem a tarifa e a faixa de consumo da conta dele.
2. A tarifa de energia está sem tributos e sem bandeira, o que deixa a economia necessária do lado conservador.
3. A tarifa de água supõe que o edifício continue acima de 50 m³ por mês depois da economia e que o esgoto seja cobrado sobre o mesmo volume. Se o consumo cair para uma faixa inferior, o m³ economizado nessa faixa vale menos.
4. O retorno é simples, sem juros nem inflação, e usa um custo parcial: não inclui instalação, configuração, manutenção e os itens de campo ainda sem cotação.
5. O vazamento equivalente supõe um mês de 30 dias com vazamento contínuo.
6. A normalização usa a base de teste da Tabela 29, e não um edifício da JLL.
7. O custo médio de uma intervenção corretiva da JLL não está disponível. As médias do Departamento de Energia dos EUA servem só como ordem de grandeza.
8. O público supõe Wi-Fi de 2,4 GHz na casa de máquinas. Sem ele, o custo de 4G ou LoRaWAN precisa ser somado.

&nbsp;&nbsp;&nbsp;&nbsp;As premissas que não forem confirmadas até a entrega aparecem como recomendação na seção 4.

## 3.2. Domínio de Fundamentos de Experiência de Usuário

### Distinção Fundamental entre Consumidor (Cliente B2B / Decisor) e Usuário (Operador da Solução)

&nbsp;&nbsp;&nbsp;&nbsp;No desenvolvimento de soluções de IoT industrial e automação predial B2B (*Business-to-Business*), como a plataforma EcoFluxo concebida para a **JLL (Jones Lang LaSalle)**, é indispensável estabelecer a distinção metodológica e operacional entre **Consumidor** (*Customer / Buyer*) e **Usuário** (*End-User*). Enquanto o consumidor é o agente corporativo que avalia o valor estratégico, financia a solução e toma a decisão contratual de compra, o usuário é o profissional que opera as interfaces, interage com o hardware e executa os procedimentos técnicos no dia a dia do edifício.

<div align="center">
<sub>Tabela 4 – Matriz de Distinção entre Consumidor (Cliente B2B) e Usuários da Solução EcoFluxo</sub>
</div>

| Dimensão de Análise | Consumidor (Cliente B2B / Contratante) | Usuários Finais (Operadores da Solução) |
| :--- | :--- | :--- |
| **Quem é no ecossistema** | **JLL Corporativa**, **Proprietários de Imóveis Comerciais** e **Gestores de Ativos Imobiliários**. | **Marcos Oliveira** (Técnico de Manutenção), **Juliana Ribeiro** (Coordenadora de *Facilities*) e **Pedro Vaz** (Consultor de Sustentabilidade). |
| **Papel na tomada de decisão** | **Decisor Econômico e Estratégico:** Contrata a plataforma, aloca orçamento de implantação, define metas globais e homologa os níveis de serviço (SLA) com clientes corporativos. | **Operadores Técnicos e Táticos:** Utilizam a ferramenta no fluxo diário de trabalho para executar rondas, atender alertas no celular, despachar equipes e gerar relatórios. |
| **Necessidades e Dores Centrais** | Redução da fatura de utilidades (contas de água e energia elétrica), prevenção de paradas não programadas em *chillers* que gerem multas contratuais, cumprimento de SLAs corporativos e comprovação de governança sustentável (ESG). | Falta de visibilidade prévia de falhas mecânicas, sobrecarga por anotações manuais em prancheta de papel, triplicidade de registros em sistemas legados, falta de sinal de rede em subsolos e ferramentas digitais complexas ou inadequadas para uso em campo com luvas. |
| **Critérios de Sucesso e Valor** | Retorno sobre o Investimento (ROI), diminuição no consumo global de água (m³) e energia (kWh), pontuação em auditorias de sustentabilidade (certificações LEED e AQUA-HQE [<sup>61</sup>](#r61), inventário de emissões pelo GHG Protocol [<sup>62</sup>](#r62)) e preservação do patrimônio predial. | Facilidade de uso com luvas de proteção, alertas em tempo real com código semafórico de cores, confirmação de chamados em 1 toque, acesso a dados offline e emissão ágil de ficha técnica padronizada. |
| **Touchpoints e Frequência de Interação** | Relatórios executivos mensais consolidados, reuniões trimestrais de prestação de contas de *facilities* e auditorias anuais de sustentabilidade. | Smartphone móvel em campo (contínuo), display LCD local 16×2 dos dispositivos (em cada ronda), dashboard gerencial desktop (diário) e exportações analíticas em `.csv`. |

<div align="center">
<sup>Fonte: elaborado pelos autores (2026).</sup>
</div>

&nbsp;&nbsp;&nbsp;&nbsp;A conexão entre consumidor e usuário na plataforma EcoFluxo é regida por uma relação de **causa e efeito direta**: os resultados contratuais e financeiros demandados pelo **consumidor** (reduzir perdas hídricas, mitigar desperdício elétrico e prevenir quebras catastróficas de maquinário crítico) só se materializam se a solução entregar altíssima usabilidade e eficácia para o **usuário final**. Se o aplicativo móvel for complexo, lento ou inapto para operação com luvas no subsolo, os alertas não serão atendidos a tempo, a falha física ocorrerá e as metas econômicas do consumidor JLL serão frustradas. Por isso, as decisões de design da EcoFluxo equilibram o rigor das métricas corporativas da JLL com a ergonomia prática do operador em campo.

### 3.2.1. Personas

&nbsp;&nbsp;&nbsp;&nbsp;Uma persona é uma representação fictícia, porém realista, de um grupo de usuários da solução [<sup>16</sup>](#r16), construída a partir de informações reais sobre esse público [<sup>17</sup>](#r17). Neste projeto, as personas orientam a priorização dos requisitos funcionais e das regras de negócio (seções 3.3.1 e 3.3.2) e sustentam a rastreabilidade entre persona, requisito e teste na Matriz de Rastreabilidade (seção 3.3.4). Foram definidas três personas, do nível estratégico ao operacional: Consultor de Sustentabilidade, Coordenador de *Facilities* e Técnico de Manutenção.

&nbsp;&nbsp;&nbsp;&nbsp;As três são protopersonas: registram o conhecimento disponível e as inferências da equipe, sem pesquisa direta inicial com usuários [<sup>18</sup>](#r18). Para reduzir a parte especulativa, combinam insumos levantados com a JLL (Termo de Abertura do Projeto - TAPI [<sup>1</sup>](#r1) e reunião de *kickoff*) com os *frameworks* O\*NET OnLine [<sup>19</sup>](#r19) e DigComp 3.0 [<sup>25</sup>](#r25).

#### Justificativa Metodológica: Framework O\*NET versus CBO e Adaptação ao Contexto Brasileiro

&nbsp;&nbsp;&nbsp;&nbsp;A escolha da base de dados ocupacional **O\*NET (Occupational Information Network)** do Departamento de Trabalho dos EUA [<sup>19</sup>](#r19) frente à **CBO (Classificação Brasileira de Ocupações)** decorre de fundamentação metodológica centrada no usuário:
1. **Limitação Instrumental da CBO:** A CBO brasileira foi estruturada primariamente para fins de registro cadastral, censitário, estatístico e fiscal/previdenciário pelo Ministério do Trabalho e Emprego (MTE). Dessa forma, a CBO descreve atribuições genéricas e títulos de cargos, mas carece de uma taxonomia detalhada sobre *Knowledge, Skills, Abilities (KSAs)*, estilos individuais de tomada de decisão, perfis de tarefas cognitivas e interações com tecnologias digitais e automação predial emergente.
2. **Vantagem Analítica do O\*NET:** O O\*NET fornece métricas quantitativas e padronizadas sobre atividades de trabalho diárias (*Generalized Work Activities*), ferramentas de software utilizadas, estilos de trabalho (*Work Styles*) e níveis de tolerância ao estresse e à criticidade de falhas [<sup>20</sup>](#r20), [<sup>21</sup>](#r21), [<sup>22</sup>](#r22), [<sup>23</sup>](#r23), [<sup>24</sup>](#r24).
3. **Equivalência e De-Para com o CBO:** Para assegurar que as personas reflitam com fidelidade o mercado de trabalho nacional, a equipe estabeleceu a correlação formal entre as ocupações O\*NET e seus respectivos códigos na CBO brasileira, procedendo a adaptações essenciais à realidade operacional da JLL e às peculiaridades brasileiras:

<div align="center">
<sub>Tabela 5 – Matriz de Equivalência O*NET x CBO e Adaptações à Realidade Brasileira</sub>
</div>

| Nível Organizacional | Ocupação de Referência no O\*NET | Código CBO Equivalente | Título Ocupacional CBO | Adaptações Específicas à Realidade Brasileira e à JLL |
| :--- | :--- | :---: | :--- | :--- |
| **Estratégico (Persona 1)** | *Sustainability Specialists* (13-1199.05) [<sup>24</sup>](#r24) | **2142-05** | Engenheiro civil | Adequação ao ecossistema regulatório nacional e metas ESG locais: comprovação de metas hídricas/energéticas perante concessionárias estaduais (ex.: Sabesp) e requisitos de certificações sustentáveis amplamente adotadas no Brasil (LEED Brasil e AQUA-HQE [<sup>61</sup>](#r61)). |
| **Tático / Intermediário (Persona 2)** | *Facilities Managers* (11-3013.00) [<sup>20</sup>](#r20) | **1421-05** | Gerente administrativo | Alinhamento com as normas técnicas brasileiras de instalações e manutenção: **ABNT NBR 5626** (Sistemas prediais de água fria e água quente) [<sup>63</sup>](#r63) e **ABNT NBR 14037** (Manuais de uso, operação e manutenção das edificações) [<sup>64</sup>](#r64), além de gestão de contratos com prestadores terceirizados locais. |
| **Operacional (Persona 3)** | *Maintenance and Repair Workers, General* (49-9071.00) [<sup>23</sup>](#r23) | **3144-10** | Técnico em manutenção de máquinas | Adaptação à infraestrutura mista brasileira, caracterizada pela convivência simultânea entre hidrômetros analógicos legados (leitura por ponteiro/dígito) e sensores digitais IoT, exigindo conformidade com normas regulamentadoras nacionais de segurança do trabalho (**NR-10** [<sup>65</sup>](#r65) para instalações elétricas e **NR-35** [<sup>66</sup>](#r66) para trabalho em altura). |

<div align="center">
<sup>Fonte: elaborado pelos autores (2026).</sup>
</div>

##### Contextualização e Aplicação do DigComp ao Ambiente Predial Brasileiro

&nbsp;&nbsp;&nbsp;&nbsp;O referencial **DigComp (Digital Competence Framework)** da Comissão Europeia [<sup>25</sup>](#r25) foi adotado para calibrar a complexidade das interfaces da solução de acordo com a proficiência digital estimada para os profissionais da JLL no Brasil. Enquanto profissionais de níveis estratégico e tático apresentam domínio avançado em manipulação analítica de dados e planilhas, a força técnica de campo (técnicos hidráulicos e eletricistas) atua predominantemente nos **níveis básico e intermediário do DigComp**.

&nbsp;&nbsp;&nbsp;&nbsp;Isso fundamenta a decisão de design de **não exigir interpretação de dashboards complexos ou manipulação de parâmetros matemáticos na camada operacional de campo**, direcionando a experiência para alertas em cartões com código de cores semafórico universal, confirmações em 1 toque e leitura direta no display local do microcontrolador.

&nbsp;&nbsp;&nbsp;&nbsp;Como essas personas são hipóteses de trabalho [<sup>18</sup>](#r18), [<sup>26</sup>](#r26), cada ficha traz as suposições de maior risco e o rastreamento dos insumos fornecidos diretamente pela JLL nas reuniões com a equipe. A equipe utilizou ferramentas de IA generativa para refinamento sintático e estilístico das fichas, sendo que todos os dados factuais, dores e correlações técnicas foram propostos e validados criticamente pelo grupo.

#### Persona 1: Pedro Vaz, Consultor de Sustentabilidade

&nbsp;&nbsp;&nbsp;&nbsp;A Figura 5 apresenta Pedro Vaz, persona que representa o perfil Consultor de Sustentabilidade, nível estratégico da solução.

<div align="center">
<sub>Figura 5 – Persona 1: Pedro Vaz, Consultor de Sustentabilidade</sub><br>
<img src="../assets/ux/sustentabilidade.png" alt="Template da persona Pedro Vaz, Consultor de Sustentabilidade" width="100%"><br>
<sup>Fonte: elaborado pelos autores (2026).</sup>
</div>

**Informações**

- **Idade:** 38 anos;
- **Local de atuação:** escritório da JLL, com análise do portfólio de vários edifícios [<sup>1</sup>](#r1);
- **Cargo:** Consultor de Sustentabilidade na equipe de Sustentabilidade e ESG da JLL, responde ao Gerente da área [<sup>1</sup>](#r1), [<sup>24</sup>](#r24);
- **Escolaridade:** graduação em Engenharia Civil e pós-graduação em Construção Sustentável (ocupação de referência no O\*NET adaptada ao mercado brasileiro e alinhada à CBO) [<sup>24</sup>](#r24), [<sup>32</sup>](#r32);
- **Experiência:** 14 anos de carreira, 8 deles em sustentabilidade de edifícios (ESG predial); a ocupação de referência pertence à Job Zone 4, que pressupõe vários anos de experiência [<sup>24</sup>](#r24);
- **Letramento digital:** avançado em quatro das cinco áreas e intermediário em uma (DigComp 3.0) [<sup>25</sup>](#r25).

&nbsp;&nbsp;&nbsp;&nbsp;Pedro Vaz tem 38 anos e é engenheiro civil com pós-graduação em Construção Sustentável. Integra a equipe de Sustentabilidade e ESG da JLL, trabalha no escritório, em ambiente climatizado e com jornada regular de 40 horas semanais, e acompanha os indicadores de intensidade de consumo de energia e água de vários edifícios do portfólio, normalizados por área e por ocupante [<sup>1</sup>](#r1). Com base em séries históricas exportadas, elabora relatórios, apoia metas de descarbonização e subsidia certificações como o LEED. Usa e-mail, telefone e conversas presenciais todos os dias e coordena outras pessoas sem ser seu supervisor. Sua rotina é dificultada porque a apuração do consumo ocorre de forma manual, descentralizada e fragmentada, o que torna trabalhosa a comparação entre edifícios e a comprovação dos números apresentados [<sup>1</sup>](#r1). Como a precisão das informações é muito importante, pois erros têm consequências relevantes [<sup>24</sup>](#r24), ele precisa poder comprovar cada número que utiliza.

> “Preciso comparar os edifícios com a mesma régua e conseguir comprovar cada número que levo para um relatório ou uma certificação.”
>
> *Citação fictícia, criada pela equipe.*

**Metas**

- Comparar o consumo de energia e água dos edifícios na mesma base [<sup>1</sup>](#r1);
- Exportar séries históricas padronizadas para analisá-las em ferramentas de BI;
- Dimensionar o desvio físico de energia e água quando um edifício consome fora do esperado [<sup>1</sup>](#r1);
- Conhecer a completude e a validade dos dados antes de apresentá-los;
- Comprovar os números levados a relatórios e certificações [<sup>1</sup>](#r1).

**Necessidades**

- Acesso por perfil próprio de Consultor de Sustentabilidade;
- Dados de desempenho, consumo e indicadores ESG consolidados do dia anterior (D-1), disponibilizados às 06:00 BRT [<sup>1</sup>](#r1);
- Indicadores de energia e água normalizados por ocupante e por área, com comparação restrita a edifícios de mesma base métrica [<sup>1</sup>](#r1);
- Anomalias dos equipamentos sobrepostas à curva de consumo, expressas em impacto físico (kWh e m³) [<sup>1</sup>](#r1);
- Exportação de séries históricas, indicadores consolidados e histórico de anomalias em formato `.csv` [<sup>1</sup>](#r1);
- Sinalização de dados incompletos ou insuficientes e de métrica provisória.

**Desafios e dores**

- Apuração do consumo de utilidades manual, descentralizada e fragmentada [<sup>1</sup>](#r1);
- Dificuldade de comparar o desempenho entre edifícios (*benchmarking*) [<sup>1</sup>](#r1);
- Dificuldade de comprovar a conformidade com critérios de certificações como o LEED [<sup>1</sup>](#r1);
- Ausência de medições contínuas, que torna invisíveis os desperdícios de água e energia [<sup>1</sup>](#r1);
- Dificuldade de comprovar métricas ambientais exigidas por clientes e investidores [<sup>1</sup>](#r1);
- Uso de ferramentas isoladas e fragmentadas de múltiplos fornecedores [<sup>1</sup>](#r1).

**Responsabilidades** [<sup>24</sup>](#r24)

- Monitorar indicadores de consumo de energia e água [<sup>1</sup>](#r1);
- Comparar o desempenho entre edifícios do portfólio (*benchmarking*) [<sup>1</sup>](#r1);
- Exportar séries históricas e elaborar relatórios e apresentações;
- Apoiar metas de descarbonização e certificações como o LEED [<sup>1</sup>](#r1);
- Avaliar iniciativas de sustentabilidade por custo, viabilidade técnica e aceitação;
- Pesquisar questões regulatórias, técnicas e de mercado relacionadas à sustentabilidade;
- Criar e manter planos e documentos de projetos de sustentabilidade;
- Ministrar treinamentos sobre sustentabilidade aos colaboradores.

**Ferramentas que usa hoje** [<sup>1</sup>](#r1), [<sup>24</sup>](#r24)

- Excel, Power BI, Tableau e SQL, para análise de dados [<sup>24</sup>](#r24);
- Outlook, Word, PowerPoint e SharePoint, para comunicação e documentos [<sup>1</sup>](#r1), [<sup>24</sup>](#r24).

**Cenários de uso**

&nbsp;&nbsp;&nbsp;&nbsp;Pedro usa a plataforma no escritório, em computador, com tempo para analisar os dados:

- **Fechamento da apuração mensal:** precisa de indicadores de energia e água normalizados por ocupante e por área para comparar os edifícios na mesma base [<sup>1</sup>](#r1);
- **Relatório ou auditoria de certificação:** exporta séries históricas padronizadas em `.csv` para analisá-las em ferramentas de BI e comprovar os números apresentados [<sup>1</sup>](#r1);
- **Consumo fora do esperado em um edifício:** vê as anomalias dos equipamentos sobre a curva de consumo para dimensionar o desvio físico de energia e água [<sup>1</sup>](#r1);
- **Apresentação de resultados:** confere a completude e a validade dos dados para não levar números distorcidos a clientes e investidores [<sup>1</sup>](#r1).

**Letramento digital**

&nbsp;&nbsp;&nbsp;&nbsp;Pedro está no nível avançado do DigComp 3.0 em quatro das cinco áreas [<sup>25</sup>](#r25): é confortável com ferramentas de análise e com a produção de relatórios. Na prática:

- **Busca, avaliação e gestão de informação (avançado):** obtém informações de diversas fontes e analisa dados de consumo para embasar decisões, com ferramentas como Power BI, Tableau e SQL;
- **Comunicação e colaboração (avançado):** mantém contato constante com pares, gestores e público externo e coordena outras pessoas ao longo dos projetos;
- **Criação de conteúdo (avançado):** produz relatórios, apresentações e indicadores que precisam ser consistentes e comprováveis;
- **Segurança, bem-estar e uso responsável (intermediário):** trabalha com dados corporativos sob perfil de acesso próprio, sem atuação especializada em segurança da informação;
- **Identificação e resolução de problemas (avançado):** avalia iniciativas, investiga desvios de consumo e decide com autonomia sobre as ações de sustentabilidade.

&nbsp;&nbsp;&nbsp;&nbsp;Para o projeto, isso significa que a interface do consultor pode oferecer séries históricas, filtros e exportação, desde que cada indicador deixe claro como foi calculado.

**Hipóteses a validar**

&nbsp;&nbsp;&nbsp;&nbsp;Por ser uma protopersona, as características de Pedro Vaz são hipóteses de trabalho, elaboradas sem pesquisa direta com usuários [<sup>18</sup>](#r18). As suposições de maior risco são:

- Pedro usa hoje as ferramentas típicas da ocupação de referência no O\*NET. *Como validar:* perguntar à JLL quais ferramentas a equipe de Sustentabilidade e ESG utiliza;
- Ele precisa de valores do impacto em reais, o que depende da homologação de tarifas pela JLL, pendência já registrada na documentação (seção 3.1.3.2, que apresenta o impacto em kWh e m³ enquanto não houver tarifas homologadas, e regra de negócio `RN06`, na seção 3.3.2, que condiciona a estimativa em reais a tarifas contratuais homologadas). *Como validar:* confirmar com a JLL a homologação das tarifas.

**Rastreabilidade JLL: Insumos Coletados do Parceiro**
- **Fonte Primária na JLL:** Reunião de *Kickoff* Institucional e Apresentação do Desafio de Sustentabilidade Predial da JLL.
- **Dores Reais Registradas da JLL:** Dificuldade extrema em fechar o balanço hídrico/energético mensal entre prédios comerciais distintos, alto tempo despendido em auditorias manuais e risco de distorção de consumo per capita decorrente da adesão pós-pandemia ao modelo de trabalho híbrido.
- **Onde Entrou na Ficha:** Seções *Desafios e dores* (apuração manual descentralizada) e *Metas* (normalização de consumos per capita e por área construída).
- **Implicação Direta na Interface EcoFluxo:** Implementação do módulo de Sustentabilidade com cálculo automático de *benchmarking* per capita e botão de exportação de relatórios auditáveis em `.csv` (RF12 e RF13).

#### Persona 2: Juliana Ribeiro, Coordenadora de *Facilities*

&nbsp;&nbsp;&nbsp;&nbsp;A Figura 6 apresenta Juliana Ribeiro, persona que representa o perfil Coordenadora de *Facilities*, nível intermediário entre o estratégico e o operacional.

<div align="center">
<sub>Figura 6 – Persona 2: Juliana Ribeiro, Coordenadora de <i>Facilities</i></sub><br>
<img src="../assets/ux/coordenadora.png" alt="Template da persona Juliana Ribeiro, Coordenadora de Facilities" width="100%"><br>
<sup>Fonte: elaborado pelos autores (2026).</sup>
</div>

**Informações**

- **Idade:** 38 anos;
- **Local de atuação:** São Paulo (SP), onde coordena três edifícios corporativos atendidos pela JLL [<sup>1</sup>](#r1);
- **Cargo:** Coordenadora de *Facilities*, responde ao Gestor de Contratos [<sup>1</sup>](#r1), [<sup>20</sup>](#r20), [<sup>21</sup>](#r21);
- **Escolaridade:** graduação em Administração e pós-graduação em Gestão de *Facilities* (ocupação de referência no O\*NET adaptada ao contexto brasileiro e alinhada à CBO) [<sup>20</sup>](#r20), [<sup>32</sup>](#r32);
- **Experiência:** 15 anos em *facilities*, 5 deles na coordenação (Job Zone 4 no O\*NET) [<sup>20</sup>](#r20);
- **Letramento digital:** avançado em duas das cinco áreas e intermediário em três (DigComp 3.0) [<sup>25</sup>](#r25).

&nbsp;&nbsp;&nbsp;&nbsp;Juliana Ribeiro tem 38 anos e é coordenadora de *facilities* na JLL, responsável pela operação de três edifícios corporativos em São Paulo [<sup>1</sup>](#r1). Começou como analista, foi supervisora de manutenção e hoje divide a semana entre o edifício onde fica sua base e visitas aos outros dois. Acompanha o plano de manutenção preventiva de cada cliente, distribui as demandas entre as equipes técnicas e reúne os números de consumo e de ocorrências que viram relatório para o gestor de contratos e para o cliente. No escritório trabalha no notebook; em campo, no celular.

> “Quero começar o dia sabendo como está cada edifício e ser avisada antes que um problema pare a operação.”
>
> *Citação fictícia, criada pela equipe.*

**Metas**

- Começar o dia sabendo como cada edifício fechou o dia anterior, para definir prioridades sem montar planilhas [<sup>1</sup>](#r1);
- Ser avisada na hora quando um problema puder parar a operação de um cliente [<sup>1</sup>](#r1);
- Entender por que o consumo de um edifício subiu, se por vazamento, defeito em equipamento ou mais pessoas no prédio [<sup>1</sup>](#r1);
- Comparar seus edifícios de forma justa, levando em conta quantas pessoas usam cada um [<sup>1</sup>](#r1).

**Necessidades**

- Um resumo diário de cada edifício, com o consumo de água e energia e o funcionamento dos equipamentos no dia anterior [<sup>1</sup>](#r1);
- Gráficos do consumo ao longo do tempo, com marcação dos momentos em que algum equipamento apresentou problema;
- Receber os alertas críticos também fora do escritório e ser avisada de novo quando ninguém tiver respondido (regra de escalonamento em 30 min) [<sup>1</sup>](#r1);
- Ver o estado dos equipamentos de todos os edifícios em uma única tela [<sup>1</sup>](#r1);
- Comparar o consumo entre edifícios por pessoa e por área, e cruzar com a ocupação de cada dia da semana [<sup>1</sup>](#r1);
- Separar o que é vazamento do que é consumo normal [<sup>1</sup>](#r1);
- Definir o que é crítico para cada cliente, já que isso muda de contrato para contrato [<sup>1</sup>](#r1);
- Confiar nos números, sabendo quando um dia ficou com dados incompletos ou quando um sensor falhou;
- Exportar os dados para montar os relatórios do cliente [<sup>1</sup>](#r1).

**Desafios e dores**

- O consumo ainda é levantado à mão pelos técnicos e chega até ela em planilhas soltas [<sup>1</sup>](#r1);
- Nas plataformas dos parceiros, vazamento e consumo aparecem misturados [<sup>1</sup>](#r1);
- Cada edifício depende de ferramentas de fornecedores diferentes, com custo, idioma e prioridades que a JLL não controla [<sup>1</sup>](#r1);
- Falhas no ar-condicionado, o equipamento que mais causa paradas, costumam ser descobertas tarde; já houve uma falha séria no *data center* de um cliente [<sup>1</sup>](#r1);
- A manutenção preventiva segue um calendário fixo, de 3, 6 ou 12 meses, mesmo quando o equipamento não precisa, e não evita as falhas entre um ciclo e outro [<sup>1</sup>](#r1);
- É difícil comparar edifícios de tamanhos e ocupações diferentes [<sup>1</sup>](#r1).

**Responsabilidades** [<sup>20</sup>](#r20), [<sup>21</sup>](#r21)

- Garantir que os edifícios estejam seguros e bem mantidos [<sup>20</sup>](#r20);
- Supervisionar a manutenção dos equipamentos, com atenção especial à climatização [<sup>1</sup>](#r1), [<sup>21</sup>](#r21);
- Definir prioridades e distribuir as demandas entre os técnicos [<sup>21</sup>](#r21);
- Acompanhar o plano de manutenção preventiva de cada cliente [<sup>1</sup>](#r1), [<sup>21</sup>](#r21);
- Preparar os relatórios de operação e de consumo para o gestor de contratos e para o cliente [<sup>1</sup>](#r1), [<sup>20</sup>](#r20);
- Controlar o orçamento de contratos, equipamentos e materiais [<sup>20</sup>](#r20);
- Treinar a equipe nos procedimentos [<sup>21</sup>](#r21).

**Ferramentas que usa hoje** [<sup>1</sup>](#r1), [<sup>20</sup>](#r20)

- Notebook com planilhas, apresentações e e-mail [<sup>20</sup>](#r20);
- Sistema de ordens de serviço da JLL, para acompanhar os chamados [<sup>1</sup>](#r1);
- Plataformas de monitoramento de parceiros, nos edifícios que as possuem [<sup>1</sup>](#r1);
- Sistema de automação predial (BMS), quando o edifício tem [<sup>1</sup>](#r1), [<sup>20</sup>](#r20);
- WhatsApp, para falar com técnicos e fornecedores (adaptação ao contexto brasileiro de comunicação operacional) [<sup>1</sup>](#r1).

**Cenários de uso**

&nbsp;&nbsp;&nbsp;&nbsp;Juliana usa a plataforma em momentos diferentes do dia, entre o escritório e as visitas aos edifícios:

- **Início do dia, no escritório (notebook):** confere como cada edifício fechou o dia anterior, vê se algum consumo saiu do esperado e define as prioridades da equipe [<sup>1</sup>](#r1);
- **Alerta crítico durante o dia:** quando um equipamento importante entra em estado crítico, o técnico recebe o alerta no celular e Juliana o vê no painel. Se ninguém confirmar o alerta em 30 minutos, ela é avisada de novo e decide se aciona apoio [<sup>1</sup>](#r1);
- **Visita a outro edifício (celular):** consulta o estado dos equipamentos daquele prédio antes de conversar com a equipe local [<sup>1</sup>](#r1);
- **Fechamento do mês (notebook):** compara o consumo dos edifícios por pessoa e por área e exporta os dados para o relatório do cliente [<sup>1</sup>](#r1).

**Letramento digital**

&nbsp;&nbsp;&nbsp;&nbsp;Juliana está no nível avançado do DigComp 3.0 em duas das cinco áreas e no intermediário em três [<sup>25</sup>](#r25). Na prática:

- **Busca, avaliação e gestão de informação (intermediário):** reúne sozinha as planilhas dos técnicos e os dados das plataformas dos parceiros nos relatórios de rotina, mas recorre à equipe técnica quando precisa investigar um número que não fecha;
- **Comunicação e colaboração (avançado):** coordena técnicos, fornecedores, gestor e cliente por e-mail, telefone, mensagens (WhatsApp) e reuniões on-line;
- **Criação de conteúdo (intermediário):** monta relatórios e apresentações a partir de modelos, sem automatizar a coleta dos dados;
- **Segurança, bem-estar e uso responsável (intermediário):** segue as regras da empresa sobre acesso e sigilo dos dados dos clientes;
- **Identificação e resolução de problemas (avançado):** escolhe e combina ferramentas digitais com autonomia para resolver problemas variados, como buscar outra fonte de dados quando a plataforma de um parceiro falha ou montar um controle próprio em planilha, mas não configura sistemas.

&nbsp;&nbsp;&nbsp;&nbsp;Para o projeto, isso significa que Juliana não terá dificuldade com gráficos e filtros, mas precisa de telas que mostrem o essencial primeiro, porque divide a atenção entre ligações, mensagens e reuniões.

**Hipóteses a validar**

&nbsp;&nbsp;&nbsp;&nbsp;Por ser uma protopersona, as características de Juliana Ribeiro são hipóteses de trabalho, elaboradas sem pesquisa direta com usuários [<sup>18</sup>](#r18). As suposições de maior risco são:
- O que a JLL considera crítico, aquilo que para o negócio, é o mesmo que a plataforma classifica como crítico [<sup>1</sup>](#r1). *Como validar:* pedir à JLL os critérios de criticidade de um cliente;
- É a coordenação que compara edifícios de clientes diferentes, e não o gestor de contratos [<sup>1</sup>](#r1). *Como validar:* perguntar à JLL quem usa essa comparação e para qual decisão;
- A forma proposta para tratar dados ausentes dos sensores atende a coordenação, já que a JLL deixou o tema em aberto [<sup>1</sup>](#r1). *Como validar:* mostrar à JLL um exemplo de dia com dados incompletos.

**Rastreabilidade JLL: Insumos Coletados do Parceiro**
- **Fonte Primária na JLL:** Reunião de *kickoff* e Sprint Reviews com a JLL.
- **Dores Reais Registradas da JLL:** Sobrecarga na gestão de múltiplos edifícios com sistemas heterogêneos, tempo excessivo despendido na triagem de alarmes falsos gerados por picos pontuais de demanda e ausência de uma visão unificada correlacionando anomalias térmicas/vibratórias em *chillers* com picos de consumo elétrico.
- **Onde Entrou na Ficha:** Seções *Desafios e dores* (divisão de atenção entre múltiplos chamados e mensagens) e *Metas* (redução do tempo de resposta sem inundação de notificações repetitivas).
- **Implicação Direta na Interface EcoFluxo:** Dashboard gerencial desktop com gráfico temporal integrado (sobreposição de anomalias sobre consumo físico), histerese de 60 minutos para supressão de alarmes redundantes e escala de criticidade Tier 1 para *chillers* e bombas (RF07, RF08 e RF11).

#### Persona 3: Marcos Oliveira, Técnico de Manutenção Predial

&nbsp;&nbsp;&nbsp;&nbsp;A Figura 7 apresenta Marcos Oliveira, persona que representa o perfil Técnico de Manutenção Predial, nível operacional da solução.

<div align="center">
<sub>Figura 7 – Persona 3: Marcos Oliveira, Técnico de Manutenção Predial</sub><br>
<img src="../assets/ux/tecnico.png" alt="Template da persona Marcos Oliveira, Técnico de Manutenção Predial" width="100%"><br>
<sup>Fonte: elaborado pelos autores (2026).</sup>
</div>

**Informações**

- **Idade:** 34 anos;
- **Local de atuação:** edifício corporativo atendido pela JLL em São Paulo (SP), onde atua como residente [<sup>1</sup>](#r1);
- **Cargo:** Técnico de Manutenção Predial (elétrica, hidráulica e climatização), responde à Coordenadora de *Facilities* [<sup>1</sup>](#r1), [<sup>22</sup>](#r22), [<sup>23</sup>](#r23);
- **Escolaridade:** curso técnico em Refrigeração e Climatização, com os treinamentos de segurança em eletricidade (NR-10 [<sup>65</sup>](#r65)) e de trabalho em altura (NR-35 [<sup>66</sup>](#r66)); cursa Eletrotécnica à noite (habilitação técnica brasileira adaptada do O\*NET e alinhada à CBO) [<sup>22</sup>](#r22), [<sup>23</sup>](#r23), [<sup>32</sup>](#r32);
- **Experiência:** 14 anos em manutenção predial, 10 deles como técnico (Job Zone 3 no O\*NET) [<sup>23</sup>](#r23);
- **Letramento digital:** intermediário em duas das cinco áreas e básico em três (DigComp 3.0) [<sup>25</sup>](#r25).

&nbsp;&nbsp;&nbsp;&nbsp;Marcos Oliveira tem 34 anos e é técnico de manutenção residente em um edifício corporativo atendido pela JLL em São Paulo [<sup>1</sup>](#r1). Começou como auxiliar de manutenção e, depois do curso técnico, passou a trabalhar com ar-condicionado em prédios de escritórios. Hoje executa as manutenções preventivas, atende as ocorrências do prédio e anota à mão o consumo de água e energia nos medidores [<sup>1</sup>](#r1). Passa a maior parte do turno em casa de máquinas, subsolos e áreas técnicas, com o celular como principal canal com a coordenação [<sup>1</sup>](#r1).

> “Preciso saber na hora que um equipamento saiu do normal, para agir antes que ele pare.”
>
> *Citação fictícia, criada pela equipe.*

**Metas**

- Ficar sabendo na hora quando um equipamento sair do normal, para chegar antes que ele pare [<sup>1</sup>](#r1);
- Atender primeiro o que é mais grave, sem receber o mesmo alerta várias vezes [<sup>1</sup>](#r1);
- Saber, antes de descer à casa de máquinas, se o problema está no equipamento ou no sensor;
- Deixar de anotar o consumo à mão [<sup>1</sup>](#r1).

**Necessidades**

- Alertas no celular, na hora, com o equipamento, o local, o valor medido e a gravidade [<sup>1</sup>](#r1);
- Uma tela simples, só com a lista de alertas, sem gráficos;
- Alertas críticos em destaque, com prioridade para ar-condicionado, *chillers* e bombas [<sup>1</sup>](#r1);
- Saber se o problema é do equipamento, do sensor ou da conexão;
- Ser avisado mesmo com o celular no bolso, por som ou vibração [<sup>1</sup>](#r1);
- Conseguir usar a plataforma com sinal fraco em subsolos e áreas técnicas [<sup>1</sup>](#r1);
- Confirmar que viu o alerta com poucos toques, mesmo de luvas de proteção (EPI) [<sup>1</sup>](#r1);
- Imprimir uma ficha do alerta no computador do prédio e consultar o histórico do equipamento, sem abrir uma ordem de serviço paralela no sistema da JLL [<sup>1</sup>](#r1).

**Desafios e dores**

- O consumo de água e energia ainda é levantado à mão nos medidores [<sup>1</sup>](#r1);
- Falhas no ar-condicionado costumam ser descobertas quando o equipamento já parou [<sup>1</sup>](#r1);
- A manutenção preventiva segue um calendário fixo de 3, 6 ou 12 meses, mesmo quando o equipamento não precisa [<sup>1</sup>](#r1);
- O sinal de celular e de internet é fraco em várias áreas do prédio (subsolos e casas de máquinas) [<sup>1</sup>](#r1);
- Ferramentas com muitos gráficos e telas cheias não funcionam no celular em campo; ele prefere algo simples, focado em alertas;
- A mesma ocorrência precisa ser registrada em vários lugares: na mensagem para a coordenação, no sistema de ordens de serviço da JLL e no papel [<sup>1</sup>](#r1).

**Responsabilidades** [<sup>22</sup>](#r22), [<sup>23</sup>](#r23)

- Executar o plano de manutenção preventiva do cliente, em ciclos de 3, 6 ou 12 meses, com inspeção de motores e correias, troca de filtros e limpeza do ar-condicionado [<sup>1</sup>](#r1), [<sup>22</sup>](#r22);
- Diagnosticar falhas, consultando manuais e diagramas dos fabricantes [<sup>22</sup>](#r22), [<sup>23</sup>](#r23);
- Testar circuitos e componentes elétricos e trocar o que estiver com defeito [<sup>23</sup>](#r23);
- Procurar vazamentos em tubulações e conexões [<sup>23</sup>](#r23);
- Conversar com os ocupantes sobre problemas de climatização [<sup>22</sup>](#r22);
- Registrar os serviços no sistema de ordens de serviço e imprimir o chamado quando necessário [<sup>1</sup>](#r1);
- Levantar o consumo de água e energia nos medidores [<sup>1</sup>](#r1).

**Ferramentas que usa hoje** [<sup>1</sup>](#r1), [<sup>22</sup>](#r22), [<sup>23</sup>](#r23)

- Celular, com WhatsApp e e-mail (adaptação ao contexto brasileiro de comunicação operacional) [<sup>1</sup>](#r1);
- Computador do prédio, para consultar e imprimir chamados no sistema de ordens de serviço da JLL [<sup>1</sup>](#r1);
- Planilhas, para lançar as leituras de consumo [<sup>1</sup>](#r1);
- Sistema de automação predial (BMS), quando o prédio tem [<sup>1</sup>](#r1), [<sup>22</sup>](#r22);
- Multímetro, alicate amperímetro e termômetro [<sup>22</sup>](#r22), [<sup>23</sup>](#r23).

**Cenários de uso**

&nbsp;&nbsp;&nbsp;&nbsp;Marcos usa a plataforma quase sempre no celular, em pé e entre um atendimento e outro:

- **Ronda e preventivas (celular):** está com as mãos ocupadas, muitas vezes de luvas, e só olha o celular quando ele vibra. Precisa entender o alerta em poucos segundos [<sup>1</sup>](#r1);
- **Alerta crítico (celular):** quando um *chiller* ou uma bomba entra em estado crítico, recebe o alerta na hora, com o local e o valor medido, e confirma que vai atender. A coordenadora vê o mesmo alerta no painel dela [<sup>1</sup>](#r1);
- **Casa de máquinas ou subsolo (barulho e sinal fraco):** precisa ver o último estado do equipamento mesmo quando a conexão cai [<sup>1</sup>](#r1);
- **Depois do atendimento (computador do prédio):** imprime a ficha do alerta para registrar o atendimento no sistema de ordens de serviço da JLL [<sup>1</sup>](#r1).

**Letramento digital**

&nbsp;&nbsp;&nbsp;&nbsp;Marcos está no nível intermediário do DigComp 3.0 em duas das cinco áreas e no básico em três [<sup>25</sup>](#r25): faz bem tarefas digitais conhecidas, mas não lida bem com telas complexas. Na prática:

- **Busca, avaliação e gestão de informação (básico):** encontra manuais e vídeos técnicos dos equipamentos que já conhece, às vezes com ajuda, e não costuma conferir se uma leitura digital é confiável;
- **Comunicação e colaboração (intermediário):** usa telefone, e-mail e WhatsApp todos os dias para reportar ocorrências e mandar fotos;
- **Criação de conteúdo (básico):** preenche chamados e planilhas prontas, seguindo modelos;
- **Segurança, bem-estar e uso responsável (básico):** segue as regras de senha da empresa, mas pode compartilhar fotos de áreas técnicas do cliente em grupos sem pensar no sigilo;
- **Identificação e resolução de problemas (intermediário):** resolve sozinho problemas simples do celular, como reconectar a rede, e pede ajuda no resto.

&nbsp;&nbsp;&nbsp;&nbsp;Para o projeto, isso significa que a tela do técnico precisa ser direta: poucos botões, textos curtos e o alerta mais grave sempre no topo.

**Hipóteses a validar**

&nbsp;&nbsp;&nbsp;&nbsp;Por ser uma protopersona, as características de Marcos Oliveira são hipóteses de trabalho, elaboradas sem pesquisa direta com usuários [<sup>18</sup>](#r18). A suposição de maior risco é:

- Há sinal suficiente na casa de máquinas e no subsolo para receber alertas. *Como validar:* perguntar à JLL.

**Rastreabilidade JLL: Insumos Coletados do Parceiro**
- **Fonte Primária na JLL:** Reunião de *kickoff* e Sprint Reviews com a JLL.
- **Dores Reais Registradas da JLL:** Desgaste físico em rondas manuais exaustivas por subsolos e barriletes escuros, anotações em prancheta de papel sujeitas a erros de digitação e rasuras, dificuldade de comunicação em áreas com sombra de sinal celular e desconhecimento precoce de falhas mecânicas (descobertas apenas após reclamação de ocupantes ou quebra total).
- **Onde Entrou na Ficha:** Seções *Desafios e dores* (apuração manual nos medidores e falhas descobertas tardiamente), *Metas* (eliminar anotações em papel) e *Cenários de uso* (atendimento em áreas ruidosas e com luvas).
- **Implicação Direta na Interface EcoFluxo:** Interface mobile responsiva focada estritamente em fila de ocorrências (sem gráficos densos), cartões com semáforo visual de alta legibilidade, display LCD local para leitura física direta no barrilete e mecanismo de buffer offline para retenção de dados durante perda de sinal (RF01, RF03 e RF08).

### 3.2.2. Jornada do Usuário e Storyboard

#### Metodologia e Processo de Construção dos Artefatos de UX

&nbsp;&nbsp;&nbsp;&nbsp;O mapeamento da experiência do usuário no projeto EcoFluxo foi concebido com base nos preceitos do *Design Thinking* e do design centrado no usuário (*User-Centered Design*, UCD) [<sup>16</sup>](#r16), [<sup>27</sup>](#r27), com foco exclusivo nas demandas operacionais da persona principal, **Marcos Oliveira** (Técnico de Manutenção Predial), e suas interações com as personas secundárias **Juliana Ribeiro** (Coordenadora de *Facilities*) e **Pedro Vaz** (Consultor de Sustentabilidade).

&nbsp;&nbsp;&nbsp;&nbsp;Para assegurar profundidade analítica, rastreabilidade técnica e coerência narrativa, o processo de construção dos artefatos seguiu quatro etapas estruturadas:

1. **Definição de escopo e recorte operacional:** A equipe delimitou o início da jornada no momento da abertura do turno técnico matutino (inspeção e leitura de utilidades) e o término no fechamento do chamado técnico (registro formal da ocorrência). Esse recorte permitiu capturar o ciclo completo de um dia de trabalho real, desde a rotina preventiva até o tratamento de anomalias críticas em campo;
2. **Construção e customização dos templates de jornada:** Em vez de utilizar modelos genéricos de mercado, a equipe elaborou um template específico para o contexto predial e IoT industrial, estruturado em cinco fases cronológicas e avaliado em nove dimensões sistemáticas: o que muda entre os cenários, ações executadas, interferência de outros atores, pensamento verbalizado, sentimento na escala de Likert de -2 (vale de frustração) a +2 (pico de satisfação), *touchpoints* tecnológicos, resposta esperada da plataforma, pontos de atenção para testes de campo e melhorias ancoradas diretamente nos Requisitos Funcionais ([RF01](#rf01) a [RF13](#rf13));
3. **Desenvolvimento do roteiro textual do *storyboard*:** Com base no mapa da jornada futura, foi elaborado um roteiro sequencial em seis cenas cronológicas (seguindo as diretrizes metodológicas do Nielsen Norman Group e de Buxton [<sup>27</sup>](#r27), [<sup>28</sup>](#r28)), detalhando o ambiente físico (iluminação, ruído, sinal Wi-Fi), as circunstâncias de uso com EPIs em campo, as decisões técnicas da persona, o comportamento reativo da aplicação móvel/IoT e as diretrizes estéticas e de enquadramento para a posterior ilustração gráfica dos quadros;
4. **Validação cruzada e matriz de transformação (De ➔ Para):** Os artefatos foram confrontados em uma matriz comparativa de transformação operacional (Quadro 1), assegurando que cada dor diagnosticada na jornada atual possua uma resposta funcional explícita na jornada futura e no *storyboard*.

#### Jornada Atual do Usuário: Marcos Oliveira (Técnico de Manutenção Predial)

&nbsp;&nbsp;&nbsp;&nbsp;O mapeamento da jornada atual retrata a rotina operacional de **Marcos Oliveira** (34 anos, Técnico de Manutenção Predial residente em um edifício corporativo atendido pela JLL em São Paulo) **antes da implementação da plataforma EcoFluxo**. A análise evidencia como a ausência de monitoramento contínuo e a dependência de controles manuais impactam sua tomada de decisão em campo e se conectam às demais personas da operação: **Juliana Ribeiro** (Coordenadora de *Facilities*) e **Pedro Vaz** (Consultor de Sustentabilidade). A Figura 8 apresenta o mapa visual consolidado dessa experiência.

<div align="center">
<sub>Figura 8 – Mapa visual da jornada atual: Marcos Oliveira, Técnico de Manutenção Predial</sub><br>
<img src="../assets/ux/mapa-jornada-atual-marcos.png" alt="Mapa visual da jornada atual de Marcos Oliveira, Técnico de Manutenção Predial" width="100%"><br>
<sup>Fonte: elaborado pelos autores (2026).</sup>
</div>

**Escopo e recorte da jornada atual**

- **Persona principal:** Marcos Oliveira, Técnico de Manutenção Predial (seção 3.2.1);
- **Contexto operacional:** consumo de água e energia anotado à mão nos medidores, manutenção preventiva guiada exclusivamente por calendário fixo e baixo monitoramento automatizado dos ativos críticos;
- **Início da jornada (Começa):** início do turno, na saída para a ronda técnica de inspeção e leitura dos medidores;
- **Final da jornada (Termina):** conclusão do registro formal do atendimento realizado em campo.

##### Síntese dos Problemas Centrais e Formas de Sinalização na Rotina Atual

&nbsp;&nbsp;&nbsp;&nbsp;Para delimitar com clareza o problema concreto enfrentado na gestão de *facilities* da JLL e evitar dispersão de escopo, a equipe mapeou os problemas centrais enfrentados no cotidiano predial e analisou criticamente **como esses problemas são sinalizados hoje** (antes da plataforma EcoFluxo):

1. **Sinalização Tardia por Reclamação de Ocupantes (O *Chiller* já Parou):**
   - *Como é sinalizado hoje:* O técnico não recebe nenhum aviso prévio. A sinalização ocorre quando os ocupantes de um andar corporativo telefonam furiosos para a recepção predial relatando que o ar-condicionado parou e a temperatura interna subiu rapidamente. A Coordenadora de *Facilities* (Juliana) telefona em tom de urgência cobrando Marcos, que precisa interromper suas tarefas e correr para a casa de máquinas sob forte estresse.
   - *Problema raiz:* Ausência de sensoriamento contínuo de temperatura de carcaça e corrente elétrica no maquinário crítico (*Tier 1*). Quando o ocupante percebe o calor, o compressor já desarmou por sobrecarga térmica ou mecânica há dezenas de minutos.
2. **Sinalização Tardia por Percepção Sensorial Acidental (Vazamento Invisível):**
   - *Como é sinalizado hoje:* O vazamento de água na tubulação ou transbordamento em reservatório não possui alarme sonoro nem aviso digital. Marcos só descobre o problema se passar por acaso perto do barrilete durante a ronda e avistar poças de água no piso ou ouvir o ruído de gotejamento contínuo. Vazamentos ocorridos na madrugada passam despercebidos por horas até o início do turno matutino.
   - *Problema raiz:* Inexistência de telemetria volumétrica contínua e ausência de algoritmos que identifiquem consumo persistente em períodos noturnos de ocupação nula.
3. **Sinalização Ambígua em Áreas Técnicas Remotas (Dúvida Instrumental):**
   - *Como é sinalizado hoje:* Ao chegar à casa de máquinas ou subsolo escuro, sem sinal celular ou Wi-Fi estável, Marcos encontra medições oscilantes no painel local e não sabe distinguir se o defeito é um colapso mecânico iminente ou um sensor descalibrado/fio solto. O suporte telefônico do fornecedor é inacessível no subsolo.
   - *Problema raiz:* Falta de isolamento automático de falhas instrumentais (`STATUS_SENSOR_FAULT`) e inexistência de retenção local de dados (*buffer offline*).
4. **Sinalização Fragmentada e Burocracia Manual Triplicada:**
   - *Como é sinalizado hoje:* Leituras de consumo anotadas a lápis em prancheta de papel. Após o atendimento de emergência, a formalização exige que o técnico envie fotos e mensagens no grupo de WhatsApp, preencha a ficha física em papel e depois transcreva tudo no computador no sistema corporativo de ordens de serviço (OS) da JLL.
   - *Problema raiz:* Falta de uma ficha técnica integrada com dados de telemetria auditáveis, gerando retrabalho e risco de erros de transcrição que afetam os relatórios ESG da JLL.

**Detalhamento das fases da jornada atual**

1. **Etapa 1: Ronda e leituras**
   - **Ações realizadas:** percorre as áreas técnicas do edifício no início do turno e anota à mão o consumo de água e energia diretamente nos medidores para posterior transcrição;
   - **Quem interfere:** **Juliana** envia mudanças de prioridade pelo WhatsApp enquanto Marcos já está em deslocamento, obrigando-o a reorganizar a ronda no meio do percurso; **Pedro** depende dessas anotações manuais de consumo, de modo que qualquer erro de leitura ou digitação chega diretamente ao relatório ESG;
   - **Pensamento:** *“Preciso registrar cada leitura corretamente.”*;
   - **Sentimento (escala de -2 a +2):** **Sobrecarregado (-1)**, pelo acúmulo entre a coleta manual de medidores e o redirecionamento constante de tarefas via mensagens;
   - **Touchpoints utilizados:** papel (prancheta de anotação) e planilhas de controle;
   - **Principais dificuldades (dores):** o consumo é anotado manualmente em campo e transcrito depois, fazendo com que um erro humano de leitura ou digitação se torne dado oficial da operação;
   - **Oportunidade de melhoria:** coletar automaticamente o consumo de água e energia, eliminando a leitura manual em prancheta ([RF03](#rf03), [RF04](#rf04)).

2. **Etapa 2: Preventiva do calendário**
   - **Ações realizadas:** executa a manutenção preventiva prevista no cronograma periódico do edifício, mesmo em ativos que operam sem sinais de anomalia ou necessidade real de intervenção;
   - **Quem interfere:** **Juliana** exige o cumprimento estrito do calendário contratual do cliente, levando Marcos a realizar a intervenção preventiva ainda que a considere desnecessária naquele momento;
   - **Pensamento:** *“Este equipamento não apresentava desvio de consumo.”*;
   - **Sentimento (escala de -2 a +2):** **Neutro (0)**, por cumprir um procedimento rotineiro e previsível, porém sem percepção de ganho prático imediato;
   - **Touchpoints utilizados:** multímetro e alicate amperímetro;
   - **Principais dificuldades (dores):** o calendário fixo de manutenção ignora a condição real de operação e de consumo dos equipamentos, consumindo tempo técnico em ativos saudáveis enquanto desvios em outros pontos não são monitorados;
   - **Oportunidade de melhoria:** definir a prioridade de atuação técnica com base na condição operacional real dos ativos ([RF07](#rf07), [RF08](#rf08)).

3. **Etapa 3 (Crítica): Desvio de consumo**
   - **Ações realizadas:** só identifica a ocorrência de um desvio de consumo ou falha operacional depois que o problema já se instalou e afetou o edifício;
   - **Quem interfere:** um **ocupante** relata anormalidade no fornecimento de água, energia ou climatização (sendo essa reclamação a única forma pela qual Marcos toma conhecimento do desvio), e **Juliana** telefona imediatamente para cobrar uma solução, fazendo com que Marcos interrompa a preventiva em andamento e se desloque às pressas;
   - **Pensamento:** *“Eu deveria ter sido avisado antes.”*;
   - **Sentimento (escala de -2 a +2):** **Vale de frustração: Pressionado (-2)**, por atuar de forma puramente reativa e sob cobrança direta da coordenação e dos ocupantes;
   - **Touchpoints utilizados:** celular e WhatsApp;
   - **Principais dificuldades (dores):** inexistência de aviso prévio antes que o desvio se agrave, gerando risco direto de interrupção no fornecimento ou parada de ativos críticos (*Tier 1*);
   - **Oportunidade de melhoria:** emitir alerta direto no celular do técnico assim que o desvio for detectado, antes que o problema interrompa a operação ([RF08](#rf08)).

4. **Etapa 4: Diagnóstico em campo**
   - **Ações realizadas:** desloca-se até a casa de máquinas ou subsolo e consulta o manual técnico do equipamento, em ambiente com sinal de rede fraco, para tentar localizar a causa da anormalidade;
   - **Quem interfere:** o **fornecedor** demora a atender o telefone para suporte especializado, deixando Marcos parado aguardando retorno, enquanto **Juliana** solicita uma previsão de normalização para a qual ele ainda não tem resposta;
   - **Pensamento:** *“O problema é do equipamento ou do sensor?”*;
   - **Sentimento (escala de -2 a +2):** **Inseguro (-1)**, pela dificuldade de comunicação no subsolo e pela dúvida entre um defeito físico real do ativo e uma falha de leitura instrumental;
   - **Touchpoints utilizados:** manual técnico, sistema de automação predial (BMS) e multímetro;
   - **Principais dificuldades (dores):** sinal de conectividade fraco nas áreas técnicas e ausência de distinção clara entre falha de sensor e desvio real de consumo ou operação do equipamento;
   - **Oportunidade de melhoria:** separar automaticamente falhas de leitura/sensor de anomalias reais do equipamento, mantendo as informações acessíveis mesmo em locais com oscilação de rede ([RF03](#rf03), [RF06](#rf06)).

5. **Etapa 5: Registro**
   - **Ações realizadas:** após restabelecer a normalidade do ativo, registra a mesma ocorrência em três canais distintos: no WhatsApp para a coordenação, no sistema corporativo de ordens de serviço (OS) e no formulário em papel;
   - **Quem interfere:** **Juliana** solicita o relatório detalhado da ocorrência para acompanhamento gerencial, exigindo que Marcos repita o preenchimento das informações em mais um local;
   - **Pensamento:** *“Preciso registrar a mesma ocorrência novamente.”*;
   - **Sentimento (escala de -2 a +2):** **Pico relativo de alívio: Aliviado, porém cansado (+1)**, pois a falha técnica foi contornada em campo, mas o encerramento do chamado impõe retrabalho administrativo no fim do atendimento;
   - **Touchpoints utilizados:** WhatsApp, sistema de OS da JLL e papel;
   - **Principais dificuldades (dores):** fragmentação e triplicidade de registro da mesma ocorrência em vários canais desconectados;
   - **Oportunidade de melhoria:** registrar as informações da ocorrência uma única vez por meio de uma ficha técnica padronizada que apoie o lançamento na OS sem criar fluxos paralelos ([RF09](#rf09)).

**Picos de satisfação e vales de frustração**

- **Vale de frustração (-2, Pressionado, na Etapa 3):** ocorre quando o desvio de consumo ou falha só é descoberto a partir da reclamação de um ocupante e da ligação de cobrança da coordenação. A ausência de alertas preventivos expõe o técnico ao desgaste de interromper sua rotina sob urgência para conter um problema que já impactou o edifício;
- **Pico relativo de satisfação/alívio (+1, Aliviado, porém cansado, na Etapa 5):** ocorre na conclusão do reparo e no encerramento do chamado. Embora haja satisfação pelo restabelecimento do serviço técnico, a experiência não atinge satisfação plena (+2) devido ao desgaste acumulado no diagnóstico às cegas (Etapa 4) e à obrigação de repetir o mesmo registro no WhatsApp, no sistema de OS e no papel.

**Insights extraídos da jornada atual**

- **Diagnóstico (atuação reativa):** na rotina atual, Marcos só toma conhecimento do desvio de consumo ou da falha operacional quando alguém reclama, chegando ao equipamento depois que a anomalia já escalou;
- **Emoção (cobrança sem visibilidade):** o momento mais crítico da experiência do usuário em campo é ser cobrado por uma anormalidade que ele não dispunha de meios para enxergar antecipadamente;
- **Direcionamento para a solução:** para transformar essa jornada sem sobrecarregar a operação, a solução deve avisar o técnico no celular antes que o desvio se torne crítico ([RF08](#rf08)), diferenciar falha de sensor de anomalia real do equipamento ([RF06](#rf06)) e consolidar os dados do evento para que o registro seja feito uma única vez ([RF09](#rf09)).

#### Jornada Futura do Usuário: Marcos Oliveira (Técnico de Manutenção Predial)

&nbsp;&nbsp;&nbsp;&nbsp;O mapeamento da jornada futura retrata a rotina operacional de **Marcos Oliveira** (34 anos, Técnico de Manutenção Predial) **após a implementação da plataforma EcoFluxo**. A análise demonstra a transformação do seu trabalho diário: a rotina física e os procedimentos técnicos essenciais são preservados, mas a atuação reativa dá lugar à previsibilidade e à priorização orientada a dados em tempo real. Os dados de consumo e integridade dos ativos críticos fluem diretamente para o celular do técnico e para o painel de **Juliana Ribeiro** (Coordenadora de *Facilities*), alimentando simultaneamente a base estratégica de sustentabilidade acompanhada por **Pedro Vaz** (Consultor de Sustentabilidade). A Figura 9 apresenta o mapa visual consolidado dessa experiência futura.

<div align="center">
<sub>Figura 9 – Mapa visual da jornada futura: Marcos Oliveira, Técnico de Manutenção Predial</sub><br>
<img src="../assets/ux/jornada-futura-tecnico.png" alt="Mapa visual da jornada futura de Marcos Oliveira, Técnico de Manutenção Predial" width="100%"><br>
<sup>Fonte: elaborado pelos autores (2026).</sup>
</div>

**Escopo e recorte da jornada futura**

- **Persona principal:** Marcos Oliveira, Técnico de Manutenção Predial (seção 3.2.1);
- **Contexto operacional:** sensores nos equipamentos críticos enviam continuamente dados de consumo de água e energia e alertas ao celular do técnico;
- **Início da jornada (Começa):** início do turno, na saída para a ronda técnica;
- **Final da jornada (Termina):** conclusão do registro formal do atendimento (registro único).

**Detalhamento das fases da jornada futura**

1. **Etapa 1: Ronda sem prancheta (Automatizada)**
   - **O que muda:** coleta de dados de utilidades automatizada, eliminando a apuração manual em campo;
   - **Ações realizadas:** realiza a ronda técnica de inspeção física sem prancheta;
   - **Quem interfere:** **Juliana** consulta o resumo do consumo do dia anterior diretamente no painel gerencial e dispensa o envio da planilha, permitindo que Marcos ganhe tempo na ronda; **Pedro** recebe dados de consumo padronizados e validados, de modo que o erro humano de anotação e transcrição deixa de existir;
   - **Pensamento:** *“A ronda não exige mais prancheta.”*;
   - **Sentimento (escala de -2 a +2):** **Confiante (+1)**, pelo ganho de produtividade e pelo fim do controle burocrático em papel;
   - **Touchpoints utilizados:** celular e aplicativo com notificações/alertas do EcoFluxo;
   - **Resposta da plataforma EcoFluxo:** consumo de água e energia coletado automaticamente pelos sensores;
   - **Pontos de atenção:** cobertura de telemetria automatizada limitada aos equipamentos instrumentados com sensores;
   - **Melhorias alcançadas:** fim da apuração manual de medidores (meta de 95% de coleta automática, ancorada em [RF03](#rf03) e [RF04](#rf04)).

2. **Etapa 2: Prioridade pela condição real (Otimizada)**
   - **O que muda:** fila de atuação técnica definida pelo estado operacional real dos ativos, superando a rigidez do calendário fixo;
   - **Ações realizadas:** segue a fila de alertas priorizada gerada pelo sistema;
   - **Quem interfere:** **Juliana** distribui as demandas operacionais orientando-se pelo mesmo estado dos equipamentos que Marcos visualiza, garantindo que as prioridades da coordenação e a fila de trabalho do técnico coincidam;
   - **Pensamento:** *“A fila coincide com as prioridades da coordenação.”*;
   - **Sentimento (escala de -2 a +2):** **No controle (+1)**, sabendo exatamente quais equipamentos demandam intervenção preventiva ou corretiva;
   - **Touchpoints utilizados:** celular e alertas;
   - **Resposta da plataforma EcoFluxo:** fila ordenada com o alerta mais grave sempre posicionado no topo, sem alarmes repetidos ou redundâncias;
   - **Pontos de atenção:** alertas automatizados para manutenções preventivas baseadas em desgaste/ciclo de operação ficam previstos para a evolução pós-MVP;
   - **Melhorias alcançadas:** atendimento priorizado pela condição física e operacional real dos ativos ([RF07](#rf07), [RF08](#rf08)).

3. **Etapa 3 (Era Crítica): Alerta antes do desvio (Transformada)**
   - **O que muda:** o alerta chega antes do agravamento da falha ou desvio, convertendo uma atuação antes caótica em preventiva;
   - **Ações realizadas:** confirma a ciência do alerta recebido com poucos toques no celular, em tela pensada para uso mesmo com luvas;
   - **Quem interfere:** **Juliana** visualiza simultaneamente o mesmo alerta no painel de controle e não precisa telefonar para cobrar Marcos; caso ele não confirme o recebimento do alerta em até 30 minutos, Juliana é avisada automaticamente pelo sistema para acionar apoio técnico;
   - **Pensamento:** *“Há tempo para agir.”*;
   - **Sentimento (escala de -2 a +2):** **Pico de satisfação: No controle (+2)**, revertendo o antigo vale emocional (-2) ao atuar de forma proativa antes que o problema cause impacto no edifício;
   - **Touchpoints utilizados:** celular e alertas;
   - **Resposta da plataforma EcoFluxo:** alerta detalhado identificando o equipamento, sua localização, o valor medido e o nível de gravidade;
   - **Pontos de atenção:** os limites de disparo e o prazo de tolerância de 30 minutos são preliminares e serão calibrados durante os testes práticos;
   - **Melhorias alcançadas:** menor risco de interrupção no fornecimento e mitigação de paradas não programadas em ativos críticos (*Tier 1*) via alertas antecipados ([RF08](#rf08)).

4. **Etapa 4: Diagnóstico direcionado (Aprimorada)**
   - **O que muda:** a causa raiz da anormalidade é identificada com maior segurança e rapidez;
   - **Ações realizadas:** diagnostica a anomalia em campo já sabendo previamente o que investigar;
   - **Quem interfere:** o **fornecedor** de manutenção especializada só é acionado quando o problema é comprovadamente de defeito do equipamento, permitindo que Marcos telefone sabendo exatamente o que solicitar;
   - **Pensamento:** *“Já sei o que investigar.”*;
   - **Sentimento (escala de -2 a +2):** **Seguro (+1)**, respaldado por dados objetivos sobre o estado dos componentes;
   - **Touchpoints utilizados:** celular e módulo de estado dos ativos;
   - **Resposta da plataforma EcoFluxo:** classificação do status operacional do ativo (*Normal*, *Atenção*, *Crítico* ou *Desconectado*);
   - **Pontos de atenção:** a usabilidade e sincronização em áreas de conectividade restrita (subsolo e casa de máquinas) ainda dependem de validação presencial com a JLL;
   - **Melhorias alcançadas:** falha de leitura de sensor claramente separada de anomalia real do equipamento ([RF06](#rf06)), com tolerância a oscilação de sinal via buffer offline ([RF03](#rf03)).

5. **Etapa 5: Registro único (Simplificada)**
   - **O que muda:** registro da intervenção técnica executado uma única vez, eliminando retrabalhos administrativos;
   - **Ações realizadas:** imprime a ficha técnica do atendimento e registra a conclusão na ordem de serviço (OS) corporativa da JLL;
   - **Quem interfere:** **Juliana** acompanha a confirmação registrada em tempo real no painel de *facilities*, sem necessidade de exigir relatório manual por WhatsApp; **Pedro** utiliza o histórico automatizado de consumo e eventos, sem demandar repasse manual de dados por Marcos;
   - **Pensamento:** *“Registro uma única vez e concluo.”*;
   - **Sentimento (escala de -2 a +2):** **Aliviado (+1)**, com a finalização do chamado de forma rápida e sem burocracia duplicada;
   - **Touchpoints utilizados:** computador do prédio e sistema corporativo de OS da JLL;
   - **Resposta da plataforma EcoFluxo:** ficha técnica consolidada do alerta disponível para consulta e impressão;
   - **Pontos de atenção:** a plataforma EcoFluxo não substitui o sistema de OS corporativo da JLL, funcionando como geradora da evidência técnica;
   - **Melhorias alcançadas:** registro único e padronizado via emissão de ficha técnica ([RF09](#rf09)), eliminando a triplicidade e o repasse manual de informações para relatórios corporativos ([RF10](#rf10), [RF13](#rf13)).

**Picos de satisfação e estabilidade emocional**

- **Pico de satisfação (+2, No controle, na Etapa 3):** representa a grande virada operacional proporcionada pela solução. Ao receber o alerta com antecedência, Marcos deixa de ser surpreendido por ligações de cobrança decorrentes de queixas de ocupantes, obtendo controle total da situação antes da ocorrência de paradas críticas;
- **Consistência emocional positiva (+1):** diferentemente da jornada atual (que acumulava sentimentos negativos e sobrecarga), todas as demais etapas sustentam percepção positiva (+1: Confiante, No controle, Seguro e Aliviado), refletindo a eliminação da prancheta, alinhamento transparente com a coordenação e encerramento sem retrabalho.

##### Design Emocional e Curva Ideal de Sentimentos da Jornada Futura

&nbsp;&nbsp;&nbsp;&nbsp;A experiência do usuário em ambientes industriais e corporativos de missão crítica não é apenas funcional; ela é profundamente psicológica. No contexto da JLL, técnicos de manutenção predial operam frequentemente sob pressão de SLA e risco de indisponibilidade de ativos de alto custo. Por essa razão, a plataforma EcoFluxo foi projetada seguindo os preceitos do **Design Emocional**, mapeando deliberadamente uma **curva ideal de sentimentos** que substitui a ansiedade reativa pela tranquilidade e domínio técnico ao longo de toda a jornada:

1. **Início de Turno (Confiante, +1):** O técnico inicia suas atividades sem a sobrecarga mental de carregar pranchetas e planilhas de papel. A coleta automática do consumo de água e energia instaura um estado de segurança cognitiva e prontidão operacional;
2. **Prioridade pela Condição Real (No Controle, +1):** Ao invés de cumprir ordens de serviço aleatórias ou cronogramas cegos, Marcos visualiza uma fila de ativos hierarquizada pelo estado real de integridade dos equipamentos, gerando clareza de propósito e foco imediato;
3. **Detecção Antecipada (No Controle, Pico Operacional, +2):** Este é o ponto de maior transformação da jornada. Na rotina anterior, o técnico vivia o vale mais profundo de frustração (-2, Pressionado) ao ser surpreendido pela queixa de ocupantes com o *chiller* já inoperante. Na jornada futura, o alerta recebido antes do agravamento do desvio confere a Marcos a percepção de maestria profissional e controle situacional;
4. **Diagnóstico Direcionado (Seguro, +1):** Mesmo em áreas subterrâneas sem sinal de rede celular, a certeza de que o display LCD local e o aplicativo mantêm dados íntegros em *buffer offline*, associada à garantia de que o alarme não é um falso positivo de sensor descalibrado (`STATUS_SENSOR_FAULT`), elimina a antiga hesitação e insegurança técnica (-1);
5. **Registro Único (Aliviado, +1):** O encerramento do chamado por meio da impressão de uma Ficha Técnica padronizada reduz o retrabalho manual (redigir WhatsApp, preencher papel e digitar no computador), permitindo que Marcos encerre o dia com sensação de dever cumprido e reconhecimento pela gestão.

&nbsp;&nbsp;&nbsp;&nbsp;**Delimitação de Escopo e Foco em *Facilities* JLL:** É fundamental enfatizar que a jornada futura e os artefatos de UX da EcoFluxo estão rigorosamente delimitados aos ativos críticos de infraestrutura predial sob gestão direta da JLL:
- **Sistemas de Climatização Central (*Tier 1*):** *chillers*, condicionadores de ar centrais e motores elétricos de ventilação/exaustão, monitorados quanto a sobrecorrente, vibração excessiva e risco de colapso térmico;
- **Rede de Distribuição Hidráulica:** hidrômetros principais, barriletes e reservatórios de água potável, monitorados quanto a vazamentos contínuos noturnos, estouros de tubulação e transbordamentos.

&nbsp;&nbsp;&nbsp;&nbsp;Não há dispersão para escopos alheios à operação predial B2B (como automação residencial, controle de iluminação ou portaria), assegurando aderência estrita às dores reais mapeadas nas reuniões com a JLL e aos requisitos técnicos da solução.

**Insights extraídos da jornada futura**

- **Transição (mesma rotina, com aviso antecipado):** a rotina de ronda e inspeção física é mantida sem rupturas bruscas, sendo enriquecida por avisos imediatos e priorização clara;
- **Papel da solução (o técnico deixa de ser o último a saber):** a plataforma inverte o fluxo de comunicação operacional, garantindo que o técnico de campo tome ciência da anomalia junto com a coordenação e antes dos ocupantes ([RF08](#rf08));
- **Riscos e validações nos testes:** os ganhos operacionais projetados, os parâmetros de tolerância (como o prazo de 30 minutos) e a estabilidade da transmissão de dados em áreas de subsolo deverão ser comprovados durante as fases de testes em campo.

#### Matriz Comparativa de Transformação Operacional (De ➔ Para)

&nbsp;&nbsp;&nbsp;&nbsp;A matriz a seguir consolida a comparação direta entre a rotina operacional atual e a experiência proporcionada pela plataforma EcoFluxo, evidenciando como os problemas e as formas arcaicas de sinalização são solucionados, a evolução da curva emocional e a rastreabilidade direta com os requisitos e casos de teste do projeto (seções 3.3.1 e 3.4.1.10).

<div align="center">
<sub>Quadro 1 – Matriz comparativa de transformação operacional: Jornada Atual vs. Jornada Futura</sub>
</div>

| Etapa da jornada | Como opera e sinaliza hoje (Jornada Atual) | Como opera e sinaliza com o EcoFluxo (Jornada Futura) | Transição Emocional (De ➔ Para) | Impacto operacional e rastreabilidade funcional |
| :--- | :--- | :--- | :---: | :--- |
| **1. Ronda sem prancheta** | Leitura manual de medidores com prancheta e caneta; sinalização inexistente de inconsistências até a digitação em planilha. | Ronda técnica visual sem prancheta; consumo de água e energia coletado automaticamente (meta: 95% das leituras esperadas). | **Sobrecarregado (-1)** ➔ **Confiante (+1)** | Elimina a transcrição manual na raiz, extingue erros de caneta e libera horas para foco em inspeções visuais preventivas ([**RF03**](#rf03), [**RF04**](#rf04), [**RF06**](#rf06); [**CT01**](#ct01), [**CT18**](#ct18)). |
| **2. Prioridade pela condição real** | Manutenção guiada por calendário estático; desvios silenciosos não são sinalizados, consumindo tempo em maquinário sadio. | Fila operacional priorizada pelo estado real de integridade dos ativos; equipamentos em anomalia destacados no topo. | **Neutro (0)** ➔ **No controle (+1)** | Reduz horas gastas em preventivas desnecessárias; alinha a rota de campo de Marcos com o painel gerencial de Juliana ([**RF07**](#rf07), [**RF08**](#rf08); [**CT22**](#ct22)). |
| **3. Alerta antes do desvio (Era Crítica)** | Sinalização tardia e reativa: ocupantes ligam irritados relatando ar quente após parada total do *chiller*; coordenação liga cobrando. | Sinalização antecipada: alerta no celular antes do agravamento do desvio, com 30 min para confirmação. | **Pressionado (-2)** ➔ **No controle (+2)** *(Pico Operacional)* | Reverte o vale de estresse máximo em maestria técnica; previne paradas catastróficas em ativos *Tier 1* e multas contratuais ([**RF08**](#rf08); [**CT02**](#ct02), [**CT03**](#ct03), [**CT06**](#ct06)). |
| **4. Diagnóstico direcionado** | Sinalização ambígua em subsolo escuro e sem rede; técnico hesita sem saber se a falha é mecânica real ou erro instrumental de sensor. | Diagnóstico preciso com isolamento automático de falha de sensor (`STATUS_SENSOR_FAULT`); dados retidos em buffer offline e LCD 16×2. | **Inseguro (-1)** ➔ **Seguro (+1)** | Reduz o MTTR; evita abertura de chamados falsos a fornecedores externos e assegura diagnóstico correto mesmo sem sinal Wi-Fi ([**RF03**](#rf03), [**RF06**](#rf06); [**CT04**](#ct04), [**CT23**](#ct23)). |
| **5. Registro único** | Sinalização fragmentada e burocracia triplicada: mensagem no WhatsApp, formulário físico em papel e digitação posterior na OS JLL. | Impressão da Ficha Técnica padronizada para o registro na OS da JLL; dados agregados em D-1 para relatório ESG. | **Aliviado, porém cansado (+1)** ➔ **Aliviado (+1)** | Elimina retrabalho de digitação manual; dados auditáveis de água e energia alimentam diretamente os relatórios de Pedro Vaz ([**RF09**](#rf09), [**RF10**](#rf10), [**RF13**](#rf13); [**CT18**](#ct18)). |

<div align="center">
<sup>Fonte: elaborado pelos autores (2026).</sup>
</div>

&nbsp;&nbsp;&nbsp;&nbsp;A evolução mapeada entre a jornada atual e a futura fundamenta diretamente a arquitetura de requisitos da solução: a eliminação da coleta manual ancora os requisitos de telemetria e cadastro de dispositivos ([**RF02**](#rf02), [**RF03**](#rf03), [**RF04**](#rf04)); a detecção antecipada sustenta as regras de alarme, a fila operacional e o escalonamento ([**RF07**](#rf07), [**RF08**](#rf08)); e a unificação do registro subsidia a centralização de indicadores de consumo, a emissão de fichas técnicas padronizadas e os relatórios corporativos ([**RF06**](#rf06), [**RF09**](#rf09), [**RF10**](#rf10), [**RF13**](#rf13)).

#### Storyboard da Experiência com a Solução: Marcos Oliveira (Técnico de Manutenção Predial)

&nbsp;&nbsp;&nbsp;&nbsp;A Figura 10 apresenta o *storyboard* visual da experiência futura de **Marcos Oliveira** ao longo de um turno de trabalho com a plataforma EcoFluxo, ilustrando em seis cenas sequenciais (*1. Contexto*, *2. Problema*, *3. Decisão de agir*, *4. Atendimento*, *5. Registro* e *6. Resultado*) o ambiente operacional, as interações e decisões do técnico, a articulação com os demais atores (**Juliana Ribeiro**, **Pedro Vaz**, **fornecedor** e **ocupante**) e as respostas automatizadas da solução [<sup>27</sup>](#r27), [<sup>28</sup>](#r28).

<div align="center">
<sub>Figura 10 – <i>Storyboard</i> da experiência com a plataforma EcoFluxo: um turno de Marcos Oliveira</sub><br>
<img src="../assets/ux/storyboard-solucao-marcos.png" alt="Storyboard de um turno de Marcos Oliveira utilizando a plataforma EcoFluxo em 6 cenas" width="100%"><br>
<sup>Fonte: elaborado pelos autores (2026).</sup>
</div>

&nbsp;&nbsp;&nbsp;&nbsp;O roteiro textual a seguir sintetiza de forma objetiva a transição da manutenção reativa para a baseada na condição dos equipamentos ao longo das seis cenas ilustradas, detalhando as circunstâncias reais de uso, as decisões práticas do técnico, as respostas da plataforma e a relação com os requisitos e testes do projeto.

**Contexto geral e ambientação**

- **Ambiente:** Edifício corporativo em São Paulo (SP), incluindo casa de máquinas no 12º pavimento e computador do prédio;
- **Circunstâncias:** Ruído de maquinário, oscilação de conectividade em áreas subterrâneas e uso obrigatório de EPIs (como luvas de proteção);
- **Gatilho inicial:** Início do turno, momento em que antes era realizada a anotação manual de medidores em papel;
- **Personagens:** Marcos Oliveira (técnico de manutenção, protagonista), em alinhamento operacional com Juliana Ribeiro (coordenadora de *facilities*), Pedro Vaz (consultor de sustentabilidade), fornecedor especializado e ocupantes do prédio.

---

**Roteiro sequencial das cenas**

1. **Cena 1: Contexto e ronda sem prancheta**
   - **Ambiente:** Casa de máquinas, no início do turno;
   - **Ação e decisão da persona:** No início do turno, Marcos calça as luvas de proteção e consulta o smartphone corporativo antes de iniciar a ronda de inspeção, decidindo começar a verificação pelo ativo sinalizado em *Atenção*;
   - **Quem interfere:** Juliana envia a prioridade do dia com base no painel consolidado, alinhando a fila de trabalho de Marcos antes que qualquer falha ocorra;
   - **Interação e resposta da plataforma:** No aplicativo EcoFluxo, visualiza que o consumo de água e energia chegou automaticamente ([RF03](#rf03), [RF04](#rf04)), listando os alertas e os ativos ordenados por criticidade ([RF07](#rf07));
   - **Funcionamento Sistêmico da Plataforma (Arquitetura em Ação):** Os módulos de sensoriamento (transformadores de corrente SCT-013, não invasivos, nos cabos de alimentação e sensores de vazão YF-S201 nas linhas hidráulicas) realizam amostragens periódicas no microcontrolador ESP32, com leitura analógica do SCT-013 e contagem de pulsos do YF-S201 por interrupção, sem bloquear o loop principal (`millis()` não bloqueante). A cada 10 segundos, o firmware empacota as leituras de corrente e volume de água em uma mensagem JSON compacta e a publica via protocolo MQTT (QoS 1) no broker central (`jll/{propriedade}/{ativo}/telemetria`). O serviço de ingestão do backend valida os carimbos de data/hora (sincronizados via NTP), calcula o consumo e armazena os dados no banco PostgreSQL (Supabase). Ao abrir o aplicativo móvel, a interface renderiza os cartões de equipamentos ordenados por severidade sem exigir anotações manuais;
   - **Relação com requisitos e testes:** Requisitos [**RF01**](#rf01), [**RF03**](#rf03), [**RF04**](#rf04) e [**RF07**](#rf07); Regras [**RN01**](#rn01), [**RN03**](#rn03), [**RN07**](#rn07), [**RP01**](#rp01) e [**RP10**](#rp10); Casos de Teste [**CT01**](#ct01) (autoteste e operação normal), [**CT18**](#ct18) (coleta periódica de água) e [**CT22**](#ct22) (leitura de carga operacional);
   - **Sentimento e pensamento:** Confiante (+1): *"Ronda liberada e sem papelada. Posso focar direto na checagem visual dos equipamentos"*;
   - **Orientação visual:** Plano médio de Marcos olhando o smartphone na casa de máquinas. Ao fundo, tubulações e medidores;
   - *Legenda:* Cena 1: Marcos realiza a ronda sem prancheta. A telemetria automática consolida água e energia, liberando Marcos de anotações manuais.

2. **Cena 2: Problema e alerta em tempo real**
   - **Ambiente:** Casa de máquinas, no meio do dia;
   - **Ação e decisão da persona:** O smartphone vibra com sinal sonoro prioritário. Marcos interrompe a ronda e acessa o alerta na tela de bloqueio, decidindo priorizar o atendimento imediato;
   - **Quem interfere:** Juliana está em visita a outro edifício corporativo, mas recebe o mesmo alerta, dando segurança a Marcos de que a coordenação já está ciente sem necessidade de telefonemas;
   - **Interação e resposta da plataforma:** Os sensores medem o consumo do equipamento, que foge do padrão antes da falha, e o EcoFluxo exibe notificação crítica para o equipamento `HVAC-01` (12º andar), com corrente de 28,4 A (nominal: 18,0 A) e vibração mecânica excessiva ([RF07](#rf07), [RF08](#rf08)). O sistema descarta falha de sensor (`STATUS_SENSOR_FAULT` falso, [RF06](#rf06)) e abre janela de 30 minutos para aceite antes de escalar à coordenação;
   - **Funcionamento Sistêmico da Plataforma (Arquitetura em Ação):** A amostragem do sensor de corrente acoplado ao motor do HVAC-01 atinge 28,4 A (ultrapassando em >15% a corrente nominal de 18,0 A). O firmware do ESP32 avalia a faixa de tensão do pino analógico: como a leitura está entre 150 mV e 2450 mV, o algoritmo descarta falha de circuito aberto ou cabo rompido (`STATUS_SENSOR_FAULT = false`). O firmware publica a leitura no tópico de telemetria. O motor de regras do backend (*Rule Engine*) recebe a telemetria, compara a leitura com os limiares cadastrados, classifica a severidade como *Crítica* e envia o alerta com prioridade alta para o smartphone de Marcos, acionando, por comando MQTT, o LED e o buzzer de alerta da bancada;
   - **Relação com requisitos e testes:** Requisitos [**RF05**](#rf05), [**RF06**](#rf06), [**RF07**](#rf07) e [**RF08**](#rf08); Regras [**RN01**](#rn01), [**RN03**](#rn03), [**RP01**](#rp01), [**RP02**](#rp02), [**RP11**](#rp11) e [**RP12**](#rp12); Casos de Teste [**CT02**](#ct02) (detecção de anomalia com alerta ao técnico), [**CT05**](#ct05) e [**CT10**](#ct10) (múltiplos desvios gerando crítico), [**CT13**](#ct13) (agravamento em atendimento), [**CT19**](#ct19) (consumo alto) e [**CT20**](#ct20) (suspeita de vazamento contínuo);
   - **Sentimento e pensamento:** Atento e proativo (+1): *"O ar-condicionado do 12º andar está sobrecarregando. Vou intervir antes que pare e os escritórios esquentem"*;
   - **Orientação visual:** Primeiro plano de Marcos diante de um medidor, com ícones de água e energia em alta;
   - *Legenda:* Cena 2: O consumo foge do padrão antes da falha. O EcoFluxo alerta Marcos sobre a anomalia no HVAC-01 antes que a falha afete os ocupantes.

3. **Cena 3: Decisão de agir e alinhamento com a coordenação**
   - **Ambiente:** Casa de máquinas, de luvas;
   - **Ação e decisão da persona:** Usando luvas de proteção, Marcos assume a ocorrência com um único toque antes do prazo limite de escalonamento e se desloca ao equipamento;
   - **Quem interfere:** Juliana acompanha no painel que Marcos assumiu o chamado no prazo, cancelando o escalonamento automático sem necessidade de cobrança por telefone;
   - **Interação e resposta da plataforma:** Marcos clica no botão amplo *"Confirmar Atendimento"*. O EcoFluxo registra a confirmação, o temporizador de SLA é interrompido e o painel de Juliana Ribeiro é atualizado em tempo real ([RF01](#rf01), [RF08](#rf08)), dispensando mensagens paralelas;
   - **Funcionamento Sistêmico da Plataforma (Arquitetura em Ação):** Ao pressionar o botão de confirmação na interface móvel otimizada para toque com luvas (área de toque mínima de 48x48 dp), o aplicativo envia a confirmação à plataforma. O backend registra a assinatura temporal exata do aceite, congelando o cronômetro de escalonamento de 30 minutos (evitando chamadas e escalonamento desnecessário). Em seguida, um evento em tempo real (SSE) propaga a mudança de status para o dashboard desktop de *facilities* da Coordenadora Juliana Ribeiro, alterando o status do alerta para *Em atendimento* e registrando o operador responsável (Marcos) sem gerar tráfego de mensagens paralelas;
   - **Relação com requisitos e testes:** Requisitos [**RF01**](#rf01) e [**RF08**](#rf08); Regras [**RN01**](#rn01), [**RN02**](#rn02), [**RP03**](#rp03), [**RP04**](#rp04) e [**RP08**](#rp08); Casos de Teste [**CT03**](#ct03) (confirmação no prazo cancelando aviso ao gestor), [**CT06**](#ct06) (assunção de evento crítico), [**CT07**](#ct07) (limite de 15 s com escalonamento, que no Wokwi representa os 30 minutos), [**CT08**](#ct08) (prevenção de repetição de alerta), [**CT09**](#ct09) (confirmação dupla idempotente) e [**CT12**](#ct12) (confirmação sem ocorrência);
   - **Sentimento e pensamento:** No controle (+2): *"Assumi com um toque. A coordenação já está alinhada e sei exatamente o que está acontecendo"*;
   - **Orientação visual:** Marcos junto ao painel, com um relógio ao lado marcando o prazo de confirmação;
   - *Legenda:* Cena 3: Marcos confirma o alerta e se desloca ao equipamento. Com um toque, Marcos assume o atendimento no celular, sincronizando o status com a coordenação sem mensagens paralelas.

4. **Cena 4: Atendimento e operação offline**
   - **Ambiente:** Junto ao equipamento, na casa de máquinas do 12º andar, ruidosa e com sinal Wi-Fi oscilante;
   - **Ação e decisão da persona:** Marcos inspeciona direto o conjunto motor-correia do HVAC-01, sabendo previamente que o status é anomalia física real do maquinário (*Crítico*) e não falha instrumental de sensor (*STATUS_SENSOR_FAULT*), decidindo consultar o fornecedor;
   - **Quem interfere:** O fornecedor especializado orienta de forma assertiva sobre a peça a partir dos dados precisos repassados por Marcos, permitindo o reparo imediato sem espera por visita presencial;
   - **Interação e resposta da plataforma:** Com a oscilação de rede, o aplicativo ativa o modo contingencial com dados em cache local (*buffer offline*, [RF03](#rf03)). Marcos vê o estado *Crítico*, e não *Desconectado*, constata folga na correia de transmissão e executa o retensionamento mecânico, com os dados protegidos de perda ([RF06](#rf06));
   - **Funcionamento Sistêmico da Plataforma (Arquitetura em Ação):** Ao entrar na casa de máquinas do 12º andar, onde o sinal Wi-Fi oscila, o microcontrolador ESP32 detecta a perda de sinal do ponto de acesso Wi-Fi (`WiFi.status() != WL_CONNECTED`). Imediatamente, a máquina de estados do firmware entra no modo de contingência local: as leituras do sensor continuam sendo amostradas e são enfileiradas em um buffer FIFO no cartão microSD, com o horário original de coleta. Simultaneamente, o display LCD 16×2 acoplado via barramento I2C exibe localmente as últimas leituras. No celular, o aplicativo web progressivo (PWA) opera com *Service Worker* e *IndexedDB*, permitindo a Marcos consultar o último estado do equipamento e o histórico de eventos mesmo em offline absoluto, diagnosticando com precisão a folga mecânica na correia do rotor;
   - **Funcionamento Sistêmico após o reparo (Arquitetura em Ação):** Com a correia retensionada e o disjuntor rearmado, o motor elétrico é reinicializado. O firmware do ESP32 detecta o restabelecimento do sinal Wi-Fi e reconecta automaticamente ao broker MQTT. Antes de publicar a telemetria ao vivo, o algoritmo de sincronização executa o descarregamento (*flush*) sequencial das amostras armazenadas no buffer FIFO local, garantindo integridade temporal sem perda de pacotes ou duplicidades. Na sequência, a leitura em tempo real reporta corrente estabilizada em 17,6 A (nominal). O microcontrolador comuta o semáforo de status: o LED vermelho apaga e o LED verde acende, enquanto o display LCD I2C atualiza as leituras. O backend recebe o pacote de estabilização e atualiza o banco de dados;
   - **Relação com requisitos e testes:** Requisitos [**RF03**](#rf03), [**RF04**](#rf04), [**RF06**](#rf06) e [**RF07**](#rf07); Regras [**RN03**](#rn03), [**RN07**](#rn07), [**RN08**](#rn08), [**RP05**](#rp05), [**RP06**](#rp06), [**RP07**](#rp07), [**RP09**](#rp09) e [**RP14**](#rp14); Casos de Teste [**CT04**](#ct04) (reparo, retorno ao normal e cálculo do MTTR), [**CT11**](#ct11), [**CT14**](#ct14) e [**CT15**](#ct15) (isolamento de leitura em falha de sensor), [**CT16**](#ct16) e [**CT17**](#ct17) (recuperação de comunicação) e [**CT21**](#ct21) (normalização após intervenção);
   - **Sentimento e pensamento:** Seguro e focado (+1): *"Diagnóstico certeiro. O defeito era na correia e corrigi a tempo, antes de danificar o motor"*;
   - **Orientação visual:** Plano médio de Marcos inclinado sobre o equipamento. Painel em alerta ao lado e celular à mão;
   - *Legenda:* Cena 4: Marcos diagnostica sem falha de sensor. Ciente de que os sensores estavam corretos, Marcos atua direto na correia mecânica, com o app acessível mesmo sem sinal de rede.

5. **Cena 5: Registro único**
   - **Ambiente:** Computador do prédio;
   - **Ação e decisão da persona:** Marcos acessa a plataforma no computador, imprime a ficha técnica e formaliza o encerramento do chamado na ordem de serviço (OS) corporativa da JLL de uma só vez;
   - **Quem interfere:** Juliana acompanha o fechamento em tempo real no dashboard gerencial e não solicita relatórios paralelos via WhatsApp;
   - **Interação e resposta da plataforma:** Marcos clica em *"Imprimir a ficha"* no EcoFluxo e registra o atendimento no sistema de OS da JLL ([RF09](#rf09));
   - **Funcionamento Sistêmico da Plataforma (Arquitetura em Ação):** No posto de trabalho, ao acessar o módulo web no navegador desktop, Marcos clica em *"Imprimir a ficha"*. O serviço backend consulta a trilha de auditoria do evento, consolidando o momento da detecção inicial, tempo de aceite (3 min), diagnóstico (folga em correia mecânica) e tempo de retorno aos parâmetros nominais. O navegador gera a ficha padronizada para impressão, e Marcos faz o lançamento na Ordem de Serviço (OS) corporativa da JLL;
   - **Relação com requisitos e testes:** Requisito [**RF09**](#rf09); Regras [**RN02**](#rn02) e [**RP05**](#rp05); Caso de Teste [**CT04**](#ct04) (registro formal do histórico);
   - **Sentimento e pensamento:** Aliviado (+1): *"Tudo resolvido e registrado de primeira em um único lugar, sem relatórios em papel ou retrabalho"*;
   - **Orientação visual:** Plano médio de Marcos à mesa de trabalho, visualizando a ficha técnica concluída no monitor com selo verde de fechamento e a impressora ao lado;
   - *Legenda:* Cena 5: Marcos registra uma única vez. A emissão da ficha técnica encerra o chamado em um clique, integrando coordenação e governança ESG sem retrabalho.

6. **Cena 6: Resultado**
   - **Ambiente:** Fim do turno;
   - **Ação e decisão da persona:** Marcos retorna à rotina sem cobranças;
   - **Quem interfere:** Pedro Vaz recebe os dados auditáveis de sustentabilidade sem erros de digitação ([RF13](#rf13)); os ocupantes seguem suas atividades sem perceber nenhuma interrupção;
   - **Interação e resposta da plataforma:** A plataforma mantém o histórico consolidado em D-1, calcula os indicadores WUI/EUI ([RF12](#rf12)) e exporta séries temporais completas ([RF13](#rf13));
   - **Funcionamento Sistêmico da Plataforma (Arquitetura em Ação):** Às 00:05 (BRT), o pipeline de dados de sustentabilidade (job em lote D-1) processa todas as séries temporais do edifício, calcula os índices de intensidade hídrica e energética (WUI em m³/m² e EUI em kWh/m²) e disponibiliza para o consultor Pedro Vaz a exportação de arquivos `.csv` auditáveis para o relatório ESG da JLL;
   - **Relação com requisitos e testes:** Requisitos [**RF10**](#rf10), [**RF11**](#rf11), [**RF12**](#rf12) e [**RF13**](#rf13); Regras [**RN01**](#rn01), [**RN05**](#rn05), [**RN06**](#rn06), [**RN08**](#rn08), [**RP10**](#rp10) e [**RP13**](#rp13); Casos de Teste [**CT18**](#ct18) (totalização e WUI no Serial) e [**CT21**](#ct21) (consumo estabilizado);
   - **Sentimento e pensamento:** Aliviado (+1): *"Tudo registrado, sem cobranças"*;
   - **Orientação visual:** Plano médio de Marcos sorrindo, diante de uma tela com sinal de confirmação e gráficos;
   - *Legenda:* Cena 6: O consumo permanece sob controle. Os dados ficam registrados e o relatório ESG é entregue sem depender da prancheta.

---

**Matriz sequencial e rastreabilidade do storyboard**

&nbsp;&nbsp;&nbsp;&nbsp;O Quadro 2 consolida a matriz sequencial de rastreabilidade do *storyboard*, conectando cada cena visual às ações da persona, à resposta da plataforma EcoFluxo, aos Requisitos Funcionais (seção 3.3.1), às Regras de Negócio e do Protótipo (seções 3.3.2 e 3.4.1.5) e aos Casos de Teste validados (seção 3.4.1.10).

<div align="center">
<sub>Quadro 2 – Matriz sequencial e rastreabilidade do <i>storyboard</i>: narrativa, interações, requisitos e testes</sub>
</div>

| Cena | Etapa da jornada | Ambiente | Estado emocional | Ação da persona (Marcos) | Resposta da plataforma EcoFluxo | Requisitos e Regras (`RF` / `RN` / `RP`) | Casos de Teste relacionados (seção 3.4.1.10) |
| :---: | :--- | :--- | :---: | :--- | :--- | :---: | :---: |
| **1** | Ronda sem prancheta | Casa de máquinas | Confiante (+1) | Percorre a ronda com o celular e inicia inspeção visual sem prancheta. | Coleta o consumo automaticamente por telemetria não invasiva e lista alertas e ativos por criticidade. | [**RF01**](#rf01), [**RF03**](#rf03), [**RF04**](#rf04), [**RF07**](#rf07)<br>[**RN01**](#rn01), [**RN03**](#rn03), [**RN07**](#rn07)<br>[**RP01**](#rp01), [**RP10**](#rp10) | [**CT01**](#ct01), [**CT18**](#ct18), [**CT22**](#ct22) |
| **2** | Alerta antes do desvio | Casa de máquinas | Atento (+1) | Interrompe o trajeto ao receber vibração e som prioritário no celular. | Emite alerta crítico com parâmetros anômalos no HVAC-01 antes de parada física ou queixas de ocupantes. | [**RF05**](#rf05), [**RF06**](#rf06), [**RF07**](#rf07), [**RF08**](#rf08)<br>[**RN01**](#rn01), [**RN03**](#rn03)<br>[**RP01**](#rp01), [**RP02**](#rp02), [**RP11**](#rp11), [**RP12**](#rp12) | [**CT02**](#ct02), [**CT05**](#ct05), [**CT10**](#ct10), [**CT13**](#ct13), [**CT19**](#ct19), [**CT20**](#ct20) |
| **3** | Decisão de agir | Casa de máquinas | No controle (+2) | Pressiona botão amplo de aceite no celular mesmo calçando luvas de proteção. | Trava contador de SLA, assume ocorrência, cancela escalonamento e sincroniza em tempo real com Juliana. | [**RF01**](#rf01), [**RF08**](#rf08)<br>[**RN01**](#rn01), [**RN02**](#rn02)<br>[**RP03**](#rp03), [**RP04**](#rp04), [**RP08**](#rp08) | [**CT03**](#ct03), [**CT06**](#ct06), [**CT07**](#ct07), [**CT08**](#ct08), [**CT09**](#ct09), [**CT12**](#ct12) |
| **4** | Diagnóstico direcionado | Junto ao equipamento | Seguro (+1) | Acessa dados em cache offline, checa integridade de sensores e ajusta correia mecânica. | Mantém dados acessíveis via buffer offline, descarta falha instrumental e isola erro real do ativo. | [**RF03**](#rf03), [**RF04**](#rf04), [**RF06**](#rf06), [**RF07**](#rf07)<br>[**RN03**](#rn03), [**RN07**](#rn07), [**RN08**](#rn08)<br>[**RP05**](#rp05), [**RP06**](#rp06), [**RP07**](#rp07), [**RP09**](#rp09), [**RP14**](#rp14) | [**CT04**](#ct04), [**CT11**](#ct11), [**CT14**](#ct14), [**CT15**](#ct15), [**CT16**](#ct16), [**CT17**](#ct17), [**CT21**](#ct21) |
| **5** | Registro único | Computador do prédio | Aliviado (+1) | Imprime a Ficha Técnica padronizada e conclui OS corporativa. | Gera evidência técnica consolidada com telemetria, atualizando coordenação e dados ESG sem retrabalho. | [**RF09**](#rf09)<br>[**RN02**](#rn02)<br>[**RP05**](#rp05) | [**CT04**](#ct04) |
| **6** | Resultado | Fim do turno | Aliviado (+1) | Retorna à rotina sem cobranças. | Mantém o histórico de consumo. | [**RF10**](#rf10), [**RF11**](#rf11), [**RF12**](#rf12), [**RF13**](#rf13)<br>[**RN01**](#rn01), [**RN05**](#rn05), [**RN06**](#rn06), [**RN08**](#rn08)<br>[**RP10**](#rp10), [**RP13**](#rp13) | [**CT18**](#ct18), [**CT21**](#ct21) |

<div align="center">
<sup>Fonte: elaborado pelos autores (2026).</sup>
</div>

**Benefícios operacionais evidenciados**

1. **Atuação preventiva:** Alerta antecipado no celular antes do desvio térmico nos escritórios, evitando chamados de emergência sob pressão;
2. **Diagnóstico rápido:** Distinção entre falhas de leitura e anomalias físicas ([RF06](#rf06)), reduzindo o tempo médio de reparo (MTTR);
3. **Resiliência em campo:** Operação estável mesmo com oscilação de sinal via buffer offline ([RF03](#rf03));
4. **Comunicação unificada:** Eliminação de ligações e mensagens paralelas via sincronização direta com o painel de coordenação;
5. **Registro sem retrabalho:** Substituição de apontamentos triplos por ficha técnica única padronizada ([RF09](#rf09)), municiando os indicadores corporativos ([RF10](#rf10), [RF13](#rf13)).

#### Documentação do Uso de Inteligência Artificial nas Jornadas e no Storyboard da Solução

&nbsp;&nbsp;&nbsp;&nbsp;Em conformidade com as diretrizes de transparência acadêmica do projeto, a equipe documenta que utilizou ferramentas de **Inteligência Artificial generativa** como recurso de apoio na construção do *storyboard* da solução (Sprint 2), distribuindo seu uso em duas frentes controladas:

1. **Geração das ilustrações visuais (Figura 10):** os quadros ilustrados das seis cenas foram gerados por síntese de imagem assistida por IA a partir de *prompts* descritivos elaborados pela equipe. Os comandos especificaram o personagem principal (Marcos Oliveira), o uniforme técnico, os cenários operacionais (casa de máquinas e computador do prédio), os elementos de interface (alertas mobile em vermelho e verde, semáforo de status no equipamento e ficha técnica no computador) e a progressão narrativa. Todas as imagens geradas passaram por rigorosa curadoria, refinamento e composição gráfica manual pela equipe para assegurar consistência visual e fidelidade à rotina predial da JLL;
2. **Revisão gramatical e refinamento textual:** modelos de linguagem de grande porte (LLMs) foram empregados como apoio para revisão ortográfica, adequação gramatical e fluidez dos textos descritivos das cenas e das legendas do *storyboard*, garantindo coesão e padronização da linguagem acadêmica formal.

&nbsp;&nbsp;&nbsp;&nbsp;Nos mapas das jornadas atual e futura, a equipe usou IA generativa para entender a proposta do artefato e para apoiar a correção dos textos. As fases, as ações, os sentimentos, as oportunidades e os insights foram definidos pelo grupo.

&nbsp;&nbsp;&nbsp;&nbsp;Todo o conteúdo narrativo, incluindo o roteiro sequencial das seis cenas, as ações e tomadas de decisão da persona em campo, os pontos de interferência entre os atores (Juliana Ribeiro, Pedro Vaz, fornecedor especializado e ocupantes) e as respostas automatizadas da plataforma, foi concebido, redigido e validado criticamente pelo grupo a partir do TAPI [<sup>1</sup>](#r1) e dos testes do protótipo físico e simulado.

## 3.3. Solução Técnica

### 3.3.1. Requisitos Funcionais

&nbsp;&nbsp;&nbsp;&nbsp;Os requisitos funcionais a seguir definem o comportamento esperado e as capacidades operacionais da plataforma IoT de gestão predial da JLL no MVP. O escopo contempla o monitoramento contínuo de ativos críticos (sistemas de climatização HVAC, *chillers*, bombas e quadros elétricos), o acompanhamento do consumo de utilidades (água e energia elétrica), a detecção de anomalias com emissão de alertas e o fornecimento de dados para *benchmarking* de sustentabilidade.

&nbsp;&nbsp;&nbsp;&nbsp;A especificação descreve o que o sistema deve fazer em termos de entradas, saídas e critérios de aceitação objetivos. As metas de desempenho, latência, confiabilidade, segurança e usabilidade estão nos requisitos não funcionais (seção 3.3.3), e a Tabela 6 apenas as referencia, como em "ver [**RNF02**](#rnf02)", sem repetir os valores. A ligação de cada RF com as regras de negócio da JLL (RN01 a RN08) é indicada na Tabela 6, e a ligação com os RNFs e os casos de teste, na matriz de rastreabilidade (seção 3.3.4).

&nbsp;&nbsp;&nbsp;&nbsp;Os requisitos foram revisados com o feedback da JLL na primeira Sprint Review, as respostas do *kickoff*, a jornada do usuário (seção 3.2.2) e os RNFs, e a origem de cada mudança está indicada no próprio requisito. Os parâmetros que a JLL ainda não confirmou seguem marcados como preliminares e serão calibrados nos testes dos protótipos (seção 3.4) e no formulário aplicado aos técnicos de manutenção.

#### Matriz de Requisitos Funcionais (MVP)

<div align="center">
<sub>Tabela 6 – Requisitos funcionais do MVP</sub>
</div>

| ID | Nome | Descrição | Ator ou componente | Entradas | Saídas | Critério de aceitação | Prioridade | Regra de negócio relacionada |
|:---:|:---|:---|:---|:---|:---|:---|:---:|:---:|
| <a id="rf01"></a>**RF01** | **Autenticação, Chave de Identificação de Usuário e Controle de Acesso por Perfil (RBAC)** | O sistema deve autenticar usuários mediante **definição de chave de identificação de usuário** (credenciais corporativas exclusivas via e-mail corporativo e senha, ou login com a conta Google já cadastrada, com verificação em duas etapas opcional) e controlar o **acesso a plataformas de dashboard** gerenciais e rotas operacionais conforme o perfil atribuído (`Técnico de Manutenção`, `Coordenador de Facilities`, `Consultor de Sustentabilidade`). | Módulo de Controle de Acesso / Usuário | Identificador de usuário (e-mail corporativo), senha de acesso ou conta Google vinculada, código da verificação em duas etapas (quando ativada) e rota/operação requisitada na interface. | Sessão autenticada ativa com concessão de acesso ao escopo autorizado e liberação da interface correspondente, ou recusa com mensagem informativa / código HTTP 403 (Acesso Negado) para rotas não autorizadas. | O sistema valida a identidade contra o repositório de usuários, autorizando exclusivamente credenciais ativas e corretas; cada perfil acessa apenas as áreas do Quadro 3 (seção 3.3.3.2): o perfil `Técnico de Manutenção` usa a interface móvel, com a fila de alertas, o estado dos ativos e a ficha técnica com o histórico, sem gráficos; o perfil `Coordenador de Facilities` usa o painel gerencial, com as mesmas áreas do técnico (a fila de alertas só para leitura), os painéis consolidados em D-1 e o cadastro de limiares (no MVP, dispositivos e ativos são cadastrados direto no banco); o perfil `Consultor de Sustentabilidade` acessa os painéis consolidados em D-1, os indicadores ESG, o *benchmarking* entre propriedades a exportação de dados em `.xlsx` ou `.csv` e a validação de faturas; qualquer tentativa de acesso a recursos fora do escopo do perfil resulta em bloqueio com código HTTP 403; as metas de proteção das senhas, da sessão e do registro de acessos estão no [**RNF06**](#rnf06). | Alta (MVP) | [**RN01**](#rn01) |
| <a id="rf02"></a>**RF02** | **Cadastro, Definição de Devices na Plataforma e Associação de Ativos Prediais** | O sistema deve permitir a **definição de devices dentro da plataforma** por meio do registro unívoco de dispositivos IoT em campo (`device_id` e endereço MAC) e sua associação lógica aos respectivos sensores instalados, aos ativos prediais monitorados (HVAC/chillers, bombas de água, quadros de energia, ramais/hidrômetros) e à localização física hierárquica (propriedade, bloco, andar e ambiente). | Coordenador de *Facilities* | Identificador exclusivo do dispositivo (`device_id`), endereço físico MAC, lista de sensores acoplados com tipos de grandeza, identificador do ativo (`asset_id`), classificação de criticidade (Tier 1 ou standard) e localização física. | Registro persistido no catálogo de dispositivos e mapeamento relacional entre ativo, device e sensor gravado na base de dados. | O sistema recusa o cadastro e sinaliza erro (código HTTP 409 – Conflito) caso o `device_id` ou o endereço MAC já existam na base de dados; toda telemetria recebida com um dado par (`device_id`, `sensor_id`) é resolvida pelo backend para a correta definição de device e ativo predial cadastrado (`asset_id`) e sua localização física correspondente; o cadastro é restrito ao perfil `Coordenador de Facilities` (Quadro 3), porque a JLL indicou na Sprint Review 1 que o técnico não cadastra dispositivos; o tempo de instalação e cadastro de um dispositivo novo segue o [**RNF08**](#rnf08). | Alta (MVP) | [**RN03**](#rn03), [**RN07**](#rn07) |
| <a id="rf03"></a>**RF03** | **Conectividade Wi-Fi (2,4 GHz WPA2-PSK) e Contingência com Buffer Offline** | O dispositivo IoT deve conectar-se a uma **rede Wi-Fi predial de 2,4 GHz (`IEEE 802.11 b/g/n`) com autenticação por SSID e senha (`WPA2-PSK`)** (rede dedicada IoT ou ponto de acesso configurado), reconectar-se automaticamente após quedas de enlace, gravar medições em cartão microSD enquanto estiver offline e retransmitir o lote retido em ordem cronológica após o retorno da rede. **Delimitação do MVP:** redes corporativas com login individual (`WPA2-Enterprise / 802.1X`, como `eduroam`), redes exclusivas de 5 GHz e portais cativos externos ficam fora do escopo do MVP. Para imóveis sem Wi-Fi IoT liberado (ponto levantado pela JLL na Sprint Review 1), ficam registradas como evolução pós-MVP as opções de `WPA2-Enterprise`, chip de dados individual, rede *mesh* e LoRa. | Dispositivo IoT / Firmware do Microcontrolador | Credenciais Wi-Fi 2,4 GHz (SSID e senha WPA2-PSK, configuráveis via portal local do ESP32 na NVS), status do enlace e leituras coletadas durante a desconexão. | Enlace Wi-Fi restabelecido e descarregamento (*flush*) ordenado das telemetrias acumuladas no microSD com carimbo temporal original (`timestamp_coleta` ou reconstrução de `hora_origem`) e sequência (`boot_id`, `amostra`) para evitar duplicidade no backend. | O dispositivo conecta-se a redes Wi-Fi 2,4 GHz WPA2-PSK e reconecta-se automaticamente após queda sem reiniciar; durante a desconexão da rede ou do broker, continua gravando no microSD conforme o [**RNF05**](#rnf05); ao reconectar, sincroniza o ponto de retomada (`sync/pedido` e `sync/resposta`) e retransmite os registros retidos em ordem cronológica (FIFO, individual ou em lotes) com confirmação `PUBACK` (`QoS 1`), gravados sem duplicidade no banco (`uq_telemetry_dedup`). | Alta (MVP) | [**RN07**](#rn07) |
| <a id="rf04"></a>**RF04** | **Coleta Não Invasiva de Leituras Operacionais e Utilities** | O sistema deve coletar periodicamente, por sensoriamento não invasivo em campo, grandezas operacionais e de utilidades: temperatura e umidade do ambiente (°C e %), corrente elétrica RMS (A), tensão elétrica RMS (V), vibração mecânica (aceleração em g ou velocidade RMS em mm/s), vazão instantânea (m³/h ou L/min) e volume acumulado de água (m³), consumo acumulado de energia elétrica (kWh), presença de água no piso (vazamento) e contagem de pessoas. | Sensores / Dispositivo IoT (Hardware de Campo) | Sinais analógicos ou digitais dos transdutores (transformador de corrente *split-core*, sensor de tensão isolado, acelerômetro, medidor de fluxo, sensor ambiental de temperatura e umidade, sensor de vazamento e sensor de distância) e relógio do microcontrolador. | Registro estruturado com `sensor_id`, `tipo_medicao`, `valor`, `unidade`, `timestamp_coleta` e `status`. | O sensoriamento em campo adquire cada grandeza sem abrir nem perfurar equipamentos que violem garantias (o recorte atual da bancada, evidências e sensores planejados estão detalhados grandeza a grandeza na seção 3.3.5); leituras fora de escala ou com falha de transdutor seguem com `status = 'STATUS_SENSOR_FAULT'` para isolamento pelo backend ([**RF06**](#rf06)); o ciclo nominal preliminar é de 30 s (10 s em bancada), parametrizável por tipo de ativo. | Alta (MVP) | [**RN03**](#rn03) |
| <a id="rf05"></a>**RF05** | **Formatação, Publicação e Ingestão de Telemetria MQTT** | O dispositivo IoT deve empacotar os registros de telemetria coletados em mensagens leves no formato JSON e publicá-las em tópicos no broker MQTT, cabendo à plataforma central subscrever os tópicos correspondentes, decodificar a mensagem, extrair os metadados de identificação e persistir os registros para processamento. | Dispositivo IoT (Publicador MQTT) / Plataforma Central (Assinante MQTT) | Dados estruturados no dispositivo contendo identificador do dispositivo (`device_id`), identificador do sensor (`sensor_id`), carimbo de data/hora de coleta (`timestamp_coleta`), vetor de medições com tipo, valor numérico e unidade, e código de diagnóstico de integridade do hardware (`status`). | Mensagem publicada no broker MQTT e registros decodificados persistidos na camada de armazenamento da plataforma. | A mensagem transmitida pelo dispositivo contém payload JSON válido com todos os campos obrigatórios (`device_id`, `sensor_id`, `timestamp_coleta`, `tipo_medicao`, `valor`, `unidade`, `status`); a plataforma central decodifica a mensagem recebida e persiste os dados associados à origem; a adoção de QoS 1 com PUBACK e a estrutura de tópicos `jll/{propriedade}/{ativo}/telemetria` (e `telemetria/lote` para backlog) seguem confirmadas na arquitetura da solução (seção 3.3.5), que também define a base de dados; a cifragem da comunicação e a permissão de tópico por dispositivo seguem o [**RNF06**](#rnf06), e o tempo entre a coleta e o alerta, o [**RNF02**](#rnf02). | Alta (MVP) | [**RN07**](#rn07), [**RN08**](#rn08) |
| <a id="rf06"></a>**RF06** | **Validação de Dados e Isolamento de Falhas de Sensoriamento** | O sistema deve validar sintática e semanticamente todas as telemetrias ingeridas, diferenciando leituras fisicamente impossíveis ou corrompidas (falha de sensor) de anomalias operacionais reais, atribuindo `STATUS_SENSOR_FAULT` aos dados impossíveis, preservando o registro bruto para auditoria e excluindo-o dos cálculos de consumo e *benchmarking*. | Pipeline de Validação (Backend) e Diagnóstico de Borda (Firmware) | Pacotes brutos de telemetria e tabela de limites físicos plausíveis (`LIMITES_FISICOS` em `regrasAlerta.js` e limites por ativo/local em `asset_thresholds`). | Payloads malformados rejeitados na entrada; leituras válidas liberadas para alertas e consumo; leituras impossíveis gravadas com `STATUS_SENSOR_FAULT` em `telemetry` para auditoria e excluídas dos totalizadores. | O backend (`validarTelemetria` e `ingestaoService.js`) rejeita payloads inválidos, converte valores fora da faixa física para `STATUS_SENSOR_FAULT` (mesmo se chegarem como `STATUS_NORMAL`) e grava a linha bruta para auditoria; consultas de consumo e ESG (`telemetriaRepository.js`) filtram somente `status = 'STATUS_NORMAL'` (e aguardam reconstrução de `hora_origem`); leituras atípicas mas plausíveis seguem para o motor de alertas ([**RF08**](#rf08)); a detecção de inatividade prolongada em medidor de água sem pulsos está implementada na plataforma (`horas_sem_fluxo` em `motorAlertasService.js`, coberta em `hidrometroLuz.test.js`), restando validação contínua em campo ([CT36](#ct36), seção 3.4.2). | Alta (MVP) | [**RN08**](#rn08) |
| <a id="rf07"></a>**RF07** | **Monitoramento em Tempo Real do Estado de Ativos Críticos** | O sistema deve monitorar e apresentar o estado operacional dos ativos prediais (com prioridade para equipamentos críticos Tier 1 como HVAC, *chillers* e bombas) e a conectividade dos dispositivos de campo, categorizando a condição do equipamento nos estados `Normal`, `Atenção`, `Crítico` ou `Desconectado`, com base em regras de transição explícitas. | Módulo de Monitoramento / Técnico de Manutenção e Coordenador de *Facilities* | Telemetrias validadas recebidas dos sensores, limiares operacionais cadastrados do ativo e timestamp da última mensagem de telemetria transmitida (*heartbeat*). | Indicador visual de estado do ativo atualizado na interface (`Normal`, `Atenção`, `Crítico` ou `Desconectado`) acompanhado da data/hora da última comunicação. | O sistema avalia as regras de transição de estado: transita para `Normal` quando todos os parâmetros monitorados estão dentro da faixa nominal; transita para `Atenção` quando qualquer parâmetro atinge o limiar de atenção do RF08; transita para `Crítico` quando parâmetros atingem o limiar crítico do RF08; transita para `Desconectado` quando o tempo decorrido desde a última transmissão ultrapassa o limiar de tolerância configurado (parâmetro preliminar de 3 ciclos nominais sem telemetria); a interface reflete a nova condição de estado assim que processada pelo backend (ver [**RNF02**](#rnf02)); a interface do técnico separa os ativos em abas por especialidade (elétrica, climatização e manutenção geral), e todo técnico acessa todas as abas, como pediu a JLL na Sprint Review 1. | Alta (MVP) | [**RN03**](#rn03), [**RN07**](#rn07) |
| <a id="rf08"></a>**RF08** | **Detecção de Anomalias Operacionais e Geração de Alertas** | O sistema deve avaliar continuamente as telemetrias válidas recebidas frente aos parâmetros operacionais cadastrados para cada ativo, detectando violações de limiares de segurança, gerando eventos de alerta com nível de severidade e notificando o técnico pela fila de alertas no celular e o `Coordenador de Facilities` apenas pelos alertas críticos. | Motor de Regras e Alertas (Backend) / Técnico de Manutenção e Coordenador de *Facilities* | Telemetrias operacionais aprovadas pelo validador e limiares de severidade cadastrados para o ativo. | Evento de alerta gerado com identificador único, ativo associado, localização, grandeza violada, valor medido, nível de severidade e notificação visual direcionada na interface. | A identificação de parâmetro fora dos limites nominais gera um registro de alerta no banco de dados e adiciona o alerta à fila do técnico, ordenada pela severidade, com o alerta mais grave no topo e, entre alertas da mesma severidade, os de ativos Tier 1 primeiro (ver [**RNF02**](#rnf02)); a ordem da fila e a localização do ativo no alerta seguem as etapas 2 e 3 da jornada futura (seção 3.2.2); como a JLL informou no *kickoff* que os limites de falha variam de cliente para cliente, os limiares são cadastrados pelo `Coordenador de Facilities` por tipo de equipamento em cada cliente, sem regravar o firmware (ver [**RNF07**](#rnf07)); para HVAC, +10% para atenção e +15% ou temperatura > 85°C para crítico seguem como valores iniciais preliminares, e, nos quadros elétricos, a corrente acima da capacidade do circuito também gera alerta; alertas classificados como críticos são apresentados com destaque visual para a equipe técnica de campo; disparos repetidos para a mesma anomalia do mesmo ativo são suprimidos por uma janela de histerese preliminar de 60 minutos; o técnico confirma o recebimento do alerta na interface móvel, com registro do horário da confirmação (ver [**RNF04**](#rnf04)), e um alerta que não for confirmado em 30 minutos (prazo preliminar, configurável por ativo) passa a `Crítico`; o `Coordenador de Facilities` é notificado apenas dos alertas de nível `Crítico`, como indicou a JLL no *kickoff*, inclusive os elevados por falta de confirmação, e acompanha os demais pela fila, só para leitura (Quadro 3). | Alta (MVP) | [**RN01**](#rn01), [**RN02**](#rn02), [**RN03**](#rn03) |
| <a id="rf09"></a>**RF09** | **Emissão de Ficha Técnica Padronizada e Histórico de Eventos** | O sistema deve permitir a consulta ao histórico de anomalias e eventos operacionais por meio de filtros e disponibilizar a geração de uma ficha técnica padronizada em formato para impressão/PDF ao selecionar um alerta, contendo dados do ativo, localização, leitura anômala causadora e formulário para registro manual de atendimento pela equipe de manutenção, sem criar workflow autônomo de ordens de serviço. | Módulo Operacional / Técnico de Manutenção ou Coordenador de *Facilities* | Parâmetros de busca (intervalo de datas, ativo, severidade) ou seleção de um alerta específico. | Tabela paginada com registros históricos de ocorrências ou documento formatado (layout para impressão/PDF) contendo os dados do ativo, localização predial (edifício, bloco, andar), valor medido no disparo, data/hora da ocorrência e campos para anotação da intervenção física. | O histórico retorna os eventos filtrados correspondentes aos critérios de busca; a geração da ficha padronizada renderiza todos os campos de identificação do evento e do equipamento sem acionar chamadas a sistemas externos de ordens de serviço ou criar concorrência com o sistema corporativo legado de chamados da JLL, atendendo integralmente à restrição de negócio da [**RN02**](#rn02) (ver [**RNF03**](#rnf03)); a ficha pode ser impressa pelo computador do edifício, como pediu a JLL no *kickoff*. | Média (MVP) | [**RN02**](#rn02), [**RN04**](#rn04) |
| <a id="rf10"></a>**RF10** | **Consolidação Diária de Consumos e Desempenho em D-1** | O sistema deve executar rotina automática de consolidação diária agregando os volumes de consumo de água (m³), o consumo de energia elétrica (kWh) e as horas de operação dos ativos por setor e propriedade, referenciada ao fuso horário oficial de Brasília (BRT, UTC-3), tratando dados que cheguem com atraso e prevenindo duplicidades em reprocessamentos. | Serviço Agendador de Consolidação (Backend) | Amostras válidas de telemetria coletadas na janela compreendida entre as 00:00:00 e as 23:59:59 (BRT) do dia anterior (D-1). | Registros consolidados diários persistidos na base analítica por ativo, setor e edifício para disponibilização gerencial. | A rotina consolida os dados válidos do dia D-1 utilizando o fuso horário oficial (BRT); registros de telemetria que cheguem com atraso (decorrentes de descarregamento de buffer offline) são integrados aos totais diários correspondentes por recálculo completo do agregado do dia a partir dos dados brutos deduplicados, com sobrescrita do registro (upsert); a consolidação em D-1 para os gestores foi confirmada pela JLL no *kickoff*, mas o horário de execução às 00:00:00 BRT e a disponibilização dos relatórios às 06:00:00 BRT seguem como parâmetros preliminares da equipe, porque a JLL não os definiu; a correção dos totais consolidados segue o [**RNF01**](#rnf01). | Alta (MVP) | [**RN01**](#rn01), [**RN04**](#rn04) |
| <a id="rf11"></a>**RF11** | **Dashboards Gerenciais e Representação Gráfica dos Dados Coletados** | O sistema deve fornecer painéis de controle visuais (dashboards) em ambiente web apresentando a **representação gráfica dos dados coletados** (gráficos de séries temporais de parâmetros operacionais como temperatura, corrente e vibração, e consumo de utilidades como água em m³ e energia em kWh), permitindo a seleção de ativos, grandezas e intervalos de tempo, e exibindo os eventos de anomalia sobrepostos à curva de consumo na mesma linha temporal quando houver dados suficientes. | Módulo de Dashboards (Frontend Web) / Coordenador de *Facilities* e Consultor de Sustentabilidade | Seleção de propriedade, ativo, grandezas físicas e intervalo de datas desejado. | Gráficos interativos de séries temporais (linhas e barras) com eixos dimensionados, unidades de engenharia identificadas e marcadores visuais de ocorrências de anomalia mecânica sobre a linha do tempo de consumo. | O painel renderiza os dados históricos solicitados exibindo com precisão a representação gráfica dos dados coletados (valor numérico, data/hora e unidade de medida em cada ponto da série temporal); quando existirem eventos de anomalia registrados no período, o gráfico apresenta marcadores visuais sobrepostos à curva de consumo para permitir análise comparativa pela equipe técnica, sem inferir causalidade definitiva de forma automatizada no escopo do MVP; os gráficos ficam no painel gerencial, e a interface móvel do técnico não exibe gráficos, como pediu a JLL no *kickoff*. | Alta (MVP) | [**RN01**](#rn01), [**RN03**](#rn03), [**RN06**](#rn06) |
| <a id="rf12"></a>**RF12** | **Indicadores ESG Normalizados e *Benchmarking* de Consumo** | O sistema deve calcular indicadores de intensidade de consumo energético e hídrico aplicando normalização por ocupante e por área construída, e disponibilizar funcionalidade de comparação básica de desempenho (*benchmarking*) entre propriedades de clientes diferentes do portfólio da JLL que compartilhem a mesma metodologia de apuração, com prioridade para o indicador por colaborador, como indicou a JLL no *kickoff*. | Módulo de Sustentabilidade / Consultor de Sustentabilidade | Consumo mensal consolidado de energia (kWh) e água (m³), total médio de colaboradores alocados e área construída útil (m²) de cada edifício selecionado. | Indicadores de intensidade calculados (energético per capita em kWh/colaborador, energético por área em kWh/m², hídrico per capita em m³/colaborador e hídrico por área em m³/m²) e gráfico comparativo com classificação de eficiência entre propriedades com dados compatíveis. | O sistema calcula separadamente os indicadores per capita e por área conforme os critérios definidos na regra de negócio RN05; caso os dados de ocupação não estejam disponíveis para um edifício, o sistema omite o cálculo per capita e sinaliza explicitamente a ausência do dado, restringindo o *benchmarking* entre propriedades exclusivamente à métrica comum disponível (ou per capita, ou área), prevenindo rankings distorcidos ou incomparáveis. | Alta (MVP) | [**RN05**](#rn05) |
| <a id="rf13"></a>**RF13** | **Exportação de Séries Históricas e Telemetria em Formato .CSV** | O sistema deve permitir a exportação dos dados de medições de telemetria, indicadores consolidados de utilidades e histórico de anomalias em arquivos tabulares padronizados com extensão `.csv`, contendo metadados de identificação, cabeçalhos explicativos e codificação de caracteres padronizada para auditorias externas e análises em ferramentas de BI. | Usuário (Consultor de Sustentabilidade) / Módulo de Exportação | Seleção de propriedade, intervalo de datas, tipo de conjunto de dados a exportar (telemetria de ativos, consumo de utilidades ou histórico de alertas) e comando de exportação. | Arquivo tabular com extensão `.csv` em codificação UTF-8 com BOM e com `;` como delimitador, disponibilizado para download. | O arquivo gerado contém cabeçalho estruturado com colunas para identificador do ativo/dispositivo, data/hora em formato ISO 8601, grandeza, unidade de medida, valor numérico e rótulo de validação (`STATUS_NORMAL` ou `STATUS_SENSOR_FAULT`), e abre sem perda de caracteres conforme a meta do [**RNF03**](#rnf03); a funcionalidade é parte integrante do escopo mínimo sustentado pelo TAPI da JLL; a exportação em JSON e o acesso aos dados por API, pedidos pela JLL na Sprint Review 1, ficam registrados para a evolução da solução. | Alta (MVP) | N/A (Funcionalidade sustentada diretamente pela especificação do MVP no documento TAPI da JLL) |

<div align="center">
<sup>Fonte: elaborado pelos autores (2026).</sup>
</div>

### 3.3.2. Regras de Negócio

&nbsp;&nbsp;&nbsp;&nbsp;As regras de negócio a seguir estabelecem as diretrizes corporativas, políticas de governança, restrições operacionais e lógicas de cálculo da plataforma IoT desenvolvida para a **JLL (Jones Lang LaSalle)**. O levantamento foi estruturado a partir das sessões formais de alinhamento com a liderança de engenharia e gestão de *facilities* da contratante, garantindo aderência estrita aos processos da empresa, aos contratos corporativos vigentes e às fronteiras de escopo do MVP. Todas as regras foram redigidas de forma objetiva, mensurável e testável e se associam aos Requisitos Funcionais (RFs) que as implementam e aos Requisitos Não Funcionais (RNFs) da seção 3.3.3, que definem o nível de qualidade mensurável para que cada regra seja cumprida. O status de homologação foi revisado após a Sprint Review 1. Como a validação das regras não ocorre diretamente com a JLL, elas seguem como preliminares até serem validadas no formulário aplicado aos técnicos de manutenção ou verificadas nos testes do protótipo. As regras estão descritas na Tabela 7.

<div align="center">
<sub>Tabela 7 – Regras de negócio da JLL</sub>
</div>

| ID | Regra de Negócio (Enunciado Normativo) | RF(s) Relacionado(s) | RNF(s) Relacionado(s) | Condição de Aplicação | Entradas & Saídas | Restrições & Exceções de Negócio | Critério de Validação | Status de Homologação |
|:---:|---|:---:|:---:|---|---|---|---|:---:|
| <a id="rn01"></a>**RN01** | **Política de Consolidação Temporal e Segregação Operacional da Informação:** O sistema DEVE segregar a disponibilização dos dados conforme a função operacional: para o atendimento técnico em campo, as informações operacionais e alertas acionáveis devem ser fornecidos em tempo real; para a gestão estratégica de contratos e *facilities*, os dados de desempenho, consumo e indicadores ESG devem ser consolidados em **D-1** (fechamento diário), assegurando bases históricas auditáveis e sem flutuações intradiárias transitórias. | `RF01`<br>`RF08`<br>`RF10`<br>`RF11` | `RNF02`<br>`RNF04`<br>`RNF06` | Autenticação do usuário e rotinas de exibição/processamento de dados na plataforma. | **E:** Perfil do usuário (`Técnico de Manutenção`, `Coordenador de Facilities` ou `Consultor de Sustentabilidade`), telemetrias em tempo real e base histórica agregada.<br>**S:** Fila de alertas em tempo real (visão de campo) ou relatórios/dashboards consolidados em D-1 (visão gestora). | Vedada a alteração retroativa de consolidações já fechadas sem registro de reprocessamento em log de auditoria. Diretriz de usabilidade: interfaces de campo devem priorizar visualização leve e acionável. | Verificação de permissões e conferência de que relatórios gerenciais utilizam exclusivamente a base fechada D-1. | **Preliminar**<br>Revisada na Sprint Review 1, a verificar nos testes do protótipo |
| <a id="rn02"></a>**RN02** | **Desacoplamento e Não Intervenção no Workflow Corporativo de Ordens de Serviço (OS):** Ao identificar anomalias ou violações de parâmetros operacionais, a plataforma DEVE gerar eventos de alerta e disponibilizar a emissão de ficha técnica padronizada para atendimento, sendo VEDADA a criação autônoma de workflow completo de OS no escopo da plataforma, de modo a prevenir conflito, redundância ou descontinuidade no sistema corporativo legado de chamados da JLL. | `RF08`<br>`RF09` | `RNF03` | Detecção de anomalia ou ultrapassagem de limiares operacionais cadastrados. | **E:** Registro de anomalia (`asset_id`, grandeza violada, severidade, timestamp de disparo).<br>**S:** Notificação de alerta na plataforma e ficha técnica padronizada para impressão/PDF. | A integração automatizada via API com o ERP/sistema de chamados da JLL é tratada como evolução futura, fora do escopo do MVP. | Confirmação de que o ciclo do alerta gera notificação e ficha descritiva sem acionar criação de chamado em software externo. | **Preliminar**<br>Revisada na Sprint Review 1, a verificar nos testes do protótipo |
| <a id="rn03"></a>**RN03** | **Priorização Crítica de Sistemas HVAC / Climatização:** Equipamentos de ar-condicionado central, *chillers* e bombas de água gelada DEVEM ser classificados com nível de criticidade máxima (*Tier 1*). O monitoramento contínuo desses ativos tem prioridade operacional absoluta de processamento e resposta, tolerando desvios térmicos e mecânicos apenas dentro de faixas estritas de segurança para assegurar a continuidade de ambientes corporativos críticos. | `RF02`<br>`RF04`<br>`RF07`<br>`RF08`<br>`RF11` | `RNF02`<br>`RNF07`<br>`RNF08` | Cadastro de equipamentos, processamento contínuo de regras de alerta e categorização de risco. | **E:** Tipo de ativo (`HVAC_CHILLER`, `BOMBA`), telemetrias operacionais (temperatura de carcaça, corrente RMS, vibração mecânica).<br>**S:** Classificação 'Tier 1' no catálogo de ativos, estado operacional atualizado e alertas prioritários. | Restrições de instalação física: o sensoriamento deve ser estritamente não invasivo (sensores de contato e split-core), sem desmontagem ou perfuração que viole garantias do maquinário. | Simulação de anomalia térmica em *chiller* gerando notificação crítica prioritária em tempo hábil para a equipe técnica. | **Preliminar**<br>Revisada na Sprint Review 1, a validar no formulário com os técnicos |
| <a id="rn04"></a>**RN04** | **Alinhamento à Periodicidade Contratual de Manutenção Preventiva:** O acompanhamento preditivo e o histórico de intervenções operacionais DEVEM sincronizar-se com os ciclos de manutenção preventiva padronizados adotados pela JLL: **trimestral (3 meses), semestral (6 meses) e anual (12 meses)**, emitindo avisos de antecedência para viabilizar o planejamento prévio de suprimentos e equipes. | `RF09`<br>`RF10` | *N/A (pós-MVP)* | Módulo de gestão de ativos, horímetros e acompanhamento de planos de manutenção. | **E:** Data da última preventiva realizada, horímetro acumulado do ativo e ciclo contratual cadastrado.<br>**S:** Contagem regressiva para a próxima intervenção e avisos preventivos programados. | **Restrição de escopo do MVP:** O cálculo automatizado de contagem regressiva por datas ou horímetros não foi contemplado no escopo funcional do MVP (Sprint 1), sendo mantida como regra de referência de governança para o backlog de sprints futuras. O MVP já fornece a base da regra: as horas de operação dos ativos consolidadas no RF10 e o histórico de eventos do RF09. | Aferição documental de conformidade dos ciclos em caso de desenvolvimento de módulo preventivo futuro; no MVP, atua como especificação de governança contratual. | **Planejada (pós-MVP)**<br>Escopo mantido na Sprint Review 1, com base de dados no RF09 e no RF10 |
| <a id="rn05"></a>**RN05** | **Normalização de Consumo por Ocupação e Área Útil (*Benchmarking* ESG):** As comparações de consumo de utilidades (energia em kWh e água em m³) entre diferentes edifícios corporativos DEVEM ser normalizadas pelo volume de colaboradores alocados (Índice Per Capita), neutralizando distorções provocadas pelo trabalho híbrido. Na indisponibilidade comprovada de contagem de ocupantes, admite-se provisoriamente a normalização por área útil (m²), com sinalização mandatória de ressalva. | `RF12` | `RNF01` | Geração de relatórios de sustentabilidade, auditorias ambientais (e.g. LEED) e rankings ESG. | **E:** Consumo total mensal medido (energia em kWh e água em m³), média de colaboradores alocados e área útil (m²).<br>**S:** Indicadores per capita (kWh/colaborador e m³/colaborador), indicadores por área (kWh/m² e m³/m²) e *benchmarking* homogêneo. | Vedada a comparação direta de ranking entre edifícios avaliados sob bases métricas heterogêneas (per capita versus área útil). | Conferência dos cálculos dos indicadores e bloqueio de comparabilidade quando as bases métricas forem incompatíveis. | **Preliminar**<br>Revisada na Sprint Review 1, a verificar nos testes do protótipo |
| <a id="rn06"></a>**RN06** | **Correlação Temporal entre Degradação Eletromecânica e Desperdício de Utilidades:** O sistema DEVE evidenciar a relação temporal e quantitativa entre a ocorrência de anomalias em equipamentos e os desvios de consumo energético e hídrico. No escopo do MVP, a análise fundamenta-se na sobreposição temporal entre os eventos de falha e a curva física de consumo (ΔkWh e Δm³), sem arbitrar valores monetários fictícios na ausência de tarifas contratuais homologadas. | `RF11` | *Sem RNF específico* | Módulo analítico de correlação e relatórios consolidados de *facilities*. | **E:** Histórico de eventos de anomalia mecânica/térmica e séries temporais de consumo de utilidades.<br>**S:** Painel de correlação temporal demonstrando o desvio físico de consumo antes, durante e após a anomalia. | A estimativa financeira em Reais exige tarifas contratuais homologadas pela JLL; sem essas tarifas, o sistema expressa apenas o impacto físico (ΔkWh, Δm³). | Verificação no front-end da sobreposição correta dos marcadores de anomalia sobre a série temporal de consumo. | **Preliminar**<br>Revisada na Sprint Review 1, a verificar nos testes do protótipo |
| <a id="rn07"></a>**RN07** | **Continuidade Operacional e Preservação Cronológica sob Falhas de Conectividade:** A plataforma DEVE garantir resiliência e integridade na coleta de dados em ambientes prediais remotos ou de baixa cobertura de rede, exigindo que os dispositivos retenham as amostras localmente durante quedas de sinal e as retransmitam em estrita ordem cronológica após a recuperação da rede, sem perdas ou lacunas na série histórica. | `RF02`<br>`RF03`<br>`RF05`<br>`RF07` | `RNF05` | Aquisição, enfileiramento e transmissão de telemetrias em ambientes prediais (subsolos, casas de máquinas). | **E:** Amostras de telemetria coletadas na ponta e sinal de status do enlace de rede.<br>**S:** Transmissão em tempo real sob rede disponível; retenção local autônoma sob falha e descarregamento sequencial ordenado na reconexão. | As especificações dos mecanismos eletrônicos de armazenamento local e protocolos de comunicação são detalhadas nos requisitos técnicos. | Simulação de interrupção de enlace em bancada por período controlado, comprovando retransmissão integral sem lacunas temporais. | **Preliminar**<br>Revisada na Sprint Review 1, a verificar nos testes do protótipo |
| <a id="rn08"></a>**RN08** | **Isolamento de Telemetrias Espúrias e Integridade da Base Analítica:** Leituras que apresentem valores fora dos limites físicos plausíveis ou corrompidas DEVEM receber imediatamente o rótulo `STATUS_SENSOR_FAULT`, ser registradas em log técnico de instrumentação e ser **excluídas compulsoriamente dos cálculos de médias prediais, totalizadores de consumo e *benchmarking* ESG**, preservando a integridade das auditorias. | `RF05`<br>`RF06` | `RNF01`<br>`RNF07` | Ingestão e validação sintático-semântica de telemetria no pipeline de backend. | **E:** Registros de telemetria recebidos e tabela de limites físicos absolutos de sensoriamento.<br>**S:** Registros válidos homologados; registros inválidos rotulados com `STATUS_SENSOR_FAULT` e descartados dos cálculos de utilidades. | O método definitivo de imputação ou interpolação estatística de dados ausentes permanece formalmente como pendência técnica pós-MVP. | Testes comprovando que registros marcados com `STATUS_SENSOR_FAULT` não afetam os totalizadores diários nem as médias de consumo. | **Preliminar**<br>Revisada na Sprint Review 1, a verificar nos testes do protótipo |

<div align="center">
<sup>Fonte: elaborado pelos autores (2026).</sup>
</div>

### 3.3.3. Requisitos Não Funcionais: 8 Eixos ISO/IEC 25010

&nbsp;&nbsp;&nbsp;&nbsp;Os requisitos não funcionais (RNFs) definem como o sistema deve se comportar, e não o que ele faz, estabelecendo restrições e níveis de qualidade que podem ser medidos [<sup>29</sup>](#r29). Na plataforma da JLL, eles se aplicam ao dispositivo de campo com os sensores reais, à comunicação com a plataforma e à plataforma web que recebe os dados e dispara os alertas.

&nbsp;&nbsp;&nbsp;&nbsp;Os RNFs foram organizados segundo a norma ISO/IEC 25010:2011, que divide a qualidade de um sistema em oito características: adequação funcional, eficiência de desempenho, compatibilidade, usabilidade, confiabilidade, segurança, manutenibilidade e portabilidade [<sup>30</sup>](#r30). A norma foi adotada por oferecer um vocabulário comum à equipe e à JLL e por garantir que nenhuma dimensão de qualidade fique sem requisito. Cada RNF corresponde a uma característica, possui uma métrica ou critério de teste e indica os RFs e as RNs que sustenta, o que permite incorporá-lo à matriz de rastreabilidade da seção 3.3.4. Os requisitos estão descritos na Tabela 8.

<div align="center">
<sub>Tabela 8 – Requisitos não funcionais segundo a ISO/IEC 25010:2011</sub>
</div>

| ID | Característica e subcaracterística ISO/IEC 25010 | Requisito | Métrica ou critério de teste | Justificativa de negócio | RF/RN relacionados |
|:---:|:---|:---|:---|:---|:---:|
| <a id="rnf01"></a>**RNF01** | **Adequação funcional**<br>Subcaracterística: correção funcional | Os resultados que a JLL usa para decidir devem estar corretos: os indicadores ESG, os totais de consumo e a severidade dos alertas. | Para 30 dias de dados do protótipo físico, que formam o mês consolidado usado pela [**RF12**](#rf12), os totais de consumo da consolidação D-1 e os indicadores calculados pela plataforma são iguais, até a 2ª casa decimal, a um cálculo manual em planilha feito com as mesmas leituras. Leituras com `STATUS_SENSOR_FAULT` inseridas de propósito não alteram os totais. 100% dos casos de teste de alerta saem com a severidade correta (Tabela 1). | Os indicadores vão para relatórios ESG de clientes e investidores, e o consultor Pedro Vaz confere a validade dos dados para não apresentar números distorcidos (seção 3.2.1). Isso depende da normalização da [**RN05**](#rn05) e da exclusão de leituras inválidas da [**RN08**](#rn08). | [**RF06**](#rf06), [**RF08**](#rf08), [**RF10**](#rf10), [**RF12**](#rf12)<br>[**RN05**](#rn05), [**RN08**](#rn08) |
| <a id="rnf02"></a>**RNF02** | **Eficiência de desempenho**<br>Subcaracterística: comportamento em relação ao tempo | Com a rede disponível, o alerta de uma leitura fora do limite deve aparecer na interface do técnico em poucos segundos após a coleta, e, quando houver alertas ao mesmo tempo, os de ativos Tier 1 devem ficar no topo da lista. | Em 30 disparos no protótipo online (seção 3.4.4), forçando o `AHT10` ou o `MPU-6050` acima do limite, o tempo entre o `timestamp_coleta` e a exibição do alerta fica em até 5 s no percentil 95 (p95), e nenhum alerta passa de 10 s, com o ESP32 e o computador de teste sincronizados por NTP. Em 10 disparos simultâneos de um alerta de ativo Tier 1 e de um alerta de ativo não Tier 1, o alerta Tier 1 aparece no topo da lista em 100% dos casos. | O técnico Marcos Oliveira tem como metas ficar sabendo na hora quando um equipamento sair do normal e atender primeiro o que é mais grave, e precisa de alertas no celular, na hora (seção 3.2.1). [**RN01**](#rn01) e [**RN03**](#rn03) exigem alertas em tempo real com prioridade para Tier 1. A latência é medida por percentil, e não pela média, para não esconder os casos mais lentos [<sup>34</sup>](#r34). A meta de 5 s foi estimada somando o maior tempo publicado de cada etapa: cerca de 80 ms para a leitura digital de temperatura e umidade do `AHT10` [<sup>35</sup>](#r35), 195 ms para um broker MQTT em nuvem com QoS 1, no p90, o maior percentil publicado [<sup>36</sup>](#r36), e até 1,3 s no p95 da entrega de mudanças do banco pelo Supabase Realtime no modo mais lento, Postgres Changes no plano menor [<sup>37</sup>](#r37). A arquitetura (seção 3.3.5) adotou o SSE do backend, que não tem tempo publicado, por isso esse modo do Supabase Realtime entra como estimativa conservadora da entrega. Com Broadcast, o p95 publicado cai para 132 ms. O total fica em cerca de 1,6 s, e os 3,4 s restantes até o p95 de 5 s cobrem o Wi-Fi do prédio, a regra de alerta e a diferença entre o p90 e o p95 do broker. O ensaio preliminar em bancada no protótipo online atendeu aos limites observados, mas o requisito permanece com **status parcial** até a repetição confirmatória em nuvem (`Render → Vercel`, seção 3.4.5) com registro tabular completo dos três critérios (`p95 ≤ 5 s` em 30 disparos, máximo `≤ 10 s` e `10/10` *Tier 1* simultâneos). | [**RF05**](#rf05), [**RF07**](#rf07), [**RF08**](#rf08)<br>[**RN01**](#rn01), [**RN03**](#rn03) |
| <a id="rnf03"></a>**RNF03** | **Compatibilidade**<br>Subcaracterísticas: interoperabilidade e coexistência | Os dados devem sair da plataforma em formatos abertos e documentados, para uso em outras ferramentas da JLL, e a plataforma deve conviver com o sistema de chamados da JLL sem acioná-lo. | Em 10 exportações, o `.csv`, gerado em UTF-8 com BOM e com `;` como delimitador, abre com duplo clique no Excel em pt-BR e é importado no Power BI sem perder acentos nem deslocar colunas. Em 1 hora de operação do protótipo online (seção 3.4.4), 100% das mensagens MQTT trazem os campos obrigatórios da [**RF05**](#rf05) (`device_id`, `sensor_id`, `timestamp_coleta`, `tipo_medicao`, `valor`, `unidade` e `status`). Em todos os casos de teste de alerta, nenhuma requisição sai da plataforma para o sistema de chamados. | Alguns parceiros atuais não liberam acesso aos dados por API, o que impede cruzá-los com outros sistemas (seção 3.1.1.1). A [**RN02**](#rn02) proíbe substituir o sistema de chamados da JLL, e os relatórios ESG são montados em ferramentas como Excel e Power BI. | [**RF05**](#rf05), [**RF09**](#rf09), [**RF13**](#rf13)<br>[**RN02**](#rn02) |
| <a id="rnf04"></a>**RNF04** | **Usabilidade**<br>Subcaracterísticas: operabilidade e apreensibilidade | Cada perfil deve concluir as tarefas principais da sua rotina na primeira vez que usa a plataforma, sem ajuda e sem treinamento prévio, no aparelho que usa no dia a dia: o técnico no celular, em campo, e o coordenador e o consultor no computador. | Teste de usabilidade moderado, com 5 participantes por perfil e 3 tarefas cada (roteiro na seção 3.3.3.1). Em cada perfil, pelo menos 12 das 15 execuções de tarefa (5 participantes × 3 tarefas) são concluídas sem ajuda, a meta de 80% da Tabela 1. Na tarefa de confirmar o alerta crítico no celular, feita de luvas, a mediana dos 5 técnicos fica em até 30 s e até 3 toques. | Os três perfis usam a plataforma em contextos diferentes (seção 3.1.3.3). O técnico Marcos Oliveira tem letramento digital básico em três áreas e precisa entender e confirmar o alerta em poucos segundos, muitas vezes de luvas; da confirmação depende a elevação do alerta após 30 minutos ([**RF08**](#rf08)). A coordenadora Juliana Ribeiro precisa ver o essencial primeiro, e o consultor Pedro Vaz precisa entender de onde vem cada indicador (seção 3.2.1). A [**RN01**](#rn01) pede interfaces de campo leves e acionáveis. | [**RF01**](#rf01), [**RF06**](#rf06), [**RF07**](#rf07), [**RF08**](#rf08), [**RF10**](#rf10), [**RF11**](#rf11), [**RF12**](#rf12), [**RF13**](#rf13)<br>[**RN01**](#rn01) |
| <a id="rnf05"></a>**RNF05** | **Confiabilidade**<br>Subcaracterística: tolerância a falhas e recuperabilidade | Durante quedas de rede de até 24 horas, o dispositivo deve continuar coletando, guardar as leituras no cartão microSD do [**RF03**](#rf03) e, ao reconectar, reenviá-las em ordem, sem perdas nem duplicidades. | No protótipo online (seção 3.4.4), após 5 quedas de Wi-Fi de 10 minutos e 1 queda de 24 horas, 100% das leituras gravadas no cartão estão na base, em ordem e sem duplicidade. Em 24 horas de operação, pelo menos 95% das leituras esperadas são recebidas, sem contar as marcadas com `STATUS_SENSOR_FAULT`, a mesma regra da medida da Tabela 1. | A [**RN07**](#rn07) exige coleta sem lacunas, e o sinal é fraco nas casas de máquinas e subsolos (seção 3.2.1). As quedas curtas representam o sinal fraco do dia a dia, e a de 24 horas, uma falha só resolvida no dia seguinte, que a consolidação D-1 ainda absorve ([**RF10**](#rf10)). Um dia de leituras ocupa poucos megabytes no cartão. O critério de sucesso de 95% das leituras (Tabela 1) depende disso. | [**RF03**](#rf03), [**RF04**](#rf04), [**RF05**](#rf05), [**RF10**](#rf10)<br>[**RN07**](#rn07) |
| <a id="rnf06"></a>**RNF06** | **Segurança**<br>Subcaracterísticas: confidencialidade, integridade, autenticidade e responsabilização | A plataforma deve proteger os dados dos clientes da JLL e as credenciais dos usuários: cada perfil acessa só o que o Quadro 3 permite, senhas e sessão não ficam expostas, a comunicação é cifrada, cada dispositivo publica só nos próprios tópicos, as chaves secretas ficam fora do código e todo acesso fica registrado. | Seis verificações, com o roteiro na seção 3.3.3.2: 100% das rotas fora do perfil retornam HTTP 403; 100% das senhas guardadas como *hash* bcrypt; cookie de sessão com HttpOnly, Secure e SameSite; web só por HTTPS e MQTT só por TLS, com credencial e permissão de tópico por dispositivo; acesso por linha (RLS) ativo em 100% das tabelas e nenhuma chave secreta no repositório; 100% dos logins e acessos negados no registro de acessos, mantido por 6 meses, prazo adotado com base no art. 15 do Marco Civil da Internet [<sup>33</sup>](#r33). | A [**RN01**](#rn01) separa a informação por função, e o [**RF01**](#rf01) aplica essa separação por perfil; o bloqueio precisa valer no servidor, porque esconder um botão não impede o acesso. Manter com a JLL o controle sobre os dados dos clientes é um benefício estratégico (seção 3.1.3.4), e a seção 3.1.6.9 proíbe divulgar os dados operacionais sem autorização. O técnico Marcos Oliveira tem letramento básico em segurança e pode compartilhar informações do cliente sem pensar no sigilo (seção 3.2.1), por isso a proteção precisa estar no sistema, e não no cuidado de quem usa. As medidas são as da política de privacidade (seções 3.1.6.7, 3.1.6.8 e 3.1.6.10) e atendem ao art. 46 da LGPD [<sup>13</sup>](#r13). | [**RF01**](#rf01), [**RF05**](#rf05), [**RF12**](#rf12), [**RF13**](#rf13)<br>[**RN01**](#rn01) |
| <a id="rnf07"></a>**RNF07** | **Manutenibilidade**<br>Subcaracterísticas: modificabilidade, testabilidade e modularidade | A plataforma deve poder ser ajustada e evoluir sem regravar os dispositivos: os limiares de alerta de cada tipo de ativo mudam pela própria plataforma, as regras de cálculo têm testes automatizados e cada edifício pode ter só parte do monitoramento ativa. | Três verificações, com o roteiro na seção 3.3.3.3: alterar o limiar de atenção do tipo HVAC leva até 5 min, do início da alteração ao alerta gerado com o novo valor, sem mudança no repositório nem regravação do firmware; pelo menos 70% das linhas cobertas por testes nos módulos de validação, alertas, consolidação e indicadores; e um edifício só com HVAC funciona sem erro nas telas de água. | A seção 3.1.3.2 prevê implantar a plataforma aos poucos, conforme a maturidade de cada cliente, e o [**RF08**](#rf08) pede limiares ajustáveis por tipo de equipamento; a coordenadora Juliana Ribeiro define o que é crítico para cada cliente, porque isso muda de contrato para contrato (seção 3.2.1). Se cada ajuste exigisse regravar o firmware, a JLL dependeria de quem mantém o código, o tipo de dependência de fornecedor que uma plataforma própria quer reduzir (seção 3.1.3.4). Os testes mantêm as regras da [**RN03**](#rn03) e da [**RN08**](#rn08) valendo a cada mudança. | [**RF02**](#rf02), [**RF06**](#rf06), [**RF08**](#rf08), [**RF10**](#rf10), [**RF11**](#rf11), [**RF12**](#rf12)<br>[**RN03**](#rn03), [**RN08**](#rn08) |
| <a id="rnf08"></a>**RNF08** | **Portabilidade**<br>Subcaracterísticas: instalabilidade e adaptabilidade | A solução deve poder ser levada a outros edifícios do portfólio, como galpões logísticos e *data centers*, a outros tipos de equipamento e aos aparelhos dos usuários sem mudança de código, sempre com instalação não invasiva ([**RN03**](#rn03)). | Três verificações, com o roteiro na seção 3.3.3.4: um dispositivo novo instalado e cadastrado em até 30 min, sem abrir nem perfurar o equipamento e com a mesma versão de firmware dos demais; um galpão e um tipo de equipamento novos funcionando só por cadastro, sem mudança no repositório; e 100% das telas sem rolagem horizontal nem conteúdo cortado nos navegadores definidos, em telas a partir de 360 px. | Uma plataforma própria só reduz a dependência de fornecedores e leva o monitoramento a mais clientes com custo menor (seção 3.1.3.4) se cada novo edifício não exigir trabalho de desenvolvimento. Os clientes citados no problema incluem galpões logísticos e *data centers* (seção 3.1.3.1), e a instalação não invasiva da [**RN03**](#rn03) preserva a garantia dos fabricantes, o que permite usar o mesmo kit em equipamentos de marcas diferentes (seção 3.1.3.2). O técnico usa o celular em campo, a coordenadora alterna entre notebook e celular, e o consultor usa o computador (seção 3.2.1). | [**RF01**](#rf01), [**RF02**](#rf02), [**RF03**](#rf03), [**RF04**](#rf04), [**RF05**](#rf05), [**RF11**](#rf11)<br>[**RN03**](#rn03) |

<div align="center">
<sup>Fonte: elaborado pelos autores (2026).</sup>
</div>

&nbsp;&nbsp;&nbsp;&nbsp;Com essa estrutura, cada característica da norma passa a ter um requisito verificável, ligado às regras de negócio da JLL e aos requisitos funcionais que o implementam. Os critérios de teste definidos para cada RNF são aplicados nos protótipos físico e online, e os resultados obtidos estão registrados nas seções 3.4.2 a 3.4.5.

#### 3.3.3.1. Roteiro de teste do RNF04 (usabilidade)

&nbsp;&nbsp;&nbsp;&nbsp;O teste é moderado e por tarefas. Como cada perfil usa uma interface própria, cada um é testado como um grupo separado de 5 participantes. Esse número segue a recomendação de Nielsen para encontrar a maior parte dos problemas de usabilidade de uma interface [<sup>31</sup>](#r31). Ele serve para revelar problemas, e não para medir a taxa de sucesso com precisão estatística, por isso a meta de 80% funciona como critério de aceite do protótipo, e não como estimativa para todos os usuários da JLL. Cada participante testa um único perfil, sem demonstração prévia da plataforma, recebe o cenário da persona correspondente (seção 3.2.1) e executa as três tarefas do perfil.

&nbsp;&nbsp;&nbsp;&nbsp;Os participantes devem ser, de preferência, técnicos e gestores de *facilities* indicados pela JLL. Se for preciso recorrer a estudantes do Inteli de fora do grupo, os resultados terão uma limitação, que será registrada junto com eles: os estudantes têm letramento digital mais alto que o de Marcos Oliveira, básico em três das cinco áreas do DigComp, e tendem a concluir as tarefas do técnico com mais facilidade que ele. Por isso, o perfil técnico é o que mais precisa de participantes reais, e um resultado obtido só com estudantes nesse perfil será tratado como preliminar.

&nbsp;&nbsp;&nbsp;&nbsp;As tarefas de cada perfil são:

- **Técnico de Manutenção (celular, em pé e de luvas de trabalho com ponta compatível com tela sensível ao toque):** T1, dizer o equipamento, o local, o valor medido e a gravidade do alerta mais grave da fila; T2, confirmar o recebimento desse alerta; T3, dizer se outro alerta da fila é do equipamento, do sensor (`STATUS_SENSOR_FAULT`) ou da conexão (`Desconectado`);
- **Coordenador de *Facilities* (computador):** T1, dizer quais ativos de um edifício estão em `Crítico` ou `Desconectado`; T2, encontrar o consumo de energia e água do dia anterior (D-1) de um edifício e apontar no gráfico o momento de uma anomalia; T3, localizar um alerta elevado a `Crítico` por falta de confirmação;
- **Consultor de Sustentabilidade (computador):** T1, comparar dois edifícios pelo indicador kWh/m²; T2, apontar um edifício sem indicador per capita e dizer por quê; T3, exportar em `.csv` o consumo de um edifício em um período.

&nbsp;&nbsp;&nbsp;&nbsp;Uma tarefa conta como concluída sem ajuda quando o resultado está correto, sai em até 5 minutos e o moderador não intervém. O moderador cronometra cada tarefa e grava a tela do celular na T2 do técnico, para contar os toques. A meta de 80% fica próxima da taxa média de conclusão de 78% observada em cerca de 1.200 tarefas de testes de usabilidade [<sup>38</sup>](#r38), e os 3 toques correspondem a abrir a notificação, abrir o alerta e confirmar. As metas são:

- **Taxa de sucesso:** em cada perfil, pelo menos 12 das 15 execuções de tarefa (5 participantes × 3 tarefas) concluídas sem ajuda, ou seja, 80% (Tabela 1);
- **Confirmação do alerta (T2 do técnico):** mediana dos 5 participantes de até 30 segundos entre a exibição do alerta crítico na tela e o registro da confirmação, e mediana de até 3 toques no mesmo intervalo.

#### 3.3.3.2. Roteiro de teste do RNF06 (segurança)

&nbsp;&nbsp;&nbsp;&nbsp;Os testes usam as três contas fictícias previstas na política de privacidade (seção 3.1.6.3), uma por perfil. O que cada perfil pode acessar está no Quadro 3, que segue o [**RF01**](#rf01), o [**RF12**](#rf12) e o [**RF13**](#rf13) e serve de base para o teste de acesso por perfil.

<div align="center">
<sub>Quadro 3 – Permissões de acesso por perfil</sub>
</div>

| Área da plataforma | Técnico de Manutenção | Coordenador de *Facilities* | Consultor de Sustentabilidade |
|:---|:---:|:---:|:---:|
| Fila de alertas e confirmação de recebimento ([**RF08**](#rf08)) | Sim | Só leitura | Não (403) |
| Estado dos ativos em tempo real ([**RF07**](#rf07)) | Sim | Sim | Não (403) |
| Ficha técnica e histórico de eventos ([**RF09**](#rf09)) | Sim | Só leitura | Não (403) |
| Painéis de consumo consolidados em D-1 ([**RF10**](#rf10), [**RF11**](#rf11)) | Não (403) | Sim | Sim |
| Indicadores ESG e *benchmarking* ([**RF12**](#rf12)) | Não (403) | Não (403) | Sim |
| Exportação em `.xlsx` ou `.csv` e validação de faturas ([**RF13**](#rf13)) | Não (403) | Não (403) | Sim |
| Cadastro de limiares (no MVP, dispositivos e ativos direto no banco) ([**RF02**](#rf02), [**RF08**](#rf08)) | Não (403) | Sim | Não (403) |
| Registro de acessos | Não (403) | Não (403) | Não (403) |

<div align="center">
<sup>Fonte: elaborado pelos autores (2026).</sup>
</div>

&nbsp;&nbsp;&nbsp;&nbsp;"Sim" indica que o perfil pode ver e agir; "Só leitura", que pode ver, mas não alterar; e "Não (403)", que o servidor recusa a requisição. O registro de acessos não fica aberto a nenhum perfil: só a equipe responsável o consulta, direto no banco. As verificações e suas metas são:

- **(a) Acesso por perfil:** um roteiro automatizado de requisições, autenticado com cada conta, chama todas as rotas de página e de API das áreas do Quadro 3. Meta: 100% das combinações marcadas como "Não" retornam HTTP 403, sem dados no corpo da resposta; as marcadas como "Só leitura" recusam alterações com HTTP 403; e, sem sessão, todas as rotas retornam HTTP 401 ou levam à tela de login;
- **(b) Senhas:** consulta à tabela de usuários do Supabase. Meta: 100% das senhas aparecem como *hash* bcrypt (prefixo `$2`), e a busca pelas senhas das contas de teste no repositório e nos logs retorna zero ocorrências;
- **(c) Sessão:** após o login, a aba de cookies das ferramentas do navegador mostra o cookie de sessão. Meta: o cookie tem os atributos HttpOnly, Secure e SameSite=Lax, e `document.cookie`, no console, não mostra o token. Na solução implementada, o login e a renovação da sessão são feitos pelo backend, que emite o cookie `ecofluxo_sessao` com um JWT próprio (HS256), sem o pacote `@supabase/ssr` no navegador. O login federado com Google (`GET /api/auth/google` e `/api/auth/google/callback`) segue o mesmo modelo server-side (redirect com PKCE, `state`, `nonce` e verificação *fail-closed* em `public.profiles`), emitindo o mesmo cookie `HttpOnly` sem expor tokens ao navegador;
- **(d) Comunicação:** uma requisição por `http://` e conexões de teste ao broker MQTT. Meta: o `http://` é redirecionado para `https://` com certificado válido; um cliente MQTT sem TLS ou sem credencial é recusado; um dispositivo que tenta publicar no tópico de um ativo que não é seu (`jll/{propriedade}/{ativo}/telemetria`, [**RF05**](#rf05)) é barrado pela lista de controle de acesso (ACL) do broker, e a mensagem não chega aos assinantes; e o painel do broker mostra os dispositivos conectados pela porta 8883. O broker adotado na arquitetura é o **EMQX Cloud** (seção 3.3.5), configurado com TLS e ACL por tópico;
- **(e) Banco e chaves:** consulta às tabelas do Supabase e varredura do repositório e do código enviado ao navegador. Meta: acesso por linha (RLS) ativo em 100% das tabelas; uma consulta direta às tabelas com a chave pública (*anon*), sem login, retorna vazio; e nenhuma chave secreta (chave de serviço do Supabase ou credencial do broker) é encontrada. Na solução implementada, o navegador não recebe nenhuma chave do Supabase: todo acesso passa pelo backend, que confere o perfil, e a RLS fica como segunda barreira;
- **(f) Registro de acessos:** para cada perfil, um login correto, um com senha errada, eventos de verificação em 2 etapas (`MFA_ENABLED`, `MFA_DISABLED`, `MFA_VERIFIED`, `MFA_CHALLENGE_FAILED`) e um acesso negado; depois, um registro com data de mais de 6 meses, inserido de propósito. Meta: 100% dos eventos aparecem no registro com usuário, endereço IP, data e hora, rota e resultado, e o registro antigo é apagado pela rotina de retenção (seção 3.1.6.7).

#### 3.3.3.3. Roteiro de teste do RNF07 (manutenibilidade)

&nbsp;&nbsp;&nbsp;&nbsp;No protótipo do Wokwi, os limites e prazos estão fixos no código do firmware, em constantes como `LIMITE_CONSUMO_ALTO_L` e `PRAZO_RECONHECIMENTO_MS` (seção 3.4.1.8), e mudar qualquer um deles exige recompilar e regravar o ESP32. Na plataforma, esses valores passam a ser configurados por tipo de ativo, e os testes a seguir verificam isso. A meta de 70% de cobertura fica entre os níveis considerados aceitável (60%) e louvável (75%) no Google [<sup>39</sup>](#r39), adequada a uma prova de conceito que concentra os testes nas regras de negócio, e os 5 minutos cobrem abrir o cadastro, alterar o limiar e enviar uma leitura de teste:

- **(a) Limiares configuráveis:** com um dispositivo enviando leituras simuladas, um integrante que não escreveu o código altera, seguindo a documentação, o limiar de atenção do tipo HVAC e envia uma leitura que só ultrapassa o novo limiar. Meta: até 5 minutos entre o início da alteração e o alerta gerado com o novo valor, sem nenhuma mudança no repositório e com a mesma versão de firmware no dispositivo. O prazo de confirmação dos alertas ([**RF08**](#rf08)) é configurado e testado da mesma forma;
- **(b) Testes automatizados:** relatório da ferramenta de cobertura da linguagem adotada. Meta: pelo menos 70% das linhas cobertas nos módulos de validação ([**RF06**](#rf06)), alertas ([**RF08**](#rf08)), consolidação ([**RF10**](#rf10)) e indicadores ([**RF12**](#rf12)), com todos os testes aprovados antes de cada integração ao ramo principal; e, após cada mudança no firmware, 100% dos casos de teste do protótipo aprovados (seção 3.4);
- **(c) Implantação por módulos:** cadastrar um edifício só com HVAC, sem medidor de água. Meta: os alertas e o painel de HVAC funcionam, e as telas de água e de indicadores informam que não há medição, sem erro e sem mudança de código.

#### 3.3.3.4. Roteiro de teste do RNF08 (portabilidade)

&nbsp;&nbsp;&nbsp;&nbsp;A plataforma é uma aplicação web responsiva e instalável como **Progressive Web App (PWA)** (seções 3.1.6.1 e 3.3.5, com `manifest.webmanifest` e *Service Worker*). Os 30 minutos de instalação cobrem fixar os sensores por fora do equipamento, ligar o dispositivo e configurar a rede, e a largura mínima de 360 px é a de muitos celulares Android de entrada. As verificações são:

- **(a) Instalação de dispositivos:** em bancada, um integrante que não montou o dispositivo segue o guia de instalação três vezes, em um equipamento simulado, e configura a rede Wi-Fi e a identificação do dispositivo sem alterar o código. Meta: cada instalação em até 30 minutos, do dispositivo desligado até a primeira leitura aparecer na plataforma ligada ao ativo certo ([**RF02**](#rf02)); nenhuma etapa que abra ou perfure o equipamento, com os sensores fixados por fora ([**RF04**](#rf04), [**RN03**](#rn03)); e a mesma versão de firmware em todos os dispositivos;
- **(b) Novos edifícios e equipamentos:** cadastrar um galpão logístico fictício com um ativo de tipo novo (por exemplo, uma bomba de recalque) e ligar a ele um dispositivo que envia leituras no formato do [**RF05**](#rf05). Meta: as leituras aparecem no painel e geram alertas com os limiares do novo tipo, sem nenhuma mudança no repositório;
- **(c) Navegadores e telas:** abrir as telas de cada perfil (Quadro 3) no Chrome e no Edge no computador, no Chrome no Android e no Safari no iPhone, nas duas versões mais recentes de cada um, nas larguras de 360, 768 e 1366 px, em um celular Android e um iPhone reais e no modo responsivo do navegador. Meta: 100% das combinações sem rolagem horizontal, sem conteúdo cortado ou sobreposto e com todos os botões utilizáveis.

### 3.3.4. Matriz de Rastreabilidade (RTM)

&nbsp;&nbsp;&nbsp;&nbsp;A Matriz de Rastreabilidade de Requisitos (RTM) consolida a rastreabilidade bidirecional da solução IoT desenvolvida para a **JLL**. Cada requisito funcional (RF) é ligado à persona ou ao ator que o usa, às regras de negócio (RNs) que implementa, aos requisitos não funcionais (RNFs) que o sustentam, ao critério de aceite, ao caso de teste que o verifica e à evidência planejada. Os atores seguem a Tabela 6, e os perfis com acesso a cada área seguem o Quadro 3 (seção 3.3.3.2). Os RNFs de cada RF são os mesmos da coluna "RF/RN relacionados" da Tabela 8, por isso a ligação vale nos dois sentidos, e todos os RNFs aparecem em pelo menos um RF.

&nbsp;&nbsp;&nbsp;&nbsp;Os casos de teste do protótipo do Wokwi (seção 3.4.1) são ligados a cada RF pelas regras do protótipo (RP), e os do protótipo físico (seção 3.4.2) verificam a coleta de água e o armazenamento local no cartão microSD, e os do protótipo com MQTT (seção 3.4.3) verificam os demais sensores, o display, o botão e a conexão ao broker. Os RFs que dependem de banco de dados ou interface web, que os protótipos ainda não cobrem integralmente na bancada física, apontam para os ensaios simulados de resiliência (CT23 a CT25 da seção 3.4.1.10) e para os testes de RNFs correspondentes: o roteiro das seções 3.3.3.1 a 3.3.3.4, no caso do [**RNF04**](#rnf04), do [**RNF06**](#rnf06), do [**RNF07**](#rnf07) e do [**RNF08**](#rnf08), ou a métrica da Tabela 8, no caso do [**RNF01**](#rnf01), do [**RNF02**](#rnf02), do [**RNF03**](#rnf03) e do [**RNF05**](#rnf05). Os CT01 a CT25 do Wokwi são preservados. Os CT26 a CT54 da bancada, o CT55 do medidor ultrassônico (seção 3.4.4.2) e os CT56 a CT58 do protótipo final (seção 3.4.5.6) estão vinculados abaixo, com links para os procedimentos, resultados e evidências. Cada vínculo representa cobertura parcial ou apoio técnico ao requisito completo, não sua aprovação integral. Os resultados e as limitações conhecidos ficam registrados na linha do RF afetado. A Tabela 9 apresenta a matriz.

<div align="center">
<sub>Tabela 9 – Matriz de rastreabilidade de requisitos</sub>
</div>

| Persona / Ator | RF | RN(s) Relacionada(s) | RNF(s) Relacionado(s) | Critério de Aceite / Comportamento Esperado | Caso de teste (CTs das seções 3.4.1 a 3.4.5 ou teste de RNF da seção 3.3.3) | Evidência Planejada |
|---|:---:|:---:|:---:|---|---|---|
| **Técnico de Manutenção**, **Coordenador de Facilities**, **Consultor de Sustentabilidade** | [**RF01**](#rf01) | [**RN01**](#rn01) | [**RNF04**](#rnf04), [**RNF06**](#rnf06), [**RNF08**](#rnf08) | Login com e-mail corporativo e senha, login federado (**Google OAuth 2.0**) e verificação em 2 etapas (**2FA/TOTP**), recusado com credenciais incorretas, inativas ou 2ª etapa pendente; cada perfil acessa só as áreas do Quadro 3: o Técnico de Manutenção, a fila de alertas com a confirmação, o estado dos ativos em tempo real e a ficha técnica com o histórico; o Coordenador de *Facilities*, essas mesmas áreas (a fila só para leitura), os painéis consolidados em D-1 e o cadastro de limiares (no MVP, dispositivos e ativos são cadastrados direto no banco); o Consultor de Sustentabilidade, os painéis consolidados em D-1, os indicadores ESG, o *benchmarking*, a exportação em `.xlsx` ou `.csv` e a validação de faturas; rota fora do perfil ou alteração em área só de leitura retorna HTTP 403, rota sem sessão retorna HTTP 401 ou leva ao login, e todo login e acesso negado fica no registro de acessos. | Backend (`src/backend/tests/`): `auth.test.js`, `googleOAuth.test.js`, `mfa.test.js`, `sessao.test.js`, `perfis.test.js` e `luna.test.js` (aprovados).<br>Teste do [**RNF06**](#rnf06) (seção 3.3.3.2): verificações (a) acesso por perfil, (b) senhas, (c) sessão e (f) registro de acessos.<br>Teste do [**RNF04**](#rnf04) (seção 3.3.3.1): três tarefas de cada perfil concluídas sem ajuda.<br>Teste do [**RNF08**](#rnf08) (seção 3.3.3.4): verificação (c), telas de cada perfil nos navegadores e larguras definidos. | Suíte automatizada de autenticação/OAuth/2FA/RBAC (`src/backend/tests/`), captura de tela do bloqueio HTTP 403 e extrato do registro de acessos com usuário, endereço IP, data e hora, rota e resultado. |
| **Coordenador de Facilities** (único perfil com acesso ao cadastro no Quadro 3) | [**RF02**](#rf02) | [**RN03**](#rn03), [**RN07**](#rn07) | [**RNF07**](#rnf07), [**RNF08**](#rnf08) | Cadastro do dispositivo (`device_id` e endereço MAC), dos sensores, do ativo (`asset_id`), da criticidade (Tier 1 ou standard) e da localização (propriedade, bloco, andar e ambiente), recusado com HTTP 409 se o `device_id` ou o MAC já existirem; cada telemetria com o par (`device_id`, `sensor_id`) é ligada ao ativo e à localização cadastrados; um dispositivo novo é instalado e cadastrado em até 30 minutos, e um edifício ou um tipo de ativo novo passa a funcionar só por cadastro, sem mudança de código. | Teste do [**RNF08**](#rnf08) (seção 3.3.3.4): verificações (a) instalação de dispositivos e (b) novos edifícios e equipamentos<br>Teste do [**RNF07**](#rnf07) (seção 3.3.3.3): verificação (c), edifício cadastrado só com HVAC | Script de migração do banco com as restrições de unicidade, resposta HTTP 409 no cadastro duplicado, tempos das três instalações do [**RNF08**](#rnf08) e teste unitário da ligação entre dispositivo, sensor e ativo. |
| **Dispositivo IoT** (firmware do ESP32) | [**RF03**](#rf03) | [**RN07**](#rn07) | [**RNF05**](#rnf05), [**RNF08**](#rnf08) | Conexão em **Wi-Fi 2,4 GHz WPA2-PSK** (sem 802.1X ou portal cativo externo no MVP), reconexão automática após queda, gravação local no microSD por até 24 h com `timestamp_coleta` original (ou reconstrução de `hora_origem`) e reenvio ordenado (FIFO, individual ou em lotes `{base}/telemetria/lote`) com sincronização `sync/pedido` → `sync/resposta`, `PUBACK` e desduplicação na base (`uq_telemetry_dedup`). | Bancada: [CT26](#ct26), [CT29](#ct29), [CT30](#ct30), [CT32](#ct32), [CT34](#ct34) e [CT35](#ct35) (microSD e restauro); [CT47](#ct47) e [CT54](#ct54) (Wi-Fi/broker).<br>Integrado: [CS05](#cs05) e [CS06](#cs06) (aprovados).<br>Backend e banco: `ingestao.test.js`, `telemetriaRepo.test.js`, `sync.test.js`, `hora.test.js`, `cartaoSd.test.js`, `motor.test.js` e 35 testes SQL/PGlite (`database/testes`, seção 3.4.4.8).<br>RNF: [**RNF05**](#rnf05) (quedas de 10 min e 24 h) e [**RNF08**](#rnf08) (configuração Wi-Fi).<br>**Status:** gravação/restauro no SD, reconexão Wi-Fi/broker, envio ordenado/sincronizado pelo microSD (seção 3.4.4.8) e desduplicação no banco estão implementados, cobertos em testes automatizados e comprovados no [CS05](#cs05); pendente o ensaio de 24 h do [**RNF05**](#rnf05). | CSV local ([CT30](#ct30)), vídeos ([CT34](#ct34), [CT35](#ct35), [CS05](#cs05), [CS06](#cs06)), testes do backend e `database/testes`. Pendente: ensaio de 24 h ([**RNF05**](#rnf05)). |
| **Sensores** e **Dispositivo IoT** (hardware de campo) | [**RF04**](#rf04) | [**RN03**](#rn03) | [**RNF05**](#rnf05), [**RNF08**](#rnf08) | Coleta não invasiva em campo de temperatura e umidade ambiente, corrente RMS, tensão RMS, vibração, vazão e volume de água, energia, vazamento e contagem de pessoas (ciclo de 30 s no MVP; 10 s na bancada), preservando falhas com `STATUS_SENSOR_FAULT`. | Wokwi: CT18, CT22, CT25.<br>Bancada: [CT27](#ct27) (aprovado pelo critério revisado, erro de 13,4% em 1 L acumulado), [CT28](#ct28), [CT29](#ct29), [CT31](#ct31), [CT33](#ct33), [CT36](#ct36) a [CT43](#ct43) e [CT50](#ct50).<br>Online: [CT55](#ct55) do `TUF-2000M` (seção 3.4.4.2, aprovado em bancada), [CS01](#cs01) (aprovado) e [CS03](#cs03) (aprovado para a conferência entre LCD e painel: tensão, corrente e potência ativa consistentes por 5 ciclos).<br>RNF: [**RNF08**](#rnf08) e [**RNF05**](#rnf05).<br>**Status (ver tabela por grandeza na seção 3.3.5):** com CT dedicado aprovado: água em bancada (`YF-S201` em linha, CT27–CT31), corrente (`SCT-013-030`, CT41), clima (`AHT10`, CT42) e vazamento (`LM393`, CT43); tensão, corrente e potência ativa conferidas entre LCD e painel no [CS03](#cs03). Implementados sem CT dedicado aprovado: tensão (`ZMPT101B`), presença (`VL53L0X`), vibração (`MPU-6050`, Sprint 4). Também aprovado em bancada: vazão e volume de água por medição não invasiva com o `TUF-2000M` ([CT55](#ct55), Sprint 4). Sinalização de falha do `MPU-6050` aprovada no [CT56](#ct56). | Tabela de cobertura por grandeza (seção 3.3.5), evidências CT27 a CT50, vídeos do [CS01](#cs01) e do [CS03](#cs03) e `consolidacao.test.js`. Evidência do ultrassom: vídeo do [CT55](#ct55). Pendências: CTs dedicados de `ZMPT101B`, `VL53L0X` e `MPU-6050`. |
| **Dispositivo IoT** (publicador MQTT) e **Plataforma Central** (assinante MQTT) | [**RF05**](#rf05) | [**RN07**](#rn07), [**RN08**](#rn08) | [**RNF02**](#rnf02), [**RNF03**](#rnf03), [**RNF05**](#rnf05), [**RNF06**](#rnf06), [**RNF08**](#rnf08) | Payload JSON com os 7 campos obrigatórios publicado em `jll/{propriedade}/{ativo}/telemetria` (e `telemetria/lote` no backlog) com `MQTT/TLS` (`QoS 1`, `ACL`), decodificado e gravado sem duplicidade no banco. | Bancada: [CT46](#ct46) a [CT50](#ct50) (aprovados).<br>Integrado e backend: [CS01](#cs01), [CS03](#cs03), [CS04](#cs04), [CS05](#cs05) e [CS06](#cs06) (aprovados), `modelos.test.js`, `ingestao.test.js`, `telemetriaRepo.test.js` e `sync.test.js` (aprovados).<br>RNF: [**RNF02**](#rnf02), [**RNF03**](#rnf03), [**RNF05**](#rnf05), [**RNF06**](#rnf06), [**RNF08**](#rnf08).<br>**Status:** publicação TLS/QoS 1 comprovada na bancada, fluxo normal e recuperação pós-queda validados ponta a ponta em [CS01](#cs01) e [CS05](#cs05) e ingestão idempotente comprovada no backend; resta o ensaio contínuo de 1 h ([**RNF03**](#rnf03)). | Payload capturado no broker, log TLS porta 8883, vídeos de [CS01](#cs01) e [CS05](#cs05) e suíte `npm test` (`src/backend/tests/`). |
| **Pipeline de Validação** (backend) e **Borda** (firmware) | [**RF06**](#rf06) | [**RN08**](#rn08) | [**RNF01**](#rnf01), [**RNF04**](#rnf04), [**RNF07**](#rnf07) | Rejeição de payloads malformados na entrada; marcação de valores fisicamente impossíveis (fora de `LIMITES_FISICOS` ou `asset_thresholds`) como `STATUS_SENSOR_FAULT` com preservação bruta para auditoria e exclusão dos cálculos de consumo e alertas; anomalias plausíveis seguem para o [**RF08**](#rf08). | Wokwi: CT08, CT11, CT14, CT15, CT23.<br>Bancada (borda): [CT31](#ct31), [CT32](#ct32), [CT36](#ct36) e [CT51](#ct51) a [CT53](#ct53) (desconexão e limites locais).<br>Integrado: [CS04](#cs04) (sensor desconectado no painel sem gerar alerta, aprovado).<br>Backend (`src/backend/tests/`, 227 testes automatizados): `modelos.test.js`, `central.test.js`, `ingestao.test.js`, `motor.test.js`, `hidrometroLuz.test.js`, `fechamento.test.js` e `telemetriaRepo.test.js` (validação de esquema, faixas físicas, auditoria bruta, exclusão de alertas e filtro `status = 'STATUS_NORMAL'` no consumo).<br>RNF: [**RNF01**](#rnf01), [**RNF04**](#rnf04), [**RNF07**](#rnf07).<br>**Status:** borda comprovada em bancada e validação/exclusão, fechamento D-1 (`fechamentoService.js` → `fechamentos_diarios`, `00:05 BRT`) e aviso de hidrômetro parado (`horas_sem_fluxo`, [CT36](#ct36)) comprovados em testes automatizados; pendente conferência de 30 dias contínuos do D-1 ([**RNF01**](#rnf01)). | Execução de `npm test` em `src/backend` (227 testes automatizados), vídeo do [CS04](#cs04), CSV do [CT31](#ct31) e conferência futura de 30 dias da rotina D-1. |
| **Técnico de Manutenção**, **Coordenador de Facilities** | [**RF07**](#rf07) | [**RN03**](#rn03), [**RN07**](#rn07) | [**RNF02**](#rnf02), [**RNF04**](#rnf04) | Estado de cada ativo, com prioridade para os Tier 1, em `Normal` (parâmetros na faixa nominal), `Atenção` ou `Crítico` (limiares do [**RF08**](#rf08)) e `Desconectado` (3 ciclos nominais sem telemetria, ou 90 segundos com o ciclo de 30 s), com a data e a hora da última comunicação; a interface mostra o novo estado assim que o backend o processa. | Wokwi: autoteste → CT01; diagnóstico I2C do LCD → CT24; RP01, RP02, RP05, RP07 → CT02, CT04, CT05, CT08, CT10, CT13, CT16, CT17<br>Protótipo físico: [CT26](#ct26) (inicialização), [CT33](#ct33) (erro do LCD), [CT37](#ct37) (alternância de falhas simultâneas) e [CT38](#ct38) (perfil de água), aprovados como apoio à sinalização local; não validam classificação dos ativos na interface nem usabilidade com os participantes do RNF04<br>Protótipo com MQTT: [CT44](#ct44) (troca de tela pelo botão) e [CT45](#ct45) (telas do display atualizadas a cada ciclo), aprovados como apoio à sinalização local<br>Protótipo online: [CS01](#cs01) a [CS06](#cs06) (estado dos ativos no painel), com o prazo de 3 ciclos sem telemetria para `Desconectado` comprovado no [CS05](#cs05) e no [CS06](#cs06)<br>Protótipo final: [CT57](#ct57) (operação normal no celular do técnico), aprovado<br>Teste do [**RNF04**](#rnf04) (seção 3.3.3.1): tarefa T1 do coordenador e T3 do técnico<br>Teste do [**RNF02**](#rnf02) (Tabela 8): tempo entre a coleta e a exibição na interface<br>**Limitação:** no Wokwi, a perda de comunicação é simulada pelo botão E04 (CT14 a CT17). | Gravação de tela das transições de estado na interface web e teste do tempo limite de desconexão (*heartbeat*). |
| **Técnico de Manutenção**, **Coordenador de Facilities** (só leitura na fila; cadastra os limiares) | [**RF08**](#rf08) | [**RN01**](#rn01), [**RN02**](#rn02), [**RN03**](#rn03) | [**RNF01**](#rnf01), [**RNF02**](#rnf02), [**RNF04**](#rnf04), [**RNF07**](#rnf07) | Alerta de `Atenção` e `Crítico` pelos limites configurados por ativo na própria plataforma (`asset_thresholds`) ou, sem cadastro, pelos limites padrão baseados em normas (por exemplo, 27 °C e 30 °C para temperatura, pela ABNT NBR 16401-2 [<sup>67</sup>](#r67)); alerta registrado com ativo, grandeza, valor medido e severidade, sem abrir chamado no sistema da JLL ([**RN02**](#rn02)); com a rede disponível, o alerta aparece ao técnico em até 5 s no p95, e o de ativo Tier 1 fica no topo da lista; a mesma anomalia não gera novo alerta enquanto o anterior estiver aberto e, depois de resolvido, só volta a alertar após a janela de rearme (60 min no limite cadastrado e 2 min nos limites padrão); o técnico confirma o recebimento (inclusive offline via fila *IndexedDB* do PWA com reenvio idempotente por `Idempotency-Key`), com o horário registrado, e, sem confirmação em 30 minutos, o alerta passa a `Crítico` e é notificado ao Coordenador de *Facilities*. | Wokwi: RP01, RP02, RP03, RP04, RP08, RP11, RP12 → CT02, CT03, CT05, CT06, CT07, CT08, CT09, CT10, CT12, CT13, CT17, CT19, CT20, CT21<br>Protótipo com MQTT: [CT43](#ct43) (vazamento detectado e encerrado), aprovado<br>Protótipo online: [CS02](#cs02) (alerta de temperatura e acionamento do LED) e [CS04](#cs04) (sem alerta para leitura com falha de sensor), aprovados<br>Protótipo final: [CT58](#ct58) (acionamento do buzzer), aprovado<br>Backend (`src/backend/tests/`): `alertas.test.js`, `motor.test.js`, `limites.test.js` e `idempotencia.test.js` (sincronização offline idempotente e conferência de conta em aparelho compartilhado)<br>Teste do [**RNF07**](#rnf07) (seção 3.3.3.3): verificação (a), limiar e prazo de confirmação alterados na plataforma em até 5 minutos<br>Teste do [**RNF04**](#rnf04) (seção 3.3.3.1): tarefas T1 e T2 do técnico, com a confirmação de luvas em até 30 s e 3 toques, e T3 do coordenador<br>Teste do [**RNF02**](#rnf02) (Tabela 8): p95 de até 5 s e alerta Tier 1 no topo<br>Teste do [**RNF01**](#rnf01) (Tabela 8): 100% dos casos de alerta com a severidade correta<br>**Limitação:** no Wokwi, o prazo de confirmação é reduzido a 15 s (RP03) e os problemas são simulados por botões, sem os limiares de +10% e +15%; no protótipo online, o disparo de alerta com acionamento do LED e entrega em até 10 s foi comprovado no [CS02](#cs02) e a ordenação *Tier 1* em `central.test.js`, permanecendo o [**RNF02**](#rnf02) com status parcial até o registro tabular completo dos três critérios (30 disparos e 10 pares simultâneos) em `Render → Vercel`. | Registro do alerta no banco com a severidade correta, vídeo do [CS02](#cs02), horário da confirmação, testes de supressão/idempotência (`alertas.test.js`, `idempotencia.test.js`) e log da elevação a `Crítico` com o aviso ao coordenador. |
| **Técnico de Manutenção**, **Coordenador de Facilities** | [**RF09**](#rf09) | [**RN02**](#rn02), [**RN04**](#rn04) (pós-MVP, ver nota) | [**RNF03**](#rnf03) | Histórico de eventos filtrado por intervalo de datas, ativo e severidade; ao selecionar um alerta, ficha técnica para impressão ou PDF com o ativo, a localização (edifício, bloco e andar), o valor medido, a data e a hora da ocorrência e campos para anotar o atendimento; nenhuma requisição sai da plataforma para o sistema de chamados da JLL ([**RN02**](#rn02)). | Wokwi: RP05 → CT04 (duração da ocorrência e tempo médio de reparo registrados).<br>Backend (`src/backend/tests/`): `alertas.test.js`, `perfis.test.js` e `central.test.js` (histórico, detalhe do alerta e ficha técnica sem chamadas externas).<br>Teste do [**RNF03**](#rnf03) (Tabela 8): nenhuma requisição ao sistema de chamados nos casos de teste de alerta.<br>**Status:** histórico filtrado e ficha técnica implementados no backend e no painel PWA; pendente evidência formal de impressão/PDF pós-deploy em nuvem. | Arquivo PDF gerado com os dados do evento, testes de histórico/ficha (`alertas.test.js`, `perfis.test.js`) e log de rede sem chamada à API de ordens de serviço externa. |
| **Serviço Agendador de Consolidação** (backend), com os dados para o **Coordenador de Facilities** e o **Consultor de Sustentabilidade** | [**RF10**](#rf10) | [**RN01**](#rn01), [**RN04**](#rn04) (pós-MVP, ver nota) | [**RNF01**](#rnf01), [**RNF04**](#rnf04), [**RNF05**](#rnf05), [**RNF07**](#rnf07) | Rotina diária, às 00:05 BRT (UTC-3), que consolida por edifício o consumo de água (m³) e de energia (kWh) das 00:00:00 às 23:59:59 do dia anterior (D-1), com os relatórios disponíveis às 06:00 BRT (horários preliminares); leituras atrasadas, vindas do cartão microSD após uma queda de rede, refazem o total do dia a partir dos dados brutos, sem duplicidade (*upsert*); leituras com `STATUS_SENSOR_FAULT` ficam fora dos totais; em 30 dias de dados, os totais são iguais, até a 2ª casa decimal, ao cálculo manual em planilha. | Teste do [**RNF01**](#rnf01) (Tabela 8): totais da consolidação D-1 iguais ao cálculo em planilha<br>Teste do [**RNF05**](#rnf05) (Tabela 8): queda de 24 horas absorvida pela consolidação D-1<br>Teste do [**RNF07**](#rnf07) (seção 3.3.3.3): verificação (b), cobertura do módulo de consolidação<br>Teste do [**RNF04**](#rnf04) (seção 3.3.3.1): tarefa T2 do coordenador, encontrar o consumo D-1 de um edifício | Registros da tabela agregada diária, log de execução da rotina às 00:05 BRT e planilha de conferência dos totais. |
| **Coordenador de Facilities**, **Consultor de Sustentabilidade** | [**RF11**](#rf11) | [**RN01**](#rn01), [**RN03**](#rn03), [**RN06**](#rn06) | [**RNF04**](#rnf04), [**RNF07**](#rnf07), [**RNF08**](#rnf08) | Painéis gerenciais com a base consolidada em D-1 e gráficos de séries temporais de temperatura, corrente, vibração e consumo de água (m³) e energia (kWh), com seleção de propriedade, ativo, grandeza e período e com valor, data e hora e unidade em cada ponto; quando houver anomalias no período, marcadores sobre a curva de consumo mostram o desvio físico (ΔkWh e Δm³), sem valores em reais e sem inferir a causa de forma automática; um edifício sem medidor de água mostra o painel de HVAC e informa que não há medição de água; telas sem rolagem horizontal a partir de 360 px. | Teste do [**RNF04**](#rnf04) (seção 3.3.3.1): tarefa T2 do coordenador, apontar no gráfico o momento de uma anomalia<br>Teste do [**RNF07**](#rnf07) (seção 3.3.3.3): verificação (c), edifício só com HVAC<br>Teste do [**RNF08**](#rnf08) (seção 3.3.3.4): verificação (c), navegadores e telas | Captura de tela do gráfico com o marcador da anomalia e o desvio físico, e capturas das telas nas larguras de 360, 768 e 1366 px. |
| **Consultor de Sustentabilidade** | [**RF12**](#rf12) | [**RN05**](#rn05) | [**RNF01**](#rnf01), [**RNF04**](#rnf04), [**RNF06**](#rnf06), [**RNF07**](#rnf07) | Indicadores calculados separadamente por ocupante (kWh/colaborador e m³/colaborador) e por área útil (kWh/m² e m³/m²) a partir do consumo mensal consolidado; sem dado de ocupação, o indicador per capita é omitido e a ausência é sinalizada, e o *benchmarking* usa só a métrica comum aos edifícios, sem comparar per capita com área; em 30 dias de dados, os indicadores são iguais, até a 2ª casa decimal, ao cálculo manual em planilha. | Wokwi: RP13 → CT18 (consumo de água por m²)<br>Teste do [**RNF01**](#rnf01) (Tabela 8): indicadores iguais ao cálculo em planilha<br>Teste do [**RNF04**](#rnf04) (seção 3.3.3.1): tarefas T1 e T2 do consultor<br>Teste do [**RNF06**](#rnf06) (seção 3.3.3.2): verificação (a), indicadores negados ao técnico e ao coordenador<br>Teste do [**RNF07**](#rnf07) (seção 3.3.3.3): verificação (b), cobertura do módulo de indicadores<br>**Limitação:** o Wokwi calcula só o consumo de água por m², com a área fictícia de 2.000 m²; o indicador per capita e o bloqueio de comparação entre bases diferentes dependem da plataforma. | Relatório de sustentabilidade com memorial de cálculo, planilha de conferência e mensagem de bloqueio de comparação entre bases diferentes. |
| **Consultor de Sustentabilidade** | [**RF13**](#rf13) | *N/A (sustentado pelo TAPI da JLL)* | [**RNF03**](#rnf03), [**RNF04**](#rnf04), [**RNF06**](#rnf06) | Exportação em `.csv` da telemetria, do consumo consolidado ou do histórico de alertas, por propriedade e período, em UTF-8 com BOM e com `;` como delimitador, com colunas de ativo ou dispositivo, data e hora em ISO 8601, grandeza, unidade, valor e rótulo de validação (`STATUS_NORMAL` ou `STATUS_SENSOR_FAULT`); em 10 exportações, o arquivo abre com duplo clique no Excel em pt-BR e é importado no Power BI sem perder acentos nem deslocar colunas. | Wokwi: RP10 → CT18 (consumo do período e total acumulado registrados)<br>Protótipo físico: [CT26](#ct26) (criação e estrutura do CSV, aprovado); [CT30](#ct30) e [CT33](#ct33) (apoio à persistência, aprovados); [CT34](#ct34) (retomada da gravação e preservação do histórico, aprovado no reteste); [CT35](#ct35) (interrupção da linha MISO, aprovado no reteste)<br>**Limitação:** arquivo local, com vírgula como delimitador, sem hora sincronizada e com identificadores provisórios; não comprova exportação por propriedade/período pela interface, UTF-8 com BOM e ponto e vírgula, nem os ensaios Excel/Power BI do RNF03<br>Teste do [**RNF03**](#rnf03) (Tabela 8): 10 exportações abertas no Excel e no Power BI<br>Teste do [**RNF04**](#rnf04) (seção 3.3.3.1): tarefa T3 do consultor<br>Teste do [**RNF06**](#rnf06) (seção 3.3.3.2): verificação (a), exportação negada ao técnico e ao coordenador | Arquivo `.csv` exportado, capturas da abertura no Excel e no Power BI e teste automatizado das colunas e da codificação. |

<div align="center">
<sup>Fonte: elaborado pelos autores (2026).</sup>
</div>

> **Nota de rastreabilidade:** a [**RN04**](#rn04) (alinhamento à periodicidade contratual de manutenção preventiva) estabelece os ciclos de manutenção da JLL, trimestral, semestral e anual, e segue fora do MVP, por isso não tem RNF nem caso de teste próprio. A contagem regressiva e os avisos preventivos ficam para depois do MVP, mas a regra já se apoia em dados coletados no MVP: as horas de operação dos ativos, consolidadas pelo [**RF10**](#rf10), formam o horímetro, e o histórico de eventos do [**RF09**](#rf09) registra as intervenções.

**Leitura dos resultados:** na bancada, os CT26 a CT38 somam 13 aprovados (incluindo o [CT27](#ct27) revisado, com erro de 13,4% em 1 L, e os retestes do CT34 e do CT35), e os CT39 a CT54 somam 16 aprovados. O [CT55](#ct55), do medidor ultrassônico não invasivo `TUF-2000M` (seção 3.4.4.2), e os casos complementares [CT56](#ct56) a [CT58](#ct58) (seção 3.4.5.6 — sinalização de falha do MPU-6050, operação normal no celular do técnico e acionamento sonoro do buzzer) foram aprovados. Nos cenários integrados (seção 3.4.4.3), **todos os seis cenários** ([CS01](#cs01), [CS02](#cs02), [CS03](#cs03) (que verificou a concordância entre LCD e painel), [CS04](#cs04), [CS05](#cs05) e [CS06](#cs06)) estão **aprovados**. Na solução web, há **227 testes automatizados** no backend (`src/backend/tests/`, incluindo `idempotencia.test.js`, `fechamento.test.js`, `hidrometroLuz.test.js`, `fatura.test.js`, `mfa.test.js` e `nuvemConfig.test.js`), **179 testes em 9 arquivos no frontend** (`src/frontend/**/*.test.ts*`, incluindo acessibilidade e contraste em `src/frontend/tests/a11y/`) e **35 conferências SQL/PGlite** no banco (`database/testes`). Como testes parciais não equivalem à validação integral em campo, a RTM e o Quadro 9 separam o que está previsto, implementado e comprovado.

### 3.3.5. Arquitetura da Solução

Vídeo de explicação sobre a arquitetura da solução: [▶ Assistir ao vídeo EcoFluxo - Arquitetura da Solução](https://youtu.be/u3PHrYxwm0A)

&nbsp;&nbsp;&nbsp;&nbsp;A arquitetura da solução **EcoFluxo** (Figura 11) organiza-se em quatro camadas (**Percepção**, **Processamento na Borda**, **Comunicação** e **Aplicação**) e é detalhada nas visões **Computacional** e de **Engenharia** do **RM-ODP** (Figura 11a) e na Tabela 10. Na bancada, estão implementados o núcleo de borda (`ESP32 DevKitC`, LCD 16×2 I2C, botão com filtro RC, cinco LEDs, buzzer ativo `BZ1` no `GPIO 13` com publicação de estado em `evento/buzzer` e microSD FAT32 com envio sincronizado), oito sensores (`YF-S201`, `TUF-2000M` não invasivo via RS485/Modbus RTU, `SCT-013-030`, `ZMPT101B`, `LM393`, `AHT10`, `VL53L0X` e `MPU-6050`) e a comunicação **Wi-Fi 2,4 GHz WPA2-PSK**, **NTP** e **MQTT/TLS (`QoS 1`)** no **EMQX Cloud**.

&nbsp;&nbsp;&nbsp;&nbsp;Na camada de **Aplicação**, o backend (`Express`, com a API publicada em modo *serverless* na **Vercel** e a ingestão MQTT contínua em processo persistente, local durante a bancada, com o **Render** previsto), o banco (`Supabase`) e o painel **PWA** (`Next.js` na **Vercel**) implementam ingestão, alertas ao vivo, fechamento diário **D-1** (`fechamentoService.js` → `fechamentos_diarios`, `00:05 BRT`), autenticação com **OAuth 2.0** e **2FA/TOTP**, operação offline isolada por conta com sincronização idempotente, validação de faturas ESG e o agente **Luna** (texto e voz). O núcleo está coberto por **227 testes automatizados** no backend, **35 conferências SQL/PGlite** no banco e pelos seis cenários integrados ([CS01](#cs01) a [CS06](#cs06)) e pelo [CT55](#ct55) do `TUF-2000M`, todos aprovados, restando a conferência de 30 dias contínuos da rotina **D-1** ([**RF10**](#rf10)) e a ingestão MQTT contínua em nuvem.

&nbsp;&nbsp;&nbsp;&nbsp;Por diretriz de negócio ([**RN02**](#rn02), [**RN03**](#rn03), [**RNF03**](#rnf03), [**RNF08**](#rnf08)), a solução opera em **monitoramento exclusivamente passivo**: não há atuadores para intervir nos equipamentos da JLL nem integração com o sistema legado de Ordens de Serviço, e os comandos descendentes (`led_alerta` e `buzzer`) atuam somente nos sinalizadores locais do protótipo. Além disso, a montagem atual do `YF-S201` em linha na bancada ainda não comprova a instalação não invasiva em campo prevista no [**RF04**](#rf04), e o Wi-Fi do MVP está delimitado no [**RF03**](#rf03) a redes **2,4 GHz WPA2-PSK** (SSID e senha), sem suporte a `WPA2-Enterprise / 802.1X` ou portais cativos externos.

<div align="center">
<sub>Figura 11 – Diagrama em blocos da arquitetura técnica da solução EcoFluxo</sub><br>
<a href="../assets/computacao/arquitetura-solucao.png"><img src="../assets/computacao/arquitetura-solucao.png" alt="Diagrama em blocos da arquitetura técnica da solução EcoFluxo em quatro camadas, com protocolos, fluxos e status real de implementação" width="960"></a><br>
<sup>Fonte: elaborado pelos autores (2026).</sup>
</div>

#### Mapeamento Arquitetural nas Visões Computacional e de Engenharia (RM-ODP)

&nbsp;&nbsp;&nbsp;&nbsp;Seguindo a metodologia **RM-ODP (ISO/IEC 10746-3)** da seção 2, a Figura 11a e os quadros abaixo mostram como os blocos da arquitetura correspondem à **Visão Computacional** (componentes lógicos e interfaces tipadas, seção 2.2.3) e à **Visão de Engenharia** (nós distribuídos, canais, transparências e comportamento diante de falhas, seção 2.2.4), complementando a **Visão Tecnológica** da seção 3.3.6.

<div align="center">
<sub>Figura 11a – Mapeamento da arquitetura EcoFluxo nas visões Computacional e de Engenharia do RM-ODP</sub><br>
<a href="../assets/computacao/arquitetura-rm-odp-visoes.png"><img src="../assets/computacao/arquitetura-rm-odp-visoes.png" alt="Mapeamento da arquitetura EcoFluxo segundo o RM-ODP: Visão Computacional com oito objetos computacionais (OC1 a OC8) e interfaces de fluxo, sinal e operacionais; Visão de Engenharia com cinco nós distribuídos, canais C1 a C4 e mecanismos de tolerância a falhas" width="960"></a><br>
<sup>Fonte: elaborado pelos autores (2026).</sup>
</div>

**Visão Computacional (*Computational Viewpoint*, Seção 2.2.3)**

&nbsp;&nbsp;&nbsp;&nbsp;O sistema divide-se em oito **objetos computacionais** (`OC1` a `OC8`) independentes de tecnologia, conectados por **interfaces tipadas** de **Fluxo (*Stream*)**, **Sinal (*Signal*)** e **Operacionais** (requisição e resposta).

<div align="center">
<sub>Quadro 4 – Objetos computacionais, responsabilidades e interfaces tipadas (Visão Computacional RM-ODP)</sub>
</div>

| ID | Objeto Computacional | Responsabilidade lógica | Interfaces tipadas (tipo RM-ODP) | Requisitos |
| :---: | :--- | :--- | :--- | :---: |
| **OC1** | **Coletor e Diagnóstico de Campo** | Amostra grandezas físicas, marca falhas locais (`STATUS_SENSOR_FAULT`) sem descarte e atualiza a sinalização local visual e sonora. | `I_TelemetriaOut` (*Fluxo*): medições tipadas.<br>`I_EventoLocal` (*Sinal*): comando manual de tela/rede, estado da sinalização sonora e atuação local visual/sonora (5 s em críticos). | [**RF04**](#rf04), [**RF06**](#rf06), [**RN03**](#rn03), [**RN08**](#rn08) |
| **OC2** | **Buffer e Persistência Local** | Retém leituras offline em armazenamento local estruturado, restaura contadores no reinício, negocia lacunas (`sync`) e ordena o reenvio FIFO individual ou em lotes. | `I_PersistenciaLocal` (*Operacional*): gravar, restaurar e notificar falha de mídia local.<br>`I_ReenvioFIFO` (*Fluxo*): negociação de lacunas (`sync`) e envio ordenado de lotes. | [**RF03**](#rf03), [**RN07**](#rn07), [**RNF05**](#rnf05) |
| **OC3** | **Roteador de Mensageria** | Desacopla dispositivos e plataforma por hierarquia de tópicos com controle de acesso por dispositivo e entrega confirmada. | `I_PubSubTelemetria` (*Fluxo*): telemetria, lotes e sincronização com entrega confirmada.<br>`I_PresencaComando` (*Sinal*): presença, eventos de falha local, estado do sinalizador sonoro e comandos de sinalização visual/sonora. | [**RF05**](#rf05), [**RNF03**](#rnf03), [**RNF06**](#rnf06) |
| **OC4** | **Ingestão e Validação de Dados** | Valida origem por tópico, contrato de mensagem estruturada e limites físicos, marca espúrias como `STATUS_SENSOR_FAULT`, desduplica gravação e reconstrói `hora_origem`. | `I_IngestaoValida` (*Fluxo*): persistência bruta, auditoria e reconstrução horária.<br>`I_CatalogoLimites` (*Operacional*): ativos, sincronização e faixas físicas. | [**RF02**](#rf02), [**RF05**](#rf05), [**RF06**](#rf06), [**RN08**](#rn08) |
| **OC5** | **Monitoramento e Motor de Alertas** | Controla *heartbeat* (`Desconectado` após 3 ciclos), avalia limiares válidos (ignorando backlog), prioriza *Tier 1*, suprime repetidos e escala em 30 min. | `I_NotificacaoRT` (*Sinal*): alertas e estados ao vivo.<br>`I_SinalizacaoBorda` (*Sinal*): sinalização visual e sonora local (contínua por 5 s em Crítico e grupos de bipes curtos de 5 s em avisos). | [**RF07**](#rf07), [**RF08**](#rf08), [**RN02**](#rn02), [**RN03**](#rn03), [**RNF02**](#rnf02) |
| **OC6** | **Consolidador D-1, Serviço ESG e Faturas** | Exclui leituras espúrias e horas provisórias, agrega consumos em D-1, calcula indicadores ESG (LEED O+M), valida faturas de utilidades e exporta relatórios tabulares. | `I_AnaliticoESG` (*Operacional*): séries, comparação entre edifícios, validação de faturas e exportação. | [**RF10**](#rf10) a [**RF13**](#rf13), [**RN01**](#rn01), [**RN05**](#rn05), [**RNF01**](#rnf01) |
| **OC7** | **Identidade, 2FA, RBAC e Auditoria** | Autentica usuários (credenciais, login federado e verificação em 2 etapas), aplica permissões por perfil (rotas e ferramentas do assistente), confere autoria de ações offline em aparelhos compartilhados e retém auditoria por 6 meses. | `I_AuthRBAC` (*Operacional*): autenticação, 2ª etapa, sessão, controle de acesso por perfil e verificação de autoria offline. | [**RF01**](#rf01), [**RN01**](#rn01), [**RNF06**](#rnf06) |
| **OC8** | **Interface Operacional, Gerencial e Assistente** | Entrega interface bilíngue (`pt-BR`/`en`) e instalável com leitura em cache isolado por conta e fila offline de ações de campo: alertas e ficha ao Técnico (sem OS externa), operação/cadastros/avisos ao Coordenador, ESG/faturas/exportação ao Consultor, gestão de 2FA e assistente contextual (texto e voz). | `I_AcoesUsuario` (*Operacional*): confirmar/resolver (online ou em fila offline idempotente), configurar limites/2FA, enviar avisos, validar faturas, consultar assistente e exportar.<br>`I_StreamPainel` (*Sinal*): atualizações ao vivo e verificação de conectividade. | [**RF03**](#rf03), [**RF07**](#rf07) a [**RF09**](#rf09), [**RF11**](#rf11) a [**RF13**](#rf13), [**RNF04**](#rnf04), [**RNF05**](#rnf05), [**RNF08**](#rnf08) |

<div align="center">
<sup>Fonte: elaborado pelos autores (2026).</sup>
</div>

**Visão de Engenharia (*Engineering Viewpoint*, Seção 2.2.4)**

&nbsp;&nbsp;&nbsp;&nbsp;Os objetos `OC1` a `OC8` distribuem-se em cinco **nós de engenharia** (com suas cápsulas e BEOs), interligados pelos canais `C1` a `C4`, com transparências e tratamento explícito de falhas:

<div align="center">
<sub>Quadro 5 – Nós distribuídos, canais, transparências e comportamento diante de falhas (Visão de Engenharia RM-ODP)</sub>
</div>

| Nó de Engenharia | Cápsula e BEOs | Canais (Stub / Protocolo) | Transparências | Comportamento diante de falhas |
| :--- | :--- | :--- | :--- | :--- |
| **Nó 1: Borda (ESP32 DevKitC)** | Firmware C++ / FreeRTOS, com os módulos `envio`, `rede` e `saidas` e tarefas dedicadas para o botão e os sensores de energia, vibração, presença e ultrassom.<br>**BEOs:** `OC1`, `OC2`. | **C1:** `sensor.h` sobre GPIO/ISR, ADC1, I2C (`Wire`/`Wire1`), SPI (`VSPI`) e `GPIO 13` (`BZ1`).<br>**C2:** `esp_mqtt` sobre Wi-Fi 2,4 GHz WPA2-PSK, MQTT/TLS (`8883`, QoS 1) e NTP (`123`). | Acesso, localização, persistência e falha (reenvio sincronizado do SD). | **Travamento:** WDT de 20 s reinicia e restaura do SD (3× ativa modo degradado).<br>**Sensor falho:** marca `STATUS_SENSOR_FAULT` sem parar os demais ([CT51](#ct51) a [CT53](#ct53), [CS04](#cs04)).<br>**Queda de Wi-Fi/broker:** grava no SD, reconecta e sincroniza via `sync/*` e `telemetria/lote` (seção 3.4.4.8).<br>**Sem SD/MISO:** publica direto da RAM enquanto online e emite aviso retido em `evento/sd` ([CT34](#ct34), [CT35](#ct35)). |
| **Nó 2: Mensageria (EMQX Cloud)** | Serviço Serverless em nuvem.<br>**BEO:** `OC3`. | **C2** e **C3:** MQTT v3.1.1+ sobre TLS (`8883`), QoS 1 (`PUBACK`), credenciais individuais e ACL (`jll/{prop}/{ativo}/#`). | Localização e acesso (produtores e consumidores desacoplados). | **Queda da borda:** publica *Last Will* `offline` em `status`.<br>**Queda do broker:** LEDs `A+Z` na borda, alerta em `GET /api/saude`, reconexão automática e sincronização pós-retorno ([CT49](#ct49), [CS06](#cs06)); plano gratuito exige revisão em produção. |
| **Nó 3: Aplicação (Backend Express / Vercel)** | Node.js 22, com a API *serverless* na Vercel (`src/backend/api/index.js`) e a ingestão MQTT contínua em processo persistente (Docker *multi-stage*, local durante a bancada; `render.yaml` previsto, com *always-on* obrigatório na JLL), protegido com `helmet`, `express-rate-limit` e proteção CSRF (`protegerOrigem`).<br>**BEOs:** `OC4`, `OC5`, `OC6`, `OC7`. | **C3:** `mqtt 5` (TLS `8883`), `supabase-js` (HTTPS `443`) e API Gemini.<br>**C4:** REST HTTPS (tetos JSON `1–32 kb`), OAuth 2.0, 2FA (`ecofluxo_mfa_pendente`), **SSE** (`/api/eventos`), `/api/saude`, `Idempotency-Key` e `X-EcoFluxo-Autor`. | Acesso, idempotência (`idempotenciaService.js`) e tolerância a falhas (fila RAM, gravação linha a linha, recarga de revogações e `RF06`). | **Payload/espúrio:** rejeita inválido; espúrio vira `STATUS_SENSOR_FAULT` sem alertar.<br>**Banco fora/linha ruim:** isola linha; lote volta à fila RAM (teto 5.000); consulta 2FA falha *fail-closed* (`503`, `mfa.test.js`).<br>**Abuso/reinício:** *rate-limit* por IP (`429`) e recarga de bloqueios/revogações de `audit_logs` (`carregarRevogacoes`).<br>**Reenvio PWA/conta trocada:** deduplica por `Idempotency-Key` (TTL 24 h) e barra com `409 CONTA_DIFERENTE` (`idempotencia.test.js`).<br>**Spin-down (MVP):** microSD + EMQX `QoS 1` retêm até *cold start*.<br>**Sem telemetria:** `Desconectado` após 3 ciclos. |
| **Nó 4: Persistência (Supabase / PostgreSQL)** | PostgreSQL 15+ gerenciado com `RLS` em 100% das tabelas (`public.user_mfa` com `AES-256-GCM` exclusiva `service_role`), RPCs e Auth.<br>**BEOs:** dados de `OC4` a `OC7`. | **C3:** HTTPS/TLS (`443`) com `service_role` no backend e `RLS`/`JWT`. | Persistência e transação (ACID, unicidade, consumo atômico 2FA e migração reversível). | **Retransmissão QoS 1/FIFO:** `uq_telemetry_dedup` com `UPSERT ignoreDuplicates` impede duplicatas e detecta conflitos (`telemetriaRepo.test.js`).<br>**Anti-replay 2FA:** `consumir_totp_mfa` e `consumir_backup_mfa` garantem uso único atômico (`migracao-mfa-2fa.sql`).<br>**Sem NTP:** `telemetria_reconstroi_horas` calcula `hora_origem`.<br>**Auditoria:** expurgo > 180 dias (`retencao-auditoria.sql`). |
| **Nó 5: Apresentação (Next.js PWA / Vercel)** | Next.js 15 / React 19 em Docker *multi-stage* e blueprint **Vercel** (`vercel.json`) como **PWA instalável** (`manifest.webmanifest`, `sw.js`, *Cache Storage* por conta, *IndexedDB* `ecofluxo-offline`, `/seguranca` e `lib/pwa.ts`, `≥ 360 px`).<br>**BEO:** `OC8`. | **C4:** HTTPS (`443`), rewrite *first-party* `/api/*` → backend na Vercel (`BACKEND_URL`), **SSE**, sondagem `/api/saude` (20 s / 3 s) e cabeçalhos de idempotência. | Acesso responsivo, instalabilidade, localização e tolerância à desconexão no cliente. | **Offline ou 5xx:** `sw.js` entrega telas e dados em cache isolado por conta; ações de campo vão ao *IndexedDB* e sincronizam ao reconectar.<br>**Troca de conta/logout:** limpa caches das demais contas e bloqueia envio cruzado.<br>**Sessão vencida/2FA pendente/perfil negado:** bloqueio *fail-closed* (`401`/`403`) auditado e corte do SSE (`central.test.js`, `perfis.test.js`, `auth.test.js`, `mfa.test.js`).<br>**Ativo parado:** exibe `Desconectado` após 3 ciclos ([CS05](#cs05), [CS06](#cs06)). |

<div align="center">
<sup>Fonte: elaborado pelos autores (2026).</sup>
</div>

**Correspondência entre as Visões do RM-ODP (Seção 2.3)**

<div align="center">
<sub>Quadro 6 – Correspondência entre as cinco visões do RM-ODP na plataforma EcoFluxo</sub>
</div>

| Visão Empresarial (3.1 / 3.3.2) | Visão de Informação (3.3.1 / `schema.sql`) | Visão Computacional (3.3.5) | Visão de Engenharia (3.3.5) | Visão Tecnológica (3.3.6) |
| :--- | :--- | :--- | :--- | :--- |
| Coleta não invasiva e *Tier 1* ([**RN03**](#rn03)) | `telemetry`, `devices`, `assets` | `OC1` | Nó 1 e Canal C1 | ESP32, `SCT-013`, `ZMPT101B`, `AHT10`, `VL53L0X`, `MPU-6050`, `YF-S201`, `TUF-2000M` (`XY-K485`), `LM393` |
| Continuidade sob queda de rede ([**RN07**](#rn07)) | `recorded_at`, `hora_origem`, `boot_id`, `amostra`, `device_boots`, `uq_telemetry_dedup` | `OC2`, `OC3`, `OC4`, `OC8` | Nós 1, 2, 3, 4 e 5; Canais C2, C3 e C4 | microSD FAT32 (`SPI`), Wi-Fi 2,4 GHz WPA2-PSK, NTP, EMQX (`QoS 1`, `sync/*`, `lote`), PostgreSQL, **PWA** (`sw.js`, *Cache Storage*, *IndexedDB*) e `idempotenciaService.js` |
| Isolamento de dados espúrios ([**RN08**](#rn08)) | `STATUS_NORMAL`, `STATUS_SENSOR_FAULT`, `asset_thresholds` | `OC1`, `OC4`, `OC6` | Nós 1, 3 e 4; Canal C3 | Firmware C++, `validarTelemetria`, `LIMITES_FISICOS`, `ingestaoService`, `telemetriaRepository` |
| Alertas ao vivo sem OS própria ([**RN01**](#rn01), [**RN02**](#rn02)) | `alerts`, `ack_timeout_minutes`, `technical_notes` | `OC5`, `OC7`, `OC8` | Nós 1, 3 e 5; Canais C2 e C4 | Express (processo persistente), SSE (`/api/eventos`), MQTT `led_alerta` e `buzzer` (`BZ1`: 5 s e `bipe`), Next.js **PWA** (`Idempotency-Key`, *IndexedDB*) e PDF |
| Consolidação D-1, ESG e segurança ([**RN01**](#rn01), [**RN05**](#rn05), [**RN06**](#rn06)) | `daily_consolidations`, `locations` (`area_m2`, `occupants_count`), `user_mfa`, `audit_logs` | `OC6`, `OC7`, `OC8` | Nós 3, 4 e 5; Canal C4 | PostgreSQL/Supabase (`RLS`, `AES-256-GCM`), Express/Vercel (RBAC, OAuth 2.0, **2FA/TOTP**, `faturaService.js`, Luna), Next.js/Vercel **PWA** e `.csv`/`.xlsx` |

<div align="center">
<sup>Fonte: elaborado pelos autores (2026).</sup>
</div>

<div align="center">
<sub>Tabela 10 – Especificação técnica e status dos componentes da arquitetura EcoFluxo</sub>
</div>

| Componente | Tipo | Função | Especificações | Conexão/Interface | Status |
| :--- | :--- | :--- | :--- | :--- | :---: |
| **ESP32 DevKitC / ESP-WROOM-32 (`U1`)** | Microcontrolador (Borda) | Coordenar a leitura dos sensores (`10 s` em bancada; `30 s` no MVP, [**RF04**](#rf04)), marcar falhas (`STATUS_SENSOR_FAULT`), gerenciar o *Watchdog*, atualizar LCD/LEDs/buzzer, gravar e sincronizar pelo microSD ([**RF03**](#rf03)) e publicar JSON via MQTT ([**RF05**](#rf05)). | `esp32:esp32:esp32` (core 3.3.12), Dual-Core 32-bit, ADC 12 bits, Wi-Fi 2,4 GHz WPA2-PSK, 5 V via USB, *Watchdog* de 20 s. | Cabeada (GPIO, ADC, I2C, SPI, UART 115200 baud e UART2 em RS485/Modbus RTU) e Wi-Fi 2,4 GHz WPA2-PSK. | **Implementado** *(8 sensores, LCD, LEDs, buzzer, SD+sync, portal Wi-Fi, NTP e MQTT)* |
| **Sensor de Vazão `YF-S201` (`FS1`)** | Sensor (Percepção) | Medir vazão instantânea e volume acumulado de água ([**RF04**](#rf04)). | L/min e L na bancada (m³ no MVP); rosca 1/2" (invasivo na bancada); 1 a 30 L/min (`> 30 L/min` gera `STATUS_SENSOR_FAULT`); 450 pulsos/L; erro observado de **13,4%** em 1 L acumulado ([CT27](#ct27) aprovado). | Cabeada: 5 V, interrupção `FALLING` no **`GPIO 27`** com divisor para `≈ 3,33 V`. | **Implementado** *(bancada; versão não invasiva para campo planejada)* |
| **Transformador de Corrente `SCT-013-030` (`SCT1`)** | Sensor (Percepção) | Medir corrente AC eficaz (RMS) de forma não invasiva (*split-core*) ([**RF04**](#rf04), [**RNF08**](#rnf08)). | 0 a 30 A AC / 1 V com resistor *burden* interno. | Cabeada: conector P2 (`J1`) com divisor de *bias* no **`GPIO 39` (ADC)**. | **Implementado** *(Sprint 3; [CT41](#ct41) e [CS03](#cs03))* |
| **Sensor de Tensão AC `ZMPT101B` (`V1`)** | Sensor (Percepção) | Medir tensão AC eficaz (RMS) para cálculo de potência ativa e energia ([**RF04**](#rf04)). | 0 a 250 V AC (isolado por transformador), 5 V, plugue 2P no primário. | Cabeada: saída analógica com divisor `10 kΩ / 10 kΩ` no **`GPIO 36` (ADC)**. | **Implementado** *(Sprint 3; sem CT dedicado, em [CT48](#ct48)/[CT50](#ct50), [CS01](#cs01) e [CS03](#cs03))* |
| **Sensor de Vazamento (`LK1`)** | Sensor (Percepção) | Detectar presença de água no piso ou bandejas ([**RF04**](#rf04), [**RF08**](#rf08)). | Placa condutiva com comparador `LM393`, alimentação `3,3 V` direta. | Cabeada: sinal no **`GPIO 34`**. | **Implementado** *(Sprint 3; [CT43](#ct43))* |
| **Sensor Ambiental `AHT10` (`ENV1`)** | Sensor (Percepção) | Medir temperatura e umidade relativa do ambiente ([**RF04**](#rf04)). | -40 °C a +85 °C (±0,3 °C) e 0% a 100% UR (±2%). | Cabeada: I2C (`Wire1`), endereço `0x38` (`GPIO 16/17`). | **Implementado** *(Sprint 3; [CT42](#ct42), [CS01](#cs01), [CS02](#cs02) e [CS04](#cs04))* |
| **Sensor Laser ToF `VL53L0X` (`TOF1`)** | Sensor (Percepção) | Contar passagens sem câmera ([**RF04**](#rf04)). Os indicadores por ocupante usam a ocupação cadastrada do edifício ([**RF12**](#rf12)). | Alcance até 2 m (±3%). | Cabeada: I2C (`Wire1`), endereço `0x29` (`GPIO 16/17`). | **Implementado** *(Sprint 3; sem CT dedicado, em [CT48](#ct48)/[CT50](#ct50) e [CS01](#cs01))* |
| **Acelerômetro `MPU-6050` / `GY-521` (`VIB1`)** | Sensor (Percepção) | Medir vibração mecânica RMS em motores e compressores ([**RF04**](#rf04), [**RNF02**](#rnf02)). | Aceleração RMS em **g** (eixos X, Y, Z e resultante), escala `±16 g` a `500 Hz`, giroscópio desativado. | Cabeada: I2C (`Wire1`), endereço `0x68` (`GPIO 16/17`). | **Implementado** *(Sprint 4, seção 3.4.4.1; CT formal pendente)* |
| **Medidor de Vazão Ultrassônico `TUF-2000M` (`UF1`) + Conversor TTL-RS485 `XY-K485` (`CV1`)** | Sensor (Percepção) | Medir vazão instantânea e volume acumulado de água de forma não invasiva, sem corte da tubulação ([**RF04**](#rf04)). | Tempo de trânsito com transdutores de fixação externa `TM-1` (DN50 a DN700); vazão em m³/h, velocidade do fluxo em m/s, qualidade do sinal (0 a 99) e volume calculado pelo ESP32 a partir da vazão, em m³. | Cabeada: RS485 (Modbus RTU, `9600 8N1`, endereço 1) pelo conversor `CV1` na UART2 (`RX = GPIO 14`, `TX = GPIO 15`). | **Implementado** *(Sprint 4, seção 3.4.4.2; [CT55](#ct55) aprovado em bancada)* |
| **Display LCD 16×2 (`HD44780`) + I2C `PCF8574` (`S07`)** | Interface Local | Exibir leituras de água, energia, vazamento, clima, presença e vibração, com o nome da grandeza na linha 1 e o valor com a unidade (ou o estado) na linha 2, além de `SEM LEITURA` e do estado do cartão por extenso (`Cartao SD: OK`, `Cartao SD: ERRO`, alternando com o valor da tela). Na Sprint 5, os rótulos de uma letra (`P:`, `T:`, `V:`) e o aviso `SD!` deram lugar a esse padrão, com legenda na etiqueta da bancada (ocorrência de usabilidade da tarefa 4); os casos de teste anteriores registram os rótulos da época. | 16×2 colunas, 5 V, com verificação de resposta I2C a cada ciclo. | Cabeada: I2C (`Wire`), endereço `0x27` (`GPIO 21/22`). | **Implementado** |
| **5 LEDs de Estado (`S01` a `S04`, `S06`)** | Interface Local | Sinalizar estado local (normal, sem Wi-Fi/broker, alerta, falha de sensor, SD e perfil) e comando `led_alerta`. | 5 LEDs difusos de 5 mm em rotinas não bloqueantes. | Cabeada: Verde `33`, Amarelo `25`, Vermelho `26`, Azul `32` (`100 Ω`) e Branco `4` (`220 Ω`). | **Implementado** |
| **Buzzer Ativo (`BZ1`)** | Sinalizador Sonoro (Interface Local) | Emitir alerta sonoro por **5 segundos** em alertas de nível **Crítico** (`on` sem retenção e `off` com retenção) e bipes curtos de aviso (`bipe` sem `retain`: 2 bipes em `Atenção` e 3 em `Crítico`) ([**RF08**](#rf08)) via `{base}/comando/buzzer`, sem atuar em ativos prediais ([**RN02**](#rn02)). | Acionamento digital contínuo (`HIGH`/`LOW`, sem PWM), inicializado desligado, com controle por `alerta_id` para evitar repetição em reentregas retidas. | Cabeada: saída digital no **`GPIO 13`** e `GND` comum. | **Implementado** *(Sprint 4; seção 3.4.3.23)* |
| **Botão Tátil (`BTN1`)** | Interface Local | Alternar telas do LCD (toque curto) e abrir/fechar o portal Wi-Fi (segurar 10 s) ([**RNF04**](#rnf04)). | Filtro RC (`2 × 10 kΩ`, `100 nF`) com histerese (`< 1500 mV` / `> 2200 mV`) em tarefa FreeRTOS. | Cabeada: entrada ADC no **`GPIO 35`** (máx. `3,3 V`). | **Implementado** |
| **Módulo microSD (`SD1`) + 16 GB FAT32** | Contingência Local | Gravar CSV por sensor, restaurar contadores no *boot* e operar como *buffer* FIFO de até 24 h com sincronização (`sync/*`) e envio em lotes (`telemetria/lote`) ([**RF03**](#rf03), [**RN07**](#rn07), [**RNF05**](#rnf05)). | 16 GB FAT32, CSV de 12 colunas por sensor; reenvio ordenado por `amostra` confirmado por `PUBACK` (`QoS 1`) e aviso de falha em `evento/sd` (seção 3.4.4.8). | Cabeada: **SPI (`VSPI`)** (`CS 5`, `SCK 18`, `MISO 19`, `MOSI 23`). | **Implementado** *([CS05](#cs05) aprovado; 24 h do [RNF05](#rnf05) pendente)* |
| **Broker MQTT (`EMQX Cloud`)** | Mensageria | Receber e rotear `telemetria`, `telemetria/lote`, `status`, `evento/botao`, `evento/sd`, `evento/buzzer`, `sync/*` e comandos `led_alerta` e `buzzer` ([**RF05**](#rf05)). | EMQX Cloud Serverless, **TLS (porta 8883)**, **QoS 1** (`PUBACK`), credencial individual e **ACL** em `jll/{propriedade}/{ativo}/#`. | Wi-Fi 2,4 GHz WPA2-PSK (borda) e IP/TLS (backend). | **Implementado** |
| **Backend (`Express`: API na `Vercel` e ingestão em processo persistente) e Banco (`Supabase`)** | Aplicação e Dados | Assinar MQTT, validar origem, esquema e limites físicos ([**RF06**](#rf06)), persistir sem duplicidade, sincronizar SD, gerar alertas/buzzer ([**RF08**](#rf08)), controlar *heartbeat*, consolidar **D-1**, validar faturas ESG, orquestrar a **Luna** (texto/voz), aplicar `RBAC`/`RLS`/OAuth 2.0/**2FA TOTP**, assegurar idempotência offline do PWA e enviar **SSE**. | PostgreSQL com `RLS` em 100% das tabelas (`user_mfa`, `migracao-mfa-2fa.sql`) e auditoria (6 meses); API Express em Docker *multi-stage* (`render.yaml`) com **227 testes automatizados** + 35 testes SQL/PGlite. | IP / HTTPS / SSE (`/api/eventos`, `/api/saude`, `Idempotency-Key`, `X-EcoFluxo-Autor`) e MQTT/TLS (`8883`). | **Parcial** *(núcleo, D-1, 2FA, Luna, faturas, deploy declarativo e idempotência PWA testados; conferência de 30 dias do D-1 e ingestão MQTT contínua em nuvem pendentes)* |
| **Painel Web e Mobile PWA (`Next.js` / `Vercel`)** | Interface (PWA) | Exibir estado dos ativos, fila móvel de alertas (online e offline), painéis, indicadores ESG (LEED O+M), validação de faturas, gestão de 2FA (`/seguranca`), agente **Luna** e exportação `.csv`/`.xlsx` ([**RF07**](#rf07), [**RF11**](#rf11) a [**RF13**](#rf13)). | Next.js 15 / React 19 responsivo (`≥ 360 px`) e **PWA instalável** (`manifest.webmanifest`, `vercel.json`, `sw.js`, *Cache Storage* isolado por conta, *IndexedDB* `ecofluxo-offline`, `lib/pwa.ts`), login tradicional, OAuth 2.0 e 2FA/TOTP; Docker *multi-stage*. | HTTPS (`443`), **SSE**, *Service Worker* / *Cache API* / *IndexedDB*. | **Parcial** *(PWA, 2FA e config nuvem implementados; [CS01](#cs01) a [CS06](#cs06) aprovados, incluindo conferência das leituras de energia no [CS03](#cs03); validação pós-deploy pendente)* |

<div align="center">
<sup>Fonte: elaborado pelos autores (2026).</sup>
</div>

#### Decisões Arquiteturais e Restrições de Projeto

&nbsp;&nbsp;&nbsp;&nbsp;Complementando as Figuras 11 e 11a e a Tabela 10, as principais decisões técnicas do projeto (detalhadas em [Plataforma e Infraestrutura](outros/plataforma-infraestrutura.md)) são:

- **Borda não bloqueante e modularidade:** ciclo de `10 s` em bancada (`30 s` no MVP), *Watchdog* de `20 s`, interface única de sensores (`sensor.h`) e marcação de falhas com `STATUS_SENSOR_FAULT` sem descarte ([**RF04**](#rf04), [**RF06**](#rf06), [**RN08**](#rn08)).
- **Contingência local e sincronização (borda e cliente PWA):** na borda, o microSD FAT32 (`16 GB`) grava os dados locais, restaura contadores no *boot* ([CT30](#ct30), [CT34](#ct34), [CT35](#ct35)) e reenvia o backlog em ordem após reconexão (`sync/*`, `telemetria/lote`, reconstrução de `hora_origem` e `uq_telemetry_dedup`, seção 3.4.4.8), comprovado no [CS05](#cs05). No cliente móvel, o **PWA** (`sw.js`, `lib/pwa.ts`) mantém cache versionado por conta, enfileira ações de campo em *IndexedDB* e sincroniza de forma idempotente (`Idempotency-Key` e `X-EcoFluxo-Autor`) ao detectar retorno em `/api/saude`. Resta o ensaio de 24 h do [**RNF05**](#rnf05).
- **Delimitação de Wi-Fi no MVP (`RF03`):** o ESP32 opera apenas em redes **Wi-Fi 2,4 GHz WPA2-PSK** (SSID e senha), configuráveis pelo portal local (`4.3.2.1` / NVS). Redes corporativas com login individual (`WPA2-Enterprise / 802.1X`) e portais cativos externos ficam fora do MVP.
- **Segurança, defesa HTTP e DevSecOps:** **MQTT/TLS (`8883`, QoS 1)** com ACL no EMQX Cloud, **RLS** em 100% das tabelas do Supabase (`public.user_mfa` exclusiva `service_role`), autenticação por e-mail/senha, **Google OAuth 2.0** (PKCE, cookie `HttpOnly`) e **2FA/TOTP** (`AES-256-GCM`, 8 códigos de recuperação e consumo atômico anti-replay), **RBAC** *fail-closed* (`401`/`403`, Quadro 3), proteção HTTP em profundidade (`helmet`, `CSP`, `HSTS`, `Permissions-Policy`, CSRF por `Origin`, `express-rate-limit` escalonado por IP, teto de payload JSON e recarga de bloqueios/revogações de `audit_logs`), auditoria de 6 meses e pipeline CI/DevSecOps (`.gitlab-ci.yml`: `secret_scan`, `dependency_audit`, `backend_tests`, `frontend_typecheck`, `frontend_lint`, `frontend_tests`, `firmware_tests` e `firmware_build`).
- **Implantação em nuvem:** A API do backend é publicada em modo *serverless* na **Vercel** (`src/backend/api/index.js`), e o frontend **Next.js PWA** também fica na **Vercel** (`vercel.json`, com rewrite *first-party* `/api/*` → `BACKEND_URL`). A sessão MQTT persistente e o motor de alertas/SSE não rodam em *serverless* e ficam em um processo contínuo (Dockerfiles *multi-stage*), executado localmente durante a bancada; o blueprint do **Render** (`render.yaml`) fica previsto para manter esse processo na nuvem, e, em produção 24/7 na JLL, exige-se plano *always-on*.
- **Monitoramento passivo:** não há atuação em equipamentos da JLL nem abertura de ordens de serviço externas ([**RN02**](#rn02), [**RNF03**](#rnf03)); os comandos descendentes limitam-se aos sinalizadores locais (`led_alerta` em `{base}/comando` e `buzzer` em `{base}/comando/buzzer`). O broker retém o estado do LED e o comando de desligamento do buzzer (`off`). O toque de 5 s em alertas de nível Crítico (`on`) e os grupos de dois ou três bipes nos avisos (`bipe`) são enviados sem retenção.

#### Conexões Físicas, Comunicação Sem Fio e Protocolos

**Conexões Físicas (Cabeadas na Camada de Borda)**

&nbsp;&nbsp;&nbsp;&nbsp;As interligações locais (linhas contínuas da Figura 11) são cabeadas em bancada por *jumpers* na protoboard, com **`GND` comum** e alimentação USB em **`5 V`**. Como o ESP32 opera em lógica de **`3,3 V`**, sinais originados em `5 V` recebem condicionamento resistivo antes dos GPIOs, conforme mapeado no Quadro 7.

<div align="center">
<sub>Quadro 7 – Mapa de conexões físicas e condicionamento elétrico do nó de borda (ESP32)</sub>
</div>

| Origem / Destino | Meio físico e protocolo elétrico | Pinos / GPIOs no ESP32 | Condicionamento elétrico e observações | Status |
| :--- | :--- | :--- | :--- | :---: |
| **Fonte USB / Computador → ESP32 (`U1`)** | Cabo USB (dados + `5 V`) / UART | Porta USB (`VIN / 5V` e `GND`) | Alimentação em `5 V` DC; interface serial a `115.200 baud` para gravação e depuração. | **Implementado** |
| **Sensor de Vazão `YF-S201` (`FS1`) → ESP32** | Saída digital por interrupção (`FALLING`) | `GPIO 27` (`5 V`, `GND`) | Divisor de tensão: pull-up interno de `10 kΩ` + `2 × 10 kΩ` externos em série (`20 kΩ` para `GND`), reduzindo `5 V` para `≈ 3,33 V`. | **Implementado** |
| **ESP32 ↔ Módulo microSD (`SD1`)** | Barramento **SPI (`VSPI`)** bidirecional | `CS = GPIO 5`, `SCK = GPIO 18`, `MISO = GPIO 19`, `MOSI = GPIO 23` | Alimentação em `5 V` e `GND` comum; escrita CSV, restauração no *boot* e leitura para envio sincronizado. | **Implementado** |
| **ESP32 → Display LCD 16×2 (`S07`)** | Barramento **I2C** | `SDA = GPIO 21`, `SCL = GPIO 22` (`0x27`) | Alimentação em `5 V` e `GND`; endereço ajustável para `0x3F` em `saidas.cpp`. | **Implementado** |
| **ESP32 → 5 LEDs de Estado (`S01`–`S04`, `S06`)** | Saídas digitais dedicadas | Verde `GPIO 33`, Amarelo `GPIO 25`, Vermelho `GPIO 26`, Azul `GPIO 32`, Branco `GPIO 4` | Resistor limitador no ânodo e cátodo ao `GND`: `220 Ω` (Verde, Amarelo, Vermelho e Branco) e `100 Ω` (Azul).* | **Implementado** |
| **ESP32 → Buzzer Ativo (`BZ1`)** | Saída digital dedicada (ON/OFF) | `GPIO 13` (`GND` comum) | Buzzer ativo sem PWM (`HIGH`/`LOW`), inicializado desligado, controlado via `{base}/comando/buzzer` com desligamento automático em 5 s em alertas de nível Crítico e aviso sonoro de 5 s em grupos de 2 ou 3 bipes curtos nos avisos; estado publicado em `{base}/evento/buzzer`. | **Implementado** |
| **Botão de Troca de Tela (`BTN1`) → ESP32** | Entrada ADC com filtro RC | `GPIO 35` (`3,3 V`, `GND`) | Filtro RC contra trepidação: `R1 = 10 kΩ` (`3,3 V` ao nó do botão), `R2 = 10 kΩ` (nó ao `GPIO 35`) e `C = 100 nF` (`GPIO 35` ao `GND`); `GPIO 35` não tolera acima de `3,3 V`. | **Implementado** |
| **Transformador `SCT-013-030` (`SCT1`) → ESP32** | Entrada analógica via conector P2 (`J1`) | `GPIO 39` (**ADC**) | Modelo 30 A / 1 V com resistor *burden* interno; divisor de *bias* resistivo (`10 kΩ` / `6,8 kΩ`) com capacitor de `10 µF` para centralização do sinal na faixa do ADC. | **Implementado** *(Sprint 3)* |
| **Sensor de Tensão `ZMPT101B` (`V1`) → ESP32** | Entrada analógica | `GPIO 36` (**ADC**) | Alimentação `5 V`; saída reduzida por divisor `10 kΩ` / `10 kΩ` antes do `GPIO 36`; primário ligado via cabo com plugue 2P à rede AC (isolado por transformador). | **Implementado** *(Sprint 3)* |
| **Sensor de Vazamento (`LK1`) → ESP32** | Entrada analógica/digital | `GPIO 34` | Alimentação `3,3 V` com sinal direto no `GPIO 34` (sem divisor de tensão). | **Implementado** *(Sprint 3)* |
| **Sensor Ambiental `AHT10` (`ENV1`) → ESP32** | Barramento **I2C (`Wire1`)** compartilhado | `SDA = GPIO 16`, `SCL = GPIO 17` (`0x38`) | Barramento I2C secundário (`3,3 V` e `GND`) compartilhado com o `VL53L0X` e o `MPU-6050`. | **Implementado** *(Sprint 3)* |
| **Sensor Laser ToF `VL53L0X` (`TOF1`) → ESP32** | Barramento **I2C (`Wire1`)** compartilhado | `SDA = GPIO 16`, `SCL = GPIO 17` (`0x29`) | Endereço exclusivo no barramento I2C secundário (`3,3 V` e `GND`). | **Implementado** *(Sprint 3)* |
| **Acelerômetro `MPU-6050` (`VIB1`) → ESP32** | Barramento **I2C (`Wire1`)** compartilhado | `SDA = GPIO 16`, `SCL = GPIO 17` (`0x68`) | Endereço exclusivo no barramento I2C secundário (`3,3 V` e `GND`, `AD0 → GND`); integrado na Sprint 4 (seção 3.4.4.1). | **Implementado** *(Sprint 4)* |
| **Medidor `TUF-2000M` (`UF1`) ↔ Conversor `XY-K485` (`CV1`) ↔ ESP32** | Par diferencial **RS485** (`A` e `B`) e **UART2** (TTL `3,3 V`) | `RX = GPIO 14` (`TXD` do conversor), `TX = GPIO 15` (`RXD` do conversor) | Conversor alimentado em `3,3 V`, com controle automático de direção (sem pino `DE`/`RE`); `A` e `B` do conversor ligados a `A(+)` e `B(-)` do medidor, com `GND` comum; integrado na Sprint 4 (seção 3.4.4.2). | **Implementado** *(Sprint 4)* |

<div align="center">
<sup>Fonte: elaborado pelos autores (2026). <i>Os valores de resistores e capacitores do Quadro 7 seguem o guia de montagem física (<code>montagem-prototipo-fisico.md</code>).</i></sup>
</div>

**Comunicação Sem Fio (Enlace Wi-Fi e Delimitação do RF03)**

&nbsp;&nbsp;&nbsp;&nbsp;Na operação conectada (Figura 11 e Canal `C2` da Figura 11a), o **ESP-WROOM-32 (`U1`)** conecta-se via **Wi-Fi (`IEEE 802.11 b/g/n`, 2,4 GHz)** com autenticação **WPA2-PSK** (SSID e senha), conforme delimitado no [**RF03**](#rf03), podendo trocar credenciais pelo portal local do dispositivo (`4.3.2.1` / NVS). **Redes corporativas com login individual (`WPA2-Enterprise / 802.1X`, como `eduroam`), redes exclusivas de 5 GHz e portais cativos externos não são aceitas e ficam fora do escopo do MVP** (seção 3.4.3.24). As salas técnicas precisam oferecer sinal 2,4 GHz com saída nas portas **8883 (TCP/TLS)** e **123 (UDP/NTP)**. Os dispositivos dos usuários acessam a interface web via Wi-Fi predial, rede corporativa ou dados móveis.

&nbsp;&nbsp;&nbsp;&nbsp;Para lidar com sinal fraco em subsolos e restrições de rede local apontadas pela JLL, o MVP combina reconexão automática Wi-Fi/MQTT, gravação local no **microSD (`SD1`)** e **reenvio ordenado com sincronização** (`sync/pedido`, `sync/resposta`, `telemetria/lote` e reconstrução de `hora_origem`, seção 3.4.4.8), além de desduplicação idempotente no banco (`uq_telemetry_dedup`) ([**RF03**](#rf03), [**RNF05**](#rnf05)). As opções pós-MVP (`WPA2-Enterprise`, chip de dados, rede *mesh* ou LoRa) seguem registradas no [**RF03**](#rf03) e na seção 3.1.7.

**Protocolos de Comunicação Utilizados**

&nbsp;&nbsp;&nbsp;&nbsp;O Quadro 8 sintetiza os protocolos locais, de rede, transporte e aplicação da plataforma EcoFluxo e suas respectivas finalidades.

<div align="center">
<sub>Quadro 8 – Protocolos de comunicação e barramentos da arquitetura EcoFluxo</sub>
</div>

| Protocolo / Barramento | Camada | Meio / Porta / Parâmetros | Dispositivos envolvidos | Finalidade na arquitetura | Status |
| :--- | :--- | :--- | :--- | :--- | :---: |
| **Interrupção Digital (`FALLING`)** | Percepção ↔ Borda | Cabeada (`GPIO 27`) | `YF-S201` → `ESP32` | Contagem assíncrona de pulsos de vazão sem bloquear o laço principal. | **Implementado** |
| **I2C (`Wire` e `Wire1`)** | Percepção / Borda | Cabeada (`Wire`: `GPIO 21` SDA, `GPIO 22` SCL; `Wire1`: `GPIO 16` SDA, `GPIO 17` SCL) | `ESP32` ↔ `LCD` (`0x27`), `AHT10` (`0x38`), `VL53L0X` (`0x29`), `MPU-6050` (`0x68`) | Barramentos seriais síncronos para display local e sensores digitais endereçados. | **Implementado** *(LCD, `AHT10`, `VL53L0X` e `MPU-6050`)* |
| **SPI (`VSPI`)** | Processamento na Borda | Cabeada (`GPIO 5, 18, 19, 23`) | `ESP32` ↔ `Módulo microSD` | Gravação CSV, restauração no *boot* e leitura ordenada do *buffer* FIFO no cartão FAT32. | **Implementado** *(seção 3.4.4.8)* |
| **RS485 / Modbus RTU** | Percepção ↔ Borda | Cabeada (par diferencial `A`/`B`; UART2 nos `GPIO 14` e `15`), `9600 baud`, `8N1`, endereço 1 | `TUF-2000M` ↔ Conversor `XY-K485` ↔ `ESP32` | Leitura dos registradores de vazão, velocidade, qualidade do sinal e código de erro (função `03`, com verificação `CRC-16`) a cada 1 s; o totalizador é lido só na inicialização, para diagnóstico. | **Implementado** *(Sprint 4)* |
| **UART / Serial USB** | Borda (Diagnóstico) | Cabo USB (`115.200 baud`) | `ESP32` ↔ Computador de bancada | Gravação de firmware e emissão de logs de depuração no Monitor Serial. | **Implementado** |
| **ADC Analógico** | Percepção ↔ Borda | Cabeada (`GPIO 35`, `39`, `36`, `34`) | Botão (`GPIO 35`, limiares `1500 mV` / `2200 mV`), `SCT-013-030` (`39`), `ZMPT101B` (`36`), Vazamento (`34`) | Leitura de botão com histerese, corrente AC, tensão AC e presença de vazamento. | **Implementado** |
| **Wi-Fi (`IEEE 802.11 b/g/n`)** | Comunicação | Sem fio (`2,4 GHz`, `WPA2-PSK`) | `ESP32` ↔ Ponto de Acesso Predial IoT | Enlace local sem fio conectando o dispositivo de borda à Internet e ao Broker MQTT (sem 802.1X no MVP). | **Implementado** |
| **NTP** | Comunicação | Rede IP (`UDP`, porta `123`) | `ESP32` ↔ Servidor NTP (`UTC-3`) | Sincronização horária em BRT para preenchimento do `timestamp_coleta` (ISO 8601). | **Implementado** |
| **MQTT (`v3.1.1+`) sobre TLS** | Comunicação ↔ Aplicação | Rede IP cifrada (`TCP`, porta `8883`), **QoS 1** (`PUBACK`) | `ESP32` ↔ `EMQX Cloud` → backend (`Express`, processo persistente) → `Supabase` | Publicação de `telemetria`, `telemetria/lote`, `status`, `evento/botao`, `evento/sd`, `evento/buzzer` e `sync/pedido`; assinatura de `sync/resposta`, `comando` (`led_alerta`) e `comando/buzzer`, com ACL por dispositivo. | **Implementado** *(CT46 a CT50, [CS01](#cs01) a [CS06](#cs06) aprovados)* |
| **HTTPS (`HTTP sobre TLS`)** | Aplicação | Rede IP cifrada (`TCP`, porta `443`), cabeçalhos `Idempotency-Key` e `X-EcoFluxo-Autor` | `Vercel` ↔ `Express` (API *serverless* na `Vercel`) ↔ `Supabase` | Autenticação (e-mail/senha, Google OAuth 2.0 e **2FA/TOTP**), consultas, faturas ESG, Luna (texto/voz), exportação `.csv`/`.xlsx`, cadastro de ativos/limiares, confirmação/resolução idempotente de alertas e sondagem `/api/saude`. | **Implementado** *(API, OAuth 2.0, 2FA, RBAC, config nuvem e idempotência PWA com 227 testes automatizados; HTTPS validado na Vercel em 04/12/2026)* |
| **Server-Sent Events (`SSE`)** | Aplicação | Conexão HTTP persistente (`/api/eventos`, `compress: false`) | backend (`Express`, processo persistente) → `Vercel` → interface (navegador/PWA) | Entrega em tempo real de mudanças de estado e alertas para técnico e coordenador (não cacheado pelo *Service Worker*). | **Implementado** *(testado em `central.test.js`, [CS01](#cs01) a [CS06](#cs06))* |
| **Web App Manifest, Service Worker, Cache API e IndexedDB (`PWA`)** | Aplicação (Cliente) | `manifest.webmanifest`, `vercel.json`, `public/sw.js` (`Service-Worker-Allowed: /`, `Cache-Control: no-cache`), `ecofluxo-offline` | Navegador / Smartphone ↔ `Next.js` (`Vercel`) ↔ `Express` (`Vercel`) | Instalabilidade como aplicativo móvel/desktop, leitura offline de telas e dados isolados por conta (`ecofluxo-dados-v1-<usuário>`) e fila offline de ações de campo com reenvio idempotente ao reconectar ([**RF08**](#rf08), [**RNF05**](#rnf05), [**RNF08**](#rnf08)). | **Implementado** *(`idempotencia.test.js`, `nuvemConfig.test.js` e `alertas.test.js` aprovados; validação pós-deploy HTTPS pendente)* |

<div align="center">
<sup>Fonte: elaborado pelos autores (2026).</sup>
</div>

#### Fluxos de Dados e Comandos

&nbsp;&nbsp;&nbsp;&nbsp;Seguindo as Figuras 11 e 11a, a operação divide-se em três fluxos:

1. **Operação Normal (aquisição até visualização):**
   - *Borda (implementado):* a cada ciclo (`10 s` em bancada; `30 s` no MVP), o ESP32 mede as grandezas, marca falhas com `STATUS_SENSOR_FAULT`, atualiza LCD/LEDs e grava no microSD.
   - *MQTT (implementado e testado):* com Wi-Fi 2,4 GHz WPA2-PSK e NTP ativos, publica JSON ([**RF05**](#rf05)) via **MQTT/TLS (`8883`, QoS 1)** em `jll/{propriedade}/{ativo}/telemetria` a partir do cartão (ou direto da RAM se o cartão falhar).
   - *Ingestão e entrega (parcial):* o backend valida origem, esquema e limites físicos, grava no Supabase com desduplicação (`uq_telemetry_dedup`), exclui `STATUS_SENSOR_FAULT` do consumo, avalia *heartbeat* e alertas, consolida o fechamento **D-1** (`fechamentoService.js`) e envia eventos por **SSE** ([CS01](#cs01), [CS02](#cs02), [CS03](#cs03) e [CS04](#cs04) aprovados). A conferência de 30 dias contínuos do **D-1** ([**RF10**](#rf10)), a ingestão MQTT contínua na nuvem e a validação da telemetria e dos alertas ao vivo em produção seguem pendentes; a API e o painel já estão publicados na **Vercel**.

2. **Contingência Offline e Recuperação Cronológica:**
   - *Retenção local (implementado e testado):* sem Wi-Fi ou broker, o ESP32 segue gravando em CSV no **microSD (`SD1`)** com `timestamp_coleta`, `boot_id`, `amostra` e `uptime_s` ([CT30](#ct30), [CT34](#ct34), [CT35](#ct35), [CT49](#ct49), [CT54](#ct54)).
   - *Detecção de ausência (implementado e testado):* após três ciclos sem leitura (`90 s` no MVP; `30 s` na bancada), o ativo passa a **`Desconectado`** ([**RF07**](#rf07), [CS05](#cs05), [CS06](#cs06)).
   - *Sincronização e desduplicação (implementado e comprovado):* ao reconectar, o ESP32 negocia lacunas (`sync/pedido` e `sync/resposta`) e reenvia o backlog em ordem de `amostra` (`telemetria` ou `telemetria/lote`, com `PUBACK`), reportando falhas do cartão em `evento/sd` (seção 3.4.4.8). No servidor, `uq_telemetry_dedup` evita duplicatas, `horaService` reconstrói `hora_origem` sem NTP e o motor ignora alertas de backlog, fluxo comprovado ponta a ponta no [CS05](#cs05). Resta o ensaio de 24 h do [**RNF05**](#rnf05).
   - *Contingência offline no cliente móvel (PWA, implementado):* sem rede ou diante de erros `5xx`, o *Service Worker* (`public/sw.js`) entrega as telas do perfil e a última resposta GET em cache isolado por conta, sinalizando `Offline`. Ações de campo (`atendimento` e `resolver`) ficam na fila do *IndexedDB* (`ecofluxo-offline`, chave `usuario:acao:alerta`) e são reenviadas ao confirmar reconexão via `/api/saude` (sondagem a cada 20 s online / 3 s offline em `lib/pwa.ts`). O backend (`idempotenciaService.js`) valida `Idempotency-Key` e `X-EcoFluxo-Autor`, evitando duplicidade e bloqueando envios entre contas diferentes (`409 CONTA_DIFERENTE`); ao sair ou trocar de usuário, os caches das demais contas são apagados.

3. **Comandos e Limites de Atuação:**
   - *Usuário → plataforma (HTTPS/RBAC):* confirmação/resolução de alertas em até `30 min` ([**RF08**](#rf08)), cadastro de dispositivos/limiares sem regravar firmware ([**RF02**](#rf02), [**RNF07**](#rnf07)) e exportação `.csv` ([**RF13**](#rf13)).
   - *Plataforma → borda:* sem atuação em ativos da JLL nem abertura de OS externa ([**RN02**](#rn02)); restrito a `led_alerta` em `{base}/comando` (`retain: true`) e `buzzer` em `{base}/comando/buzzer`. Para o buzzer, a plataforma publica `on` e `bipe` com `retain: false` e apenas `off` com `retain: true`. O ESP32 emite um toque contínuo de 5 s em alertas de nível `Crítico` ou grupos de dois ou três bipes durante 5 s nos avisos. O dispositivo publica o estado em `{base}/evento/buzzer`.

#### Rastreabilidade da Arquitetura: Previsto, Implementado e Comprovado

&nbsp;&nbsp;&nbsp;&nbsp;O Quadro 9 separa o que a arquitetura prevê, o que foi implementado no protótipo/código e o que os testes realmente comprovaram, seguido da cobertura por grandeza do [**RF04**](#rf04) e da síntese do [**RF06**](#rf06) (borda e backend). Os demais requisitos estão na RTM (Tabela 9, seção 3.3.4).

<div align="center">
<sub>Quadro 9 – Rastreabilidade da arquitetura EcoFluxo: previsto, implementado e comprovado em testes</sub>
</div>

| ID | Requisito / Regra | Previsto na arquitetura (RM-ODP) | Implementado no protótipo / código | Comprovado em testes e pendências |
| :---: | :--- | :--- | :--- | :--- |
| [**RF03**](#rf03) | Wi-Fi (2,4 GHz WPA2-PSK) e buffer offline | `OC2`, `OC3`, `OC4` (Nós 1, 2, 3 e 4): Wi-Fi 2,4 GHz WPA2-PSK (sem 802.1X), microSD FIFO `24 h` com `PUBACK`, sincronização e `uq_telemetry_dedup`. | **Borda:** Wi-Fi WPA2-PSK, portal local (`4.3.2.1`/NVS), reconexão, CSV no SD, restauro, reenvio FIFO/lotes (`envio.cpp`), `sync/*` e `evento/sd`.<br>**Backend/BD:** `syncService`, `horaService`, `cartaoSdService`, `uq_telemetry_dedup` e filtro de alertas de backlog (seção 3.4.4.8). | **Comprovado:** SD/restauro ([CT26](#ct26), [CT30](#ct30), [CT34](#ct34), [CT35](#ct35)), reconexão e chegada do backlog em ordem e sem lacuna na `amostra` ([CT47](#ct47), [CT49](#ct49), [CT54](#ct54), [CS05](#cs05), [CS06](#cs06)), testes unitários (`sync.test.js`, `hora.test.js`, `cartaoSd.test.js`, `ingestao.test.js`, `telemetriaRepo.test.js`, `motor.test.js`) e 35 testes SQL/PGlite.<br>**Pendente:** ensaio de 24 h ([**RNF05**](#rnf05)). |
| [**RF04**](#rf04) | Coleta não invasiva de grandezas e *utilities* | `OC1` (Nó 1, `sensor.h`): coleta não invasiva de todas as grandezas em ciclo parametrizável (`30 s` MVP; `10 s` bancada) com `STATUS_SENSOR_FAULT`. | **Bancada (8 sensores):** `YF-S201` (em linha), `TUF-2000M` (ultrassônico não invasivo via RS485/Modbus RTU, Sprint 4), `SCT-013-030`, `ZMPT101B`, `LM393`, `AHT10`, `VL53L0X` e `MPU-6050` (Sprint 4). | **Comprovado parcialmente:** ver tabela por grandeza abaixo ([CT27](#ct27) aprovado com erro de 13,4% em 1 L, [CT28](#ct28) a [CT31](#ct31), [CT39](#ct39) a [CT43](#ct43), [CT50](#ct50), [CS01](#cs01) e [CS03](#cs03)).<br>**Pendente:** CTs dedicados para `ZMPT101B`, `VL53L0X` e `MPU-6050` e validação em campo da medição não invasiva. O [CT55](#ct55) comprovou a detecção de fluxo pelo `TUF-2000M` em bancada. |
| [**RF05**](#rf05) | Publicação e ingestão MQTT | `OC1` → `OC3` → `OC4` (Canais C2/C3): JSON de 7 campos em `MQTT/TLS` (`8883`, `QoS 1`, `ACL`) e ingestão idempotente. | **Borda:** JSON + `esp_mqtt` TLS/QoS 1 (`telemetria`, `telemetria/lote`, `sync/*`, `evento/buzzer`).<br>**Backend:** assinante `mqtt 5`, validação de origem/esquema e gravação em lote no Supabase. | **Comprovado:** publicação ([CT46](#ct46) a [CT50](#ct50)), integrado ([CS01](#cs01), [CS04](#cs04), [CS05](#cs05), [CS06](#cs06)) e unidade (`modelos.test.js`, `ingestao.test.js`, `telemetriaRepo.test.js`, `sync.test.js`).<br>**Pendente:** ensaio de 1 h ([**RNF03**](#rnf03)). |
| [**RF06**](#rf06) | Validação de dados e isolamento de falhas | `OC1` (borda), `OC4` (validação backend) e `OC6` (exclusão analítica) nos Nós 1, 3 e 4. | **Borda:** marcação `STATUS_SENSOR_FAULT`.<br>**Backend:** `validarTelemetria`, `LIMITES_FISICOS` / `asset_thresholds`, auditoria bruta em `telemetry`, bloqueio no motor de alertas, aviso de hidrômetro parado (`horas_sem_fluxo`) e filtro `STATUS_NORMAL` no consumo. | **Comprovado:** borda ([CT31](#ct31), [CT32](#ct32), [CT51](#ct51) a [CT53](#ct53), [CS04](#cs04)) e **backend em testes automatizados** (`modelos.test.js`, `central.test.js`, `ingestao.test.js`, `motor.test.js`, `hidrometroLuz.test.js`, `fechamento.test.js`, `telemetriaRepo.test.js`, 227 testes automatizados).<br>**Pendente:** conferência de 30 dias contínuos da rotina D-1 ([**RNF01**](#rnf01)) e validação em campo do aviso de hidrômetro parado ([CT36](#ct36)). |
| [**RF07**](#rf07) | Estado dos ativos em tempo real | `OC5` e `OC8` (Nós 3 e 5, Canal C4): `Normal`, `Atenção`, `Crítico` e `Desconectado` (3 ciclos) via **SSE**. | LCD/LEDs locais; cálculo de *heartbeat*, `estadoDoAtivo` e SSE (`/api/eventos`) no backend e painel PWA (com última leitura em cache offline). | **Comprovado:** display ([CT44](#ct44), [CT45](#ct45)), operação normal ([CS01](#cs01)), transição para Atenção ([CS02](#cs02)), `Desconectado` ([CS05](#cs05), [CS06](#cs06)), falha sem falso `Desconectado` ([CS04](#cs04)), unidade (`modelos.test.js`, `central.test.js`, `telas.test.js`) e entrega em até 10 s no [CS02](#cs02) (confirmação tabular completa do [**RNF02**](#rnf02) em `Render → Vercel` pendente). |
| [**RF08**](#rf08) | Detecção de anomalias e alertas | `OC5` e `OC8` (Nós 1, 3 e 5): limiares em `asset_thresholds`, prioridade *Tier 1*, supressão, escalonamento (`30 min`), `led_alerta`, `buzzer` (5 s contínuo em Crítico e grupos de bipes de 5 s em avisos, estado em `evento/buzzer`), fila offline PWA com reenvio idempotente e zero OS externa. | Implementado em `regrasAlerta.js`, `motorAlertasService.js`, `limitesService.js`, `campoService.js`, `idempotenciaService.js`, firmware (`comandos.cpp`/`saidas.cpp`) e telas do painel PWA (`sw.js`, `lib/pwa.ts`). | **Comprovado em unidade e bancada:** `alertas.test.js`, `central.test.js`, `limites.test.js`, `motor.test.js`, `idempotencia.test.js` (incluindo LED, buzzer e bipes), alerta de temperatura em até 10 s ([CS02](#cs02)) e priorização *Tier 1* em `central.test.js`.<br>**Pendente:** confirmação tabular completa dos três critérios do [**RNF02**](#rnf02) em `Render → Vercel`. |
| [**RNF01**](#rnf01) | Correção funcional | `OC4`, `OC5`, `OC6` (Nós 3 e 4): exclusão de `STATUS_SENSOR_FAULT`, desduplicação e D-1 igual à planilha até 2ª casa decimal. | Filtro `STATUS_NORMAL` e `hora_origem != recepcao`, fechamento D-1 em `fechamentoService.js`, cálculos em `calculos.js`, `sustentabilidade.js`, `faturaService.js` e regras em `regrasAlerta.js`. | **Comprovado em unidade e integrado parcial:** `calculos.test.js`, `fechamento.test.js`, `comparacao.test.js`, `sustentabilidade.test.js`, `fatura.test.js`, `visaoGeral.test.js`, `telemetriaRepo.test.js`, `motor.test.js`; [CT27](#ct27) aprovado (13,4%) e [CS03](#cs03) aprovado (concordância de tensão, corrente e potência ativa entre LCD e painel).<br>**Pendente:** conferência de 30 dias contínuos do D-1 e exatidão com instrumento de referência. |
| [**RNF02**](#rnf02) | Desempenho (`p95 ≤ 5 s`, máx. `10 s`) | Canais C1 a C4: ciclo não bloqueante, NTP, MQTT QoS 1, lote de 1 s e SSE. | Tarefas FreeRTOS na borda; lote de 1 s e ordenação *Tier 1* no backend. | **Parcial (unidade e bancada):** ordenação *Tier 1* (`central.test.js`) e alerta exibido em até 10 s no [CS02](#cs02).<br>**Pendente:** repetição confirmatória em `Render → Vercel` com registro tabular completo dos três critérios (`p95 ≤ 5 s` em 30 disparos, máx. `10 s` e `10/10` *Tier 1* simultâneos). |
| [**RNF03**](#rnf03) | Compatibilidade e coexistência passiva | JSON MQTT, `.csv` UTF-8 com BOM/`;` e zero atuação em ativos ou OS legada ([**RN02**](#rn02)). | Payload JSON (`RF05`), exportação `.csv`/`.xlsx` (`src/frontend/lib/csv.ts`, `xlsx.ts`) e ausência de integração externa. | **Comprovado parcialmente:** JSON MQTT ([CT48](#ct48), [CS01](#cs01), `modelos.test.js`).<br>**Pendente:** ensaio de 1 h de MQTT e 10 aberturas `.csv` no Excel/Power BI. |
| [**RNF05**](#rnf05) | Confiabilidade e recuperabilidade | WDT `20 s`, microSD FIFO `24 h` com sincronização, fila RAM de 5.000 msgs no backend, `uq_telemetry_dedup` e **PWA offline** (*Service Worker* + *IndexedDB* + `Idempotency-Key`). | WDT, modo degradado, SD+sync (`envio.cpp`) e fallback RAM (`evento/sd`) na borda; gravação linha a linha, fila RAM, upsert idempotente e `idempotenciaService.js` no backend; `sw.js` + `lib/pwa.ts` no frontend. | **Comprovado:** WDT ([CT25](#ct25)), SD/MISO ([CT34](#ct34), [CT35](#ct35)), reconexão e sincronização do backlog ([CT49](#ct49), [CT54](#ct54), [CS05](#cs05), [CS06](#cs06)), fila RAM/sync/idempotência (`ingestao.test.js`, `sync.test.js`, `cartaoSd.test.js`, `idempotencia.test.js`, `alertas.test.js`) e 35 testes SQL/PGlite.<br>**Pendente:** quedas de 10 min e 24 h. |
| [**RNF06**](#rnf06) | Segurança (TLS, RBAC, OAuth 2.0, 2FA/TOTP, RLS, auditoria, isolamento PWA) | `MQTT/TLS` (`8883` + ACL), `HTTPS`, `JWT`/cookie `HttpOnly`, Google OAuth 2.0 PKCE, **2FA/TOTP** (`AES-256-GCM`, anti-replay atômico), `RBAC` (`401`/`403`), `RLS`, `audit_logs` (6 meses) e isolamento de cache/fila PWA por conta (`X-EcoFluxo-Autor`). | TLS/ACL no EMQX; `RLS` em `schema.sql` e `migracao-mfa-2fa.sql` (`user_mfa`); `authService.js`, `googleOAuthService.js`, `mfaService.js`, `acesso.js`, `sessao.js`, `idempotenciaService.js` (`409 CONTA_DIFERENTE`), isolamento por conta em `sw.js`, `retencao-auditoria.sql`, `fail-fast` de segredo e CI (`.gitlab-ci.yml`). | **Comprovado:** TLS/ACL ([CT47](#ct47)) e testes de segurança (`auth.test.js`, `googleOAuth.test.js`, `mfa.test.js`, `sessao.test.js`, `perfis.test.js`, `luna.test.js`, `central.test.js`, `idempotencia.test.js`, `nuvemConfig.test.js`).<br>**Pendente:** roteiro integrado de segurança na publicação da **Vercel** e no processo persistente de ingestão. |
| [**RNF08**](#rnf08) | Portabilidade e instalabilidade | `sensor.h`, tópicos parametrizáveis, cadastro sem código, infraestrutura declarativa (`Docker`/`Render`/`Vercel`) e **PWA** responsivo `≥ 360 px` instalável (`manifest.webmanifest`, ícones e *Service Worker*). | `sensor.h`, portal Wi-Fi local, Docker *multi-stage*, `render.yaml` + `vercel.json` e frontend Next.js responsivo/instalável como PWA (`manifest.webmanifest`, `public/icons/*`, `sw.js`, `lib/pwa.ts`). | **Comprovado parcialmente:** inclusão modular de sensores (Sprints 3 e 4, incluindo `TUF-2000M`), empacotamento PWA e `nuvemConfig.test.js`.<br>**Pendente:** cronometragem de 3 instalações (`≤ 30 min`), teste multi-navegador/instalação em HTTPS publicado e campo não invasivo. |
| [**RN01**](#rn01) | Segregação tempo real e D-1 | `OC5` a `OC8`: fila móvel ao vivo para Técnico, operação/cadastros para Coordenador e ESG/`.csv` para Consultor (Quadro 3). | Separação de rotas/visões por perfil, fechamento D-1 (`fechamentoService.js`), pré-cache por perfil no `sw.js` e filtro da Luna (`acesso.js`, `lunaService.js`). | **Comprovado em unidade:** `perfis.test.js`, `fechamento.test.js`, `sessao.test.js`, `luna.test.js`, `central.test.js`.<br>**Pendente:** conferência de 30 dias contínuos do D-1 ([**RF10**](#rf10)) e evidências das telas por perfil. |
| [**RN07**](#rn07) | Preservação cronológica sob queda | `OC2`, `OC3`, `OC4`, `OC8`: retenção local com carimbo original (ou reconstrução `hora_origem`), reenvio ordenado sem lacunas e fila offline PWA idempotente. | CSV sequenciado no microSD, NTP, envio sincronizado (`sync/*`, `telemetria/lote`), `horaService`, `uq_telemetry_dedup` (seção 3.4.4.8), fila *IndexedDB* (`sw.js`) e `idempotenciaService.js`. | **Comprovado:** gravação local ([CT49](#ct49), [CT54](#ct54), [CS06](#cs06)), chegada de ponta a ponta em ordem, sem lacunas na `amostra` e com `hora_origem` reconstruída ([CS05](#cs05)), `modelos.test.js`, `sync.test.js`, `hora.test.js`, `idempotencia.test.js` e 35 testes SQL/PGlite. |
| [**RN08**](#rn08) | Isolamento de leituras espúrias | `OC1`, `OC4`, `OC6`: rótulo `STATUS_SENSOR_FAULT`, auditoria bruta e exclusão dos cálculos. | Implementado na borda e no backend (`LIMITES_FISICOS`, `ingestaoService.js`, `motorAlertasService.js`, `telemetriaRepository.js`). | **Comprovado:** borda ([CT31](#ct31), [CT51](#ct51) a [CT53](#ct53)), integrado ([CS04](#cs04)) e backend (`central.test.js`, `ingestao.test.js`, `motor.test.js`, `telemetriaRepo.test.js`).<br>**Pendente:** conferência D-1 de 30 dias ([**RNF01**](#rnf01)). |

<div align="center">
<sup>Fonte: elaborado pelos autores (2026).</sup>
</div>

**Cobertura do RF04 por Grandeza**

<div align="center">
<sub>Quadro 10 – Cobertura por grandeza do RF04 (previsto, implementado e comprovado em testes)</sub>
</div>

| Grandeza do RF04 | Unidade (MVP / Bancada) | Sensor na arquitetura | Implementado? | Comprovação em testes | Pendência explícita |
| :--- | :---: | :--- | :---: | :--- | :--- |
| **Corrente elétrica RMS** | A | `SCT-013-030` (*split-core*) | **Sim (Sprint 3)** | **Aprovado:** [CT41](#ct41), [CT48](#ct48), [CT50](#ct50), [CT52](#ct52), [CS01](#cs01) e [CS03](#cs03) (concordância entre LCD e painel). | Comparar exatidão com instrumento de referência e validar consolidação acumulada em D-1 ([**RF10**](#rf10)). |
| **Tensão elétrica RMS** | V | `ZMPT101B` (isolado) | **Sim (Sprint 3)** | **Parcial (ponta a ponta):** publicado em [CT48](#ct48), [CT50](#ct50) e [CS01](#cs01); o [CS03](#cs03) confirmou a concordância entre LCD e painel por 5 ciclos. | Criar verificação isolada de exatidão com instrumento de referência (multímetro de bancada). |
| **Energia e potência ativa** | W e kWh (Wh na bancada) | `SCT-013-030` + `ZMPT101B` | **Sim (Sprint 3)** | **Parcial:** potência ativa conferida entre LCD e painel no [CS03](#cs03); conversão acumulada em `calculos.test.js` e envio em [CT48](#ct48)/[CT50](#ct50)/[CS01](#cs01). | Comprovar o consumo acumulado de uma carga conhecida em janela longa no painel e validar a rotina D-1 ([**RF10**](#rf10)). |
| **Vibração mecânica** | g (RMS X, Y, Z e resultante) | `MPU-6050` (I2C `0x68`, 500 Hz) | **Sim (Sprint 4)** | **Parcial:** montagem na seção 3.4.4.1, sem CT evidenciado. | Executar e registrar evidência de repouso, vibração e falha. |
| **Vazão e volume de água** | m³/h, L/min e m³ (L na bancada) | `YF-S201` (efeito Hall, em linha) e `TUF-2000M` (ultrassônico, não invasivo, Modbus RTU) | **Sim** *(`YF-S201` em bancada, invasivo; `TUF-2000M` não invasivo, Sprint 4)* | **Aprovado em bancada (`YF-S201`):** [CT27](#ct27) (erro de 13,4% em 1 L acumulado, ±15%), [CT28](#ct28), [CT29](#ct29), [CT31](#ct31) e [CS01](#cs01).<br>**Aprovado em bancada (`TUF-2000M`):** [CT55](#ct55) (seção 3.4.4.2). | Validar a medição não invasiva em campo. |
| **Temperatura e umidade ambiente** | °C e % UR | `AHT10` (I2C `0x38`) | **Sim (Sprint 3)** | **Aprovado:** [CT42](#ct42), [CT48](#ct48), [CT50](#ct50), [CT51](#ct51), [CS01](#cs01), [CS02](#cs02) e [CS04](#cs04). | Nenhuma pendência em bancada (validar pós-deploy em nuvem). |
| **Presença de água (vazamento)** | bool / mV | Módulo condutivo `LM393` (`GPIO 34`) | **Sim (Sprint 3)** | **Aprovado:** [CT43](#ct43), [CT48](#ct48), [CT50](#ct50), [CT53](#ct53) e [CS01](#cs01). | Validar alerta `Crítico` (LED + buzzer) no painel conectado. |
| **Contagem de passagens** | un (passagens) | `VL53L0X` (ToF I2C `0x29`) | **Sim (Sprint 3)** | **Parcial:** publicado em [CT48](#ct48), [CT50](#ct50) e [CS01](#cs01), sem CT dedicado. | Registrar um CT dedicado de contagem de passagens. |

<div align="center">
<sup>Fonte: elaborado pelos autores (2026).</sup>
</div>

**Comprovação do RF06 (Borda e Backend)**

&nbsp;&nbsp;&nbsp;&nbsp;Como testes de sensor desconectado não comprovam sozinhos o tratamento no servidor, o [**RF06**](#rf06) e a [**RN08**](#rn08) são verificados em dois níveis:

- **Borda (comprovado em bancada):** o firmware detecta leituras fora da escala, janela `> 15 s` ou desconexão física, rotula como `STATUS_SENSOR_FAULT` sem descartar e exclui dos acumulados locais ([CT31](#ct31), [CT32](#ct32), [CT51](#ct51) a [CT53](#ct53) e [CS04](#cs04)).
- **Backend (coberto por 227 testes automatizados em `src/backend/tests/`):**
  - *Esquema JSON e origem (`modelos.test.js`, `ingestao.test.js`):* rejeita JSON quebrado, campo obrigatório ausente, `status` inválido (como `"OK"`), `valor` nulo/não numérico, `boot_id`/`amostra` fora de faixa e mensagens de tópico incorreto sem gravar nem alertar.
  - *Limites físicos (`central.test.js`, `ingestao.test.js`):* intercepta valores fisicamente impossíveis (como `150 °C` no `AHT10`, `135 %` de umidade, `450 A` no `SCT-013` ou faixas customizadas de `asset_thresholds`) mesmo quando chegam como `STATUS_NORMAL`, convertendo-os em `STATUS_SENSOR_FAULT`.
  - *Auditoria e separação de anomalias (`ingestao.test.js`, `motor.test.js`):* grava a linha bruta com `STATUS_SENSOR_FAULT` em `telemetry` sem acionar o motor de alertas, enquanto anomalias plausíveis (como `31 °C`) permanecem `STATUS_NORMAL` e geram alerta ([**RF08**](#rf08)).
  - *Exclusão dos cálculos (`telemetriaRepo.test.js`, `fechamento.test.js`, `visaoGeral.test.js`, `comparacao.test.js`):* `ultimoValorAte` e `primeiroValorDesde` filtram apenas `status = 'STATUS_NORMAL'` (e `hora_origem != 'recepcao'`), enquanto `diagnosticoMedicao` contabiliza `STATUS_SENSOR_FAULT` separadamente.
- **Pendências:** conferência em 30 dias contínuos da rotina D-1 ([**RF10**](#rf10), [**RNF01**](#rnf01)) e validação em campo do aviso de hidrômetro parado ([CT36](#ct36), já coberto em unidade por `hidrometroLuz.test.js`).

### 3.3.6. Arquitetura do Protótipo

Vídeo de explicação sobre a arquitetura do protótipo físico: [▶ Assistir ao vídeo EcoFluxo - Arquitetura do Protótipo](https://youtu.be/nBkLgg5lYvI)

#### Visão de Tecnologia (RM-ODP)

&nbsp;&nbsp;&nbsp;&nbsp;Em continuidade à metodologia RM-ODP apresentada na seção 2.2.5 e ao mapeamento das visões Computacional e de Engenharia da seção 3.3.5 (Figura 11a), esta subseção concretiza os objetos tecnológicos, os padrões implementáveis e os pontos de referência de conformidade adotados no protótipo IoT **EcoFluxo**. A escolha das tecnologias equilibra custo de bancada, compatibilidade elétrica de 3,3 V, confiabilidade na coleta e aderência aos requisitos funcionais, não funcionais e regras de negócio.

**1. Camada de Percepção (Sensores e Condicionamento)**

&nbsp;&nbsp;&nbsp;&nbsp;A aquisição de grandezas físicas combina medição elétrica não invasiva, sensoriamento hidrométrico, vibração mecânica e monitoramento ambiental em bancada:

- **Energia elétrica:** transformador de corrente *split-core* `SCT-013-030` (30 A / 1 V, com resistor *burden* interno e circuito de *bias* em ~1,34 V) e módulo de tensão AC isolado `ZMPT101B` (0 a 250 V AC com divisor resistivo `10 kΩ / 10 kΩ`), ambos amostrados no `ADC1` do ESP32 (`GPIO 39` e `GPIO 36`) para cálculo de corrente RMS, tensão RMS, potência ativa e energia acumulada ([**RF04**](#rf04)).
- **Água e vazamento:** sensor de fluxo em linha `YF-S201` (efeito Hall, 1 a 30 L/min, interrupção `FALLING` no `GPIO 27` com divisor para ~3,33 V) e módulo condutivo de vazamento com comparador `LM393` (`GPIO 34`, alimentação direta em 3,3 V com histerese de 300 mV a 500 mV), além do medidor de vazão ultrassônico `TUF-2000M`, que mede por tempo de trânsito com transdutores `TM-1` fixados na parede externa do tubo, sem corte da tubulação, e é lido pela UART2 (`GPIO 14` e `GPIO 15`) em **Modbus RTU** sobre **RS485**, por meio do conversor `XY-K485` com controle automático de direção ([**RF04**](#rf04), [**RF08**](#rf08)).
- **Ambiente, ocupação e vibração:** sensor digital `AHT10` (temperatura e umidade, I2C `0x38`), sensor óptico laser *Time-of-Flight* `VL53L0X` (contagem de passagens até 2 m sem câmera, I2C `0x29`) e acelerômetro `MPU-6050 / GY-521` (I2C `0x68`, aceleração RMS nos três eixos e resultante em **g** a 500 Hz, com giroscópio desativado), compartilhando o barramento I2C secundário `Wire1` (`GPIO 16` e `GPIO 17`, 3,3 V) ([**RF04**](#rf04), [**RF12**](#rf12)).

**2. Camada de Processamento na Borda e Interface Local**

&nbsp;&nbsp;&nbsp;&nbsp;O processamento embarcado utiliza o microcontrolador **ESP32 DevKitC (`ESP-WROOM-32`)**, programado em **C++** sobre o ecossistema **Arduino Core para ESP32** (`esp32:esp32:esp32`) e **FreeRTOS**:

- **Execução concorrente e tolerância a falhas:** o laço de medição opera de forma não bloqueante (`10 s` em bancada; `30 s` parametrizáveis no MVP) sob supervisão de *Watchdog Timer* de 20 s, enquanto Wi-Fi e MQTT (`esp_mqtt`) executam nas tarefas do próprio ESP-IDF, a leitura do botão e dos sensores de energia, vibração, presença e ultrassom roda em tarefas dedicadas do FreeRTOS, e o envio do cartão avança em etapas a cada passagem do laço principal. Leituras fora de faixa recebem o rótulo `STATUS_SENSOR_FAULT` sem descarte ([**RF06**](#rf06), [**RN08**](#rn08), [**RNF05**](#rnf05)).
- **Interface local e contingência:** o display **LCD 16×2 (`HD44780`)** com adaptador I2C `PCF8574` (`Wire`, `0x27`, `GPIO 21`/`22`) exibe leituras e avisos alternados por toque curto no botão tátil com filtro RC em hardware (`GPIO 35`, [**RNF04**](#rnf04)); segurar o botão abre ou fecha o portal Wi-Fi. Cinco **LEDs de 5 mm** sinalizam estado operacional e falhas locais, e o **buzzer ativo** (`GPIO 13`) emite toque contínuo de **5 segundos** em alertas de nível Crítico (`on` sem retenção e `off` com retenção) e aviso sonoro de **5 segundos** em grupos de bipes curtos nos avisos (`bipe` sem `retain`: 2 em Atenção, 3 em Crítico), publicando o estado em `{base}/evento/buzzer`. O módulo **microSD SPI (`VSPI`)** com cartão FAT32 de 16 GB grava arquivos CSV por sensor, restaura contadores no *boot* e sustenta o envio sincronizado FIFO/lotes pós-reconexão (seção 3.4.4.8) ([**RF03**](#rf03), [**RN07**](#rn07)).
- **Ausência de atuadores em equipamentos prediais:** não há acionamento remoto de equipamentos prediais da JLL ([**RN02**](#rn02)); os comandos descendentes atuam apenas nos sinalizadores locais: alerta visual nos LEDs (`led_alerta`) e alerta sonoro de 5 s no buzzer ativo (`buzzer`).

**3. Camada de Comunicação e Mensageria**

&nbsp;&nbsp;&nbsp;&nbsp;A conectividade de rede apoia-se em protocolos abertos e cifrados:

- **Rede sem fio e sincronismo:** enlace **Wi-Fi IEEE 802.11 b/g/n (2,4 GHz)** com autenticação **WPA2-PSK** (SSID e senha, conforme o [**RF03**](#rf03), sem suporte a redes corporativas `WPA2-Enterprise / 802.1X` ou portais cativos externos no MVP), configurável pelo portal local do ESP32 (`4.3.2.1`, porta 80, sem regravar o firmware), e sincronização via **NTP** (`UDP`, porta `123`, fuso `UTC-3`) para `timestamp_coleta` em ISO 8601.
- **Broker MQTT:** o ambiente conectado utiliza o **EMQX Cloud (plano Serverless)** operando com **MQTT v3.1.1+ sobre TLS (`TCP`, porta `8883`)**, nível de entrega **QoS 1** (`PUBACK`), cliente nativo do **ESP-IDF** no ESP32, credenciais individuais por dispositivo e **ACL** restrita à hierarquia `jll/{propriedade}/{ativo}/#` ([**RF05**](#rf05), [**RNF06**](#rnf06)).

**4. Camada de Aplicação, Persistência e Interface do Usuário**

&nbsp;&nbsp;&nbsp;&nbsp;A plataforma em nuvem adota arquitetura modular baseada em tecnologias web padronizadas:

- **Backend e ingestão:** API em **Node.js 22** com **Express 4**, `mqtt 5` e `@supabase/supabase-js` (`src/backend`), publicada em modo *serverless* na **Vercel** (`src/backend/api/index.js`); a ingestão MQTT contínua roda em processo persistente, empacotado em Docker *multi-stage* / **Docker Compose**, local durante a bancada e com deploy declarativo previsto no **Render** (`render.yaml`). O serviço assina o broker MQTT, valida origem, esquema e limites físicos ([**RF06**](#rf06)), sincroniza o microSD, reconstrói `hora_origem`, monitora *heartbeat*, consolida o fechamento diário **D-1** (`fechamentoService.js`), envia avisos operacionais (`POST /api/avisos`) e entrega eventos **SSE** (`/api/eventos`) e comandos locais (`led_alerta`, `buzzer` de 5 s e `bipe`). Também concentra autenticação (e-mail/senha, **Google OAuth 2.0** e **2FA/TOTP** em `mfaService.js`), defesa HTTP (`helmet`, `express-rate-limit` por IP, CSRF por `Origin`, tetos de payload `1–32 kb` e recarga de revogações em `audit_logs`), validação de faturas ESG (`faturaService.js`), orquestração do agente **Luna** (API **Google Gemini**) com ferramentas isoladas por perfil e voz Gemini TTS (`lunaService.js`, `vozService.js`) e idempotência do PWA (`idempotenciaService.js`), somando **214 testes automatizados** na Sprint 4 (evoluídos para **227** na Sprint 5, seção 3.3.7).
- **Banco de dados e segurança:** **PostgreSQL** gerenciado no **Supabase** com **Row Level Security (`RLS`)** em 100% das tabelas e autenticação **JWT**, incluindo `public.user_mfa` exclusiva `service_role` com segredos TOTP em `AES-256-GCM` e RPCs atômicas `consumir_totp_mfa`/`consumir_backup_mfa` (`migracao-mfa-2fa.sql`). Mantém desduplicação `uq_telemetry_dedup`, RPCs de sincronização e reconstrução horária (35 testes SQL/PGlite), auditoria retida por 6 meses e estrutura para consolidação **D-1** ([**RF01**](#rf01), [**RF10**](#rf10), [**RN01**](#rn01), [**RNF06**](#rnf06)).
- **Dashboard PWA, internacionalização e CI/DevSecOps:** interface responsiva (≥ 360 px), bilíngue (`pt-BR`/`en`, refletida também na Luna) e instalável como **PWA** em **Next.js 15**, **React 19**, **TypeScript** e **Tailwind CSS**, com Docker *multi-stage*, deploy declarativo na **Vercel** (`vercel.json`) sobre **HTTPS (`TCP 443`)**, cabeçalhos de hardening (`CSP`, `HSTS`, `X-Frame-Options: DENY`, `Permissions-Policy` com `microphone=(self)`) e rewrite *first-party* `/api/*` → backend na Vercel (`BACKEND_URL`) ([**RF07**](#rf07), [**RF11**](#rf11) a [**RF13**](#rf13), [**RNF05**](#rnf05), [**RNF08**](#rnf08)). O empacotamento PWA reúne `manifest.webmanifest`, ícones, *Service Worker* (`public/sw.js` com cache versionado isolado por conta), fila offline em **IndexedDB** (`ecofluxo-offline`) e sondagem `/api/saude` (`lib/pwa.ts`). Completa a camada a tela de 2FA (`/seguranca`), a validação de faturas (`Faturas.tsx`), o agente **Luna** (baseado na API **Google Gemini**, seção 3.4.4.9) e o pipeline CI (`.gitlab-ci.yml`: `secret_scan`, `dependency_audit`, `backend_tests`, `frontend_typecheck`, `frontend_lint`, `frontend_tests`, `firmware_tests` e `firmware_build`).

**5. Fluxos e Padrões de Mensagens (Envio e Recebimento)**

&nbsp;&nbsp;&nbsp;&nbsp;A troca de mensagens entre a borda e a plataforma ocorre sobre **MQTT v3.1.1+ com TLS (porta 8883) e QoS 1**, garantindo confirmação de entrega (`PUBACK`) em ambos os sentidos por meio de contratos JSON UTF-8:

- **Fluxo de envio (ESP32 → Broker EMQX Cloud → Backend/Supabase → Dashboard):** ao final de cada janela (`10 s` em bancada; `30 s` no MVP), o ESP32 grava no microSD e publica em `jll/predio-01/bancada-01/telemetria` (ou em lotes em `telemetria/lote`, sincronizados via `sync/pedido` e `sync/resposta`, seção 3.4.4.8) um payload com os sete campos do [**RF05**](#rf05), com `status` em `STATUS_NORMAL` ou `STATUS_SENSOR_FAULT`, e cinco campos de controle (`pulsos`, `amostra`, `boot_id`, `uptime_s` e `hora_valida`), usados na sincronização do cartão e na desduplicação. O backend valida origem, sintaxe e limites físicos ([**RF06**](#rf06)), persiste no PostgreSQL sem duplicidade e atualiza o painel via SSE.

```json
{
  "device_id": "esp32-bancada-01",
  "sensor_id": "SCT-013+ZMPT101B",
  "timestamp_coleta": "2026-11-19T14:30:00-03:00",
  "tipo_medicao": "corrente_rms",
  "valor": 1.24,
  "unidade": "A",
  "status": "STATUS_NORMAL",
  "pulsos": 0,
  "amostra": 1520,
  "boot_id": 7,
  "uptime_s": 15200,
  "hora_valida": true
}
```

- **Fluxo de recebimento (Plataforma → Broker EMQX Cloud → ESP32):** o ESP32 assina `jll/predio-01/bancada-01/comando`, `jll/predio-01/bancada-01/comando/buzzer` e `jll/predio-01/bancada-01/sync/resposta`. Em alertas operacionais ([**RF08**](#rf08)), a plataforma publica `led_alerta` (`"ligar"` ou `"desligar"`, `retain: true`) em `{base}/comando`. Em alertas de nível **Crítico**, a plataforma publica o comando `on` com `alerta_id` e `retain: false` em `{base}/comando/buzzer`. O ESP32 aciona o buzzer no `GPIO 13` por **5 segundos** e o desliga automaticamente. No mesmo tópico, apenas o comando `off` usa `retain: true`. Esses comandos não atuam em ativos prediais da JLL ([**RN02**](#rn02)). Nos avisos de cartão microSD, de falha de sensor e da gestão, a plataforma publica no mesmo tópico `buzzer` com `"acao":"bipe"` e `vezes` (2 em Atenção, 3 em Crítico), sem retenção, e o ESP32 toca por **5 segundos** grupos com esse número de bipes curtos (100 ms), separados por pausas de 700 ms. A cada mudança, o ESP32 publica em `{base}/evento/buzzer` (`retain: true`) o modo atual do buzzer (`continuo`, `aviso` ou `desligado`), repassado pelo backend ao painel do gestor.

```json
{
  "comando": "led_alerta",
  "acao": "ligar"
}
```

```json
{
  "comando": "buzzer",
  "acao": "on",
  "alerta_id": "a1b2c3d4"
}
```

**6. Pontos de Referência de Conformidade (RM-ODP)**

- **Programático:** contrato da API REST/SSE do backend (`Express`), cabeçalhos de sincronização idempotente do PWA (`Idempotency-Key` e `X-EcoFluxo-Autor`), interface modular de sensores no firmware (`sensor.h`) e esquema relacional com `RLS` e RPCs de sincronização, reconstrução horária e consumo atômico de 2FA no PostgreSQL.
- **Perceptual:** telas do display LCD 16×2, códigos luminosos dos 5 LEDs, alerta sonoro no buzzer ativo (`GPIO 13`: toque de 5 s e `bipe`), fila móvel de alertas com indicadores de estado offline/sincronização do PWA e painéis gerenciais/ESG na interface web instalável.
- **De intercâmbio:** arquivos CSV gravados no cartão microSD (FAT32) e exportação `.csv`/`.xlsx` UTF-8 da plataforma ([**RF13**](#rf13)).
- **De interoperabilidade:** MQTT v3.1.1+ sobre TLS 8883 (`QoS 1`) com payload JSON padronizado ([**RF05**](#rf05)), NTP (`UDP 123`), Google OAuth 2.0 (PKCE), **TOTP (`RFC 6238`)**, HTTPS (`TCP 443`) e padrões web abertos de PWA (*Web App Manifest*, *Service Worker*, *Cache API* e *IndexedDB*).

#### Diagrama de Blocos com Tecnologias

&nbsp;&nbsp;&nbsp;&nbsp;O diagrama a seguir (Figura 11b) evolui a arquitetura da solução (Figuras 11 e 11a) na **Visão de Tecnologia (RM-ODP)** ao especificar, em cada bloco, as tecnologias de hardware e software, as funções desempenhadas, as especificações técnicas dos sensores, as informações exibidas localmente e as ligações cabeadas e sem fio entre as camadas. Não há atuadores conectados a equipamentos prediais; os comandos descendentes (`led_alerta` e `buzzer`) atuam apenas sobre os sinalizadores locais do protótipo (LEDs e buzzer ativo no `GPIO 13`).

<div align="center">
<sub>Figura 11b – Diagrama de blocos com tecnologias da arquitetura do protótipo IoT EcoFluxo (Visão Tecnológica RM-ODP)</sub><br>
<a href="../assets/computacao/arquitetura-prototipo.png"><img src="../assets/computacao/arquitetura-prototipo.png" alt="Diagrama de blocos com tecnologias da arquitetura do protótipo IoT EcoFluxo, detalhando sensores, pinagens, ESP32, buzzer BZ1, microSD com sincronização, Wi-Fi 2,4 GHz WPA2-PSK, EMQX Cloud, backend Express, Supabase, Next.js e pontos de conformidade RM-ODP" width="960"></a><br>
<sup>Fonte: elaborado pelos autores (2026).</sup>
</div>

#### Tabela de Componentes da Arquitetura do Protótipo

&nbsp;&nbsp;&nbsp;&nbsp;A Tabela 11 reúne os componentes de hardware, infraestrutura de bancada, comunicação e software que compõem a arquitetura do protótipo IoT **EcoFluxo**, especificando função, quantidade, interface e status de implementação.

<div align="center">
<sub>Tabela 11 – Componentes da arquitetura do protótipo IoT EcoFluxo</sub>
</div>

| Componente (Nome e Modelo) | Tipo / Camada | Qtd. | Função no Sistema | Especificações Técnicas e Interface | Status |
| :--- | :--- | :---: | :--- | :--- | :---: |
| **ESP32 DevKitC / ESP-WROOM-32 (`U1`)** | Microcontrolador (Borda) | 1 | Ler sensores em ciclo não bloqueante (`10 s` em bancada; `30 s` previstos no [**RF04**](#rf04)), marcar falhas (`STATUS_SENSOR_FAULT`), atualizar LCD, LEDs e buzzer (`BZ1`), gravar e sincronizar CSV pelo microSD (`sync/*`, `telemetria/lote`, [**RF03**](#rf03)) e publicar telemetria MQTT ([**RF05**](#rf05)). | Dual-Core 32-bit, 30/38 pinos, ADC 12 bits (0 a 4095; faixa confiável 150 a 2450 mV), Wi-Fi 802.11 b/g/n (2,4 GHz, WPA2-PSK), 5 V via USB (lógica 3,3 V), *Watchdog* de 20 s; interfaces GPIO, ADC, I2C, SPI, UART (`115.200 baud`) e UART2 (Modbus RTU sobre RS485, `9600 baud`). | **Implementado** |
| **Sensor de Vazão de Água `YF-S201` (`FS1`)** | Sensor (Água) | 1 | Medir vazão instantânea e volume acumulado de água em linha ([**RF04**](#rf04)). | Efeito Hall, rosca 1/2" BSP (invasivo), faixa de 1 a 30 L/min (`> 30 L/min` gera `STATUS_SENSOR_FAULT`), 450 pulsos/L, 5 V; saída digital (`FALLING`) no `GPIO 27` com divisor resistivo (`≈ 3,33 V`). | **Implementado** |
| **Transformador de Corrente `SCT-013-030` (`SCT1`)** | Sensor (Energia) | 1 | Medir de forma não invasiva (*split-core*) a corrente elétrica AC eficaz (RMS) ([**RF04**](#rf04), [**RNF08**](#rnf08)). | Modelo 30 A / 1 V com resistor *burden* interno, faixa de 0 a 30 A AC (até ~24 A RMS na faixa linear com *bias* em ~1,34 V); saída analógica via Jack P2 (`J1`) no `GPIO 39` (ADC1). | **Implementado** |
| **Sensor de Tensão AC `ZMPT101B` (`V1`)** | Sensor (Energia) | 1 | Medir a tensão elétrica eficaz (RMS) da rede AC para cálculo de potência ativa (W) e energia (Wh) ([**RF04**](#rf04)). | Transformador isolado 2 mA : 2 mA e amplificador `LM358`, faixa de 0 a 250 V AC (rede 127 V / 60 Hz), 5 V; saída analógica com divisor `10 kΩ / 10 kΩ` no `GPIO 36` (ADC1). | **Implementado** |
| **Sensor de Vazamento / Nível de Água (`LK1`)** | Sensor (Vazamento) | 1 | Detectar presença de água ou gotejamento em salas técnicas e bandejas de condensado ([**RF04**](#rf04), [**RF08**](#rf08)). | Placa condutiva com comparador `LM393`, histerese (`≥ 500 mV` molhado; `≤ 300 mV` seco), alimentação direta em 3,3 V; saída analógica no `GPIO 34` (ADC1). | **Implementado** |
| **Sensor Ambiental `AHT10` (`ENV1`)** | Sensor (Clima) | 1 | Medir temperatura e umidade relativa do ambiente para correlacionar carga de climatização ([**RF04**](#rf04)). | Faixa de -40 °C a +85 °C (±0,3 °C) e 0% a 100% UR (±2%), 3,3 V; barramento I2C secundário (`Wire1`, endereço `0x38`, `SDA = GPIO 16`, `SCL = GPIO 17`). | **Implementado** |
| **Sensor de Distância Laser ToF `VL53L0X` (`TOF1`)** | Sensor (Passagens) | 1 | Contar passagens de pessoas sem uso de câmera ([**RF04**](#rf04)). | Óptico *Time-of-Flight* (laser), alcance de até 2 m (±3%), 3,3 V; barramento I2C secundário (`Wire1`, endereço `0x29`, `SDA = GPIO 16`, `SCL = GPIO 17`). | **Implementado** |
| **Acelerômetro e Giroscópio `MPU-6050 / GY-521` (`VIB1`)** | Sensor (Vibração) | 1 | Medir vibração mecânica RMS em **g** nos três eixos em motores, bombas e compressores ([**RF04**](#rf04)). | Acelerômetro de 3 eixos com amostragem a 500 Hz (giroscópio desativado), alimentação 3,3 V; barramento I2C secundário (`Wire1`, endereço `0x68`, `SDA = GPIO 16`, `SCL = GPIO 17`). | **Implementado** |
| **Medidor de Vazão Ultrassônico `TUF-2000M` com Transdutores `TM-1` (`UF1`)** | Sensor (Água) | 1 | Medir de forma não invasiva a vazão instantânea e o volume acumulado de água, sem corte da tubulação ([**RF04**](#rf04)). | Tempo de trânsito com transdutores de fixação externa `TM-1` (DN50 a DN700); vazão (m³/h), velocidade do fluxo (m/s), qualidade do sinal (0 a 99) e volume calculado pelo ESP32 a partir da vazão (m³); saída RS485 em Modbus RTU (`9600 8N1`, endereço 1). | **Implementado** |
| **Conversor TTL para RS485 `XY-K485` (`CV1`)** | Interface (Comunicação com o Sensor) | 1 | Adaptar o barramento RS485 do `TUF-2000M` à UART de 3,3 V do ESP32. | Controle automático de direção (sem pino `DE`/`RE`), alimentação 3,3 V; `TXD` no `GPIO 14` (RX da UART2), `RXD` no `GPIO 15` (TX da UART2), `A` e `B` ligados a `A(+)` e `B(-)` do medidor, com `GND` comum. | **Implementado** |
| **Display LCD 16×2 (`HD44780`) + Adaptador I2C `PCF8574` (`S07`)** | Display (Interface Local) | 1 conj. | Exibir localmente leituras de água, energia, vazamento, clima, presença, vibração, alertas (`SEM LEITURA`) e status do microSD. | 16 colunas × 2 linhas, luz de fundo azul, 5 V; barramento I2C principal (`Wire`, endereço `0x27`, `SDA = GPIO 21`, `SCL = GPIO 22`). | **Implementado** |
| **LEDs Difusos 5 mm (`S01`, `S02`, `S03`, `S04`, `S06`)** | Sinalizadores (Interface Local) | 5 *(1 por cor)* | Sinalizar estado local: Verde (normal), Amarelo (alerta/sem Wi-Fi/SD), Vermelho (falha de sensor), Azul (sem broker/erros) e Branco (perfil); suporta comando `led_alerta`. | LEDs difusos de 5 mm em rotinas não bloqueantes; saídas digitais: Verde `GPIO 33`, Amarelo `GPIO 25`, Vermelho `GPIO 26`, Azul `GPIO 32` e Branco `GPIO 4`. | **Implementado** |
| **Buzzer Ativo (`BZ1`)** | Sinalizador Sonoro (Interface Local) | 1 | Emitir alerta sonoro contínuo por **5 segundos** (desligamento automático) em alertas de nível **Crítico** ([**RF08**](#rf08)) e aviso sonoro de **5 segundos** em grupos de 2 ou 3 bipes curtos nos avisos, via `{base}/comando/buzzer`, sem atuar em ativos prediais ([**RN02**](#rn02)). | Buzzer ativo em saída digital `GPIO 13` (`HIGH`/`LOW`, sem PWM), inicializado desligado, com controle por `alerta_id`, verificação de estado no firmware e publicação do estado em `{base}/evento/buzzer`. | **Implementado** |
| **Botão Tátil (*Push Button*) 6×6 mm (`BTN1`)** | Entrada (Interface Local) | 1 | Alternar telas no LCD, abrir o portal de configuração Wi-Fi e publicar evento de acionamento via MQTT ([**RNF04**](#rnf04)). | Chave tátil 6×6×5 mm com filtro RC (`2 × 10 kΩ` e `100 nF`) e histerese (`< 1500 mV` / `> 2200 mV`); entrada ADC no `GPIO 35` (máx. 3,3 V). | **Implementado** |
| **Potenciômetro Linear 10 kΩ (`B10K`, `E06`)** | Simulação de Carga | 1 | Simular variação de carga analógica na simulação do Wokwi (sprint 1). | Trimpot/potenciômetro linear de 10 kΩ, alimentação 3,3 V; saída analógica. | **Implementado** *(somente no Wokwi)* |
| **Módulo Leitor microSD SPI (`SD1`) + Cartão 16 GB** | Armazenamento Local | 1 conj. | Gravar CSV por sensor, restaurar contadores no *boot* e operar como *buffer offline* FIFO com sincronização (`sync/*`) e envio em lotes (`telemetria/lote`) (seção 3.4.4.8) ([**RF03**](#rf03), [**RN07**](#rn07), [**RNF05**](#rnf05)). | Leitor SPI alimentado em 5 V e cartão de 16 GB em FAT32; barramento **SPI (`VSPI`)**: `CS = GPIO 5`, `SCK = GPIO 18`, `MISO = GPIO 19`, `MOSI = GPIO 23`. | **Implementado** |
| **Resistores de 10 kΩ (1/4 W, 5%) (`R1` a `R7`)** | Passivos (Condicionamento) | 7 | Compor divisores do `YF-S201` (`2×`) e `ZMPT101B` (`2×`), filtro RC do botão (`2×`) e *bias* do `SCT-013-030` (`1×`). | Filme de carbono, 10 kΩ, 1/4 W, tolerância ±5%. | **Implementado** |
| **Resistor de 6,8 kΩ (1/4 W, 5%) (`R8`)** | Passivo (Condicionamento) | 1 | Formar o divisor de *bias* (~1,34 V) do `SCT-013-030` no `GPIO 39`. | Filme de carbono, 6,8 kΩ, 1/4 W, tolerância ±5%. | **Implementado** |
| **Resistores de 220 Ω (`R9` a `R12`) e 100 Ω (`R13`)** | Passivos (Proteção) | 5 *(4 × 220 Ω; 1 × 100 Ω)* | Limitar a corrente nos 5 LEDs de sinalização (`100 Ω` no azul; `220 Ω` nos demais). | Filme de carbono, 1/4 W, tolerância ±5%. | **Implementado** |
| **Capacitores 100 nF (`C1`) e 10 µF × 16 V (`C2`)** | Passivos (Filtragem) | 2 *(1 de cada)* | `C1` atua no filtro RC do botão (`GPIO 35`); `C2` estabiliza o *bias* do `SCT-013-030` (`GPIO 39`). | `C1`: cerâmico disco 100 nF / 50 V (104); `C2`: eletrolítico 10 µF / 16 V (negativo ao `GND`). | **Implementado** |
| **Conector Jack P2 3,5 mm Fêmea (`J1`)** | Conector | 1 | Acoplar o plugue P2 do `SCT-013-030` à protoboard e ao circuito de *bias*. | Jack P2 estéreo fêmea de 3 pinos (*tip* no `GPIO 39`; *sleeve* no nó de *bias*). | **Implementado** |
| **Cabo de Força 2P (1,5 m) e Cabo USB de Dados** | Cabos e Alimentação | 2 *(1 de cada)* | Ligar o primário do `ZMPT101B` à rede AC (127 V) e alimentar/gravar o ESP32 em 5 V. | Cabo isolado com plugue 2P (1,5 m) e cabo USB de dados (UART `115.200 baud`). | **Implementado** |
| **Protoboard 830 pontos (`PB1`) e Jumpers** | Montagem | 1 conj. | Interligar os módulos da bancada com `GND` comum. | Protoboard de 830 furos, 40 jumpers M-M (20 cm) e 40 jumpers M-F (20 cm). | **Implementado** |
| **Rede Sem Fio / Ponto de Acesso Wi-Fi 2,4 GHz (`WIFI`)** | Comunicação | 1 enlace | Conectar o ESP32 ao servidor NTP (`UDP 123`) e ao broker MQTT (`TCP/TLS 8883`) conforme delimitação do [**RF03**](#rf03). | Padrão `IEEE 802.11 b/g/n` em 2,4 GHz com SSID e senha (`WPA2-PSK`; sem suporte a 5 GHz puro, `WPA2-Enterprise / 802.1X` ou portal cativo externo no MVP). | **Implementado** |
| **Broker MQTT (`EMQX Cloud Serverless`)** | Comunicação | 1 instância | Receber payloads JSON (`telemetria`, `telemetria/lote`, `status`, `evento/botao`, `evento/sd`, `evento/buzzer`, `sync/*`), rotear dados e entregar `led_alerta` e `buzzer` ([**RF05**](#rf05)). | MQTT v3.1.1+ sobre **TLS (porta 8883)** e WSS (porta 8084), **QoS 1** (`PUBACK`), credencial individual e **ACL** por tópico (`jll/{propriedade}/{ativo}/#`). | **Implementado** |
| **Backend e Ingestão (`Node.js / Express`: API na `Vercel` e ingestão em processo persistente)** | Aplicação (API) | 1 instância | Assinar tópicos MQTT, validar origem, esquema e limites físicos ([**RF06**](#rf06)), persistir sem duplicidade (`uq_telemetry_dedup`), sincronizar SD e `hora_origem`, monitorar *heartbeat*, consolidar **D-1**, gerar alertas/buzzer (`on`/`off` e `bipe`), autenticar (senha, Google OAuth 2.0 e **2FA/TOTP**), validar faturas ESG, orquestrar **Luna** (texto/voz, API Google Gemini), garantir idempotência offline do PWA e expor REST/SSE ([**RF01**](#rf01), [**RF05**](#rf05) a [**RF10**](#rf10)). | Node.js 22 / Express 4 (`mqtt 5`, `@supabase/supabase-js`), validação `LIMITES_FISICOS`, fila em RAM sob falha do banco, entrypoint *serverless* na **Vercel** (`api/index.js`), Docker *multi-stage* + blueprint **Render** previsto (`render.yaml`), `fechamentoService.js`, `mfaService.js`, `idempotenciaService.js`, `faturaService.js`, `lunaService.js`/`vozService.js`, **214 testes automatizados** na Sprint 4 (**227** na Sprint 5, `src/backend/tests/`) e **SSE** (`/api/eventos`). | **Parcial** |
| **Banco de Dados (`Supabase / PostgreSQL`)** | Aplicação (Persistência) | 1 instância | Armazenar ativos, séries temporais, `device_boots`, `user_mfa` (2FA em `AES-256-GCM`), logs de falhas (`STATUS_SENSOR_FAULT`), consolidação **D-1**, **RLS/JWT** e auditoria de 6 meses ([**RF01**](#rf01), [**RF02**](#rf02), [**RF10**](#rf10), [**RNF06**](#rnf06)). | PostgreSQL gerenciado em nuvem com *Row Level Security* (`RLS`) em 100% das tabelas, RPCs `telemetria_sync`, `telemetria_reconstroi_horas`, `consumir_totp_mfa` e `consumir_backup_mfa`, 35 testes SQL/PGlite (`database/testes`) e `retencao-auditoria.sql`. | **Parcial** |
| **Dashboard Web e Mobile PWA (`Next.js / React` na `Vercel`)** | Aplicação (Interface PWA) | 1 instância | Exibir estado dos ativos, fila móvel de alertas (online e offline), painéis gerenciais, indicadores ESG (LEED O+M), validação de faturas, gestão de 2FA (`/seguranca`), agente **Luna** (texto/voz) e exportação `.csv`/`.xlsx` ([**RF07**](#rf07), [**RF11**](#rf11) a [**RF13**](#rf13)). | Next.js 15 / React 19 / TypeScript / Tailwind CSS responsivo (`≥ 360 px`) e **PWA instalável** (`manifest.webmanifest`, `vercel.json`, `public/sw.js`, *Cache Storage* por conta, *IndexedDB* `ecofluxo-offline`, `lib/pwa.ts`), Docker *multi-stage*, OAuth 2.0 + 2FA, assistente **Luna** (API Google Gemini), **HTTPS (443)** e **SSE**. | **Parcial** |
| **Dispositivos de Acesso (Smartphones e Desktops)** | Hardware do Usuário | Conforme operação | Permitir operação em campo por Técnicos (inclusive offline via PWA instalado) e análise gerencial/ESG por Coordenadores e Consultores ([**RF01**](#rf01), [**RNF05**](#rnf05), [**RNF08**](#rnf08)). | Navegadores modernos (Android, iOS ou desktop) com suporte a **PWA** (*Service Worker* / *IndexedDB*) e acesso HTTPS (porta 443) via Wi-Fi ou dados móveis. | **Implementado** *(local/dev)* |

<div align="center">
<sup>Fonte: elaborado pelos autores (2026).</sup>
</div>

> **Nota:** Os componentes ativos de hardware, comunicação e aplicação correspondem diretamente aos blocos do diagrama de arquitetura; os passivos (`R1` a `R13`, `C1`, `C2`), o potenciômetro de simulação de carga (`E06`), conectores, cabos e a protoboard complementam o circuito físico de bancada.

### 3.3.7. Arquitetura Refinada da Solução

#### 3.3.7.1. Visão Geral da Revisão e Evolução Arquitetural

&nbsp;&nbsp;&nbsp;&nbsp;A arquitetura refinada da solução **EcoFluxo** consolida, na Sprint 5, a evolução técnica conduzida desde a arquitetura inicial da solução (seção 3.3.5, Figuras 11 e 11a) e a arquitetura física do protótipo (seção 3.3.6, Figura 11b e Tabela 11) até a topologia integrada de borda e nuvem apresentada na **Figura 11c (Partes A e B)**. O refinamento preserva a organização em quatro camadas (**Percepção**, **Processamento na Borda**, **Comunicação** e **Aplicação e Dados**), a aderência às cinco visões da metodologia **RM-ODP (ISO/IEC 10746)** (seção 2) e o princípio de **monitoramento exclusivamente passivo**, sem atuadores em ativos prediais da JLL e sem abertura paralela de Ordens de Serviço ([**RN02**](#rn02)).

&nbsp;&nbsp;&nbsp;&nbsp;O principal avanço arquitetural da Sprint 5 frente à Sprint 4 está na **consolidação da topologia de nuvem com backend persistente em contêiner Docker no Render** (`render.yaml`, `src/backend/Dockerfile`), eliminando a fragmentação anterior entre a API *serverless* na Vercel e a execução local do assinante MQTT durante a bancada. Com essa revisão, o fluxo operacional ponta a ponta passa a operar de forma unificada em nuvem:

1. **Borda → Mensageria (`ESP32 → EMQX Cloud`):** o `ESP32 DevKitC` (`U1`) amostra os **oito sensores** reais da bancada (`TUF-2000M` via RS485/Modbus RTU + conversor `XY-K485`, `YF-S201`, `SCT-013-030`, `ZMPT101B`, `AHT10`, `VL53L0X`, `MPU-6050` e `LM393`), grava localmente no cartão `microSD` FAT32 (`SD1`), atualiza LCD, cinco LEDs e buzzer ativo (`BZ1`), e publica payloads JSON estruturados ([**RF05**](#rf05)) por **MQTT/TLS (`porta 8883`, `QoS 1`)** no **EMQX Cloud** sobre Wi-Fi 2,4 GHz WPA2-PSK (configurável pelo portal cativo local `4.3.2.1` / NVS).
2. **Mensageria → Backend Persistente → Banco (`EMQX Cloud → Render → Supabase`):** o **backend Docker no Render** (`ecofluxo-backend`, Node.js 22 / Express 4), operando como **processo contínuo** (no plano gratuito, sujeito a *spin-down* após ~15 min sem acesso HTTP) e assinante único (`MQTT_CLIENT_ID=ecofluxo-backend-cloud-01`, tópicos `jll/+/+/<tópico>`), recebe continuamente telemetrias, lotes sincronizados (`sync/*`, `telemetria/lote`) e eventos de borda (`status`, `evento/botao`, `evento/sd`, `evento/buzzer`, `evento/comando`). O serviço valida origem, esquema JSON e limites físicos ([**RF06**](#rf06), [**RN08**](#rn08)), persiste no **Supabase (PostgreSQL 15+, `sa-east-1`)** via HTTPS/PostgREST com `service_role` e desduplicação (`uq_telemetry_dedup`), reconstrói `hora_origem`, executa o motor de alertas e *heartbeat* ([**RF07**](#rf07), [**RF08**](#rf08)), publica comandos locais passivos (`led_alerta` e `buzzer`), consolida o fechamento diário **D-1** às `00:05 BRT` (`fechamentoService.js` → `fechamentos_diarios`, `database/fechamento-diario.sql`), aplica autenticação/autorização (e-mail/senha, **Google OAuth 2.0**, **2FA/TOTP** em `AES-256-GCM` e **RBAC**), garante idempotência offline do PWA (`idempotenciaService.js`), valida faturas ESG (`faturaService.js`) e orquestra o agente **Luna** (texto e voz via API **Google Gemini**).
3. **Usuários → Painel Web/Mobile PWA → Backend (`Navegador/PWA ↔ Vercel ↔ Render`):** os operadores acessam o **Painel na Vercel** (`Next.js 15 / React 19`, `src/frontend`, **PWA instalável** com `manifest.webmanifest`, `sw.js` com cache isolado por conta e fila offline em *IndexedDB*) sobre **HTTPS (`porta 443`)**. O frontend **não se comunica diretamente com o Supabase** e não expõe chaves no navegador: toda chamada `/api/*` e o canal de atualizações em tempo real **SSE** (`/api/eventos`, servido com `compress: false`) são repassados pelo servidor Next.js ao backend no Render via rewrite *first-party* (`BACKEND_URL`), garantindo cookies de sessão `HttpOnly; SameSite=Lax; Secure` no mesmo domínio e proteção CSRF por `Origin`.

&nbsp;&nbsp;&nbsp;&nbsp;Em paralelo à nuvem, o arquivo `docker-compose.yml` mantém paridade integral dessa mesma topologia de dois serviços (`backend` + `frontend` na rede isolada `ecofluxo-net`, com *healthchecks* em `/api/saude` e `/login` e imagens *multi-stage*), assegurando validação local determinística e portabilidade para a infraestrutura da JLL ([**RNF08**](#rnf08)). No ambiente de MVP em nuvem, o Blueprint `render.yaml` parte do plano gratuito (sujeito a *spin-down* após inatividade HTTP, amortecido pelo buffer `microSD` + `QoS 1` do EMQX) e documenta `TRUST_PROXY="1"` de forma defensiva até a confirmação de tráfego exclusivo via Vercel Edge (`TRUST_PROXY="2"`), enquanto a operação 24/7 na JLL exige plano *always-on* ou contêiner dedicado.

&nbsp;&nbsp;&nbsp;&nbsp;Para garantir leitura em escala normal no documento sem exigir ampliação ou download, o diagrama da arquitetura refinada é dividido em duas pranchas complementares: a **Figura 11c (Parte A)** detalha os componentes, pinagens e especificações nas quatro camadas, enquanto a **Figura 11c (Parte B)** apresenta a topologia ponta a ponta com **conectores diretos entre todos os blocos** (`Sensores → ESP32 → EMQX → Render ↔ Supabase` e `Render ↔ Vercel PWA ↔ Navegador`, além de setas vermelhas identificadas como `comando` no retorno ao ESP32) sob **legenda unificada**.

<div align="center">
<sub>Figura 11c (Parte A) – Arquitetura refinada da solução EcoFluxo: detalhamento das quatro camadas (Percepção, Processamento na Borda, Comunicação e Aplicação e Dados)</sub><br>
<a href="../assets/computacao/arquitetura-refinada-solucao-parte-a.png"><img src="../assets/computacao/arquitetura-refinada-solucao-parte-a.png" alt="Diagrama da arquitetura refinada da solução EcoFluxo na Sprint 5 (Parte A) detalhando as quatro camadas: Percepção com os 8 sensores, Processamento na Borda com ESP32, microSD FIFO, LCD, botão RC, LEDs e buzzer, Comunicação com Wi-Fi WPA2-PSK, NTP, EMQX Cloud e Docker Compose, e Aplicação e Dados com backend Docker persistente no Render, Supabase PostgreSQL com RLS e painel Next.js PWA na Vercel" width="100%"></a><br>
<sup>Fonte: elaborado pelos autores (2026).</sup>
</div>

<div align="center">
<sub>Figura 11c (Parte B) – Arquitetura refinada da solução EcoFluxo: topologia consolidada com conectores diretos (Sensores → ESP32 → EMQX → Render ↔ Supabase e Render ↔ Vercel PWA), comandos locais passivos e legenda unificada</sub><br>
<a href="../assets/computacao/arquitetura-refinada-solucao-parte-b.png"><img src="../assets/computacao/arquitetura-refinada-solucao-parte-b.png" alt="Diagrama da arquitetura refinada da solução EcoFluxo na Sprint 5 (Parte B) com conectores diretos entre Sensores, ESP32 DevKitC, EMQX Cloud, backend Docker persistente no Render, Supabase PostgreSQL, painel Next.js PWA na Vercel, Navegador/Smartphone e serviços externos OAuth e Gemini, além de setas vermelhas identificadas como comando para retorno passivo ao ESP32 e legenda unificada" width="100%"></a><br>
<sup>Fonte: elaborado pelos autores (2026).</sup>
</div>

&nbsp;&nbsp;&nbsp;&nbsp;O **Quadro 10a** sintetiza as decisões de refino arquitetural acumuladas entre o desenho da Sprint 3 (seção 3.3.5), o protótipo da Sprint 4 (seção 3.3.6) e a arquitetura refinada entregue na Sprint 5.

<div align="center">
<sub>Quadro 10a – Evolução das decisões arquiteturais da EcoFluxo entre a arquitetura inicial, o protótipo e a arquitetura refinada</sub>
</div>

| Dimensão arquitetural | Sprint 3 (Seção 3.3.5) | Sprint 4 (Seção 3.3.6) | Sprint 5 — Arquitetura Refinada (Seção 3.3.7) |
| :--- | :--- | :--- | :--- |
| **Camada de Percepção (`RF04`)** | 6 sensores integrados em bancada (`YF-S201`, `SCT-013-030`, `ZMPT101B`, `LM393`, `AHT10`, `VL53L0X`), com medição de água ainda restrita ao sensor em linha. | Inclusão do acelerômetro **`MPU-6050`** (`Wire1`, `0x68`) e do medidor ultrassônico não invasivo **`TUF-2000M`** + conversor **`XY-K485`** (RS485/Modbus RTU na UART2, [CT55](#ct55) aprovado). | **8 sensores consolidados** sob contrato modular único (`sensor.h`), com separação explícita entre bancada (`YF-S201` + `TUF-2000M`) e implantação 100% não invasiva em campo na JLL. |
| **Borda, Contingência e Sinalização Local (`RF03`, `RF08`)** | Gravação CSV no microSD e restauração no *boot*; reenvio offline ainda em consolidação; sinalização apenas por LCD e 5 LEDs. | Entrada do **buzzer ativo `BZ1`** (`GPIO 13`, 5 s contínuo em Crítico e `bipe` curto em avisos + `evento/buzzer`), **portal cativo Wi-Fi** (`4.3.2.1`/NVS) e sincronização FIFO/lotes (`sync/*`, `telemetria/lote`, `CS05`/`CS06`). | Borda consolidada sobre **FreeRTOS** (tarefas dedicadas de sensores/botão, Watchdog 20 s, modo degradado) com contingência dupla (**microSD FIFO na borda + PWA offline no cliente**) e atuação estritamente passiva nos sinalizadores locais. |
| **Ingestão MQTT e Backend (`RF05`, `RF06`, `RNF05`)** | Backend Express em ambiente local; camada de ingestão validada com MQTTX Web e testes iniciais. | API publicada em modo *serverless* na Vercel (`api/index.js`) e ingestão MQTT contínua mantida localmente durante a bancada; `render.yaml` previsto; **2FA/TOTP**, OAuth 2.0, `idempotenciaService.js`, faturas ESG, Luna e **214 testes automatizados**. | **Backend unificado em contêiner Docker persistente no Render** (`render.yaml`, processo contínuo): assinante MQTT único dos tópicos `jll/+/+/<tópico>`, ingestão + `RF06` + motor de alertas + D-1 (`fechamentos_diarios`, `00:05 BRT`) + **SSE** (`/api/eventos`) + `/api/*` + healthcheck `/api/saude` + **227 testes automatizados** + CI DevSecOps (`.gitlab-ci.yml`). |
| **Apresentação e Proxy Web (`RF01`, `RF07`, `RNF04`, `RNF08`)** | Painel Next.js local com separação de perfis RBAC e atualizações via SSE. | Empacotamento como **PWA instalável** (`manifest.webmanifest`, `sw.js` com cache isolado por conta, *IndexedDB*, `/seguranca` 2FA, bilíngue `pt-BR`/`en`) publicado na Vercel com proxy para API *serverless*. | **Painel Next.js 15 PWA na Vercel** repassando `/api/*` e `/api/eventos` (SSE, `compress: false`) diretamente ao **backend persistente no Render** via rewrite *first-party* (`BACKEND_URL`), mantendo zero chaves do banco no cliente e cookies `HttpOnly` no mesmo domínio. |
| **Persistência e Escala (`RF02`, `RF10`, `RNF06`)** | Esquema relacional inicial no Supabase com `RLS` e `audit_logs`. | Migrações de sincronização (`device_boots`, `hora_origem`, `uq_telemetry_dedup`), `user_mfa` (`AES-256-GCM` + RPCs anti-replay) e **35 testes SQL/PGlite**. | Modelo multi-tenant consolidado (`locations` → `assets` → `devices` → `asset_thresholds`) parametrizável por unidade sem alterar schema por edifício, com `RLS` em 100% das tabelas e retenção automática de 180 dias em `audit_logs`. |

<div align="center">
<sup>Fonte: elaborado pelos autores (2026).</sup>
</div>

#### 3.3.7.2. Visão de Arquitetura Consolidada nas Cinco Visões do RM-ODP

&nbsp;&nbsp;&nbsp;&nbsp;Seguindo a metodologia **RM-ODP (ISO/IEC 10746-3)** detalhada na seção 2, a **Figura 11d (Partes A e B)** apresenta o mapeamento arquitetural refinado da Sprint 5, integrando a decomposição lógica (**Visão Computacional** — objetos `OC1` a `OC8` e interfaces tipadas) e a consolidação das **cinco visões** (**Parte A**), além da distribuição física, canais e tolerância a falhas (**Visão de Engenharia** — nós `Nó 1` a `Nó 5` com o backend persistente no Render e canais `C1` a `C4`) e da transição entre bancada e escala multi-edifício (**Parte B**).

<div align="center">
<sub>Figura 11d (Parte A) – Mapeamento arquitetural refinado no RM-ODP: Visão Computacional (objetos lógicos OC1–OC8 e interfaces tipadas) e consolidação das cinco visões (ISO/IEC 10746-3)</sub><br>
<a href="../assets/computacao/arquitetura-refinada-rm-odp-parte-a.png"><img src="../assets/computacao/arquitetura-refinada-rm-odp-parte-a.png" alt="Mapeamento arquitetural refinado no RM-ODP da plataforma EcoFluxo na Sprint 5 (Parte A), mostrando a Visão Computacional com os objetos lógicos OC1 a OC8 e interfaces tipadas de Fluxo, Sinal e Operacionais, e a consolidação das cinco visões RM-ODP" width="100%"></a><br>
<sup>Fonte: elaborado pelos autores (2026).</sup>
</div>

<div align="center">
<sub>Figura 11d (Parte B) – Mapeamento arquitetural refinado no RM-ODP: Visão de Engenharia (nós distribuídos Nó 1–Nó 5, canais C1–C4, tolerância a falhas) e evolução para escala multi-edifício (JLL)</sub><br>
<a href="../assets/computacao/arquitetura-refinada-rm-odp-parte-b.png"><img src="../assets/computacao/arquitetura-refinada-rm-odp-parte-b.png" alt="Mapeamento arquitetural refinado no RM-ODP da plataforma EcoFluxo na Sprint 5 (Parte B), mostrando a Visão de Engenharia com Nó 1 ESP32, Nó 2 EMQX Cloud, Nó 3 Backend Docker persistente no Render, Nó 4 Supabase PostgreSQL e Nó 5 Vercel Next.js PWA, comportamento diante de falhas, canais C1 a C4 e evolução de bancada para escala multi-edifício JLL" width="100%"></a><br>
<sup>Fonte: elaborado pelos autores (2026).</sup>
</div>

&nbsp;&nbsp;&nbsp;&nbsp;Cada uma das cinco visões da norma ISO/IEC 10746-3 desempenha papel delimitado e rastreável na versão refinada da **EcoFluxo**, sem mistura indevida entre conceitos de domínio, abstração lógica, engenharia distribuída e tecnologia concreta (**Quadro 10b**):

<div align="center">
<sub>Quadro 10b – Consolidação das cinco visões do RM-ODP (ISO/IEC 10746-3) na arquitetura refinada da EcoFluxo</sub>
</div>

| Visão RM-ODP | Pergunta central (Seção 2.2) | Especificação refinada na plataforma EcoFluxo (Sprint 5) | Correspondência com artefatos e código |
| :--- | :--- | :--- | :--- |
| **1. Visão Empresarial** (*Enterprise Viewpoint*) | *Por quê*, *para quem* e sob *quais políticas* o sistema opera? | Modela a comunidade de gestão de *facilities* da **JLL** com três papéis humanos segregados (**Técnico de Manutenção**, **Coordenador de Facilities** e **Consultor de Sustentabilidade**), além do papel do dispositivo de campo. Impõe obrigações (monitoramento contínuo de ativos *Tier 1* e *utilities*, preservação cronológica offline, consolidação D-1 às `00:05 BRT` com relatórios prontos pela manhã, alinhada à referência `00:00`/`06:00 BRT` do [**RF10**](#rf10)), permissões (matriz RBAC do Quadro 3) e proibições explícitas: **não atuar em equipamentos prediais**, **não abrir OS concorrente** ao sistema legado ([**RN02**](#rn02)), **não contaminar consumo com leituras espúrias** ([**RN08**](#rn08)) e **não misturar bases de normalização ESG** ([**RN05**](#rn05)). | Seções 1, 3.1, 3.2, 3.3.2 (`RN01`–`RN08`) e Quadro 3 (`acesso.js`). |
| **2. Visão de Informação** (*Information Viewpoint*) | *O quê* o sistema representa, valida e preserva ao longo do tempo? | Organiza os objetos de informação em três esquemas independentes de armazenamento: **(a) Invariantes:** tipos `ENUM` (`user_role`, `asset_status`, `telemetry_status`, `alert_severity`, `alert_status`), `LIMITES_FISICOS`, restrição de unicidade `uq_telemetry_dedup`, `RLS` em 100% das tabelas e retenção de 180 dias em `audit_logs`; **(b) Estáticos:** entidades `locations`, `assets`, `devices`, `asset_thresholds`, `telemetry`, `device_boots`, `alerts`, `daily_consolidations`, `fechamentos_diarios`, `profiles`, `user_mfa` e `audit_logs`; **(c) Dinâmicos:** máquina de estados do ativo (`Normal`, `Atenção`, `Crítico`, `Desconectado`), ciclo do alerta (`PENDENTE → CONFIRMADO → RESOLVIDO` com escalonamento em 30 min e histerese de 60 min), reconstrução temporal (`recepcao → reconstruida/estimada`) e recálculo *upsert* do fechamento **D-1** (`fechamentos_diarios`, `00:05 BRT`). | Seção 3.3.1, `database/schema.sql`, `fechamento-diario.sql`, `migracao-envio-sd.sql`, `migracao-mfa-2fa.sql`, `retencao-auditoria.sql` e [Plataforma e Infraestrutura](outros/plataforma-infraestrutura.md). |
| **3. Visão Computacional** (*Computational Viewpoint*) | *Como* as funcionalidades se decompõem logicamente e interagem? | Decompõe o sistema em **oito objetos computacionais** (`OC1` a `OC8`, Figura 11d — Parte A) acoplados exclusivamente por **interfaces tipadas** de três categorias: **Fluxo (*Stream*)** (`I_TelemetriaOut`, `I_ReenvioFIFO`, `I_PubSubTelemetria`, `I_IngestaoValida`), **Sinal (*Signal*)** (`I_EventoLocal`, `I_PresencaComando`, `I_NotificacaoRT`, `I_SinalizacaoBorda`, `I_StreamPainel`) e **Operacionais** (`I_PersistenciaLocal`, `I_CatalogoLimites`, `I_AnaliticoESG`, `I_AuthRBAC`, `I_AcoesUsuario`). Essa decomposição mantém a lógica de negócio desacoplada tanto do barramento físico na borda quanto do provedor de nuvem. | Seção 3.3.5 (Quadro 4), Figura 11d (Parte A), módulos em `src/firmware/prototipo-fisico/sketch/` e `src/backend/services/`. |
| **4. Visão de Engenharia** (*Engineering Viewpoint*) | *Onde* cada componente executa e *como* lida com distribuição, concorrência e falhas? | Aloca `OC1`–`OC8` em **cinco nós distribuídos** (`Nó 1` ESP32, `Nó 2` EMQX Cloud, **`Nó 3` Backend Express Persistente em Docker no Render**, `Nó 4` Supabase/PostgreSQL e **`Nó 5` Painel Next.js PWA na Vercel**) interligados pelos canais **`C1`** (barramentos de borda), **`C2`** (Wi-Fi/TLS 8883 + NTP), **`C3`** (MQTT/TLS contínuo + HTTPS/PostgREST + Gemini) e **`C4`** (rewrite *first-party* `/api/*` e SSE `/api/eventos` entre Vercel e Render + PWA). Provê transparências de acesso, localização, persistência, instalabilidade e tolerância a falhas: WDT 20 s + microSD FIFO na borda, fila RAM (5.000 msgs) + `fail-closed` 2FA (`503`) no Render, `uq_telemetry_dedup` + RPCs atômicas no PostgreSQL e `sw.js` + *IndexedDB* + `Idempotency-Key`/`409 CONTA_DIFERENTE` no PWA. | Figura 11d (Parte B), `render.yaml`, `docker-compose.yml`, `src/backend/server.js`, `src/frontend/next.config.ts` e `public/sw.js`. |
| **5. Visão Tecnológica** (*Technology Viewpoint*) | *Com quais* artefatos concretos o sistema é construído e auditado? | Materializa os nós com hardware e software validados no repositório: `ESP32 DevKitC` (Arduino Core 3.3.12 / FreeRTOS / C++), 8 sensores (`TUF-2000M`+`XY-K485`, `YF-S201`, `SCT-013-030`, `ZMPT101B`, `AHT10`, `VL53L0X`, `MPU-6050`, `LM393`), LCD I2C, 5 LEDs, buzzer `BZ1`, botão+RC, microSD 16 GB FAT32, EMQX Cloud Serverless, Node.js 22 / Express 4 (`mqtt 5`, `helmet`, `express-rate-limit`), PostgreSQL 15+ / Supabase Auth, Next.js 15 / React 19 / TypeScript / Tailwind CSS, Google OAuth 2.0, TOTP (`RFC 6238`), API Google Gemini e Docker *multi-stage*. Mantém os quatro **pontos de referência de conformidade** (programático, perceptual, intercâmbio e interoperabilidade) cobertos por **227 testes automatizados** no backend (evoluídos dos 214 da Sprint 4), **35 testes SQL/PGlite**, CI DevSecOps (`.gitlab-ci.yml`) e cenários integrados [CS01](#cs01) a [CS06](#cs06) + [CT55](#ct55). | Seção 3.3.6 (Figura 11b e Tabela 11), `document/manual-de-instrucoes.md`, `src/`, `database/testes/` e `.gitlab-ci.yml`. |

<div align="center">
<sup>Fonte: elaborado pelos autores (2026).</sup>
</div>

&nbsp;&nbsp;&nbsp;&nbsp;Na **Visão de Engenharia**, a consolidação do **Nó 3** em um contêiner Docker persistente no **Render** (`src/backend/server.js`) garante três propriedades que uma implantação puramente *serverless* não oferece de forma nativa: **(i) assinatura MQTT contínua e única** sobre os tópicos `jll/+/+/<tópico>`, evitando desconexões entre invocações e colisões de gravação por múltiplos ingestores; **(ii) manutenção de estado em memória de curta duração** para o *heartbeat* de 90 s ([**RF07**](#rf07)), janela de supressão/escalonamento de alertas ([**RF08**](#rf08)), fila de contingência em RAM (teto de 5.000 mensagens sob indisponibilidade transitória do banco) e cache de revogações recarregado de `audit_logs` na inicialização (`carregarRevogacoes`); e **(iii) entrega contínua de eventos em tempo real via SSE (`/api/eventos`)** sem bufferização (`compress: false` no proxy da Vercel), repassada no mesmo domínio HTTPS do painel web/PWA.

#### 3.3.7.3. Protótipo de Bancada (MVP) versus Arquitetura Alvo de Produção e Escala Multi-Edifício (JLL)

&nbsp;&nbsp;&nbsp;&nbsp;Para garantir transparência técnica entre o que foi validado em laboratório e o que sustenta a operação corporativa no portfólio da JLL, o **Quadro 10c** delimita explicitamente o **escopo do protótipo de bancada (MVP)** em comparação à **arquitetura alvo de produção em escala multi-edifício**, detalhando os mecanismos de portabilidade, parametrização multi-tenant e evolução de conectividade já preparados na arquitetura refinada.

<div align="center">
<sub>Quadro 10c – Delimitação entre o protótipo de bancada (MVP) e a arquitetura alvo de produção multi-edifício na JLL</sub>
</div>

| Eixo de evolução | Escopo do Protótipo de Bancada (Sprint 5 — MVP) | Arquitetura Alvo de Produção / Escala Multi-Edifício (JLL) | Mecanismo já preparado na arquitetura atual |
| :--- | :--- | :--- | :--- |
| **Instrumentação e Hardware de Campo** | 1 nó `ESP32 DevKitC` em bancada (protoboard evoluída para placa-base e 4 módulos em PCB fresada na seção 3.4.5.1) com 8 sensores (`YF-S201` em linha para demonstração hidráulica em bancada + `TUF-2000M` ultrassônico validado no [CT55](#ct55)), alimentação USB `5 V` e sinalizadores locais (`LCD`, 5 LEDs, buzzer `BZ1`). | Múltiplos nós embarcados em PCB industrial e invólucro (`IP65`), alimentação estabilizada com *nobreak*/bateria de apoio e instrumentação **100% não invasiva** (`TUF-2000M` para água, `SCT-013` *split-core* para corrente, `MPU-6050` por contato para vibração) aferida com instrumentos de referência. | Contrato modular único de sensores (`sensor.h` + drivers desacoplados `sensor_*.cpp`) permite habilitar, calibrar ou substituir sensores sem alterar o núcleo de envio, armazenamento ou nuvem. |
| **Rede Predial e Conectividade (`RF03`)** | Rede **Wi-Fi 2,4 GHz WPA2-PSK** (SSID e senha) configurável pelo portal cativo local (`4.3.2.1` / NVS), com saída liberada nas portas `8883/TCP` (MQTT/TLS) e `123/UDP` (NTP). Sem suporte a `802.1X` ou portal cativo externo. | Segmentação em **VLAN IoT dedicada** nos edifícios corporativos JLL; para casas de máquinas em subsolos sem cobertura Wi-Fi ou com restrição de TI, adoção de `WPA2-Enterprise (802.1X)`, gateway industrial local, enlace celular (4G/5G), *mesh* ou LoRaWAN. | Desacoplamento pelos canais `C2` e `C3` e contrato JSON padronizado ([**RF05**](#rf05)): trocar o meio físico/enlace de borda mantém intactos o broker MQTT, o backend, o banco e o painel. |
| **Topologia Multi-Tenant e Cadastro de Edifícios (`RF02`, `RF12`)** | 1 propriedade/bancada ativa (`jll/predio-01/bancada-01`), único edifício cadastrado em `seeds.sql`; por isso, a comparação ESG entre edifícios ainda mostra só a bancada. | Dezenas ou centenas de edifícios JLL operando simultaneamente na mesma plataforma, com isolamento lógico por unidade, parametrização própria de área (`m²`), ocupação, sensores e limiares operacionais, **sem alterar o schema do banco por prédio nem recompilar firmware**. | Esquema normalizado (`database/schema.sql`) já organiza `locations` (`building_name`, `block_sector`, `floor_sector`, `area_m2`, `occupants_count`) → `assets` (`location_id`, `asset_type`, `is_tier_1`) → `devices` (`device_code`, `mac_address`, `topico_mqtt`) → `asset_thresholds` (`UNIQUE NULLS NOT DISTINCT (location_id, asset_type, tipo_medicao)`), aliado à hierarquia MQTT `jll/{propriedade}/{ativo}/#` com ACL individual e assinatura do backend nos tópicos `jll/+/+/<tópico>`. |
| **Infraestrutura em Nuvem e Replicabilidade (`RNF05`, `RNF08`)** | EMQX Cloud Serverless (gratuito), Backend Docker no Render (*Free Tier*, sujeito a *spin-down* após ~15 min sem HTTP), Supabase Cloud (`sa-east-1`, gratuito) e Painel Next.js PWA na Vercel (*Hobby Tier*), com custo mensal de R$ 0,00. | **Backend em plano *always-on* 24/7** (Render Starter/Standard ou cluster corporativo gerenciado da JLL), EMQX dedicado com maior cota de conexões/mensagens, Supabase Pro com *backups* automatizados e monitoramento ativo de saúde (`/api/saude`) e `TRUST_PROXY="2"` com acesso direto ao backend restrito. | Imagens **Docker *multi-stage*** (`src/backend/Dockerfile` e `src/frontend/Dockerfile`), Blueprint `render.yaml`, `vercel.json` e orquestração `docker-compose.yml` permitem replicar a pilha inteira em qualquer nuvem ou datacenter JLL sem dependência de fornecedor único. |
| **Segurança, Governança e Conformidade (`RNF06`)** | TLS ponta a ponta (8883 e 443), RBAC *fail-closed*, Google OAuth 2.0, **2FA/TOTP** (`AES-256-GCM`), `RLS` em 100% das tabelas, `audit_logs` (180 dias), isolamento de cache/fila PWA por conta e CI DevSecOps (`.gitlab-ci.yml`). | Integração opcional a provedor corporativo de identidade (SSO/IdP da JLL), rotação periódica automatizada de credenciais MQTT por dispositivo, políticas RLS refinadas por carteira de cliente/edifício e auditoria periódica de vulnerabilidades em produção. | Segredos isolados exclusivamente no cofre do servidor (`sync: false` em `render.yaml`), zero credenciais no frontend, pipeline automatizado de auditoria e migrações SQL versionadas e reversíveis. |

<div align="center">
<sup>Fonte: elaborado pelos autores (2026).</sup>
</div>

&nbsp;&nbsp;&nbsp;&nbsp;A coerência entre a arquitetura refinada descrita nesta seção, a especificação de componentes da Tabela 11 (seção 3.3.6), as instruções de montagem e operação do manual técnico ([manual-de-instrucoes.md](manual-de-instrucoes.md)) e o código-fonte versionado em `src/` e `database/` assegura que cada bloco visualizado nas **Figuras 11c e 11d** corresponde diretamente a artefatos reais, testados e auditáveis do projeto.

#### 3.3.7.4. Justificativa Arquitetural de Suporte aos RFs, RNs e RNFs

&nbsp;&nbsp;&nbsp;&nbsp;A aderência da arquitetura refinada aos requisitos funcionais, às regras de negócio e aos atributos de qualidade decorre de cinco decisões estruturais integradas:

- **Desacoplamento por mensageria (`ESP32 → EMQX → Render`):** protege a coleta contra intermitências de rede e garante ingestão ordenada e sem duplicidade ([**RF03**](#rf03), [**RF05**](#rf05), [**RN07**](#rn07), [**RNF05**](#rnf05)).
- **Validação independente em dois níveis (borda e servidor):** impede que falhas físicas de sensores contaminem alertas operacionais ou indicadores ESG ([**RF06**](#rf06), [**RN08**](#rn08), [**RNF01**](#rnf01)).
- **Separação entre proxy web na Vercel e backend persistente no Render:** concilia segurança de sessão *first-party* sem exposição de chaves no navegador ([**RF01**](#rf01), [**RNF06**](#rnf06)) com entrega em tempo real via SSE sem retenção em *buffer* ([**RF07**](#rf07), [**RF08**](#rf08), [**RNF02**](#rnf02)).
- **Modelagem parametrizável (*multi-tenant*):** concentra edifícios, ativos, dispositivos e limiares em banco (`locations`, `assets`, `devices`, `asset_thresholds`), viabilizando evolução e escala sem alterar o schema; no protótipo, a identificação de cada dispositivo (`MQTT_PROPRIEDADE`, `MQTT_ATIVO` e `DEVICE_ID`) ainda é definida em `config.h` antes da gravação ([**RF02**](#rf02), [**RF12**](#rf12), [**RNF07**](#rnf07), [**RNF08**](#rnf08)).
- **Segregação por perfil e atuação estritamente passiva:** direciona interfaces leves ao perfil operacional, painéis consolidados à gestão e sinalização apenas local na borda, sem conflito com o sistema de chamados da JLL ([**RF09**](#rf09), [**RN01**](#rn01), [**RN02**](#rn02), [**RNF03**](#rnf03), [**RNF04**](#rnf04)).

&nbsp;&nbsp;&nbsp;&nbsp;O **Quadro 10d** vincula cada um dos **13 Requisitos Funcionais** (Tabela 6) e das **8 Regras de Negócio** (Tabela 7) aos objetos (`OC1`–`OC8`), nós (`Nó 1`–`Nó 5`) e mecanismos da arquitetura revisada.

<div align="center">
<sub>Quadro 10d – Justificativa arquitetural de suporte aos Requisitos Funcionais (RF01–RF13) e Regras de Negócio (RN01–RN08)</sub>
</div>

| Requisito / Regra | RM-ODP (Objetos / Nós) | Justificativa arquitetural na versão refinada (Sprint 5) |
| :--- | :--- | :--- |
| [**RF01**](#rf01) / [**RN01**](#rn01)<br>*(Autenticação, RBAC e tempo real × D-1)* | `OC7`, `OC8` • `Nó 3`–`Nó 5` | Autenticação no servidor do Render (e-mail/senha, **Google OAuth 2.0** *fail-closed* e **2FA/TOTP** em `AES-256-GCM`) com cookie `HttpOnly` *first-party* via proxy da Vercel; o RBAC (`HTTP 401`/`403`, Quadro 3) isola a fila em tempo real do Técnico das visões D-1 do Coordenador e ESG do Consultor, inclusive nas ferramentas da **Luna**. |
| [**RF02**](#rf02)<br>*(Dispositivos e ativos)* | `OC4`, `OC7` • `Nó 3`, `Nó 4` | O catálogo relacional (`locations` → `assets` → `devices`) impõe unicidade de `device_code` e MAC (restrições `UNIQUE` no banco), classifica *Tier 1* ([**RN03**](#rn03)) e associa `topico_mqtt` para resolução automática da telemetria sem alteração de código. |
| [**RF03**](#rf03) / [**RN07**](#rn07)<br>*(Wi-Fi e contingência cronológica)* | `OC2`–`OC4`, `OC8` • `Nó 1`–`Nó 5` | Wi-Fi 2,4 GHz `WPA2-PSK` (sem `802.1X` no MVP) via portal `4.3.2.1`/NVS, `microSD` FAT32 FIFO (`sync/*`, `telemetria/lote`, `PUBACK`), reconstrução de `hora_origem` e desduplicação `uq_telemetry_dedup` no PostgreSQL; no cliente, o PWA (`sw.js`, *IndexedDB* e `Idempotency-Key`) preserva ações offline. |
| [**RF04**](#rf04) / [**RN03**](#rn03)<br>*(Coleta não invasiva Tier 1)* | `OC1` • `Nó 1` (Canal `C1`) | O contrato `sensor.h` amostra os **8 sensores reais** em FreeRTOS (`10 s` na bancada; `30 s` no MVP): corrente (`SCT-013`), tensão (`ZMPT101B`), vazão ultrassônica não invasiva (`TUF-2000M` + `XY-K485`) e em linha na bancada (`YF-S201`), vibração (`MPU-6050`), clima (`AHT10`), vazamento (`LM393`) e passagens (`VL53L0X`), preservando garantias de ativos *Tier 1*. |
| [**RF05**](#rf05)<br>*(Publicação e ingestão MQTT)* | `OC1`, `OC3`, `OC4` • `Nó 1`–`Nó 4` | Mensagens JSON padronizadas (7 campos obrigatórios e 5 de controle) publicadas via `MQTT/TLS 8883` (`QoS 1`, ACL por tópico) no EMQX Cloud e ingeridas continuamente pelo assinante único no Render (tópicos `jll/+/+/<tópico>`). |
| [**RF06**](#rf06) / [**RN08**](#rn08)<br>*(Validação e isolamento de falhas)* | `OC1`, `OC4`, `OC6` • `Nó 1`, `Nó 3`, `Nó 4` | Validação em **dois níveis**: a borda rotula falhas locais como `STATUS_SENSOR_FAULT` sem descarte; o backend rejeita JSON malformado, aplica `LIMITES_FISICOS` e `asset_thresholds`, preserva o dado bruto para auditoria, bloqueia alertas e exclui leituras espúrias (e `hora_origem = 'recepcao'`) de médias e consumo. |
| [**RF07**](#rf07)<br>*(Estados em tempo real)* | `OC5`, `OC8` • `Nó 1`, `Nó 3`, `Nó 5` | O *heartbeat* contínuo no Render classifica ativos em `Normal`, `Atenção`, `Crítico` e `Desconectado` (após 3 ciclos sem leitura) e propaga transições via **SSE (`/api/eventos`)** através da Vercel (`compress: false`), em sincronia com LCD e LEDs. |
| [**RF08**](#rf08) / [**RN02**](#rn02), [**RN03**](#rn03)<br>*(Alertas, vedação de OS e sinalização local)* | `OC5`, `OC8` • `Nó 1`–`Nó 5` | O motor de regras avalia leituras válidas (ignorando o backlog sincronizado), ordena por severidade e *Tier 1*, aplica histerese de 60 minutos e escalona para `Crítico` após 30 minutos sem confirmação, sem abrir workflow paralelo de Ordens de Serviço ([**RN02**](#rn02)); na borda, aciona apenas sinalizadores locais passivos (`led_alerta` e buzzer `BZ1`, 5 s ou `bipe`), sem atuar em equipamentos da JLL. |
| [**RF09**](#rf09) / [**RN02**](#rn02), [**RN04**](#rn04)<br>*(Ficha técnica e histórico)* | `OC5`, `OC8` • `Nó 3`–`Nó 5` | Disponibiliza o histórico de alertas, filtrado por situação (abertos ou resolvidos), e a geração da ficha técnica para impressão/PDF sem integração à OS legada ([**RN02**](#rn02)), compondo a base histórica para os ciclos preventivos pós-MVP da [**RN04**](#rn04). |
| [**RF10**](#rf10) / [**RN01**](#rn01)<br>*(Consolidação D-1)* | `OC6` • `Nó 3`, `Nó 4` | O agendador residente no Render (`fechamentoService.js`) executa diariamente às **00:05 BRT** e grava o fechamento D-1 por edifício (energia em `kWh`, água em `m³`, emissões e custos de referência) em **`fechamentos_diarios`** (`database/fechamento-diario.sql`), complementando a estrutura por ativo `daily_consolidations` (`schema.sql`), com recuperação de dias faltantes, recálculo *upsert* pós-buffer e exclusão de leituras espúrias ([**RN08**](#rn08)). |
| [**RF11**](#rf11) / [**RN01**](#rn01), [**RN06**](#rn06)<br>*(Dashboards e anomalia × consumo)* | `OC6`, `OC8` • `Nó 3`–`Nó 5` | Painéis D-1 (restritos a Coordenador e Consultor; sem gráficos na visão móvel do Técnico) mostram o consumo físico (kWh, m³) e o mapa de ocorrências dos alertas; o custo estimado do fechamento D-1 usa tarifas públicas de referência (Enel SP e Sabesp), e não tarifas contratuais da JLL. |
| [**RF12**](#rf12) / [**RN05**](#rn05)<br>*(ESG, benchmarking, faturas e Luna)* | `OC6`–`OC8` • `Nó 3`–`Nó 5` | Normalização separada per capita e por área (LEED v4.1 O+M), bloqueio de comparação entre bases métricas heterogêneas, validação de faturas e agente **Luna** (Gemini texto/voz) com escopo restrito ao perfil autenticado. |
| [**RF13**](#rf13)<br>*(Exportação `.csv` e `.xlsx`)* | `OC6`–`OC8` • `Nó 3`–`Nó 5` | Exportação exclusiva do Consultor em `.csv` (UTF-8 com BOM e `;`) e `.xlsx`, com ativo, carimbo ISO 8601, grandeza, unidade, valor e rótulo de validação compatíveis com Excel e Power BI. |

<div align="center">
<sup>Fonte: elaborado pelos autores (2026).</sup>
</div>

&nbsp;&nbsp;&nbsp;&nbsp;Dois pontos recebem delimitação explícita de verificação:

- **Cobertura por grandeza do [RF04](#rf04):** todos os oito sensores estão integrados e publicando. Corrente (`SCT-013-030`, [CT41](#ct41)/[CS03](#cs03)), clima (`AHT10`, [CT42](#ct42)/[CS02](#cs02)/[CS04](#cs04)), vazamento (`LM393`, [CT43](#ct43)), vazão em linha (`YF-S201`, [CT27](#ct27)–[CT31](#ct31)) e vazão **não invasiva** (`TUF-2000M`, [CT55](#ct55)) possuem casos de teste dedicados aprovados; tensão (`ZMPT101B`, conferida no [CS03](#cs03)), contagem de passagens (`VL53L0X`, [CS01](#cs01)) e vibração (`MPU-6050`, seção 3.4.4.1) ainda aguardam CTs isolados e validação metrológica em campo.
- **Comprovação do [RF06](#rf06) e da [RN08](#rn08) em dois níveis (quatro pilares completos):** (1) **rotulagem na borda** comprovada em bancada ([CT31](#ct31), [CT32](#ct32), [CT51](#ct51)–[CT53](#ct53) e [CS04](#cs04)); (2) **validação sintática e de limites físicos no backend** (`LIMITES_FISICOS` e `asset_thresholds` em `modelos.test.js`, `central.test.js` e `ingestao.test.js`); (3) **retenção do registro bruto com `STATUS_SENSOR_FAULT` em `telemetry` para auditoria sem acionar o motor de alertas** (`ingestao.test.js`, `telemetriaRepo.test.js` via `diagnosticoMedicao` e [CS04](#cs04)); e (4) **exclusão compulsória dos dados inválidos das médias, totalizadores e fechamento D-1** (`telemetriaRepo.test.js` via `ultimoValorAte`/`primeiroValorDesde`, `fechamento.test.js`, `visaoGeral.test.js`, `comparacao.test.js` e aviso de hidrômetro parado em `hidrometroLuz.test.js`), todos aprovados na suíte automatizada (`src/backend/tests/`, 227 testes), restando a conferência contínua de 30 dias da rotina D-1 ([**RNF01**](#rnf01)) e a validação em campo do aviso de hidrômetro sem pulsos (limitação documentada no [CT36](#ct36)).

&nbsp;&nbsp;&nbsp;&nbsp;Para os **8 Requisitos Não Funcionais** (Tabela 8, ISO/IEC 25010:2011), o **Quadro 10e** vincula cada eixo exclusivamente à camada arquitetural tecnicamente responsável por atendê-lo e à sua meta verificável.

<div align="center">
<sub>Quadro 10e – Justificativa arquitetural de suporte aos 8 eixos ISO/IEC 25010 (RNF01–RNF08) por camada</sub>
</div>

| RNF e Eixo ISO/IEC 25010 | Camada(s) e Nós Responsáveis | Mecanismo arquitetural e aderência à meta (Tabela 8) |
| :--- | :--- | :--- |
| [**RNF01**](#rnf01) — Adequação funcional *(correção)* | **Aplicação e Dados** (`Nó 3`, `Nó 4`) | Filtro `STATUS_NORMAL` e exclusão de `hora_origem = 'recepcao'`, desduplicação `uq_telemetry_dedup` e regras determinísticas de cálculo e alertas (**227 testes no backend** e **35 testes SQL/PGlite**), sustentando exatidão até a 2ª casa decimal em D-1 e ESG. |
| [**RNF02**](#rnf02) — Desempenho *(tempo)* | **Fluxo Ponta a Ponta** (`Canais C1`–`C4`) | FreeRTOS não bloqueante, NTP, MQTT `QoS 1`, lote de 1 s, índice `idx_assets_status_tier` e SSE sem retenção em *buffer* (`compress: false`). Três critérios obrigatórios: (1) `p95 ≤ 5 s` em 30 disparos, (2) limite máximo `≤ 10 s` sem exceções e (3) 100% de priorização *Tier 1* em 10 disparos simultâneos. **Status parcial (unidade e bancada):** [CS02](#cs02) comprova entrega `≤ 10 s` e `central.test.js` comprova a ordenação *Tier 1*; pendente registro tabular confirmatório dos três critérios no ambiente integrado Render→Vercel. |
| [**RNF03**](#rnf03) — Compatibilidade *(interoperabilidade e coexistência)* | **Comunicação e Aplicação** (`Nó 1`–`Nó 3`, `Nó 5`) | Padrões abertos (JSON sobre MQTT v3.1.1+, REST/HTTPS, SSE e `.csv` UTF-8 com BOM e `;`) e desacoplamento estrutural sem atuadores prediais nem requisições ao sistema legado de OS ([**RN02**](#rn02)). |
| [**RNF04**](#rnf04) — Usabilidade *(operabilidade e apreensibilidade)* | **Interface PWA e Interface Local** *(e não modelagem do banco)* (`Nó 5`, `Nó 1`) | PWA responsivo (`≥ 360 px`) e bilíngue segregado por perfil (fila leve e acionável de luvas para o Técnico sem gráficos; visão gerencial objetiva; contextualização ESG e Luna), complementado pelo retorno imediato no LCD 16×2, nos 5 LEDs, no buzzer `BZ1` e no botão com filtro RC. |
| [**RNF05**](#rnf05) — Confiabilidade *(tolerância a falhas e recuperação)* | **Borda, Mensageria, Aplicação, Dados e PWA** (`Nó 1`–`Nó 5`) | *Watchdog* de 20 s e modo degradado, `microSD` FIFO com `sync/*` e `PUBACK` ([CS05](#cs05)/[CS06](#cs06)), fila RAM de 5.000 mensagens com reinício automático no Docker e *healthcheck* `/api/saude`, `uq_telemetry_dedup` e fila offline em *IndexedDB* com `Idempotency-Key`. |
| [**RNF06**](#rnf06) — Segurança *(confidencialidade, integridade, autenticidade)* | **Ponta a Ponta em todas as camadas** (`Nó 1`–`Nó 5`) | `MQTT/TLS 8883` com ACL, comandos do buzzer com `ts` e validade de 60 s e recusas auditadas via `{base}/evento/comando` (seção 3.4.3.23), portal Wi-Fi com token de sessão, `HTTPS 443` com `CSP`/`HSTS`, *hash* bcrypt, cookie `HttpOnly` *first-party* (sem chaves no cliente), OAuth 2.0 *fail-closed*, 2FA/TOTP (`user_mfa` em `AES-256-GCM` e RPCs anti-replay), RBAC `401`/`403`, **RLS em 100%** das tabelas, `helmet`/`rate-limit`/CSRF, isolamento do PWA por conta (`409 CONTA_DIFERENTE`), retenção de 180 dias em `audit_logs` (Marco Civil/LGPD) e CI DevSecOps (`.gitlab-ci.yml`). |
| [**RNF07**](#rnf07) — Manutenibilidade *(modificabilidade, testabilidade)* | **Borda, Aplicação e Dados** (`Nó 1`, `Nó 3`, `Nó 4`) | Firmware modular (`sensor.h`), backend em camadas (`routes` a `repositories`), limiares e prazos alteráveis em `asset_thresholds` sem regravar o firmware, telas resilientes à ausência de sensores, **227 testes no backend + 35 testes SQL/PGlite**, **179 testes no frontend** e, no firmware, **92 testes unitários** (Unity, `src/firmware/prototipo-fisico/testes/`) e a suíte de segurança (`tests/`), executados no CI (`firmware_tests`). |
| [**RNF08**](#rnf08) — Portabilidade *(instalabilidade, adaptabilidade)* | **Borda, Docker/Nuvem, Banco *Multi-Tenant* e PWA** (`Nó 1`, `Nó 3`–`Nó 5`) | Firmware único com portal Wi-Fi (`4.3.2.1`/NVS) e sensores não invasivos; contêineres Docker *multi-stage* (`docker-compose.yml`, `render.yaml`, `vercel.json`); banco *multi-tenant* sem alterar o esquema por edifício; e PWA instalável (`≥ 360 px`). |

<div align="center">
<sup>Fonte: elaborado pelos autores (2026).</sup>
</div>

#### 3.3.7.5. Matriz Consolidada de Rastreabilidade

A implementação de um mecanismo e a validação do requisito são etapas distintas. Por exemplo, os retestes [CT34](#ct34) e [CT35](#ct35) demonstram a retomada da gravação no microSD. Para validar a retenção offline por 24 horas, ainda é necessário comparar as amostras armazenadas e as recebidas após a reconexão.

&nbsp;&nbsp;&nbsp;&nbsp;Em consonância com a RTM (seção 3.3.4, Tabela 9) e com as evidências reais do repositório (**227 testes automatizados no backend** — evoluídos dos 214 da Sprint 4 —, **179 testes em 9 arquivos no frontend** em `src/frontend/**/*.test.ts*`, **35 testes SQL/PGlite**, [CT26](#ct26)–[CT58](#ct58) e [CS01](#cs01)–[CS06](#cs06)), a **Tabela 11a** distingue de forma objetiva o que está previsto, implementado, comprovado e pendente (seção 3.4.5 e piloto em campo), sem superestimar ensaios ainda não executados.

<div align="center">
<sub>Tabela 11a – Matriz consolidada de rastreabilidade: previsto, implementado, comprovado e pendências</sub>
</div>

| ID | Previsto na arquitetura | Implementado (módulos-chave) | Comprovado em testes | Pendências explícitas |
| :---: | :--- | :--- | :--- | :--- |
| [**RF01**](#rf01) / [**RN01**](#rn01) | Login, OAuth 2.0, 2FA/TOTP, RBAC `401`/`403` e tempo real × D-1. | `authService.js`, `googleOAuthService.js`, `mfaService.js`, `acesso.js`, `user_mfa`, `/seguranca`. | `auth`, `googleOAuth`, `googleOAuthHttp`, `mfa`, `sessao`, `perfis`, `luna` e `central` (`.test.js`). | Capturas pós-deploy por perfil; 30 dias contínuos de D-1 ([**RF10**](#rf10)). |
| [**RF02**](#rf02) | Cadastro único (`409`), *Tier 1* e resolução por `topico_mqtt`. | `schema.sql` (`locations`, `assets`, `devices`), `dispositivoRepository.js`, `ativosService.js`. | `database/testes/` (35 testes SQL/PGlite) e `ingestao.test.js`. | Cadastro de dispositivos pela API/interface, com resposta HTTP `409` (hoje o cadastro é feito no banco, que recusa duplicados pelas restrições `UNIQUE`), e cronometragem ([**RNF08**](#rnf08)). |
| [**RF03**](#rf03) / [**RN07**](#rn07) | Wi-Fi WPA2-PSK, microSD FIFO 24 h, `sync/*`, `uq_telemetry_dedup` e PWA offline. | `portal.cpp`, `rede.cpp`, `armazenamento.cpp`, `envio.cpp`, `syncService.js`, `horaService.js`, `sw.js`, `idempotenciaService.js`. | [CT26](#ct26), [CT30](#ct30), [CT34](#ct34), [CT35](#ct35), [CT47](#ct47), [CT49](#ct49), [CT54](#ct54), [CS05](#cs05), [CS06](#cs06), `sync`/`hora`/`cartaoSd`/`idempotencia.test.js`, `testes_envio.cpp` (firmware, 17 testes) e 35 testes SQL. | Quedas de 10 minutos (5×) e de 24 horas ([**RNF05**](#rnf05)). |
| [**RF04**](#rf04) / [**RN03**](#rn03) | Coleta não invasiva de 8 grandezas em ciclo configurável. | 8 sensores em `sensor.h` (`TUF-2000M`+`XY-K485`, `YF-S201`, `SCT-013`, `ZMPT101B`, `LM393`, `AHT10`, `VL53L0X`, `MPU-6050`). | [CT27](#ct27)–[CT31](#ct31), [CT39](#ct39)–[CT43](#ct43), [CT50](#ct50), [CT55](#ct55), [CT56](#ct56) (sinalização de falha do MPU-6050), [CS01](#cs01), [CS03](#cs03) e `sensoresAgua.test.js`. | CTs isolados (`ZMPT101B`, `VL53L0X`, `MPU-6050`), instrumento de referência e campo. |
| [**RF05**](#rf05) | JSON (7 campos) em MQTT/TLS `QoS 1` ingerido pelo Render. | `formato.cpp`, `telemetria.cpp`, `esp_mqtt`, EMQX ACL, `mqttService.js`, `ingestaoService.js`, `render.yaml`. | [CT46](#ct46)–[CT50](#ct50), [CS01](#cs01), [CS03](#cs03)–[CS06](#cs06) e `modelos`/`ingestao`/`telemetriaRepo.test.js`. | Ensaio de 1 hora de MQTT ([**RNF03**](#rnf03)) e validação contínua no Render (seção 3.4.5). |
| [**RF06**](#rf06) / [**RN08**](#rn08) | Validação em 2 níveis, auditoria `STATUS_SENSOR_FAULT` e exclusão de médias. | `sensor_*.cpp`, `LIMITES_FISICOS`, `ingestaoService.js`, `motorAlertasService.js`, `telemetriaRepository.js`. | **4 pilares comprovados:** borda ([CT31](#ct31), [CT32](#ct32), [CT51](#ct51)–[CT53](#ct53), [CS04](#cs04)); esquema/limites (`modelos`, `central`, `ingestao.test.js`); retenção bruta para auditoria sem alerta (`ingestao.test.js`, `diagnosticoMedicao` em `telemetriaRepo.test.js`, [CS04](#cs04)); exclusão de médias/D-1 (`ultimoValorAte`/`primeiroValorDesde` em `telemetriaRepo.test.js`, `fechamento`, `visaoGeral`, `comparacao`, `hidrometroLuz.test.js`). | 30 dias contínuos de D-1 ([**RNF01**](#rnf01)) e validação em campo do aviso de hidrômetro sem pulsos (limitação do [CT36](#ct36)). |
| [**RF07**](#rf07) | Estados em tempo real (`Normal` a `Desconectado`) via SSE. | `motorAlertasService.js`, `eventosService.js` (`/api/eventos`), proxy `compress: false`, LCD e LEDs. | [CT44](#ct44), [CT45](#ct45), [CT57](#ct57) (operação normal no celular do técnico), [CS01](#cs01), [CS02](#cs02), [CS04](#cs04)–[CS06](#cs06), `central`/`telas.test.js` e latência ([**RNF02**](#rnf02)). | Validação contínua de SSE entre Vercel e Render (seção 3.4.5) e tarefas do [**RNF04**](#rnf04); abas por especialidade (elétrica, climatização e manutenção geral) na interface do técnico ainda não implementadas. |
| [**RF08**](#rf08) / [**RN02**](#rn02) | Limiares, *Tier 1*, histerese de 60 min, escalonamento de 30 min, vedação de OS ([**RN02**](#rn02)), sinalização local passiva (LED/buzzer) e fila offline. | `regrasAlerta.js`, `motorAlertasService.js`, `limitesService.js`, `campoService.js`, `luzAlertaService.js`, `comandos.cpp`, `pwa.ts`. | [CT43](#ct43), [CT58](#ct58) (acionamento sonoro do buzzer em bancada), [CS02](#cs02), [CS04](#cs04), `alertas`/`motor`/`limites`/`idempotencia`/`central.test.js` (priorização *Tier 1* e LED/buzzer). | Teste de luvas ([**RNF04**](#rnf04)), alerta crítico de vazamento com buzzer em nuvem e confirmação tabular de latência/prioridade ([**RNF02**](#rnf02)). |
| [**RF09**](#rf09) / [**RN04**](#rn04) | Histórico filtrado e ficha PDF sem OS externa; base para preventiva pós-MVP. | `alertasService.js`, `alertaRepository.js`, tela de histórico e impressão/PDF. | `alertas`, `perfis` e `central.test.js` (nenhuma chamada a OS externa). | Evidência formal do PDF pós-deploy; filtros do histórico por período, ativo e severidade; contagem regressiva da [**RN04**](#rn04) pós-MVP. |
| [**RF10**](#rf10) | Fechamento D-1 (`00:05 BRT`) com *upsert* pós-buffer e exclusão de espúrias. | `fechamentoService.js` (`00:05 BRT`), `fechamentos_diarios` (`fechamento-diario.sql`) e `daily_consolidations` (`schema.sql`). | `fechamento`, `consolidacao`, `calculos` e `telemetriaRepo.test.js`. | Conferência de 30 dias reais em planilha manual ([**RNF01**](#rnf01)). |
| [**RF11**](#rf11) / [**RN06**](#rn06) | Dashboards D-1 com sobreposição de anomalias ao consumo (ΔkWh, Δm³). | `visaoGeralService.js`, `graficos.ts`, `medicoes.ts`. | `visaoGeral`, `telas`, `perfis.test.js`, Figura 25 (seção 3.4.4) e Figuras 49–50 / Tabela 33f (seção 3.4.5.2). | Teste em edifício apenas com HVAC ([**RNF07**](#rnf07)) e tarefas do [**RNF04**](#rnf04); sobreposição das anomalias à curva de consumo ainda não implementada (hoje, o mapa de ocorrências mostra os alertas por edifício e por dia, separado dos gráficos). |
| [**RF12**](#rf12) / [**RN05**](#rn05) | ESG per capita e por área (LEED O+M), bloqueio de bases, faturas e Luna. | `comparacaoService.js`, `calculos.js`, `faturaService.js`, `lunaService.js`, `vozService.js`, `esg.ts`. | `comparacao`, `sustentabilidade`, `fatura`, `calculos` e `luna.test.js`. | Conferência de 30 dias em planilha ([**RNF01**](#rnf01)) e tarefas do [**RNF04**](#rnf04). |
| [**RF13**](#rf13) | Exportação `.csv` (UTF-8 com BOM e `;`) e `.xlsx` exclusiva do Consultor. | `csv.ts`, `xlsx.ts`, `acesso.js`. | `perfis`, `entrega.test.js` e estrutura CSV em [CT26](#ct26)/[CT30](#ct30). | 10 aberturas `.csv` no Excel/Power BI ([**RNF03**](#rnf03)) e tarefa T3 ([**RNF04**](#rnf04)). |
| [**RNF01**](#rnf01) | Correção funcional (2ª casa decimal, 100% severidade e zero espúrias). | `fechamentoService.js` (`fechamentos_diarios`, `00:05 BRT`), `calculos.js`, `regrasAlerta.js`, `telemetriaRepository.js`. | 227 testes no backend, 35 testes SQL/PGlite, [CT27](#ct27) e [CS03](#cs03). | 30 dias contínuos em planilha e calibração com instrumento de referência. |
| [**RNF02**](#rnf02) | Latência `p95 ≤ 5 s`, máximo de `10 s` e 100% *Tier 1* no topo em 10 disparos simultâneos. | FreeRTOS, NTP, MQTT `QoS 1`, lote de 1 s, `idx_assets_status_tier`, SSE `compress: false`. | **Parcial (unidade e bancada):** entrega `≤ 10 s` no [CS02](#cs02) e priorização *Tier 1* em `central.test.js`. | Repetição confirmatória em produção Render→Vercel com registro tabular completo dos 30 tempos (`p95 ≤ 5 s`, máx. `10 s`) e dos 10 pares simultâneos *Tier 1* (seção 3.4.5). |
| [**RNF03**](#rnf03) | Formatos abertos (JSON MQTT, `.csv` BOM/`;`) e ausência de OS externa. | `formato.cpp`, `telemetria.cpp`, `csv.ts`, `xlsx.ts`, sem integração a OS. | [CT48](#ct48), [CS01](#cs01), `modelos.test.js`, `alertas.test.js` e `testes_formato.cpp` (firmware). | Ensaio de 1 hora de MQTT e 10 aberturas `.csv` no Excel/Power BI. |
| [**RNF04**](#rnf04) | Usabilidade (`≥ 80%` sem ajuda; Técnico em `≤ 30 s` e `≤ 3 toques` de luvas). | PWA responsivo/bilíngue por perfil, Luna, LCD, 5 LEDs, buzzer `BZ1`, botão+RC. | **Parcial (validação preliminar):** `telas.test.js`, 179 testes em 9 arquivos no frontend (incluindo acessibilidade e contraste em `src/frontend/tests/a11y/`), [CT44](#ct44), [CT45](#ct45), [CT57](#ct57), seção 3.4.4.7 e rodada de testes de usuário da Sprint 5 (seção 3.4.5.5: `15/18 = 83,3%` sem dificuldade; 6 melhorias aplicadas). | Teste moderado formal com 5 usuários reais por perfil da JLL (técnico no celular de luvas em `≤ 30 s` / `≤ 3 toques` e tarefas do consultor ESG, seção 3.3.3.1). |
| [**RNF05**](#rnf05) | Recuperação sem perda nem duplicidade sob quedas até 24 h (`≥ 95%` entregas). | *Watchdog* de 20 s, microSD FIFO, fila RAM de 5.000 mensagens, Docker `restart`, `uq_telemetry_dedup`, `sw.js`. | [CT25](#ct25), [CT34](#ct34), [CT35](#ct35), [CT49](#ct49), [CT54](#ct54), [CS05](#cs05), [CS06](#cs06), `sync`/`ingestao`/`idempotencia.test.js` e 35 testes SQL. | 5 quedas de 10 minutos, 1 queda de 24 horas e taxa de entrega em 24 horas. |
| [**RNF06**](#rnf06) | Segurança ponta a ponta (TLS/ACL, HTTPS, RBAC, OAuth, 2FA, RLS, 180 dias, CI). | EMQX TLS/ACL, `RLS`, `user_mfa`, `authService.js`, `mfaService.js`, `helmet`/CSRF, `retencao-auditoria.sql`, `.gitlab-ci.yml`. | [CT47](#ct47), `auth`/`googleOAuth`/`googleOAuthHttp`/`mfa`/`sessao`/`perfis`/`idempotencia`/`nuvemConfig.test.js`, `test_seguranca_firmware.cpp` (firmware, 89 asserções) e CI. | Roteiro integrado (seção 3.3.3.2) no ambiente publicado Render+Vercel e validação de `TRUST_PROXY`. |
| [**RNF07**](#rnf07) | Limiares em `≤ 5 min` sem regravar firmware, cobertura `≥ 70%` e modularidade. | `sensor.h` (cada sensor como classe, com o cálculo separado do acesso ao hardware em `calculo_<sensor>.cpp`), backend em camadas, `asset_thresholds` (`limitesService.js`), 227 + 35 testes, 179 testes em 9 arquivos no frontend e 92 testes unitários no firmware. | `limites.test.js`, 227 testes no backend, 179 testes em 9 arquivos no frontend (`src/frontend/**/*.test.ts*`), 35 testes SQL/PGlite e, no firmware, 92 testes unitários (`testes_*.cpp`) e a suíte de segurança (`test_seguranca_firmware.cpp`, 89 asserções). | Relatório de cobertura (`≥ 70%`), cronometragem de `≤ 5 min` e teste em edifício apenas com HVAC. |
| [**RNF08**](#rnf08) | Instalação em `≤ 30 min` não invasiva, novo edifício sem código, PWA `≥ 360 px` e Docker. | `sensor.h`, portal Wi-Fi, Docker *multi-stage*, esquema *multi-tenant*, PWA (`manifest.webmanifest`, `sw.js`). | Inclusão modular (`MPU-6050`, `TUF-2000M`), PWA e `nuvemConfig.test.js`. | Cronometragem 3×`≤ 30 min`, galpão e ativo novo por cadastro e matriz multi-navegador real. |

<div align="center">
<sup>Fonte: elaborado pelos autores (2026).</sup>
</div>

#### 3.3.7.6. Matriz de Atendimento aos Feedbacks dos Professores e Orientadora

&nbsp;&nbsp;&nbsp;&nbsp;Para assegurar rastreabilidade entre as avaliações anteriores da arquitetura e a versão consolidada na seção 3.3.7, o **Quadro 10f** reúne **14 apontamentos (FB01 a FB14)** registrados pela equipe nas entregas arquiteturais das **Sprints 3** (seção 3.3.5 — Arquitetura da Solução) e **4** (seção 3.3.6 — Arquitetura do Protótipo), somadas às orientações técnicas complementares sobre rigor conceitual do **RM-ODP**, alinhamento aos eixos da **ISO/IEC 25010** e modelagem *multi-tenant* para a **JLL**.

&nbsp;&nbsp;&nbsp;&nbsp;**Declaração explícita de abrangência:** todos os seis pontos levantados na avaliação da arquitetura da Sprint 3 (`FB01` a `FB06`), todos os cinco pontos levantados na avaliação da arquitetura da Sprint 4 (`FB07` a `FB11`) e as três diretrizes técnicas complementares (`FB12` a `FB14`) foram tratados de forma objetiva em diagramas, texto técnico, código e testes. Não houve solicitações adicionais de alteração arquitetural em outras avaliações anteriores além dos itens registrados no Quadro 10f. As devolutivas sobre o protótipo e a operação em bancada são respondidas na seção 3.4.5.4.

<div align="center">
<sub>Quadro 10f – Matriz de rastreabilidade do atendimento aos feedbacks de instrutores e orientadora (Arquitetura da Solução e do Protótipo → Arquitetura Refinada)</sub>
</div>

| ID | Origem / Sprint | Ponto Levantado | Ajuste Realizado (Arquitetura, Documentação, Código e Testes) | Onde Consultar / Evidência Verificável |
| :---: | :---: | :--- | :--- | :--- |
| **FB01** | **Sprint 3**<br>*(Arq. Solução)* | Incompatibilidade aparente entre o [**RF03**](#rf03) (Wi-Fi corporativo) e a restrição arquitetural contra redes com login individual (`802.1X`). | Delimitado explicitamente o escopo do [**RF03**](#rf03) no MVP para redes **Wi-Fi 2,4 GHz `WPA2-PSK`** (SSID e senha, rede IoT dedicada ou ponto de acesso) com provisionamento sem recompilação pelo **portal cativo local do ESP32 (`4.3.2.1` + NVS)**, registrando formalmente que redes `WPA2-Enterprise / 802.1X` (ex.: `eduroam`), 5 GHz exclusivo e portais cativos externos ficam fora do MVP e compõem a trilha de evolução corporativa na JLL (VLAN IoT dedicada, `802.1X`, gateway industrial, 4G/5G, *mesh* ou LoRa) sem alterar o contrato JSON ([**RF05**](#rf05)) nem o banco. | Tabela 6 ([**RF03**](#rf03)), seções `3.3.5` (*Comunicação Sem Fio*), `3.3.6` (Tabela 11), `3.3.7.3` (Quadro 10c), `3.4.3.24` e [`portal.cpp`](../src/firmware/prototipo-fisico/sketch/portal.cpp). |
| **FB02** | **Sprint 3**<br>*(Arq. Solução)* | *Buffer* offline (`microSD`) descrito com reenvio ordenado ainda como "planejado"; reconectar não comprova recuperação ordenada sem duplicidade. | O mecanismo evoluiu de planejado para **implementado e comprovado em bancada e testes automatizados**: gravação CSV sequenciada por `boot_id`, `amostra` e `uptime_s` no `microSD` FAT32, negociação de lacunas (`sync/pedido` ↔ `sync/resposta`), reenvio FIFO individual ou em lotes (`telemetria/lote` em `envio.cpp`) com confirmação `PUBACK` (`QoS 1`), reconstrução de `hora_origem` (`horaService.js`), restrição única `uq_telemetry_dedup` com `UPSERT ignoreDuplicates` no PostgreSQL, supressão de alertas para backlog e fila offline idempotente no PWA (`sw.js`, *IndexedDB*, `Idempotency-Key`). Mantida explícita a pendência do ensaio de 24 h ([**RNF05**](#rnf05)). | Seções `3.3.5` (Quadro 9), `3.3.7.4`–`3.3.7.5` (Quadro 10d e Tabela 11a), `3.4.4.8`; bancada e integrados [CT26](#ct26), [CT30](#ct30), [CT34](#ct34), [CT35](#ct35), [CT47](#ct47), [CT49](#ct49), [CT54](#ct54), [CS05](#cs05) e [CS06](#cs06); [`envio.cpp`](../src/firmware/prototipo-fisico/sketch/envio.cpp), `src/backend/tests/` (`sync`, `hora`, `cartaoSd`, `ingestao`, `telemetriaRepo`, `motor`, `idempotencia.test.js`) e `database/testes/` (35 conferências SQL/PGlite). |
| **FB03** | **Sprint 3**<br>*(Arq. Solução)* | Cobertura parcial das grandezas do [**RF04**](#rf04) e comprovação do [**RF06**](#rf06) apoiada apenas em sensores desconectados na borda. | Criada a matriz de cobertura por grandeza para os **8 sensores reais** sob contrato modular (`sensor.h`), incorporando o medidor ultrassônico não invasivo **`TUF-2000M`** + conversor `XY-K485` (RS485/Modbus RTU, aprovado no [CT55](#ct55)) e o acelerômetro **`MPU-6050`**, com registro explícito das grandezas que ainda aguardam CT dedicado (`ZMPT101B`, `VL53L0X`, `MPU-6050`) e validação em campo. O [**RF06**](#rf06) passou a ser comprovado em **dois níveis independentes** (borda em bancada + validação sintática, limites físicos, auditoria e exclusão de médias em testes automatizados no backend). | Seções `3.3.5` (Quadro 10 e *Comprovação do RF06*), `3.3.7.4`–`3.3.7.5`, `3.4.4.1`, `3.4.4.2` ([CT55](#ct55)), [CT27](#ct27)–[CT32](#ct32), [CT41](#ct41)–[CT43](#ct43), [CT51](#ct51)–[CT53](#ct53), [CS01](#cs01), [CS03](#cs03), [CS04](#cs04) e suíte `src/backend/tests/` (`modelos`, `central`, `ingestao`, `telemetriaRepo`, `fechamento`, `hidrometroLuz`, `sensoresAgua.test.js`). |
| **FB04** | **Sprint 3**<br>*(Arq. Solução)* | Arquitetura apoiada sobretudo em camadas e tecnologias, sem explicitar nos blocos a correspondência com as visões Computacional e de Engenharia do **RM-ODP**. | Elaborados diagramas e quadros dedicados que mapeiam explicitamente cada bloco à **Visão Computacional** (8 objetos lógicos `OC1`–`OC8` e interfaces tipadas de *Fluxo*, *Sinal* e *Operacionais*) e à **Visão de Engenharia** (5 nós distribuídos `Nó 1`–`Nó 5`, cápsulas/BEOs, canais `C1`–`C4`, transparências de distribuição e políticas diante de falhas), atualizados na Sprint 5 para refletir o **Nó 3** persistente em contêiner Docker no Render. | Seções `2.2`–`2.3`, `3.3.5` (Figura 11a e Quadros 4, 5 e 6) e `3.3.7.2` (**Figura 11d — Partes A e B** e **Quadro 10b**). |
| **FB05** | **Sprint 3**<br>*(Arq. Solução)* | Imagem do diagrama de arquitetura não carregava na versão textual da documentação. | Substituída por imagens estáticas PNG versionadas diretamente no repositório em `assets/computacao/` com links relativos verificados (`../assets/computacao/...`), evoluídas na Sprint 5 para pranchas fatiadas e otimizadas de carregamento rápido no GitLab (ver também `FB09`). | Pasta `assets/computacao/` e Figuras `11`, `11a`, `11b`, `11c (Partes A e B)` e `11d (Partes A e B)` nas seções `3.3.5`, `3.3.6` e `3.3.7`. |
| **FB06** | **Sprint 3**<br>*(Arq. Solução)* | Tornar mais explícito o que a arquitetura prevê, o que o protótipo implementou e o que os testes realmente comprovaram. | Construídas matrizes estruturadas separando **Previsto × Implementado × Comprovado em testes × Pendências explícitas**, alinhadas à RTM (Tabela 9), distinguindo testes de bancada/unidade de validações ainda pendentes em campo ou janelas longas (24 h e 30 dias). | Seções `3.3.4` (Tabela 9), `3.3.5` (Quadros 9 e 10) e `3.3.7.5` (**Tabela 11a**). |
| **FB07** | **Sprint 4**<br>*(Arq. Protótipo)* | Falta de setas diretas entre os blocos correspondentes no diagrama documental (`sensores → ESP32 → broker → backend → banco/dashboard` e retorno de comandos ao `ESP32`), apoiando-se apenas em faixas textuais. | A **Figura 11c (Parte B)** foi redesenhada com **conectores diretos entre todos os blocos do fluxo ponta a ponta** (`Sensores` → `ESP32` → `EMQX Cloud` → `Backend Render` ↔ `Supabase`, `Render` ↔ `Vercel PWA` ↔ `Navegador`, `Render` ↔ `Serviços Externos` e caminho explícito de retorno de comandos `Render → EMQX → ESP32`), e a **Figura 11d (Parte B)** também passou a exibir **setas diretas dos canais `C2`, `C3`, `C4` e `comando`** conectando os Nós 1 a 5, tornando os fluxos rastreáveis visualmente sem depender da explicação oral. | Seção `3.3.7.1` — **Figura 11c (Parte B)** ([`arquitetura-refinada-solucao-parte-b.png`](../assets/computacao/arquitetura-refinada-solucao-parte-b.png)) e seção `3.3.7.2` — **Figura 11d (Parte B)** ([`arquitetura-refinada-rm-odp-parte-b.png`](../assets/computacao/arquitetura-refinada-rm-odp-parte-b.png)). |
| **FB08** | **Sprint 4**<br>*(Arq. Protótipo)* | Necessidade de unificar a legenda da imagem e do vídeo com estilo de linha consistente, sem reutilizar a linha tracejada com outro significado para comandos. | Estabelecida **legenda única e não ambígua** aplicada integralmente nas **Figuras 11c (Parte B) e 11d (Parte B)** e adotada como padrão visual único das figuras de arquitetura da documentação: **linha contínua preta** = ligação cabeada (`Sensores ↔ ESP32` / Canal `C1`); **linha tracejada azul** = enlace sem fio / mensageria `MQTT/TLS :8883 (QoS 1)`; **linha contínua azul** = rede IP cifrada em nuvem (`HTTPS :443` e `SSE`); e **seta direcional vermelha explicitamente rotulada `"comando"`** = comandos passivos locais (`led_alerta`, `buzzer`, `sync`), sem qualquer reutilização da linha tracejada. | Legenda unificada nas **Figuras 11c (Parte B)** e **11d (Parte B)** ([`arquitetura-refinada-solucao-parte-b.png`](../assets/computacao/arquitetura-refinada-solucao-parte-b.png), [`arquitetura-refinada-rm-odp-parte-b.png`](../assets/computacao/arquitetura-refinada-rm-odp-parte-b.png)), seções `3.3.7.1` e `3.3.7.2`. |
| **FB09** | **Sprint 4**<br>*(Arq. Protótipo)* | Figura documental não renderizava adequadamente por excesso de peso (`> 1 MB`) e dificuldade de leitura em escala normal sem ampliação/download (cobrança de fundamentos de formatos e compressão de imagem). | Aplicados critérios técnicos de formato e compressão adequados a diagramas vetoriais com texto: preservação do formato **PNG** (evitando artefatos de compressão com perdas do JPEG em fontes pequenas), **fatiamento dos diagramas refinados em pranchas proporcionais (`Partes A e B`, 1800 px)** com tipografia ampliada para leitura em escala normal no GitLab e **otimização para paleta indexada de 8 bits** em todos os 7 diagramas de `assets/computacao/`, reduzindo o tamanho entre **56% e 69%** sem perda visual de nitidez (`rm-odp-parte-a`: `103,6 KB`; `rm-odp-parte-b`: `128,0 KB`; `solucao-parte-b`: `143,6 KB`; `solucao-parte-a`: `251,8 KB`; `rm-odp-visoes`: `328,2 KB`; `arquitetura-prototipo`: `474,8 KB`; `arquitetura-solucao`: `488,1 KB`). | Arquivos otimizados em `assets/computacao/*.png` e verificação de exibição em escala normal nas seções `3.3.5`, `3.3.6` e `3.3.7`. |
| **FB10** | **Sprint 4**<br>*(Arq. Protótipo)* | Revisão do status do [**RNF02**](#rnf02): demonstrar apenas `p95 ≤ 5 s` em 30 disparos não basta para marcar todo o requisito como comprovado sem demonstrar o limite máximo de `10 s` e a priorização *Tier 1* em disparos simultâneos. | Revisto o enquadramento do [**RNF02**](#rnf02) na seção `3.3.7` (Quadro 10e e Tabela 11a) para decompor explicitamente os **três critérios obrigatórios** — (1) `p95 ≤ 5 s` em 30 disparos, (2) máximo `≤ 10 s` sem violações e (3) 100% de priorização *Tier 1* em 10 disparos simultâneos — e classificá-lo com rigor como **Parcial (unidade e bancada)**: entrega `≤ 10 s` evidenciada em vídeo no [CS02](#cs02), priorização *Crítico → HVAC (RN03) → Tier 1 (RNF02)* comprovada em `central.test.js`, registrando como pendência explícita a repetição confirmatória em nuvem `Render → Vercel` com planilha/registro completo das 30 latências e dos 10 pares simultâneos. | Seções `3.3.3` (Tabela 8 — [**RNF02**](#rnf02)), `3.3.7.4` (Quadro 10e), `3.3.7.5` (Tabela 11a), `3.4.4.3` ([CS02](#cs02)) e [`central.test.js`](../src/backend/tests/central.test.js). |
| **FB11** | **Sprint 4**<br>*(Arq. Protótipo)* | Para o [**RF06**](#rf06), assegurar que a evidência indicada como comprovada cubra o requisito completo — incluindo **retenção para auditoria** e **exclusão de dados inválidos dos cálculos** —, e não apenas `STATUS_SENSOR_FAULT` e limites físicos. | Explicitação verificável dos **quatro pilares completos** do [**RF06**](#rf06) / [**RN08**](#rn08) na seção `3.3.7`: **(1) marcação na borda** (`STATUS_SENSOR_FAULT` em [CT31](#ct31), [CT32](#ct32), [CT51](#ct51)–[CT53](#ct53) e [CS04](#cs04)); **(2) validação de esquema e limites físicos no backend** (`LIMITES_FISICOS` e `asset_thresholds` em `modelos.test.js`, `central.test.js`, `ingestao.test.js`); **(3) retenção bruta para auditoria sem disparo de alerta** (`ingestao.test.js`, `diagnosticoMedicao` em `telemetriaRepo.test.js` e [CS04](#cs04)); e **(4) exclusão compulsória dos cálculos de médias, consumo e fechamento D-1** (`ultimoValorAte`/`primeiroValorDesde` filtrando `STATUS_NORMAL` e ignorando `hora_origem = 'recepcao'` em `telemetriaRepo.test.js`, além de `fechamento.test.js`, `visaoGeral.test.js`, `comparacao.test.js` e `hidrometroLuz.test.js`), mantendo transparentes as pendências de 30 dias contínuos ([**RNF01**](#rnf01)) e da validação em campo do aviso de hidrômetro sem pulsos (limitação do [CT36](#ct36)). | Seções `3.3.5` (*Comprovação do RF06*), `3.3.7.4`–`3.3.7.5` (Quadro 10d e Tabela 11a), [CS04](#cs04) e testes [`ingestao.test.js`](../src/backend/tests/ingestao.test.js), [`telemetriaRepo.test.js`](../src/backend/tests/telemetriaRepo.test.js), [`fechamento.test.js`](../src/backend/tests/fechamento.test.js), [`central.test.js`](../src/backend/tests/central.test.js) e [`hidrometroLuz.test.js`](../src/backend/tests/hidrometroLuz.test.js). |
| **FB12** | **Orientação Técnica**<br>*(RM-ODP)* | Clareza terminológica e separação rigorosa entre as cinco visões do **RM-ODP** (sem misturar conceitos empresariais, informacionais, computacionais, de engenharia e tecnológicos). | Consolidado o **Quadro 10b** e a **Figura 11d (Partes A e B)** respeitando estritamente a terminologia da **ISO/IEC 10746-3**: comunidade/papéis/obrigações/proibições (Empresarial); esquemas invariantes/estáticos/dinâmicos (Informação); `OC1`–`OC8` e interfaces tipadas *Fluxo*/*Sinal*/*Operacional* (Computacional); `Nó 1`–`Nó 5`, cápsulas/BEOs, canais `C1`–`C4` e transparências (Engenharia); artefatos concretos e os 4 pontos de conformidade (Tecnológica). | Seções `2.2`–`2.3`, `3.3.5` (Quadros 4–6) e `3.3.7.2` (**Figura 11d** e **Quadro 10b**). |
| **FB13** | **Orientação Técnica**<br>*(ISO/IEC 25010)* | Vínculo correto do [**RNF04**](#rnf04) (Usabilidade) à camada de interface e operação local, e não à modelagem de banco de dados. | Corrigida a atribuição no **Quadro 10e**, associando o [**RNF04**](#rnf04) exclusivamente à **Interface PWA (`Nó 5`)** (responsiva `≥ 360 px`, bilíngue, fila leve acionável de luvas para o Técnico, painéis segregados e Luna) e à **Interface Local (`Nó 1`)** (LCD 16×2, 5 LEDs, buzzer `BZ1` e botão com filtro RC). | Seção `3.3.7.4` (**Quadro 10e** — linha [**RNF04**](#rnf04)) e seção `3.3.3.1`. |
| **FB14** | **Orientação Técnica**<br>*(Escala JLL)* | Parametrização *multi-tenant* para escala multi-edifício na JLL sem reescrever esquema de banco nem recompilar firmware. | Delimitada a transição do protótipo de bancada para a arquitetura alvo de produção no **Quadro 10c** e na **Figura 11d (Parte B)**: hierarquia normalizada `locations → assets → devices → asset_thresholds` (`UNIQUE NULLS NOT DISTINCT`), tópicos `jll/{propriedade}/{ativo}/#` com ACL individual e assinatura dos tópicos `jll/+/+/<tópico>` no backend Docker persistente (`render.yaml`, `docker-compose.yml`, `vercel.json`). | Seções `3.3.7.3` (**Quadro 10c**), `3.3.7.2` (**Figura 11d — Parte B**), [`schema.sql`](../database/schema.sql), [`docker-compose.yml`](../docker-compose.yml) e [`render.yaml`](../render.yaml). |

<div align="center">
<sup>Fonte: elaborado pelos autores (2026).</sup>
</div>

&nbsp;&nbsp;&nbsp;&nbsp;**Síntese da conferência cruzada (seções 2, 3.3.1–3.3.7 e 3.4):** todos os blocos das Figuras 11c e 11d correspondem diretamente aos componentes da Tabela 11 (seção 3.3.6), ao manual técnico ([manual-de-instrucoes.md](manual-de-instrucoes.md)), aos contratos do banco ([`schema.sql`](../database/schema.sql) e [`fechamento-diario.sql`](../database/fechamento-diario.sql)) e aos serviços implementados em `src/`, atualmente validados pela suíte automatizada de backend (`src/backend/tests/`, com **227 testes** — evoluída a partir dos 214 da Sprint 4 com a cobertura adicional de sugestões e período de referência da Luna, contador regressivo da janela de 30 min e validações de sincronização/comando), pelos **179 testes em 9 arquivos do frontend** (`src/frontend/**/*.test.ts*`, incluindo acessibilidade e contraste), pelas **35 conferências SQL/PGlite** (`database/testes/`), pelos testes de bancada e complementares ([CT26](#ct26)–[CT58](#ct58)) e pelos seis cenários integrados ([CS01](#cs01)–[CS06](#cs06)). As pendências abertas para validação final em nuvem e piloto em campo (seções 3.4.5 e 4) permanecem explicitadas na Tabela 11a sem omissões.

---


## 3.4. Resultados

### 3.4.1. Protótipo Inicial do Projeto usando o Simulador Wokwi

**Link do protótipo no Wokwi:** [https://wokwi.com/projects/478420812394755073](https://wokwi.com/projects/478420812394755073)

&nbsp;&nbsp;&nbsp;&nbsp;Antes da construção do circuito no simulador, a equipe definiu o cenário de uso, as entradas, as saídas, os estados e as regras de comportamento do protótipo. Essa definição orienta a implementação do firmware e serve de base para os casos de teste. Por usar componentes simples (botões, LEDs, um potenciômetro e um display), o protótipo representa uma fatia reduzida do MVP descrito nas seções 3.3.1 e 3.3.2, preservando a lógica de negócio e simplificando apenas a aquisição dos sinais. Ao longo da seção, as entradas são identificadas pelo prefixo **E**, as saídas pelo prefixo **S** e as regras do protótipo pelo prefixo **RP** (Regra do Protótipo).

#### 3.4.1.1. Cenário de Uso

&nbsp;&nbsp;&nbsp;&nbsp;O protótipo simula um **circuito IoT instalado em um edifício corporativo gerenciado pela JLL**, montado com um ESP32 DevKitC V4 (o mesmo tipo de microcontrolador previsto para os nós IoT reais) e responsável por monitorar dois pontos que cobrem os dois eixos do MVP:

- **Manutenção: equipamento de ar-condicionado central (HVAC-01):** representa a máquina que resfria o prédio (*chiller*) ou a unidade que distribui o ar frio nos andares (*fan coil*), com sensores que medem vibração e temperatura. Por ser um equipamento essencial para o funcionamento do prédio, ele tem prioridade máxima de monitoramento (RN03).
- **Consumo de água: hidrômetro do prédio (AGUA-01):** representa o medidor instalado na entrada de água do edifício, que envia um sinal (pulso) a cada 10 litros consumidos. Com isso, é possível acompanhar o consumo e identificar gastos altos ou vazamentos.

&nbsp;&nbsp;&nbsp;&nbsp;No dispositivo real, esses sensores enviariam leituras a um gateway. No Wokwi, **os botões simulam os eventos dos sensores e as ações do técnico**, **os LEDs e o display representam a sinalização local de status do ativo** e o **Serial Monitor representa as notificações e o histórico de eventos** que seriam enviados à plataforma. Nas notificações, o gestor corresponde ao perfil Coordenador de *Facilities* e o time de sustentabilidade, ao perfil Consultor de Sustentabilidade (seção 3.2.1).

&nbsp;&nbsp;&nbsp;&nbsp;Com isso, o protótipo cobre o monitoramento em tempo real do estado dos ativos (RF07), a detecção de anomalias com notificação (RF08), o isolamento de falhas de sensoriamento (RF06), a coleta de consumo de utilidades (RF04), a base para normalização e comparação entre propriedades (RF12) e o histórico exportável em formato CSV (RF13).

#### 3.4.1.2. Entradas

&nbsp;&nbsp;&nbsp;&nbsp;As entradas representam o que, no prédio real, seria detectado por um sensor ou feito pelo técnico. Os cinco botões e o potenciômetro de carga do protótipo estão descritos na Tabela 12.

<div align="center">
<sub>Tabela 12 – Entradas do protótipo</sub>
</div>

| ID | Componente | Pino | O que representa | Como funciona |
|:---:|:---|:---:|:---|:---|
| **E01** | Botão Vibração | 13 | O sensor do HVAC detectou vibração acima do normal | 1º toque liga o problema, 2º toque indica que voltou ao normal |
| **E02** | Botão Temperatura | 14 | O sensor do HVAC detectou temperatura acima do normal | Igual ao E01 |
| **E03** | Botão Reconhecer | 27 | O técnico confirma que viu o alerta e vai atendê-lo | Cada toque é uma confirmação |
| **E04** | Botão Falha de sensor | 26 | O sistema perdeu a comunicação com os sensores (vale para o HVAC e para a água) | 1º toque corta a comunicação, 2º toque restabelece |
| **E05** | Botão Pulso de água | 4 | O hidrômetro registrou a passagem de 10 litros | Cada toque soma 10 litros ao consumo |
| **E06** | Potenciômetro de carga | 34 | O percentual de uso do HVAC, de 0 a 100% | Girar ajusta a carga. Ela não muda a situação do HVAC, mas fica registrada no histórico para relacionar os alertas ao nível de uso |

<div align="center">
<sup>Fonte: elaborado pelos autores (2026).</sup>
</div>

#### 3.4.1.3. Saídas

&nbsp;&nbsp;&nbsp;&nbsp;As saídas mostram ao técnico, no próprio local, a situação do equipamento e do consumo de água, e registram os avisos que seriam enviados à plataforma. Os LEDs, o display e o Serial Monitor estão descritos na Tabela 13.

<div align="center">
<sub>Tabela 13 – Saídas do protótipo</sub>
</div>

| ID | Componente | Pino | O que indica |
|:---:|:---|:---:|:---|
| **S01** | LED verde | 25 | Equipamento funcionando normalmente |
| **S02** | LED amarelo | 33 | Aceso: um problema detectado. Piscando devagar: alerta já em atendimento |
| **S03** | LED vermelho | 32 | Aceso: situação crítica. Piscando rápido: falha de sensor. Piscando devagar: situação crítica já em atendimento |
| **S04** | LED azul | 23 | Piscando: o sistema está se comunicando normalmente. Apagado: sem comunicação |
| **S05** | Serial Monitor | Não se aplica | Avisos enviados a cada pessoa e histórico de eventos, em um formato que pode ser aberto como planilha |
| **S06** | LED de água (branco) | 19 | Pisca a cada pulso de água recebido. Aceso: consumo alto. Piscando rápido: suspeita de vazamento |
| **S07** | Display LCD 16×2 | 21 e 22 | 1ª linha: situação do HVAC-01 e carga. 2ª linha: consumo do período e WUI. Permite consultar o status sem o Serial Monitor. Durante uma falha de sensor, mostra "SEM LEITURA" |

<div align="center">
<sup>Fonte: elaborado pelos autores (2026).</sup>
</div>

#### 3.4.1.4. Estados do Sistema

&nbsp;&nbsp;&nbsp;&nbsp;O sistema acompanha o HVAC e o consumo de água de forma independente: um problema em um não altera o outro. A única exceção é a falha de sensor (E04), que afeta os dois.

&nbsp;&nbsp;&nbsp;&nbsp;As situações possíveis do HVAC-01 estão descritas na Tabela 14. Quando duas acontecem ao mesmo tempo, vale a mais grave, nesta ordem: falha de sensor, crítico, alerta ou em atendimento, normal.

<div align="center">
<sub>Tabela 14 – Situações do HVAC-01</sub>
</div>

| Situação | Quando acontece | Sinalização | Quem é avisado | Para onde pode ir |
|:---|:---|:---|:---|:---|
| **Normal** | Nenhum problema e sensores comunicando | Verde aceso, azul piscando | Ninguém | Alerta, crítico ou falha de sensor |
| **Alerta** | Um problema detectado (vibração ou temperatura), ainda não confirmado pelo técnico | Amarelo aceso, azul piscando | Técnico | Normal, em atendimento, crítico ou falha de sensor |
| **Em atendimento** | O técnico confirmou que viu o alerta | Amarelo (ou vermelho, se a situação era crítica) piscando devagar, azul piscando | Fica registrado no histórico | Normal, crítico ou falha de sensor |
| **Crítico** | Dois problemas ao mesmo tempo, ou um alerta sem confirmação por 15 segundos | Vermelho aceso, azul piscando | Técnico e gestor | Em atendimento, alerta (se um dos dois problemas for resolvido antes do prazo de 15 segundos), normal ou falha de sensor |
| **Falha de sensor** | Comunicação com os sensores perdida | Vermelho piscando rápido, azul apagado, display com "SEM LEITURA" | Técnico | A situação é reavaliada quando a comunicação volta |

<div align="center">
<sup>Fonte: elaborado pelos autores (2026).</sup>
</div>

&nbsp;&nbsp;&nbsp;&nbsp;As situações do medidor AGUA-01 estão descritas na Tabela 15. O consumo é avaliado a cada 10 segundos e, se houver duas situações, vale a mais grave, nesta ordem: sem leitura, suspeita de vazamento, consumo alto, consumo normal.

<div align="center">
<sub>Tabela 15 – Situações do medidor AGUA-01</sub>
</div>

| Situação | Quando acontece | LED de água | Quem é avisado | Para onde pode ir |
|:---|:---|:---|:---|:---|
| **Consumo normal** | Consumo dentro do esperado | Pisca a cada pulso | Ninguém | Consumo alto, suspeita de vazamento ou sem leitura |
| **Consumo alto** | 50 litros ou mais (5 pulsos) em 10 segundos | Aceso | Técnico e time de sustentabilidade | Consumo normal, suspeita de vazamento ou sem leitura |
| **Suspeita de vazamento** | Consumo em três períodos seguidos de 10 segundos, sem nunca zerar | Piscando rápido | Técnico e gestor | Consumo normal ou sem leitura |
| **Sem leitura** | Comunicação com os sensores perdida (E04) | Apagado | Técnico | Consumo normal, quando a comunicação voltar |

<div align="center">
<sup>Fonte: elaborado pelos autores (2026).</sup>
</div>

#### 3.4.1.5. Regras do Protótipo

&nbsp;&nbsp;&nbsp;&nbsp;As regras definem o que o sistema faz entre a leitura das entradas e o acionamento das saídas, e indicam quando cada mudança de situação acontece. Cada regra está ligada ao requisito funcional (RF) ou à regra de negócio (RN) da JLL que representa, conforme descrito na Tabela 16.

<div align="center">
<sub>Tabela 16 – Regras do protótipo</sub>
</div>

| ID | Regra | Rastreabilidade |
|:---:|:---|:---:|
| <a id="rp01"></a>**RP01** | Um problema no HVAC (vibração ou temperatura) coloca o equipamento em alerta e avisa o técnico. | [**RF07**](#rf07), [**RF08**](#rf08) |
| <a id="rp02"></a>**RP02** | Dois problemas ao mesmo tempo colocam o equipamento em situação crítica e avisam o técnico e o gestor. | [**RF07**](#rf07), [**RF08**](#rf08), [**RN03**](#rn03) |
| <a id="rp03"></a>**RP03** | Se o técnico não confirmar um alerta em 15 segundos, a situação passa a crítica e o gestor é avisado. O prazo representa, de forma reduzida, o tempo de atendimento previsto em contrato (30 minutos no RF08). | [**RF08**](#rf08) |
| <a id="rp04"></a>**RP04** | Quando o técnico confirma o alerta (E03), o aviso ao gestor é cancelado, a situação passa a "em atendimento" e o tempo de resposta fica registrado. | [**RF08**](#rf08) |
| <a id="rp05"></a>**RP05** | Quando todos os problemas são resolvidos, o equipamento volta ao normal e o sistema registra quanto tempo o problema durou, o que permite calcular o tempo médio de reparo. | [**RF07**](#rf07), [**RF09**](#rf09) |
| <a id="rp06"></a>**RP06** | Durante uma falha de sensor, os botões de vibração e temperatura são ignorados, e o sistema registra que essas leituras foram descartadas. | [**RF06**](#rf06), [**RN08**](#rn08) |
| <a id="rp07"></a>**RP07** | Quando a comunicação volta, o sistema reavalia a situação com base nos problemas que continuam ativos, sem voltar direto ao normal. | [**RF07**](#rf07), [**RN07**](#rn07) |
| <a id="rp08"></a>**RP08** | Se o técnico confirmar sem haver nenhum alerta, nada muda, e o sistema registra que não havia evento ativo. | [**RF08**](#rf08) |
| <a id="rp09"></a>**RP09** | Toques muito rápidos ou acidentais são ignorados, e segurar o botão pressionado conta como um único toque, evitando leituras falsas. | [**RF06**](#rf06) |
| <a id="rp10"></a>**RP10** | Cada pulso de água soma 10 litros ao consumo total. A cada 10 segundos, o sistema registra o consumo do período e o total acumulado. | [**RF04**](#rf04), [**RF13**](#rf13) |
| <a id="rp11"></a>**RP11** | Consumo de 50 litros ou mais em 10 segundos é considerado alto, e o técnico e o time de sustentabilidade são avisados. | [**RF08**](#rf08) |
| <a id="rp12"></a>**RP12** | Se o consumo não zera por três períodos seguidos, há suspeita de vazamento, e o técnico e o gestor são avisados. Em um prédio sem vazamento, sempre há momentos sem consumo. | [**RF08**](#rf08), [**RN06**](#rn06) |
| <a id="rp13"></a>**RP13** | A cada 10 segundos, o sistema calcula o consumo de água por metro quadrado (WUI), dividindo o total de litros pela área do prédio (2.000 m², valor fictício). Esse indicador permite comparar prédios de tamanhos diferentes. | [**RF12**](#rf12), [**RN05**](#rn05) |
| <a id="rp14"></a>**RP14** | Durante uma falha de sensor, os pulsos de água são ignorados e não entram no consumo, e o sistema registra que foram descartados. | [**RF06**](#rf06), [**RN08**](#rn08) |

<div align="center">
<sup>Fonte: elaborado pelos autores (2026).</sup>
</div>

#### 3.4.1.6. Relação entre Entrada, Processamento e Saída

&nbsp;&nbsp;&nbsp;&nbsp;Para verificar o funcionamento do protótipo, cada ação nas entradas foi relacionada à regra aplicada e ao resultado esperado nas saídas. Essas situações, que servem de base para os casos de teste, estão descritas na Tabela 17.

<div align="center">
<sub>Tabela 17 – Relação entre entrada, processamento e saída</sub>
</div>

| O que é feito | Regra aplicada | Resultado esperado |
|:---|:---:|:---|
| Ligar o sistema | Autoteste | Todos os LEDs acendem por 1 segundo, depois, verde aceso e azul piscando |
| Apertar Vibração com tudo normal | RP01 | Amarelo aceso, o técnico é avisado |
| Apertar Vibração e depois Temperatura | RP02 | Vermelho aceso, o técnico e o gestor são avisados |
| Apertar Vibração e esperar 15 segundos | RP03 | Vermelho aceso, o gestor é avisado de que o alerta não foi atendido |
| Apertar Vibração e depois Reconhecer | RP04 | Amarelo piscando devagar, o tempo de resposta do técnico é registrado |
| Apertar Vibração de novo, já em atendimento | RP05 | Verde aceso, a duração do problema é registrada |
| Apertar Falha de sensor durante um alerta | RP06 | Vermelho piscando rápido, azul e LED de água apagados, e o display mostra "SEM LEITURA" |
| Apertar Temperatura durante a falha de sensor | RP06 | Nenhum LED muda, a leitura é registrada como descartada |
| Restabelecer a comunicação com um problema ainda ativo | RP07 | Volta para alerta (ou crítico, se já passaram 15 segundos sem confirmação), e não para normal |
| Apertar Reconhecer com tudo normal | RP08 | Nada muda, o sistema registra que não havia evento ativo |
| Apertar Pulso de água 3 vezes, com calma | RP10 | LED de água pisca 3 vezes, 30 litros são registrados e o consumo segue normal |
| Apertar Pulso de água 6 vezes rapidamente | RP11 | LED de água aceso, o técnico e o time de sustentabilidade são avisados de consumo alto |
| Apertar Pulso de água uma vez a cada 10 segundos, por 30 segundos | RP12 | LED de água piscando rápido, o técnico e o gestor são avisados de suspeita de vazamento |
| Fim de cada período de 10 segundos | RP13 | Registro do consumo do período, do total e do consumo por m², com o display atualizado |
| Apertar Pulso de água durante a falha de sensor | RP14 | O consumo total não muda, os pulsos são registrados como descartados |
| Girar o potenciômetro de carga | Leitura da carga | Display mostra a nova carga e o valor passa a constar no histórico, sem mudar a situação do HVAC |

<div align="center">
<sup>Fonte: elaborado pelos autores (2026).</sup>
</div>

#### 3.4.1.7. Circuito no Wokwi

&nbsp;&nbsp;&nbsp;&nbsp;O circuito montado no simulador está apresentado na Figura 12. Os cinco botões (E01 a E05) ficam na parte de baixo da protoboard e os cinco LEDs (S01 a S04 e S06) na parte de cima, cada um com um resistor de 330 Ω. O potenciômetro de carga (E06) e o display LCD (S07) ficam ligados diretamente ao ESP32, e todos os componentes compartilham o mesmo terra (GND).

<div align="center">
<sub>Figura 12 – Circuito do protótipo HVAC-01 + AGUA-01 no Wokwi</sub><br>
<img src="../assets/computacao/prototipo-wokwi/circuito-wokwi-hvac01-agua01.png" alt="Circuito do protótipo inicial HVAC-01 e AGUA-01 montado no simulador Wokwi" width="100%"><br>
<sup>Fonte: elaborado pelos autores (2026).</sup>
</div>

#### 3.4.1.8. Arquitetura Inicial do Código

&nbsp;&nbsp;&nbsp;&nbsp;Nesta etapa foi construída a estrutura base do código, que organiza as entradas e saídas do protótipo e serve de ponto de partida para as regras descritas na seção 3.4.1.5. O código já identifica cada botão pressionado e registra o evento no Serial Monitor, faz o autoteste dos LEDs ao ligar e mantém o LED azul piscando para indicar que o sistema está em funcionamento. A versão atual do código, que já inclui o comportamento funcional descrito na seção 3.4.1.9, está disponível em [src/firmware/prototipo-wokwi/prototipo-wokwi.ino](../src/firmware/prototipo-wokwi/prototipo-wokwi.ino), junto com o circuito (`diagram.json`) e a lista de bibliotecas (`libraries.txt`) exportados do Wokwi.

&nbsp;&nbsp;&nbsp;&nbsp;O código foi dividido em duas classes, `Botao` e `Led`, que representam os componentes físicos do protótipo e são usadas em `setup()` e `loop()`, e em quatro funções auxiliares, cada uma com uma responsabilidade específica: `registrar()` escreve as mensagens no Serial Monitor, `autoteste()` acende todos os LEDs por 1 segundo ao ligar, `lerEntradas()` verifica quais botões foram pressionados e `indicarFuncionamento()` faz o LED azul piscar sem travar a leitura dos botões. Os nomes seguem os mesmos identificadores usados nesta seção, como `PINO_E01_VIBRACAO` e `PINO_S04_AZUL`, e estão em português, como no restante do projeto. O resultado da execução no simulador está apresentado na Figura 13.

<div align="center">
<sub>Figura 13 – Execução da arquitetura inicial do código no Wokwi</sub><br>
<img src="../assets/computacao/prototipo-wokwi/arquitetura-inicial.png" alt="Execução da arquitetura inicial do código do protótipo no simulador Wokwi" width="100%"><br>
<sup>Fonte: elaborado pelos autores (2026).</sup>
</div>

#### 3.4.1.9. Comportamento Funcional

&nbsp;&nbsp;&nbsp;&nbsp;Nesta etapa, o código passou a aplicar as situações e regras definidas nas seções 3.4.1.4 e 3.4.1.5. Para isso, foram criadas duas novas classes, uma para cada equipamento monitorado: `MonitorHVAC`, que decide a situação do HVAC-01, controla o prazo de 15 segundos para o técnico confirmar e calcula o tempo médio de reparo, e `MedidorAgua`, que soma os pulsos, fecha um período a cada 10 segundos, identifica consumo alto e suspeita de vazamento e calcula o WUI. A classe `Botao` passou a ignorar toques instáveis ou com menos de 30 milissegundos, a classe `Led` passou a funcionar por modos (apagado, aceso, piscando devagar e piscando rápido), e novas funções passaram a ler a carga do potenciômetro, atualizar os LEDs e atualizar o display. A cada repetição do `loop()`, o sistema lê os botões, verifica os prazos, atualiza os LEDs e o display e registra no Serial Monitor cada mudança de situação, indicando quem deve ser avisado e a situação atual dos dois equipamentos.

&nbsp;&nbsp;&nbsp;&nbsp;A Figura 14 mostra o sistema durante uma falha de sensor, com o display indicando "SEM LEITURA" e o pulso de água sendo descartado.

<div align="center">
<sub>Figura 14 – Comportamento do protótipo durante uma falha de sensor no Wokwi</sub><br>
<img src="../assets/computacao/prototipo-wokwi/comportamento-funcional.png" alt="Comportamento funcional do protótipo no Wokwi durante simulação de falha de sensor" width="100%"><br>
<sup>Fonte: elaborado pelos autores (2026).</sup>
</div>

#### 3.4.1.10. Casos de Teste

&nbsp;&nbsp;&nbsp;&nbsp;Os casos de teste verificam no Wokwi as situações e regras descritas nas seções anteriores, cobrindo a inicialização, cada botão e cada sinalização dos LEDs e do display. Eles são classificados em **sucesso** (funcionamento esperado), **limite** (prazos, quantidades e botões segurados, repetidos ou acionados juntos) e **falha** (ações inválidas, perda de comunicação e recuperação). Cada caso parte do sistema recém-ligado, exceto quando indica outro caso como ponto de partida, e está descrito nos blocos a seguir.

<a id="ct01"></a>
<details>
<summary><strong>CT01 - WOKWI - Sistema ligado no início do expediente | Aprovado</strong></summary>

| Campo | Descrição |
|---|---|
| **ID** | CT01 - WOKWI |
| **Descrição** | Sistema ligado no início do expediente |
| **Procedimento de teste** | Iniciar a simulação sem tocar nos botões |
| **Pós-condição / Resultado esperado** | - Todos os LEDs acendem por 1 s, depois verde aceso, azul piscando e display com NORMAL<br>**Critério de aprovação:** Nenhum LED falha no autoteste e o sistema termina em Normal |
| **Resultado obtido** | Executado no Wokwi e aprovado. |
| **Status** | Aprovado |
| **Observações** | Tipo: Sucesso. Entrada: Nenhuma. |

</details>

<a id="ct02"></a>
<details>
<summary><strong>CT02 - WOKWI - <i>Chiller</i> começa a vibrar acima do normal | Aprovado</strong></summary>

| Campo | Descrição |
|---|---|
| **ID** | CT02 - WOKWI |
| **Descrição** | *Chiller* começa a vibrar acima do normal |
| **Procedimento de teste** | Apertar E01 uma vez |
| **Pós-condição / Resultado esperado** | - Amarelo aceso, display com ALERTA e aviso ao técnico no Serial<br>**Critério de aprovação:** Apenas o amarelo do semáforo aceso e um único aviso ao técnico |
| **Resultado obtido** | Executado no Wokwi e aprovado. |
| **Status** | Aprovado |
| **Observações** | Tipo: Sucesso. Entrada: E01. |

</details>

<a id="ct03"></a>
<details>
<summary><strong>CT03 - WOKWI - Técnico assume o atendimento | Aprovado</strong></summary>

| Campo | Descrição |
|---|---|
| **ID** | CT03 - WOKWI |
| **Descrição** | Técnico assume o atendimento |
| **Procedimento de teste** | A partir do CT02, apertar E03 antes de 15 s |
| **Pós-condição / Resultado esperado** | - Amarelo piscando devagar, tempo de resposta registrado e aviso ao gestor cancelado<br>**Critério de aprovação:** Gestor não é avisado e o tempo de resposta aparece no Serial |
| **Resultado obtido** | Executado no Wokwi e aprovado. |
| **Status** | Aprovado |
| **Observações** | Tipo: Sucesso. Entrada: E03. |

</details>

<a id="ct04"></a>
<details>
<summary><strong>CT04 - WOKWI - Equipamento reparado | Aprovado</strong></summary>

| Campo | Descrição |
|---|---|
| **ID** | CT04 - WOKWI |
| **Descrição** | Equipamento reparado |
| **Procedimento de teste** | A partir do CT03, apertar E01 novamente |
| **Pós-condição / Resultado esperado** | - Verde aceso, duração da ocorrência e tempo médio de reparo registrados<br>**Critério de aprovação:** Sistema volta a Normal e a duração é registrada |
| **Resultado obtido** | Executado no Wokwi e aprovado. |
| **Status** | Aprovado |
| **Observações** | Tipo: Sucesso. Entrada: E01. |

</details>

<a id="ct05"></a>
<details>
<summary><strong>CT05 - WOKWI - Vibração e temperatura altas no mesmo equipamento | Aprovado</strong></summary>

| Campo | Descrição |
|---|---|
| **ID** | CT05 - WOKWI |
| **Descrição** | Vibração e temperatura altas no mesmo equipamento |
| **Procedimento de teste** | Apertar E01 e, em seguida, E02 |
| **Pós-condição / Resultado esperado** | - Vermelho aceso e aviso ao técnico e ao gestor<br>**Critério de aprovação:** Amarelo apaga e apenas o vermelho fica aceso |
| **Resultado obtido** | Executado no Wokwi e aprovado. |
| **Status** | Aprovado |
| **Observações** | Tipo: Sucesso. Entrada: E01 e E02. |

</details>

<a id="ct06"></a>
<details>
<summary><strong>CT06 - WOKWI - Técnico assume uma situação crítica | Aprovado</strong></summary>

| Campo | Descrição |
|---|---|
| **ID** | CT06 - WOKWI |
| **Descrição** | Técnico assume uma situação crítica |
| **Procedimento de teste** | A partir do CT05, apertar E03 |
| **Pós-condição / Resultado esperado** | - Vermelho piscando devagar e gestor avisado de que o técnico assumiu<br>**Critério de aprovação:** Vermelho deixa de ficar aceso fixo e passa a piscar devagar |
| **Resultado obtido** | Executado no Wokwi e aprovado. |
| **Status** | Aprovado |
| **Observações** | Tipo: Sucesso. Entrada: E03. |

</details>

<a id="ct07"></a>
<details>
<summary><strong>CT07 - WOKWI - Técnico não responde dentro do prazo | Aprovado</strong></summary>

| Campo | Descrição |
|---|---|
| **ID** | CT07 - WOKWI |
| **Descrição** | Técnico não responde dentro do prazo |
| **Procedimento de teste** | Apertar E01 e aguardar 15 s sem apertar E03 |
| **Pós-condição / Resultado esperado** | - Aos 15 s, vermelho aceso, prazo expirado e aviso ao gestor<br>**Critério de aprovação:** Amarelo permanece até 14 s e a mudança ocorre aos 15 s |
| **Resultado obtido** | Executado no Wokwi e aprovado. |
| **Status** | Aprovado |
| **Observações** | Tipo: Limite. Entrada: E01. |

</details>

<a id="ct08"></a>
<details>
<summary><strong>CT08 - WOKWI - Botão mantido pressionado | Aprovado</strong></summary>

| Campo | Descrição |
|---|---|
| **ID** | CT08 - WOKWI |
| **Descrição** | Botão mantido pressionado |
| **Procedimento de teste** | Segurar E01 por 3 s e soltar |
| **Pós-condição / Resultado esperado** | - Um único registro de problema detectado e amarelo aceso<br>**Critério de aprovação:** Soltar o botão não desfaz o alerta nem gera novo registro |
| **Resultado obtido** | Executado no Wokwi e aprovado. |
| **Status** | Aprovado |
| **Observações** | Tipo: Limite. Entrada: E01. |

</details>

<a id="ct09"></a>
<details>
<summary><strong>CT09 - WOKWI - Técnico confirma duas vezes | Aprovado</strong></summary>

| Campo | Descrição |
|---|---|
| **ID** | CT09 - WOKWI |
| **Descrição** | Técnico confirma duas vezes |
| **Procedimento de teste** | A partir do CT03, apertar E03 de novo |
| **Pós-condição / Resultado esperado** | - Nada muda e o Serial informa que o evento já está em atendimento<br>**Critério de aprovação:** Tempo de resposta não é registrado novamente |
| **Resultado obtido** | Executado no Wokwi e aprovado. |
| **Status** | Aprovado |
| **Observações** | Tipo: Limite. Entrada: E03. |

</details>

<a id="ct10"></a>
<details>
<summary><strong>CT10 - WOKWI - Dois sensores disparam juntos | Aprovado</strong></summary>

| Campo | Descrição |
|---|---|
| **ID** | CT10 - WOKWI |
| **Descrição** | Dois sensores disparam juntos |
| **Procedimento de teste** | Apertar E01 e E02 ao mesmo tempo |
| **Pós-condição / Resultado esperado** | - Vermelho aceso e aviso ao técnico e ao gestor<br>**Critério de aprovação:** Situação final é Crítico, com apenas o vermelho aceso |
| **Resultado obtido** | Executado no Wokwi e aprovado. |
| **Status** | Aprovado |
| **Observações** | Tipo: Limite. Entrada: E01 e E02. |

</details>

<a id="ct11"></a>
<details>
<summary><strong>CT11 - WOKWI - Vibração detectada logo após a perda de comunicação | Aprovado</strong></summary>

| Campo | Descrição |
|---|---|
| **ID** | CT11 - WOKWI |
| **Descrição** | Vibração detectada logo após a perda de comunicação |
| **Procedimento de teste** | Apertar E04 e, em seguida, E01 |
| **Pós-condição / Resultado esperado** | - Vermelho piscando rápido e leitura de vibração descartada<br>**Critério de aprovação:** A vibração não gera alerta enquanto a falha estiver ativa |
| **Resultado obtido** | Executado no Wokwi e aprovado. |
| **Status** | Aprovado |
| **Observações** | Tipo: Limite. Entrada: E04 e E01. |

</details>

<a id="ct12"></a>
<details>
<summary><strong>CT12 - WOKWI - Confirmação sem nenhuma ocorrência | Aprovado</strong></summary>

| Campo | Descrição |
|---|---|
| **ID** | CT12 - WOKWI |
| **Descrição** | Confirmação sem nenhuma ocorrência |
| **Procedimento de teste** | Com tudo normal, apertar E03 |
| **Pós-condição / Resultado esperado** | - Nada muda e o Serial informa que não havia evento ativo<br>**Critério de aprovação:** Nenhum LED muda de estado |
| **Resultado obtido** | Executado no Wokwi e aprovado. |
| **Status** | Aprovado |
| **Observações** | Tipo: Falha. Entrada: E03. |

</details>

<a id="ct13"></a>
<details>
<summary><strong>CT13 - WOKWI - Novo problema durante o atendimento | Aprovado</strong></summary>

| Campo | Descrição |
|---|---|
| **ID** | CT13 - WOKWI |
| **Descrição** | Novo problema durante o atendimento |
| **Procedimento de teste** | A partir do CT03, apertar E02 |
| **Pós-condição / Resultado esperado** | - Vermelho aceso, agravamento registrado e aviso ao técnico e ao gestor<br>**Critério de aprovação:** Sistema exige nova confirmação com E03 |
| **Resultado obtido** | Executado no Wokwi e aprovado. |
| **Status** | Aprovado |
| **Observações** | Tipo: Falha. Entrada: E02. |

</details>

<a id="ct14"></a>
<details>
<summary><strong>CT14 - WOKWI - Gateway perde a comunicação durante um alerta | Aprovado</strong></summary>

| Campo | Descrição |
|---|---|
| **ID** | CT14 - WOKWI |
| **Descrição** | Gateway perde a comunicação durante um alerta |
| **Procedimento de teste** | A partir do CT02, apertar E04 |
| **Pós-condição / Resultado esperado** | - Vermelho piscando rápido, azul e LED de água apagados, display com SEM LEITURA e aviso ao técnico<br>**Critério de aprovação:** Nenhum outro LED do semáforo aceso e status marcado como sem leitura |
| **Resultado obtido** | Executado no Wokwi e aprovado. |
| **Status** | Aprovado |
| **Observações** | Tipo: Falha. Entrada: E04. |

</details>

<a id="ct15"></a>
<details>
<summary><strong>CT15 - WOKWI - Leituras chegam sem comunicação | Aprovado</strong></summary>

| Campo | Descrição |
|---|---|
| **ID** | CT15 - WOKWI |
| **Descrição** | Leituras chegam sem comunicação |
| **Procedimento de teste** | A partir do CT14, apertar E02 e E05 |
| **Pós-condição / Resultado esperado** | - Nenhum LED muda e o Serial registra leitura e pulso descartados<br>**Critério de aprovação:** Situação e total de água permanecem iguais |
| **Resultado obtido** | Executado no Wokwi e aprovado. |
| **Status** | Aprovado |
| **Observações** | Tipo: Falha. Entrada: E02 e E05. |

</details>

<a id="ct16"></a>
<details>
<summary><strong>CT16 - WOKWI - Comunicação restabelecida dentro do prazo | Aprovado</strong></summary>

| Campo | Descrição |
|---|---|
| **ID** | CT16 - WOKWI |
| **Descrição** | Comunicação restabelecida dentro do prazo |
| **Procedimento de teste** | A partir do CT14, antes de 15 s do início do alerta, apertar E04 |
| **Pós-condição / Resultado esperado** | - Amarelo aceso, azul volta a piscar e medição de água recomeça<br>**Critério de aprovação:** Sistema volta a Alerta, e não a Normal |
| **Resultado obtido** | Executado no Wokwi e aprovado. |
| **Status** | Aprovado |
| **Observações** | Tipo: Falha. Entrada: E04. |

</details>

<a id="ct17"></a>
<details>
<summary><strong>CT17 - WOKWI - Comunicação restabelecida após o prazo | Aprovado</strong></summary>

| Campo | Descrição |
|---|---|
| **ID** | CT17 - WOKWI |
| **Descrição** | Comunicação restabelecida após o prazo |
| **Procedimento de teste** | Repetir o CT16 apertando E04 depois de 15 s do início do alerta |
| **Pós-condição / Resultado esperado** | - Vermelho aceso e aviso ao técnico e ao gestor<br>**Critério de aprovação:** Prazo de 15 s continua contando durante a falha |
| **Resultado obtido** | Executado no Wokwi e aprovado. |
| **Status** | Aprovado |
| **Observações** | Tipo: Limite. Entrada: E04. |

</details>

<a id="ct18"></a>
<details>
<summary><strong>CT18 - WOKWI - Uso normal de água no prédio | Aprovado</strong></summary>

| Campo | Descrição |
|---|---|
| **ID** | CT18 - WOKWI |
| **Descrição** | Uso normal de água no prédio |
| **Procedimento de teste** | Apertar E05 três vezes em um mesmo período de 10 s |
| **Pós-condição / Resultado esperado** | - LED de água pisca 3 vezes e o Serial registra 30 L e o WUI<br>**Critério de aprovação:** Total igual a 30 L e consumo normal |
| **Resultado obtido** | Executado no Wokwi e aprovado. |
| **Status** | Aprovado |
| **Observações** | Tipo: Sucesso. Entrada: E05. |

</details>

<a id="ct19"></a>
<details>
<summary><strong>CT19 - WOKWI - Consumo no limite do esperado | Aprovado</strong></summary>

| Campo | Descrição |
|---|---|
| **ID** | CT19 - WOKWI |
| **Descrição** | Consumo no limite do esperado |
| **Procedimento de teste** | Apertar E05 quatro vezes em um período e cinco vezes no seguinte |
| **Pós-condição / Resultado esperado** | - Com 40 L, consumo normal. Com 50 L, LED de água aceso e aviso ao técnico e à sustentabilidade<br>**Critério de aprovação:** Consumo alto aparece somente a partir de 50 L |
| **Resultado obtido** | Executado no Wokwi e aprovado. |
| **Status** | Aprovado |
| **Observações** | Tipo: Limite. Entrada: E05. |

</details>

<a id="ct20"></a>
<details>
<summary><strong>CT20 - WOKWI - Vazamento na tubulação | Aprovado</strong></summary>

| Campo | Descrição |
|---|---|
| **ID** | CT20 - WOKWI |
| **Descrição** | Vazamento na tubulação |
| **Procedimento de teste** | Apertar E05 uma vez em cada período, por três períodos seguidos |
| **Pós-condição / Resultado esperado** | - LED de água piscando rápido e aviso ao técnico e ao gestor<br>**Critério de aprovação:** Suspeita aparece somente no terceiro período |
| **Resultado obtido** | Executado no Wokwi e aprovado. |
| **Status** | Aprovado |
| **Observações** | Tipo: Falha. Entrada: E05. |

</details>

<a id="ct21"></a>
<details>
<summary><strong>CT21 - WOKWI - Vazamento interrompido | Aprovado</strong></summary>

| Campo | Descrição |
|---|---|
| **ID** | CT21 - WOKWI |
| **Descrição** | Vazamento interrompido |
| **Procedimento de teste** | A partir do CT20, aguardar um período sem apertar E05 |
| **Pós-condição / Resultado esperado** | - LED de água deixa de piscar e consumo volta ao normal<br>**Critério de aprovação:** Volta a Consumo normal no primeiro período sem consumo |
| **Resultado obtido** | Executado no Wokwi e aprovado. |
| **Status** | Aprovado |
| **Observações** | Tipo: Falha. Entrada: Nenhuma. |

</details>

<a id="ct22"></a>
<details>
<summary><strong>CT22 - WOKWI - Carga do equipamento varia ao longo do dia | Aprovado</strong></summary>

| Campo | Descrição |
|---|---|
| **ID** | CT22 - WOKWI |
| **Descrição** | Carga do equipamento varia ao longo do dia |
| **Procedimento de teste** | Girar o potenciômetro de 0 a 100% |
| **Pós-condição / Resultado esperado** | - Display mostra a carga e o Serial registra cada mudança de 5% ou mais<br>**Critério de aprovação:** Situação do HVAC não muda com a carga |
| **Resultado obtido** | Executado no Wokwi e aprovado. |
| **Status** | Aprovado |
| **Observações** | Tipo: Sucesso. Entrada: E06. |

</details>

<a id="ct23"></a>
<details>
<summary><strong>CT23 - WOKWI - Detecção e Isolamento de Falha Instrumental com Preservação de Excursão de Carga (RF06) | Aprovado</strong></summary>

| Campo | Descrição |
|---|---|
| **ID** | CT23 - WOKWI |
| **Descrição** | Detecção e Isolamento de Falha Instrumental com Preservação de Excursão de Carga (RF06) |
| **Procedimento de teste** | Acionar simulação de falha instrumental via E04 durante monitoramento de carga em 0% e 100% |
| **Pós-condição / Resultado esperado** | - Firmware isola a falha; display exibe 'HVAC SEM LEITURA' e 'AGUA SEM LEITURA'; LED vermelho pisca rápido e leituras espúrias são bloqueadas, sem conflito com o curso de carga<br>**Critério de aprovação:** Falha instrumental é isolada sem gerar falso alarme nos limites do potenciômetro (0% e 100%), garantindo coexistência com CT22 |
| **Resultado obtido** | Executado no Wokwi e aprovado. |
| **Status** | Aprovado |
| **Observações** | Tipo: Falha. Entrada: E04 / Firmware. A falha é simulada pelo botão E04: o firmware do Wokwi não detecta fio rompido nem pino flutuante. |

</details>

<a id="ct24"></a>
<details>
<summary><strong>CT24 - WOKWI - Verificação e Diagnóstico I2C na Inicialização do Display LCD | Aprovado</strong></summary>

| Campo | Descrição |
|---|---|
| **ID** | CT24 - WOKWI |
| **Descrição** | Verificação e Diagnóstico I2C na Inicialização do Display LCD |
| **Procedimento de teste** | Iniciar o microcontrolador com os pinos SDA/SCL desconectados do display LCD |
| **Pós-condição / Resultado esperado** | - Função setup() detecta ausência de ACK no endereço 0x27, emite log crítico no Serial Monitor e sinaliza falha física no LED de emergência<br>**Critério de aprovação:** Falha no periférico I2C é diagnosticada imediatamente no boot, prevenindo travamento do laço principal |
| **Resultado obtido** | Executado no Wokwi e aprovado. |
| **Status** | Aprovado |
| **Observações** | Tipo: Falha. Entrada: Barramento I2C. |

</details>

<a id="ct25"></a>
<details>
<summary><strong>CT25 - WOKWI - Recuperação Automática do Sistema via Watchdog Timer (WDT) | Aprovado</strong></summary>

| Campo | Descrição |
|---|---|
| **ID** | CT25 - WOKWI |
| **Descrição** | Recuperação Automática do Sistema via Watchdog Timer (WDT) |
| **Procedimento de teste** | Injetar laço infinito deliberado (while(1)) no laço principal do firmware |
| **Pós-condição / Resultado esperado** | - Laço cessa a alimentação do cão de guarda; após 5 segundos, o Watchdog Timer nativo reseta o ESP32 e restabelece a execução normal<br>**Critério de aprovação:** Sistema reinicia autonomamente em tempo ≤ 5 s e retoma a leitura dos sensores sem intervenção física |
| **Resultado obtido** | Executado no Wokwi e aprovado. |
| **Status** | Aprovado |
| **Observações** | Tipo: Falha. Entrada: CPU / Software. |

</details>

&nbsp;&nbsp;&nbsp;&nbsp;Todos os casos foram executados no Wokwi e aprovados. Os prazos foram medidos pelos horários do Serial Monitor, que seguem o relógio do ESP32 e não dependem da velocidade da simulação no navegador.

### 3.4.2. Protótipo Físico do Projeto (offline)

#### 3.4.2.1. Objetivo e evolução do protótipo

&nbsp;&nbsp;&nbsp;&nbsp;Nesta etapa, a equipe passou da simulação no Wokwi para a medição de água em bancada com ESP32 e sensor YF-S201. O protótipo apresenta o consumo no LCD, sinaliza estados por LEDs e registra as medições no cartão microSD, permitindo acompanhar o consumo e investigar falhas localmente. Esta entrega funciona offline, sem transmissão à plataforma.

&nbsp;&nbsp;&nbsp;&nbsp;No Wokwi, cada pulso simulado representava 10 L. No circuito físico, o firmware utiliza o fator nominal de 450 pulsos/L do YF-S201. O período de 10 s foi mantido para demonstração, enquanto o RF04 estabelece um ciclo nominal preliminar de 30 s, parametrizável. A bancada contribui parcialmente para RF04, RF06 e RF13; não comprova a integração completa exigida por esses requisitos.

#### 3.4.2.2. Montagem, entradas e saídas

&nbsp;&nbsp;&nbsp;&nbsp;O circuito reúne ESP32 alimentado por USB, sensor de fluxo, LCD 16×2 I2C, módulo microSD e cinco LEDs na protoboard. Os componentes compartilham o GND. Cada LED possui resistor próprio, e o sinal do sensor recebe adequação de nível antes de chegar ao ESP32. Os materiais complementam o BOM da seção 3.1.7.

<div align="center">
<sub>Tabela 18 – Componentes, entradas e saídas do protótipo físico</sub>
</div>

| Componente | Entrada ou saída | Função |
|---|---|---|
| YF-S201 | Entrada digital | Gerar pulsos associados à passagem de água |
| LCD 16×2 I2C | Saída visual | Apresentar volume do período, acumulado e avisos |
| microSD SPI | Armazenamento | Registrar medições e permitir recuperar a contagem |
| LEDs verde, amarelo, vermelho e azul | Saídas visuais | Sinalizar as condições de operação |
| LED branco | Saída visual | Identificar o perfil de sensores |

<div align="center">
<sup>Fonte: elaborado pelos autores (2026).</sup>
</div>

&nbsp;&nbsp;&nbsp;&nbsp;A montagem do protótipo físico em bancada (Figura 15) utiliza condicionamento do sinal do sensor e resistores individuais nos LEDs. A lista de materiais, a pinagem, os valores dos resistores, a adequação do sinal e as instruções de alimentação estão no [guia de montagem](outros/montagem-prototipo-fisico.md#materiais-e-conexões), junto às ligações dos demais componentes.

<div align="center">
<sub>Figura 15 – Protótipo físico de bancada com ESP32, LCD, módulo microSD e cinco LEDs</sub><br>
<a href="../assets/computacao/prototipo-fisico/prototipo.png"><img src="../assets/computacao/prototipo-fisico/prototipo.png" alt="Montagem em protoboard com ESP32, LCD, módulo microSD e cinco LEDs" width="420"></a><br>
<sup>Fonte: elaborado pelos autores (2026). As conexões estão descritas no guia de montagem; as fotos dos CTs registram as respectivas execuções.</sup>
</div>

#### 3.4.2.3. Funcionamento e sinalizações

&nbsp;&nbsp;&nbsp;&nbsp;A passagem de água movimenta a hélice do YF-S201, gerando pulsos contados por interrupção. A cada 10 s, o ESP32 calcula vazão em L/min, volume do período e acumulado em litros. O volume corresponde aos pulsos divididos por 450; a vazão considera também a duração real da janela. O LCD mostra período e acumulado, enquanto a vazão aparece no Monitor Serial e no CSV. O RF04 prevê acumulado em m³; nesta bancada utiliza-se L, cuja conversão para m³ corresponde à divisão por 1.000.

&nbsp;&nbsp;&nbsp;&nbsp;O arquivo `/telemetria_agua.csv` recebe três linhas por ciclo: `vazao_instantanea`, `volume_periodo` e `volume_acumulado`. As 12 colunas registram amostra, inicialização, tempo de execução, hora, identificadores, tipo, valor, unidade, status e pulsos. Ao reiniciar, o firmware procura a última linha completa de acumulado para restaurar a contagem. O watchdog tem limite provisório de 20 s e provoca reinício se a tarefa monitorada deixar de atendê-lo.

<div align="center">
<sub>Tabela 19 – Condições e sinalizações do protótipo físico</sub>
</div>

| Condição | LEDs de estado | Outras saídas |
|---|---|---|
| Inicialização | Teste dos cinco LEDs por cerca de 1 s | LCD com mensagem inicial e situação do SD |
| Operação normal | Verde | LCD com período e total; CSV com `STATUS_NORMAL` |
| SD indisponível | Verde + amarelo | `SD!` no LCD quando couber; serial com `SD=ERRO` |
| Escrita incompleta detectada | Verde + amarelo + azul | Serial com `SD=INCOMPLETO` |
| LCD sem resposta | Verde + azul | Serial com `LCD=ERRO`; aquisição e gravação independem da exibição |
| Vazão acima de 30 L/min | Vermelho piscando + azul | `SEM LEITURA`; registro com `STATUS_SENSOR_FAULT` |
| Janela maior que 15 s | Amarelo + vermelho piscando | `SEM LEITURA`; registro com `STATUS_SENSOR_FAULT` |

<div align="center">
<sup>Fonte: elaborado pelos autores (2026).</sup>
</div>

&nbsp;&nbsp;&nbsp;&nbsp;No perfil de água, o branco permanece aceso independentemente do fluxo e das falhas; ele identifica o perfil, não a integridade do sensor. Nas combinações que usam vermelho, ele alterna a cada 200 ms. Havendo várias falhas, as combinações se alternam a cada 2 s. Leituras com falha são registradas, mas seus pulsos não entram no acumulado. Com pulsos e vazão abaixo de 1 L/min, há somente aviso na serial: a leitura continua normal e a precisão nessa faixa não é assegurada.

#### 3.4.2.4. Modularização e limites da implementação

&nbsp;&nbsp;&nbsp;&nbsp;O firmware foi separado por responsabilidade para permitir a inclusão de diferentes sensores. O código principal coordena o ciclo sem depender diretamente do YF-S201. Cada sensor cumpre o contrato de `sensor.h`, fornecendo medições, falhas, texto para o LCD e estado necessário à restauração. Isso permite acrescentar outro sensor sem reescrever o ciclo, o armazenamento e as saídas, respeitados os limites do contrato.

<div align="center">
<sub>Tabela 20 – Organização dos arquivos do firmware</sub>
</div>

| Arquivos | Responsabilidade |
|---|---|
| `sketch.ino`, `config.h` e `ciclo.h` | Coordenar a execução, definir parâmetros e identificar o ciclo |
| `sensor.h` e `sensores.*` | Definir o contrato comum e a lista de sensores do perfil |
| `sensor_agua.*` | Contar pulsos, calcular medições e verificar falhas de água |
| `armazenamento.*` | Criar CSV, gravar ciclos e restaurar o histórico |
| `saidas.*` | Controlar LCD e LEDs |
| `hora.*` | Organizar fuso e campos de data/hora |

<div align="center">
<sup>Fonte: elaborado pelos autores (2026).</sup>
</div>

&nbsp;&nbsp;&nbsp;&nbsp;O perfil é escolhido em `config.h` antes da compilação; trocá-lo exige recompilar e gravar novamente. Na sprint 2, somente `PERFIL_AGUA` estava disponível. `PERFIL_ENERGIA` e `PERFIL_DEV` estavam previstos e interrompiam a compilação porque o sensor de energia ainda não havia sido implementado. O branco tinha comportamento previsto como apagado em energia e piscante no modo com ambos os sensores; a partir da sprint 3, ele fica aceso fixo em todos os perfis, exceto no `PERFIL_DEV`, em que pisca (seção 3.4.3.23). O teste de lâmpadas acende o branco em qualquer perfil.

&nbsp;&nbsp;&nbsp;&nbsp;Permanecem as seguintes limitações: ausência de conectividade e MQTT; relógio sem sincronização (`timestamp_coleta` vazio e `hora_valida=0`); identificadores provisórios; e ausência de retenção das amostras quando o cartão falha. Zero pulsos não distingue água parada de sensor desconectado ou travado. Limites de consumo, suspeita de vazamento e indicadores ESG ficam a cargo da plataforma. A gravação local não valida o buffer com retransmissão do RF03 nem a exportação pela interface do RF13.

&nbsp;&nbsp;&nbsp;&nbsp;O CT27 indicou 0,866 L para 1 L de referência, distribuído em passagens de 300 mL, 400 mL e 300 mL. O erro absoluto de 13,4% ficou dentro da tolerância de ±15% definida após o ensaio. O resultado descreve o volume acumulado nessa sequência. Para avaliar a necessidade de calibração, é preciso repetir o ensaio com tolerância definida previamente e comparar diferentes condições de vazão. As instruções de preparação, compilação e gravação estão no [guia do protótipo físico](outros/montagem-prototipo-fisico.md#preparar-e-gravar-o-firmware).

#### 3.4.2.5. Casos de teste e evidências

&nbsp;&nbsp;&nbsp;&nbsp;Os casos de teste do protótipo físico em bancada compreendem o intervalo **CT26 a CT38**, dando continuidade aos ensaios funcionais do simulador (**CT01 a CT22**) e complementando os testes de resiliência simulados (**CT23 a CT25** da seção 3.4.1.10). Cada bloco reúne pré-condição, procedimento, resultado esperado, resultado obtido, status e evidências disponíveis. Todos os ensaios foram executados e apresentam os resultados obtidos, incluindo as reprovações corrigidas em reteste.

&nbsp;&nbsp;&nbsp;&nbsp;Salvo indicação contrária, os testes partem do perfil de água, com cartão FAT32 inserido, água fechada e Monitor Serial em 115200 baud. Antes de alterar fios, fecham-se a água e todas as fontes de alimentação são desligadas; as conexões são restauradas entre ensaios. A eletrônica deve permanecer protegida da água. Nos testes de precisão, adota-se o limite registrado nos respectivos critérios (±15% no volume do YF-S201, [CT27](#ct27)), sem presumir seu atendimento pelo protótipo.

<a id="ct26"></a>

<details>
<summary><strong>CT26 - FÍSICO - Inicialização, teste de lâmpadas e estrutura do registro | Aprovado</strong></summary>

| Campo | Descrição |
|---|---|
| **ID** | CT26 - FÍSICO |
| **Descrição** | Ligar o dispositivo com cartão sem arquivo de telemetria e observar a inicialização, o teste de lâmpadas e a estrutura do CSV criado, sem passar água. |
| **Objetivo** | Validar a inicialização, o teste dos 5 LEDs, a criação do `/telemetria_agua.csv` e a ausência de contagem sem fluxo. |
| **Pré-condição** | Cartão microSD FAT32 sem `/telemetria_agua.csv` e água fechada. |
| **Procedimento de teste** | 1. Ligar o ESP32 e observar o LCD e os LEDs.<br>2. Observar o LCD, os 5 LEDs e o Monitor Serial por 30 s, sem passar água (3 ciclos).<br>3. Desligar, retirar o cartão e conferir o arquivo. |
| **Pós-condição / Resultado esperado** | - Teste de lâmpadas com os 5 LEDs e, depois, branco e verde acesos.<br>- LCD com `SD: OK` e, em seguida, `P:0.000L NORMAL` com `T:` constante.<br>- CSV com cabeçalho de 12 colunas e 3 linhas por ciclo (vazão, volume do período e volume acumulado por último), com a mesma `amostra` nas três, unidades `L/min` e `L`, `STATUS_NORMAL`, `pulsos` igual a 0, `timestamp_coleta` vazio e `hora_valida` igual a 0.<br>- Monitor Serial com `SD=OK` e ciclos a cada cerca de 10 s.<br>**Critério de aprovação:** Todos os itens atendidos, `boot_id` e `uptime_s` preenchidos e nenhum reset espontâneo. |
| **Resultado obtido** | Ao ligar o dispositivo com o cartão microSD inserido, o sistema inicializou corretamente. Após a inicialização, os LEDs branco e verde permaneceram acesos. Ao verificar o cartão no computador, a equipe constatou que a telemetria havia sido registrada corretamente. |
| **Status** | Aprovado |
| **Observações** | Tipo: Sucesso. Evidências: vídeo da inicialização. |

**Evidência em vídeo:**

[▶ Assistir ao CT26 - Inicialização, teste de lâmpadas e estrutura do registro](https://www.youtube.com/shorts/AcSNSjKL7cY)

</details>

<a id="ct27"></a>

<details>
<summary><strong>CT27 - FÍSICO - Medição acumulada de 1 L | Aprovado pelo critério retrospectivo de bancada</strong></summary>

| Campo | Descrição |
|---|---|
| **ID** | CT27 - FÍSICO |
| **Descrição** | Passar 1 L de água de referência pelo sensor em três etapas e comparar com o incremento total do acumulado. |
| **Objetivo** | Avaliar a precisão do volume acumulado em relação à referência de 1 L. |
| **Pré-condição** | Tubulação preenchida, ar eliminado e total estabilizado. |
| **Procedimento de teste** | 1. Anotar o acumulado inicial.<br>2. Passar 300 mL, 400 mL e 300 mL, registrando o acumulado após cada passagem.<br>3. Subtrair o acumulado inicial do final e calcular o erro absoluto em relação a 1 L. |
| **Pós-condição / Resultado esperado** | O incremento total deve ficar entre 0,850 L e 1,150 L, inclusive, correspondente à tolerância revisada de ±15% aplicada ao volume acumulado. |
| **Resultado obtido** | Foram realizadas três passagens de 0,300 L, 0,400 L e 0,300 L. O incremento total indicado foi de 0,866 L para 1,000 L de referência, com erro absoluto de 13,4%. |
| **Status** | **Aprovado.** O critério de ±15% foi definido após o ensaio e se aplica à soma das três passagens. A aprovação se restringe a essa comparação retrospectiva. |
| **Observações** | Tipo do cenário: Sucesso. Os volumes indicados foram calculados pela diferença entre leituras acumuladas consecutivas. As evidências estão disponíveis na galeria expansível abaixo. |

**Medições obtidas:**

| Passagem | Volume de referência | Acumulado inicial | Acumulado final | Volume indicado | Erro absoluto percentual |
|---|---:|---:|---:|---:|---:|
| 1 | 0,300 L | 0,191 L | 0,427 L | 0,236 L | 21,3% |
| 2 | 0,400 L | 0,427 L | 0,796 L | 0,369 L | 7,75% |
| 3 | 0,300 L | 0,796 L | 1,057 L | 0,261 L | 13,0% |
| **Total** | **1,000 L** | **0,191 L** | **1,057 L** | **0,866 L** | **13,4%** |

O volume indicado corresponde à diferença entre a última leitura e a inicial (1,057 − 0,191 = 0,866 L). O sensor registrou 134 mL a menos que o volume de referência. O erro percentual absoluto foi de 100 × |0,866 − 1,000| / 1,000 = 13,4%. Na primeira passagem, o erro chegou a 21,3%. As três passagens compõem um único ensaio de 1 L e não permitem estimar a repetibilidade da medição de 1 L.

<details>
<summary><strong>Ver evidências fotográficas do CT27</strong></summary>

&nbsp;&nbsp;&nbsp;&nbsp;Clique em uma imagem para abrir o arquivo original.

<table>
  <tr>
    <td align="center" width="50%">
      <a href="../assets/computacao/prototipo-fisico/caso_teste_27/medicao_inicial.png"><img src="../assets/computacao/prototipo-fisico/caso_teste_27/medicao_inicial.png" alt="CT27 - Leitura acumulada inicial" width="280"></a><br>
      <strong>Inicial: 0,191 L</strong>
    </td>
    <td align="center" width="50%">
      <a href="../assets/computacao/prototipo-fisico/caso_teste_27/medicao_1.png"><img src="../assets/computacao/prototipo-fisico/caso_teste_27/medicao_1.png" alt="CT27 - Primeira leitura acumulada" width="280"></a><br>
      <strong>Primeira: 0,427 L</strong>
    </td>
  </tr>
  <tr>
    <td align="center">
      <a href="../assets/computacao/prototipo-fisico/caso_teste_27/medicao_2.png"><img src="../assets/computacao/prototipo-fisico/caso_teste_27/medicao_2.png" alt="CT27 - Segunda leitura acumulada" width="280"></a><br>
      <strong>Segunda: 0,796 L</strong>
    </td>
    <td align="center">
      <a href="../assets/computacao/prototipo-fisico/caso_teste_27/medicao_3.png"><img src="../assets/computacao/prototipo-fisico/caso_teste_27/medicao_3.png" alt="CT27 - Leitura acumulada final confirmada pela equipe" width="280"></a><br>
      <strong>Final: 1,057 L</strong>
    </td>
  </tr>
</table>

<p align="center">
  <a href="../assets/computacao/prototipo-fisico/caso_teste_27/teste_garrafa.png"><img src="../assets/computacao/prototipo-fisico/caso_teste_27/teste_garrafa.png" alt="CT27 - Execução da passagem de água pelo sensor" width="420"></a><br>
  <em>Execução: água despejada de uma garrafa na tubulação conectada ao sensor. Volume de referência total de 1 L, distribuído em três passagens de 300 mL, 400 mL e 300 mL.</em>
</p>

</details>

</details>

<a id="ct28"></a>

<details>
<summary><strong>CT28 - FÍSICO - Diferentes vazões | Aprovado</strong></summary>

| Campo | Descrição |
|---|---|
| **ID** | CT28 - FÍSICO |
| **Descrição** | Variar a vazão em três níveis crescentes e observar a resposta do medidor. |
| **Objetivo** | Verificar se o sistema reconhece e registra mudanças na intensidade do consumo. |
| **Pré-condição** | Bancada estável e água disponível. |
| **Procedimento de teste** | 1. Ajustar três aberturas crescentes da torneira.<br>2. Manter cada nível por pelo menos 2 janelas de 10 s.<br>3. Comparar as janelas no CSV. |
| **Pós-condição / Resultado esperado** | - A vazão registrada acompanha a mudança de nível, com `STATUS_NORMAL` e LED verde.<br>**Critério de aprovação:** Vazão média de cada nível maior que a do nível anterior, `volume_periodo` coerente com os pulsos (pulsos / 450), `volume_acumulado` somando os períodos, `STATUS_NORMAL` em todas as amostras e LED verde aceso. |
| **Resultado obtido** | O CSV registrou os três níveis, com vazões médias de cerca de 0,73, 2,05 e 2,95 L/min, `STATUS_NORMAL` em todas as amostras, LED verde aceso e aumento de 2,564 L no `volume_acumulado`, correspondente a 1154 pulsos. O detalhamento consta na tabela abaixo. |
| **Status** | Aprovado |
| **Observações** | Tipo: Sucesso. Evidência: vídeo. Este caso não avalia a exatidão da medição, por não utilizar referência externa de volume. O nível baixo ficou abaixo de 1 L/min, faixa em que os pulsos são contabilizados, mas a precisão do sensor não é assegurada, e o nível alto apresentou vazão crescente entre as janelas. |

**Medições obtidas:**

| Trecho | Amostras | Vazão registrada | Pulsos | Status |
|---|---|---:|---:|---|
| Início do fluxo | 583 | 0,24 L/min | 18 | `STATUS_NORMAL` |
| Nível baixo | 584 a 586 | 0,67 a 0,81 L/min | 164 | `STATUS_NORMAL` |
| Nível médio | 587 e 588 | 2,03 a 2,08 L/min | 308 | `STATUS_NORMAL` |
| Nível alto | 589 a 591 | 2,63 a 3,16 L/min | 664 | `STATUS_NORMAL` |

**Evidência em vídeo:**

[▶ Assistir ao CT28 - Diferentes vazões](https://youtube.com/shorts/ttkzCLkHdr0)

**Conclusão:** O sistema reconheceu e registrou a variação de vazão; portanto, o CT28 foi aprovado no critério definido.

</details>

<a id="ct29"></a>

<details>
<summary><strong>CT29 - FÍSICO - Operação integrada por cinco minutos | Aprovado</strong></summary>

| Campo | Descrição |
|---|---|
| **ID** | CT29 - FÍSICO |
| **Descrição** | Alternar fluxo e repouso em uma torneira por cinco minutos e comparar o LCD com o Monitor Serial. |
| **Objetivo** | Validar a medição, o LCD e a indicação de gravação em uso representativo, incluindo a parada do fluxo. |
| **Pré-condição** | Sistema em operação, com o sensor instalado na torneira. |
| **Procedimento de teste** | 1. Manter a água aberta por cerca de 1 min, fechada por cerca de 1 min, aberta por cerca de 1 min, fechada por cerca de 1 min e aberta por cerca de 1 min, nessa ordem.<br>2. Fechar a água e observar 2 ciclos.<br>3. Comparar os valores do LCD e do Monitor Serial. |
| **Pós-condição / Resultado esperado** | - Contagem durante o fluxo e zero pulsos nos períodos sem fluxo.<br>- LCD coerente com o Monitor Serial.<br>- Volume do período zerado nos 2 ciclos após o fechamento.<br>**Critério de aprovação:** Sem resets, travamentos ou vazamentos, com `SD=OK` no Monitor Serial e LCD coerente com o Monitor Serial. |
| **Resultado obtido** | Nos trechos de repouso registrados, a vazão permaneceu em 0,00 L/min e o acumulado ficou constante (61,584 L nas amostras 387 a 394 e 67,660 L nas amostras 402 a 406). Durante o fluxo, a vazão alcançou até 5,75 L/min e o acumulado evoluiu de 61,584 L para 73,271 L na amostra 414, com `STATUS_NORMAL`, `SD=OK` e `LCD=OK`. O LCD exibiu `P:0.924L` e `T:67.140 L`, valores iguais aos da amostra 400. Na amostra 414, com vazão de 0,01 L/min, o Monitor Serial exibiu o aviso de vazão abaixo de 1 L/min, sem alteração do status. Após a última abertura, o volume do período permaneceu zerado por 2 ciclos. Não houve resets, travamentos nem vazamentos. |
| **Status** | Aprovado |
| **Observações** | Tipo: Sucesso. Evidências: imagens e Monitor Serial. |

<details>
<summary><strong>Ver evidências fotográficas do CT29</strong></summary>

&nbsp;&nbsp;&nbsp;&nbsp;Clique em uma imagem para abrir o arquivo original.

<table>
  <tr>
    <td align="center" width="50%">
      <a href="../assets/computacao/prototipo-fisico/caso_teste_29/prototipo-micro-sd.jpg"><img src="../assets/computacao/prototipo-fisico/caso_teste_29/prototipo-micro-sd.jpg" alt="CT29 - Montagem do protótipo" width="280"></a><br>
      <strong>Montagem do protótipo</strong><br><em>ESP32, LEDs, LCD e módulo microSD.</em>
    </td>
    <td align="center" width="50%">
      <a href="../assets/computacao/prototipo-fisico/caso_teste_29/serial-monitor.png"><img src="../assets/computacao/prototipo-fisico/caso_teste_29/serial-monitor.png" alt="CT29 - Monitor Serial" width="280"></a><br>
      <strong>Monitor Serial</strong><br><em>Amostras 387 a 414, com períodos de fluxo e de repouso.</em>
    </td>
  </tr>
  <tr>
    <td align="center" width="50%">
      <a href="../assets/computacao/prototipo-fisico/caso_teste_29/torneira-fechada.png"><img src="../assets/computacao/prototipo-fisico/caso_teste_29/torneira-fechada.png" alt="CT29 - LCD coerente com o Monitor Serial" width="280"></a><br>
      <strong>LCD coerente com o Monitor Serial</strong><br><em>Valores de <code>P:0.924L</code> e <code>T:67.140 L</code>, iguais aos da amostra 400.</em>
    </td>
    <td align="center" width="50%">
      <a href="../assets/computacao/prototipo-fisico/caso_teste_29/agua-passando.png"><img src="../assets/computacao/prototipo-fisico/caso_teste_29/agua-passando.png" alt="CT29 - Água passando pelo sensor" width="280"></a><br>
      <strong>Água passando pelo sensor</strong><br><em>Ensaio na torneira, com <code>T:73.380 L</code> no LCD.</em>
    </td>
  </tr>
</table>

</details>

</details>

<a id="ct30"></a>

<details>
<summary><strong>CT30 - FÍSICO - Reinício, queda de energia e restauração | Aprovado</strong></summary>

| Campo | Descrição |
|---|---|
| **ID** | CT30 - FÍSICO |
| **Descrição** | Reiniciar o dispositivo por duas vias (botão EN e queda de energia) e conferir a restauração da contagem. |
| **Objetivo** | Verificar a recuperação do histórico a partir do cartão. |
| **Pré-condição** | Histórico válido e último ciclo gravado. Anotar acumulado, `amostra` e `boot_id` antes de cada variante. |
| **Procedimento de teste** | 1. Variante A: pressionar EN/RESET.<br>2. Variante B: desligar o USB e qualquer outra fonte, aguardar alguns segundos e religar.<br>3. Em cada variante, aguardar 2 ciclos e comparar os registros. |
| **Pós-condição / Resultado esperado** | - Variantes A e B: `uptime_s` reinicia, `boot_id` aumenta em 1, `amostra` continua e o acumulado parte do valor anterior. Na B, LCD e LEDs ficam apagados enquanto não há alimentação.<br>- Teste de lâmpadas e posterior estabilização com os LEDs verde e branco acesos, indicando operação no perfil de água.<br>**Critério de aprovação:** Histórico preservado, sem duplicação e sem travamento. |
| **Resultado obtido** | **Variante A (EN/RESET):** ao pressionar o botão EN, todos os LEDs piscaram durante a inicialização e, depois, os LEDs verde e branco permaneceram acesos. O Monitor Serial apresentou a reinicialização e o sistema voltou a funcionar nas duas rodadas realizadas.<br>**Variante B (alimentação USB):** o cabo USB foi desconectado e reconectado. O dispositivo repetiu a inicialização e retomou o funcionamento normalmente. |
| **Status** | Aprovado pela equipe nas duas variantes executadas. |
| **Observações** | Tipo: Sucesso. Limitação: não testa corte de energia durante a escrita real nem restauração a partir de CSV com linha removida ou truncada. O registro confirma a retomada operacional; não foram anotados os valores de acumulado, amostra e boot_id antes e depois para documentar quantitativamente a preservação do histórico e a ausência de duplicação. Evidência em vídeo abaixo. |

**Evidência em vídeo:**

[▶ Assistir ao CT30 - Reinício, queda de energia e restauração](https://www.youtube.com/shorts/XxujF-ubng8)

</details>

<a id="ct31"></a>

<details>
<summary><strong>CT31 - FÍSICO - Vazão acima de 30 L/min e recuperação | Aprovado</strong></summary>

| Campo | Descrição |
|---|---|
| **ID** | CT31 - FÍSICO |
| **Descrição** | Gerar pulsos no sensor YF-S201 abaixo e acima do equivalente a 30 L/min por meio de sopros, sem uso de água, observando a falha de sensor e a recuperação. |
| **Objetivo** | Validar `STATUS_SENSOR_FAULT` por vazão acima do limite (RF04, RF06 e RN08). |
| **Pré-condição** | Sensor YF-S201 seco e ligado ao GPIO 27 pelo circuito de adequação do sinal, Monitor Serial aberto, cartão microSD inserido e mangueira limpa conectada à entrada do sensor, respeitando o sentido do fluxo. |
| **Procedimento de teste** | 1. Soprar levemente pela mangueira durante ao menos 1 período completo de 10 s, mantendo a contagem em até 2250 pulsos por período.<br>2. Soprar intensamente em ciclos de cerca de 3 s, com pausas de cerca de 0,5 s para inspirar, durante cerca de 25 s, de modo a cobrir ao menos 2 períodos completos.<br>3. Cessar os sopros e aguardar ao menos 1 período completo sem fluxo. |
| **Pós-condição / Resultado esperado** | - Passo 1: `STATUS_NORMAL` e total somado.<br>- Passo 2: nos períodos com mais de 2250 pulsos, `STATUS_SENSOR_FAULT`, LEDs R + Z (vermelho piscando) e LCD `SEM LEITURA`, com as linhas gravadas com a flag.<br>- Passo 3: `STATUS_NORMAL`, LED verde e LCD `NORMAL` no período completo sem fluxo.<br>**Critério de aprovação:** Ao menos 2 períodos do passo 2 registram mais de 2250 pulsos na coluna `pulsos` da linha `vazao_instantanea` e `STATUS_SENSOR_FAULT`, sem aumento do `volume_acumulado` nesses períodos, e os comportamentos dos passos 1 e 3 ocorrem conforme indicado. |
| **Resultado obtido** | Nas amostras 649 e 650, os sopros abaixo do limite (1006 e 1141 pulsos) geraram `STATUS_NORMAL`, com `volume_acumulado` de 91,576 L e 94,111 L. Nas amostras 651 a 653, os sopros intensos (6004, 7422 e 7281 pulsos, equivalentes a 80,05, 98,96 e 97,08 L/min) geraram `STATUS_SENSOR_FAULT`, com LCD `SEM LEITURA`, LED vermelho piscando, LED azul aceso e `volume_acumulado` mantido em 94,111 L. A amostra 654, parcial e abaixo do limite, retornou a `STATUS_NORMAL` e somou 3,362 L. A amostra 655, sem fluxo, permaneceu em `STATUS_NORMAL`, com LED verde e LCD `NORMAL`. O LED vermelho foi observado na bancada, embora não apareça no vídeo. |
| **Status** | Aprovado |
| **Observações** | Tipo: Limite. Evidências: vídeo e Monitor Serial. A avaliação considera a soma de pulsos de cada período de 10 s, de modo que períodos parciais no início ou no fim dos sopros podem permanecer em `STATUS_NORMAL`. O valor em L/min registrado durante os sopros corresponde ao equivalente calculado a partir dos pulsos, com o fator de conversão do fabricante, e não à vazão real de ar. O caso valida a regra de falha do firmware, e não a exatidão da medição acima de 30 L/min. |

**Evidência em vídeo:**

[▶ Assistir ao CT31 - Vazão acima de 30 L/min e recuperação](https://youtube.com/shorts/mb1nAd3tjjk)

</details>

<a id="ct32"></a>

<details>
<summary><strong>CT32 - FÍSICO - Janela atrasada e watchdog | Aprovado</strong></summary>

| Campo | Descrição |
|---|---|
| **ID** | CT32 - FÍSICO |
| **Descrição** | Provocar, com alteração temporária do código, um atraso de 16 s e um travamento do `loop()`. |
| **Objetivo** | Validar a falha por janela maior que 15 s e o reinício pelo watchdog. |
| **Pré-condição** | Alteração temporária do código para cada variante, removida ao final. |
| **Procedimento de teste** | 1. Variante A: inserir um atraso de cerca de 16 s no `loop()`.<br>2. Variante B: inserir um laço infinito no `loop()`. |
| **Pós-condição / Resultado esperado** | - Variante A: período com `STATUS_SENSOR_FAULT`, LEDs A + R e LCD `SEM LEITURA`, sem somar ao total.<br>- Variante B: o ESP32 reinicia após cerca de 20 s.<br>**Critério de aprovação:** Na variante A, a falha é sinalizada. Na variante B, `boot_id` aumenta em 1 e a contagem é restaurada do cartão. |
| **Resultado obtido** | <br>**Variante A (janela atrasada):** o atraso provocou STATUS_SENSOR_FAULT, sinalização pelos LEDs amarelo e vermelho e a mensagem SEM LEITURA no LCD, sem incorporar o volume da janela inválida ao acumulado.<br>**Variante B (watchdog):** o ESP32 reiniciou após aproximadamente 20 s de travamento; o boot_id aumentou em 1 e a contagem foi restaurada a partir do cartão. |
| **Status** | Aprovado: todos os resultados esperados das variantes A e B foram alcançados. |
| **Observações** | Tipo: Falha. Evidências: vídeo, imagens e Monitor Serial. |

**Evidência em vídeo:**

[▶ Assistir ao CT32 - Janela atrasada e watchdog](https://www.youtube.com/shorts/ypZ31RsZz1c)

<details>
<summary><strong>Ver evidências fotográficas do CT32</strong></summary>

&nbsp;&nbsp;&nbsp;&nbsp;Clique em uma imagem para abrir o arquivo original.

<table>
  <tr>
    <td align="center" width="50%">
      <a href="../assets/computacao/prototipo-fisico/caso_teste_32/imagem1.png"><img src="../assets/computacao/prototipo-fisico/caso_teste_32/imagem1.png" alt="CT32 - Preparação do ensaio" width="280"></a><br>
      <strong>Preparação do ensaio</strong><br><em>Código e Monitor Serial durante a preparação.</em>
    </td>
    <td align="center" width="50%">
      <a href="../assets/computacao/prototipo-fisico/caso_teste_32/imagem2.png"><img src="../assets/computacao/prototipo-fisico/caso_teste_32/imagem2.png" alt="CT32 - Protótipo durante o ensaio" width="280"></a><br>
      <strong>Protótipo durante o ensaio</strong><br><em>Montagem, LCD e LEDs durante a execução.</em>
    </td>
  </tr>
  <tr>
    <td align="center" width="50%">
      <a href="../assets/computacao/prototipo-fisico/caso_teste_32/imagem3.png"><img src="../assets/computacao/prototipo-fisico/caso_teste_32/imagem3.png" alt="CT32 - Atraso temporário no código" width="280"></a><br>
      <strong>Atraso temporário no código</strong><br><em>Detalhe do atraso de 16 segundos e das leituras no Monitor Serial.</em>
    </td>
    <td align="center" width="50%">
      <a href="../assets/computacao/prototipo-fisico/caso_teste_32/imagem5.png"><img src="../assets/computacao/prototipo-fisico/caso_teste_32/imagem5.png" alt="CT32 - Acompanhamento da execução" width="280"></a><br>
      <strong>Acompanhamento da execução</strong><br><em>Visão do código e do Monitor Serial.</em>
    </td>
  </tr>
</table>

</details>

</details>

<a id="ct33"></a>

<details>
<summary><strong>CT33 - FÍSICO - Falha do LCD (I2C) e recuperação | Aprovado</strong></summary>

| Campo | Descrição |
|---|---|
| **ID** | CT33 - FÍSICO |
| **Descrição** | Desconectar o SDA e, depois, o SCL do LCD e observar a sinalização, a aquisição e a recuperação. |
| **Objetivo** | Verificar a falha do display sem perda de aquisição. |
| **Pré-condição** | Equipamento desligado. |
| **Procedimento de teste** | 1. Variante A: retirar o GPIO 21 (SDA) do LCD. Variante B: recolocar o SDA e retirar o GPIO 22 (SCL).<br>2. Em cada variante, religar, aguardar 2 ciclos, passar água e conferir os registros.<br>3. Desligar, restaurar a conexão, religar, passar água e observar 2 ciclos. |
| **Pós-condição / Resultado esperado** | - Com a falha: LCD sem atualização, LEDs V + Z, Monitor Serial com `LCD=ERRO` e gravação no CSV mantida.<br>- Após a recuperação: LCD atualizado, LED verde e Monitor Serial com `LCD=OK`.<br>**Critério de aprovação:** Falha sinalizada sem interromper a aquisição e exibição recuperada. |
| **Resultado obtido** | **Variante A (GPIO 21, SDA):** ao retirar a conexão, foi observado erro associado ao LCD e o LED azul permaneceu aceso. A condição de erro persistiu durante a passagem de água, enquanto a gravação das medições no CSV foi mantida. Após restaurar a conexão, o sistema voltou ao funcionamento normal.<br>**Variante B (GPIO 22, SCL):** ao retirar a conexão, o erro do LCD voltou a ocorrer e o LED azul permaneceu aceso. A gravação das medições no CSV também foi mantida nessa variante. Após restaurar todas as conexões, o funcionamento normal foi recuperado. |
| **Status** | Aprovado: falha sinalizada, gravação das medições no CSV mantida e funcionamento normal recuperado nas duas variantes. |
| **Observações** | Tipo: Falha. Evidência em vídeo abaixo. Foi confirmada a continuidade da gravação das medições no CSV durante as interrupções de SDA e SCL. O LED azul sinalizou a falha e o funcionamento normal foi recuperado após a restauração das conexões. |

**Evidência em vídeo:**

[▶ Assistir ao CT33 - Falha do LCD (I2C) e recuperação](https://www.youtube.com/shorts/KppoMFEsx0I)

</details>
<a id="ct34"></a>

<details>
<summary><strong>CT34 - FÍSICO - Cartão ausente, inserido e removido | Aprovado no reteste</strong></summary>

| Campo | Descrição |
|---|---|
| **ID** | CT34 - FÍSICO |
| **Descrição** | Ligar sem cartão, inseri-lo e removê-lo com o sistema ligado e conferir a sinalização e a retomada da gravação. |
| **Objetivo** | Verificar a operação sem armazenamento e a retomada da gravação. |
| **Pré-condição** | Cartão com histórico válido. |
| **Procedimento de teste** | 1. Ligar o protótipo completo sem o cartão e aguardar 2 ciclos de aquisição.<br>2. Com o sistema ligado, inserir o cartão e aguardar 3 ciclos.<br>3. Com o sistema ligado, remover o cartão e aguardar 2 ciclos.<br>4. Desligar, recolocar o cartão, religar e aguardar 3 ciclos. |
| **Pós-condição / Resultado esperado** | - Sem cartão: LCD `SD: ERRO` e, depois, `SD!` na linha 2, os ciclos de aquisição continuam, LEDs V + A e Monitor Serial com `SD=ERRO`.<br>- Cartão inserido: `SD!` some e as gravações recomeçam, com lacuna visível em `amostra`.<br>- Cartão removido: `SD!`, V + A e `SD=ERRO`.<br>- Final: `SD=OK` e novas linhas acrescentadas.<br>**Critério de aprovação:** Nenhum travamento nem reinício do ESP32 e histórico sem apagar nem duplicar. |
| **Resultado obtido** | Na primeira execução, o cartão não foi reconhecido em nenhum momento devido a mau contato nos fios do módulo SD. Após reencaixar os fios, a equipe repetiu o teste.<br><br>Na segunda execução, ao ligar sem o cartão, o sistema sinalizou `SD!` no LCD e `SD=ERRO` no Monitor Serial e continuou medindo. Ao inserir o cartão com o sistema ligado, as gravações recomeçaram com lacuna visível em `amostra` e, ao removê-lo, a sinalização de erro voltou sem travamento. Porém, ao desligar, recolocar o cartão e religar, o `SD!` permaneceu e nenhuma linha nova foi gravada. Ao verificar o cartão no computador, a equipe constatou que o histórico anterior estava intacto, mas que a primeira linha gravada após a inserção repetiu a amostra 5 de um boot anterior. A partir da linha seguinte, a numeração saltou para 99.<br><br>**Reteste com o protótipo completo:** sem o cartão, o ESP32 continuou os ciclos de aquisição e sinalizou `SD!` no LCD, LEDs V + A e `SD=ERRO` no Monitor Serial. A inserção do cartão retomou a gravação com lacuna nas amostras do período sem cartão. A remoção voltou a sinalizar erro, sem travamento ou reinício inesperado. Após o desligamento previsto, a reinserção e a religação, o Monitor Serial mostrou `SD=OK` e novas linhas foram acrescentadas ao histórico, sem apagar nem duplicar registros. |
| **Status** | Aprovado no reteste |
| **Observações** | Tipo: Falha. Evidências: vídeos da execução inicial e do reteste. |

**Evidência em vídeo:**

- [▶ Execução original do CT34 - Cartão ausente, inserido e removido](https://www.youtube.com/shorts/A6SG70uzJw8)
- [▶ Reteste do CT34 - Ciclo do protótipo completo](https://youtube.com/shorts/nvyhuoR3uVA?is=GHfgTIH3Yu-7lYMw)

</details>

<a id="ct35"></a>

<details>
<summary><strong>CT35 - FÍSICO - Interrupção da linha MISO do microSD (GPIO 19) | Aprovado no reteste</strong></summary>

| Campo | Descrição |
|---|---|
| **ID** | CT35 - FÍSICO |
| **Descrição** | Interromper a comunicação com o microSD desconectando apenas o fio MISO, ligado ao GPIO 19 do ESP32. |
| **Objetivo** | Verificar se o protótipo completo continua coletando quando a linha MISO está desconectada e se a gravação é retomada após restabelecer a conexão. |
| **Pré-condição** | Protótipo completo desligado e cartão microSD inserido. |
| **Procedimento de teste** | 1. Desconectar o fio MISO (GPIO 19).<br>2. Ligar o protótipo completo e observar dois ciclos de aquisição.<br>3. Reconectar o fio MISO e conferir a sinalização e a retomada da gravação. |
| **Pós-condição / Resultado esperado** | Com o MISO desconectado, a aquisição continua sem travamento, o LCD mostra `SD!`, os LEDs verde e amarelo sinalizam a falha e o Monitor Serial mostra `SD=ERRO`. Após a reconexão, o Monitor Serial mostra `SD=OK` e a gravação é retomada. |
| **Resultado obtido** | Com o fio MISO (GPIO 19) desconectado, o protótipo completo continuou coletando dados sem travar, e o Monitor Serial exibiu `SD=ERRO`. Após reconectar o fio, o Monitor Serial exibiu `SD=OK`, e o microSD voltou a gravar novas amostras. |
| **Status** | Aprovado no reteste |
| **Observações** | Tipo: Falha de comunicação SPI. |

**Evidências**

- [▶ Assistir ao reteste do CT35 - Linha MISO (GPIO 19)](https://youtube.com/shorts/xn3IQdpWp40?is=jT_MkBPZYTFOxsjE)
- [Foto da linha MISO desconectada no ensaio anterior](../assets/computacao/prototipo-fisico/caso_teste_35/linha_miso_desconectada.jpeg)

</details>

<a id="ct36"></a>

<details>
<summary><strong>CT36 - FÍSICO - Fio de sinal do sensor desconectado | Aprovado</strong></summary>

| Campo | Descrição |
|---|---|
| **ID** | CT36 - FÍSICO |
| **Descrição** | Desconectar o fio de sinal (amarelo) com o ESP32 ligado, passar água, reconectar o fio e passar água por dois ciclos. |
| **Objetivo** | Documentar o comportamento do firmware com a perda do sinal do sensor e a retomada do registro após a reconexão. |
| **Pré-condição** | ESP32 ligado e GPIO 27 referenciado ao GND pelo divisor. |
| **Procedimento de teste** | 1. Retirar o fio amarelo, preservando o divisor e o GPIO 27.<br>2. Passar água e observar o Monitor Serial.<br>3. Reconectar o fio amarelo, com o ESP32 ainda ligado.<br>4. Passar água por dois ciclos e confirmar o registro. |
| **Pós-condição / Resultado esperado** | - Com o fio fora, a água que passa não é registrada e a vazão permanece em 0.<br>- O LED verde permanece aceso, pois o firmware não reconhece se o sensor está conectado (limitação conhecida).<br>**Critério de aprovação:** Vazão em 0 com o fio desconectado e registro normal da água após a reconexão. |
| **Resultado obtido** | Com o fio desconectado e água passando, a vazão permaneceu em 0, a água não foi registrada e o LED verde permaneceu aceso. Após a reconexão, com o ESP32 ainda ligado, a água passada por dois ciclos foi registrada. |
| **Status** | Aprovado |
| **Observações** | Tipo: Falha. Evidências: vídeo e Monitor Serial. O aviso de vazão abaixo de 1 L/min exibido no instante da retirada do fio decorreu do manuseio do conector e não integra o resultado do teste. |

**Evidência em vídeo:**

[▶ Assistir ao CT36 - Fio de sinal do sensor desconectado](https://youtube.com/shorts/lDoCR3AOp-k)

</details>

<a id="ct37"></a>

<details>
<summary><strong>CT37 - FÍSICO - Falhas simultâneas de LCD e SD | Aprovado</strong></summary>

| Campo | Descrição |
|---|---|
| **ID** | CT37 - FÍSICO |
| **Descrição** | Desconectar o SDA do LCD e remover o cartão ao mesmo tempo e observar a alternância das sinalizações. |
| **Objetivo** | Verificar a sinalização de múltiplas falhas ao mesmo tempo. |
| **Pré-condição** | Equipamento desligado. |
| **Procedimento de teste** | 1. Retirar o GPIO 21 (SDA) e remover o cartão.<br>2. Religar e passar água.<br>3. Observar por 30 s e conferir o Monitor Serial.<br>4. Desligar, restaurar as conexões e conferir o funcionamento. |
| **Pós-condição / Resultado esperado** | - Aquisição continua, Monitor Serial com `LCD=ERRO` e `SD=ERRO`, e LEDs alternando entre V + Z e V + A a cada cerca de 2 s.<br>**Critério de aprovação:** Ambas as falhas representadas e aquisição mantida. |
| **Resultado obtido** | Com o fio do GPIO 21 (SDA do LCD) desconectado e o cartão microSD removido, os LEDs azul e amarelo alternaram, enquanto os LEDs verde e branco permaneceram acesos. O Monitor Serial apresentou erros de LCD e SD. Confirmou-se que a aquisição continuou durante a falha, com atualização da contagem e do acumulado na RAM durante a passagem de água. Após restaurar a conexão do SDA e recolocar o cartão, o sistema voltou ao funcionamento normal. |
| **Status** | Aprovado: ambas as falhas foram sinalizadas, a aquisição foi mantida e o funcionamento normal foi recuperado após restaurar as conexões. |
| **Observações** | Tipo: Falha. Evidência em vídeo abaixo. O LED branco permaneceu aceso, identificando o perfil de água. A continuidade da aquisição durante a indisponibilidade de LCD e SD foi confirmada pela equipe. Com o cartão removido, não se espera gravação no CSV durante esse intervalo. |

**Evidência em vídeo:**

[▶ Assistir ao CT37 - Falhas simultâneas de LCD e SD](https://www.youtube.com/shorts/vT2m4JVR98A)

</details>

<a id="ct38"></a>

<details>
<summary><strong>CT38 - FÍSICO - Identificação do perfil de água (LED branco) | Aprovado</strong></summary>

| Campo | Descrição |
|---|---|
| **ID** | CT38 - FÍSICO |
| **Descrição** | Conferir que o LED branco permanece aceso no perfil de água, com e sem fluxo. |
| **Objetivo** | Verificar que o LED branco representa o perfil de água, independente do fluxo. |
| **Pré-condição** | `PERFIL_AGUA` definido em `config.h`. |
| **Procedimento de teste** | 1. Confirmar o perfil compilado por informação independente do LED (`config.h` ou Monitor Serial).<br>2. Observar o LED branco sem fluxo.<br>3. Passar água e observar.<br>4. Fechar a água e observar novamente. |
| **Pós-condição / Resultado esperado** | - LED branco aceso com e sem fluxo, LED verde e medições compatíveis com água.<br>**Critério de aprovação:** Indicação coerente com o perfil e independente do fluxo. |
| **Resultado obtido** | A equipe verificou que a configuração em config.h corresponde ao sensor de água instalado. O LED branco permaneceu aceso tanto durante a passagem de água quanto sem fluxo, indicando o perfil de água selecionado independentemente da presença de consumo. |
| **Status** | Aprovado: configuração compatível com o sensor de água e LED branco aceso com e sem fluxo. |
| **Observações** | Tipo: Sucesso. Evidência: vídeo do LED branco. |

**Evidência em vídeo:**

[▶ Assistir ao CT38 - Identificação do perfil de água (LED branco)](https://www.youtube.com/shorts/UvBiL8HfiME)

</details>

<br>
&nbsp;&nbsp;&nbsp;&nbsp;Nota: não há caso de teste que exija a detecção automática de fio rompido, desconexão ou circuito aberto no sensor, porque o firmware não consegue distinguir esses defeitos de um período sem consumo. O YF-S201 só altera o nível do GPIO 27 quando há passagem de água, e, sem fluxo, o sinal permanece parado tanto com o sensor ligado quanto com o fio rompido. Com o hardware atual, essa distinção só seria possível com circuito adicional de supervisão da linha. O CT36 registra esse comportamento como limitação conhecida, e o aviso de inatividade prolongada será tratado na plataforma.

&nbsp;&nbsp;&nbsp;&nbsp;Não foi incluído caso de teste para o detector de bomba ligada sem pulsos, porque ele não foi implementado.

### 3.4.3. Protótipo do Projeto com MQTT e I2C

&nbsp;&nbsp;&nbsp;&nbsp;Nesta etapa, o protótipo físico da seção 3.4.2 recebe cinco sensores (Figura 16):

- **Sensor de vazamento:** detecta a presença de água no piso junto aos equipamentos (`GPIO 34`);
- **Sensor de energia (`SCT-013-030`):** mede a corrente elétrica consumida por um equipamento (`GPIO 39`);
- **Sensor de temperatura e umidade (`AHT10`):** mede as condições do ambiente (`Wire1` `GPIO 16/17`, `0x38`);
- **Sensor de presença (`VL53L0X`):** conta as passagens de pessoas por uma porta ou corredor (`Wire1` `GPIO 16/17`, `0x29`);
- **Sensor de tensão (`ZMPT101B`):** mede a tensão da rede e completa o sensor de energia no cálculo da potência (`GPIO 36`).

<div align="center">
<sub>Figura 16 – Protótipo de bancada com todos os sensores integrados (MQTT e I2C)</sub><br>
<a href="../assets/computacao/prototipo-mqtt/prototipo-completo.jpg"><img src="../assets/computacao/prototipo-mqtt/prototipo-completo.jpg" alt="Protótipo de bancada com ESP32, LEDs, botão, LCD I2C, módulo microSD e os sensores de vazão, vazamento, corrente, tensão, temperatura e umidade e presença" width="420"></a><br>
<sup>Fonte: elaborado pelos autores (2026).</sup>
</div>

&nbsp;&nbsp;&nbsp;&nbsp;O LCD I2C ganha telas para cada sensor, trocada por um botão com *debouncing* por hardware (filtro RC de 2 × 10 kΩ e 100 nF no `GPIO 35`), e o ESP32 se conecta ao Wi-Fi e a um broker MQTT, publica as leituras e o evento do botão e assina um tópico de comando que atua sobre um LED. As subseções 3.4.3.1 a 3.4.3.20 registram o objetivo, a ligação, o funcionamento e as limitações de cada sensor, e as subseções 3.4.3.21 a 3.4.3.24 fazem o mesmo para a comunicação MQTT. Os casos de teste, **CT39 a CT54**, continuam a numeração da seção 3.4.2 e descrevem a configuração do ambiente, a ação do usuário e a resposta esperada do sistema, em situações de sucesso e de falha.

&nbsp;&nbsp;&nbsp;&nbsp;As situações partem da rotina das personas (seção 3.2.1). O técnico Marcos Oliveira precisa confiar no que o dispositivo mostra na casa de máquinas, mesmo com sinal fraco, e a JLL precisa que uma leitura com falha nunca seja confundida com uma medição real ([**RN08**](#rn08)) nem se perca quando a rede cai ([**RN07**](#rn07)). Cada caso indica a funcionalidade e os requisitos que valida. Os casos executados registram o resultado obtido, o status e o vídeo de evidência.

#### 3.4.3.1. Objetivo do sensor de vazamento

&nbsp;&nbsp;&nbsp;&nbsp;No protótipo da sprint 2, o vazamento só podia ser inferido pelo consumo: a suspeita surge quando a vazão não chega a zero por períodos seguidos (RP12), e essa análise fica a cargo da plataforma. Esse método não percebe gotejamentos com vazão abaixo do mínimo que o YF-S201 consegue medir, nem a água que não passa pelo hidrômetro, como o transbordamento da bandeja de condensado de um equipamento de HVAC. O sensor de vazamento detecta a água diretamente no ponto em que ela se acumula.

&nbsp;&nbsp;&nbsp;&nbsp;O sensor responde a uma dor da jornada atual do técnico Marcos Oliveira, que só percebe um vazamento ao avistar poças no piso ou ouvir o gotejamento, e para quem os vazamentos da madrugada passam despercebidos (seção 3.2.2). A presença de água faz parte das grandezas do RF04.

#### 3.4.3.2. Montagem e ligação do sensor de vazamento

&nbsp;&nbsp;&nbsp;&nbsp;O sensor é um módulo sensor de nível de água, com trilhas expostas, saída analógica e alimentação de 3 a 5 V. Embora seja vendido para medir o nível de um líquido, aqui ele funciona como detector de vazamento: na instalação, fica deitado no piso junto ao equipamento, e, na bancada, está encaixado na protoboard para os ensaios. O módulo tem três pinos: alimentação (+), terra (−) e sinal analógico (S). Na bancada, ele é alimentado pelo pino de 3,3 V do ESP32, compartilha o GND dos demais componentes e tem o sinal ligado ao GPIO 34, conforme a Tabela 21 e a Figura 17. O GPIO 34 estava livre, funciona apenas como entrada e pertence ao conversor ADC1, que continua disponível com o Wi-Fi ativo.

<div align="center">
<sub>Tabela 21 – Ligação do sensor de vazamento ao ESP32</sub>
</div>

| Pino do sensor | Ligação no ESP32 | Função |
|---|---|---|
| + | 3,3 V | Alimentar o módulo |
| − | GND comum | Referência compartilhada com os demais componentes |
| S | GPIO 34 | Enviar a tensão proporcional à área molhada |

<div align="center">
<sup>Fonte: elaborado pelos autores (2026).</sup>
</div>

<div align="center">
<sub>Figura 17 – Protótipo físico com o sensor de vazamento ligado ao ESP32</sub><br>
<a href="../assets/computacao/prototipo-fisico/sensor-vazamento.png"><img src="../assets/computacao/prototipo-fisico/sensor-vazamento.png" alt="Montagem em protoboard com o módulo sensor de nível de água ligado ao ESP32, ao lado dos LEDs e do módulo microSD" width="420"></a><br>
<sup>Fonte: elaborado pelos autores (2026). As conexões estão descritas no guia de montagem.</sup>
</div>

&nbsp;&nbsp;&nbsp;&nbsp;A alimentação em 3,3 V, dentro da faixa de 3 a 5 V do módulo, mantém a tensão no pino S abaixo do limite de entrada do ESP32, mesmo com a placa totalmente molhada, e dispensa a adequação de nível usada no YF-S201. Ela também mantém o sinal dentro da faixa de leitura do conversor, que, com alimentação de 5 V, deixaria de distinguir as leituras com muita água. As instruções de ligação estão no [guia de montagem](outros/montagem-prototipo-fisico.md#sensor-de-vazamento), junto às dos demais componentes.

#### 3.4.3.3. Funcionamento do sensor de vazamento

&nbsp;&nbsp;&nbsp;&nbsp;Com a placa seca, as trilhas expostas não conduzem entre si. Ao entrar em contato com a água, elas passam a conduzir, e a tensão no pino S aumenta conforme a área molhada. O ESP32 converte essa tensão em um valor de 0 a 4.095, pelo conversor analógico-digital de 12 bits: valores próximos de zero indicam a placa seca, e valores maiores indicam a presença de água. O estado molhado é assumido a partir de 500 mV e a placa volta ao estado seco abaixo de 300 mV, limiares obtidos por medição da equipe na bancada. A cada ciclo, o LCD mostra `SECO` ou `MOLHADO` com o sinal em mV e o aviso `VAZAMENTO!`, o CSV `/telemetria_vazamento.csv` registra o sinal e o estado, e um sinal instável, típico de sensor solto, acende o LED vermelho.

#### 3.4.3.4. Limitações do sensor de vazamento

&nbsp;&nbsp;&nbsp;&nbsp;Permanecem as seguintes limitações:

- **Corrosão das trilhas:** a corrente entre as trilhas molhadas provoca eletrólise e desgasta a placa com o tempo. A alimentação contínua é aceitável na bancada, mas a versão de campo deve alimentar o sensor apenas no momento da leitura ou usar eletrodos resistentes à corrosão;
- **Detecção pontual:** o sensor percebe apenas a água que alcança a área das trilhas, o que exige instalá-lo no ponto mais baixo junto ao equipamento monitorado;
- **Leituras sem vazamento:** condensação e respingos podem gerar valores acima de zero sem que haja vazamento, o que exige um limiar calibrado na bancada.

#### 3.4.3.5. Objetivo do sensor de energia

&nbsp;&nbsp;&nbsp;&nbsp;O sensor de energia mede a corrente elétrica consumida por um equipamento, grandeza prevista no RF04 (corrente eficaz, em A) e base do consumo de energia em kWh. Junto com a água, a energia forma o segundo eixo de utilidades da plataforma, usado na consolidação diária (RF10) e nos indicadores de consumo por área e por ocupante (RF12). Em bombas e equipamentos de HVAC, uma corrente acima do normal também indica sobrecarga ou desgaste, avaliada nos alertas do RF08.

#### 3.4.3.6. Montagem e ligação do sensor de energia

&nbsp;&nbsp;&nbsp;&nbsp;O sensor é um transformador de corrente não invasivo SCT-013 30A/1V, com resistor de carga interno: para uma corrente de 30 A RMS no condutor abraçado, ele entrega 1 V RMS. A instalação é não invasiva, como exige a RN03, pois o sensor abraça um único condutor da carga, sem cortar nem desligar a fiação. O plugue do sensor é ligado a um jack P2 de 3 pinos na protoboard. A ponta do jack vai ao pino VN, e a manga, a um nó de polarização formado por um divisor de tensão com capacitor, conforme a Tabela 22 e a Figura 18.

<div align="center">
<sub>Tabela 22 – Ligação do sensor de energia ao ESP32</sub>
</div>

| Componente | Ligação | Função |
|---|---|---|
| SCT-013 30A/1V | Plugue no jack P2 de 3 pinos | Medir a corrente do condutor abraçado |
| Ponta (tip) do jack | Pino VN | Enviar o sinal da corrente |
| Manga do jack | Nó de polarização (cerca de 1,34 V) | Servir de referência para o sinal |
| Resistor de 10 kΩ | Do 3,3 V ao nó de polarização | Formar o divisor de tensão |
| Resistor de 6,8 kΩ | Do nó de polarização ao GND | Formar o divisor de tensão |
| Capacitor de 10 µF | Do nó de polarização ao GND, com o polo negativo no GND | Estabilizar o nível de polarização |

<div align="center">
<sup>Fonte: elaborado pelos autores (2026).</sup>
</div>

&nbsp;&nbsp;&nbsp;&nbsp;O sinal do SCT-013 é alternado e fica negativo em metade de cada ciclo da rede, mas o ESP32 só lê tensões positivas. O divisor, ligado ao 3,3 V, e não ao 5 V, desloca o sinal para cerca de 1,34 V, perto do meio da faixa de leitura do conversor, e o capacitor estabiliza esse nível. O pino VN, identificado como GPIO 39 no firmware, estava livre, funciona apenas como entrada e pertence ao ADC1, que continua disponível com o Wi-Fi ativo. As instruções de ligação estão no [guia de montagem](outros/montagem-prototipo-fisico.md#sensor-de-corrente-sct-013-30a1v), junto às dos demais componentes.

<div align="center">
<sub>Figura 18 – Sensor de energia SCT-013 ligado à protoboard por jack P2</sub><br>
<a href="../assets/computacao/prototipo-fisico/sensor-energia.png"><img src="../assets/computacao/prototipo-fisico/sensor-energia.png" alt="Sensor de corrente SCT-013 30A/1V com plugue ligado a um jack P2, cujos fios seguem para o divisor de polarização na protoboard do ESP32" width="420"></a><br>
<sup>Fonte: elaborado pelos autores (2026). As conexões estão descritas no guia de montagem.</sup>
</div>

#### 3.4.3.7. Funcionamento do sensor de energia

&nbsp;&nbsp;&nbsp;&nbsp;A corrente no condutor abraçado induz no SCT-013 uma tensão proporcional, de 1 V RMS para 30 A RMS, que oscila em torno do nível de polarização de 1,34 V. O ESP32 lê esse sinal várias vezes a cada ciclo da rede, retira o nível de polarização e calcula o valor eficaz (RMS) da corrente. A leitura muda ao ligar e desligar uma carga de teste, o que confirma a ligação. Amostras fora da faixa em que o conversor do ESP32 é confiável são marcadas como falha, como exige a RN08. Os limites dessa faixa e do nível de polarização estão no guia de montagem.

#### 3.4.3.8. Limitações do sensor de energia

&nbsp;&nbsp;&nbsp;&nbsp;Permanecem as seguintes limitações:

- **Faixa de medição:** com o nível de polarização em cerca de 1,34 V, a medição vai até cerca de 24 A RMS. Acima disso, o período é marcado como falha;
- **Condutor único:** o sensor deve abraçar apenas um condutor. Abraçado ao cabo inteiro, com fase e neutro juntos, as correntes se anulam e a leitura fica próxima de zero;
- **Segurança da bancada:** os ensaios usam uma carga controlada, e o protótipo não é ligado diretamente à rede elétrica sem supervisão e isolamento adequados;
- **Energia em kWh:** a corrente, sozinha, não fornece a energia consumida, que depende também da tensão. O cálculo em kWh combina o SCT-013 com o sensor de tensão (seção 3.4.3.18).

#### 3.4.3.9. Objetivo do sensor de temperatura e umidade

&nbsp;&nbsp;&nbsp;&nbsp;O sensor mede a temperatura e a umidade do ambiente, grandezas previstas no RF04 (°C e %), ajudando a interpretar o funcionamento do HVAC, ativo prioritário da RN03: um ambiente que não esfria ou continua úmido enquanto o equipamento está em operação indica perda de desempenho.

#### 3.4.3.10. Montagem e ligação do sensor de temperatura e umidade

&nbsp;&nbsp;&nbsp;&nbsp;O sensor é um módulo AHT10, que mede temperatura e umidade relativa e se comunica por I2C, no endereço fixo `0x38`. Ele substituiu a placa GY-BME/P280 usada inicialmente, que veio com o chip BMP280 e não media a umidade exigida pelo RF04. O módulo fica no segundo barramento I2C do ESP32, nos GPIO 16 e 17, separado do LCD e compartilhado com o sensor de presença, e é alimentado em 3,3 V, conforme a Tabela 23 e a Figura 19.

<div align="center">
<sub>Tabela 23 – Ligação do sensor de temperatura e umidade ao ESP32</sub>
</div>

| Pino do módulo | Ligação no ESP32 | Função |
|---|---|---|
| VIN | 3,3 V | Alimentar o módulo |
| GND | GND comum | Referência compartilhada com os demais componentes |
| SDA | GPIO 16 | Transmitir os dados do I2C |
| SCL | GPIO 17 | Transmitir o relógio do I2C |

<div align="center">
<sup>Fonte: elaborado pelos autores (2026).</sup>
</div>

&nbsp;&nbsp;&nbsp;&nbsp;A alimentação em 3,3 V mantém as linhas SDA e SCL, ligadas aos resistores de pull-up do próprio módulo, no nível aceito pelo ESP32. O barramento do LCD não é usado porque o adaptador do display tem resistores de pull-up para 5 V. No segundo barramento, o endereço `0x38` não conflita com o do sensor de presença (`0x29`), e o firmware coordena o acesso dos dois sensores para que uma leitura não interfira na outra. Os GPIO 16 e 17 estão livres no módulo ESP32-WROOM-32U usado na bancada. As instruções de ligação estão no [guia de montagem](outros/montagem-prototipo-fisico.md#sensor-ambiental-aht10), junto às dos demais componentes.

<div align="center">
<sub>Figura 19 – Sensor de temperatura e umidade AHT10 ligado à protoboard</sub><br>
<a href="../assets/computacao/prototipo-fisico/sensor-temperatura-umidade.png"><img src="../assets/computacao/prototipo-fisico/sensor-temperatura-umidade.png" alt="Módulo AHT10 encaixado na protoboard e ligado ao ESP32 pelos pinos VIN, GND, SDA e SCL" width="420"></a><br>
<sup>Fonte: elaborado pelos autores (2026).</sup>
</div>

#### 3.4.3.11. Funcionamento do sensor de temperatura e umidade

&nbsp;&nbsp;&nbsp;&nbsp;O AHT10 mede a umidade por um elemento capacitivo e a temperatura por um sensor integrado, e entrega os dois valores já convertidos pelo I2C. O ESP32 solicita uma medição, aguarda a conversão e lê a temperatura, em °C, e a umidade relativa, em %. O firmware aceita de -40 a 85 °C e de 0 a 100 %, mostra `T:` e `U:` no LCD, grava em `/telemetria_ambiente.csv` e, em falha, mostra `SEM LEITURA` e grava os últimos valores válidos com `STATUS_SENSOR_FAULT` (RN08).

#### 3.4.3.12. Limitações do sensor de temperatura e umidade

&nbsp;&nbsp;&nbsp;&nbsp;Permanecem as seguintes limitações:

- **Posição do módulo:** o sensor mede o ar ao seu redor. Perto do ESP32 ou de outros componentes que aquecem, a temperatura pode ficar acima da do ambiente e a umidade, abaixo, o que exige afastá-lo dessas fontes de calor e de respingos;
- **Barramento compartilhado:** o AHT10 divide o `Wire1` com o VL53L0X. A bancada deve ser observada em execuções longas, e, se isso ocorrer, o sensor pode ser reiniciado pelo firmware ou passar a um barramento próprio;
- **Pinos do módulo:** em módulos ESP32-WROVER, os GPIO 16 e 17 são ocupados pela memória PSRAM, e o sensor precisaria de outros pinos.

#### 3.4.3.13. Objetivo do sensor de presença

&nbsp;&nbsp;&nbsp;&nbsp;O sensor de presença conta as passagens de pessoas por uma porta ou corredor, base da contagem de pessoas prevista no RF04. A normalização do consumo por ocupante usa a média de colaboradores registrada no cadastro do edifício ([**RN05**](#rn05), [**RF12**](#rf12)). A contagem é feita por distância a laser, sem câmera e sem identificar ninguém, como prevê a política de privacidade (seção 3.1.6.3).

#### 3.4.3.14. Montagem e ligação do sensor de presença

&nbsp;&nbsp;&nbsp;&nbsp;O sensor é a placa VL53L0X, um sensor de distância a laser por tempo de voo (ToF), com comunicação I2C no endereço `0x29`. Ele divide o segundo barramento I2C do ESP32, nos GPIO 16 e 17, com o sensor de temperatura e umidade, e é alimentado em 3,3 V. Dos seis pinos da placa, quatro são ligados, conforme a Tabela 24 e a Figura 20.

<div align="center">
<sub>Tabela 24 – Ligação do sensor de presença ao ESP32</sub>
</div>

| Pino da placa | Ligação no ESP32 | Função |
|---|---|---|
| VIN | 3,3 V | Alimentar a placa |
| GND | GND comum | Referência compartilhada com os demais componentes |
| SDA | GPIO 16 | Transmitir os dados do I2C |
| SCL | GPIO 17 | Transmitir o relógio do I2C |

<div align="center">
<sup>Fonte: elaborado pelos autores (2026).</sup>
</div>

&nbsp;&nbsp;&nbsp;&nbsp;Os pinos XSHUT e GPIO1 ficam sem ligação: o XSHUT serviria para desligar o sensor ou trocar seu endereço, e o GPIO1, para avisar o ESP32 de uma nova medição, recursos que o firmware não utiliza. O endereço `0x29` não conflita com o do sensor de temperatura e umidade (`0x38`), e o firmware coordena o acesso dos dois sensores ao barramento. Na instalação, o sensor fica na lateral de uma porta ou corredor, com o feixe atravessando a passagem.

<div align="center">
<sub>Figura 20 – Sensor de presença VL53L0X ligado à protoboard</sub><br>
<a href="../assets/computacao/prototipo-fisico/sensor-presenca.png"><img src="../assets/computacao/prototipo-fisico/sensor-presenca.png" alt="Placa VL53L0X encaixada na protoboard e ligada ao ESP32 pelos pinos VIN, GND, SCL e SDA, com XSHUT e GPIO1 sem ligação" width="420"></a><br>
<sup>Fonte: elaborado pelos autores (2026).</sup>
</div>

#### 3.4.3.15. Funcionamento do sensor de presença

&nbsp;&nbsp;&nbsp;&nbsp;O VL53L0X mede continuamente a distância até o objeto à sua frente, a cada 50 ms. Quando a distância fica abaixo de um limiar, ajustado à largura da passagem, por duas leituras seguidas, o firmware conta uma passagem, e a próxima só é contada depois que o feixe volta a ficar livre. Ao fim de cada período de 10 s, o total de passagens é registrado no CSV e mostrado no LCD. Um sensor sem resposta, com erro de leitura ou sem nenhuma leitura no período é marcado como falha, como exige a RN08.

#### 3.4.3.16. Limitações do sensor de presença

&nbsp;&nbsp;&nbsp;&nbsp;Permanecem as seguintes limitações:

- **Passagens, e não ocupação:** com um único sensor, não há como saber o sentido do movimento, então o firmware conta passagens, e não entradas, saídas ou o número de pessoas no ambiente. A ocupação prevista no RF04 e usada na normalização per capita da RN05 exigiria dois sensores em sequência ou um sensor com múltiplas zonas (o `VL53L0X` listado no BOM mede apenas distância em zona única). Na implementação atual, o cálculo per capita usa a ocupação cadastrada;
- **Pessoas muito próximas:** duas pessoas que passam juntas podem ser contadas como uma, e uma pessoa parada no feixe conta uma única vez;
- **Limiar de distância:** o limiar depende da largura da passagem e precisa ser ajustado na bancada e em cada instalação.

#### 3.4.3.17. Objetivo do sensor de tensão

&nbsp;&nbsp;&nbsp;&nbsp;O sensor de tensão mede a tensão da rede que alimenta o equipamento e completa o sensor de energia. Com a tensão e a corrente medidas ao mesmo tempo, o firmware calcula a potência ativa e o consumo de energia em kWh previsto no RF04 (o firmware publica em Wh, e a plataforma converte para kWh), sem depender de uma tensão nominal fixa. Esse consumo é a base da consolidação diária (RF10) e dos indicadores de energia por área e por ocupante (RF12).

#### 3.4.3.18. Montagem e ligação do sensor de tensão

&nbsp;&nbsp;&nbsp;&nbsp;O sensor é o módulo ZMPT101B, formado por um transformador de tensão, que isola a rede do circuito do ESP32, e por um amplificador LM358, com ganho ajustável pelo trimpot da placa. O módulo é alimentado em 5 V, e sua saída chega ao pino VP do ESP32 por um divisor de tensão. O borne de entrada do transformador é ligado à fase e ao neutro da tomada por um cabo com plugue, conforme a Tabela 25 e a Figura 21.

<div align="center">
<sub>Tabela 25 – Ligação do sensor de tensão ao ESP32</sub>
</div>

| Componente | Ligação | Função |
|---|---|---|
| VCC do módulo | 5 V (VIN) | Alimentar o módulo |
| GND do módulo | GND comum | Referência compartilhada com os demais componentes |
| Resistor de 10 kΩ | Da saída OUT ao pino VP | Formar o divisor de tensão |
| Resistor de 10 kΩ | Do pino VP ao GND | Formar o divisor de tensão |
| Borne do primário | Fase e neutro da rede, por cabo com plugue | Receber a tensão a ser medida |

<div align="center">
<sup>Fonte: elaborado pelos autores (2026).</sup>
</div>

&nbsp;&nbsp;&nbsp;&nbsp;Alimentado em 5 V, o LM358 entrega uma saída centrada perto do meio da alimentação, que pode ultrapassar a faixa confiável do conversor do ESP32. O divisor reduz essa saída à metade, e o nível medido na bancada ficou em cerca de 1 V. O pino VP, identificado como GPIO 36 no firmware, estava livre, funciona apenas como entrada e pertence ao ADC1, que continua disponível com o Wi-Fi ativo.

&nbsp;&nbsp;&nbsp;&nbsp;O borne do primário fica na tensão da rede. A montagem e a desmontagem são feitas com a tomada desenergizada, o borne permanece isolado e a placa não é tocada enquanto estiver energizada. O transformador isola o ESP32 da rede, e o GND do ESP32 nunca é ligado à rede. As instruções de ligação e de calibração estão no [guia de montagem](outros/montagem-prototipo-fisico.md#sensor-de-tensão-zmpt101b), junto às dos demais componentes.

<div align="center">
<sub>Figura 21 – Sensor de tensão ZMPT101B ligado à protoboard</sub><br>
<a href="../assets/computacao/prototipo-fisico/sensor-tensao.png"><img src="../assets/computacao/prototipo-fisico/sensor-tensao.png" alt="Módulo ZMPT101B ligado à protoboard do ESP32 pelos fios de alimentação e de sinal, com o borne do primário em primeiro plano" width="420"></a><br>
<sup>Fonte: elaborado pelos autores (2026). As conexões estão descritas no guia de montagem.</sup>
</div>

#### 3.4.3.19. Funcionamento do sensor de tensão

&nbsp;&nbsp;&nbsp;&nbsp;O transformador reduz a tensão da rede a um sinal pequeno e isolado, que o LM358 amplifica em torno de um nível de polarização. A cada segundo, o ESP32 amostra a tensão e a corrente de forma alternada durante 10 ciclos da rede e calcula a tensão eficaz (RMS). A potência ativa é a média do produto instantâneo da tensão pela corrente, e a energia de cada período é essa potência multiplicada pela duração do período. A cada 10 s, a tensão, a corrente, a potência e a energia acumulada são registradas no CSV e mostradas no LCD. Amostras fora da faixa confiável do conversor, um nível de polarização fora do esperado ou uma tensão acima de 250 V são marcados como falha, como exige a RN08, e a energia desse período não entra no total.

#### 3.4.3.20. Limitações do sensor de tensão

&nbsp;&nbsp;&nbsp;&nbsp;Permanecem as seguintes limitações:

- **Segurança:** o primário fica na tensão da rede, por isso os ensaios na tomada só podem ser feitos com supervisão, com o borne isolado e com a montagem feita com a tomada desenergizada;
- **Calibração:** o ganho do trimpot e o fator de conversão da tensão precisam ser calibrados com um multímetro na mesma tomada, e qualquer ajuste do trimpot exige refazer a calibração; no firmware atual, os fatores de calibração da corrente e da tensão ainda são provisórios (`sensor_energia.cpp`), por isso os valores de tensão, potência e energia dos CT48 e CT50 não estão calibrados;
- **Saturação do amplificador:** o LM358 não leva a saída até a tensão de alimentação, e um ganho alto demais corta os picos do sinal, o que exige ajustar o trimpot até a excursão indicada no guia de montagem;
- **Rede monofásica:** o módulo mede uma única fase. Equipamentos trifásicos, como muitos *chillers*, exigiriam um sensor de tensão e um de corrente por fase.

#### 3.4.3.21. Objetivo da comunicação MQTT

&nbsp;&nbsp;&nbsp;&nbsp;A comunicação MQTT leva as leituras do dispositivo até a plataforma em nuvem ([**RF05**](#rf05)) e permite que os alertas cheguem aos usuários em tempo real ([**RF07**](#rf07)). O ESP32 conecta-se ao Wi-Fi e ao broker, com reconexão automática e convenção de tópicos definida, publica as leituras de cada ciclo e o evento do botão e assina um tópico de comando, que liga e desliga um alerta nos LEDs.

#### 3.4.3.22. Configuração do broker e do cliente de testes

&nbsp;&nbsp;&nbsp;&nbsp;O broker é o EMQX Cloud no plano Serverless, gratuito, escolhido na seção 3.3.5. O deployment `jll-ecofluxo` fica na região `us-east-1` da AWS, com limite de gasto zerado: se a cota mensal gratuita (1 milhão de minutos de sessão e 1 GB de tráfego) acabar, o broker é suspenso, sem cobrança. O plano só aceita conexões cifradas. O ESP32 usa MQTT sobre TLS na porta 8883, e o MQTTX Web, cliente que roda no navegador e é usado para acompanhar as mensagens e tirar os prints dos testes, usa WebSocket com TLS na porta 8084, conforme a Tabela 26.

<div align="center">
<sub>Tabela 26 – Dados de conexão ao broker EMQX Cloud</sub>
</div>

| Item | ESP32 | MQTTX Web |
|---|---|---|
| Endereço | `mqtts://kf92b66e.ala.us-east-1.emqxsl.com:8883` | `wss://kf92b66e.ala.us-east-1.emqxsl.com`, porta `8084`, *path* `/mqtt` |
| Usuário | `esp32-bancada-01` | `mqttx-web` |
| Client ID | `esp32-bancada-01` | Automático (`mqttx_...`) |
| Certificado | Arquivo `emqxsl-ca.crt` do *Deployment Overview* (DigiCert Global Root G2, válido até 15/01/2038), copiado para o `segredos.h` | O do navegador, com a opção SSL/TLS ligada |

<div align="center">
<sup>Fonte: elaborado pelos autores (2026).</sup>
</div>

&nbsp;&nbsp;&nbsp;&nbsp;Cada usuário tem uma senha própria, que não entra na documentação nem no repositório. No ESP32, os dados de acesso ficam no arquivo `segredos.h`, ignorado pelo Git e criado a partir do modelo `segredos.example.h`, que traz só valores de exemplo, como `SENHA_DO_DISPOSITIVO`. O MQTTX Web nunca deve usar o Client ID do ESP32, porque dois clientes com o mesmo identificador fazem o broker desconectar o mais antigo.

&nbsp;&nbsp;&nbsp;&nbsp;Sem regras, o broker libera todos os tópicos para qualquer usuário. Para que cada um acesse só o necessário ([**RNF06**](#rnf06)), foram criadas as regras da Tabela 27 em *Access Control > Authorization*. As regras de cada usuário são avaliadas antes da regra geral, e todo o resto cai na negação de `#`. A negação fica na regra geral porque o console não aceita, no mesmo usuário, uma permissão em um tópico e uma negação em `#`. Por isso, todo usuário novo precisa de uma regra própria, ou conecta mas não publica nem assina nada.

<div align="center">
<sub>Tabela 27 – Permissões dos usuários no broker</sub>
</div>

| Usuário | Tópico | Ação | Permissão |
|---|---|---|---|
| `esp32-bancada-01` e `esp1` (contas de dispositivo) | `jll/predio-01/bancada-01/telemetria`, `.../telemetria/lote`, `.../status`, `.../evento/#` e `.../sync/pedido` | Publicar | Permitir |
| `esp32-bancada-01` e `esp1` (contas de dispositivo) | `jll/predio-01/bancada-01/comando`, `.../comando/buzzer` e `.../sync/resposta` | Assinar | Permitir |
| `ecofluxo-backend` | `jll/+/+/telemetria`, `jll/+/+/telemetria/lote`, `jll/+/+/status`, `jll/+/+/evento/#` e `jll/+/+/sync/pedido` | Assinar | Permitir |
| `ecofluxo-backend` | `jll/+/+/comando`, `jll/+/+/comando/buzzer` e `jll/+/+/sync/resposta` | Publicar | Permitir |
| `mqttx-web` e `lo` (monitoramento) | `jll/#` | Assinar (só leitura) | Permitir |
| Todos os usuários | `#` | Publicar e assinar | Negar |

<div align="center">
<sup>Fonte: elaborado pelos autores (2026).</sup>
</div>

&nbsp;&nbsp;&nbsp;&nbsp;Na revisão de segurança da Sprint 5, as regras passaram ao privilégio mínimo da Tabela 27, aplicadas no console em 13/12/2026, no lugar das permissões amplas anteriores (`jll/#` com publicação e assinatura para o `mqttx-web` e o backend, e `jll/predio-01/bancada-01/#` para as contas de dispositivo). A conta da placa só publica nas próprias saídas e só assina os próprios comandos, então não consegue publicar um comando nem uma resposta de sincronização, nem para si mesma. Comandos e respostas de sincronização só podem ser publicados pela conta do backend, que é o único serviço autorizado. O `mqttx-web` virou só leitura, para acompanhar os testes sem poder acionar o LED ou o buzzer. As pessoas não usam o broker diretamente: quem pode acionar cada dispositivo é decidido pelo painel, que só deixa o técnico agir nos prédios dele ([**RF01**](#rf01)). Para revogar um dispositivo ou o cliente de testes, basta trocar a senha ou apagar o usuário em *Access Control > Authentication*: a conexão seguinte é recusada, e a placa precisa de um `segredos.h` novo. O console fica no modo em que um pedido sem regra correspondente é permitido, então a negação geral de `#` é indispensável: é ela que bloqueia todo o resto. Com as regras ativas, o backend reconectou e o broker aceitou as oito assinaturas dele. Como o console avalia as regras de cada usuário antes da negação geral, uma assinatura recusada aparece no dispositivo como status `sem_comando` (seção 3.4.3.23).

&nbsp;&nbsp;&nbsp;&nbsp;Os usuários foram criados em *Access Control > Authentication*, e o endereço e o certificado estão em *Deployment Overview* (Figura 22). No MQTTX Web, a conexão usa os dados da Tabela 26, e a assinatura de `jll/predio-01/bancada-01/#` com QoS 1 mostra todas as mensagens do dispositivo (Figura 23). Em 17/11/2026, um teste sem o ESP32, publicando `{"msg": "hello"}` em `jll/predio-01/bancada-01/teste`, confirmou que o login, o TLS, as permissões e a assinatura funcionam. Para conectar o ESP32, o `segredos.example.h` é copiado para `segredos.h`, e os valores de exemplo são trocados pelo nome e senha do Wi-Fi de 2,4 GHz, pelo endereço, usuário e senha da Tabela 26 e pelas linhas do certificado, cada uma entre aspas e terminada em `\n`. Na sprint 4, o arquivo ganhou a senha da rede do portal de configuração (`SENHA_AP_PORTAL`, de 8 a 63 caracteres), e o Wi-Fi do arquivo passou a ser a rede reserva, usada só enquanto nenhuma rede for salva pelo portal.

<div align="center">
<sub>Figura 22 – Deployment jll-ecofluxo em execução no console do EMQX Cloud</sub><br>
<a href="../assets/computacao/prototipo-mqtt/broker-emqx-deployment.png"><img src="../assets/computacao/prototipo-mqtt/broker-emqx-deployment.png" alt="Painel Deployment Overview do EMQX Cloud com o deployment jll-ecofluxo no plano Serverless, status Running, sessões ativas e endereço do broker" width="720"></a><br>
<sup>Fonte: elaborado pelos autores (2026).</sup>
</div>

<div align="center">
<sub>Figura 23 – MQTTX Web conectado ao broker e recebendo a telemetria do ESP32</sub><br>
<a href="../assets/computacao/prototipo-mqtt/mqttx-web-telemetria.jpg"><img src="../assets/computacao/prototipo-mqtt/mqttx-web-telemetria.jpg" alt="MQTTX Web com a assinatura jll/predio-01/bancada-01/# em QoS 1, mostrando mensagens JSON de telemetria do AHT10 e do VL53L0X publicadas pelo esp32-bancada-01" width="720"></a><br>
<sup>Fonte: elaborado pelos autores (2026).</sup>
</div>

#### 3.4.3.23. Funcionamento da comunicação MQTT

&nbsp;&nbsp;&nbsp;&nbsp;O firmware usa o cliente MQTT do ESP-IDF, já incluído no pacote do ESP32, no lugar do PubSubClient, porque ele publica com QoS 1: o broker confirma cada mensagem, o que a fila do cartão precisa para só avançar depois do recebimento ([**RF03**](#rf03)). O Wi-Fi e o MQTT rodam em tarefas próprias, então uma queda da rede ou do broker não interrompe a medição, o cartão, o LCD nem o botão, e não aciona o watchdog. Ao conectar, o ESP32 assina os tópicos de comando e só publica `online` em `jll/predio-01/bancada-01/status`, retido no broker, depois que o broker confirma as três assinaturas (SUBACK). Se a ACL recusar alguma, ele publica `sem_comando` e os LEDs mostram a combinação de "sem broker", para o painel não exibir como pronto um dispositivo que não receberia alertas. Se a conexão cair sem aviso, o próprio broker publica `offline` no mesmo tópico cerca de 15 s depois. O MQTT tenta reconectar a cada 5 s, e o Wi-Fi recebe um novo pedido de conexão a cada 10 s enquanto estiver fora. Durante a queda, o LED amarelo indica falta de Wi-Fi, e o amarelo com o azul indica Wi-Fi sem broker. O serial mostra a rede e o endereço IP, mas nunca as senhas. Os tópicos seguem `jll/{propriedade}/{ativo}/{subtopico}`, com os valores provisórios `predio-01` e `bancada-01`, conforme o Quadro 11 e o [guia do código-fonte](outros/guia-codigo-fonte.md#comunicação-mqtt).

&nbsp;&nbsp;&nbsp;&nbsp;A cada ciclo de 10 s, depois de gravar no cartão, o ESP32 publica em `{base}/telemetria` uma mensagem JSON por medição, com os sete campos do [**RF05**](#rf05) e os campos de ordenação e desduplicação da tabela `telemetry` do banco (`pulsos`, `amostra`, `boot_id`, `uptime_s` e `hora_valida`), como no exemplo abaixo. O `sensor_id` é o modelo do sensor (`YF-S201`, `SCT-013+ZMPT101B`, `NIVEL-AGUA`, `AHT10` e `VL53L0X`), e a hora vem do NTP (`pool.ntp.br`), sincronizado quando o Wi-Fi conecta. Leituras com falha também são publicadas, com `STATUS_SENSOR_FAULT` ([**RN08**](#rn08)). Sem conexão, o ciclo fica só no cartão, e a serial mostra `MQTT=OFF` no lugar da quantidade de medições publicadas.

```json
{"device_id":"esp32-bancada-01","sensor_id":"AHT10","timestamp_coleta":"2026-11-18T10:00:00-03:00",
 "tipo_medicao":"temperatura_ambiente","valor":24.3,"unidade":"C","status":"STATUS_NORMAL",
 "pulsos":0,"amostra":125,"boot_id":3,"uptime_s":40,"hora_valida":true}
```

&nbsp;&nbsp;&nbsp;&nbsp;O botão do `GPIO 35` usa *debouncing* por hardware: o filtro RC (2 × 10 kΩ e 100 nF) suaviza a trepidação do contato, com constantes de tempo de cerca de 2 ms na subida e 1 ms na descida, e o firmware não usa janela de tempo; os limiares de 1500 mV e 2200 mV só separam pressionado de solto, como um gatilho com histerese. O circuito está no [guia de montagem](outros/montagem-prototipo-fisico.md#botão-de-troca-de-tela).

&nbsp;&nbsp;&nbsp;&nbsp;Cada toque no botão publica em `{base}/evento/botao` o número do acionamento, a tela exibida no LCD e a hora. O dispositivo assina `{base}/comando` e `{base}/comando/buzzer` (e, a partir da sprint 4, `{base}/sync/resposta`, da sincronização do cartão), aceitando dois comandos JSON: `{"comando":"led_alerta","acao":"ligar"}` / `{"comando":"led_alerta","acao":"desligar"}`, que liga ou desliga o alerta nos LEDs já montados (o LED amarelo S02 passa a piscar a cada 0,5 s com o verde aceso; nas demais combinações o amarelo fica fixo, então o alerta não se confunde com as falhas, e com outras falhas ativas ele entra no rodízio das combinações), e `{"comando":"buzzer","acao":"on","alerta_id":"<id>"}` / `{"comando":"buzzer","acao":"off"}` (`alerta_id` opcional; aceitando também `"ON"`/`"OFF"` e `"ligar"`/`"desligar"`), que liga o buzzer ativo no `GPIO 13` por **5 segundos** com desligamento automático não bloqueante (ou desliga imediatamente ao receber `off`), verificando antes se o estado já era o pedido ou se aquele mesmo `alerta_id` já concluiu o ciclo de 5 s. A mensagem recebida passa da tarefa do MQTT para o `loop()` por uma fila e só ali é validada: texto que não é JSON, campo ausente, comando ou ação desconhecidos, mensagem vazia ou com mais de 128 bytes são ignorados, com uma linha na serial e sem alterar nenhum LED nem o buzzer ([**RF06**](#rf06)). A partir da Sprint 5, cada mensagem leva o tópico de origem: `{base}/comando` só aceita `led_alerta` e `{base}/comando/buzzer` só aceita `buzzer`, para que uma ACL por tópico isole de fato as duas saídas. Só uma mensagem inteira chega à execução: uma que chegue em pedaços é descartada antes de qualquer GPIO. A fila tem 4 posições e, quando enche, descarta a ordem mais antiga, porque a última é a que vale. Cada descarte é publicado em `{base}/evento/comando` e gravado pelo backend na auditoria (`audit_logs`, ação `comando_descartado`).

&nbsp;&nbsp;&nbsp;&nbsp;Na reconexão, o broker reentrega as mensagens retidas, marcadas como retidas. O firmware segue uma regra por tipo de comando. O LED de alerta é um estado persistente e é restaurado. No buzzer, só o `off` retido é aplicado. Um `on` (toque de 5 s) ou um `bipe` retidos são eventos de quando foram publicados e não tocam de novo. Um toque em curso desliga sozinho em 5 s (e o aviso em bipes, também em 5 s), por um temporizador do `loop()` que não depende da rede: a perda do Wi-Fi ou do broker durante o toque não impede o desligamento. Na resposta da sincronização, o pedido leva um número aleatório (`pedido`), novo a cada envio, e o backend o devolve. O ESP32 só aceita a resposta com o número do pedido em curso, enquanto espera por ela, e descarta uma resposta antiga, repetida ou de outro cliente. O alerta visual nos LEDs também liga quando a temperatura do ambiente chega a 35 °C, limiar de bancada avaliado no próprio ESP32. Na operação, os limiares por ativo ficam na plataforma, que envia `led_alerta` retido em `{base}/comando` para alertas de Atenção e Crítico e envia `buzzer` `on` sem retenção (com `ts` e `alerta_id`) e `buzzer` `off` retido em `{base}/comando/buzzer` para alertas de severidade Crítico, evitando reentrega sonora e falsos-positivos na auditoria após quedas de rede ou reinício do ESP32 ([**RF08**](#rf08)).

&nbsp;&nbsp;&nbsp;&nbsp;Com o reforço dos mecanismos de segurança IoT na Sprint 5, os comandos transitórios de buzzer (`on` e `bipe`, publicados com `retain: false`) passaram a incluir *timestamp* Unix (`ts`) para validação de janela temporal (`TTL_COMANDO_TRANSITORIO_S = 60 s` quando o NTP está sincronizado) e deduplicação em buffers circulares de 8 entradas (`bipesRecentes` e `alertasBuzzerConcluidos`, validado antes de interromper bipes ativos e bloqueando *replay* mesmo em alertas intercalados), com rejeição de payloads grandes/fragmentados antes de ocupar a fila de 4 posições, publicação estruturada de `motivo` e `origem` em `{base}/evento/comando` → `audit_logs` e registro na Serial do tempo de desligamento automático offline (`saida=LOW, wifi=OFF, mqtt=OFF`). Adicionalmente, `{base}/sync/resposta` passou a recusar mensagens retidas (com `retain: false` explícito no backend e zeragem de `pedidoAtual` após consumo ou nova sessão), o canal de comandos ganhou prazo máximo não bloqueante (`PRAZO_SUBACK_MS = 10 s` via `esp_mqtt_client_enqueue` com `portMUX_TYPE` → `sem_comando`), e o portal Wi-Fi passou a validar `Host` obrigatório tanto em `GET` (redirecionamento `302` contra DNS rebinding) quanto em `POST`, validar `Origin` e `Referer`, exigir `POST` autenticado com token de sessão de 128 bits (`32` hex rotacionado após salvar) em todas as rotas mutáveis (`/salvar`, `/usar`, `/procurar`, `/novo`, retornando `HTTP 405` em `GET`) e aplicar cabeçalhos defensivos (`CSP`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Cache-Control: no-store`). A suíte de testes C++ versionada (`src/firmware/prototipo-fisico/tests/`), a matriz completa de riscos/controles e o roteiro de bancada estão documentados em [`validacao_seguranca_rnf06.md`](outros/validacao_seguranca_rnf06.md).

&nbsp;&nbsp;&nbsp;&nbsp;Nesta etapa, os LEDs ganharam estas combinações, além das da Tabela 19:

- **A:** sem Wi-Fi;
- **A+Z:** com Wi-Fi e sem broker;
- **V+A piscando:** alerta (comando MQTT ou limiar local de 35 °C);
- **R:** falha de sinal analógico (energia ou vazamento);
- **R+Z:** corrente acima de 30 A ou tensão acima de 250 V;
- **A+R+Z:** falha de sensor I2C (ambiente ou presença).

&nbsp;&nbsp;&nbsp;&nbsp;Na sprint 4, as mesmas combinações passaram a valer para os sensores novos: **A+R+Z** também indica o `MPU-6050` sem resposta e o `TUF-2000M` sem resposta Modbus; **R** indica valor inválido do `MPU-6050` (congelado ou fora da faixa) e erro grave do `TUF-2000M`; e **R+Z** indica aceleração no limite da escala (±16 g). Entraram também **V+R**, para o modo degradado (ciclo de reinícios, com o cartão desativado), e **V com Z piscando**, para o portal de configuração do Wi-Fi aberto.

&nbsp;&nbsp;&nbsp;&nbsp;O branco pisca no `PERFIL_DEV` e fica aceso fixo nos demais perfis.

#### 3.4.3.24. Limitações da comunicação MQTT

&nbsp;&nbsp;&nbsp;&nbsp;Permanecem as seguintes limitações:

- **Leituras durante a queda:** na Sprint 3 ficavam apenas no cartão microSD. Na Sprint 4, o envio ordenado com sincronização (`sync/*`, `telemetria/lote`, reconstrução de `hora_origem` e `uq_telemetry_dedup`) foi implementado no firmware e no backend (seção 3.4.4.8) e comprovado no [CS05](#cs05), restando o ensaio de 24 h do [**RNF05**](#rnf05);
- **Limiar local:** o limiar de 35 °C é fixo no firmware e vale só para a temperatura, e mudá-lo exige regravar o ESP32. Por isso, na operação, a regra fica na plataforma;
- **Rede (`RF03`):** o ESP32 conecta-se apenas a redes **Wi-Fi 2,4 GHz `WPA2-PSK`** (SSID e senha). Redes corporativas com login individual (`WPA2-Enterprise / 802.1X`, como `eduroam`) e portais cativos externos ficam fora do MVP. Na Sprint 5, o portal passou a marcar essas redes como não suportadas antes de pedir a senha e a testar a rede antes de salvá-la (Wi-Fi, IP e broker), mostrando em qual etapa a falha aconteceu. Redes só de 5 GHz não aparecem na busca, porque o rádio do ESP32 não opera nessa faixa; digitadas pelo nome, o teste avisa que a rede não foi encontrada e que pode ser de 5 GHz;
- **Segredos na placa:** o TLS protege os dados em trânsito. O ESP32 confere o certificado do broker pela CA do `segredos.h` e o nome do servidor, e recusa um broker com certificado inválido. O armazenamento é outro controle: a senha do Wi-Fi salva pelo portal fica em texto aberto na NVS, e a senha do broker fica no firmware, porque a criptografia da flash não está ativada nesta versão. Quem tiver a placa nas mãos consegue lê-las. A mitigação é revogar a conta no EMQX (Tabela 27) e trocar a senha do Wi-Fi do prédio se uma placa for perdida. Para a operação, recomenda-se ativar a criptografia da flash e da NVS do ESP32;
- **Plano gratuito:** a cota mensal limita as sessões e o tráfego, e o broker depende de um serviço externo. No `PERFIL_DEV`, a telemetria soma cerca de 30 MB por dia, e cada assinante, como o MQTTX Web, recebe o mesmo volume. Ligada sem parar, a bancada esgotaria a cota de 1 GB em menos de um mês, então deve ficar ligada só durante os testes. Para a operação nos prédios da JLL, a escolha precisa ser revista;
- **Identificadores provisórios:** `predio-01`, `bancada-01` e `esp32-bancada-01` valem até o cadastro dos ativos ([**RF02**](#rf02));
- **Memória:** com todos os sensores e a rede, o firmware ocupa 87% da flash, e as próximas funções podem exigir outro esquema de partição;
- **Alerta local:** o alerta por temperatura (35 °C) não tem caso de teste nesta etapa;
- **Ingestão na plataforma:** a ingestão no Supabase, a validação `RF06`/`RN08`, a sincronização do microSD e a desduplicação estão implementadas no backend (`src/backend`), com **227 testes automatizados** (+ 179 testes em 9 arquivos no frontend e 35 testes SQL/PGlite) e todos os seis cenários integrados ([CS01](#cs01) a [CS06](#cs06)) aprovados, incluindo a conferência entre LCD e painel no [CS03](#cs03).

#### 3.4.3.25. Ambiente de teste

&nbsp;&nbsp;&nbsp;&nbsp;Salvo indicação contrária no próprio caso, todos os testes partem do ambiente abaixo:

- **Firmware:** versão integrada da Sprint 3, compilada com o `PERFIL_DEV`, com os sensores previstos na bancada da Sprint 3 (YF-S201, SCT-013, ZMPT101B, sensor de vazamento, AHT10 e VL53L0X). Um sensor habilitado e ausente sinaliza falha e interfere nos casos que observam os LEDs. Os dados de acesso do Wi-Fi e do broker ficam no arquivo de configuração fora do repositório;
- **Montagem:** pinagem do [guia de montagem](outros/montagem-prototipo-fisico.md#materiais-e-conexões): `SCT-013-030` no `GPIO 39`, `ZMPT101B` no `GPIO 36`, sensor de vazamento alimentado em `3,3 V` com o sinal direto no `GPIO 34` (sem divisor de tensão), `AHT10` no barramento `Wire1` (`GPIO 16` e `17`, endereço `0x38`, alimentado em `3,3 V` e compartilhado com o `VL53L0X` no endereço `0x29`), LCD no barramento `Wire` (`GPIO 21` e `22`, endereço `0x27`), botão no `GPIO 35`, LEDs nos `GPIO 33` (verde), `25` (amarelo), `26` (vermelho), `32` (azul) e `4` (branco) e cartão microSD FAT32 inserido;
- **Rede e broker:** roteador ou ponto de acesso do celular que possa ser desligado durante o teste, broker EMQX Cloud (seção 3.4.3.22) e um computador com o MQTTX Web inscrito em todos os tópicos do dispositivo (`{base}/#`);
- **Instrumentos:** Monitor Serial em 115200 baud, multímetro, alicate amperímetro, carga resistiva conhecida (por exemplo, lâmpada incandescente ou aquecedor) ligada por uma extensão com o condutor de fase acessível, conta-gotas com água e celular para cronometrar e filmar;
- **Segurança:** o primário do ZMPT101B e a extensão da carga ficam na tensão da rede (127 V). Montar e desmontar com a tomada desligada, não tocar nos bornes energizados e manter a água longe da eletrônica.

&nbsp;&nbsp;&nbsp;&nbsp;Os tópicos e o formato do comando do Quadro 11 seguem a convenção documentada no [guia do código-fonte](outros/guia-codigo-fonte.md). O prefixo `{base}` corresponde a `jll/{propriedade}/{ativo}`, a estrutura de tópicos do [**RF05**](#rf05).

<div align="center">
<sub>Quadro 11 – Tópicos e mensagens MQTT de referência para os testes</sub>
</div>

| Uso | Tópico | Sentido | Conteúdo esperado |
|---|---|---|---|
| Estado da conexão | `{base}/status` | ESP32 → broker | `online` ao conectar ao broker (retido); `offline`, publicado pelo broker (*Last Will*), quando a conexão cai |
| Telemetria | `{base}/telemetria` | ESP32 → broker | JSON com os campos obrigatórios do [**RF05**](#rf05): `device_id`, `sensor_id`, `timestamp_coleta`, `tipo_medicao`, `valor`, `unidade` e `status` |
| Evento do botão | `{base}/evento/botao` | ESP32 → broker | JSON com o número do acionamento e a tela exibida no LCD |
| Comando (LED) | `{base}/comando` | broker → ESP32 | `{"comando":"led_alerta","acao":"ligar"\|"desligar"}` (retido; também aceita `buzzer` para testes manuais) |
| Comando (buzzer) | `{base}/comando/buzzer` | broker → ESP32 | `{"comando":"buzzer","acao":"on","alerta_id":"<id>"}` ou `{"comando":"buzzer","acao":"off"}` (retido; `alerta_id` opcional; aceita também `"ON"`/`"OFF"` e `"ligar"`/`"desligar"`); `{"comando":"buzzer","acao":"bipe","vezes":2}` para o aviso sonoro de 5 s (sem retenção; `vezes` de 1 a 5) |
| Estado do buzzer | `{base}/evento/buzzer` | ESP32 → broker | `{"device_id":"<id>","modo":"continuo"\|"aviso"\|"desligado","uptime_s":<s>}` (retido; publicado a cada mudança) |
| Estado do cartão | `{base}/evento/sd` | ESP32 → broker | `{"device_id":"<id>","estado":"ok"}` ou `{"device_id":"<id>","estado":"falha","motivo":"ausente"\|"abrir"\|"incompleto"\|"degradado"}`, com `uptime_s` (retido) |
| Pedido de sincronização | `{base}/sync/pedido` | ESP32 → broker | Pergunta à plataforma qual a última amostra gravada de cada sensor (seção 3.4.4.8) |
| Resposta da sincronização | `{base}/sync/resposta` | broker → ESP32 | Última amostra gravada e intervalos que faltam, por sensor (seção 3.4.4.8) |
| Telemetria em lote | `{base}/telemetria/lote` | ESP32 → broker | Várias linhas pendentes do cartão de um mesmo sensor numa só mensagem; o `PUBACK` confirma todas (seção 3.4.4.8) |

<div align="center">
<sup>Fonte: elaborado pelos autores (2026).</sup>
</div>

#### 3.4.3.26. Resumo dos casos de teste

&nbsp;&nbsp;&nbsp;&nbsp;O Quadro 12 resume os casos e liga cada um à funcionalidade e aos requisitos que valida. São 11 casos de sucesso e 5 de falha, cobrindo os seis sensores, o botão, os LEDs, o display e o MQTT (publicação e assinatura). Os sensores de presença (`VL53L0X`) e de tensão (`ZMPT101B`) aparecem nos CT48 e CT50, mas não têm caso de teste dedicado.

<div align="center">
<sub>Quadro 12 – Casos de teste do protótipo com MQTT e I2C</sub>
</div>

| CT | Cenário | Tipo | Funcionalidade | Requisitos | Status |
|:---:|---|:---:|---|---|:---:|
| [CT39](#ct39) | Identificação do perfil com todos os sensores (LED branco e display) | Sucesso | LEDs e perfis | RF04 | Aprovado |
| [CT40](#ct40) | Inicialização com os três sensores | Sucesso | Integração dos sensores | RF04, RN08 | Aprovado |
| [CT41](#ct41) | Corrente com carga em relação ao alicate amperímetro | Sucesso | Sensor de energia | RF04 | Aprovado |
| [CT42](#ct42) | Temperatura e umidade do ambiente | Sucesso | Sensor de temperatura | RF04 | Aprovado |
| [CT43](#ct43) | Vazamento detectado e encerrado | Sucesso | Sensor de vazamento | RF04, RF08 | Aprovado |
| [CT44](#ct44) | Troca de tela com 50 acionamentos do botão | Sucesso | Botão | RNF04 | Aprovado |
| [CT45](#ct45) | Telas do display I2C atualizadas a cada ciclo | Sucesso | Display LCD I2C | RF07 | Aprovado |
| [CT46](#ct46) | Publicação do evento do botão | Sucesso | MQTT: *publish* | RF05 | Aprovado |
| [CT47](#ct47) | Conexão ao Wi-Fi e ao broker | Sucesso | MQTT: conexão | RF03, RF05 | Aprovado |
| [CT48](#ct48) | Publicação da telemetria dos três sensores | Sucesso | MQTT: *publish* | RF05, RN07, RN08, RNF03 | Aprovado |
| [CT49](#ct49) | Broker indisponível e reconexão | Falha | MQTT: reconexão | RF05, RN07 | Aprovado |
| [CT50](#ct50) | Operação contínua por 2 minutos | Sucesso | Integração completa | RF04, RF05, RNF05 | Aprovado |
| [CT51](#ct51) | Sensor de temperatura desconectado e reconectado | Falha | Tratamento de erro | RF06, RN08 | Aprovado |
| [CT52](#ct52) | Sensor de corrente desconectado e reconectado | Falha | Tratamento de erro | RF06, RN08 | Aprovado |
| [CT53](#ct53) | Fio de sinal do sensor de vazamento desconectado | Falha | Tratamento de erro | RF06 | Aprovado |
| [CT54](#ct54) | Queda do Wi-Fi e reconexão | Falha | MQTT: reconexão | RF03, RN07, RNF05 | Aprovado |

<div align="center">
<sup>Fonte: elaborado pelos autores (2026).</sup>
</div>

#### 3.4.3.27. Casos de teste e evidências

&nbsp;&nbsp;&nbsp;&nbsp;Os blocos seguem dois formatos: os CT39, CT40 e CT42 a CT45 usam o da seção 3.4.2 (descrição, objetivo, pré-condição, procedimento e resultado esperado), e os demais reúnem a funcionalidade validada, a situação de uso, a configuração do ambiente, a ação do usuário e a resposta esperada do sistema. Todos trazem o critério de aprovação, o resultado obtido e o status. As evidências são vídeos, com o link em cada caso, e os prints do broker estão na seção 3.4.3.22.

<a id="ct39"></a>

<details>
<summary><strong>CT39 - PERFIL - Identificação do perfil com todos os sensores (LED branco e display) | Aprovado</strong></summary>

| Campo | Descrição |
|---|---|
| **ID** | CT39 - PERFIL |
| **Descrição** | Ligar o sistema com o `PERFIL_DEV` (todos os sensores) e conferir que o display indica o perfil com todos os sensores e que o LED branco pisca. |
| **Objetivo** | Validar a identificação do perfil `PERFIL_DEV` pelo display e pelo LED branco; [**RF04**](#rf04). |
| **Pré-condição** | Firmware compilado com `PERFIL_DEV` em `config.h`, cartão inserido e todos os sensores montados. |
| **Procedimento de teste** | 1. Ligar o sistema com o `PERFIL_DEV`.<br>2. Observar o display e o LED branco. |
| **Pós-condição / Resultado esperado** | - Display indicando o perfil com todos os sensores.<br>- LED branco piscando.<br>**Critério de aprovação:** Display e LED branco coerentes com o `PERFIL_DEV`. |
| **Resultado obtido** | Com o `PERFIL_DEV` (todos os sensores), o display indicou o perfil com todos os sensores e o LED branco piscou, conforme o esperado. |
| **Status** | Aprovado |
| **Observações** | Tipo: Sucesso. |

**Evidência em vídeo:**

[▶ Assistir ao CT39 - Identificação do perfil com todos os sensores (LED branco e display)](https://youtu.be/0lHQBA5_Hnc?si=7wkzrY2OyTullucA)

</details>

<a id="ct40"></a>

<details>
<summary><strong>CT40 - SENSORES - Inicialização com os três sensores | Aprovado</strong></summary>

| Campo | Descrição |
|---|---|
| **ID** | CT40 - SENSORES |
| **Descrição** | Ligar o ESP32 recém-instalado, com os três sensores integrados, e observar a inicialização pelos LEDs, pelo LCD e pelo Monitor Serial, sem consultar o computador. |
| **Objetivo** | Validar a inicialização do dispositivo com os três sensores no mesmo ESP32; [**RF04**](#rf04), [**RN08**](#rn08). |
| **Pré-condição** | Ambiente padrão, com o broker ativo, o ESP32 desligado, a sonda de vazamento seca e nenhuma carga no SCT-013-030. |
| **Procedimento de teste** | 1. Ligar o ESP32 pelo USB.<br>2. Observar os LEDs, o LCD e o Monitor Serial nos primeiros 30 s (3 ciclos). |
| **Pós-condição / Resultado esperado** | - Monitor Serial com `Reinicio: energia ligada`, o sensor ambiental `AHT10` no endereço `0x38` e `SD iniciado`.<br>- Teste de lâmpadas com os 5 LEDs acesos por cerca de 1 s; em seguida, verde aceso e branco piscando a cada 1 s (`PERFIL_DEV`) ou aceso fixo (outro perfil).<br>- LCD com a tela de abertura e `SD: OK`, trocando para a primeira tela de sensor ao fechar o 1º ciclo (10 s).<br>- A partir do 1º ciclo, uma linha por ciclo no serial com `[energia]`, `[vazamento]` e `[ambiente]` em `STATUS_NORMAL`, `SD=OK` e `LCD=OK`.<br>**Critério de aprovação:** Todos os itens atendidos e nenhuma combinação de falha nos LEDs. |
| **Resultado obtido** | Ao ligar o ESP32, o teste de lâmpadas acendeu os LEDs conforme o previsto. Em seguida, o LED verde permaneceu aceso e o LED branco passou a piscar. O Monitor Serial funcionou normalmente, registrando os ciclos. O LCD exibiu a tela com todos os sensores e, depois, a primeira tela de água. Nada ocorreu de forma diferente do esperado. |
| **Status** | Aprovado |
| **Observações** | Tipo: Sucesso. Evidências: vídeo da inicialização. |

**Evidência em vídeo:**

[▶ Assistir ao CT40 - Inicialização com os três sensores](https://youtube.com/shorts/GW3fBT_gNKQ?feature=share)

</details>

<a id="ct41"></a>

<details>
<summary><strong>CT41 - ENERGIA - Corrente com carga em relação ao alicate amperímetro | Aprovado</strong></summary>

| Campo | Descrição |
|---|---|
| **ID** | CT41 - ENERGIA |
| **Funcionalidade validada** | Leitura de corrente; [**RF04**](#rf04). |
| **Situação de uso** | A coordenadora Juliana Ribeiro compara o consumo de energia entre edifícios, por isso a corrente medida precisa ser compatível com a de um instrumento de referência. |
| **Configuração do ambiente** | Ambiente padrão, com o SCT-013 abraçando só o condutor de fase da extensão, carga ligada e o alicate amperímetro na mesma fase, na escala de 200 A. |
| **Ação do usuário** | 1. Com a carga ligada, anotar a `corrente_rms` do sensor durante 3 ciclos seguidos.<br>2. Anotar, nos mesmos ciclos, a leitura do alicate amperímetro. |
| **Resposta esperada do sistema** | - `corrente_rms` e leitura do alicate na mesma ordem de grandeza, ambas sem ultrapassar 2 A nos 3 ciclos, dada a resolução limitada do alicate na escala de 200 A.<br>**Critério de aprovação:** Sensor e alicate sem registrar valores acima de 2 A nos 3 ciclos. |
| **Resultado obtido** | Nos 3 ciclos, o alicate, na escala de 200 A, indicou 1 A em todas as leituras. O sensor registrou 1,18 A e 1,6 A nos primeiros ciclos e, depois, valores variáveis, sem nunca ultrapassar 2 A. O alicate não tem sensibilidade e granularidade suficientes, nessa escala, para comparar com precisão as pequenas variações do sensor. |
| **Status** | Aprovado |
| **Observações** | Tipo: Sucesso. A comparação é de ordem de grandeza, e não de exatidão, por causa da resolução do alicate na escala de 200 A. |

**Evidência em vídeo:**

[▶ Assistir ao CT41 - Corrente com carga em relação ao alicate amperímetro](https://youtu.be/EH64SLgN0dk?si=57_Kej6xiGdlKGh5)

</details>

<a id="ct42"></a>

<details>
<summary><strong>CT42 - AMBIENTE - Temperatura e umidade do ambiente | Aprovado</strong></summary>

| Campo | Descrição |
|---|---|
| **ID** | CT42 - AMBIENTE |
| **Descrição** | Registrar a temperatura e a umidade do ambiente em 6 ciclos seguidos, soprando sobre o sensor para deixar o ar mais quente e depois mais frio, e conferir os valores no LCD e no Monitor Serial. |
| **Objetivo** | Validar a leitura de temperatura e umidade do ambiente; [**RF04**](#rf04). A temperatura do ambiente é usada para relacionar o consumo da climatização às condições da sala. |
| **Pré-condição** | Ambiente padrão, com o sensor `AHT10` ligado e estabilizado antes dos sopros. |
| **Procedimento de teste** | 1. Registrar a temperatura e a umidade de 6 ciclos seguidos (1 minuto) no Monitor Serial.<br>2. Durante os ciclos, soprar sobre o sensor tentando deixar o ar mais quente e depois mais frio.<br>3. Conferir a tela do ambiente no LCD em relação ao Monitor Serial. |
| **Pós-condição / Resultado esperado** | - Temperatura e umidade registradas nos 6 ciclos seguidos.<br>- Os valores mudam com os sopros, mostrando que o sensor responde à variação do ar.<br>- LCD com `T:xx.xC U:xx%` igual ao serial do mesmo ciclo.<br>**Critério de aprovação:** Todos os itens atendidos. O caso verifica a resposta do sensor, sem comparação com um termômetro de referência. |
| **Resultado obtido** | A temperatura e a umidade foram registradas em 6 ciclos seguidos e variaram com os sopros mais quentes e mais frios. Os valores do LCD e do Monitor Serial foram conferidos. |
| **Status** | Aprovado |
| **Observações** | Tipo: Sucesso. Evidências: vídeo. |

**Evidência em vídeo:**

[▶ Assistir ao CT42 - Temperatura e umidade do ambiente](https://youtube.com/shorts/VWXn9qGjDm4?feature=share)

</details>

<a id="ct43"></a>

<details>
<summary><strong>CT43 - VAZAMENTO - Vazamento detectado e encerrado | Aprovado</strong></summary>

| Campo | Descrição |
|---|---|
| **ID** | CT43 - VAZAMENTO |
| **Descrição** | Molhar a sonda de vazamento com água, observar a detecção e, depois de secá-la, observar o retorno ao estado normal. Um vazamento sob uma bomba molha a sonda: o técnico precisa ser avisado logo e o aviso precisa sumir depois que a área seca. |
| **Objetivo** | Validar a detecção e o encerramento do vazamento; [**RF04**](#rf04), [**RF08**](#rf08). |
| **Pré-condição** | Ambiente padrão, com a sonda seca, os limiares `LIMIAR_MOLHADO_MV` e `LIMIAR_SECO_MV` já calibrados, conta-gotas com água e cronômetro. |
| **Procedimento de teste** | 1. Observar 2 ciclos com a sonda seca.<br>2. Pingar 2 gotas de água sobre as trilhas da sonda e iniciar o cronômetro.<br>3. Secar a sonda com um tecido e observar 2 ciclos. |
| **Pós-condição / Resultado esperado** | - Sonda seca: LCD com `SECO` e `Sem vazam.`.<br>- Sonda molhada: `Vazamento: sensor MOLHADO` no serial em até 10 s após a gota, no fechamento do ciclo; no mesmo ciclo, LCD com `MOLHADO` e `VAZAMENTO!`.<br>- Após secar: o LCD volta a `SECO` em até 2 ciclos.<br>**Critério de aprovação:** Todos os itens atendidos. |
| **Resultado obtido** | Com a sonda seca, o sistema permaneceu no estado normal. Ao molhar a sonda, o sistema identificou e sinalizou o vazamento, aguardando-se o tempo previsto. O LCD exibiu as indicações conforme o esperado. Após a secagem da sonda, o sistema retornou ao estado normal. |
| **Status** | Aprovado |
| **Observações** | Tipo: Sucesso. Evidências: vídeo. |

**Evidência em vídeo:**

[▶ Assistir ao CT43 - Vazamento detectado e encerrado](https://youtube.com/shorts/N1RSsmii1JQ?feature=share)

</details>

<a id="ct44"></a>

<details>
<summary><strong>CT44 - BOTÃO - Troca de tela com 50 acionamentos do botão | Aprovado</strong></summary>

| Campo | Descrição |
|---|---|
| **ID** | CT44 - BOTÃO |
| **Descrição** | Apertar o botão 50 vezes e conferir se o Monitor Serial registra cada acionamento. O técnico, às vezes de luvas, aperta o botão para ver cada sensor; um toque não pode pular nem repetir telas. |
| **Objetivo** | Validar o botão com *debouncing* por hardware; [**RNF04**](#rnf04). |
| **Pré-condição** | Ambiente padrão, com pelo menos 1 ciclo já fechado (telas do LCD prontas) e o Monitor Serial aberto. |
| **Procedimento de teste** | 1. Apertar o botão 50 vezes, com cerca de 1 s entre os toques, contando os toques.<br>2. Acompanhar a contagem das linhas `botao=` no Monitor Serial. |
| **Pós-condição / Resultado esperado** | - Exatamente 50 linhas `botao=` no serial, numeradas de 1 a 50, sem número repetido ou pulado.<br>**Critério de aprovação:** 50 toques geram 50 eventos. |
| **Resultado obtido** | O sistema contou 50 acionamentos, e o Monitor Serial funcionou normalmente, registrando a contagem dos acionamentos do botão. |
| **Status** | Aprovado |
| **Observações** | Tipo: Sucesso. Evidências: vídeo dos toques. |

**Evidência em vídeo:**

[▶ Assistir ao CT44 - Troca de tela com 50 acionamentos do botão](https://youtu.be/5lZbsQZUvc8)

</details>

<a id="ct45"></a>

<details>
<summary><strong>CT45 - DISPLAY - Telas do display I2C atualizadas a cada ciclo | Aprovado</strong></summary>

| Campo | Descrição |
|---|---|
| **ID** | CT45 - DISPLAY |
| **Descrição** | Percorrer as telas do display LCD pelo botão e conferir a atualização dos valores a cada ciclo. Sem celular à mão, o técnico confere no próprio dispositivo os valores atuais de cada sensor. |
| **Objetivo** | Validar o display LCD 16×2 I2C com as telas de cada sensor; [**RF07**](#rf07). |
| **Pré-condição** | Ambiente padrão, com a carga ligada ao SCT-013 e o Monitor Serial aberto. |
| **Procedimento de teste** | 1. Percorrer todas as telas com o botão, anotando o conteúdo de cada uma.<br>2. Parar na tela 1 da energia e observar 3 ciclos.<br>3. Comparar os valores da tela com a linha do serial do mesmo ciclo. |
| **Pós-condição / Resultado esperado** | - Telas presentes: água (2 telas), energia (3 telas: tensão e corrente; energia e estado; nível DC), vazamento (1 tela), ambiente (1 tela) e presença (1 tela), seguidas da tela reservada de vibração com `sem sensor`.<br>- Cada linha com até 16 caracteres, sem caracteres estranhos nem restos da tela anterior.<br>- Na tela parada, valor atualizado a cada ciclo (10 s) e igual ao do serial da mesma `amostra`.<br>- `LCD=OK` em todos os ciclos.<br>**Critério de aprovação:** Todos os itens atendidos. |
| **Resultado obtido** | O procedimento foi executado integralmente: as telas foram percorridas com o botão, a tela 1 da energia foi observada por 3 ciclos e os valores foram comparados com o serial do mesmo ciclo. Todos os itens do resultado esperado foram atendidos. |
| **Status** | Aprovado |
| **Observações** | Tipo: Sucesso. Evidências: vídeo. |

**Evidência em vídeo:**

[▶ Assistir ao CT45 - Telas do display I2C atualizadas a cada ciclo](https://youtube.com/shorts/IyyP4dVERZE?feature=share)

</details>

<a id="ct46"></a>

<details>
<summary><strong>CT46 - MQTT - Publicação do evento do botão | Aprovado</strong></summary>

| Campo | Descrição |
|---|---|
| **ID** | CT46 - MQTT |
| **Funcionalidade validada** | *Publish* do evento do botão; [**RF05**](#rf05). |
| **Situação de uso** | O acionamento local do dispositivo fica registrado na plataforma, por exemplo, para saber quando o técnico Marcos Oliveira conferiu o equipamento. |
| **Configuração do ambiente** | Ambiente padrão, conectado, com o celular filmando a tela do computador e o botão. |
| **Ação do usuário** | 1. Apertar o botão 10 vezes, com cerca de 2 s entre os toques. |
| **Resposta esperada do sistema** | - 10 mensagens em `{base}/evento/botao`, uma por toque, com o número do acionamento igual ao do serial e a tela exibida.<br>- Cada mensagem aparece no MQTTX Web em até 2 s após o toque, medido no vídeo.<br>- Nenhuma mensagem duplicada.<br>**Critério de aprovação:** 10 de 10 toques publicados em até 2 s, sem duplicidade. |
| **Resultado obtido** | Foram realizados 10 acionamentos do botão. Cada toque gerou uma única mensagem no tópico `{base}/evento/botao` em até 2 segundos, sem duplicatas. Em todas as mensagens, o número do acionamento coincidiu com o registro do Monitor Serial, e a tela indicada no payload correspondeu à exibida no LCD após o toque. |
| **Status** | Aprovado |
| **Observações** | Tipo: Sucesso. |

**Evidência em vídeo:**

[▶ Assistir ao CT46 - Publicação do evento do botão](https://www.youtube.com/shorts/4JQ43qERXPY)

</details>

<a id="ct47"></a>

<details>
<summary><strong>CT47 - MQTT - Conexão ao Wi-Fi e ao broker | Aprovado</strong></summary>

| Campo | Descrição |
|---|---|
| **ID** | CT47 - MQTT |
| **Funcionalidade validada** | Conexão Wi-Fi e MQTT; [**RF03**](#rf03), [**RF05**](#rf05). |
| **Situação de uso** | Na instalação, o dispositivo precisa entrar sozinho na rede do prédio e avisar a plataforma que está ativo. |
| **Configuração do ambiente** | Ambiente padrão, com o MQTTX Web conectado ao broker e inscrito em `{base}/#`, o ESP32 desligado e um cronômetro. |
| **Ação do usuário** | 1. Ligar o ESP32 e iniciar o cronômetro.<br>2. Acompanhar o Monitor Serial e o MQTTX Web. |
| **Resposta esperada do sistema** | - Dispositivo conectando-se sozinho ao Wi-Fi e ao broker.<br>- Informações enviadas pelo ESP32 aparecendo no broker em até 30 s após ligar o ESP32.<br>- Nenhuma senha impressa no serial.<br>**Critério de aprovação:** Todos os itens atendidos. |
| **Resultado obtido** | Ao ligar o ESP32 e iniciar o cronômetro, o dispositivo se conectou ao Wi-Fi por conta própria e, em 15 s, as informações enviadas por ele começaram a aparecer no broker. Nenhuma senha foi impressa no Monitor Serial. |
| **Status** | Aprovado |
| **Observações** | Tipo: Sucesso. |

**Evidência em vídeo:**

[▶ Assistir ao CT47 - Conexão ao Wi-Fi e ao broker](https://youtube.com/shorts/Cad3b6m0U4Q?feature=share)

</details>

<a id="ct48"></a>

<details>
<summary><strong>CT48 - MQTT - Publicação da telemetria dos três sensores | Aprovado</strong></summary>

| Campo | Descrição |
|---|---|
| **ID** | CT48 - MQTT |
| **Funcionalidade validada** | *Publish* dos sensores; [**RF05**](#rf05), [**RN07**](#rn07), [**RN08**](#rn08), [**RNF03**](#rnf03). |
| **Situação de uso** | A plataforma precisa receber cada leitura com a origem, a unidade e o status para registrar o consumo e isolar as falhas, base dos indicadores que o consultor Pedro Vaz acompanha. |
| **Configuração do ambiente** | Ambiente padrão, com o CT47 aprovado e a carga ligada ao SCT-013. |
| **Ação do usuário** | 1. Acompanhar `{base}/telemetria` no MQTTX Web por 1 minuto e 10 segundos (cerca de 7 ciclos).<br>2. Em 3 desses ciclos, comparar os payloads com a linha do serial da mesma amostra. |
| **Resposta esperada do sistema** | - 7 ciclos publicados (±1), com intervalo de 10 s ± 1 s entre ciclos.<br>- Em cada ciclo, todas as medições: `corrente_rms`, `tensao_rms`, `potencia_ativa`, `energia_acumulada`, `sinal_vazamento`, `vazamento_detectado`, `temperatura_ambiente` e `umidade_relativa` (`AHT10`), `vazao_instantanea`, `volume_periodo` e `volume_acumulado` (`YF-S201`) e `passagens` (`VL53L0X`).<br>- Todo payload é JSON válido, exibido formatado pelo MQTTX Web, e tem os 7 campos do [**RF05**](#rf05); `timestamp_coleta` em ISO 8601 se a hora estiver sincronizada, ou vazio, como no [CT26](#ct26).<br>- Valores e unidades iguais aos do serial da mesma amostra.<br>**Critério de aprovação:** Todos os itens atendidos e nenhum payload sem campo obrigatório. |
| **Resultado obtido** | Durante cerca de 1 minuto e 10 segundos, o broker recebeu telemetria em `{base}/telemetria`, com cerca de 7 ciclos separados por 10 s (±1 s). Cada ciclo apresentou todas as medições previstas na resposta esperada (energia, vazamento, ambiente, água e presença). Os payloads eram JSON válido, continham os sete campos obrigatórios do RF05 e trouxeram o `timestamp_coleta` em ISO 8601. Em três ciclos, os valores e as unidades do broker coincidiram com os do Monitor Serial para a mesma amostra. |
| **Status** | Aprovado |
| **Observações** | Tipo: Sucesso. |

**Evidência em vídeo:**

[▶ Assistir ao CT48 - Publicação da telemetria dos três sensores](https://youtube.com/shorts/oOrKKbyilwo?is=nuuINluCfDvhbl5W)

</details>

<a id="ct49"></a>

<details>
<summary><strong>CT49 - MQTT - Broker indisponível e reconexão | Aprovado</strong></summary>

| Campo | Descrição |
|---|---|
| **ID** | CT49 - MQTT |
| **Funcionalidade validada** | Reconexão automática ao broker; [**RF05**](#rf05), [**RN07**](#rn07). |
| **Situação de uso** | O servidor do broker para sem a rede do prédio cair; o dispositivo continua medindo e volta sozinho. |
| **Configuração do ambiente** | Ambiente padrão, conectado, com o Wi-Fi mantido e o broker EMQX Cloud ativo, com acesso ao console. |
| **Ação do usuário** | 1. Parar o broker pelo botão *Stop* do console do EMQX Cloud por pelo menos 60 s.<br>2. Religar pelo botão *Start* e cronometrar até a mensagem `online`. |
| **Resposta esperada do sistema** | - Serial mostra o Wi-Fi conectado e a falha de conexão ao broker, com novas tentativas.<br>- Medição, CSV, LCD e botão continuam funcionando, sem reinício.<br>- Amarelo e azul acesos (com Wi-Fi, sem broker) enquanto o broker está fora.<br>- Após religar: `online` e telemetria de volta em até 30 s, sem reiniciar.<br>**Critério de aprovação:** Todos os itens atendidos. |
| **Resultado obtido** | Com o broker indisponível, o Monitor Serial passou a registrar `MQTT sem conexao com o broker (erro 1, codigo 0)` a cada ciclo, enquanto a `amostra` seguiu crescendo de 1 em 1 (por exemplo, de 205 a 215) e as leituras dos sensores continuaram sendo exibidas, com os LEDs sinalizando a falta de conexão ao broker e sem reinício do ESP32. A indisponibilidade durou mais que os 60 s previstos, porque o broker demorou alguns minutos para parar e voltar com o *Stop* e o *Start*. Depois que o broker voltou, o dispositivo se reconectou sozinho, publicou `online` e a telemetria voltou a chegar ao tópico `{base}/telemetria`, sem reiniciar. |
| **Status** | Aprovado |
| **Observações** | Tipo: Falha. Evidência em vídeo: [Vídeo do CT49](https://youtube.com/shorts/-B-mhWEQ2kg). Durante o teste, o serial também registrou avisos de sinal da corrente fora da faixa do ADC, sem relação com a conexão MQTT. Limitação: o broker demora alguns minutos para parar e voltar com o *Stop* e o *Start* do console. |

</details>

<a id="ct50"></a>

<details>
<summary><strong>CT50 - MQTT - Operação contínua por 2 minutos | Aprovado</strong></summary>

| Campo | Descrição |
|---|---|
| **ID** | CT50 - MQTT |
| **Funcionalidade validada** | Integração completa com MQTT; [**RF04**](#rf04), [**RF05**](#rf05), [**RNF05**](#rnf05). |
| **Situação de uso** | Durante uma verificação de bancada, o dispositivo deve medir, exibir e publicar continuamente enquanto o técnico alterna as telas. |
| **Configuração do ambiente** | Ambiente padrão, conectado, com a carga ligada, os sensores de vazão de água (YF-S201), passagem (VL53L0X) e temperatura ambiente (AHT10) habilitados e o cliente MQTT gravando o histórico. |
| **Ação do usuário** | 1. Deixar o sistema funcionando por 2 minutos, apertando o botão uma vez por minuto.<br>2. Durante a janela, fazer água passar pelo sensor de vazão, realizar uma passagem diante do sensor de distância e acompanhar a leitura da temperatura ambiente.<br>3. Conferir as leituras no Monitor Serial e no histórico do cliente MQTT. |
| **Resposta esperada do sistema** | - 12 ciclos (±1) no serial, com a `amostra` crescendo de 1 em 1 e nenhuma nova linha `Reinicio:`.<br>- 12 ciclos (±1) publicados no broker, sem medição faltando em nenhum ciclo.<br>- 2 eventos do botão publicados.<br>- A passagem de água é registrada nas medições de vazão ou volume, a passagem diante do VL53L0X incrementa o contador e o AHT10 fornece uma leitura válida de temperatura ambiente. As medições correspondentes são publicadas no broker.<br>**Critério de aprovação:** Todos os itens atendidos. |
| **Resultado obtido** | Durante 2 minutos de operação, o Monitor Serial registrou cerca de 12 ciclos (dentro da tolerância de ±1), com a amostra aumentando de um em um e sem reinício. O broker recebeu os ciclos com todas as medições previstas e os dois eventos do botão. O YF-S201 registrou a passagem de água, o VL53L0X incrementou o contador de passagens e o AHT10 forneceu uma leitura válida de temperatura ambiente. As medições dos três sensores chegaram ao broker. Em um dos ciclos, houve uma perda breve de contato no sensor de tensão, e o broker recebeu as medições de energia com `STATUS_SENSOR_FAULT` (uma falha em qualquer canal marca as quatro). A leitura foi restabelecida em seguida, sem interromper a operação. Os critérios de continuidade da operação foram atendidos. |
| **Status** | Aprovado |
| **Observações** | Tipo: Sucesso. Evidência em vídeo: [Vídeo do CT50](https://www.youtube.com/shorts/ZO2Jll9WLOc). |

</details>

<a id="ct51"></a>

<details>
<summary><strong>CT51 - FALHA - Sensor de temperatura desconectado e reconectado | Aprovado</strong></summary>

| Campo | Descrição |
|---|---|
| **ID** | CT51 - FALHA |
| **Funcionalidade validada** | Tratamento de erro do sensor de temperatura; [**RF06**](#rf06), [**RN08**](#rn08). |
| **Situação de uso** | Um fio solto no sensor não pode virar uma temperatura errada na base: a leitura precisa sair marcada como falha e voltar sozinha quando o fio é recolocado. |
| **Configuração do ambiente** | Ambiente padrão, com o sensor ambiente em `STATUS_NORMAL`. |
| **Ação do usuário** | 1. Com o ESP32 ligado, retirar o jumper de SDA (GPIO 16) do sensor.<br>2. Observar 3 ciclos.<br>3. Recolocar o jumper e observar 3 ciclos. |
| **Resposta esperada do sistema** | - `!!! Sensor ambiente sem resposta ou leitura fora da faixa` no serial no 1º ciclo após a retirada.<br>- Em todos os ciclos sem o fio: `STATUS_SENSOR_FAULT` no CSV, `SEM LEITURA` na tela do ambiente e LEDs amarelo, vermelho (piscando) e azul.<br>- Energia e vazamento seguem em `STATUS_NORMAL`.<br>- Após recolocar: `STATUS_NORMAL` em até 2 ciclos, sem reiniciar (`uptime_s` contínuo e nenhuma nova linha `Reinicio:`).<br>**Critério de aprovação:** Todos os itens atendidos. |
| **Resultado obtido** | O sensor de temperatura operava normalmente antes da desconexão. Ao retirar o jumper SDA do GPIO 16, o LED vermelho piscou e os LEDs azul e amarelo sinalizaram a falha. O CSV registrou `STATUS_SENSOR_FAULT` para o sensor de temperatura nos três ciclos com o jumper desconectado, e os demais sensores permaneceram em `STATUS_NORMAL`. O display exibiu `SEM LEITURA` e o Monitor Serial apresentou o aviso esperado no primeiro ciclo após a desconexão. Após a reconexão do jumper, o sistema retomou o ciclo completo de operação em cerca de 10 segundos, com o sensor de temperatura de volta a `STATUS_NORMAL`. O valor de `uptime_s` seguiu aumentando e o Monitor Serial não exibiu uma nova linha `Reinicio:`, confirmando que o ESP32 permaneceu em operação. |
| **Status** | Aprovado |
| **Observações** | Tipo: Falha. Evidência em vídeo: [Vídeo do CT51](https://youtube.com/shorts/ZDvNhKV4Edw?is=whcsbtzdqS5-QbDF). |

</details>

<a id="ct52"></a>

<details>
<summary><strong>CT52 - FALHA - Sensor de corrente desconectado e reconectado | Aprovado</strong></summary>

| Campo | Descrição |
|---|---|
| **ID** | CT52 - FALHA |
| **Funcionalidade validada** | Tratamento de erro do sensor de corrente; [**RF06**](#rf06), [**RN08**](#rn08). |
| **Situação de uso** | O SCT-013 se solta do conector no quadro elétrico; o sistema deve sinalizar a falha e preservar a energia acumulada até a leitura ser restabelecida. |
| **Configuração do ambiente** | Ambiente padrão, com a carga ligada e a energia em `STATUS_NORMAL`. |
| **Ação do usuário** | 1. Com o ESP32 ligado, retirar o plugue do SCT-013 do jack P2.<br>2. Observar 3 ciclos.<br>3. Recolocar o plugue e observar 3 ciclos. |
| **Resposta esperada do sistema** | - Sem o plugue: as medições de energia saem com `STATUS_SENSOR_FAULT` no CSV, a tela 2 do LCD mostra `FALHA I`, os LEDs mostram a combinação de falha da energia (vermelho, ou vermelho e azul) e `energia_acumulada` não aumenta.<br>- Nenhum reinício do ESP32.<br>- Após recolocar: `STATUS_NORMAL` em até 2 ciclos.<br>**Critério de aprovação:** Todos os itens atendidos. |
| **Resultado obtido** | Ao retirar o plugue do SCT-013, o LED vermelho piscou, o display exibiu `SEM LEITURA` e o Monitor Serial indicou falha do sensor. Cerca de 10 segundos após reconectar o plugue, o LED vermelho parou de piscar, o LED verde acendeu, o display voltou a mostrar a potência e as leituras foram restabelecidas no Monitor Serial. Durante a desconexão, a tela 2 do LCD indicou `FALHA I`, o CSV registrou `STATUS_SENSOR_FAULT` e a energia acumulada permaneceu constante. O ESP32 permaneceu em operação durante o teste. Após a reconexão, as medições voltaram a `STATUS_NORMAL`. |
| **Status** | Aprovado |
| **Observações** | Tipo: Falha. Evidência em vídeo: [Vídeo do CT52](https://youtube.com/shorts/UB6UA1-A7Fs?is=rIj3S_Xyb13ekeW0). |

</details>

<a id="ct53"></a>

<details>
<summary><strong>CT53 - FALHA - Fio de sinal do sensor de vazamento desconectado | Aprovado</strong></summary>

| Campo | Descrição |
|---|---|
| **ID** | CT53 - FALHA |
| **Funcionalidade validada** | Tratamento de erro do sensor de vazamento; [**RF06**](#rf06). |
| **Situação de uso** | O fio de sinal da sonda se solta; o dispositivo não pode gerar um vazamento falso nem travar. |
| **Configuração do ambiente** | Ambiente padrão, com a sonda seca e o módulo alimentado em 3,3 V, com o sinal S ligado direto ao GPIO 34, sem divisor de tensão. |
| **Ação do usuário** | 1. Com o ESP32 ligado, retirar o fio S do GPIO 34, deixando o pino sem ligação.<br>2. Pingar água na sonda e observar 3 ciclos.<br>3. Reconectar o fio, secar a sonda e repetir a gota do [CT43](#ct43). |
| **Resposta esperada do sistema** | - `!!! Vazamento: sinal instavel ou fora da faixa (sensor solto?)` no serial no 1º ciclo após a retirada, porque o GPIO 34 não tem pull-up/pull-down interno e, sem o fio, o sinal varia mais que `VARIACAO_MAX_MV` entre as leituras do período.<br>- Em todos os ciclos sem o fio: `STATUS_SENSOR_FAULT` no CSV, LCD com `SEM LEITURA` e `Vazam. FALHA`, LED vermelho da combinação de falha e nenhum `vazamento_detectado` igual a 1, mesmo com a água da etapa 2.<br>- Energia e ambiente seguem em `STATUS_NORMAL` e nenhum reinício do ESP32.<br>- Após reconectar: `Vazamento: sinal de volta ao normal` no serial, `STATUS_NORMAL` em até 2 ciclos e a gota volta a ser detectada, como no [CT43](#ct43).<br>**Critério de aprovação:** Todos os itens atendidos. |
| **Resultado obtido** | Ao retirar o fio de sinal do sensor de vazamento do GPIO 34, o LED vermelho piscou e o display exibiu `SEM LEITURA` e `Vazam. FALHA`. No primeiro ciclo após a desconexão, o Monitor Serial exibiu o aviso de sinal instável ou fora da faixa. Nos três ciclos com o fio desconectado, o CSV registrou `STATUS_SENSOR_FAULT`, e `vazamento_detectado` permaneceu diferente de `1`, mesmo após pingar água na sonda. Energia e ambiente permaneceram em `STATUS_NORMAL` e o ESP32 seguiu em operação sem reiniciar. Após reconectar o fio, o Monitor Serial informou que o sinal voltou ao normal, o sensor retornou a `STATUS_NORMAL` em até dois ciclos e voltou a detectar a gota. |
| **Status** | Aprovado |
| **Observações** | Tipo: Falha. Evidência em vídeo: [Vídeo do CT53](https://youtube.com/shorts/7VNlcnJREXo?is=lIR7-whpNoi5ePag). |

</details>

<a id="ct54"></a>

<details>
<summary><strong>CT54 - MQTT - Queda do Wi-Fi e reconexão | Aprovado</strong></summary>

| Campo | Descrição |
|---|---|
| **ID** | CT54 - MQTT |
| **Funcionalidade validada** | Reconexão automática ao Wi-Fi; [**RF03**](#rf03), [**RN07**](#rn07), [**RNF05**](#rnf05). |
| **Situação de uso** | O sinal some no subsolo: o dispositivo não pode parar de medir e precisa voltar sozinho à rede. |
| **Configuração do ambiente** | Ambiente padrão, conectado, com o ponto de acesso que pode ser desligado, o MQTTX Web aberto e um cronômetro. |
| **Ação do usuário** | 1. Anotar a última `amostra` publicada e desligar o ponto de acesso.<br>2. Manter desligado por 60 s (6 ciclos).<br>3. Religar o ponto de acesso e cronometrar até a mensagem `online`. |
| **Resposta esperada do sistema** | - Durante a queda: 1 linha por ciclo no serial (6 linhas), gravação contínua no CSV, botão e LCD funcionando e nenhum reinício.<br>- O amarelo acende (sem Wi-Fi) em até 10 s após a queda.<br>- Serial registra as tentativas de reconexão.<br>- Após religar: `online` e telemetria de volta em até 30 s, sem reiniciar (`uptime_s` contínuo).<br>- As amostras do período sem rede estão no CSV.<br>**Critério de aprovação:** Todos os itens atendidos. |
| **Resultado obtido** | Ao desligar o ponto de acesso, o dispositivo perdeu a conexão e o status no broker passou a `offline`, enquanto o Monitor Serial continuou registrando os ciclos de medição, sem reinício do ESP32. Ao religar o ponto de acesso, o dispositivo se reconectou sozinho ao Wi-Fi e ao broker, e o status voltou a `online` em cerca de 10 s, dentro do limite de 30 s, com a telemetria chegando de novo ao broker. |
| **Status** | Aprovado |
| **Observações** | Tipo: Falha. Evidência em vídeo: [Vídeo do CT54](https://youtube.com/shorts/Ta6KwrdO1Wc). |

</details>

### 3.4.4. Protótipo Físico do Projeto (online)

&nbsp;&nbsp;&nbsp;&nbsp;Na Sprint 4, o protótipo físico do EcoFluxo (Figura 24) integrou a bancada ao painel web (Figura 25). O ESP32 coleta as medições dos sensores, exibe as leituras no LCD, grava os dados no cartão microSD e publica a telemetria no broker EMQX Cloud por MQTT. O backend valida as mensagens e armazena as leituras no Supabase. O painel apresenta as medições, o estado dos ativos e os alertas.

&nbsp;&nbsp;&nbsp;&nbsp;O protótipo tem dois botões físicos. O botão da bancada, ligado ao GPIO 35, avança a tela do LCD com um toque curto e abre ou fecha o portal de configuração do Wi-Fi ao ser mantido pressionado por 10 s. A troca de tela foi verificada no [CT44](#ct44), e a publicação do evento de toque via MQTT, no [CT46](#ct46). O botão EN/RESET da placa ESP32 reinicia o dispositivo. A retomada da operação após esse acionamento foi verificada no [CT30](#ct30).

&nbsp;&nbsp;&nbsp;&nbsp;Os cenários CS01 a CS06 documentam a operação normal, a geração de alertas, a conferência das leituras de energia e a recuperação após falhas de sensor ou de comunicação. Cada cenário descreve a configuração da bancada, a ação executada e a resposta esperada. Os diagramas de sequência UML mostram como o dispositivo e a plataforma interagem em cada caso.

<div align="center">
<sub>Figura 24 – Protótipo físico completo do EcoFluxo em operação online</sub><br>
<img src="../assets/computacao/prototipo-online/prototipo-completo.jpeg" alt="Bancada do EcoFluxo com ESP32 na protoboard, display LCD, LEDs, sensores e medidor de vazão ultrassônico TUF-2000M" width="520"><br>
<sup>Fonte: fotografia do grupo (2026).</sup>
</div>

<div align="center">
<sub>Figura 25 – Visão geral do painel EcoFluxo</sub><br>
<img src="../assets/manual/configuracao/painel-visao-geral.jpeg" alt="Tela Visão geral do painel EcoFluxo, com indicadores e resumo do estado dos ativos" width="800"><br>
<sup>Fonte: captura do Manual de Instruções do EcoFluxo (2026).</sup>
</div>

#### 3.4.4.1. Sensor de vibração MPU-6050

&nbsp;&nbsp;&nbsp;&nbsp;O módulo GY-521 com MPU-6050 foi instalado na protoboard do EcoFluxo (Figura 26) para medir vibração mecânica. O firmware usa o acelerômetro do módulo e calcula a aceleração RMS nos eixos X, Y e Z e a RMS resultante, em **g**. A amostragem ocorre a 500 Hz, e os resultados são consolidados a cada ciclo de telemetria de 10 segundos. O giroscópio permanece desativado para a aquisição de dados de vibração.

<div align="center">
<sub>Figura 26 – Módulo GY-521 com MPU-6050 instalado na protoboard do EcoFluxo</sub><br>
<img src="../assets/computacao/prototipo-fisico/sensor-vibracao-mpu6050.jpeg" alt="Módulo MPU-6050 montado na protoboard, com LED verde aceso" width="420"><br>
<sup>Fonte: fotografia do grupo (2026).</sup>
</div>

&nbsp;&nbsp;&nbsp;&nbsp;O [guia de montagem](outros/montagem-prototipo-fisico.md#sensor-de-vibração-mpu-6050-gy-521) detalha a ligação elétrica e a conferência inicial.

#### 3.4.4.2. Medidor de vazão ultrassônico TUF-2000M

&nbsp;&nbsp;&nbsp;&nbsp;O medidor de vazão ultrassônico `TUF-2000M` foi integrado ao EcoFluxo para medir a vazão e o volume de água de forma não invasiva, como prevê o [**RF04**](#rf04). Os dois transdutores `TM-1` são fixados na parede externa do tubo, com gel acoplante, sem corte da tubulação e sem contato com a água, o que permite a instalação em ramais em operação sem interromper o abastecimento do edifício. O medidor emite pulsos ultrassônicos a favor e contra o fluxo e calcula a velocidade da água pela diferença entre os dois tempos de trânsito. A vazão resulta dessa velocidade e da seção interna do tubo, calculada a partir dos parâmetros da tubulação configurados no próprio medidor. O volume é calculado pelo ESP32, que lê a vazão a cada segundo e soma vazão × tempo; o totalizador interno do medidor não é usado.

&nbsp;&nbsp;&nbsp;&nbsp;O medidor transmite os dados por uma porta RS485, um barramento diferencial resistente a ruído e adequado a cabos longos, com o protocolo **Modbus RTU** (9600 baud, 8N1, endereço 1). Como a UART do ESP32 opera em nível TTL de 3,3 V, a ligação passa pelo conversor `XY-K485`, que adapta os níveis elétricos e alterna sozinho entre transmissão e recepção. O conversor ocupa a UART2 do ESP32, com recepção no `GPIO 14` e transmissão no `GPIO 15`. A cada ciclo de 10 s, o firmware lê os registradores do medidor (função `03` do Modbus, com verificação `CRC-16`) por um leitor próprio, sem biblioteca externa, e grava em `/telemetria_ultrassom.csv`, com `sensor_id` igual a `TUF-2000M`, as seguintes medições:

- `vazao_instantanea`, em m³/h;
- `velocidade_fluxo`, em m/s;
- `qualidade_sinal`, de 0 a 99, que indica a intensidade e a estabilidade do sinal ultrassônico recebido;
- `volume_periodo`, em m³, volume calculado pela vazão durante o ciclo;
- `volume_acumulado`, em m³, soma do volume calculado desde a instalação.

&nbsp;&nbsp;&nbsp;&nbsp;O volume acumulado fica gravado no cartão microSD e é restaurado após cada reinício do ESP32, de modo que a contagem não recomeça do zero quando o dispositivo é desligado. O `volume_periodo` soma apenas as amostras válidas do ciclo: leituras com erro grave, sinal abaixo do mínimo ou vazão abaixo do corte de ruído, como com a água parada, não entram na soma. O ciclo é marcado como `STATUS_SENSOR_FAULT` ([**RN08**](#rn08)) quando o medidor não responde ao Modbus, situação sinalizada pelos LEDs amarelo, vermelho e azul acesos em conjunto, ou quando o medidor informa erro grave (por exemplo, ausência de sinal ou tubo vazio) ou valor fora da escala, situação sinalizada pelo LED vermelho. Sinal baixo ou de baixa qualidade gera apenas aviso no Monitor Serial. O LCD apresenta três telas: volume do período e acumulado, vazão e velocidade do fluxo, e qualidade do sinal com o código de erro do medidor.

**Roteiro de verificação em bancada**

1. Fixe os transdutores em um trecho reto de tubo com diâmetro dentro da faixa do `TM-1` e configure no medidor os parâmetros da tubulação, o Modbus RTU, a velocidade de 9600 baud e o endereço 1, conforme o guia de montagem.
2. Grave o firmware com `PERFIL_DEV` para a bancada completa ou `PERFIL_ULTRASSOM` para isolar o teste. Confirme no Monitor Serial a mensagem `TUF-2000M (Modbus, endereco 1)`, com a unidade e o multiplicador do totalizador.
3. Execute o [CT55](#ct55): com água passando pelo tubo, confira a vazão diferente de zero e o aumento do volume acumulado.
4. Em um teste de falha, desconecte os fios `A` e `B` do conversor e confira a indicação `STATUS_SENSOR_FAULT`, os LEDs amarelo, vermelho e azul acesos, a mensagem `SEM LEITURA` nas telas do medidor e a indicação `Sem Modbus` na terceira tela.

&nbsp;&nbsp;&nbsp;&nbsp;O [guia de montagem](outros/montagem-prototipo-fisico.md#medidor-de-vazão-ultrassônico-tuf-2000m) detalha a ligação elétrica, a configuração do medidor e a conferência inicial.

<a id="ct55"></a>

<details>
<summary><strong>CT55 - ULTRASSOM - Passagem de água identificada pelo medidor | Aprovado</strong></summary>

| Campo | Descrição |
|---|---|
| **ID** | CT55 - ULTRASSOM |
| **Funcionalidade validada** | Medição não invasiva de vazão e volume de água pelo `TUF-2000M`; [**RF04**](#rf04). |
| **Situação de uso** | A coordenadora de *Facilities* Juliana Ribeiro precisa acompanhar o consumo de água de um ramal sem interromper o abastecimento para cortar a tubulação. Antes de usar o volume nos painéis, a equipe confirma que o medidor identifica a passagem de água. |
| **Configuração do ambiente** | Medidor `TUF-2000M` com os transdutores `TM-1` fixados no tubo conforme o guia de montagem, conversor `XY-K485` ligado ao ESP32, firmware com `PERFIL_DEV` ou `PERFIL_ULTRASSOM`, LCD ligado e água inicialmente parada. |
| **Ação do usuário** | 1. Com a água parada, observar a vazão (`Q:`) e anotar o volume acumulado (`T:`) nas telas do LCD.<br>2. Liberar a passagem de água e acompanhar as leituras por três ciclos (30 s).<br>3. Enquanto a água ainda estiver passando, conferir no LCD se a vazão saiu de zero e se o volume acumulado aumentou em relação ao valor inicial. |
| **Resposta esperada do sistema** | Com água passando, o LCD mostra vazão instantânea diferente de zero e volume acumulado maior que o inicial.<br>**Critério de aprovação:** observar no LCD as duas indicações durante o ensaio. |
| **Resultado obtido** | Com a passagem de água, o LCD exibiu vazão instantânea diferente de zero e aumento do volume acumulado em relação à leitura inicial. |
| **Status** | Aprovado |
| **Evidências** | [Vídeo do CT55: teste do medidor ultrassônico](https://www.youtube.com/watch?v=NTquVFwq13w) |
| **Observações** | Tipo: Sucesso. O ensaio confirmou a detecção de fluxo em bancada. |

</details>

#### 3.4.4.3. Cenários de teste do sistema completo

&nbsp;&nbsp;&nbsp;&nbsp;Os cenários a seguir descrevem situações de uso da plataforma EcoFluxo como um todo, do sensor na bancada até a tela do usuário: o ESP32 mede e publica no broker EMQX Cloud, o backend grava as leituras no Supabase e o painel web mostra os ativos e os alertas (seção 3.3.5). Cada cenário parte da rotina de uma persona (seção 3.2.1) e de uma necessidade da JLL registrada nos requisitos (seções 3.3.1 a 3.3.3) ou na matriz de riscos (seção 3.1.5), e serve de base para os testes do protótipo online. São seis cenários, identificados pelo prefixo **CS** (cenário do sistema): três de sucesso, que mostram a operação normal, o alerta de uma leitura fora do limite e a conferência da potência entre o LCD e o painel, e três de falha, que reproduzem o sensor desconectado, a queda do Wi-Fi e o broker indisponível.

&nbsp;&nbsp;&nbsp;&nbsp;Os cenários de falha seguem os pontos fracos já conhecidos da solução: dados de sensores incompletos ou inconsistentes (ameaça A2), alertas incorretos (ameaça A5), o sinal fraco das casas de máquinas e subsolos, apontado pela JLL na Sprint Review 1, e a dependência de um broker externo no plano gratuito (seção 3.4.3.24). Em todos eles, a regra é a mesma: uma leitura com falha nunca pode aparecer como uma medição real ([**RN08**](#rn08)), e uma queda de comunicação não pode interromper a coleta ([**RN07**](#rn07)).

**Ambiente de teste**

&nbsp;&nbsp;&nbsp;&nbsp;Salvo indicação contrária no próprio cenário, todos partem do ambiente abaixo:

- **Dispositivo:** o mesmo ambiente da seção 3.4.3.25, com ESP32, firmware no `PERFIL_DEV` da versão usada no ensaio e cartão microSD inserido, publicando em `jll/predio-01/bancada-01` (Quadro 11). As fichas descrevem os sensores conferidos em cada cenário. O perfil atual troca o `YF-S201` pelo `TUF-2000M` e inclui o `MPU-6050`, descritos nas seções 3.4.4.2 e 3.4.4.1;
- **Plataforma:** backend em execução e conectado ao broker, com o local da bancada, os quatro ativos (`Caixa d'água`, `Caixa de energia`, `Ar-condicionado` e `Presença de pessoas`) e o dispositivo `esp32-bancada-01` cadastrados no Supabase, com ciclo de 10 s (`sampling_interval_s = 10`), conforme o [README do backend](../src/backend/README.md). Com esse ciclo, um ativo fica `Desconectado` depois de 3 ciclos sem leitura, ou seja, 30 s ([**RF07**](#rf07));
- **Interfaces:** painel web aberto em um computador, como a coordenadora, e em um celular, como o técnico;
- **Instrumentos:** MQTTX Web inscrito em `{base}/#` (Quadro 11), Monitor Serial em 115200 baud, acesso ao console do EMQX Cloud, cronômetro e celular para filmar. O ESP32 e o computador de teste ficam sincronizados por NTP, para comparar o `timestamp_coleta` com o horário em que a informação aparece no painel.

<div align="center">
<sub>Quadro 13 – Cenários de teste do sistema completo</sub>
</div>

| ID | Cenário | Tipo | Persona | Necessidade da JLL | Requisitos | Status |
|:---:|---|:---:|---|---|---|:---:|
| [CS01](#cs01) | Operação normal, do sensor ao painel | Sucesso | Juliana Ribeiro | Ver o estado real dos equipamentos sem ir até eles | RF04, RF05, RF07, RNF03 | Aprovado |
| [CS02](#cs02) | Temperatura do ar-condicionado acima do limiar gera alerta | Sucesso | Marcos Oliveira | Saber na hora quando um ativo Tier 1 sai do normal | RF07, RF08, RN02, RN03, RNF02, RNF07 | Aprovado |
| [CS03](#cs03) | Potência coletada refletida na plataforma e consistente com o LCD | Sucesso | Pedro Vaz | Conferir a tensão, a corrente e a potência ativa exibidas no painel | RF04, RF05, RNF01 | Aprovado |
| [CS04](#cs04) | Sensor de temperatura desconectado durante a operação | Falha | Marcos Oliveira | Não confundir falha de sensor com anomalia do equipamento | RF06, RF07, RF08, RN08 | Aprovado |
| [CS05](#cs05) | Queda do Wi-Fi na casa de máquinas | Falha | Marcos Oliveira | Continuar coletando com sinal fraco e não confiar em dado parado | RF03, RF07, RN07, RNF05 | Aprovado |
| [CS06](#cs06) | Broker indisponível com a rede do prédio funcionando | Falha | Juliana Ribeiro | Saber quando os dados pararam de chegar | RF03, RF05, RF07, RN07 | Aprovado |

<div align="center">
<sup>Fonte: elaborado pelos autores (2026).</sup>
</div>

&nbsp;&nbsp;&nbsp;&nbsp;Os blocos abaixo seguem o formato da seção 3.4.3: situação de uso, configuração do ambiente, ação do usuário e resposta esperada do sistema, com o critério de aprovação. Os seis casos foram executados, com os campos de resultado obtido, status e evidências preenchidos.

<a id="cs01"></a>

<details>
<summary><strong>CS01 - Operação normal, do sensor ao painel | Aprovado</strong></summary>

| Campo | Descrição |
|---|---|
| **ID** | CS01 |
| **Situação de uso** | No início do dia, ou antes de visitar um edifício, a coordenadora Juliana Ribeiro abre o painel para ver se os equipamentos estão funcionando. O que aparece na tela precisa ser o mesmo que está sendo medido no local. |
| **Persona e necessidade de negócio** | Juliana Ribeiro (cenários "início do dia" e "visita a outro edifício", seção 3.2.1) e Marcos Oliveira. A JLL quer acompanhar os equipamentos sem depender de anotações manuais e planilhas separadas (seção 3.1.3.1). |
| **Requisitos** | [**RF04**](#rf04), [**RF05**](#rf05), [**RF07**](#rf07), [**RNF03**](#rnf03). |
| **Configuração do ambiente** | Ambiente padrão, com Wi-Fi e broker ativos, todos os sensores em `STATUS_NORMAL` e nenhum alerta aberto para os quatro ativos. |
| **Ação do usuário** | 1. Ligar o ESP32 e aguardar a mensagem `online` em `{base}/status`.<br>2. Abrir a tela de ativos no computador, com o perfil de gestor.<br>3. Durante 2 minutos (12 ciclos), comparar a cada ciclo os valores do LCD com os do painel. |
| **Resposta esperada do sistema** | - `online` em `{base}/status` e, a cada 10 s, uma mensagem por medição em `{base}/telemetria` com os sete campos do [**RF05**](#rf05).<br>- No painel, os quatro ativos em `Normal`, com a última leitura de cada sensor atualizada a cada ciclo, sem recarregar a página, e o horário da última comunicação ([**RF07**](#rf07)).<br>- Os valores do painel iguais aos do LCD no mesmo ciclo, considerando o arredondamento de cada tela.<br>- Nenhuma leitura com `STATUS_SENSOR_FAULT`.<br>**Critério de aprovação:** 12 ciclos seguidos exibidos no painel, sem ciclo faltando, com os valores iguais aos do LCD e os quatro ativos em `Normal` no computador, com o perfil de gestor. |
| **Resultado obtido** | Ao ligar o ESP32, a mensagem `online` apareceu no cliente MQTT e a telemetria passou a chegar ao broker. Em seguida, a plataforma foi aberta no computador, com o perfil de gestor, e os quatro ativos apareceram como `Normal`, com a última comunicação atualizada a cada ciclo, sem recarregar a página.<br>Durante os 2 minutos (12 ciclos) de observação, nenhum ciclo faltou, os valores do painel foram iguais aos do LCD e nenhuma leitura foi publicada com `STATUS_SENSOR_FAULT`. |
| **Status** | Aprovado |
| **Evidências** | [Vídeo do CS01](https://youtu.be/LZWIbhqdFlU) |
| **Observações** | Tipo: Sucesso. A conferência no celular saiu deste caso: a tela do técnico no celular é verificada no teste de usabilidade do [**RNF04**](#rnf04) (seção 3.3.3.1). |

</details>

<a id="cs02"></a>

<details>
<summary><strong>CS02 - Temperatura do ar-condicionado acima do limiar gera alerta | Aprovado</strong></summary>

| Campo | Descrição |
|---|---|
| **ID** | CS02 |
| **Situação de uso** | Durante a ronda, a temperatura do ar-condicionado, um ativo Tier 1, passa do limite cadastrado. O técnico Marcos Oliveira precisa receber o alerta no celular na hora, com o ativo e o valor medido, e a coordenadora vê o mesmo alerta no painel. |
| **Persona e necessidade de negócio** | Marcos Oliveira (cenário "alerta crítico", seção 3.2.1) e Juliana Ribeiro. Uma falha em um equipamento crítico pode parar a operação do cliente (seção 3.1.3.1), por isso a climatização tem prioridade ([**RN03**](#rn03)), e o alerta não abre chamados no sistema de ordens de serviço ([**RN02**](#rn02)). |
| **Requisitos** | [**RF07**](#rf07), [**RF08**](#rf08), [**RN02**](#rn02), [**RN03**](#rn03), [**RNF02**](#rnf02), [**RNF07**](#rnf07). |
| **Configuração do ambiente** | Ambiente padrão, com o ativo `Ar-condicionado` cadastrado como Tier 1 (`is_tier_1 = true`) e sem alerta aberto para ele. Antes do teste, anotar a temperatura medida pelo `AHT10` e cadastrar na plataforma, para esse ativo, um limiar de atenção 2 °C acima dela, sem regravar o firmware. O limiar precisa ficar abaixo de 35 °C, o limiar local do ESP32 (seção 3.4.3.23), para que o alerta venha da plataforma. |
| **Ação do usuário** | 1. Segurar o `AHT10` entre os dedos até a temperatura passar do limiar.<br>2. Anotar o `timestamp_coleta` da primeira leitura acima do limiar no MQTTX Web e cronometrar até o alerta aparecer no celular.<br>3. Manter o sensor aquecido por mais 3 ciclos e observar a fila de alertas. |
| **Resposta esperada do sistema** | - A leitura acima do limiar chega com `STATUS_NORMAL`, porque é uma medição real, e não uma falha de sensor.<br>- Um alerta aparece na tela de alertas, no celular e no computador, com a prioridade `Atenção`, o ativo `Ar-condicionado`, o valor medido e a situação `Pendente`, em até 10 s após o `timestamp_coleta` ([**RNF02**](#rnf02)).<br>- O ativo `Ar-condicionado` passa para `Atenção`.<br>- A plataforma publica `{"comando":"led_alerta","acao":"ligar"}` em `{base}/comando`, e o LED amarelo do dispositivo pisca com o verde aceso (seção 3.4.3.23).<br>- Nos ciclos seguintes, com a temperatura ainda acima do limiar, não surge outro alerta para a mesma anomalia ([**RF08**](#rf08)).<br>- Nenhuma requisição sai da plataforma para o sistema de chamados da JLL ([**RN02**](#rn02)).<br>**Critério de aprovação:** um único alerta, com os dados corretos, exibido em até 10 s, o ativo em `Atenção` e o LED de alerta ligado. |
| **Resultado obtido** | A temperatura ultrapassou o limiar cadastrado e gerou um único alerta de Atenção, com os dados corretos, exibido em até 10 s. O ativo Ar-condicionado passou para Atenção e o LED de alerta do dispositivo foi acionado. |
| **Status** | Aprovado |
| **Evidências** | [Vídeo do CS02](https://www.youtube.com/shorts/FaoRmfMUjMA) |
| **Observações** | Tipo: Sucesso. |

</details>

<a id="cs03"></a>

<details>
<summary><strong>CS03 - Potência coletada refletida na plataforma e consistente com o LCD | Aprovado</strong></summary>

| Campo | Descrição |
|---|---|
| **ID** | CS03 |
| **Situação de uso** | O consultor Pedro Vaz usa os dados de energia dos edifícios para calcular os indicadores ESG. A tensão, a corrente e a potência que aparecem na plataforma precisam ser as mesmas medidas no local, para que o relatório não leve ao cliente um dado diferente do coletado. |
| **Persona e necessidade de negócio** | Pedro Vaz (cenários "fechamento da apuração mensal" e "apresentação de resultados", seção 3.2.1) e Juliana Ribeiro. Os indicadores vão para relatórios ESG de clientes e investidores ([**RNF01**](#rnf01)). |
| **Requisitos** | [**RF04**](#rf04), [**RF05**](#rf05), [**RNF01**](#rnf01). |
| **Configuração do ambiente** | Ambiente padrão, montado na bancada do laboratório do Inteli, com o `SCT-013-030` preso em volta de um dos fios do cabo de alimentação da bancada e o `ZMPT101B` ligado a uma tomada da mesma bancada. Seguir as regras de segurança da seção 3.4.3.25. |
| **Ação do usuário** | 1. Com o ESP32 em operação, abrir o painel e localizar o ativo `Caixa de energia`.<br>2. Verificar na plataforma se os sensores de energia aparecem conectados.<br>3. Durante 5 ciclos, comparar a cada ciclo a tela de energia do LCD (tensão, corrente e potência) com os valores do ativo `Caixa de energia` no painel. |
| **Resposta esperada do sistema** | - A cada ciclo, o ESP32 coleta a tensão (`ZMPT101B`) e a corrente (`SCT-013-030`) na mesma janela, calcula a potência ativa a partir dessas amostras, exibe os três valores no LCD e os publica em `{base}/telemetria` como `tensao_rms` (V), `corrente_rms` (A) e `potencia_ativa` (W).<br>- No painel, a tensão, a corrente e a potência ativa do ativo `Caixa de energia` iguais às do LCD no mesmo ciclo, considerando o arredondamento de cada tela, e atualizadas a cada ciclo sem recarregar a página.<br>- Os sensores de energia exibidos como conectados na plataforma.<br>- Nenhuma leitura de energia com `STATUS_SENSOR_FAULT` no período.<br>**Critério de aprovação:** 5 ciclos seguidos com a tensão, a corrente e a potência do painel iguais às do LCD e os sensores de energia conectados na plataforma. |
| **Resultado obtido** | Os sensores de energia apareceram conectados na plataforma. Em seguida, durante os 5 ciclos de observação, a tensão, a corrente e a potência ativa exibidas no painel para o ativo `Caixa de energia` foram iguais às do LCD no mesmo ciclo. |
| **Status** | Aprovado |
| **Evidências** | [Vídeo do CS03](https://youtu.be/GtQTrNKmf_M) |
| **Observações** | Tipo: Sucesso. |

</details>

<a id="cs04"></a>

<details>
<summary><strong>CS04 - Sensor de temperatura desconectado durante a operação | Aprovado</strong></summary>

| Campo | Descrição |
|---|---|
| **ID** | CS04 |
| **Situação de uso** | Um fio do sensor do ar-condicionado se solta. A falha não pode virar uma temperatura errada no painel, nem um alerta falso no celular do técnico, nem entrar nos totais usados nos relatórios. |
| **Persona e necessidade de negócio** | Marcos Oliveira, que não costuma conferir se uma leitura digital é confiável, e Pedro Vaz, que precisa de dados válidos (seção 3.2.1). Corresponde às ameaças A2 e A5 da matriz de riscos (seção 3.1.5). |
| **Requisitos** | [**RF06**](#rf06), [**RF07**](#rf07), [**RF08**](#rf08), [**RN08**](#rn08). |
| **Configuração do ambiente** | Ambiente padrão, com o `AHT10` em `STATUS_NORMAL`, o limiar do CS02 cadastrado para o `Ar-condicionado` e nenhum alerta aberto para esse ativo. |
| **Ação do usuário** | 1. Com o sistema em operação, retirar o jumper de SDA (`GPIO 16`) do `AHT10`, como no [CT51](#ct51).<br>2. Observar 6 ciclos (60 s) no LCD, no MQTTX Web e no painel.<br>3. Recolocar o jumper e observar mais 3 ciclos. |
| **Resposta esperada do sistema** | - No dispositivo: `SEM LEITURA` na tela do ambiente, LEDs amarelo, vermelho (piscando) e azul, e mensagens de temperatura e umidade publicadas com `STATUS_SENSOR_FAULT`, enquanto energia e vazamento seguem em `STATUS_NORMAL`.<br>- No painel: a medição do `Ar-condicionado` sinalizada como falha de sensor, sem aparecer como uma temperatura válida.<br>- Nenhum alerta de temperatura criado, porque falha de sensor não é anomalia do equipamento ([**RF06**](#rf06)).<br>- O ativo não passa para `Desconectado`, porque o dispositivo continua se comunicando.<br>- As leituras com falha ficam gravadas na base e fora das médias e dos totais ([**RN08**](#rn08)).<br>- Após recolocar o jumper: `STATUS_NORMAL` em até 2 ciclos e a temperatura válida de volta ao painel, sem reiniciar o ESP32.<br>**Critério de aprovação:** todos os itens atendidos. |
| **Resultado obtido** | Ao desconectar o AHT10, o LCD exibiu `SEM LEITURA` e os LEDs amarelo, vermelho piscante e azul sinalizaram a falha. A temperatura e a umidade foram publicadas com `STATUS_SENSOR_FAULT`, enquanto energia e vazamento permaneceram em `STATUS_NORMAL`.<br>O painel indicou falha de sensor, sem apresentar temperatura válida, gerar alerta de temperatura ou marcar o ativo como `Desconectado`. A base registrou as leituras com falha e as excluiu das médias e dos totais.<br>Após recolocar o jumper, o sensor voltou a `STATUS_NORMAL` em até dois ciclos e a temperatura válida reapareceu no painel sem reiniciar o ESP32. |
| **Status** | Aprovado |
| **Evidências** | [Vídeo do CS04: desconexão do sensor de temperatura](https://www.youtube.com/shorts/U2wpB5KkMLg) |
| **Observações** | Tipo: Falha. |

</details>

<a id="cs05"></a>

<details>
<summary><strong>CS05 - Queda do Wi-Fi na casa de máquinas | Aprovado</strong></summary>

| Campo | Descrição |
|---|---|
| **ID** | CS05 |
| **Situação de uso** | O sinal some na casa de máquinas. O dispositivo precisa continuar medindo, e o painel precisa mostrar que os dados pararam de chegar, para a coordenadora não tomar uma leitura antiga como atual. Quando o sinal volta, tudo se recupera sozinho. |
| **Persona e necessidade de negócio** | Marcos Oliveira (cenário "casa de máquinas ou subsolo", seção 3.2.1) e Juliana Ribeiro. A JLL apontou na Sprint Review 1 o sinal fraco e as redes bloqueadas nos prédios dos clientes ([**RF03**](#rf03)). |
| **Requisitos** | [**RF03**](#rf03), [**RF07**](#rf07), [**RN07**](#rn07), [**RNF05**](#rnf05). |
| **Configuração do ambiente** | Ambiente padrão, com o ponto de acesso que pode ser desligado, os quatro ativos em `Normal` e o painel aberto. |
| **Ação do usuário** | 1. Anotar a última `amostra` publicada e desligar o ponto de acesso.<br>2. Manter desligado por 2 minutos (12 ciclos), observando o dispositivo e o painel.<br>3. Religar o ponto de acesso e cronometrar até a mensagem `online` e até os ativos voltarem a `Normal`.<br>4. Depois de `online`, conferir na base as leituras do período sem rede pela `amostra` (a primeira depois da anotada no passo 1).<br>*Na execução registrada no vídeo, o ponto de acesso foi a rede do celular de um integrante, e a volta foi feita pela rede do Inteli.* |
| **Resposta esperada do sistema** | - No dispositivo: LED amarelo em até 10 s, medição contínua e nenhum reinício, como no [CT54](#ct54).<br>- O broker publica `offline` em `{base}/status` cerca de 15 s após a queda.<br>- No painel: os quatro ativos em `Desconectado` em até 40 s após a queda (3 ciclos sem leitura mais o ciclo em andamento), sem continuar como `Normal` com a última leitura.<br>- Após religar: `online` e telemetria de volta em até 30 s, sem reiniciar, e os ativos de volta a `Normal` no primeiro ciclo recebido.<br>- As leituras do período sem rede, gravadas no cartão, chegam à base pela sincronização (seção 3.4.4.8), em ordem, sem duplicidade e sem lacuna na `amostra` ([**RF03**](#rf03), [**RN07**](#rn07)). Sem relógio sincronizado na coleta, a hora delas aparece como reconstruída ou estimada (`hora_origem`).<br>**Critério de aprovação:** todos os itens atendidos. |
| **Resultado obtido** | A queda do Wi-Fi foi provocada com o dispositivo conectado à rede do celular de um dos integrantes, cuja conexão foi desligada em seguida. O LED amarelo acendeu cerca de 10 s depois, o ESP32 continuou medindo sem reiniciar, o broker publicou `offline` em `{base}/status` 10 s após a queda e os quatro ativos ficaram `Desconectado` no painel 28 s após a queda.<br>Depois, o dispositivo foi conectado à rede do Inteli e, em 26 s, a mensagem `online` e a telemetria voltaram, sem reiniciar, e os ativos retornaram a `Normal`.<br>As leituras do período sem rede, gravadas no cartão, chegaram à base pela sincronização (seção 3.4.4.8), em ordem, sem duplicidade e sem lacuna na `amostra`, com a hora reconstruída (`hora_origem`) ([**RF03**](#rf03), [**RN07**](#rn07)). |
| **Status** | Aprovado |
| **Evidências** | [Vídeo do CS05](https://youtu.be/Cxct09TvP2I) |
| **Observações** | Tipo: Falha. |

</details>

<a id="cs06"></a>

<details>
<summary><strong>CS06 - Broker indisponível com a rede do prédio funcionando | Aprovado</strong></summary>

| Campo | Descrição |
|---|---|
| **ID** | CS06 |
| **Situação de uso** | O broker em nuvem sai do ar, por falha do serviço ou porque a cota do plano gratuito acabou, enquanto a rede do prédio continua funcionando. O dispositivo não pode parar de medir, a plataforma precisa mostrar que os dados pararam de chegar, e tudo deve voltar sozinho quando o broker voltar. |
| **Persona e necessidade de negócio** | Juliana Ribeiro, que hoje precisa buscar outra fonte de dados quando a plataforma de um parceiro falha (seção 3.2.1). O broker é um serviço externo, e a JLL não pode perder a coleta por causa dele (seção 3.4.3.24). |
| **Requisitos** | [**RF03**](#rf03), [**RF05**](#rf05), [**RF07**](#rf07), [**RN07**](#rn07). |
| **Configuração do ambiente** | Ambiente padrão, com o Wi-Fi mantido, os quatro ativos em `Normal`, o painel aberto e acesso ao console do EMQX Cloud e à rota `GET /api/saude` do backend. |
| **Ação do usuário** | 1. Parar o broker pelo botão *Stop* do console do EMQX Cloud, como no [CT49](#ct49).<br>2. Depois que o broker parar, manter parado por mais 60 s, observando o dispositivo, o painel e a `GET /api/saude`.<br>3. Religar pelo botão *Start* e cronometrar, a partir do broker em execução, até a mensagem `online` e até os ativos voltarem a `Normal`. |
| **Resposta esperada do sistema** | - No dispositivo: LEDs amarelo e azul (Wi-Fi sem broker), novas tentativas de conexão no serial, medição, cartão, LCD e botão funcionando e nenhum reinício.<br>- No backend: a `GET /api/saude` mostra o MQTT desconectado.<br>- No painel: os quatro ativos em `Desconectado` após 3 ciclos sem leitura.<br>- Após religar: o ESP32 e o backend se reconectam sozinhos, `online` e telemetria de volta em até 30 s, a `GET /api/saude` mostra o MQTT conectado e os ativos voltam a `Normal`.<br>- As leituras do período sem broker chegam à base como no CS05 ([**RF03**](#rf03)).<br>**Critério de aprovação:** todos os itens atendidos, sem reiniciar o ESP32 nem o backend. |
| **Resultado obtido** | Durante a indisponibilidade do broker, o Wi-Fi permaneceu ativo. Os LEDs amarelo e azul sinalizaram a falha e o monitor serial registrou tentativas de reconexão. O ESP32 continuou medindo e gravando no cartão, com o LCD e o botão operacionais. A rota `GET /api/saude` indicou MQTT desconectado, e os quatro ativos apareceram como `Desconectado` após três ciclos sem leitura.<br>Quando o broker voltou, o ESP32 e o backend se reconectaram automaticamente, sem reiniciar. A mensagem `online` e a telemetria voltaram em até 30 s, a rota de saúde voltou a indicar MQTT conectado e os quatro ativos retornaram a `Normal`. As leituras do período sem broker chegaram à base na ordem original, com o horário de coleta preservado e sem duplicidade. |
| **Status** | Aprovado |
| **Evidências** | [Vídeo do CS06](https://www.youtube.com/watch?v=3oFfUHWX5Kg) |
| **Observações** | Tipo: Falha. O broker demora alguns minutos para parar e voltar pelo console ([CT49](#ct49)). |

</details>

#### 3.4.4.4. Diagramas de sequência dos cenários de sucesso

&nbsp;&nbsp;&nbsp;&nbsp;O diagrama de sequência é um diagrama da UML (*Unified Modeling Language*) que mostra como os componentes de um sistema trocam mensagens ao longo do tempo para realizar uma tarefa. Os componentes, chamados de participantes, ficam lado a lado no topo, cada um com uma linha vertical tracejada que representa a sua presença durante o fluxo. As mensagens aparecem como setas entre essas linhas e são lidas de cima para baixo, na ordem em que acontecem. Por isso, esse tipo de diagrama foi usado para descrever os testes do sistema completo: ele mostra o que o usuário faz, por onde a informação passa e em que momento cada parte responde.

**Como ler os diagramas**

- **Participantes:** o **Usuário** é quem executa o teste; o **ESP32** é o dispositivo da bancada, com os sensores, o LCD, os LEDs e o cartão microSD; o **Broker EMQX Cloud** recebe e repassa as mensagens MQTT; o **Backend** grava as leituras, executa o motor de alertas e atende o painel; o **Supabase** é o banco de dados; o **Painel web** é a tela aberta no computador ou no celular, com o perfil indicado entre parênteses; e o **Console EMQX Cloud** é o painel de administração do broker, usado no CS06 para parar e iniciar o serviço.
- **Seta contínua:** envio de uma mensagem ou de um pedido, como uma publicação MQTT ou uma requisição `GET`.
- **Seta tracejada:** resposta ou aviso, como os dados devolvidos ao painel ou um evento SSE.
- **Seta que volta ao mesmo participante:** processamento interno, como medir os sensores ou comparar uma leitura com o limiar.
- **Números:** a ordem das mensagens.
- **Caixa `loop`:** trecho que se repete, com a quantidade indicada no título.
- **Caixa `par`:** trechos que acontecem ao mesmo tempo, separados por uma linha tracejada (CS05 e CS06).
- **Nota amarela:** condição de partida do teste ou observação.

&nbsp;&nbsp;&nbsp;&nbsp;Os diagramas de sequência UML a seguir descrevem o fluxo de teste dos cenários de sucesso CS01 a CS03 (Quadro 13). Cada diagrama mostra, na ordem em que acontecem, as mensagens trocadas entre o usuário, o ESP32, o broker EMQX Cloud, o backend, o Supabase e o painel web, a partir da ação do usuário e da resposta esperada de cada cenário. Os tópicos, as rotas e os nomes das medições são os do firmware e do backend entregues na Sprint 4: o ESP32 publica cada medição em `{base}/telemetria` com QoS 1, o backend assina `jll/+/+/telemetria`, grava as leituras no Supabase em lotes a cada 1 s e avisa o painel por *Server-Sent Events* (`/api/eventos`), e o painel, ao receber o aviso, busca de novo os dados da tela aberta.

&nbsp;&nbsp;&nbsp;&nbsp;Depois de gravar cada lote, o backend passa as leituras válidas pelo motor de alertas, que compara cada uma com os limiares cadastrados na tela Limites ([**RF08**](#rf08)). Quando uma leitura passa do limiar, o motor grava o alerta, avisa o painel com o evento SSE `alerta`, que faz a tela recarregar na hora, e publica o comando `led_alerta` em `{base}/comando`.

**CS01 - Operação normal, do sensor ao painel**

&nbsp;&nbsp;&nbsp;&nbsp;Depois que o ESP32 se conecta ao broker e publica `online`, cada ciclo de 10 s percorre o caminho completo, do sensor ao painel, e o usuário compara o valor do painel com o do LCD no mesmo ciclo (Figura 27). O laço se repete 12 vezes, que é o critério de aprovação do cenário.

<div align="center">
<sub>Figura 27 – Diagrama de sequência do CS01</sub><br>
<a href="../assets/computacao/prototipo-online/diagrama-sequencia-cs01.png"><img src="../assets/computacao/prototipo-online/diagrama-sequencia-cs01.png" alt="Diagrama de sequência do CS01 entre usuário, ESP32, broker EMQX Cloud, backend, Supabase e painel web: o ESP32 se conecta e publica online, e a cada ciclo de 10 s a telemetria é gravada e o painel é atualizado, por 12 ciclos" width="900"></a><br>
<sup>Fonte: elaborado pelos autores (2026).</sup>
</div>

**CS02 - Temperatura do ar-condicionado acima do limiar gera alerta**

&nbsp;&nbsp;&nbsp;&nbsp;Antes do teste, o limiar de atenção do `Ar-condicionado` é cadastrado na tela Limites, sem regravar o firmware ([**RNF07**](#rnf07)). A leitura acima do limiar chega ao backend como uma medição normal, com `STATUS_NORMAL`, e é a plataforma que decide abrir o alerta e ligar o LED de alerta do dispositivo (Figura 28). O usuário cronometra do `timestamp_coleta` até o alerta aparecer no celular e, nos 3 ciclos seguintes, confere que o mesmo alerta não se repete.

<div align="center">
<sub>Figura 28 – Diagrama de sequência do CS02</sub><br>
<a href="../assets/computacao/prototipo-online/diagrama-sequencia-cs02.png"><img src="../assets/computacao/prototipo-online/diagrama-sequencia-cs02.png" alt="Diagrama de sequência do CS02: o limiar é cadastrado na tela Limites, a temperatura acima do limiar é gravada, o motor de alertas cria o alerta Atenção, avisa os painéis do técnico e do gestor e liga o LED de alerta do ESP32, sem repetir o alerta nos ciclos seguintes" width="900"></a><br>
<sup>Fonte: elaborado pelos autores (2026).</sup>
</div>

**CS03 - Potência coletada refletida na plataforma e consistente com o LCD**

&nbsp;&nbsp;&nbsp;&nbsp;O usuário confere se os sensores de energia aparecem conectados na plataforma e, durante 5 ciclos, compara a tensão, a corrente e a potência do LCD com as do ativo `Caixa de energia` no painel (Figura 29).

<div align="center">
<sub>Figura 29 – Diagrama de sequência do CS03</sub><br>
<a href="../assets/computacao/prototipo-online/diagrama-sequencia-cs03.png"><img src="../assets/computacao/prototipo-online/diagrama-sequencia-cs03.png" alt="Diagrama de sequência do CS03: o usuário abre a tela de ativos e, em 5 ciclos de 10 s, o ESP32 mede a tensão e a corrente, calcula a potência, mostra os três valores no LCD e os publica, o backend grava as leituras e o painel é atualizado, e o usuário compara os valores do LCD com os do painel" width="900"></a><br>
<sup>Fonte: elaborado pelos autores (2026).</sup>
</div>

#### 3.4.4.5. Diagramas de sequência dos cenários de falha

&nbsp;&nbsp;&nbsp;&nbsp;Os diagramas de sequência UML a seguir descrevem o fluxo de teste dos cenários de falha CS04 a CS06 (Quadro 13), com os mesmos participantes e convenções dos cenários de sucesso (seção 3.4.4.4). Cada diagrama mostra como a falha é detectada, como o dispositivo e a plataforma a sinalizam e como o sistema volta ao funcionamento normal depois que a causa é removida, sem reiniciar o ESP32 nem o backend.

&nbsp;&nbsp;&nbsp;&nbsp;Nos três casos, o ESP32 continua medindo e gravando no cartão microSD ([**RN07**](#rn07)). Quando a comunicação cai (CS05 e CS06), o motor de alertas, que confere a cada 10 s o último contato de cada dispositivo, abre o aviso "Bancada sem comunicação" depois de 3 ciclos sem leitura e o resolve sozinho quando as leituras voltam ([**RF07**](#rf07)). Quando a conexão volta, o ESP32 pede à plataforma as amostras que faltam e reenvia do cartão as leituras gravadas durante a queda ([**RF03**](#rf03)), pela sincronização descrita na seção 3.4.4.8.

**CS04 - Sensor de temperatura desconectado durante a operação**

&nbsp;&nbsp;&nbsp;&nbsp;Sem resposta do `AHT10`, o ESP32 continua publicando temperatura e umidade, mas com os últimos valores válidos e `STATUS_SENSOR_FAULT` (Figura 30). O backend grava essas leituras, o motor de alertas as ignora, e o painel mostra a medição como falha de sensor, sem tratar o ativo como `Desconectado`, porque o dispositivo continua se comunicando. Ao recolocar o jumper, a leitura volta a `STATUS_NORMAL` sem reiniciar o ESP32.

<div align="center">
<sub>Figura 30 – Diagrama de sequência do CS04</sub><br>
<a href="../assets/computacao/prototipo-online/diagrama-sequencia-cs04.png"><img src="../assets/computacao/prototipo-online/diagrama-sequencia-cs04.png" alt="Diagrama de sequência do CS04: com o jumper de SDA do AHT10 retirado, o ESP32 publica temperatura e umidade com STATUS_SENSOR_FAULT, o backend grava as leituras, o motor de alertas não cria alerta e o painel mostra falha de sensor; com o jumper recolocado, a leitura volta a STATUS_NORMAL" width="900"></a><br>
<sup>Fonte: elaborado pelos autores (2026).</sup>
</div>

**CS05 - Queda do Wi-Fi na casa de máquinas**

&nbsp;&nbsp;&nbsp;&nbsp;Sem Wi-Fi, o ESP32 acende o LED amarelo e segue medindo e gravando no cartão, enquanto o broker publica o `offline` (Last Will) quando o *keepalive* vence (Figura 31). Depois de 3 ciclos sem leitura, o painel mostra os quatro ativos em `Desconectado` e recebe o aviso de comunicação. Quando o ponto de acesso volta, o ESP32 se reconecta, publica `online` e reenvia do cartão as leituras do período sem rede, os ativos voltam a `Normal` e o aviso é resolvido sozinho.

<div align="center">
<sub>Figura 31 – Diagrama de sequência do CS05</sub><br>
<a href="../assets/computacao/prototipo-online/diagrama-sequencia-cs05.png"><img src="../assets/computacao/prototipo-online/diagrama-sequencia-cs05.png" alt="Diagrama de sequência do CS05: sem Wi-Fi, o ESP32 grava os ciclos no cartão, o broker entrega o offline ao backend, o motor de alertas abre o aviso de comunicação e o painel mostra os ativos em Desconectado; com o Wi-Fi de volta, o ESP32 publica online e reenvia do cartão as leituras do período sem rede, os ativos voltam a Normal e o aviso é resolvido" width="900"></a><br>
<sup>Fonte: elaborado pelos autores (2026).</sup>
</div>

**CS06 - Broker indisponível com a rede do prédio funcionando**

&nbsp;&nbsp;&nbsp;&nbsp;Com o broker parado, o ESP32 e o backend perdem a conexão MQTT e passam a tentar reconectar a cada 5 s (Figura 32). Como o broker está fora do ar, não há Last Will: é o motor de alertas que percebe a falta de leituras e abre o aviso, e a `GET /api/saude` mostra o MQTT desconectado. Quando o broker volta, os dois se reconectam sozinhos, e a plataforma volta ao normal como no CS05.

<div align="center">
<sub>Figura 32 – Diagrama de sequência do CS06</sub><br>
<a href="../assets/computacao/prototipo-online/diagrama-sequencia-cs06.png"><img src="../assets/computacao/prototipo-online/diagrama-sequencia-cs06.png" alt="Diagrama de sequência do CS06: com o broker parado pelo console do EMQX Cloud, o ESP32 grava os ciclos no cartão, o backend mostra o MQTT desconectado, o motor de alertas abre o aviso de comunicação e o painel mostra os ativos em Desconectado; com o broker de volta, os dois se reconectam, o ESP32 reenvia do cartão as leituras do período sem broker e os ativos voltam a Normal" width="900"></a><br>
<sup>Fonte: elaborado pelos autores (2026).</sup>
</div>

#### 3.4.4.6. Camada de sustentabilidade do consultor ESG

&nbsp;&nbsp;&nbsp;&nbsp;A camada de sustentabilidade atende o consultor ESG (persona Pedro Vaz, seção 3.2.1) nas telas **Comparar edifícios** e **Exportar dados** ([**RF12**](#rf12), [**RF13**](#rf13)). O desenho partiu da rotina de lideranças de sustentabilidade do mercado imobiliário corporativo. Esses profissionais conduzem certificações como LEED, WELL e Fitwel, cobram KPIs mensuráveis para metas de descarbonização e precisam comprovar cada número apresentado a clientes e investidores. Por isso a tela mostra primeiro a intensidade de consumo, depois o que conta para o LEED e, por último, de onde vem cada número.

##### Organização da tela Comparar edifícios

&nbsp;&nbsp;&nbsp;&nbsp;A tela vai do resumo ao detalhe, para o consultor ler o essencial em poucos segundos e abrir a origem dos números só quando precisar comprovar algum deles (Tabela 28). Os valores muito pequenos da bancada mudam de unidade automaticamente: kWh vira Wh, m³ vira L e L vira mL. Assim, 0,000067 kWh/ocupante aparece como 0,067 Wh/ocupante, sem perder precisão.

<div align="center">
<sub>Tabela 28 – Blocos da tela Comparar edifícios</sub>
</div>

| Bloco | O que mostra | Por que está ali | Requisitos |
|---|---|---|---|
| Base do edifício | Nome, área, ocupação e a origem desses dados (referência Inteli); com dois ou mais edifícios, vira a seleção dos edifícios comparados | Deixa claro sobre qual base cada indicador foi calculado | [**RN05**](#rn05) |
| Quatro indicadores | Energia por ocupante (com o total e kWh/m²·ano), água por ocupante por dia (com o total e m³/m²·ano), energia projetada para 12 meses (com água e CO₂e) e leituras válidas (com dias com dados e falhas excluídas) | Responde primeiro à pergunta do consultor: quanto o prédio consome por pessoa e por área, quanto vai consumir no ano e se o dado é confiável | [**RF12**](#rf12), [**RN05**](#rn05), [**RN08**](#rn08) |
| Consumo no tempo | Gráfico de barras com o consumo de cada dia (períodos de 7 e 30 dias) ou de cada semana (90 dias), com média por dia e pico | Mostra quando o consumo aconteceu e se houve dias sem dado. Em 90 dias, o agrupamento por semana evita 90 barras finas: são 13 barras, e a última termina no dia atual | [**RF10**](#rf10), [**RF12**](#rf12) |
| Comparação entre edifícios | Barras horizontais por edifício, por ocupante, por m² ou em total, com o melhor destacado; aparece só com dois ou mais edifícios | Comparação direta pela mesma régua, sem gráfico vazio quando há um só prédio | [**RF12**](#rf12), [**RN05**](#rn05) |
| LEED O+M | Pontos das cinco categorias de desempenho e o que a plataforma comprova de cada uma, mais o índice ponderado | Mostra o que a plataforma já entrega para a certificação e o que precisa vir de outra fonte | [**RF12**](#rf12) |
| Por edifício | Tabela ordenada pelo índice ponderado; aparece só com dois ou mais edifícios | Visão de *ranking* do portfólio | [**RF12**](#rf12) |
| Rastreabilidade dos dados | Recolhida; ao abrir, mostra medição, ativo, dispositivo, sensor, última leitura, status e contribuição de cada fonte no período | Permite comprovar cada número sem poluir a leitura principal | [**RF12**](#rf12), [**RN08**](#rn08) |

<div align="center">
<sup>Fonte: elaborado pelos autores (2026).</sup>
</div>

&nbsp;&nbsp;&nbsp;&nbsp;O consumo de cada dia é a diferença do acumulado de energia (Wh) e de água (L) entre o início e o fim de cada janela de 24 h, contando só leituras válidas. Se o acumulado cai para a metade ou menos, o contador recomeçou do zero (por exemplo, depois de um reinício sem restauração), e o intervalo conta o valor novo; uma queda pequena, de ruído do medidor, conta como zero, nunca como consumo negativo. A troca de sensor no meio do intervalo e um aumento maior do que o sensor consegue medir também contam como zero. O mesmo cálculo alimenta a tela, a exportação e o índice, e os dados vêm de `GET /api/comparacao?dias=7|30|90`, em `src/backend/services/comparacaoService.js`.

##### Base de área e ocupação (Inteli)

&nbsp;&nbsp;&nbsp;&nbsp;A [**RN05**](#rn05) exige normalizar o consumo por ocupante e por área útil. A bancada de testes está montada no Inteli, então o edifício "Bancada de testes" usa os dados públicos do campus como referência de teste, fixos no backend (`CADASTRO_REFERENCIA` em `src/backend/models/sustentabilidade.js`), sem depender do banco (Tabela 29). Se `locations.area_m2` e `locations.occupants_count` forem preenchidos, o valor cadastrado tem prioridade.

<div align="center">
<sub>Tabela 29 – Área e ocupação usadas na normalização</sub>
</div>

| Campo | Valor | Fonte | Ressalva |
|---|---|---|---|
| Área útil | 10.000 m² | Área total do campus informada pelo Inteli [<sup>47</sup>](#r47) | Área total do campus, e não a área útil do laboratório onde a bancada fica |
| Ocupação | 452 | Alunos matriculados após o processo seletivo de 2024 [<sup>48</sup>](#r48) | Alunos matriculados, e não a média de pessoas presentes; colaboradores do instituto não entram |

<div align="center">
<sup>Fonte: elaborado pelos autores (2026).</sup>
</div>

&nbsp;&nbsp;&nbsp;&nbsp;A bancada mede só o próprio circuito de energia e água, então os indicadores do protótipo saem muito pequenos em relação à área e à ocupação do campus. O cadastro serve para demonstrar o cálculo e o fluxo completo. Em campo, cada edifício da JLL usa a sua área útil e a média de colaboradores alocados, e o indicador por colaborador vem primeiro na tela, como a JLL pediu no *kickoff* ([**RF12**](#rf12)).

##### Critérios de comparação

&nbsp;&nbsp;&nbsp;&nbsp;Os critérios abaixo valem para todos os edifícios comparados. Eles ficavam num cartão da tela e passaram para esta documentação, para a tela mostrar só o resultado. Um edifício que não cumpre algum critério continua no gráfico e na exportação, mas fica fora do índice ponderado, com o motivo indicado (Tabela 30).

<div align="center">
<sub>Tabela 30 – Critérios de comparação entre edifícios</sub>
</div>

| Critério | Regra aplicada | Por quê |
|---|---|---|
| Mesmo período e unidade | Todos os edifícios no mesmo período (7, 30 ou 90 dias, em janelas de 24 h) e na mesma unidade (kWh, m³, kWh/m²·ano, kWh/ocupante, L/ocupante·dia) | Evita comparar períodos ou bases diferentes ([**RN05**](#rn05)) |
| Só leituras válidas | Leituras com `STATUS_SENSOR_FAULT` ficam fora de todos os cálculos | Uma falha de sensor não pode virar consumo ([**RN08**](#rn08)) |
| Área útil disponível | `locations.area_m2` preenchido ou, sem cadastro, a referência de teste do backend (Tabela 29) | Base do EUI e do WUI ([**RN05**](#rn05)) |
| Ocupação disponível | `locations.occupants_count` preenchido ou, sem cadastro, a referência de teste do backend (Tabela 29) | Base do consumo por ocupante ([**RN05**](#rn05)) |
| Energia e água medidas | Consumo de energia e de água maior que zero no período | Sem consumo medido, a nota relativa seria 100 para o prédio parado e 0 para os demais |
| Leituras válidas ≥ 95% | Leituras válidas divididas pelo total de leituras de consumo no período | Qualidade mínima do dado (Tabela 1, [**RNF01**](#rnf01)) |
| Dias com dados ≥ 95% | Dias com leitura de energia e de água recebida dentro da própria janela de 24 h | Um prédio que ficou offline não pode parecer econômico |
| Ao menos dois edifícios elegíveis | O índice só é calculado com dois ou mais edifícios que cumprem os critérios acima | Sem par, não há comparação |

<div align="center">
<sup>Fonte: elaborado pelos autores (2026).</sup>
</div>

##### Desempenho LEED O+M e índice ponderado

&nbsp;&nbsp;&nbsp;&nbsp;No LEED v4.1 O+M, 90 dos 100 pontos vêm de cinco categorias de desempenho operacional [<sup>49</sup>](#r49) [<sup>50</sup>](#r50). O cartão **LEED O+M** mostra quais delas a plataforma já mede (Tabela 31). Assim o consultor sabe o que ela comprova e o que ainda precisa vir de outra fonte para a certificação.

<div align="center">
<sub>Tabela 31 – Categorias de desempenho do LEED v4.1 O+M e cobertura da plataforma</sub>
</div>

| Categoria | Pontos | Cobertura na plataforma | Indicador exibido |
|---|---|---|---|
| Energia | 33 | Medida continuamente (energia acumulada) | kWh/ocupante e kWh/m²·ano; emissões de escopo 2 com o fator médio do SIN de 2023 (MCTI) [<sup>68</sup>](#r68) |
| Água | 15 | Medida continuamente (volume acumulado) | L/ocupante·dia |
| Experiência humana | 20 | Parcial: temperatura e umidade medidas; faltam CO₂, TVOC e a pesquisa de satisfação dos ocupantes | — |
| Transporte | 14 | Fora da plataforma (pesquisa de deslocamento dos ocupantes) | — |
| Resíduos | 8 | Fora da plataforma (pesagem e destinação) | — |

<div align="center">
<sup>Fonte: elaborado pelos autores (2026), com base em <a href="#r49"><sup>49</sup></a> e <a href="#r50"><sup>50</sup></a>.</sup>
</div>

&nbsp;&nbsp;&nbsp;&nbsp;O índice ponderado (0 a 100) usa só as duas categorias medidas, com pesos proporcionais aos pontos do LEED: energia 33/48 (68,8%) e água 15/48 (31,3%). A nota de energia combina, em partes iguais, kWh/m² e kWh/ocupante. A nota de água usa L/ocupante·dia. Em cada critério, a menor intensidade entre os edifícios elegíveis recebe 100, e os demais recebem a proporção entre essa intensidade e a própria. O índice não substitui a pontuação oficial do LEED: ele ordena os edifícios do portfólio pela mesma régua. A regra está em `src/backend/models/sustentabilidade.js`, com testes em `src/backend/tests/sustentabilidade.test.js`.

##### Rastreabilidade e exportação

&nbsp;&nbsp;&nbsp;&nbsp;Cada número da comparação pode ser seguido até a origem. A tabela **Rastreabilidade dos dados** mostra, para cada edifício, a medição, o ativo, o dispositivo, o sensor, a última leitura (com o status) e a contribuição de cada fonte para o total do período. A tela **Exportar dados** gera uma planilha do Excel (`.xlsx`) com uma aba por conjunto (indicadores ESG, consumo diário, fechamentos diários D-1, água por sensor, água por medição, rastreabilidade e consumo por hora), mais uma aba **Metodologia** com estes critérios. Também gera um CSV (UTF-8, separado por ponto e vírgula) com um conjunto por arquivo.

#### 3.4.4.7. Leitura objetiva nas telas do gestor e do técnico

&nbsp;&nbsp;&nbsp;&nbsp;Na mesma sprint, as telas de operação foram revisadas para mostrar menos texto sem perder dados. A regra foi juntar o que se repetia e recolher o que é consulta, não remover informação (Tabela 32).

<div align="center">
<sub>Tabela 32 – Ajustes de leitura nas telas de operação</sub>
</div>

| Tela | Antes | Depois |
|---|---|---|
| Ficha do alerta (gestor e técnico) | A mensagem repetia a leitura e o limite, e a norma vinha entre parênteses dentro da frase | Blocos **No disparo** (valor e limite) e **Agora** (última leitura da mesma medição, com "voltou ao normal" ou "ainda fora do limite"), e **Faixa configurada** com a norma de referência |
| Ficha do alerta (gestor e técnico) | Um alerta escalonado aparecia como Crítico, mesmo com o valor abaixo do limite crítico | Nota "Crítico por tempo": o nível veio do escalonamento por falta de atendimento ([**RF08**](#rf08)), e não do valor |
| Ficha do alerta (gestor e técnico) | Todas as leituras do ativo ficavam abertas | A leitura da medição do alerta fica em destaque; as demais ficam em **Outras leituras do ativo**, recolhidas |
| Visão geral, Ativos e fichas | Os eixos X, Y e Z da vibração ocupavam três linhas além da vibração RMS | Uma linha só: "Vibração RMS: 0,04 g", com os eixos X, Y e Z no subtítulo |
| Detalhe do ativo | Cinco blocos (local, código, dispositivo, comunicação e alertas) | Código no cabeçalho; dispositivo e última comunicação num bloco só |
| Mensagem do alerta (backend) | "acima do limite de 65 % (ABNT NBR 16401-2 (umidade de 35% a 65%))" | "acima do limite de 65 %. Referência: ABNT NBR 16401-2 (umidade de 35% a 65%)." |

<div align="center">
<sup>Fonte: elaborado pelos autores (2026).</sup>
</div>

&nbsp;&nbsp;&nbsp;&nbsp;O painel também ganhou a tag **en · pt** no topo, para os três perfis. Ela troca os textos fixos da interface (menus, títulos, rótulos, botões e estados) entre português e inglês e lembra a escolha no navegador. Os nomes cadastrados (edifícios e ativos personalizados) e as planilhas exportadas permanecem em português, enquanto os textos fixos e a Luna acompanham o idioma selecionado (seção 3.4.4.9). A tradução usa um dicionário em `src/frontend/lib/idioma.ts` e `src/frontend/lib/traducoes.ts`, aplicado no navegador; para cobrir um texto novo, basta acrescentar uma linha ao dicionário, ou uma regra em `REGRAS_EN`, quando o texto é montado com variáveis.

#### 3.4.4.8. Envio da telemetria pelo cartão microSD: idempotência, sincronização e migração do banco

&nbsp;&nbsp;&nbsp;&nbsp;Com o envio pelo cartão, o ESP32 grava cada ciclo primeiro no microSD e publica as linhas a partir dele. Uma linha só conta como enviada depois da confirmação do broker (PUBACK). Assim, uma queda de rede, de broker ou de energia não perde dados: o que não foi confirmado volta no próximo envio ([**RF03**](#rf03), [**RN07**](#rn07)). O funcionamento no dispositivo está no [guia de montagem](outros/montagem-prototipo-fisico.md#envio-dos-dados-à-plataforma). Esta seção registra como a plataforma recebe esses dados sem duplicar nem perder leituras, e como o banco foi migrado.

&nbsp;&nbsp;&nbsp;&nbsp;**Idempotência.** Cada leitura tem uma identidade fixa: dispositivo, sensor, medição, `boot_id` e `amostra`. Essa é a chave única da tabela `telemetry`. O mesmo dado reenviado do cartão, com hora ou sem hora, encontra a chave já gravada e é ignorado. Antes, a chave incluía a hora (`recorded_at`), e um reenvio sem relógio virava uma linha nova. Quando a chave se repete com outro valor, não se trata de reenvio, e sim de um `boot_id` e uma `amostra` reaproveitados. Nesse caso, a plataforma não grava a leitura nova e registra a colisão no log e na rota de saúde, para ela não passar despercebida.

&nbsp;&nbsp;&nbsp;&nbsp;**Sincronização.** A cada conexão, e a cada 10 minutos quando está em dia, o ESP32 pergunta à plataforma (`{base}/sync/pedido`) qual a última `amostra` gravada de cada sensor e quais intervalos faltam nas últimas 48 h. Com a resposta (`{base}/sync/resposta`), ele reenvia do cartão só o que falta. A conferência periódica recupera também o que o backend perdeu depois da confirmação do broker, por exemplo ao reiniciar com leituras na fila. O backend só aceita telemetria, lote, pedido de sincronização e aviso do cartão de um `device_id` vindos do tópico do próprio dispositivo (o cadastrado em `devices.topico_mqtt` ou, sem cadastro, o primeiro em que ele apareceu desde que o backend subiu), para um cliente do broker não se passar por outro.

&nbsp;&nbsp;&nbsp;&nbsp;**Hora das leituras.** Uma leitura gravada sem relógio sincronizado (NTP) chega com a hora da recepção e é corrigida pela plataforma em até 30 s, a partir do `uptime_s` e do motivo do reinício de cada boot. A coluna `hora_origem` diz de onde veio a hora de cada linha e aparece na rastreabilidade do consultor e na exportação:
- `dispositivo`: relógio do ESP32 (NTP);
- `reconstruida`: calculada pelo boot, com erro menor que um ciclo (mesmo boot ou reinício curto);
- `estimada`: encaixada depois de um corte de energia;
- `recepcao`: provisória, à espera da reconstrução;
- `legado`: gravada antes da migração, quando as leituras eram publicadas ao vivo.

&nbsp;&nbsp;&nbsp;&nbsp;Leituras do backlog sem hora não disparam alerta nem acendem o LED, porque são históricas. Também só entram nos totais de energia e água depois da reconstrução. O `uptime_s` vem do temporizador de 64 bits do ESP32, que não volta a zero em boots longos (o `millis()` volta depois de cerca de 49,7 dias).

&nbsp;&nbsp;&nbsp;&nbsp;**Robustez da gravação.** Um lote com uma linha que o banco recusa, por exemplo por um valor fora do tipo, é gravado linha a linha. Só a linha recusada é separada e registrada, e a fila não trava. Se o banco ainda não tiver a estrutura nova, o backend mantém as leituras na fila e avisa no log que falta rodar a migração. A fila tem um teto (5.000 leituras); o que passar dele sai da memória, mas a cópia fica no cartão do ESP32 e volta pela sincronização.

&nbsp;&nbsp;&nbsp;&nbsp;**Testes do envio no firmware.** O envio pelo cartão (`envio.cpp`) é verificado no computador por 17 testes unitários (`testes/testes_envio.cpp`, biblioteca Unity). Nesses testes, o cartão e o broker são simulados em memória, e o CSV é gerado pelas mesmas funções que gravam no cartão. Os casos cobrem:
- a espera pela resposta da sincronização quando não há cursor válido;
- a ordem de envio pela `amostra`, também entre sensores diferentes;
- o avanço do cursor somente no trecho contínuo confirmado por PUBACK e o limite de 8 mensagens sem confirmação;
- o reenvio a partir do cursor confirmado quando o PUBACK não chega em 15 s ou a sessão com o broker cai;
- a retirada e a devolução do cartão durante o envio, sem perda de linhas, e a troca do cartão;
- a espera de 1 s após um erro de leitura do cartão, inclusive na virada do `millis()`;
- a linha ainda em escrita e a linha inválida no meio do arquivo;
- a resposta de sincronização de outro pedido, o reenvio apenas dos intervalos que faltam e a conferência ao fim do backlog;
- o envio do backlog em lote, sem perda nem repetição de linhas;
- a retomada pela cópia do cursor na memória RTC após reinício pelo watchdog, e o descarte dessa cópia após falta de energia ou quando ela está corrompida.

&nbsp;&nbsp;&nbsp;&nbsp;Os testes rodam no job `firmware_tests` do CI, com os demais testes unitários do firmware e a suíte de segurança (`tests/test_seguranca_firmware.cpp`).

&nbsp;&nbsp;&nbsp;&nbsp;**Migração do banco.** Um banco já em uso passa à versão nova pelo script `database/migracao-envio-sd.sql`, com o backend parado. Banco novo não precisa dessa migração: usa o `schema.sql`, o `seeds.sql` e os demais scripts listados no README (seção 4). O passo que altera a estrutura e os dados roda numa transação: ou tudo entra, ou nada muda. A tabela fica travada durante o passo, que leva segundos para dezenas de milhares de linhas. As linhas existentes viram `legado`, e só são apagadas as cópias reais (mesma chave, mesmo `uptime_s` e mesmo valor, com os alertas passando para a linha que fica). Leituras antigas com `boot_id` 0 (sem cartão) ganham um `boot_id` negativo próprio. Quando o mesmo `boot_id` foi reaproveitado na troca do cartão, só as sequências mais antigas ganham `boot_id` negativo: a mais recente, que continua no cartão, mantém o original, para a sincronização não pedir de novo o que já está na base. Nenhuma leitura é perdida. Tudo o que é apagado ou renumerado fica registrado em `telemetry_migracao_sd`, e o passo 5 do script desfaz a migração. Os cenários foram testados em PostgreSQL com o PGlite (`database/testes`, `npm test`), em 35 conferências:
- `boot_id` 0 em vários boots, cópia real, troca do cartão e amostra nula;
- sincronização e reconstrução da hora com reinício curto, corte de energia e linhas atrasadas;
- banco novo estruturalmente igual ao banco migrado;
- desfazer a migração (inclusive os alertas reapontados);
- volume: 60 mil linhas antigas migradas em poucos segundos;
- limpeza da telemetria, que agora mantém a última amostra de cada sensor e o maior `boot_id`, para a sincronização não pedir o cartão inteiro de volta.

#### 3.4.4.9. Luna em todas as visões: contexto por perfil e personalização

&nbsp;&nbsp;&nbsp;&nbsp;A Luna, agente de IA da plataforma, está em todas as telas depois do login, no canto da tela de cada perfil (na tela de entrada, ela aparece só na ilustração, porque ainda não há sessão nem dados). Ela responde com o Google Gemini, que consulta os dados reais por ferramentas do backend. Cada perfil tem as próprias ferramentas e um objetivo próprio, e o contexto da tela aberta muda o que ela adianta para a resposta (Tabela 33) ([**RF11**](#rf11)).

<div align="center">
<sub>Tabela 33 – Luna por perfil: objetivo, dados consultados e contexto da tela</sub>
</div>

| Perfil | Objetivo da Luna | Dados que ela consulta | Contexto da tela | Exemplos de pergunta |
|---|---|---|---|---|
| Gestor(a) de *facilities* | Mostrar o que pede decisão agora e o resumo do dia | Visão geral, ativos, alertas e a ficha de cada um, histórico das medições e fluxo de dados | Com uma ficha aberta na Central de alertas, a ficha vai junto com a pergunta | "Resuma os alertas abertos", "Resuma este alerta" |
| Consultor(a) ESG | Entender a saúde e o desempenho de sustentabilidade de cada prédio, para metas, relatórios ESG e o LEED | Consumo das últimas 24 h; indicadores de cada edifício em 7, 30 ou 90 dias (intensidades, consumo diário, projeção, qualidade dos dados, índice inspirado no LEED e motivo de ficar fora dele); histórico das medições de consumo | Em Comparar edifícios e Exportar dados, os indicadores de 30 dias vão junto com a pergunta | "Como está a saúde dos dados do prédio?", "O prédio entra no índice LEED? Por quê?" |
| Técnico(a) de manutenção | Apoiar a rotina: o que é mais crítico, por onde começar e o que aconteceu | Fila de manutenção dos prédios dele na ordem de atendimento (Crítico, climatização, Tier 1, mais antigo), com o motivo da ordem e o que foi resolvido em 24 h; ficha de cada alerta; ativos; histórico das medições operacionais | Com a ficha de um alerta aberta, a ficha e a fila vão junto com a pergunta | "Por onde eu começo?", "Explique este alerta", "Ele já voltou ao normal?" |

<div align="center">
<sup>Fonte: elaborado pelos autores (2026).</sup>
</div>

&nbsp;&nbsp;&nbsp;&nbsp;**Controle de acesso.** O que protege os dados são as ferramentas, e não o texto das instruções. Cada perfil só recebe as ferramentas da própria visão, e cada ferramenta filtra o resultado antes de enviá-lo ao Gemini ([**RF01**](#rf01), [**RNF06**](#rnf06)):
- o consultor não recebe alertas, ativos nem medições operacionais;
- o técnico só vê os prédios dele, e a ficha de um alerta de outro prédio responde como inexistente;
- os indicadores ESG ficam só com o consultor.

&nbsp;&nbsp;&nbsp;&nbsp;O contexto da tela (a tela aberta e o alerta em foco) é validado no backend: só valores conhecidos e o formato do id do alerta são aceitos. Ele informa a Luna, mas nunca amplia o que o perfil pode ver.

&nbsp;&nbsp;&nbsp;&nbsp;**Personalização.** Nos ajustes da Luna, cada pessoa escolhe:
- o tamanho das respostas: curtas, que vão direto ao dado, ou detalhadas, que explicam o que o dado significa;
- se a Luna termina com uma recomendação prática do próximo passo;
- como a Luna a chama;
- a voz da Luna;
- se a resposta usa a IA ou as regras locais.

&nbsp;&nbsp;&nbsp;&nbsp;O idioma segue a tag **en · pt** do topo: em inglês, a Luna responde, ouve e fala em inglês. O nome escolhido é filtrado no navegador e no backend, que aceitam só letras, espaços, apóstrofo, ponto e hífen, para não virar uma instrução escondida para a IA.

&nbsp;&nbsp;&nbsp;&nbsp;**Agente dentro do plano gratuito do Gemini.** Cada rodada de ferramentas é uma requisição ao Gemini, e o plano gratuito limita as requisições por minuto e por dia. A Luna foi desenhada para responder a maioria das perguntas com uma requisição só:
- os dados da tela vão junto com a pergunta;
- cada ferramenta traz numa consulta só o que levaria várias rodadas, como o diagnóstico de um ativo, que reúne a tendência de todas as medições e as leituras relacionadas;
- há no máximo 4 rodadas por pergunta;
- a mesma pergunta em até 60 s, na mesma tela e na mesma conversa, reaproveita a resposta.

&nbsp;&nbsp;&nbsp;&nbsp;A plataforma também guarda uma cota própria, abaixo do limite do Google (`GEMINI_LIMITE_DIA` e `GEMINI_LIMITE_MINUTO`), e limita a 6 as perguntas por minuto de cada pessoa. Ao atingir a cota, ou se o Gemini estiver fora do ar, a Luna responde **sem IA**, com os dados de agora do perfil, e avisa:
- técnico: por onde começar;
- consultor: a saúde dos dados e as intensidades de 30 dias;
- gestor: alertas e disponibilidade.

&nbsp;&nbsp;&nbsp;&nbsp;As respostas trazem ações que navegam pela plataforma sem nova chamada, como abrir a ficha de um alerta ou ir para Comparar edifícios. Cada perfil só recebe ações para as próprias telas.

&nbsp;&nbsp;&nbsp;&nbsp;**Continuidade e falhas.** A conversa continua ao trocar de tela e também ao recarregar a página: fica guardada na aba do navegador, separada por conta, e some quando a aba é fechada. Sem internet, a Luna mostra "Sem conexão: indisponível" no cabeçalho e responde na hora que está sem conexão, em vez de travar a tela. Se a IA não responder, o gestor recebe a resposta pelas regras locais sobre os dados que já estão na tela ([**RNF04**](#rnf04)).

&nbsp;&nbsp;&nbsp;&nbsp;Os testes da Luna (`src/backend/tests/luna.test.js`) conferem, com o Gemini simulado, o que chega ao modelo:
- as ferramentas de cada perfil;
- a fila do técnico na ordem de atendimento;
- a ficha de outro prédio negada ao técnico;
- os indicadores ESG com a saúde dos dados;
- a validação do contexto e dos ajustes;
- o fato de o consultor não receber a ficha de um alerta, mesmo que o id seja enviado.

### 3.4.5. Protótipo Final do Projeto

&nbsp;&nbsp;&nbsp;&nbsp;Na Sprint 5, o circuito da bancada foi distribuído entre uma placa-base e quatro módulos de circuito impresso. A placa-base concentra as ligações do ESP32 com o buzzer, o leitor microSD e os módulos de interface, energia, ambiente e água. O cartão é inserido no leitor, que se conecta ao `J3` da placa-base. Esta seção apresenta o projeto das placas e detalha a interface local, o módulo de energia, a placa-base, o módulo de ambiente e o módulo de água por pulso. Também reúne capturas dos dashboards, os vídeos demonstrativos (solução completa e bancada), os retestes, os resultados dos testes de usabilidade e os casos de teste complementares.

#### 3.4.5.1. Placas de circuito impresso do protótipo físico

##### Projeto elétrico, layout e fabricação

&nbsp;&nbsp;&nbsp;&nbsp;A Tabela 33a indica a função de cada placa, o conector usado na placa-base e os arquivos KiCad do esquemático e do layout.

<div align="center">
<sub>Tabela 33a – Placas de circuito impresso do protótipo físico e arquivos KiCad</sub>
</div>

| Placa | Função no protótipo | Esquemático elétrico | Layout |
|---|---|---|---|
| Placa-base | Integra ESP32, microSD, buzzer e conectores dos módulos. | [Placa-base](../src/hardware/pcb/placa-base/placa-base.kicad_sch) | [Layout da placa-base](../src/hardware/pcb/placa-base/placa-base.kicad_pcb) |
| Interface local | LEDs, botão tátil e conexão do LCD I2C. Liga-se ao `J5` da placa-base. | [Interface](../src/hardware/pcb/modulos/interface/modulo-interface.kicad_sch) | [Layout da interface](../src/hardware/pcb/modulos/interface/modulo-interface.kicad_pcb) |
| Energia | Entrada dos sensores de corrente e tensão. Liga-se ao `J6`. | [Energia](../src/hardware/pcb/modulos/energia/modulo-energia.kicad_sch) | [Layout de energia](../src/hardware/pcb/modulos/energia/modulo-energia.kicad_pcb) |
| Ambiente | Conecta `AHT10`, `VL53L0X` e `MPU-6050` no barramento I2C secundário. Liga-se ao `J8`. | [Ambiente](../src/hardware/pcb/modulos/ambiente/modulo-ambiente.kicad_sch) | [Layout de ambiente](../src/hardware/pcb/modulos/ambiente/modulo-ambiente.kicad_pcb) |
| Água por pulso | Conecta e condiciona o sinal do `YF-S201`. Liga-se ao `J10`. | [Água](../src/hardware/pcb/modulos/agua/modulo-agua.kicad_sch) | [Layout de água](../src/hardware/pcb/modulos/agua/modulo-agua.kicad_pcb) |

<div align="center">
<sup>Fonte: elaborado pelos autores (2026).</sup>
</div>

&nbsp;&nbsp;&nbsp;&nbsp;A placa-base possui [arquivos próprios de usinagem](../src/hardware/cnc/placa-base/), e os quatro módulos foram reunidos em um [painel no KiCad](../src/hardware/pcb/painel-modulos/painel-modulos.kicad_pcb) com um [conjunto comum de arquivos CNC](../src/hardware/cnc/painel-modulos/). Nos dois conjuntos, cobre, contorno e furação foram exportados com o mesmo espelhamento para manter o alinhamento entre as camadas.

##### Placa de interface local

&nbsp;&nbsp;&nbsp;&nbsp;A placa de interface permite consultar as medições no LCD e acompanhar o estado do protótipo pelos cinco LEDs. O botão alterna as telas com um toque curto e abre ou fecha o portal Wi-Fi quando mantido pressionado.

&nbsp;&nbsp;&nbsp;&nbsp;A placa de interface recebe alimentação e sinais da placa-base pelo conector `J1`, ligado ao `J5` da placa-base, como previsto no projeto elétrico da Figura 33. Os LEDs `D1` a `D5`, usados para indicar a operação e as falhas locais ([**RF07**](#rf07)), têm resistores em série de 100 Ω no LED azul e 220 Ω nos demais. O botão `SW1` chega ao `GPIO 35` do ESP32 por um filtro RC formado por dois resistores de 10 kΩ e um capacitor de 100 nF, que reduz a trepidação do contato.

&nbsp;&nbsp;&nbsp;&nbsp;O `J2` conecta a placa de interface ao adaptador I2C do LCD 16×2. A ordem dos pinos no esquemático, a partir do pino 1, é `GND`, `+5 V`, `SDA` e `SCL`. Antes de conectar o visor ao ESP32, confira o nível de `SDA` e `SCL`. Se o adaptador tiver resistores de pull-up para 5 V, use um conversor de nível bidirecional entre o adaptador e o ESP32; consulte também o [guia de montagem do LCD](outros/montagem-prototipo-fisico.md#display-lcd-i2c).

<div align="center">
<sub>Figura 33 – Esquemático elétrico da placa de interface local</sub><br>
<a href="../assets/computacao/prototipo-final/pcb-interface-esquematico.svg"><img src="../assets/computacao/prototipo-final/pcb-interface-esquematico.svg" alt="Esquemático KiCad da interface local com cinco LEDs, filtro RC do botão e conectores da placa-base e do LCD" width="900"></a><br>
<sup>Fonte: elaborado pelos autores (2026).</sup>
</div>

&nbsp;&nbsp;&nbsp;&nbsp;As Figuras 34 e 35 mostram a mesma placa após a montagem. Na face dos componentes, os LEDs aparecem na ordem branco, vermelho, amarelo, verde e azul, da esquerda para a direita. Na face inferior, observam-se as trilhas fresadas e os pontos de solda.

<div align="center">
<sub>Figura 34 – Face dos componentes</sub> &nbsp; · &nbsp; <sub>Figura 35 – Face do cobre</sub><br>
<a href="../assets/computacao/prototipo-final/pcb-interface-face-componentes.jpeg"><img src="../assets/computacao/prototipo-final/pcb-interface-face-componentes.jpeg" alt="Face da placa de interface com cinco LEDs, botão, resistores e conectores" width="267" height="200"></a> &nbsp; <a href="../assets/computacao/prototipo-final/pcb-interface-face-cobre.jpeg"><img src="../assets/computacao/prototipo-final/pcb-interface-face-cobre-recorte.svg" alt="Recorte da face inferior da placa de interface com trilhas fresadas e pontos de solda" width="302" height="200"></a><br>
<sup>Fonte: elaborado pelos autores (2026).</sup>
</div>

##### PCB do módulo de energia

&nbsp;&nbsp;&nbsp;&nbsp;O módulo de energia condiciona os sinais analógicos dos sensores de tensão e corrente para leitura pelo ESP32. O conector `J1` liga-se ao `J6` da placa-base. O esquemático da Figura 36 mostra essa ligação. A ordem a partir do pino 1 é `+5 V`, `+3,3 V`, `V_AC`, `GND` e `I_AC`.

&nbsp;&nbsp;&nbsp;&nbsp;O sensor de tensão `ZMPT101B` conecta-se ao soquete `U1` pelos pinos `VCC` (5 V), `OUT` e `GND`. Um divisor com dois resistores de 10 kΩ reduz o sinal de saída antes da leitura no `GPIO 36` (`V_AC`). O sensor de corrente `SCT-013` conecta-se ao jack P2 externo, cujos fios chegam ao `J2`. A ponta do jack leva o sinal ao `GPIO 39` (`I_AC`), a manga recebe a tensão de polarização e o anel fica livre. Um divisor de 10 kΩ e 6,8 kΩ ligado a 3,3 V gera a polarização. Um capacitor de 10 µF fica em paralelo com o resistor de 6,8 kΩ.

<div align="center">
<sub>Figura 36 – Esquemático elétrico da PCB do módulo de energia</sub><br>
<a href="../assets/computacao/prototipo-final/modulo-energia.svg"><img src="../assets/computacao/prototipo-final/modulo-energia.svg" alt="Esquemático KiCad do módulo de energia com conectores da placa-base, do ZMPT101B e do jack P2 do SCT-013" width="900"></a><br>
<sup>Fonte: elaborado pelos autores (2026).</sup>
</div>

&nbsp;&nbsp;&nbsp;&nbsp;O [guia de montagem](outros/montagem-prototipo-fisico.md) detalha as ligações do SCT-013 e do ZMPT101B.


&nbsp;&nbsp;&nbsp;&nbsp;A Figura 37 mostra a face dos componentes da PCB na montagem em bancada, com o módulo de tensão ZMPT101B e o sensor de corrente SCT-013. A Figura 38 mostra a face do cobre, onde se observam as trilhas fresadas e os pontos de solda.

<div align="center">
<sub>Figura 37 – Face dos componentes na montagem em bancada</sub> &nbsp; · &nbsp; <sub>Figura 38 – Face do cobre</sub><br>
<a href="../assets/computacao/prototipo-final/pcb-energia-face-componentes.jpeg"><img src="../assets/computacao/prototipo-final/pcb-energia-face-componentes.jpeg" alt="Face dos componentes da PCB de energia ligada ao módulo ZMPT101B e ao sensor SCT-013 na bancada" width="180"></a> &nbsp; <a href="../assets/computacao/prototipo-final/pcb-energia-face-cobre.jpeg"><img src="../assets/computacao/prototipo-final/pcb-energia-face-cobre.jpeg" alt="Face do cobre da PCB de energia com trilhas fresadas e pontos de solda" width="180"></a><br>
<sup>Fonte: elaborado pelos autores (2026).</sup>
</div>


##### Placa-base

&nbsp;&nbsp;&nbsp;&nbsp;A placa-base reúne o ESP32, o leitor microSD e o buzzer, além de distribuir alimentação e sinais aos módulos do protótipo (Tabela 33b). O ESP32 encaixa-se nas duas barras centrais, `J1` e `J2`. A Figura 39 apresenta as ligações do projeto, e as Figuras 40 e 41 mostram a montagem em bancada e a face do cobre.

<div align="center">
<sub>Tabela 33b – Conectores da placa-base e módulos associados</sub>
</div>

| Conector | Componente ou módulo |
|---|---|
| `J3` | Leitor microSD |
| `J4` | Buzzer |
| `J5` | Placa de interface local |
| `J6` | Módulo de energia |
| `J7` | Adaptador XY-K485 do medidor ultrassônico |
| `J8` | Módulo de ambiente |
| `J9` | Sensor de vazamento |
| `J10` | Módulo de água por pulso |

<div align="center">
<sup>Fonte: elaborado pelos autores (2026).</sup>
</div>

<div align="center">
<sub>Figura 39 – Esquemático elétrico da placa-base</sub><br>
<a href="../assets/computacao/prototipo-final/pcb-placa-base.svg"><img src="../assets/computacao/prototipo-final/pcb-placa-base.svg" alt="Esquemático KiCad da placa-base" width="900"></a><br>
<sup>Fonte: elaborado pelos autores (2026).</sup>
</div>

<div align="center">
<sub>Figura 40 – Face dos componentes da placa-base</sub> &nbsp; · &nbsp; <sub>Figura 41 – Face do cobre da placa-base</sub><br>
<a href="../assets/computacao/prototipo-final/pcb-placa-base-face-componentes.jpeg"><img src="../assets/computacao/prototipo-final/pcb-placa-base-face-componentes.jpeg" alt="Placa-base na bancada com ESP32, leitor microSD, buzzer e cabos dos módulos" width="180"></a> &nbsp; <a href="../assets/computacao/prototipo-final/pcb-placa-base-face-cobre.jpeg"><img src="../assets/computacao/prototipo-final/pcb-placa-base-face-cobre.jpeg" alt="Face do cobre da placa-base com trilhas fresadas e pontos de solda" width="180"></a><br>
<sup>Fonte: elaborado pelos autores (2026).</sup>
</div>

##### PCB do módulo de ambiente

&nbsp;&nbsp;&nbsp;&nbsp;O módulo de ambiente reúne três sensores no barramento I2C secundário do ESP32 (`Wire1`), conforme a Tabela 33c, compartilhando alimentação de 3,3 V, terra e as linhas `SCL` e `SDA`. O `J1` do módulo liga-se ao `J8` da placa-base, pino a pino. A ordem a partir do pino 1 é `GND`, `+3,3 V`, `SCL` e `SDA`.

<div align="center">
<sub>Tabela 33c – Soquetes e sensores do módulo de ambiente</sub>
</div>

| Soquete | Sensor | Grandeza medida |
|---|---|---|
| `U1` (4 pinos) | AHT10 | Temperatura e umidade do ar |
| `U2` (6 pinos) | VL53L0X | Distância |
| `U3` (8 pinos) | MPU-6050 (GY-521) | Aceleração |

<div align="center">
<sup>Fonte: elaborado pelos autores (2026).</sup>
</div>

&nbsp;&nbsp;&nbsp;&nbsp;A Figura 42 mostra as conexões do barramento. As Figuras 43 e 44 registram os três sensores encaixados e as trilhas fresadas na face do cobre.

<div align="center">
<sub>Figura 42 – Esquemático elétrico da PCB do módulo de ambiente</sub><br>
<a href="../assets/computacao/prototipo-final/pcb-modulo-ambiente.svg"><img src="../assets/computacao/prototipo-final/pcb-modulo-ambiente.svg" alt="Esquemático KiCad da PCB do módulo de ambiente" width="900"></a><br>
<sup>Fonte: elaborado pelos autores (2026).</sup>
</div>

<div align="center">
<sub>Figura 43 – Face dos componentes da PCB do módulo de ambiente</sub> &nbsp; · &nbsp; <sub>Figura 44 – Face do cobre da PCB do módulo de ambiente</sub><br>
<a href="../assets/computacao/prototipo-final/pcb-modulo-ambiente-face-componentes.jpeg"><img src="../assets/computacao/prototipo-final/pcb-modulo-ambiente-face-componentes.jpeg" alt="Placa de ambiente com os módulos AHT10, VL53L0X e GY-521 encaixados" width="180"></a> &nbsp; <a href="../assets/computacao/prototipo-final/pcb-modulo-ambiente-face-cobre.jpeg"><img src="../assets/computacao/prototipo-final/pcb-modulo-ambiente-face-cobre.jpeg" alt="Face do cobre da placa de ambiente com trilhas fresadas e soldas dos conectores" width="180"></a><br>
<sup>Fonte: elaborado pelos autores (2026).</sup>
</div>


##### PCB do módulo de água por pulso

&nbsp;&nbsp;&nbsp;&nbsp;A PCB do módulo de água por pulso conecta o sensor de vazão `YF-S201` ao ESP32 (Tabela 33d). O sensor recebe 5 V e gera pulsos conforme a água passa pela tubulação. Dois resistores de 10 kΩ formam um divisor que reduz a amplitude do sinal antes da leitura pelo `GPIO 27`, conforme a Figura 45.

<div align="center">
<sub>Tabela 33d – Conectores e pinagem do módulo de água por pulso</sub>
</div>

| Conector | Ligação | Ordem a partir do pino 1 |
|---|---|---|
| `J1` | `J10` da placa-base, pino a pino | `GND`, `+5 V`, sinal de pulso após o divisor |
| `J2` | Sensor `YF-S201` | `GND` (preto), `+5 V` (vermelho), saída de pulso (amarelo) |

<div align="center">
<sup>Fonte: elaborado pelos autores (2026).</sup>
</div>

<div align="center">
<sub>Figura 45 – Esquemático elétrico da PCB do módulo de água por pulso</sub><br>
<a href="../assets/computacao/prototipo-final/pcb-modulo-agua.svg"><img src="../assets/computacao/prototipo-final/pcb-modulo-agua.svg" alt="Esquemático KiCad do módulo de água por pulso com conectores J1 e J2 e divisor resistivo" width="900"></a><br>
<sup>Fonte: elaborado pelos autores (2026).</sup>
</div>

&nbsp;&nbsp;&nbsp;&nbsp;A Figura 46 mostra a montagem em bancada, com os dois resistores e o sensor YF-S201 ao fundo. A Figura 47 mostra as trilhas fresadas e os pontos de solda na face do cobre.

<div align="center">
<sub>Figura 46 – Face dos componentes da PCB do módulo de água por pulso</sub> &nbsp; · &nbsp; <sub>Figura 47 – Face do cobre da PCB do módulo de água por pulso</sub><br>
<a href="../assets/computacao/prototipo-final/pcb-modulo-agua-face-componentes.jpeg"><img src="../assets/computacao/prototipo-final/pcb-modulo-agua-face-componentes.jpeg" alt="Face dos componentes da PCB de água por pulso, com os resistores e o sensor YF-S201 ao fundo" width="180"></a> &nbsp; <a href="../assets/computacao/prototipo-final/pcb-modulo-agua-face-cobre.jpeg"><img src="../assets/computacao/prototipo-final/pcb-modulo-agua-face-cobre.jpeg" alt="Face do cobre da PCB de água por pulso, com as trilhas fresadas e os pontos de solda" width="180"></a><br>
<sup>Fonte: elaborado pelos autores (2026).</sup>
</div>


##### Visão geral da montagem em bancada

&nbsp;&nbsp;&nbsp;&nbsp;A Figura 48 identifica os sensores, os módulos de comunicação e os componentes de interface na montagem em bancada do EcoFluxo. Os números sobre a foto correspondem à legenda da Tabela 33e.

<div align="center">
<sub>Figura 48 – Montagem em bancada do protótipo físico com os componentes identificados</sub><br>
<a href="../assets/computacao/prototipo-final/montagem-geral-anotada.svg"><img src="../assets/computacao/prototipo-final/montagem-geral-anotada.svg" alt="Montagem em bancada do EcoFluxo com onze marcações indicando sensores, placas e interface local" width="900"></a><br>
<sup>Fonte: elaborado pelos autores (2026).</sup>
</div>

<div align="center">
<sub>Tabela 33e – Legenda dos componentes identificados na montagem em bancada</sub>
</div>

| Marcação | Componente | Função |
|---|---|---|
| 1 | ZMPT101B | Sensor de tensão alternada |
| 2 | SCT-013 | Sensor de corrente alternada tipo alicate |
| 3 | Sensor de vazamento | Detecta presença de água na superfície sensora |
| 4 | YF-S201 | Sensor de vazão por pulso instalado em linha |
| 5 | Módulo de ambiente | Reúne o AHT10 (temperatura e umidade), o VL53L0X (distância) e o MPU-6050 (aceleração) |
| 6 | TUF-2000M | Medidor de vazão ultrassônico |
| 7 | Transdutores do TUF-2000M | Fazem a medição ultrassônica pela parte externa do tubo |
| 8 | Placa-base com ESP32 | Concentra as conexões do protótipo e inclui o buzzer |
| 9 | Placa de interface local | LEDs de sinalização e botão de interação |
| 10 | LCD I2C | Exibe medições e estados na bancada |
| 11 | Adaptador XY-K485 | Faz a interface RS-485 entre o medidor ultrassônico e o ESP32 |

<div align="center">
<sup>Fonte: elaborado pelos autores (2026).</sup>
</div>

#### 3.4.5.2. Dashboards finais e acompanhamento operacional

&nbsp;&nbsp;&nbsp;&nbsp;A Figura 49 mostra a visão do gestor para a bancada de testes, com indicadores de energia e água, alertas abertos e disponibilidade dos ativos. O painel identifica o medidor ultrassônico TUF-2000M e apresenta a vazão, o volume e a qualidade do sinal. No momento da captura, a vazão exibida era zero e o painel indicava sinal baixo.

<div align="center">
<sub>Figura 49 – Visão geral da bancada no painel do gestor</sub><br>
<a href="../assets/computacao/prototipo-final/dashboard-visao-geral.png"><img src="../assets/computacao/prototipo-final/dashboard-visao-geral.png" alt="Painel do gestor com indicadores da bancada e o medidor ultrassônico em condição de sinal baixo" width="900"></a><br>
<sup>Fonte: elaborado pelos autores (2026).</sup>
</div>

&nbsp;&nbsp;&nbsp;&nbsp;A Figura 50 mostra a fila do técnico no celular, com um alerta crítico de umidade já escalonado. O aviso de falta de conexão indica que a tela está exibindo dados da última sincronização. A captura registra a consulta da fila nessa condição.

<div align="center">
<sub>Figura 50 – Fila de alertas no celular do técnico sem conexão</sub><br>
<a href="../assets/computacao/prototipo-final/dashboard-tecnico-offline.jpeg"><img src="../assets/computacao/prototipo-final/dashboard-tecnico-offline.jpeg" alt="Tela móvel do técnico com aviso de falta de conexão e alerta crítico de umidade escalonado" width="300"></a><br>
<sup>Fonte: elaborado pelos autores (2026).</sup>
</div>

&nbsp;&nbsp;&nbsp;&nbsp;A Tabela 33f reúne as capturas complementares das telas de fechamento D-1, indicadores ESG, exportação de dados e assistente Luna no celular.

<div align="center">
<sub>Tabela 33f – Telas complementares dos dashboards finais e do aplicativo móvel</sub>
</div>

| Tela complementar | O que a captura mostra |
|---|---|
| [Fechamento de ontem](../assets/computacao/prototipo-final/dashboard-fechamento.png) | Consolidação diária de energia, água, emissões e custo estimado, com indicação de medição parcial. |
| Indicadores ESG ([Consumo](../assets/computacao/prototipo-final/dashboard-indicadores.png) · [Comparar edifícios](../assets/computacao/prototipo-final/dashboard-comparacao.png)) | Indicadores de consumo e aviso de cobertura insuficiente. A tela de comparação contém apenas um edifício cadastrado. |
| [Exportar dados](../assets/computacao/prototipo-final/dashboard-exportacao.png) | Escolha entre Excel e CSV e pré-visualização dos registros selecionados. |
| [Luna no celular](../assets/computacao/prototipo-final/dashboard-luna.jpeg) | Sugestões de perguntas e acesso ao alerta prioritário do técnico. |

<div align="center">
<sup>Fonte: elaborado pelos autores (2026).</sup>
</div>

#### 3.4.5.3. Vídeo de funcionamento do protótipo final

&nbsp;&nbsp;&nbsp;&nbsp;O vídeo demonstrativo final da solução tem 2 minutos e 45 segundos, com narração e legendas.

[Assistir ao vídeo demonstrativo final do EcoFluxo](https://youtu.be/Cb8uwLyWj3o)

&nbsp;&nbsp;&nbsp;&nbsp;A gravação de 44 segundos mostra a montagem do protótipo em bancada, a sinalização dos LEDs e o módulo de ambiente.

[Assistir à demonstração do protótipo físico em bancada](https://youtu.be/RGZflG_L_d8)

#### 3.4.5.4. Retestes e resposta às devolutivas

A análise do [CT27](#ct27) usa as leituras já registradas. Os retestes do [CT34](#ct34) e do [CT35](#ct35) verificam a continuidade da coleta e a retomada da gravação local. A validação da retenção por 24 horas e do reenvio completo ao servidor exige um ensaio separado.

&nbsp;&nbsp;&nbsp;&nbsp;Para responder às devolutivas sobre a operação em bancada, a Tabela 33g reúne os resultados de vazão e os retestes do microSD já registrados nos casos de teste.

<div align="center">
<sub>Tabela 33g – Retestes de vazão e microSD em resposta às devolutivas</sub>
</div>

| Caso | Resultado documentado |
|---|---|
| [CT27 — Precisão volumétrica do YF-S201](#ct27) | A devolutiva apontou erro de 42,3%. No ensaio registrado no CT27, o sensor indicou 0,866 L para 1,000 L de referência, com erro de 13,4%. O erro ficou dentro do limite de ±15% definido após o ensaio. A tabela do CT27 permite conferir o cálculo. A diferença em relação aos 42,3% apontados, por si só, não demonstra ganho de precisão. |
| [CT34 — Cartão ausente, inserido e removido](#ct34) | **Aprovado no reteste.** A aquisição continuou sem cartão e a inserção retomou a gravação. Após a remoção e o ciclo previsto de desligamento, reinserção e religação, foram gravadas novas amostras sem apagar ou duplicar registros anteriores. |
| [CT35 — Interrupção da linha MISO](#ct35) | **Aprovado no reteste.** O ESP32 continuou coletando com a linha MISO desconectada. Ao restabelecer a conexão, o Monitor Serial voltou a indicar `SD=OK` e a gravação foi retomada. |

<div align="center">
<sup>Fonte: elaborado pelos autores (2026).</sup>
</div>

&nbsp;&nbsp;&nbsp;&nbsp;Os [cenários CS01 a CS06 da seção 3.4.4](#cs01) registram a integração do ESP32 com o broker MQTT e o painel, incluindo a recuperação após interrupções pontuais. A Figura 50 registra a consulta da fila do técnico no celular sem conexão e a exibição de um alerta já escalonado.

&nbsp;&nbsp;&nbsp;&nbsp;Na seção 3.4.5.6, o [CT57](#ct57) registra a operação normal no celular do técnico e o [CT58](#ct58) registra o acionamento do buzzer em bancada. O [CT56](#ct56) documenta a falha de leitura do MPU-6050 na bancada. A validação da medição de vibração permanece pendente. O fluxo integrado do alerta crítico com confirmação pelo técnico e escalonamento automático permanece sem validação nesta entrega. Os ensaios de uma hora de comunicação MQTT e de retenção offline de até 24 horas no microSD também ficaram sem validação nesta entrega.


#### 3.4.5.5. Testes de usuário e correções de usabilidade

**Planilha oficial de tabulação dos testes:** [G01: Template Tabulação Testes de Usabilidade (Google Sheets)](https://docs.google.com/spreadsheets/d/1501dWpKNuIzO_5p0zAORsU9KZL3f3UO6qcVghK9Gijk/edit?usp=sharing)

&nbsp;&nbsp;&nbsp;&nbsp;Na Sprint 5, o grupo realizou uma rodada de testes moderados por tarefas com **oito estudantes de outros grupos do Inteli** para avaliar os três pilares da solução: a **plataforma web/PWA** (assistente Luna e fila de alertas), o **protótipo físico IoT** (conexão Wi-Fi e display LCD 16×2) e o **Manual de Instruções** ([manual-de-instrucoes.md](manual-de-instrucoes.md)). O roteiro completo, a escala de mediadores e os registros etapa por etapa estão consolidados na planilha acima.

##### Resultados por tarefa

&nbsp;&nbsp;&nbsp;&nbsp;Foram registradas **18 execuções** distribuídas em seis tarefas: **15 (83,3%)** concluídas sem dificuldade (acima da meta de referência de `80%` do [**RNF04**](#rnf04), seção 3.3.3.1), **3 (16,7%)** concluídas com dificuldade e **nenhuma (0%)** falha ou abandono. A Tabela 33h resume os resultados obtidos.

<div align="center">
<sub>Tabela 33h – Síntese dos resultados dos testes de usuário por tarefa</sub>
</div>

| Tarefa avaliada | Perfil / Persona | Execuções | Sucesso sem dificuldade | Principal achado |
| :--- | :--- | :---: | :---: | :--- |
| **1. Plataforma:** Conversar com a assistente Luna | Coordenador (Juliana) | 3 | 3 (100%) | Acesso imediato e interação fluida; dúvida pontual sobre o que perguntar e o período dos dados. |
| **2. Plataforma:** Resolver casos de alerta | Técnico (Marcos) | 3 | 1 (33,3%) | Dois participantes hesitaram no passo a passo, na distinção entre falha de sensor e anomalia e no status final. |
| **3. IoT:** Conectar o dispositivo ao Wi-Fi | Coordenador (Juliana) | 4 | 3 (75%) | Todos conectaram e validaram o sensor de vazamento; houve dificuldade para localizar o botão físico e ausência de retorno em redes 5 GHz ou corporativas. |
| **4. IoT:** Trocar a tela do display LCD | Técnico (Marcos) | 4 | 4 (100%) | Troca de telas concluída por todos; abreviações compactas no visor e localização do botão geraram hesitação inicial. |
| **5. Manual:** Ler uma seção e desenhar o fluxo | Técnico (Marcos) | 3 | 3 (100%) | Todos desenharam o fluxo corretamente após a leitura da seção designada. |
| **6. Manual:** Resumir o funcionamento em texto | Consultor (Pedro) | 1 | 1 (100%) | Síntese concluída com sucesso *(1 registro transcrito na planilha)*. |
| **Total** | **3 perfis (8 participantes)** | **18** | **15 (83,3%)** | **83,3% de sucesso sem dificuldade e 100% de conclusão.** |

<div align="center">
<sup>Fonte: elaborado pelos autores a partir da planilha oficial de tabulação dos testes (2026).</sup>
</div>

##### Melhorias aplicadas a partir dos feedbacks

&nbsp;&nbsp;&nbsp;&nbsp;Com base nas ocorrências levantadas durante os testes, a equipe implementou seis melhorias diretas na plataforma, no firmware, na bancada e no manual. A Tabela 33i apresenta somente os feedbacks efetivamente tratados e explica como cada alteração foi feita.

<div align="center">
<sub>Tabela 33i – Feedbacks dos testes de usuário que geraram alterações</sub>
</div>

| Feedback dos testes | Como foi alterado | Onde conferir |
| :--- | :--- | :--- |
| **Bloqueio sem retorno claro ao conectar o ESP32 em rede 5 GHz ou corporativa (`802.1X`)** *(Tarefa 3, severidade catástrofe)* | Adicionada validação de rede `2,4 GHz` e diagnóstico em três etapas (*Rede Wi-Fi, Endereço IP e Plataforma EcoFluxo*) com mensagens de erro passo a passo no portal cativo, além das orientações correspondentes no manual. | [`portal.cpp`](../src/firmware/prototipo-fisico/sketch/portal.cpp), [`rede.cpp`](../src/firmware/prototipo-fisico/sketch/rede.cpp) e [manual-de-instrucoes.md](manual-de-instrucoes.md) (Seções `4.2` e `7.2`) |
| **Botão físico (`BTN1`) difícil de localizar no meio dos fios da protoboard** *(Tarefas 3 e 4, severidade alta)* | O botão tátil (`SW1`) foi migrado e isolado na **PCB dedicada de interface local** ao lado dos LEDs, separado do cabeamento dos sensores para facilitar a identificação visual e tátil. | Seção `3.4.5.1` (Figuras 33 a 35) |
| **Dúvida entre falha de sensor e anomalia do ativo e área reduzida do botão de confirmação** *(Tarefa 2, severidade alta)* | Criados selos visuais distintos para diferenciar falha instrumental (`STATUS_SENSOR_FAULT`) de anomalia real do equipamento e ampliada a área de toque do botão *"Confirmar Atendimento"* (`≥ 48×48 dp`). | [`Alertas.tsx`](../src/frontend/components/Alertas.tsx), [`Campo.tsx`](../src/frontend/components/Campo.tsx), [`ui.tsx`](../src/frontend/components/ui.tsx) e [`hydrovolt.css`](../src/frontend/app/hydrovolt.css) |
| **Dúvida sobre o que perguntar à Luna e se os dados são tempo real ou D-1** *(Tarefa 1, severidade baixa)* | Incluídas sugestões de perguntas rápidas na abertura do chat e indicação explícita do período de referência nas respostas (tempo real com horário da última leitura ou consolidado D-1 com data). | [`lunaService.js`](../src/backend/services/lunaService.js), [`Conversa.tsx`](../src/frontend/components/luna/Conversa.tsx), [`luna.ts`](../src/frontend/lib/luna.ts) e [`luna.test.js`](../src/backend/tests/luna.test.js) |
| **Abreviações compactas pouco claras no display LCD 16×2 (`P:`, `T:`, `V:`, `SD!`)** *(Tarefa 4, severidade cosmética)* | Rótulos das telas padronizados no firmware e criada etiqueta imprimível com legenda rápida para a bancada. | [`saidas.cpp`](../src/firmware/prototipo-fisico/sketch/saidas.cpp) e [`etiqueta-legenda-display.svg`](../assets/manual/operacao/etiqueta-legenda-display.svg) |
| **Falta de indicação do tempo restante da janela de 30 min no alerta** *(Tarefa 2, severidade cosmética)* | Adicionado contador regressivo (`mm:ss`) no cartão do alerta, calculado a partir do horário de abertura no servidor antes do escalonamento automático ([**RF08**](#rf08)). | [`regrasAlerta.js`](../src/backend/models/regrasAlerta.js), [`Alertas.tsx`](../src/frontend/components/Alertas.tsx), [`ui.tsx`](../src/frontend/components/ui.tsx), [`relogio.ts`](../src/frontend/lib/relogio.ts) e [`alertas.test.js`](../src/backend/tests/alertas.test.js) |

<div align="center">
<sup>Fonte: elaborado pelos autores (2026).</sup>
</div>

##### Registros fotográficos

&nbsp;&nbsp;&nbsp;&nbsp;As Figuras 50a, 50b, 50c e 50d registram a execução presencial da rodada de testes com usuários nas estações da plataforma web, da bancada física IoT e do Manual de Instruções.

<details>
<summary><strong>Abrir registros fotográficos da rodada de testes com usuários (4 fotos)</strong></summary>

<br>

<div align="center">
<sub>Figura 50a – Visão geral da rodada de testes em sala</sub> &nbsp; · &nbsp; <sub>Figura 50b – Teste da plataforma web (alertas e Luna)</sub><br>
<a href="../assets/ux/testes-usuario/teste-usuario-06-visao-geral-rodada-sala.jpg"><img src="../assets/ux/testes-usuario/teste-usuario-06-visao-geral-rodada-sala.jpg" alt="Visão geral da rodada de testes de usuário em sala com agenda projetada e estações de teste" width="340"></a> &nbsp; <a href="../assets/ux/testes-usuario/teste-usuario-01-plataforma-alertas.jpg"><img src="../assets/ux/testes-usuario/teste-usuario-01-plataforma-alertas.jpg" alt="Participante testando a tela de alertas da plataforma EcoFluxo sob observação da equipe" width="340"></a><br>
<sup>Fonte: elaborado pelos autores (2026).</sup>
</div>

<br>

<div align="center">
<sub>Figura 50c – Acionamento da bancada física IoT</sub> &nbsp; · &nbsp; <sub>Figura 50d – Leitura e síntese do Manual de Instruções</sub><br>
<a href="../assets/ux/testes-usuario/teste-usuario-02-bancada-iot-botao.jpg"><img src="../assets/ux/testes-usuario/teste-usuario-02-bancada-iot-botao.jpg" alt="Participante acionando o botão físico na bancada IoT com medidor ultrassônico TUF-2000M" width="340"></a> &nbsp; <a href="../assets/ux/testes-usuario/teste-usuario-04-manual-leitura-desenho.jpg"><img src="../assets/ux/testes-usuario/teste-usuario-04-manual-leitura-desenho.jpg" alt="Participante lendo o Manual de Instruções no computador para a tarefa de compreensão" width="340"></a><br>
<sup>Fonte: elaborado pelos autores (2026).</sup>
</div>

</details>

##### Limitações da validação

&nbsp;&nbsp;&nbsp;&nbsp;Conforme previsto na seção 3.3.3.1, por ter sido conduzida em sala com estudantes do Inteli (letramento digital superior ao do técnico em campo), com a Tarefa 2 executada em computador (sem luvas nem cronometragem formal de `≤ 30 s` e `≤ 3 toques`) e sem as tarefas de exportação e comparação ESG do Consultor, esta rodada caracteriza-se como **validação preliminar** do [**RNF04**](#rnf04). A validação formal com cinco usuários reais por perfil da JLL permanece recomendada para o piloto (seção 4).

#### 3.4.5.6. Casos de teste complementares do protótipo físico

&nbsp;&nbsp;&nbsp;&nbsp;Os casos abaixo registram os procedimentos, resultados e evidências da sinalização de falha do MPU-6050, da operação normal no celular do técnico e do acionamento sonoro do buzzer.

<a id="ct56"></a>

<details>
<summary><strong>CT56 - FÍSICO - Sinalização de falha de leitura do MPU-6050 | Aprovado</strong></summary>

| Campo | Descrição |
|---|---|
| **Objetivo** | Verificar se o protótipo sinaliza a ausência de leitura válida do MPU-6050 na montagem em bancada. |
| **Pré-condições** | ESP32 ligado, MPU-6050 fixado na placa modular de ambiente e Monitor Serial disponível. |
| **Procedimento** | 1. Com o protótipo em operação, agitar manualmente a placa modular de ambiente.<br>2. Observar, durante a agitação, os LEDs de falha e o status do sensor de vibração no Monitor Serial. |
| **Resultado esperado e critério de aprovação** | Durante a agitação, o protótipo sinaliza a ausência de leitura válida de vibração pelos LEDs de falha e registra o status `STATUS_SENSOR_FAULT` no Monitor Serial. |
| **Resultado obtido / Status** | **Aprovado.** Durante a agitação manual da placa, os LEDs de falha acenderam e o Monitor Serial exibiu o status `STATUS_SENSOR_FAULT` para o sensor de vibração. Causa: o giro da placa durante a agitação reduziu a aceleração média medida para menos de 0,8 g, e o firmware classificou a leitura como implausível. |
| **Evidência** | [Vídeo do CT56: agitação da placa e Monitor Serial](../assets/computacao/prototipo-final/ct56-mpu6050.mp4). A gravação mostra a agitação manual da placa modular de ambiente, os LEDs de falha e o Monitor Serial. |


</details>

<a id="ct57"></a>

<details>
<summary><strong>CT57 - INTEGRADO - Operação normal no celular do técnico | Aprovado</strong></summary>

| Campo | Descrição |
|---|---|
| **Objetivo** | Complementar o [CS01](#cs01), verificando a consulta de um ativo em operação normal pelo perfil de técnico em um celular. |
| **Pré-condições** | Celular conectado à internet, conta de técnico com acesso à bancada e ESP32 transmitindo leituras válidas para pelo menos um ativo em estado Normal. |
| **Procedimento** | 1. Abrir o EcoFluxo no navegador do celular e entrar com a conta de técnico.<br>2. Na tela inicial, localizar o ativo na área de estado dos ativos e conferir seu estado e a leitura disponível, com a unidade quando exibida.<br>3. Aguardar dois ciclos de coleta e conferir se a tela continua online e se a leitura ou a indicação de atualização acompanha os dados recebidos. Comparar com a telemetria ou a referência do mesmo ativo e período. |
| **Resultado esperado** | A interface abre no perfil de técnico e mostra o ativo da bancada em estado Normal. A leitura exibida corresponde à referência do mesmo período, respeitado o arredondamento da interface, e o painel atualiza os dados durante a operação. |
| **Critério de aprovação** | Identificar o ativo, seu estado Normal e a leitura no celular, com evidência de atualização durante o teste. |
| **Evidência** | [Vídeo do CT57 — operação no celular do técnico](https://youtube.com/shorts/eyWtqCZpbuE?feature=share) |
| **Resultado obtido / Status** | **Aprovado.** Conforme o relato da equipe, a interface abriu com o perfil de técnico, exibiu o ativo da bancada em estado Normal e apresentou a leitura e sua atualização conforme o esperado. |

</details>


<a id="ct58"></a>

<details>
<summary><strong>CT58 - FÍSICO - Acionamento sonoro do buzzer em bancada | Aprovado</strong></summary>

| Campo | Descrição |
|---|---|
| **Objetivo** | Verificar se o buzzer instalado na placa-base emite um sinal audível quando acionado por um alerta Crítico. |
| **Pré-condições** | Protótipo ligado e buzzer conectado. |
| **Procedimento** | Provocar um alerta Crítico, que aciona o buzzer, na bancada e gravar o som com a placa-base visível. |
| **Resultado esperado e critério de aprovação** | O vídeo deve registrar o sinal sonoro do buzzer com a placa-base visível. O CT58 avalia o acionamento, sem exigir a medição da duração do toque. |
| **Evidência** | [Vídeo do CT58 — acionamento do buzzer](../assets/computacao/prototipo-final/ct58-buzzer.mp4). |
| **Resultado obtido / Status** | **Aprovado.** O trecho de 1,33 s registra o apito com a placa-base visível, conforme o critério de acionamento sonoro. |

</details>

&nbsp;&nbsp;&nbsp;&nbsp;O diagrama de sequência UML a seguir descreve o fluxo previsto para o [CT58](#ct58), na mesma notação dos diagramas das seções 3.4.4.4 e 3.4.4.5 (Figuras 27 a 32). O fluxo é o do [CS02](#cs02) (Figura 28), com duas diferenças: o alerta é `Crítico` e, além do comando do LED, o backend publica o comando do buzzer em `{base}/comando/buzzer`, sem retenção; o ESP32 confere a validade do comando, toca o buzzer por 5 s e informa o início e o fim do toque em `{base}/evento/buzzer` (Figura 50e). Os 5 s representam a duração programada no firmware. A gravação documenta apenas o acionamento.

<div align="center">
<sub>Figura 50e – Diagrama de sequência do CT58</sub><br>
<a href="../assets/computacao/prototipo-final/diagrama-sequencia-ct58.png"><img src="../assets/computacao/prototipo-final/diagrama-sequencia-ct58.png" alt="Diagrama de sequência do CT58 entre usuário, ESP32, broker EMQX Cloud, backend, Supabase e painéis do técnico e do gestor: a leitura acima do limiar Crítico gera o alerta, o backend publica os comandos do LED e do buzzer, o ESP32 toca o buzzer por 5 s e informa o início e o fim do toque" width="900"></a><br>
<sup>Fonte: elaborado pelos autores (2026).</sup>
</div>


# <a name="c4"></a>4. Conclusões e Recomendações

&nbsp;&nbsp;&nbsp;&nbsp;Na bancada, o EcoFluxo demonstrou como a equipe de *Facilities* pode acompanhar o consumo e identificar falhas dos ativos. As leituras do LCD e do painel coincidiram nos cenários [CS01](#cs01) e [CS03](#cs03). A temperatura acima do limiar gerou um alerta e acendeu o LED ([CS02](#cs02)). O [CT43](#ct43) registrou a detecção e o encerramento de um vazamento. Os cenários [CS04](#cs04) a [CS06](#cs06) distinguiram falha de sensor de perda de comunicação e demonstraram a retomada da telemetria.

&nbsp;&nbsp;&nbsp;&nbsp;Os testes das seções 3.4.4 e 3.4.5 orientam três prioridades para um piloto supervisionado da JLL em uma casa de máquinas, com poucos ativos e limiares acordados com a equipe de *Facilities*.

1. **Conferir as medições.** O YF-S201 registrou 0,866 L para 1,000 L de referência ([CT27](#ct27)). O erro de 13,4% ficou dentro de uma tolerância definida após o ensaio. Antes de usar os dados em relatórios, definir os limites aceitáveis, repetir as medições em diferentes vazões e comparar água e energia com instrumentos de referência. O [CT55](#ct55) avaliou o TUF-2000M em bancada. Antes da compra, verificar a compatibilidade do MUF-020M1 com o conversor RS485 e o firmware Modbus RTU e dimensionar o sensor de corrente conforme a carga.
2. **Validar a continuidade dos dados.** A coleta continuou durante falhas de acesso ao microSD e a gravação foi retomada nos retestes [CT34](#ct34) e [CT35](#ct35). Testar a estabilidade do MQTT por uma hora e a retenção offline por 24 horas. Após a reconexão, comparar as amostras locais e recebidas para identificar perdas ou duplicações.
3. **Acompanhar um alerta até o encerramento.** A sinalização de falha do MPU-6050 ([CT56](#ct56)), a operação no celular ([CT57](#ct57)) e o buzzer ([CT58](#ct58)) foram verificados separadamente. Validar a medição de vibração em campo e testar o fluxo crítico tanto com confirmação do técnico quanto sem resposta, para verificar o escalonamento automático.

&nbsp;&nbsp;&nbsp;&nbsp;Quanto à usabilidade (seção 3.4.5.5), a rodada preliminar da Sprint 5 atingiu 83,3% de conclusão sem dificuldade (15/18 execuções) e resultou em seis melhorias aplicadas no portal Wi-Fi, na fila de alertas, na assistente Luna, no display LCD e na placa de interface. Para o piloto supervisionado com a JLL, recomenda-se aplicar o roteiro completo do [**RNF04**](#rnf04) (seção 3.3.3.1) com cinco usuários reais por perfil, incluindo técnicos no celular com luvas (`≤ 30 s` e `≤ 3 toques`) e as tarefas do consultor ESG.

&nbsp;&nbsp;&nbsp;&nbsp;Para avaliar a viabilidade econômica descrita na seção 3.1.8, a JLL deve medir o consumo antes e depois da instalação, usar tarifas e dados de área e ocupação do edifício e validar o custo das intervenções corretivas e o prazo de retorno esperado. O orçamento deve incorporar os custos reais de instalação, configuração, manutenção, reposição e componentes de campo ainda sem cotação, incluindo conectividade alternativa onde o Wi-Fi for insuficiente. Com esses dados, será possível recalcular os custos e as condições de retorno das Tabelas 3a, 3b e 3e e decidir se a solução deve ser ampliada.

# <a name="c5"></a>5. Referências

<a id="r1"></a>[1] INSTITUTO DE TECNOLOGIA E LIDERANÇA (INTELI). **TAPI – Projeto Parceiro JLL**: 1AMD4 – Solução para IoT. São Paulo: Inteli, 2026. Documento interno.

<a id="r2"></a>[2] JONES LANG LASALLE INCORPORATED (JLL). **JLL Brasil**: localizações de escritórios e serviços imobiliários. São Paulo: JLL, [2026]. Disponível em: https://www.jll.com/pt-br/sobre-a-jll. Acesso em: 23 out. 2026.

<a id="r3"></a>[3] CBRE GROUP, INC. **CBRE Group, Inc. Reports Financial Results for Q4 and Full Year 2025**. Dallas: CBRE, 12 fev. 2026. Disponível em: https://ir.cbre.com/press-releases/detail/261. Acesso em: 20 out. 2026.

<a id="r4"></a>[4] CUSHMAN & WAKEFIELD. **Cushman & Wakefield Reports Financial Results for the Fourth Quarter and Full Year 2025**. Chicago: Cushman & Wakefield, 19 fev. 2026. Disponível em: https://www.businesswire.com/news/home/20260218210611/en/Cushman-Wakefield-Reports-Financial-Results-for-the-Fourth-Quarter-and-Full-Year-2025. Acesso em: 20 out. 2026.

<a id="r5"></a>[5] COLLIERS INTERNATIONAL GROUP INC. **Colliers Reports Fourth Quarter and Full Year 2025 Results**. Toronto: Colliers, 13 fev. 2026. Disponível em: https://www.sec.gov/Archives/edgar/data/913353/000117184326000803/exh_991.htm. Acesso em: 20 out. 2026.

<a id="r6"></a>[6] JONES LANG LASALLE INCORPORATED (JLL). **JLL Reports 2025 Financial Results for Fourth Quarter and Full Year**. Chicago: JLL, 18 fev. 2026. Disponível em: https://ir.jll.com/news-releases/press-release-details/2026/JLL-Reports-2025-Financial-Results-for-Fourth-Quarter-and-Full-Year/default.aspx. Acesso em: 20 out. 2026.

<a id="r7"></a>[7] JONES LANG LASALLE INCORPORATED (JLL). **Real estate's AI reality check**: 90% of companies piloting, only 5% achieved all AI goals. Chicago: JLL, 28 out. 2025. Disponível em: https://www.jll.com/en-ca/newsroom/real-estates-ai-reality-check-companies-piloting-only-achieved-all-ai-goals. Acesso em: 20 out. 2026.

<a id="r8"></a>[8] UNITED NATIONS ENVIRONMENT PROGRAMME (UNEP); GLOBAL ALLIANCE FOR BUILDINGS AND CONSTRUCTION (GLOBALABC). **Global Status Report for Buildings and Construction 2024/2025**: Not just another brick in the wall. Nairobi: UNEP, 2025. Disponível em: https://www.unep.org/resources/report/global-status-report-buildings-and-construction-20242025. Acesso em: 20 out. 2026.

<a id="r9"></a>[9] PORTER, Michael E. The Five Competitive Forces That Shape Strategy. **Harvard Business Review**, Boston, v. 86, n. 1, p. 78-93, jan. 2008. Disponível em: https://hbr.org/2008/01/the-five-competitive-forces-that-shape-strategy. Acesso em: 20 out. 2026.

<a id="r10"></a>[10] OSTERWALDER, Alexander; PIGNEUR, Yves; BERNARDA, Gregory; SMITH, Alan. **Value Proposition Design**: how to create products and services customers want. Hoboken: John Wiley & Sons, 2014.

<a id="r11"></a>[11] INTERNATIONAL ORGANIZATION FOR STANDARDIZATION (ISO). **ISO 31000**: risk management: guidelines. 2. ed. Geneva: ISO, 2018.

<a id="r12"></a>[12] PROJECT MANAGEMENT INSTITUTE (PMI). **Um guia do conhecimento em gerenciamento de projetos (Guia PMBOK) e o padrão de gerenciamento de projetos**. 7. ed. Newtown Square: PMI, 2021.

<a id="r13"></a>[13] BRASIL. **Lei nº 13.709, de 14 de agosto de 2018**. Lei Geral de Proteção de Dados Pessoais (LGPD). Brasília, DF: Presidência da República, 2018. Disponível em: https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709compilado.htm. Acesso em: 16 dez. 2026.

<a id="r14"></a>[14] AUTORIDADE NACIONAL DE PROTEÇÃO DE DADOS (ANPD). **Guia Orientativo**: Cookies e Proteção de Dados Pessoais. Brasília: ANPD, 2022. Disponível em: https://www.gov.br/anpd/pt-br/documentos-e-publicacoes/guia-orientativo-cookies-e-protecao-de-dados-pessoais.pdf. Acesso em: 16 dez. 2026.

<a id="r15"></a>[15] AUTORIDADE NACIONAL DE PROTEÇÃO DE DADOS (ANPD). **Guia Orientativo para Definições dos Agentes de Tratamento de Dados Pessoais e do Encarregado**. Versão 2.0. Brasília: ANPD, 2022. Disponível em: https://www.gov.br/anpd/pt-br/documentos-e-publicacoes/Segunda_Versao_do_Guia_de_Agentes_de_Tratamento_retificada.pdf. Acesso em: 16 dez. 2026.

<a id="r16"></a>[16] DYKES, Taylor. **Personas make users memorable**. Fremont: Nielsen Norman Group, 3 out. 2025. Disponível em: https://www.nngroup.com/articles/persona/. Acesso em: 19 out. 2026.

<a id="r17"></a>[17] FLAHERTY, Kim. **Personas 101**. Fremont: Nielsen Norman Group, 18 mar. 2024. 1 vídeo (4 min). Disponível em: https://www.nngroup.com/videos/personas-101/. Acesso em: 19 out. 2026.

<a id="r18"></a>[18] LAUBHEIMER, Page. **3 persona types**: lightweight, qualitative, and statistical. Fremont: Nielsen Norman Group, 21 jun. 2020. Disponível em: https://www.nngroup.com/articles/persona-types/. Acesso em: 19 out. 2026.

<a id="r19"></a>[19] ESTADOS UNIDOS. Department of Labor. Employment and Training Administration. **O\*NET OnLine**. Washington, DC, 2026. Disponível em: https://www.onetonline.org/. Acesso em: 20 out. 2026.

<a id="r20"></a>[20] ESTADOS UNIDOS. Department of Labor. Employment and Training Administration. **11-3013.00 - Facilities Managers**. In: O\*NET OnLine. Washington, DC, 2026. Disponível em: https://www.onetonline.org/link/summary/11-3013.00. Acesso em: 20 out. 2026.

<a id="r21"></a>[21] ESTADOS UNIDOS. Department of Labor. Employment and Training Administration. **49-1011.00 - First-Line Supervisors of Mechanics, Installers, and Repairers**. In: O\*NET OnLine. Washington, DC, 2026. Disponível em: https://www.onetonline.org/link/summary/49-1011.00. Acesso em: 20 out. 2026.

<a id="r22"></a>[22] ESTADOS UNIDOS. Department of Labor. Employment and Training Administration. **49-9021.00 - Heating, Air Conditioning, and Refrigeration Mechanics and Installers**. In: O\*NET OnLine. Washington, DC, 2026. Disponível em: https://www.onetonline.org/link/summary/49-9021.00. Acesso em: 20 out. 2026.

<a id="r23"></a>[23] ESTADOS UNIDOS. Department of Labor. Employment and Training Administration. **49-9071.00 - Maintenance and Repair Workers, General**. In: O\*NET OnLine. Washington, DC, 2026. Disponível em: https://www.onetonline.org/link/summary/49-9071.00. Acesso em: 20 out. 2026.

<a id="r24"></a>[24] ESTADOS UNIDOS. Department of Labor. Employment and Training Administration. **13-1199.05 - Sustainability Specialists**. In: O\*NET OnLine. Washington, DC, 2026. Disponível em: https://www.onetonline.org/link/summary/13-1199.05. Acesso em: 20 out. 2026.

<a id="r25"></a>[25] EUROPEAN COMMISSION. Joint Research Centre. **DigComp 3.0**. Brussels: European Commission, [2025]. Disponível em: https://joint-research-centre.ec.europa.eu/scientific-activities/key-competences-lifelong-learning/digital-competence-framework-digcomp/digcomp-30_en. Acesso em: 20 out. 2026.

<a id="r26"></a>[26] BROWN, Maddie. **Personas are living documents**: design them to evolve. Fremont: Nielsen Norman Group, 7 ago. 2024. 1 vídeo (3 min). Disponível em: https://www.nngroup.com/videos/personas-are-living-documents/. Acesso em: 19 out. 2026.

<a id="r27"></a>[27] HARLEY, Aurora. **Storyboards to help visualize UX in 7 steps**. Fremont: Nielsen Norman Group, 16 fev. 2014. Disponível em: https://www.nngroup.com/articles/storyboards-visualize-ideas/. Acesso em: 29 out. 2026.

<a id="r28"></a>[28] BUXTON, Bill. **Sketching User Experiences**: getting the design right and the right design. San Francisco: Morgan Kaufmann, 2007.

<a id="r29"></a>[29] WASHIZAKI, Hironori (ed.). **Guide to the Software Engineering Body of Knowledge (SWEBOK Guide)**: version 4.0. Los Alamitos: IEEE Computer Society, 2024. Disponível em: https://www.computer.org/education/bodies-of-knowledge/software-engineering. Acesso em: 27 out. 2026.

<a id="r30"></a>[30] INTERNATIONAL ORGANIZATION FOR STANDARDIZATION (ISO); INTERNATIONAL ELECTROTECHNICAL COMMISSION (IEC). **ISO/IEC 25010**: systems and software engineering: systems and software Quality Requirements and Evaluation (SQuaRE): system and software quality models. Geneva: ISO, 2011.

<a id="r31"></a>[31] NIELSEN, Jakob. **Why you only need to test with 5 users**. Fremont: Nielsen Norman Group, 18 mar. 2000. Disponível em: https://www.nngroup.com/articles/why-you-only-need-to-test-with-5-users/. Acesso em: 28 out. 2026.

<a id="r32"></a>[32] BRASIL. Ministério do Trabalho e Emprego (MTE). **Classificação Brasileira de Ocupações (CBO)**. Brasília, DF: MTE, 2026. Disponível em: https://cbo.mte.gov.br/. Acesso em: 24 out. 2026.

<a id="r33"></a>[33] BRASIL. **Lei nº 12.965, de 23 de abril de 2014**. Estabelece princípios, garantias, direitos e deveres para o uso da Internet no Brasil (Marco Civil da Internet). Brasília, DF: Presidência da República, 2014. Disponível em: https://www.planalto.gov.br/ccivil_03/_ato2011-2014/2014/lei/l12965.htm. Acesso em: 4 nov. 2026.

<a id="r34"></a>[34] BEYER, Betsy; JONES, Chris; PETOFF, Jennifer; MURPHY, Niall Richard (org.). **Site Reliability Engineering**: how Google runs production systems. Sebastopol: O'Reilly Media, 2016. Disponível em: https://sre.google/sre-book/service-level-objectives/. Acesso em: 4 nov. 2026.

<a id="r35"></a>[35] ASAIR. **AHT10**: integrated temperature and humidity sensor. Guangzhou: Guangzhou Aosong Electronic Co., 2019. Datasheet, rev. 1.0. Disponível em: https://server4.eca.ir/eshop/AHT10/Aosong_AHT10_en_draft_0c.pdf. Acesso em: 5 nov. 2026.

<a id="r36"></a>[36] GUIRGUIS, George. **Azure Event Grid's MQTT broker performance**. Redmond: Microsoft Tech Community, 14 mar. 2024. Disponível em: https://techcommunity.microsoft.com/blog/messagingonazureblog/azure-event-grids-mqtt-broker-performance/4084659. Acesso em: 5 nov. 2026.

<a id="r37"></a>[37] SUPABASE. **Realtime benchmarks**. San Francisco: Supabase, [2026]. Disponível em: https://supabase.com/docs/guides/realtime/benchmarks. Acesso em: 5 nov. 2026.

<a id="r38"></a>[38] SAURO, Jeff. **What is a good task-completion rate?** Denver: MeasuringU, 21 mar. 2011. Disponível em: https://measuringu.com/task-completion/. Acesso em: 4 nov. 2026.

<a id="r39"></a>[39] ARGUELLES, Carlos; IVANKOVIĆ, Marko; BENDER, Adam. **Code coverage best practices**. [S. l.]: Google Testing Blog, 7 ago. 2020. Disponível em: https://testing.googleblog.com/2020/08/code-coverage-best-practices.html. Acesso em: 4 nov. 2026.

<a id="r40"></a>[40] INTERNATIONAL ORGANIZATION FOR STANDARDIZATION (ISO); INTERNATIONAL ELECTROTECHNICAL COMMISSION (IEC). **ISO/IEC 10746-1**: information technology — Open Distributed Processing — Reference model: Overview. Geneva: ISO, 1998.

<a id="r41"></a>[41] INTERNATIONAL ORGANIZATION FOR STANDARDIZATION (ISO); INTERNATIONAL ELECTROTECHNICAL COMMISSION (IEC). **ISO/IEC 10746-2**: information technology — Open Distributed Processing — Reference model: Foundations. 2. ed. Geneva: ISO, 2009.

<a id="r42"></a>[42] INTERNATIONAL ORGANIZATION FOR STANDARDIZATION (ISO); INTERNATIONAL ELECTROTECHNICAL COMMISSION (IEC). **ISO/IEC 10746-3**: information technology — Open Distributed Processing — Reference model: Architecture. 2. ed. Geneva: ISO, 2009.

<a id="r43"></a>[43] INTERNATIONAL ORGANIZATION FOR STANDARDIZATION (ISO); INTERNATIONAL ELECTROTECHNICAL COMMISSION (IEC). **ISO/IEC 10746-4**: information technology — Open Distributed Processing — Reference model: Architectural semantics. Geneva: ISO, 1998.

<a id="r44"></a>[44] PUTMAN, Janis R. **Architecting with RM-ODP**. Upper Saddle River: Prentice Hall PTR, 2001.

<a id="r45"></a>[45] LININGTON, Peter F.; MILOSEVIC, Zoran; TANAKA, Akira; VALLECILLO, Antonio. **Building Enterprise Systems with ODP**: an introduction to Open Distributed Processing. Boca Raton: CRC Press, 2011.

<a id="r46"></a>[46] HALLIDAY, David; RESNICK, Robert; WALKER, Jearl. **Fundamentos de física**: eletromagnetismo. 10. ed. Rio de Janeiro: LTC, 2016. v. 3.

<a id="r47"></a>[47] INSTITUTO DE TECNOLOGIA E LIDERANÇA (INTELI). **Get to know our campus**. São Paulo: Inteli, [2026]. Disponível em: https://www.inteli.edu.br/en/campus/. Acesso em: 30 nov. 2026.

<a id="r48"></a>[48] INSTITUTO DE TECNOLOGIA E LIDERANÇA (INTELI). **Relatório Institucional Inteli 2024**. São Paulo: Inteli, 2024. Disponível em: https://inteli.edu.br/wp-content/uploads/2024/06/09153936/RELATORIO-INSTITUCIONAL-INTELI-2024.docx.pdf. Acesso em: 30 nov. 2026.

<a id="r49"></a>[49] BUILDINGGREEN. **LEED v4.1 fact sheet**. Brattleboro: BuildingGreen, [2019]. Disponível em: https://www.buildinggreen.com/sites/default/files/leed_v4.1_fact_sheet.pdf. Acesso em: 30 nov. 2026.

<a id="r50"></a>[50] FACILITIESNET. **LEED v4.1 Performance Scores**: a primer on new prerequisites. [S. l.]: FacilitiesNet, [2019]. Disponível em: https://facilitiesnet.com/green/article.aspx?id=17873. Acesso em: 30 nov. 2026.

<a id="r51"></a>[51] ALPHA VANTAGE. **Currency exchange rate**: USD para BRL. [S. l.]: Alpha Vantage, 2026. Cotação de 9 dez. 2026: R$ 5,6916 por US$ 1,00. Disponível em: https://www.alphavantage.co/documentation/#currency-exchange. Acesso em: 9 dez. 2026.

<a id="r52"></a>[52] EMQX. **Pricing and billing**: EMQX Cloud Serverless. [S. l.]: EMQX, 2026. Disponível em: https://docs.emqx.com/en/cloud/latest/price/pricing.html. Acesso em: 14 dez. 2026.

<a id="r53"></a>[53] SUPABASE. **Pricing**. [S. l.]: Supabase, 2026. Disponível em: https://supabase.com/pricing. Acesso em: 9 dez. 2026.

<a id="r54"></a>[54] RENDER. **Pricing**. [S. l.]: Render, 2026. Disponível em: https://render.com/pricing. Acesso em: 9 dez. 2026.

<a id="r55"></a>[55] VERCEL. **Pricing**. [S. l.]: Vercel, 2026. Disponível em: https://vercel.com/pricing. Acesso em: 9 dez. 2026.

<a id="r56"></a>[56] STATERI, Julia. **Componentes que serão adquiridos pela JLL**. Mensagem no canal #2026-2b-t26. São Paulo: Slack do Inteli, 23 nov. 2026. Mensagem de comunicação interna.

<a id="r57"></a>[57] AGÊNCIA REGULADORA DE SERVIÇOS PÚBLICOS DO ESTADO DE SÃO PAULO (ARSESP). **Deliberação ARSESP nº 1.749, de 1º de dezembro de 2025**. Dispõe sobre os valores das tarifas dos serviços de abastecimento de água e esgotamento sanitário prestados pela SABESP aos municípios integrantes da URAE-1 - Sudeste. Diário Oficial do Estado de São Paulo, São Paulo, 1 dez. 2025. Anexo I, Tabela 1. Disponível em: https://urae1.sp.gov.br/wp-content/uploads/sites/26/2025/12/da9e24d0-4126-4ec2-8703-f249d5d52ff7.pdf. Acesso em: 13 dez. 2026.

<a id="r58"></a>[58] AGÊNCIA NACIONAL DE ENERGIA ELÉTRICA (ANEEL). **Resolução Homologatória nº 3.596, de 30 de junho de 2026**. Homologa o resultado do Reajuste Tarifário Anual de 2026 da Enel Distribuição São Paulo S.A. Brasília: ANEEL, 2026. Anexo, Tabela 2. Disponível em: https://www.enel.com.br/content/dam/enel-br/megamenu/para-voc%C3%AA/REH%203596.2026%20Enel%20SP.pdf. Acesso em: 13 dez. 2026.

<a id="r59"></a>[59] SULLIVAN, G. P. *et al*. **Operations & Maintenance Best Practices**: a guide to achieving operational efficiency. Release 3.0. Richland: Pacific Northwest National Laboratory; Washington, DC: U.S. Department of Energy, Federal Energy Management Program, 2010. Seção 5.4. Disponível em: https://www.energy.gov/sites/default/files/2020/04/f74/omguide_complete_w-eo-disclaimer.pdf. Acesso em: 13 dez. 2026.

<a id="r60"></a>[60] NAÇÕES UNIDAS NO BRASIL. **Objetivos de Desenvolvimento Sustentável**. Brasília, DF: ONU Brasil, [2026]. Disponível em: https://brasil.un.org/pt-br/sdgs. Acesso em: 17 dez. 2026.

<a id="r61"></a>[61] FUNDAÇÃO VANZOLINI. **AQUA-HQE**. São Paulo: Fundação Vanzolini, [2026]. Disponível em: https://vanzolini.org.br/aqua/. Acesso em: 17 dez. 2026.

<a id="r62"></a>[62] WORLD RESOURCES INSTITUTE (WRI); WORLD BUSINESS COUNCIL FOR SUSTAINABLE DEVELOPMENT (WBCSD). **The Greenhouse Gas Protocol**: a corporate accounting and reporting standard. Revised edition. Washington, DC: WRI; Geneva: WBCSD, 2004. Disponível em: https://ghgprotocol.org/sites/default/files/standards/ghg-protocol-revised.pdf. Acesso em: 17 dez. 2026.

<a id="r63"></a>[63] ASSOCIAÇÃO BRASILEIRA DE NORMAS TÉCNICAS (ABNT). **ABNT NBR 5626**: sistemas prediais de água fria e água quente: projeto, execução, operação e manutenção. Rio de Janeiro: ABNT, 2020.

<a id="r64"></a>[64] ASSOCIAÇÃO BRASILEIRA DE NORMAS TÉCNICAS (ABNT). **ABNT NBR 14037**: diretrizes para elaboração de manuais de uso, operação e manutenção das edificações: requisitos para elaboração e apresentação dos conteúdos. Rio de Janeiro: ABNT, 2011. Versão corrigida: 2014.

<a id="r65"></a>[65] BRASIL. Ministério do Trabalho e Emprego (MTE). **NR-10**: segurança em instalações e serviços em eletricidade. Brasília, DF: MTE, [2026]. Disponível em: https://www.gov.br/trabalho-e-emprego/pt-br/acesso-a-informacao/participacao-social/conselhos-e-orgaos-colegiados/comissao-tripartite-partitaria-permanente/normas-regulamentadora/normas-regulamentadoras-vigentes. Acesso em: 17 dez. 2026.

<a id="r66"></a>[66] BRASIL. Ministério do Trabalho e Emprego (MTE). **NR-35**: trabalho em altura. Brasília, DF: MTE, [2026]. Disponível em: https://www.gov.br/trabalho-e-emprego/pt-br/acesso-a-informacao/participacao-social/conselhos-e-orgaos-colegiados/comissao-tripartite-partitaria-permanente/normas-regulamentadora/normas-regulamentadoras-vigentes. Acesso em: 17 dez. 2026.

<a id="r67"></a>[67] ASSOCIAÇÃO BRASILEIRA DE NORMAS TÉCNICAS (ABNT). **ABNT NBR 16401-2**: instalações de ar-condicionado: sistemas centrais e unitários: parte 2: parâmetros de conforto térmico. Rio de Janeiro: ABNT, 2008.

<a id="r68"></a>[68] BRASIL. Ministério da Ciência, Tecnologia e Inovação (MCTI). **Fatores de emissão**: Sistema de Registro Nacional de Emissões (SIRENE). Brasília, DF: MCTI, [2026]. Disponível em: https://www.gov.br/mcti/pt-br/acompanhe-o-mcti/sirene/dados-e-ferramentas/fatores-de-emissao. Acesso em: 17 dez. 2026.

# <a name="c6"></a>6. Anexos

## 6.1. Análise experimental de Circuito RC

&nbsp;&nbsp;&nbsp;&nbsp;O presente anexo documenta o dimensionamento, a montagem e a análise experimental de um circuito resistor-capacitor (RC), desenvolvido para investigar o comportamento da tensão durante o carregamento de um capacitor eletrolítico.

### 6.1.1. Introdução e objetivos

&nbsp;&nbsp;&nbsp;&nbsp;Circuitos RC são utilizados no armazenamento temporário de energia, na filtragem de sinais e no controle de intervalos de tempo. Neste experimento, investiga-se o carregamento de um capacitor e sua aproximação ao modelo exponencial.

&nbsp;&nbsp;&nbsp;&nbsp;Como objetivos específicos, pretende-se:

- Dimensionar um circuito RC com constante de tempo de aproximadamente 60 segundos, admitindo-se uma variação de ±10 segundos;

- Calcular a resistência equivalente e a constante de tempo teórica;

- Realizar a montagem física e registrar o processo de carregamento;

- Coletar 50 pares de tempo e tensão;

- Representar graficamente os resultados experimentais;

- Comparar os valores observados com as previsões matemáticas;

- Investigar possíveis fatores responsáveis pelas diferenças entre teoria e experimento.

### 6.1.2. Fundamentação teórica

&nbsp;&nbsp;&nbsp;&nbsp;Um circuito resistor-capacitor (RC) é formado pela associação de elementos resistivos e capacitivos, sendo utilizado para analisar fenômenos relacionados ao armazenamento e à transferência de energia elétrica. Durante o processo de carregamento, o capacitor acumula cargas elétricas em suas placas, provocando o aumento gradual da diferença de potencial entre seus terminais. Esse comportamento depende da resistência equivalente do circuito, da capacitância e da tensão fornecida pela fonte.

&nbsp;&nbsp;&nbsp;&nbsp;Ao conectar um capacitor inicialmente descarregado a uma fonte de tensão contínua por meio de uma resistência, a corrente elétrica apresenta seu maior valor no instante inicial. Conforme o capacitor acumula cargas, sua tensão aumenta e a corrente diminui progressivamente. Dessa forma, o carregamento não ocorre de maneira linear, mas segue uma função exponencial crescente, aproximando-se da tensão da fonte ao longo do tempo.

&nbsp;&nbsp;&nbsp;&nbsp;Segundo Halliday, Resnick e Walker [<sup>46</sup>](#r46), para um circuito RC ideal com capacitor inicialmente descarregado e fonte de tensão constante, a tensão durante o carregamento é descrita pela expressão a seguir:

<p align="center">V<sub>C</sub>(t) = V<sub>f</sub>(1&minus;e<sup>&minus;t/RC</sup>)</p>

&nbsp;&nbsp;&nbsp;&nbsp;Em que:

- V<sub>C</sub>(t) representa a tensão no capacitor no instante t, em volts (V);
- V<sub>f</sub> representa a tensão constante fornecida pela fonte, em volts (V);
- t representa o tempo decorrido desde o início do carregamento, em segundos (s);
- R representa a resistência equivalente do circuito, em ohms (Ω);
- C representa a capacitância, em farads (F);
- e representa o número de Euler.

&nbsp;&nbsp;&nbsp;&nbsp;A velocidade de carregamento do capacitor é caracterizada pela **constante de tempo**, representada pela letra grega &tau; (tau). Essa grandeza corresponde ao produto entre a resistência equivalente e a capacitância [<sup>46</sup>](#r46), conforme a expressão a seguir:

<p align="center">&tau; = R<sub>eq</sub> &middot; C</p>

&nbsp;&nbsp;&nbsp;&nbsp;A constante de tempo é expressa em segundos e indica a rapidez com que a tensão do capacitor se aproxima de seu valor final. Quanto maior a resistência equivalente ou a capacitância, maior será o tempo necessário para o carregamento. Por outro lado, valores menores desses componentes resultam em um processo mais rápido.

&nbsp;&nbsp;&nbsp;&nbsp;O significado físico de &tau; pode ser compreendido substituindo t = &tau; na equação de carregamento:

<p align="center">V<sub>C</sub>(&tau;) = V<sub>f</sub>(1&minus;e<sup>&minus;1</sup>)</p>

<p align="center">V<sub>C</sub>(&tau;) &asymp; 0,632 &middot; V<sub>f</sub></p>

&nbsp;&nbsp;&nbsp;&nbsp;Portanto, após uma constante de tempo, a tensão do capacitor atinge aproximadamente **63,2% da tensão final**. Como Q = CV<sub>C</sub>, a carga acumulada também corresponde a 63,2% da carga final. Após cinco constantes de tempo (5&tau;), essa proporção chega a aproximadamente 99,3%, indicando que o capacitor está praticamente carregado.

### 6.1.3. Dimensionamento do circuito RC

&nbsp;&nbsp;&nbsp;&nbsp;O dimensionamento do circuito foi realizado considerando os requisitos estabelecidos para o Grupo 1, cujo objetivo era obter uma constante de tempo de aproximadamente 60 segundos, admitindo-se uma variação de ±10 segundos. Para isso, foram considerados um capacitor eletrolítico de 2200 µF e um resistor R1 de 68 kΩ, sendo necessário determinar o valor de R2 para a associação em paralelo.

**Cálculo da resistência equivalente ideal**

&nbsp;&nbsp;&nbsp;&nbsp;Partindo da relação entre a constante de tempo, a resistência equivalente e a capacitância:

<p align="center">&tau; = R<sub>eq</sub> &middot; C</p>

&nbsp;&nbsp;&nbsp;&nbsp;Isolando a resistência equivalente:

<p align="center">R<sub>eq</sub> = &tau;/C</p>

&nbsp;&nbsp;&nbsp;&nbsp;Considerando a constante de tempo desejada de 60 segundos e a capacitância de 2200 µF:

<p align="center">C = 2200 &middot; 10<sup>&minus;6</sup> = 0,0022&nbsp;F</p>

<p align="center">R<sub>eq</sub> = 60/0,0022</p>

<p align="center"><strong>R<sub>eq</sub> &asymp; 27272,73&nbsp;&Omega;</strong></p>

**Cálculo do resistor R2 ideal**

&nbsp;&nbsp;&nbsp;&nbsp;Como o circuito utiliza dois resistores associados em paralelo, a resistência equivalente é determinada pela seguinte expressão:

<p align="center">1/R<sub>eq</sub> = 1/R<sub>1</sub>+1/R<sub>2</sub></p>

&nbsp;&nbsp;&nbsp;&nbsp;Isolando o valor de R2:

<p align="center">R<sub>2</sub> = (R<sub>eq</sub> &middot; R<sub>1</sub>)/(R<sub>1</sub>&minus;R<sub>eq</sub>)</p>

&nbsp;&nbsp;&nbsp;&nbsp;Substituindo a resistência equivalente ideal e o valor de R1:

<p align="center">R<sub>2</sub> = (27272,73 &middot; 68000)/(68000&minus;27272,73)</p>

<p align="center"><strong>R<sub>2</sub> &asymp; 45,54&nbsp;k&Omega;</strong></p>

**Seleção dos componentes utilizados**

&nbsp;&nbsp;&nbsp;&nbsp;A Tabela 1 do enunciado atribui ao Grupo 1 um resistor R1 de 68 kΩ. A Tabela 2 do enunciado disponibiliza resistores R2 de 33 kΩ, 39 kΩ, 43 kΩ e 47 kΩ. Comparando esses valores com o resultado ideal de 45,54 kΩ, as diferenças absolutas são, respectivamente, 12,54 kΩ, 6,54 kΩ, 2,54 kΩ e 1,46 kΩ. Portanto, o resistor de **47 kΩ** é o mais próximo do valor calculado e corresponde à escolha indicada pelo critério do enunciado.

&nbsp;&nbsp;&nbsp;&nbsp;Os componentes e os respectivos valores nominais utilizados no dimensionamento estão apresentados na Tabela 34.

<div align="center">
<sub>Tabela 34 – Componentes considerados no dimensionamento do circuito RC</sub>
</div>

| Componente | Valor nominal | Tolerância | Função no circuito |
| --- | --- | --- | --- |
| R1 | 68 kΩ | ±5% | Associação resistiva em paralelo |
| R2 | 47 kΩ | ±5% | Associação resistiva em paralelo |
| C | 2200 µF | ±20% | Armazenamento de carga elétrica |
| ESP32 DevKit | 5 V nominais | não especificada | Alimentação do circuito |

<div align="center">
<sup>Fonte: elaborado pelos autores (2026).</sup>
</div>

**Cálculo da resistência equivalente do circuito dimensionado**

&nbsp;&nbsp;&nbsp;&nbsp;Após a definição dos resistores utilizados, foi calculada a resistência equivalente da associação em paralelo entre R1 e R2, utilizando seus valores nominais:

<p align="center">R<sub>eq</sub> = (R<sub>1</sub> &middot; R<sub>2</sub>)/(R<sub>1</sub>+R<sub>2</sub>)</p>

&nbsp;&nbsp;&nbsp;&nbsp;Substituindo os valores em quilohms:

<p align="center">R<sub>eq</sub> = (68 &middot; 47)/(68+47)</p>

<p align="center">R<sub>eq</sub> = 3196/115</p>

<p align="center"><strong>R<sub>eq</sub> &asymp; 27,79&nbsp;k&Omega;</strong></p>

**Cálculo da constante de tempo teórica**

&nbsp;&nbsp;&nbsp;&nbsp;Com a resistência equivalente determinada, foi calculada a constante de tempo teórica do circuito, considerando a capacitância de 2200 µF:

<p align="center">&tau;<sub>teo</sub> = R<sub>eq</sub> &middot; C</p>

&nbsp;&nbsp;&nbsp;&nbsp;Convertendo os valores para as unidades do Sistema Internacional:

<p align="center">R<sub>eq</sub> &asymp; 27791,30&nbsp;&Omega;</p>

<p align="center">C = 0,0022&nbsp;F</p>

&nbsp;&nbsp;&nbsp;&nbsp;Substituindo na equação:

<p align="center">&tau;<sub>teo</sub> = 27791,30 &middot; 0,0022</p>

<p align="center"><strong>&tau;<sub>teo</sub> &asymp; 61,14&nbsp;s</strong></p>

&nbsp;&nbsp;&nbsp;&nbsp;O resultado está no intervalo permitido de 50 a 70 s.

**Equação teórica de carregamento do circuito**

&nbsp;&nbsp;&nbsp;&nbsp;A partir da constante de tempo calculada, foi definida a equação que representa o comportamento esperado da tensão no capacitor durante o carregamento. Considerando uma fonte ideal de tensão contínua de 5 V e um capacitor inicialmente descarregado, utiliza-se:

<p align="center">V<sub>C</sub>(t) = V<sub>f</sub>(1&minus;e<sup>&minus;t/&tau;</sup>)</p>

&nbsp;&nbsp;&nbsp;&nbsp;Substituindo a tensão nominal e a constante de tempo teórica:

<p align="center"><strong>V<sub>C</sub>(t) = 5(1&minus;e<sup>&minus;t/61,14</sup>)</strong></p>

&nbsp;&nbsp;&nbsp;&nbsp;Essa expressão permite calcular a tensão teórica no capacitor em diferentes instantes e construir a curva de carregamento que será utilizada posteriormente na comparação com os dados experimentais.

**Previsão teórica do carregamento**

&nbsp;&nbsp;&nbsp;&nbsp;Para verificar o comportamento esperado do circuito, foram considerados dois instantes representativos: uma constante de tempo (&tau;) e cinco constantes de tempo (5&tau;).

&nbsp;&nbsp;&nbsp;&nbsp;Após uma constante de tempo, correspondente a aproximadamente 61,14 segundos, a tensão no capacitor deve atingir cerca de 63,2% da tensão final:

<p align="center">V<sub>C</sub>(&tau;) = 5(1&minus;e<sup>&minus;1</sup>)</p>

<p align="center">V<sub>C</sub>(&tau;) &asymp; 5 &middot; 0,632</p>

<p align="center"><strong>V<sub>C</sub>(&tau;) &asymp; 3,16&nbsp;V</strong></p>

&nbsp;&nbsp;&nbsp;&nbsp;Após cinco constantes de tempo, correspondentes a aproximadamente 305,70 segundos, o capacitor deve atingir cerca de 99,3% da tensão final:

<p align="center">V<sub>C</sub>(5&tau;) = 5(1&minus;e<sup>&minus;5</sup>)</p>

<p align="center"><strong>V<sub>C</sub>(5&tau;) &asymp; 4,97&nbsp;V</strong></p>

### 6.1.4. Materiais e montagem experimental

&nbsp;&nbsp;&nbsp;&nbsp;O circuito foi montado em protoboard com os componentes dimensionados na seção 6.1.3, conforme o esquema elétrico da Figura 51, e alimentado pelo terminal nominal de 5 V da ESP32 DevKit, com retorno ao GND. Nesse terminal, foi medida uma tensão de **4,64 V**.

<div align="center">
<sub>Figura 51 – Esquema elétrico do circuito RC</sub><br>
<a href="../assets/anexos_fisica/esquema_RC.png"><img src="../assets/anexos_fisica/esquema_RC.png" alt="Esquema RC: resistores em paralelo, capacitor polarizado e voltímetro" width="600"></a><br>
<sup>Fonte: elaborado pelos autores (2026).</sup>
</div>

&nbsp;&nbsp;&nbsp;&nbsp;No esquema da Figura 51, R1 e R2 compartilham os nós de 5 V e Vc(t). O polo positivo do capacitor conecta-se a Vc(t), e o negativo ao GND.

&nbsp;&nbsp;&nbsp;&nbsp;A Tabela 35 relaciona os materiais e instrumentos empregados, enquanto as Figuras 52 e 53 mostram a visão geral da montagem e o detalhamento das conexões dos componentes na protoboard.

<div align="center">
<sub>Tabela 35 – Materiais e instrumentos utilizados</sub>
</div>

| Componente ou instrumento | Quantidade | Especificação | Tolerância ou exatidão |
| --- | --- | --- | --- |
| ESP32 DevKit | 1 | Placa de desenvolvimento | não especificada |
| Protoboard | 1 | Matriz de contatos | Não se aplica |
| Resistor R1 | 1 | 68 kΩ | ±5% |
| Resistor R2 | 1 | 47 kΩ | ±5% |
| Resistor de descarga | 1 | 10 kΩ; utilizado antes da coleta | Não registrada |
| Capacitor eletrolítico | 1 | 2200 µF | ±20% |
| Multímetro digital | 1 | Minipa ET-1002 | Exatidão na faixa utilizada não registrada |
| Cabos jumper | Conforme necessidade | Conexões elétricas | Não se aplica |
| Cabo USB | 1 | Alimentação da placa | Não se aplica |
| Cronômetro | 1 | Referência temporal | Exatidão e atraso de acionamento não determinados |

<div align="center">
<sup>Fonte: elaborado pelos autores (2026).</sup>
</div>

<div align="center">
<sub>Figura 52 – Visão geral da montagem física do circuito RC</sub><br>
<a href="../assets/anexos_fisica/circuito_completo.jpeg"><img src="../assets/anexos_fisica/circuito_completo.jpeg" alt="Visão geral da montagem física do circuito RC" width="600"></a><br>
<sup>Fonte: elaborado pelos autores (2026).</sup>
</div>

<div align="center">
<sub>Figura 53 – Detalhamento das conexões do circuito RC</sub><br>
<a href="../assets/anexos_fisica/circuito_detalhado.jpeg"><img src="../assets/anexos_fisica/circuito_detalhado.jpeg" alt="Detalhamento das conexões do circuito RC" width="600"></a><br>
<sup>Fonte: elaborado pelos autores (2026).</sup>
</div>

### 6.1.5. Procedimento e coleta experimental

&nbsp;&nbsp;&nbsp;&nbsp;A coleta acompanhou a tensão nos terminais do capacitor durante **300 s (cinco minutos)**, utilizando os instrumentos relacionados na Tabela 35.

**Configuração da medição**

&nbsp;&nbsp;&nbsp;&nbsp;O multímetro em tensão contínua foi conectado em paralelo com o capacitor: ponta vermelha no terminal positivo e ponta preta (COM) no GND, conforme o esquema da seção 6.1.4. A tensão medida no terminal de alimentação da placa foi de **4,64 V**; essa leitura é distinta das medições da tensão no capacitor.

**Sequência de registros**

&nbsp;&nbsp;&nbsp;&nbsp;As leituras foram organizadas em pares de tempo e tensão, com maior frequência de amostragem no início da carga:

1. **Primeiro minuto:** 20 leituras entre 3 e 60 s, em intervalos de 3 s.
2. **De um a três minutos:** 20 leituras entre 66 e 180 s, em intervalos de 6 s.
3. **De três a cinco minutos:** 10 leituras entre 192 e 300 s, em intervalos de 12 s.

&nbsp;&nbsp;&nbsp;&nbsp;Ao final, foram obtidos **50 pares de tempo e tensão**, apresentados na Tabela 36. Os tempos são expressos em segundos, e as tensões, em volts, com duas casas decimais, preservando a resolução de apresentação das leituras registradas. Essa quantidade de casas decimais não representa uma incerteza instrumental determinada.

**Condição inicial e referência temporal**

&nbsp;&nbsp;&nbsp;&nbsp;Antes da coleta, o capacitor foi descarregado utilizando um **resistor de 10 kΩ**. Em seguida, sua tensão foi verificada com o multímetro antes do início do carregamento.

&nbsp;&nbsp;&nbsp;&nbsp;A aplicação da alimentação ao circuito RC e o início da contagem do cronômetro eram realizados em conjunto, tomando esse acionamento como referência de **t = 0 s**. A primeira leitura registrada ocorreu em **3 s**; não foi coletado um ponto em t = 0 s.

&nbsp;&nbsp;&nbsp;&nbsp;O procedimento buscou aproximar a condição inicial de um capacitor descarregado e alinhar a contagem ao início da carga. Entretanto, não foram registrados o valor da tensão residual nem a diferença de tempo entre os acionamentos, de modo que possíveis efeitos dessas grandezas não puderam ser quantificados. A Figura 54 registra a instrumentação e a referência temporal utilizadas durante a coleta.

<div align="center">
<sub>Figura 54 – Instrumentação e referência temporal da coleta</sub><br>
<a href="../assets/anexos_fisica/circuito_cronometro.jpeg"><img src="../assets/anexos_fisica/circuito_cronometro.jpeg" alt="Montagem do circuito com multímetro e cronômetro" width="600"></a><br>
<sup>Fonte: elaborado pelos autores (2026).</sup>
</div>

### 6.1.6. Resultados experimentais

<div align="center">
<sub>Tabela 36 – Dados experimentais do carregamento do capacitor</sub>
</div>

&nbsp;&nbsp;&nbsp;&nbsp;As 50 medições estão divididas em três blocos expansíveis, abertos inicialmente. Em cada linha, leia o par da esquerda e depois o da direita.

<details open>
<summary>Etapa 1 | 0–1 min | 20 medições | intervalo de 3 s</summary>

| Tempo (s) | Tensão no capacitor (V) | Tempo (s) | Tensão no capacitor (V) |
| --- | --- | --- | --- |
| 3 | 0,15 | 6 | 0,37 |
| 9 | 0,54 | 12 | 0,70 |
| 15 | 0,87 | 18 | 1,00 |
| 21 | 1,16 | 24 | 1,30 |
| 27 | 1,42 | 30 | 1,55 |
| 33 | 1,68 | 36 | 1,79 |
| 39 | 1,90 | 42 | 2,00 |
| 45 | 2,11 | 48 | 2,20 |
| 51 | 2,28 | 54 | 2,36 |
| 57 | 2,44 | 60 | 2,53 |

</details>

<details open>
<summary>Etapa 2 | 1–3 min | 20 medições | intervalo de 6 s</summary>

| Tempo (s) | Tensão no capacitor (V) | Tempo (s) | Tensão no capacitor (V) |
| --- | --- | --- | --- |
| 66 | 2,67 | 72 | 2,81 |
| 78 | 2,93 | 84 | 3,05 |
| 90 | 3,15 | 96 | 3,25 |
| 102 | 3,33 | 108 | 3,41 |
| 114 | 3,48 | 120 | 3,55 |
| 126 | 3,61 | 132 | 3,67 |
| 138 | 3,72 | 144 | 3,78 |
| 150 | 3,82 | 156 | 3,86 |
| 162 | 3,90 | 168 | 3,93 |
| 174 | 3,96 | 180 | 4,00 |

</details>

<details open>
<summary>Etapa 3 | 3–5 min | 10 medições | intervalo de 12 s</summary>

| Tempo (s) | Tensão no capacitor (V) | Tempo (s) | Tensão no capacitor (V) |
| --- | --- | --- | --- |
| 192 | 4,05 | 204 | 4,09 |
| 216 | 4,13 | 228 | 4,16 |
| 240 | 4,19 | 252 | 4,21 |
| 264 | 4,23 | 276 | 4,25 |
| 288 | 4,27 | 300 | 4,28 |

</details>

<div align="center">
<sup>Fonte: elaborado pelos autores (2026), com base nas medições experimentais.</sup>
</div>

<div align="center">
<sub>Figura 55 – Curva experimental de carregamento do capacitor</sub><br>
<a href="../assets/anexos_fisica/grafico_RC_experimental.png"><img src="../assets/anexos_fisica/grafico_RC_experimental.png" alt="Curva experimental de carregamento do capacitor" width="600"></a><br>
<sup>Fonte: elaborado pelos autores (2026).</sup>
</div>

&nbsp;&nbsp;&nbsp;&nbsp;Conforme ilustrado na Figura 55, a tensão cresceu de **0,15 V em 3 s** para **4,28 V em 300 s**. Entre 60 e 120 s, aumentou de 2,53 para 3,55 V, uma variação de **1,02 V**. Já entre 240 e 300 s, aumentou apenas **0,09 V**, de 4,19 para 4,28 V. A comparação de intervalos iguais de um minuto mostra a redução da velocidade de carregamento, característica da aproximação exponencial à tensão final.

### 6.1.7. Análise e comparação teórica

&nbsp;&nbsp;&nbsp;&nbsp;A comparação utiliza a função teórica obtida na seção 6.1.3, com **τ = 61,14 s** e alimentação nominal de **5 V**, e uma segunda previsão com a alimentação medida de **4,64 V**. Nesta segunda curva, mantém-se a mesma constante de tempo e substitui-se apenas a tensão da fonte: V<sub>C</sub>(t) = 4,64(1&minus;e<sup>&minus;t/61,14</sup>). Considera-se a alimentação constante em cada previsão, conforme sintetizado na Tabela 37 e ilustrado na Figura 56.

<div align="center">
<sub>Tabela 37 – Comparação entre tensões teóricas e experimentais</sub>
</div>

| Tempo (s) | Previsão com fonte de 5 V (V) | Previsão com fonte de 4,64 V (V) | Tensão experimental (V) |
| --- | --- | --- | --- |
| 60 | 3,13 | 2,90 | 2,53 |
| 120 | 4,30 | 3,99 | 3,55 |
| 180 | 4,74 | 4,40 | 4,00 |
| 240 | 4,90 | 4,55 | 4,19 |
| 300 | 4,96 | 4,61 | 4,28 |

<div align="center">
<sup>Fonte: elaborado pelos autores (2026).</sup>
</div>

<div align="center">
<sub>Figura 56 – Comparação das previsões com fontes de 5 V e 4,64 V e dos pontos experimentais</sub><br>
<a href="../assets/anexos_fisica/grafico_RC_comparativo.png"><img src="../assets/anexos_fisica/grafico_RC_comparativo.png" alt="Pontos experimentais e curvas teóricas com fontes de 5 V e 4,64 V, ambas com constante de tempo de 61,14 s" width="600"></a><br>
<sup>Fonte: elaborado pelos autores (2026).</sup>
</div>

&nbsp;&nbsp;&nbsp;&nbsp;Os pontos experimentais ficaram abaixo das duas previsões. Aos 300 s, a curva nominal de 5 V prevê **4,96 V**, enquanto a leitura foi de **4,28 V**, uma diferença de aproximadamente **0,68 V**. Com a alimentação medida de 4,64 V, a previsão passa a **4,61 V** e a diferença cai para aproximadamente **0,33 V**. Assim, considerar a alimentação real reduz a discrepância, mas não a elimina.

**Determinação da constante de tempo experimental**

&nbsp;&nbsp;&nbsp;&nbsp;Foi realizado um ajuste por mínimos quadrados não lineares dos 50 pares medidos, com igual peso para cada ponto, utilizando Python e a função curve_fit do SciPy. O modelo adotado foi:

<p align="center">V<sub>ajuste</sub>(t) = A(1&minus;e<sup>&minus;t/&tau;<sub>exp</sub></sup>)</p>

&nbsp;&nbsp;&nbsp;&nbsp;O ajuste forneceu **A ≈ 4,30 V** e **τ experimental ≈ 67,94 s**:

<p align="center">V<sub>ajuste</sub>(t) &asymp; 4,30(1&minus;e<sup>&minus;t/67,94</sup>)</p>

&nbsp;&nbsp;&nbsp;&nbsp;A representa a tensão assintótica estimada pelo modelo e não deve ser confundida com a tensão de alimentação, cuja leitura medida foi de **4,64 V**. O controle da condição inicial e da referência temporal, assim como suas limitações de registro, está descrito na seção 6.1.5.

&nbsp;&nbsp;&nbsp;&nbsp;A diferença percentual em relação à constante de tempo teórica foi calculada com os valores sem arredondamento, e o ajuste exponencial resultante é apresentado na Figura 57. Os resultados são exibidos com duas casas decimais:

<p align="center">E<sub>%</sub> = |&tau;<sub>exp</sub>&minus;&tau;<sub>teo</sub>|/&tau;<sub>teo</sub> &middot; 100<br> = |67,93617&minus;61,14087|/61,14087 &middot; 100<br> &asymp; 11,11%</p>

<div align="center">
<sub>Figura 57 – Ajuste exponencial dos dados experimentais</sub><br>
<a href="../assets/anexos_fisica/grafico_RC_ajuste.png"><img src="../assets/anexos_fisica/grafico_RC_ajuste.png" alt="Ajuste exponencial dos dados experimentais" width="600"></a><br>
<sup>Fonte: elaborado pelos autores (2026).</sup>
</div>

**Conferência pelo critério de 63,2%**

&nbsp;&nbsp;&nbsp;&nbsp;Usando a tensão assintótica ajustada sem arredondamento, A = 4,304771 V, o nível correspondente a uma constante de tempo é:

<p align="center">V<sub>C</sub>(&tau;) = A(1&minus;e<sup>&minus;1</sup>) &asymp; 2,7211&nbsp;V</p>

&nbsp;&nbsp;&nbsp;&nbsp;Esse nível está entre as leituras de 2,67 V em 66 s e 2,81 V em 72 s. Por interpolação linear:

<p align="center">&tau;<sub>63,2%</sub> &asymp; 66+<br>(2,7211&minus;2,67)/(2,81&minus;2,67)(72&minus;66)<br> &asymp; 68,19&nbsp;s</p>

&nbsp;&nbsp;&nbsp;&nbsp;O resultado é próximo dos 67,94 s obtidos no ajuste global. Essa é uma conferência de coerência com a amplitude estimada pelo mesmo conjunto de dados, e não uma validação independente da tensão final. Usar 63,2% de 5 V avaliaria outro nível de tensão, incompatível com a assíntota estimada para estas medições.

**Qualidade do ajuste e limites da estimativa**

&nbsp;&nbsp;&nbsp;&nbsp;A raiz do erro quadrático médio entre as 50 tensões medidas e as previstas pelo ajuste foi de aproximadamente **0,0148 V**. Esse indicador descreve os resíduos do modelo ajustado, não a concordância com a curva teórica de 5 V nem a incerteza do multímetro. Não foram determinadas incertezas instrumentais ou realizadas repetições suficientes para quantificar a reprodutibilidade; portanto, a diferença de 11,11% é uma comparação descritiva, sem conclusão de compatibilidade estatística.

### 6.1.8. Discussão dos resultados

&nbsp;&nbsp;&nbsp;&nbsp;Os dados reproduzem a forma crescente e progressivamente mais lenta esperada para a carga de um capacitor. Entretanto, a Figura 56 mostra um desvio sistemático: as medições permanecem abaixo da curva ideal. A análise deve distinguir a **velocidade de aproximação à tensão final**, representada por τ, da **tensão assintótica**, representada por A no ajuste.

**Tempo de carregamento**

&nbsp;&nbsp;&nbsp;&nbsp;A constante experimental de **67,94 s** é maior que a previsão de **61,14 s**. No modelo adotado, isso significa que o capacitor leva mais tempo para alcançar a mesma fração de sua própria tensão final. O valor experimental está no intervalo de 50 a 70 s, mas a diferença de 11,11% em relação à previsão não pode ser interpretada como compatibilidade estatística, pois não foram quantificadas as incertezas do ensaio.

&nbsp;&nbsp;&nbsp;&nbsp;A duração de 300 s equivale a aproximadamente **4,42 constantes de tempo experimentais**. Pelo modelo ajustado, nesse instante o capacitor alcançaria cerca de **98,8% de sua tensão assintótica**. Assim, a janela de cinco minutos permite observar a aproximação ao patamar final, embora não demonstre equilíbrio completo.

**Tensão final e concordância com a teoria**

&nbsp;&nbsp;&nbsp;&nbsp;A amplitude ajustada de aproximadamente **4,30 V** é inferior aos 5 V usados na previsão. Essa diferença é distinta do aumento de τ: variar a resistência ou a capacitância altera a rapidez da carga, mas, no circuito ideal sem fuga nem carga de medição, não reduz a tensão final abaixo da fonte. Portanto, as tolerâncias dos componentes, isoladamente, não explicam o desvio de amplitude.

&nbsp;&nbsp;&nbsp;&nbsp;A leitura de **4,28 V aos 300 s** corresponde à tensão no capacitor, enquanto a tensão medida na saída de alimentação do ESP32 foi de **4,64 V**. A alimentação ficou **0,36 V (7,2%) abaixo dos 5 V nominais**, contribuindo para reduzir a tensão em relação à previsão original. Esse desvio medido não constitui uma especificação de tolerância da placa, nem uma leitura isolada demonstra a estabilidade da fonte durante toda a coleta.

&nbsp;&nbsp;&nbsp;&nbsp;Substituindo apenas a alimentação na equação teórica, obtém-se V<sub>C</sub>(t) = 4,64(1&minus;e<sup>&minus;t/61,14</sup>). Aos 300 s, essa previsão é de aproximadamente **4,61 V**, ainda acima dos **4,28 V** medidos em cerca de **0,33 V (7,1%)**. A diferença diminui em relação aos 0,68 V da previsão nominal, mas não desaparece. A amplitude ajustada de aproximadamente 4,30 V também permanece cerca de **0,34 V (7,2%) abaixo da alimentação medida**. Portanto, a alimentação menor explica parte do desvio, e outros efeitos ainda precisam ser investigados.

&nbsp;&nbsp;&nbsp;&nbsp;O pequeno erro do ajuste exponencial indica que uma curva com amplitude e constante de tempo livres descreve bem os dados. Isso não equivale a confirmar a previsão original de 5 V e τ = 61,14 s: o ajuste utiliza parâmetros estimados a partir das próprias medições.

**Fontes de discrepância e verificações necessárias**

- **Valores reais dos componentes:** resistências ou capacitância maiores que as nominais aumentam τ, tornando a carga mais lenta e reduzindo a tensão em um mesmo instante, para a mesma fonte e condição inicial. Valores menores produzem o efeito inverso. No modelo ideal, essas variações não alteram a tensão final. Considerando ±5% nos resistores e ±20% adotados para o capacitor, os limites extremos do produto RC são aproximadamente **46,47 a 77,04 s** (0,95 × 0,80 e 1,05 × 1,20 do valor nominal). Os **67,94 s** experimentais estão nesse intervalo, de modo que as tolerâncias podem explicar a diferença de 11,11% em τ. Esse intervalo de especificação não equivale a uma incerteza estatística e não demonstra quais foram os valores reais dos componentes.
- **Alimentação:** uma tensão real menor que 5 V reduz a tensão no capacitor durante toda a carga e o patamar final; uma tensão maior eleva esses valores. Para uma fonte constante no modelo ideal, essa mudança não altera τ. A leitura de **4,64 V** confirma um desvio de **−7,2%** em relação ao nominal e explica parte da redução da tensão observada. Registrar a alimentação ao longo de toda a coleta permitiria avaliar também sua estabilidade.
- **Carga do multímetro e fuga do capacitor:** a resistência de entrada do multímetro e a fuga funcionam como caminhos de corrente em paralelo com o capacitor. No modelo de uma resistência de fuga constante, reduzem a tensão final e também a constante de tempo efetiva, pois a resistência vista pelo capacitor passa a ser menor. Assim, podem contribuir para tensões menores, mas isoladamente não explicam o aumento de τ observado.
- **Contatos e conexões:** uma resistência adicional em série aumenta τ e reduz a tensão durante o transiente; sem fuga ou carga de medição, não altera a tensão final. Quando há corrente permanente por esses caminhos, a resistência adicional também provoca queda de tensão e pode reduzir o patamar final. Contatos intermitentes podem interromper a carga e produzir leituras irregulares.
- **Erro de leitura do multímetro:** um desvio positivo faz a tensão indicada ficar acima da real; um desvio negativo faz a leitura ficar abaixo. A resolução limita a distinção entre valores próximos.
- **Condição inicial:** uma tensão residual positiva no capacitor eleva as leituras iniciais em relação ao modelo que pressupõe tensão inicial nula. Esse efeito diminui ao longo da carga e pode alterar os parâmetros do ajuste, que não inclui tensão inicial livre. A descarga com resistor de 10 kΩ buscou controlar esse fator, mas a tensão residual não foi registrada.
- **Referência temporal:** se o cronômetro for iniciado depois da alimentação, o capacitor terá carregado por mais tempo do que o registrado, elevando a tensão em relação à previsão para aquele tempo. Se for iniciado antes, a tensão ficará abaixo da previsão. O atraso não foi medido; por isso, não é possível quantificar seu efeito sobre τ. Esse desalinhamento tende a ser mais perceptível no início, quando a tensão varia mais rapidamente.

&nbsp;&nbsp;&nbsp;&nbsp;Esses fatores constituem hipóteses de investigação. Repetir a coleta, registrar a tensão inicial, acompanhar a alimentação ao longo do tempo e medir os componentes permitiria avaliar a reprodutibilidade e distinguir melhor suas contribuições.

### 6.1.9. Conclusão

&nbsp;&nbsp;&nbsp;&nbsp;Os dados apresentam o **comportamento exponencial previsto pelo modelo RC**, com crescimento rápido da tensão no início e aproximação gradual a um patamar. Entretanto, diferem quantitativamente das previsões teóricas, tanto com a alimentação nominal de 5 V quanto com a alimentação medida de 4,64 V.

&nbsp;&nbsp;&nbsp;&nbsp;A constante de tempo experimental foi de **67,94 s**, contra **61,14 s** calculados com os valores nominais dos componentes, diferença de aproximadamente **6,80 s (11,11%)**. Ambos os valores estão no intervalo de **50 a 70 s**, atendendo ao objetivo de 60 ± 10 s. O valor experimental também está entre os limites de **46,47 a 77,04 s** estimados pelas tolerâncias consideradas, o que torna essas variações uma possível contribuição para o desvio no tempo de carga.

&nbsp;&nbsp;&nbsp;&nbsp;Aos 300 s, foram medidos **4,28 V**, contra **4,96 V** previstos com fonte de 5 V e **4,61 V** com a alimentação medida de 4,64 V. A diferença em relação à segunda previsão é de aproximadamente **0,33 V (7,1%)**. Portanto, a alimentação inferior ao nominal explica parte da discrepância, mas permanecem efeitos a investigar, como fuga do capacitor, carga do multímetro e condições das conexões. Sem quantificar as incertezas e a reprodutibilidade, não é possível afirmar compatibilidade estatística nem atribuir o desvio a uma causa específica.

### 6.1.10. Vídeo demonstrativo

&nbsp;&nbsp;&nbsp;&nbsp;O vídeo narrado apresenta a montagem do experimento.

[Assistir ao vídeo demonstrativo do circuito RC no Google Drive](https://drive.google.com/file/d/1jsAWs0djgu--yilJMqg354QR0frCN3iv/view?usp=sharing)
