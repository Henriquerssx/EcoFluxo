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

&nbsp;&nbsp;&nbsp;&nbsp;A JLL atua no setor de serviços imobiliários comerciais (*Commercial Real Estate Services*), com foco no segmento de gestão integrada de propriedades e *facilities* (*Integrated Facilities Management*) para clientes corporativos. Trata-se de um setor global, intensivo em mão de obra especializada e cada vez mais dependente de dados e tecnologia, no qual poucas empresas multinacionais disputam contratos de grandes portfólios corporativos.

&nbsp;&nbsp;&nbsp;&nbsp;**Concorrência.** O mercado é liderado por um grupo restrito de consultorias globais, todas com operação no Brasil, que competem diretamente com a JLL pelos mesmos clientes corporativos. A **CBRE Group**, maior empresa do setor, registrou receita de US$ 40,6 bilhões em 2025, dos quais US$ 23,2 bilhões vieram do segmento *Building Operations & Experience*, que reúne gestão de *facilities* e de propriedades e cresceu 14,9% impulsionado por serviços para *data centers* e pela aquisição da operadora de escritórios flexíveis Industrious (CBRE, 2026) [<sup>4</sup>](#r4). A **Cushman & Wakefield** faturou US$ 10,3 bilhões em 2025 (alta de 9%), com US$ 3,6 bilhões provenientes do segmento *Services*, que concentra a prestação de serviços de *facilities* (CUSHMAN & WAKEFIELD, 2026) [<sup>5</sup>](#r5). Já a **Colliers** alcançou receita de US$ 5,6 bilhões (alta de 15%) e diferencia-se por uma estratégia diversificada que combina serviços imobiliários, engenharia (reforçada pela aquisição da Ayesa Engineering, por cerca de US$ 700 milhões) e gestão de investimentos, com US$ 108 bilhões em ativos sob gestão (COLLIERS, 2026) [<sup>6</sup>](#r6). Nesse cenário, a JLL é a segunda maior entre essas empresas, com receita de US$ 26,1 bilhões em 2025 (JLL, 2026) [<sup>7</sup>](#r7), e disputa espaço com esses concorrentes por meio da escala de sua operação de *Workplace Management*, que gerencia 264 mil *sites* e 2,7 bilhões de pés quadrados com 53 mil profissionais de *facilities* e 20 mil especialistas em engenharia e tecnologia (INTELI, 2026) [<sup>8</sup>](#r8).

&nbsp;&nbsp;&nbsp;&nbsp;**Modelo de negócio.** O setor opera em modelo B2B e combina duas naturezas de receita. A primeira é **transacional** e vem de comissões sobre locações, compra e venda de imóveis e assessoria de capital, sendo sensível aos ciclos econômicos e às taxas de juros. A segunda é **recorrente** e vem de contratos plurianuais de terceirização da operação predial (gestão de *facilities*, de propriedades e de projetos), nos quais a empresa administra equipes, fornecedores e manutenção dos edifícios do cliente em troca de taxas de administração, frequentemente vinculadas a acordos de nível de serviço (SLAs) e a metas de desempenho. Na JLL, essa receita recorrente é predominante: o segmento *Real Estate Management Services*, que inclui o *Workplace Management*, gerou US$ 20,0 bilhões dos US$ 26,1 bilhões faturados em 2025, crescendo 11% no ano (JLL, 2026) [<sup>7</sup>](#r7). Como os contratos são disputados entre poucos fornecedores globais com escala semelhante, a diferenciação depende cada vez mais da capacidade de demonstrar resultados mensuráveis ao cliente, como redução de custos operacionais, disponibilidade dos ativos e eficiência no consumo de água e energia. Hoje, a JLL oferece monitoramento IoT por meio de parceiros terceiros incorporados aos seus serviços, em um número de projetos ainda pequeno diante de sua capacidade de expansão, e atende clientes com níveis muito diferentes de maturidade tecnológica; na maioria deles, os dados de consumo ainda são apurados de forma manual e descentralizada (INTELI, 2026) [<sup>8</sup>](#r8). Por isso, uma plataforma própria e modular de monitoramento tende a reduzir a dependência de fornecedores externos e a fortalecer a proposta de valor da JLL frente à concorrência.

&nbsp;&nbsp;&nbsp;&nbsp;**Tendências.** Três tendências principais orientam a evolução do setor. A primeira é a **digitalização da operação predial com IoT e inteligência artificial**: segundo a pesquisa *Global Real Estate Technology Survey* 2025 da JLL, realizada com mais de 1.500 executivos em 16 mercados, 92% das empresas ocupantes de imóveis já conduzem projetos-piloto de IA, mas apenas 5% atingiram todos os objetivos propostos, sendo a qualidade dos dados e a infraestrutura tecnológica as principais barreiras apontadas (JLL, 2025) [<sup>9</sup>](#r9). A segunda é a **descarbonização e a pressão por critérios ESG**: o setor de edificações e construção responde por 32% do consumo global de energia e 34% das emissões globais de CO₂ (UNEP, 2025) [<sup>10</sup>](#r10), o que leva clientes e investidores a exigirem medição contínua de consumo e comprovação de metas ambientais e de certificações como o LEED, a partir de indicadores como o EUI (*Energy Use Intensity*) e o WUI (*Water Use Intensity*) (INTELI, 2026) [<sup>8</sup>](#r8). A terceira é a **transição da manutenção preventiva para a preditiva e a especialização dos serviços**, com os grandes *players* ampliando a oferta para nichos de alta criticidade operacional, como *data centers* e engenharia (CBRE, 2026) [<sup>4</sup>](#r4) e (COLLIERS, 2026) [<sup>6</sup>](#r6). Essas tendências convergem para a proposta deste projeto, que busca gerar dados confiáveis de operação e consumo para apoiar a JLL na gestão preditiva e no atendimento às exigências de sustentabilidade de seus clientes.

#### 3.1.1.1. Análise das 5 Forças de Porter

&nbsp;&nbsp;&nbsp;&nbsp;Para entender o ambiente competitivo em que a JLL está inserida, a equipe aplicou o modelo das Cinco Forças de Porter. Segundo Porter (2008) [<sup>11</sup>](#r11), a rentabilidade de um setor não depende apenas da disputa entre concorrentes diretos, mas também do poder de barganha de clientes e fornecedores, da ameaça de novos entrantes e da ameaça de produtos ou serviços substitutos. A análise a seguir considera o segmento de gestão integrada de *facilities* para clientes corporativos, no qual a JLL atua com sua operação de *Workplace Management*, e classifica a intensidade de cada força como baixa, média ou alta. Além de dados públicos do setor, a análise usa informações compartilhadas pela própria JLL em reunião com a equipe do projeto. Para cada força, também é indicado como a plataforma IoT proposta pode ajudar a JLL a se posicionar. A Figura 1 resume a análise.

<div align="center">
<sub>Figura 1 – Análise das 5 Forças de Porter da JLL</sub><br>
<img src="../assets/negocios/5-forcas-porter.png" width="100%"><br>
<sup>Fonte: elaborado pelos autores (2026).</sup>
</div>

&nbsp;&nbsp;&nbsp;&nbsp;De forma geral, a JLL atua em um setor com rivalidade alta e clientes com grande poder de negociação, no qual poucas empresas disputam os mesmos contratos e o custo final para o cliente pesa muito na decisão. A escala da JLL, as barreiras de entrada e o custo de internalizar a gestão predial protegem sua posição, mas a dependência de parceiros de tecnologia e o surgimento de novas empresas focadas nos dados dos edifícios são pontos de atenção. Por isso, ter uma plataforma própria de monitoramento é uma forma de a JLL responder a várias dessas forças ao mesmo tempo.

&nbsp;&nbsp;&nbsp;&nbsp;**Rivalidade entre concorrentes (alta).** A JLL disputa os mesmos clientes corporativos com poucas empresas globais, como CBRE, Cushman & Wakefield e Colliers, que oferecem serviços muito parecidos. Por isso, na hora de fechar ou renovar um contrato, o preço e o custo final para o cliente pesam bastante. É nesse ponto que a JLL se destaca: com a escala da sua operação e a preferência por trabalhar com startups parceiras, que cobram menos do que os grandes fabricantes, ela consegue oferecer soluções com um custo menor para o cliente. Além disso, os próprios contratos exigem que a JLL apresente pelo menos uma iniciativa de inovação aos clientes, o que leva a disputa também para o campo da tecnologia. Uma plataforma própria reforça essa vantagem, porque permite levar o monitoramento a clientes grandes e pequenos com um custo mais acessível e mostrar, com dados, a economia gerada.

&nbsp;&nbsp;&nbsp;&nbsp;**Ameaça de novos entrantes (média).** Entrar no mercado de gestão integrada de grandes portfólios corporativos é difícil. É preciso ter escala, presença em várias regiões, equipes técnicas numerosas, histórico de atendimento e relacionamento de longo prazo com os clientes. A JLL, por exemplo, gerencia 264 mil *sites* com 53 mil profissionais de *facilities* (INTELI, 2026) [<sup>8</sup>](#r8). Essas barreiras protegem a empresa de novos concorrentes que queiram oferecer o mesmo pacote completo de serviços. O risco maior vem de empresas de tecnologia que entram por partes específicas da operação, como monitoramento de consumo, automação e manutenção preditiva. Essas empresas não substituem a JLL na gestão completa dos edifícios, mas podem capturar parte do valor gerado pelos dados de operação. Ter uma solução própria de monitoramento reduz esse espaço e mantém com a JLL o controle sobre as informações dos clientes.

&nbsp;&nbsp;&nbsp;&nbsp;**Poder de barganha dos fornecedores (médio).** De um lado, a JLL tem muitas opções de mão de obra técnica e de empresas subcontratadas de manutenção, limpeza e serviços prediais, o que limita o poder desses fornecedores. De outro, ela depende de parceiros de tecnologia para oferecer o monitoramento IoT aos clientes (INTELI, 2026) [<sup>8</sup>](#r8). Para manter o custo baixo, a JLL dá preferência a startups, já que revender equipamentos de grandes fabricantes, como a Schneider Electric, pode sair duas ou três vezes mais caro para o cliente depois de somadas as taxas e a margem da operação. A empresa mantém uma base de startups parceiras e troca de fornecedor quando um deles deixa de atender ao que o cliente precisa, o que reduz o poder de cada parceiro. Mesmo assim, essa relação tem riscos: uma startup que cresceu atendendo clientes da JLL passou a cobrar, na renovação do contrato, um valor que já não compensava, e alguns parceiros não liberam acesso aos dados por API, o que impede cruzar essas informações com outros sistemas, como o controle de acesso. Por ser própria e modular, a plataforma deste projeto diminui essa dependência e evita que a JLL fique presa a um fornecedor no futuro.

&nbsp;&nbsp;&nbsp;&nbsp;**Poder de barganha dos clientes (alto).** Os clientes da JLL são grandes empresas que contratam a gestão de vários imóveis ao mesmo tempo. Como os contratos são longos e de alto valor, esses clientes negociam preço, exigem acordos de nível de serviço (SLAs) e metas de desempenho e comparam fornecedores com facilidade. Há casos em que o mesmo cliente divide seu portfólio entre duas prestadoras, cada uma responsável por uma região do país, e avalia uma em relação à outra. O que mais pesa para eles é o risco de parar a operação: uma falha no ar-condicionado de um galpão logístico ou de um *data center*, por exemplo, pode interromper o trabalho e gerar prejuízo em pouco tempo. Clientes e investidores também cobram redução de custos e comprovação de metas ambientais, como as exigidas pela certificação LEED (INTELI, 2026) [<sup>8</sup>](#r8). Por outro lado, trocar de prestador envolve custos e riscos de transição, o que dá alguma estabilidade aos contratos em andamento. Nesse cenário, mostrar com dados a economia gerada e as falhas evitadas fortalece a JLL na hora de negociar e de renovar contratos.

&nbsp;&nbsp;&nbsp;&nbsp;**Ameaça de produtos substitutos (média).** O principal substituto dos serviços da JLL é o próprio cliente cuidar da gestão de seus prédios com uma equipe interna (*in-house*) ou contratar cada serviço diretamente com fornecedores especializados, sem uma gestora integrada. O cliente também pode comprar sistemas de automação e monitoramento predial direto dos fabricantes ou de startups e, quando uma adequação do prédio, como a reforma de quadros elétricos, não entra na proposta, contratar uma construtora por conta própria. Ainda assim, internalizar a gestão exige formar equipes especializadas, administrar vários fornecedores e montar relatórios de consumo e de sustentabilidade, algo caro e difícil de fazer sem a escala da JLL. A solução proposta reforça esse diferencial ao reunir manutenção, consumo de água e energia e indicadores de sustentabilidade em um só lugar, entregando ao cliente algo que seria caro e trabalhoso de construir internamente.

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

### 3.1.5. Matriz de Riscos 	

&ensp; A Matriz de Riscos da Plataforma IoT para Gestão de Facilities tem como objetivo identificar e avaliar ameaças e oportunidades que possam influenciar o desenvolvimento do protótipo acadêmico realizado pelo Inteli em parceria com a JLL.

&ensp; A elaboração da matriz considera as diretrizes da ISO 31000:2018, que apresenta princípios e orientações para identificação, análise, avaliação e tratamento de riscos, bem como as boas práticas de gerenciamento de riscos em projetos apresentadas pelo Project Management Institute (ISO, 2018; PMI, 2024)[<sup>1</sup>](#r1) [<sup>2</sup>](#r2).

&ensp; Foram considerados riscos relacionados à qualidade dos dados, integração dos sistemas, segurança da informação, infraestrutura tecnológica, organização da equipe e cumprimento dos prazos. Também foram identificadas oportunidades relacionadas à eficiência operacional, sustentabilidade, validação da solução e colaboração entre os integrantes.

&ensp; Os riscos foram classificados conforme sua probabilidade de ocorrência, utilizando os níveis de 10% (muito baixa), 30% (baixa), 50% (moderada), 70% (alta) e 90% (muito alta), e seu impacto, dividido em muito baixo, baixo, moderado, alto e muito alto. As classificações representam estimativas iniciais baseadas nas características do projeto e deverão ser revisadas conforme o andamento das sprints.

<div align="center">
<p>Figura X – Matriz de Risco.</p>
<img src="../assets/matriz_de_risco.png">
<p>Fonte: Material produzido pelos autores (2026).</p>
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

**Descrição:** Configurações inadequadas de autenticação, armazenamento de tokens JWT ou permissões do Supabase podem permitir acessos não autorizados às informações operacionais fornecidas pela JLL. Caso essas informações estejam associadas a pessoas identificadas ou identificáveis, também deverão ser observadas as medidas de segurança previstas no artigo 46 da LGPD (BRASIL, 2018)[<sup>3</sup>](#r3).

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

&ensp; O acompanhamento dos riscos será realizado ao longo das sprints, considerando a evolução das funcionalidades, o cumprimento dos prazos e as devolutivas recebidas da JLL.

&ensp; Durante os alinhamentos da equipe, os riscos identificados poderão ser reavaliados quanto à probabilidade e ao impacto, permitindo atualizar suas classificações e definir novas ações quando necessário.

&ensp; Os riscos relacionados à integração dos sistemas, à qualidade dos dados, à segurança da informação e ao cumprimento dos prazos terão atenção especial, devido à sua influência direta na entrega e na qualidade do MVP.

&ensp; O monitoramento também permitirá identificar novas oportunidades e acompanhar os resultados das medidas adotadas, contribuindo para uma gestão preventiva durante o desenvolvimento do projeto.

### 3.1.6. Política de Privacidade de acordo com a LGPD 	

&ensp; A Política de Privacidade da Plataforma IoT para Gestão de Facilities apresenta as diretrizes de utilização e proteção dos dados empregados no protótipo acadêmico desenvolvido pelo Inteli em parceria com a JLL. O documento considera os princípios de finalidade, necessidade, transparência e segurança estabelecidos pela Lei Geral de Proteção de Dados Pessoais (LGPD), Lei nº 13.709/2018 (BRASIL, 2018) [<sup>1</sup>](#r1).

#### 3.1.6.1 Informações gerais sobre a empresa / organização

&ensp; A Plataforma IoT para Gestão de Facilities é um protótipo acadêmico desenvolvido por estudantes do Inteli em parceria com a JLL. A solução tem como objetivo monitorar equipamentos e o consumo de recursos prediais, disponibilizando informações para técnicos e gestores por meio de uma aplicação web responsiva.

#### 3.1.6.2 Informações sobre o tratamento de dados

&ensp; O projeto utilizará dados reais de sensores fornecidos pela JLL para desenvolver e testar as funcionalidades de monitoramento. Os usuários do protótipo serão fictícios, evitando a coleta intencional de dados pessoais reais. Caso os dados operacionais permitam identificar pessoas, seu tratamento deverá observar as disposições da LGPD (BRASIL, 2018) [<sup>1</sup>](#r1).

#### 3.1.6.3 Quais são os dados coletados

&ensp; Serão utilizados dados de sensores, como temperatura, vibração, corrente elétrica e consumo de água e energia. Para autenticação, serão criadas duas contas fictícias, correspondentes aos perfis Técnico e Gestor, com e-mail e senha.

#### 3.1.6.4 Onde os dados são coletados

&ensp; Os dados operacionais serão fornecidos pela JLL, a partir de seus sensores e sistemas de monitoramento. As informações dos usuários fictícios serão cadastradas pela equipe de desenvolvimento para realização dos testes.

#### 3.1.6.5 Para quais finalidades os dados serão utilizadas

&ensp; Os dados serão utilizados para monitorar equipamentos, analisar consumo de recursos, identificar anomalias, gerar alertas e apresentar indicadores nos dashboards. Também serão utilizados para validar as funcionalidades do protótipo acadêmico, respeitando o princípio da finalidade previsto na LGPD (BRASIL, 2018, art. 6º) [<sup>1</sup>](#r1).

#### 3.1.6.6 Onde os dados ficam armazenados 

&ensp; Os dados da aplicação serão armazenados no Supabase, enquanto a plataforma web será hospedada na Vercel. O acesso às informações deverá ser restrito aos usuários e responsáveis autorizados, conforme as permissões estabelecidas no sistema.

#### 3.1.6.7 Qual o período de armazenamento dos dados (retenção)

&ensp; Os dados serão mantidos durante o período necessário ao desenvolvimento e à validação do protótipo. Após a conclusão do projeto, sua exclusão ou devolução seguirá as orientações estabelecidas com a JLL. O prazo específico ainda será definido, considerando as disposições dos artigos 15 e 16 da LGPD (BRASIL, 2018) [<sup>1</sup>](#r1).

#### 3.1.6.8 Uso de cookies e/ou tecnologias semelhantes

&ensp; A plataforma utilizará cookies para autenticação. Após o login com e-mail e senha, o token JWT será armazenado em um cookie com atributo HttpOnly, que impede sua leitura direta por scripts executados no navegador. Não está prevista a utilização de cookies para publicidade ou rastreamento comercial. [<sup>2</sup>](#r2)

#### 3.1.6.9 Com quem esses dados são compartilhados (parceiros, fornecedores, subcontratados)

&ensp; Os dados serão utilizados pela equipe acadêmica responsável pelo desenvolvimento e pela JLL, conforme as autorizações do projeto. O Supabase e a Vercel serão utilizados como fornecedores de infraestrutura tecnológica. Não está previsto o compartilhamento público dos dados operacionais reais.

&ensp; Os dados operacionais fornecidos pela JLL serão utilizados exclusivamente para as finalidades acadêmicas autorizadas. O acesso aos arquivos e códigos que contenham informações restritas deverá ser limitado aos integrantes autorizados do projeto, não sendo permitida sua divulgação pública sem autorização da empresa parceira.

#### 3.1.6.10 Informações sobre medidas de segurança adotadas pela empresa

&ensp; A plataforma utilizará autenticação por e-mail e senha, com tokens JWT armazenados em cookies HttpOnly, além de controle de acesso conforme os perfis Técnico e Gestor. Os dados serão armazenados no Supabase, enquanto a aplicação será hospedada na Vercel.

Como medidas complementares, deverão ser adotadas a proteção das credenciais, a utilização de conexões HTTPS, a restrição de acesso ao banco de dados e o controle de permissões dos usuários. Essas práticas estão relacionadas às medidas de segurança previstas no artigo 46 da LGPD (BRASIL, 2018)[<sup>1</sup>](#r1).

#### 3.1.6.11 Orientações sobre como a empresa/organização atende aos direitos dos usuários

&ensp; Como o protótipo utilizará contas fictícias, não está prevista a coleta intencional de dados pessoais reais de usuários. Entretanto, caso sejam identificados dados pessoais durante os testes, deverão ser respeitados os direitos de acesso, correção e eliminação, quando aplicáveis, conforme o artigo 18 da LGPD (BRASIL, 2018) [<sup>1</sup>](#r1).

#### 3.1.6.12 Informações sobre como o titular de dados pode solicitar e exercer os seus direitos

&ensp; Caso sejam identificados dados pessoais reais no projeto, eventuais solicitações dos titulares deverão ser encaminhadas aos responsáveis institucionais e à organização responsável pelo tratamento, para análise e atendimento conforme a LGPD [<sup>1</sup>](#r1).

#### 3.1.6.13 Informações de contato do Data Protection Officer (DPO) ou encarregado de proteção de dados da organização

&ensp; Por se tratar de um protótipo acadêmico, não foi definido um encarregado de proteção de dados específico para o projeto. Entretanto, a equipe poderá indicar um representante para receber dúvidas relacionadas à utilização e à proteção dos dados durante o desenvolvimento.

&ensp; Responsável pelo contato acadêmico: Nathiele Laisa de Mello Gonçalves

&ensp; E-mail institucional: nathiele.goncalves@sou.inteli.edu.br

&ensp; A indicação desse representante não caracteriza sua nomeação formal como encarregado de proteção de dados nos termos da LGPD. Caso sejam identificados dados pessoais reais, as solicitações deverão ser encaminhadas à organização responsável pelo tratamento.

&ensp; Esta Política de Privacidade poderá ser atualizada ao longo do desenvolvimento do protótipo, especialmente caso ocorram alterações nas funcionalidades, nos dados utilizados, nas tecnologias de armazenamento ou nas medidas de segurança adotadas. As atualizações serão registradas na documentação do projeto.


### 3.1.7. Bill of Material (BOM) (sprint 1)
_BOM (Bill of Material) pode ser definido como uma lista completa de materiais, que detalha todos os itens necessários para construir, fabricar ou reparar um produto. Deve-se preencher o template fornecido.




## 3.2. Domínio de Fundamentos de Experiência de Usuário 

### 3.2.1. Personas (sprint 1)	

Uma persona é uma representação fictícia, porém realista, de um usuário típico ou de um público-alvo da solução [1]. Ela condensa, em um único personagem, os objetivos, as necessidades, os comportamentos e as dificuldades de um grupo de usuários, derivados de informações reais sobre esse público [2]. A personificação é deliberada, já que equipes de projeto se lembram de um indivíduo concreto com mais facilidade do que de estatísticas ou de descrições genéricas de perfil, e isso as ajuda a resistir à tentação de projetar para todos ao mesmo tempo [1].

No contexto deste projeto, as personas cumprem três funções. A primeira é criar um vocabulário comum entre a equipe de desenvolvimento e a JLL, de modo que o nome de uma persona sintetize um conjunto de necessidades, contextos de uso e critérios de decisão. A segunda é orientar a priorização dos requisitos funcionais e das regras de negócio (seções 3.3.1 e 3.3.2), mostrando qual público é atendido por cada funcionalidade e com qual nível de detalhe a informação precisa chegar a ele. A terceira é sustentar a rastreabilidade entre persona, requisito, regra de negócio e evidência de teste, registrada na Matriz de Rastreabilidade (seção 3.3.4).

A plataforma IoT de gestão predial atende públicos com responsabilidades, rotinas e horizontes de decisão distintos dentro da operação de *facilities*. Por isso, foram definidas três personas principais, organizadas do nível estratégico ao operacional:

1. **Consultor de Sustentabilidade:** responde pela agenda ESG do portfólio. Analisa indicadores de intensidade de consumo de energia e água normalizados por área e por ocupante, compara o desempenho entre edifícios (*benchmarking*) e usa séries históricas exportadas para elaborar relatórios, apoiar metas de descarbonização e subsidiar certificações como o LEED.
2. **Coordenador de *Facilities*:** faz a ponte entre a gestão e o campo. Monitora o estado dos ativos críticos e o consumo de utilidades no dia a dia, prioriza alertas, planeja manutenções e distribui as demandas entre as equipes técnicas.
3. **Técnico de Manutenção:** atua diretamente nos equipamentos (HVAC, *chillers*, bombas e quadros elétricos). Recebe os alertas de anomalia, executa as intervenções em campo e registra o diagnóstico e as ações realizadas, muitas vezes em deslocamento e por meio de dispositivos móveis.

Cada persona apresentada a seguir reúne apenas os atributos que influenciam decisões de projeto: contexto profissional, objetivos, tarefas recorrentes, dores e necessidades em relação à solução, além de uma citação representativa. Detalhes sem efeito sobre o produto foram omitidos de propósito [1]. As personas também não substituem testes com usuários reais. Elas apoiam a tomada de decisão até que essas validações aconteçam.

As personas deste projeto são protopersonas, também chamadas de personas *lightweight*. Esse tipo de persona registra o conhecimento disponível e as melhores inferências da equipe sobre o público-alvo, sem pesquisa direta com usuários [3]. Como não foi possível entrevistar ou observar profissionais da JLL que ocupam esses papéis, a equipe fez uma pesquisa aprofundada para reduzir a parte especulativa. Foram consultados o material e as informações fornecidos pela parceira, descrições de cargos e atribuições do mercado de *facilities management*, normas e práticas de manutenção de sistemas prediais e conteúdos públicos sobre a rotina desses profissionais. A partir disso, a equipe deduziu objetivos, tarefas, dores e necessidades plausíveis para cada perfil.

Para que essas inferências partam de referências reconhecidas, e não apenas da percepção da equipe, a construção das personas se apoia em dois frameworks. O primeiro é o O*NET OnLine, base de dados ocupacional mantida pelo Departamento do Trabalho dos Estados Unidos. Ela descreve mais de mil ocupações em termos de tarefas, habilidades, conhecimentos, atividades, contexto de trabalho e tecnologias utilizadas [4]. A equipe usa essa base para levantar as tarefas recorrentes e as condições de trabalho de cada persona a partir das ocupações mais próximas: *First-Line Supervisors of Mechanics, Installers, and Repairers* (49-1011.00) [5] para o Coordenador de *Facilities*, *Heating, Air Conditioning, and Refrigeration Mechanics and Installers* (49-9021.00) [6] e *Maintenance and Repair Workers, General* (49-9071.00) [7] para o Técnico de Manutenção e *Sustainability Specialists* (13-1199.05) [8] para o Consultor de Sustentabilidade. Como a base descreve o mercado norte-americano, as informações são adaptadas ao contexto da operação da JLL no Brasil.

O segundo é o DigComp 3.0, quinta edição do Quadro Europeu de Competência Digital, publicada pelo Centro Comum de Investigação (JRC) da Comissão Europeia. O quadro organiza a competência digital em 21 competências distribuídas em cinco áreas: busca, avaliação e gestão de informação; comunicação e colaboração; criação de conteúdo; segurança, bem-estar e uso responsável; e identificação e resolução de problemas. Cada competência é descrita em quatro níveis de proficiência (básico, intermediário, avançado e altamente avançado), definidos pela demanda cognitiva, pela complexidade da tarefa e pelo grau de autonomia [9]. A equipe usa o DigComp para estimar o nível de competência digital de cada persona. Essa estimativa orienta decisões de interface, como o grau de complexidade aceitável em cada tela, a quantidade de informação exibida e o canal mais adequado para cada público, por exemplo a fila de trabalho móvel do técnico em campo ou os *dashboards* e a exportação de dados usados pelo consultor.

Essa abordagem tem uma limitação que precisa ficar explícita. Protopersonas não validadas podem conter imprecisões e reforçar suposições equivocadas da própria equipe [3]. Por isso, as características descritas a seguir devem ser lidas como hipóteses de trabalho, e não como fatos comprovados. Ainda assim, elas tornam explícitas as premissas que orientam o projeto, o que dá à equipe uma direção comum e uma lista clara do que precisa ser validado.

Por fim, as personas são tratadas como documentos vivos. Elas representam dados, e dados mudam, de modo que um artefato rígido ou difícil de atualizar tende a ficar desatualizado e a cair em desuso [10]. As personas serão revisadas ao longo das próximas sprints sempre que houver contato com usuários reais, *feedback* da JLL, testes de usabilidade ou uso do protótipo que confirme, ajuste ou descarte alguma das hipóteses.

#### Referências da seção

[1] DYKES, Taylor. **Personas make users memorable**. Fremont: Nielsen Norman Group, 3 out. 2025. Disponível em: https://www.nngroup.com/articles/persona/. Acesso em: 19 out. 2026.

[2] FLAHERTY, Kim. **Personas 101**. Fremont: Nielsen Norman Group, 18 mar. 2024. 1 vídeo (4 min). Disponível em: https://www.nngroup.com/videos/personas-101/. Acesso em: 19 out. 2026.

[3] LAUBHEIMER, Page. **3 persona types**: lightweight, qualitative, and statistical. Fremont: Nielsen Norman Group, 21 jun. 2020. Disponível em: https://www.nngroup.com/articles/persona-types/. Acesso em: 19 out. 2026.

[4] ESTADOS UNIDOS. Department of Labor. Employment and Training Administration. **O*NET OnLine**. Washington, DC, 2026. Disponível em: https://www.onetonline.org/. Acesso em: 20 out. 2026.

[5] ESTADOS UNIDOS. Department of Labor. Employment and Training Administration. **49-1011.00 - First-Line Supervisors of Mechanics, Installers, and Repairers**. In: O*NET OnLine. Washington, DC, 2026. Disponível em: https://www.onetonline.org/link/summary/49-1011.00. Acesso em: 20 out. 2026.

[6] ESTADOS UNIDOS. Department of Labor. Employment and Training Administration. **49-9021.00 - Heating, Air Conditioning, and Refrigeration Mechanics and Installers**. In: O*NET OnLine. Washington, DC, 2026. Disponível em: https://www.onetonline.org/link/summary/49-9021.00. Acesso em: 20 out. 2026.

[7] ESTADOS UNIDOS. Department of Labor. Employment and Training Administration. **49-9071.00 - Maintenance and Repair Workers, General**. In: O*NET OnLine. Washington, DC, 2026. Disponível em: https://www.onetonline.org/link/summary/49-9071.00. Acesso em: 20 out. 2026.

[8] ESTADOS UNIDOS. Department of Labor. Employment and Training Administration. **13-1199.05 - Sustainability Specialists**. In: O*NET OnLine. Washington, DC, 2026. Disponível em: https://www.onetonline.org/link/summary/13-1199.05. Acesso em: 20 out. 2026.

[9] EUROPEAN COMMISSION. Joint Research Centre. **DigComp 3.0**. Brussels: European Commission, [2025]. Disponível em: https://joint-research-centre.ec.europa.eu/scientific-activities/key-competences-lifelong-learning/digital-competence-framework-digcomp/digcomp-30_en. Acesso em: 20 out. 2026.

[10] BROWN, Maddie. **Personas are living documents**: design them to evolve. Fremont: Nielsen Norman Group, 7 ago. 2024. 1 vídeo (3 min). Disponível em: https://www.nngroup.com/videos/personas-are-living-documents/. Acesso em: 19 out. 2026.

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
| **RF04** | **Coleta Não Invasiva de Leituras Operacionais e Utilities** | O sistema deve coletar periodicamente, por meio de sensoriamento estritamente não invasivo em campo, grandezas operacionais de maquinários críticos e consumos de utilidades, contemplando: temperatura de superfície/carcaça (°C), corrente elétrica eficaz/RMS (A), vibração mecânica (aceleração em g ou velocidade RMS em mm/s), vazão instantânea de água (m³/h ou L/min), volume acumulado de água (m³) e consumo acumulado de energia elétrica ativa (kWh). | Sensores / Dispositivo IoT (Hardware de Campo) | Sinais analógicos ou digitais gerados por transdutores compatíveis (transformadores de corrente split-core, sensores térmicos de contato, acelerômetros, medidores de pulso volumétrico e medidores elétricos de energia) e relógio do microcontrolador. | Estrutura interna contendo identificador do sensor (`sensor_id`), tipo da grandeza física (`tipo_medicao`), valor quantificado (`valor`), unidade padronizada (`unidade`), horário da captura (`timestamp_coleta`) e indicador de falha (`status`). | O sensoriamento adquire cada grandeza com transdutor compatível sem abertura estrutural ou perfuração invasiva que viole garantias de fábrica de chillers, bombas ou quadros elétricos; leituras com valores elétricos fora da escala ou falha de transdutor (como nulos/NaN) não são descartadas pelo firmware, sendo transmitidas com indicação de falha (`status = 'STATUS_SENSOR_FAULT'`) para isolamento pelo backend (RF06); o ciclo nominal de amostragem opera no intervalo preliminar de 30 segundos (parametrizável conforme o tipo de ativo). | Alta (MVP) | `RN03` |
| **RF05** | **Formatação, Publicação e Ingestão de Telemetria MQTT** | O dispositivo IoT deve empacotar os registros de telemetria coletados em mensagens leves no formato JSON e publicá-las em tópicos no broker MQTT, cabendo à plataforma central subscrever os tópicos correspondentes, decodificar a mensagem, extrair os metadados de identificação e persistir os registros para processamento. | Dispositivo IoT (Publicador MQTT) / Plataforma Central (Assinante MQTT) | Dados estruturados no dispositivo contendo identificador do dispositivo (`device_id`), identificador do sensor (`sensor_id`), carimbo de data/hora de coleta (`timestamp_coleta`), vetor de medições com tipo, valor numérico e unidade, e código de diagnóstico de integridade do hardware (`status`). | Mensagem publicada no broker MQTT e registros decodificados persistidos na camada de armazenamento da plataforma. | A mensagem transmitida pelo dispositivo contém payload JSON válido com todos os campos obrigatórios (`device_id`, `sensor_id`, `timestamp_coleta`, `tipo_medicao`, `valor`, `unidade`, `status`); a plataforma central decodifica a mensagem recebida e persiste os dados associados à origem; a adoção de QoS 1 com PUBACK, a estrutura de tópicos `jll/{propriedade}/{ativo}/telemetria` e a base de séries temporais constituem escolhas arquiteturais preliminares do projeto para o MVP, pendentes de homologação final de infraestrutura. | Alta (MVP) | `RN07`, `RN08` |
| **RF06** | **Validação de Dados e Isolamento de Falhas de Sensoriamento** | O sistema deve validar sintática e semanticamente todas as telemetrias recebidas na ingestão, diferenciando leituras fisicamente impossíveis ou corrompidas (falha de hardware/sensor) de leituras atípicas que representem anomalias operacionais reais, atribuindo a flag `STATUS_SENSOR_FAULT` aos dados impossíveis, mantendo o registro bruto para auditoria e excluindo-os dos cálculos de consumo e benchmarking. | Pipeline de Validação de Dados (Backend) | Pacotes brutos de telemetria ingeridos e tabela de limites físicos absolutos de sensoriamento (e.g. temperatura entre -20°C e 150°C, corrente RMS dentro da capacidade nominal do sensor). | Registros válidos liberados para o pipeline analítico; registros com falha física marcados com `STATUS_SENSOR_FAULT`, armazenados em log de auditoria técnica e excluídos dos totalizadores de consumo. | O validador intercepta valores fisicamente impossíveis, pacotes já recebidos com indicação de falha do firmware ou leituras ausentes/desconexões, gravando o registro bruto com a flag `STATUS_SENSOR_FAULT` em log de falhas de hardware; consultas e rotinas de cálculo de médias, consumo acumulado e indicadores ESG excluem os registros com essa flag, sem descartar a linha bruta necessária para auditoria; leituras atípicas porém fisicamente plausíveis (e.g., sobrecorrente de pico) não recebem a flag de falha de sensor e são encaminhadas para avaliação de anomalia operacional. | Alta (MVP) | `RN08` |
| **RF07** | **Monitoramento em Tempo Real do Estado de Ativos Críticos** | O sistema deve monitorar e apresentar o estado operacional dos ativos prediais (com prioridade para equipamentos críticos Tier 1 como HVAC, chillers e bombas) e a conectividade dos dispositivos de campo, categorizando a condição do equipamento nos estados `Normal`, `Atenção`, `Crítico` ou `Desconectado`, com base em regras de transição explícitas. | Módulo de Monitoramento / Equipe Técnica e Gestores | Telemetrias validadas recebidas dos sensores, limiares operacionais cadastrados do ativo e timestamp da última mensagem de telemetria transmitida (*heartbeat*). | Indicador visual de estado do ativo atualizado na interface (`Normal`, `Atenção`, `Crítico` ou `Desconectado`) acompanhado da data/hora da última comunicação. | O sistema avalia as regras de transição de estado: transita para `Normal` quando todos os parâmetros monitorados estão dentro da faixa nominal; transita para `Atenção` quando qualquer parâmetro atinge o limiar de atenção do RF08; transita para `Crítico` quando parâmetros atingem o limiar crítico do RF08; transita para `Desconectado` quando o tempo decorrido desde a última transmissão ultrapassa o limiar de tolerância configurado (parâmetro preliminar de 3 ciclos nominais sem telemetria); a interface reflete a nova condição de estado assim que processada pelo backend. | Alta (MVP) | `RN03`, `RN07` |
| **RF08** | **Detecção de Anomalias Operacionais e Geração de Alertas** | O sistema deve avaliar continuamente as telemetrias válidas recebidas frente aos parâmetros operacionais cadastrados para cada ativo, detectando violações de limiares de segurança, gerando eventos de alerta com nível de severidade e notificando os usuários conforme seus papéis (fila de trabalho móvel para técnicos e painel gerencial para gestores). | Motor de Regras e Alertas (Backend) / Técnicos e Gestores | Telemetrias operacionais aprovadas pelo validador e limiares de severidade cadastrados para o ativo. | Evento de alerta gerado com identificador único, ativo associado, grandeza violada, valor medido, nível de severidade e notificação visual direcionada na interface. | A identificação de parâmetro fora dos limites nominais gera um registro de alerta no banco de dados e adiciona a notificação visual na lista de ocorrências do usuário; os limiares de referência adotados no kickoff para HVAC (+10% para atenção, +15% ou temperatura > 85°C para crítico) constituem parâmetros preliminares de calibração que devem ser parametrizáveis por tipo de equipamento; alertas classificados como críticos são apresentados com destaque visual imediato para a equipe técnica de campo. | Alta (MVP) | `RN01`, `RN02`, `RN03` |
| **RF09** | **Emissão de Ficha Técnica Padronizada e Histórico de Eventos** | O sistema deve permitir a consulta ao histórico de anomalias e eventos operacionais por meio de filtros e disponibilizar a geração de uma ficha técnica padronizada em formato para impressão/PDF ao selecionar um alerta, contendo dados do ativo, localização, leitura anômala causadora e formulário para registro manual de atendimento pela equipe de manutenção, sem criar workflow autônomo de ordens de serviço. | Módulo Operacional / Técnico de Manutenção ou Gestor | Parâmetros de busca (intervalo de datas, ativo, severidade) ou seleção de um alerta específico. | Tabela paginada com registros históricos de ocorrências ou documento formatado (layout para impressão/PDF) contendo os dados do ativo, localização predial (edifício, bloco, andar), valor medido no disparo, data/hora da ocorrência e campos para anotação da intervenção física. | O histórico retorna os eventos filtrados correspondentes aos critérios de busca; a geração da ficha padronizada renderiza todos os campos de identificação do evento e do equipamento sem acionar chamadas a sistemas externos de ordens de serviço ou criar concorrência com o sistema corporativo legado de chamados da JLL, atendendo integralmente à restrição de negócio da `RN02`. | Média (MVP) | `RN02` |
| **RF10** | **Consolidação Diária de Consumos e Desempenho em D-1** | O sistema deve executar rotina automática de consolidação diária agregando os volumes de consumo de água (m³), o consumo de energia elétrica (kWh) e as horas de operação dos ativos por setor e propriedade, referenciada ao fuso horário oficial de Brasília (BRT, UTC-3), tratando dados que cheguem com atraso e prevenindo duplicidades em reprocessamentos. | Serviço Agendador de Consolidação (Backend) | Amostras válidas de telemetria coletadas na janela compreendida entre as 00:00:00 e as 23:59:59 (BRT) do dia anterior (D-1). | Registros consolidados diários persistidos na base analítica por ativo, setor e edifício para disponibilização gerencial. | A rotina consolida os dados válidos do dia D-1 utilizando o fuso horário oficial (BRT); registros de telemetria que cheguem com atraso (decorrentes de descarregamento de buffer offline) são integrados aos totais diários correspondentes por recálculo completo do agregado do dia a partir dos dados brutos deduplicados, com sobrescrita do registro (upsert); o horário de execução às 00:00:00 BRT e a disponibilização dos relatórios às 06:00:00 BRT representam parâmetros preliminares de negócio da equipe, sujeitos a confirmação com as rotinas operacionais da JLL. | Alta (MVP) | `RN01` |
| **RF11** | **Dashboards Gerenciais e Representação Gráfica Temporal** | O sistema deve fornecer painéis de controle visuais (dashboards) em ambiente web apresentando gráficos de séries temporais de parâmetros operacionais (temperatura, corrente, vibração) e consumo de utilidades (água em m³ e energia em kWh), permitindo a seleção de ativos, grandezas e intervalos de tempo, e exibindo os eventos de anomalia sobrepostos à curva de consumo na mesma linha temporal quando houver dados suficientes. | Módulo de Dashboards (Frontend Web) / Gestor de Facilities | Seleção de propriedade, ativo, grandezas físicas e intervalo de datas desejado. | Gráficos interativos de séries temporais (linhas e barras) com eixos dimensionados, unidades de engenharia identificadas e marcadores visuais de ocorrências de anomalia mecânica sobre a linha do tempo de consumo. | O painel renderiza os dados históricos solicitados exibindo com precisão valor numérico, data/hora e unidade de medida em cada ponto da série temporal; quando existirem eventos de anomalia registrados no período, o gráfico apresenta marcadores visuais sobrepostos à curva de consumo para permitir análise comparativa pela equipe técnica, sem inferir causalidade definitiva de forma automatizada no escopo do MVP. | Alta (MVP) | `RN01`, `RN03`, `RN06` |
| **RF12** | **Indicadores ESG Normalizados e Benchmarking de Consumo** | O sistema deve calcular indicadores de intensidade de consumo energético e hídrico aplicando normalização por ocupante e por área construída, e disponibilizar funcionalidade de comparação básica de desempenho (*benchmarking*) entre propriedades do portfólio da JLL que compartilhem a mesma metodologia de apuração. | Módulo de Sustentabilidade / Consultor JLL e Gestor de Contratos | Consumo mensal consolidado de energia (kWh) e água (m³), total médio de colaboradores alocados e área construída útil ($m^2$) de cada edifício selecionado. | Indicadores de intensidade calculados (energético per capita em $\text{kWh/colaborador}$, energético por área em $\text{kWh/m}^2$, hídrico per capita em $\text{m}^3\text{/colaborador}$ e hídrico por área em $\text{m}^3\text{/m}^2$) e gráfico comparativo com classificação de eficiência entre propriedades com dados compatíveis. | O sistema calcula separadamente os indicadores per capita e por área conforme os critérios definidos na regra de negócio RN05; caso os dados de ocupação não estejam disponíveis para um edifício, o sistema omite o cálculo per capita e sinaliza explicitamente a ausência do dado, restringindo o benchmarking entre propriedades exclusivamente à métrica comum disponível (ou per capita, ou área), prevenindo rankings distorcidos ou incomparáveis. | Alta (MVP) | `RN05` |
| **RF13** | **Exportação de Séries Históricas e Telemetria em Formato .CSV** | O sistema deve permitir a exportação dos dados de medições de telemetria, indicadores consolidados de utilidades e histórico de anomalias em arquivos tabulares padronizados com extensão `.csv`, contendo metadados de identificação, cabeçalhos explicativos e codificação de caracteres padronizada para auditorias externas e análises em ferramentas de BI. | Usuário (Gestor / Consultor) / Módulo de Exportação | Seleção de propriedade, intervalo de datas, tipo de conjunto de dados a exportar (telemetria de ativos, consumo de utilidades ou histórico de alertas) e comando de exportação. | Arquivo tabular com extensão `.csv` em codificação UTF-8 e delimitador padronizado disponibilizado para download. | O arquivo gerado contém cabeçalho estruturado com colunas para identificador do ativo/dispositivo, data/hora em formato ISO 8601, grandeza, unidade de medida, valor numérico e rótulo de validação (`STATUS_NORMAL` ou `STATUS_SENSOR_FAULT`), sendo legível e interpretável sem truncamento de caracteres em softwares de planilha convencionais; a funcionalidade é parte integrante do escopo mínimo sustentado pelo TAPI da JLL. | Alta (MVP) | N/A (Funcionalidade sustentada diretamente pela especificação do MVP no documento TAPI da JLL) |

### 3.3.2. Regras de Negócio (sprint 1, refinar até sprint 5)

As regras de negócio a seguir estabelecem as diretrizes corporativas, políticas de governança, restrições operacionais e lógicas de cálculo da plataforma IoT desenvolvida para a **JLL (Jones Lang LaSalle)**. O levantamento foi estruturado a partir das sessões formais de alinhamento (*Kickoff*) e entrevistas com a liderança de engenharia e gestão de facilities da contratante, garantindo aderência estrita aos processos da empresa, aos contratos corporativos vigentes e às fronteiras de escopo do MVP.

---

#### 3.3.2.1. Matriz de Regras de Negócio da JLL

| ID | Regra de Negócio (Enunciado Normativo) | RF(s) Relacionado(s) | Condição de Aplicação | Entradas & Saídas | Restrições & Exceções de Negócio | Critério de Validação | Status de Homologação |
|:---:|---|:---:|---|---|---|---|:---:|
| **RN01** | **Política de Consolidação Temporal e Segregação Operacional da Informação:** O sistema DEVE segregar a disponibilização dos dados conforme a função operacional: para o atendimento técnico em campo, as informações operacionais e alertas acionáveis devem ser fornecidos em tempo real; para a gestão estratégica de contratos e facilities, os dados de desempenho, consumo e indicadores ESG devem ser consolidados em **D-1** (fechamento diário), assegurando bases históricas auditáveis e sem flutuações intradiárias transitórias. | `RF01`<br>`RF08`<br>`RF10`<br>`RF11` | Autenticação do usuário e rotinas de exibição/processamento de dados na plataforma. | **E:** Perfil do usuário (`Técnico de Campo` ou `Gestor de Facilities`), telemetrias em tempo real e base histórica agregada.<br>**S:** Fila de alertas em tempo real (visão de campo) ou relatórios/dashboards consolidados em D-1 (visão gestora). | Vedada a alteração retroativa de consolidações já fechadas sem registro de reprocessamento em log de auditoria. Diretriz de usabilidade: interfaces de campo devem priorizar visualização leve e acionável. | Verificação de permissões e conferência de que relatórios gerenciais utilizam exclusivamente a base fechada D-1. | **Homologada** |
| **RN02** | **Desacoplamento e Não Intervenção no Workflow Corporativo de Ordens de Serviço (OS):** Ao identificar anomalias ou violações de parâmetros operacionais, a plataforma DEVE gerar eventos de alerta e disponibilizar a emissão de ficha técnica padronizada para atendimento, sendo VEDADA a criação autônoma de workflow completo de OS no escopo da plataforma, de modo a prevenir conflito, redundância ou descontinuidade no sistema corporativo legado de chamados da JLL. | `RF08`<br>`RF09` | Detecção de anomalia ou ultrapassagem de limiares operacionais cadastrados. | **E:** Registro de anomalia (`asset_id`, grandeza violada, severidade, timestamp de disparo).<br>**S:** Notificação de alerta na plataforma e ficha técnica padronizada para impressão/PDF. | A integração automatizada via API com o ERP/sistema de chamados da JLL é tratada como evolução futura, fora do escopo do MVP. | Confirmação de que o ciclo do alerta gera notificação e ficha descritiva sem acionar criação de chamado em software externo. | **Homologada** |
| **RN03** | **Priorização Crítica de Sistemas HVAC / Climatização:** Equipamentos de ar-condicionado central, chillers e bombas de água gelada DEVEM ser classificados com nível de criticidade máxima (*Tier 1*). O monitoramento contínuo desses ativos tem prioridade operacional absoluta de processamento e resposta, tolerando desvios térmicos e mecânicos apenas dentro de faixas estritas de segurança para assegurar a continuidade de ambientes corporativos críticos. | `RF02`<br>`RF04`<br>`RF07`<br>`RF08`<br>`RF11` | Cadastro de equipamentos, processamento contínuo de regras de alerta e categorização de risco. | **E:** Tipo de ativo (`HVAC_CHILLER`, `BOMBA`), telemetrias operacionais (temperatura de carcaça, corrente RMS, vibração mecânica).<br>**S:** Classificação 'Tier 1' no catálogo de ativos, estado operacional atualizado e alertas prioritários. | Restrições de instalação física: o sensoriamento deve ser estritamente não invasivo (sensores de contato e split-core), sem desmontagem ou perfuração que viole garantias do maquinário. | Simulação de anomalia térmica em chiller gerando notificação crítica prioritária em tempo hábil para a equipe técnica. | **Homologada** |
| **RN04** | **Alinhamento à Periodicidade Contratual de Manutenção Preventiva:** O acompanhamento preditivo e o histórico de intervenções operacionais DEVEM sincronizar-se com os ciclos de manutenção preventiva padronizados adotados pela JLL: **trimestral (3 meses), semestral (6 meses) e anual (12 meses)**, emitindo avisos de antecedência para viabilizar o planejamento prévio de suprimentos e equipes. | *N/A (Backlog Futuro / Pós-MVP)* | Módulo de gestão de ativos, horímetros e acompanhamento de planos de manutenção. | **E:** Data da última preventiva realizada, horímetro acumulado do ativo e ciclo contratual cadastrado.<br>**S:** Contagem regressiva para a próxima intervenção e avisos preventivos programados. | **Restrição de escopo do MVP:** O cálculo automatizado de contagem regressiva por datas ou horímetros não foi contemplado no escopo funcional do MVP (Sprint 1), sendo mantida como regra de referência de governança para o backlog de sprints futuras. | Aferição documental de conformidade dos ciclos em caso de desenvolvimento de módulo preventivo futuro; no MVP, atua como especificação de governança contratual. | 📋 **Planejada (Backlog Futuro)** |
| **RN05** | **Normalização de Consumo por Ocupação e Área Útil (Benchmarking ESG):** As comparações de consumo de utilidades (energia em kWh e água em m³) entre diferentes edifícios corporativos DEVEM ser normalizadas pelo volume de colaboradores alocados (Índice Per Capita), neutralizando distorções provocadas pelo trabalho híbrido. Na indisponibilidade comprovada de contagem de ocupantes, admite-se provisoriamente a normalização por área útil ($m^2$), com sinalização mandatória de ressalva. | `RF12` | Geração de relatórios de sustentabilidade, auditorias ambientais (e.g. LEED) e rankings ESG. | **E:** Consumo total mensal medido (energia em kWh e água em m³), média de colaboradores alocados e área útil ($m^2$).<br>**S:** Indicadores per capita (kWh/colaborador e m³/colaborador), indicadores por área (kWh/m² e m³/m²) e benchmarking homogêneo. | Vedada a comparação direta de ranking entre edifícios avaliados sob bases métricas heterogêneas (per capita versus área útil). | Conferência dos cálculos dos indicadores e bloqueio de comparabilidade quando as bases métricas forem incompatíveis. | **Homologada** |
| **RN06** | **Correlação Temporal entre Degradação Eletromecânica e Desperdício de Utilidades:** O sistema DEVE evidenciar a relação temporal e quantitativa entre a ocorrência de anomalias em equipamentos e os desvios de consumo energético e hídrico. No escopo do MVP, a análise fundamenta-se na sobreposição temporal entre os eventos de falha e a curva física de consumo ($\Delta\text{kWh}$ e $\Delta\text{m}^3$), sem arbitrar valores monetários fictícios na ausência de tarifas contratuais homologadas. | `RF11` | Módulo analítico de correlação e relatórios consolidados de facilities. | **E:** Histórico de eventos de anomalia mecânica/térmica e séries temporais de consumo de utilidades.<br>**S:** Painel de correlação temporal demonstrando o desvio físico de consumo antes, durante e após a anomalia. | A estimativa financeira em Reais exige tarifas contratuais homologadas pela JLL; sem essas tarifas, o sistema expressa apenas o impacto físico ($\Delta\text{kWh}$, $\Delta\text{m}^3$). | Verificação no front-end da sobreposição correta dos marcadores de anomalia sobre a série temporal de consumo. | **Homologada** |
| **RN07** | **Continuidade Operacional e Preservação Cronológica sob Falhas de Conectividade:** A plataforma DEVE garantir resiliência e integridade na coleta de dados em ambientes prediais remotos ou de baixa cobertura de rede, exigindo que os dispositivos retenham as amostras localmente durante quedas de sinal e as retransmitam em estrita ordem cronológica após a recuperação da rede, sem perdas ou lacunas na série histórica. | `RF02`<br>`RF03`<br>`RF05`<br>`RF07` | Aquisição, enfileiramento e transmissão de telemetrias em ambientes prediais (subsolos, casas de máquinas). | **E:** Amostras de telemetria coletadas na ponta e sinal de status do enlace de rede.<br>**S:** Transmissão em tempo real sob rede disponível; retenção local autônoma sob falha e descarregamento sequencial ordenado na reconexão. | As especificações dos mecanismos eletrônicos de armazenamento local e protocolos de comunicação são detalhadas nos requisitos técnicos. | Simulação de interrupção de enlace em bancada por período controlado, comprovando retransmissão integral sem lacunas temporais. | **Homologada** |
| **RN08** | **Isolamento de Telemetrias Espúrias e Integridade da Base Analítica:** Leituras que apresentem valores fora dos limites físicos plausíveis ou corrompidas DEVEM receber imediatamente o rótulo `STATUS_SENSOR_FAULT`, ser registradas em log técnico de instrumentação e ser **excluídas compulsoriamente dos cálculos de médias prediais, totalizadores de consumo e benchmarking ESG**, preservando a integridade das auditorias. | `RF05`<br>`RF06` | Ingestão e validação sintático-semântica de telemetria no pipeline de backend. | **E:** Registros de telemetria recebidos e tabela de limites físicos absolutos de sensoriamento.<br>**S:** Registros válidos homologados; registros inválidos rotulados com `STATUS_SENSOR_FAULT` e descartados dos cálculos de utilidades. | O método definitivo de imputação ou interpolação estatística de dados ausentes permanece formalmente como pendência técnica pós-MVP. | Testes comprovando que registros marcados com `STATUS_SENSOR_FAULT` não afetam os totalizadores diários nem as médias de consumo. | ⚠️ **Pendente de Validação** |

---

#### 3.3.2.2. Parâmetros Operacionais, Fórmulas e Critérios de Decisão

Para viabilizar a implementação técnica dos requisitos funcionais e permitir a verificação objetiva dos critérios de aceitação, estabelecem-se os seguintes parâmetros e formulações matemáticas de referência:

##### 1. Política de Fechamento Diário D-1 e Fuso Horário de Referência (RN01, RF10)
* **Fuso Horário Oficial:** Horário Oficial de Brasília (**BRT, UTC-3**), adotado como padrão mandatório para todas as rotinas de consolidação, particionamento de tabelas e exibição de relatórios.
* **Janela de Competência Diária:** Intervalo fechado das **00:00:00 às 23:59:59 (BRT)** do dia anterior (D-1).
* **Cronograma de Execução e Disponibilização:** A rotina de agregação é disparada diariamente à **00:00:00 BRT**, consolidando o dia D-1 e disponibilizando os relatórios gerenciais aos usuários às **06:00:00 BRT**.
* **Tratamento de Leituras Atrasadas (*Late-Arriving Data*):** Amostras de telemetria geradas no dia D-1 que forem descarregadas após as 00:00:00 BRT (decorrentes de contingência de rede da RN07) são associadas à data de sua geração original (`timestamp_coleta`). A rotina executa atualização aditiva idempotente na base agregada correspondente, assegurando consistência contábil sem duplicar consumos.

##### 2. Critérios de Detecção de Anomalias e Baseline Térmico em HVAC (RN03, RF08)
* **Origem da Referência (Baseline Nominal):** A temperatura de referência ($T_{\text{ref}}$) de carcaça e trocadores é definida a partir da média móvel histórica do equipamento sob regime estável de carga nos últimos 7 a 14 dias operacionais, excluindo paradas de final de semana ou intervenções programadas.
* **Janela de Observação:** Janela temporal contínua de **15 minutos** para filtragem de oscilações transitórias de partida (*inrush*).
* **Limiares de Decisão Operacional:**
  * **Nível de Atenção (*Warning*):** Temperatura medida contínua $T \ge T_{\text{ref}} \times 1{,}10$ (+10% sobre a referência) durante a janela de observação.
  * **Nível Crítico (*Critical*):** Temperatura medida contínua $T \ge T_{\text{ref}} \times 1{,}15$ (+15% sobre a referência) OU temperatura absoluta de carcaça $T \ge 85^\circ\text{C}$ sustentada por período $\ge 60\text{ segundos}$.
* *Status de Homologação:* Parâmetros preliminares adotados pelo projeto, sujeitos a refinamento contínuo junto à equipe de engenharia térmica da JLL.

##### 3. Fórmulas de Normalização e Benchmarking ESG (RN05, RF12)
As fórmulas a seguir devem ser aplicadas na geração dos indicadores mensais consolidados de utilidades:

* **Índice Energético Per Capita:**
  $$\text{Índice Energético Per Capita (kWh/colaborador)} = \frac{E_{\text{total, mês}}\;(\text{kWh})}{\bar{N}_{\text{colaboradores}}}$$

* **Índice Hídrico Per Capita:**
  $$\text{Índice Hídrico Per Capita (m}^3\text{/colaborador)} = \frac{V_{\text{total, mês}}\;(\text{m}^3)}{\bar{N}_{\text{colaboradores}}}$$

* **Cálculo da Média de Colaboradores Alocados ($\bar{N}_{\text{colaboradores}}$):**
  A média de ocupação mensal é obtida pela média aritmética dos colaboradores ativos alocados no edifício em cada dia útil do mês apurado:
  $$\bar{N}_{\text{colaboradores}} = \frac{1}{D_{\text{úteis}}} \sum_{d=1}^{D_{\text{úteis}}} N_{\text{colaboradores}}(d)$$
  Onde $N_{\text{colaboradores}}(d)$ representa a contagem de colaboradores ativos no condomínio no dia útil $d$, fornecida pela base cadastral corporativa de facilities ou sistema de controle de acesso.

* **Índices Alternativos por Área Útil Construída (Casos Provisórios):**
  Nos edifícios onde não houver registro cadastral confiável de colaboradores, adotam-se provisoriamente os indicadores de intensidade por área construída útil ($A_{\text{útil}}$ em $\text{m}^2$):
  $$\text{Intensidade Energética por Área (kWh/m}^2) = \frac{E_{\text{total, mês}}\;(\text{kWh})}{A_{\text{útil}}\;(\text{m}^2)}$$
  $$\text{Intensidade Hídrica por Área (m}^3\text{/m}^2) = \frac{V_{\text{total, mês}}\;(\text{m}^3)}{A_{\text{útil}}\;(\text{m}^2)}$$

##### 4. Política de Antecedência para Manutenção Preventiva (RN04)
* **Diretriz de Escopo do MVP:** O cálculo automatizado de contagem regressiva por datas ou horímetros não possui Requisito Funcional associado no MVP (Sprint 1). Os limiares a seguir constituem a política corporativa padronizada da JLL para nortear a futura especificação funcional do módulo de manutenção preventiva nas sprints subsequentes:
  * **1º Alerta de Planejamento (Aviso Preventivo):** Previsto para emissão com **30 dias de antecedência** da data de vencimento do ciclo (trimestral, semestral ou anual) ou quando o horímetro atingir **85%** do intervalo máximo recomendado pelo fabricante.
  * **2º Alerta de Execução (Aviso de Urgência):** Previsto para emissão com **7 dias de antecedência** da data limite ou ao atingir **95%** do horímetro limite.
* *Status de Homologação:* Regra corporativa de referência para o backlog futuro, pendente de criação de RF dedicado e homologação contratual por condomínio.

##### 5. Metodologia de Estimativa de Impacto de Utilidades e Desperdício (RN06)
* **Formulação Teórica do Impacto Financeiro:**
  $$\text{Desperdício Financeiro Estimado (R\$)} = \Delta E_{\text{anomalia}}\;(\text{kWh}) \times \text{Tarifa}_{\text{energia}}\;(\text{R\$/kWh}) + \Delta V_{\text{anomalia}}\;(\text{m}^3) \times \text{Tarifa}_{\text{água}}\;(\text{R\$/m}^3)$$
  Onde $\Delta E_{\text{anomalia}}$ e $\Delta V_{\text{anomalia}}$ representam o desvio acumulado de consumo em relação à linha de base nominal durante o intervalo em que o ativo operou sob anomalia.
* **Diretriz Mandatória de Governança para o MVP:** No escopo do MVP, na ausência de tabela tarifária homologada pela concessionária local ou parametrização contratual de condomínio, a plataforma **não emitirá valores monetários estimados em Reais**, apresentando de forma estrita e auditável o **impacto físico quantificado** ($\Delta\text{kWh}$ e $\Delta\text{m}^3$) sobreposto aos marcadores temporais de falha mecânica.

---

#### 3.3.2.3. Ciclo de Vida, Priorização e Tratamento de Alertas

Para garantir que a emissão de notificações (RN02) e o monitoramento crítico (RN03) resultem em ações efetivas em campo sem sobrecarregar as equipes operacionais (*alert fatigue*), a plataforma adota o seguinte modelo de ciclo de vida de alertas:

1. **Matriz de Prioridade e Severidade:**
   * **Baixa (Informativa):** Restabelecimento de conectividade de rede e avisos informativos.
   * **Média (Atenção / Warning):** Desvios moderados de parâmetros operacionais em ativos Tier 1 (+10% sobre baseline da RN03).
   * **Alta (Crítica / Critical):** Desvios térmicos severos (+15% ou $T \ge 85^\circ\text{C}$ da RN03), vibração excessiva em chillers, sobrecorrente em bombas ou desconexão prolongada de dispositivo de campo.

2. **Deduplicação e Supressão de Alertas Repetidos (Histerese Temporal):**
   * Uma vez gerado um evento de alerta para um determinado par (`asset_id`, `tipo_medicao`), novos disparos para a mesma condição de violação permanecem **suprimidos durante uma janela de histerese de 60 minutos**, caso o ativo permaneça na faixa anômala.
   * O sistema incrementa o contador de persistência e atualiza a data/hora da última leitura dentro do mesmo registro de alerta aberto, evitando a saturação da fila de trabalho dos técnicos.

3. **Estados do Alerta e Confirmação de Recebimento (*Acknowledgment*):**
   * **Estado `NOVO`:** Alerta gerado automaticamente pelo motor de regras; indicador visual destacado na interface e envio aos destinatários conforme perfil.
   * **Estado `RECONHECIDO`:** Técnico ou gestor confirmou visualização na plataforma (`acknowledged_at`), registrando o usuário responsável e sinalizando que o ativo está sob avaliação técnica.
   * **Estado `RESOLVIDO`:** Parâmetros de telemetria retornaram e sustentaram-se dentro da faixa nominal de operação por no mínimo 3 ciclos consecutivos de amostragem.

4. **Escalonamento no Âmbito do MVP:**
   * Caso um alerta de severidade **Crítica** permaneça no estado `NOVO` (sem reconhecimento) por tempo superior a **30 minutos**, o sistema emite uma renotificação visual com marcador de urgência no painel do Gestor de Facilities de plantão. Canais telefônicos externos e integrações de mensageria de terceiros ficam postergados para fases posteriores do projeto.

---

#### 3.3.2.4. Integridade Temporal, Idempotência e Rastreabilidade das Medições

Para assegurar a auditabilidade e a consistência das leituras de campo em cenários de contingência de rede (RN07) e validação de sensores (RN08), o sistema estabelece:

1. **Estrutura Padronizada de Registro de Telemetria:**
   Toda amostra de telemetria deve conter obrigatoriamente:
   * `device_id`: Identificador unívoco do hardware transmissor em campo.
   * `sensor_id`: Identificador unívoco do transdutor/canal acoplado.
   * `asset_id`: Código do equipamento físico monitorado (resolvido na camada de cadastro).
   * `timestamp_coleta`: Carimbo de data/hora de aquisição física na ponta (formato UTC, padrão ISO 8601).
   * `timestamp_recebimento`: Carimbo de data/hora de ingestão na nuvem/backend (formato UTC/BRT).
   * `grandeza`: Tipo da grandeza monitorada (temperatura, corrente, vibração, vazão, energia).
   * `valor`: Magnitude numérica mensurada.
   * `unidade`: Símbolo padronizado de engenharia (°C, A, mm/s, m³/h, kWh, m³).
   * `status_validacao`: Rótulo de consistência (`STATUS_NORMAL`, `STATUS_SENSOR_FAULT`, `STATUS_ALERT`).

2. **Garantia de Idempotência e Tratamento de Desordem:**
   * A persistência de dados utiliza a chave composta unívoca `(sensor_id, timestamp_coleta)`. Pacotes retransmitidos a partir do buffer local que já tenham sido gravados na base de dados são descartados sem causar duplicidade de amostragem.
   * Amostras recebidas fora de ordem cronológica (comuns após a reinicialização de conexões Wi-Fi) são ordenadas pelo campo `timestamp_coleta` antes do processamento das rotinas analíticas e de consolidação.

---

#### 3.3.2.5. Tratamento de Dados Ausentes, Completude e Comparabilidade de Indicadores

A governança analítica da solução diferencia categoricamente falhas de medição física de ausência cadastral de dados operacionais:

1. **Diferenciação Conceitual:**
   * **Falha de Medição / Telemetria Espúria:** Decorre de defeito de instrumentação, ruído elétrico ou circuito aberto. Tratada com a atribuição de `STATUS_SENSOR_FAULT`, arquivamento em trilha de auditoria e exclusão mandatória de rotinas de consumo (RN08).
   * **Indisponibilidade de Dados de Ocupação:** Decorre da falta momentânea de cadastro de ocupantes em determinado condomínio corporativo (RN05).

2. **Critérios Mínimos de Completude para Fechamento Diário (D-1):**
   * Uma série diária de telemetria de utilidades é considerada **consolidada** somente se a taxa de amostras válidas recebidas atingir no mínimo **90% das leituras nominais esperadas** para as 24 horas do dia apurado.
   * Séries com completude entre **50% e 89%** recebem o rótulo de alerta contábil `DADOS_PARCIAIS`, com aviso visível aos gestores de que o volume pode estar subestimado.
   * Séries com completude inferior a **50%** são rotuladas como `DADOS_INSUFICIENTES` e excluídas da composição de médias prediais mensais.

3. **Regras de Comparabilidade de Benchmarking:**
   * O módulo de benchmarking ESG bloqueia comparações diretas de eficiência entre edifícios calculados sob critérios distintos. Edifícios operando com a métrica provisória de área útil recebem o selo `PROVISORIO_AREA_UTIL` e são restritos a comparações exclusivamente entre si, prevenindo conclusões errôneas ou rankings distorcidos.

---

#### 3.3.2.6. Delimitação Explícita de Escopo do MVP

Para assegurar alinhamento transparente de expectativas entre a equipe de desenvolvimento e os stakeholders da JLL, a matriz a seguir delimita as capacidades entregues no MVP, os itens simulados e as evoluções pertencentes ao backlog futuro:

| Dimensão de Solução | Implementado e Validado no MVP (Sprints 1 a 5) | Simulado no MVP (Bancada / Mock) | Backlog Futuro (Pós-MVP) |
|---|---|---|---|
| **Monitoramento e Sensoriamento** | Coleta não invasiva de variáveis elétricas, térmicas e de utilidades em bancada com sensores reais integrados. | Cenários complexos de superaquecimento e vazamento físico acelerado injetados via simulador Wokwi / injeção de carga. | Sensoriamento em escala industrial em dezenas de condomínios simultâneos em campo. |
| **Comunicação e Contingência** | Protocolo MQTT com QoS 1 e PUBACK, reconexão Wi-Fi autônoma e buffer local em memória não volátil para contingência. | Perda prolongada de sinal e shafts prediais blindados simulados via atenuação e corte controlado de bancada. | Rede mesh predial e redundância de enlace via rede celular (LTE-M/NB-IoT). |
| **Validação e Isolamento** | Validação sintática/semântica na ingestão e isolamento de dados com a flag `STATUS_SENSOR_FAULT`. | Geração controlada de pacotes corrompidos e valores espúrios para testes de estresse do pipeline. | Algoritmos de Machine Learning para imputação e reconstrução automática de dados ausentes. |
| **Workflow de Alertas e Manutenção** | Motor de regras de alerta para desvios de telemetria em tempo real (RF08), segregação de perfis (RF01) e geração de ficha técnica manual para impressão/PDF (RF09). | Notificação operacional via interface web responsiva e mock de envio de e-mail corporativo. | Módulo automatizado de acompanhamento de ciclos de manutenção preventiva e contagem regressiva por horímetro (RN04); integração bidirecional via API ao ERP legado da JLL (RN02). |
| **Inteligência e Benchmarking** | Consolidação diária D-1 em BRT, dashboards temporais, normalização per capita / área e exportação CSV padronizada. | Dados cadastrais de ocupantes e medições históricas de múltiplos edifícios carregados via arquivos padronizados. | Parametrização tarifária multi-concessionária dinâmica em tempo real para cálculo monetário automatizado em Reais. |

---

#### 3.3.2.7. Tabela de Gestão de Pendências Técnicas de Negócio

Os itens a seguir refletem pontos operacionais identificados junto à JLL que dependem de calibrações de campo ou definições contratuais complementares, mantidos formalmente como pendências registradas:

| Item Pendente | Regra de Negócio | Ponto de Incerteza / Lacuna | Ação Mitigadora da Equipe Técnica (Grupo 01) | Responsável pela Homologação na JLL |
|:---|:---:|---|---|:---:|
| **Requisito Funcional para Manutenção Preventiva** | `RN04` | A regra de negócio corporativa exige acompanhamento de ciclos de 3/6/12 meses e horímetro, porém não há Requisito Funcional (RF) mapeado no escopo do MVP (Sprint 1) para essa automação. | Documentar a RN04 como regra corporativa de referência e registrar formalmente a criação do RF correspondente no backlog de desenvolvimento das sprints futuras (pós-MVP). | Product Owner / Engenharia JLL |
| **Método de Imputação de Dados Ausentes** | `RN08` | Definição do método corporativo oficial para preenchimento de lacunas de telemetria em relatórios definitivos. | Isolamento de leituras espúrias com a flag `STATUS_SENSOR_FAULT`, sem realizar interpolação arbitrária no MVP. | Engenharia de Operações da JLL |
| **Calibração Fina dos Limiares Térmicos de HVAC** | `RN03` | Validação empírica dos limiares de +10% (atenção) e +15%/85°C (crítico) para diferentes fabricantes de chillers. | Implementação de tabela de parâmetros configurável no banco de dados, permitindo ajustes sem alteração de código. | Engenharia de Manutenção / Operação JLL |
| **Tabelas Tarifárias Homologadas para Conversão Financeira** | `RN06` | Disponibilização de tarifas homologadas de energia (R$/kWh) e água (R$/m³) por concessionária e estrutura tarifária. | Exibição exclusiva do desvio físico ($\Delta\text{kWh}$, $\Delta\text{m}^3$) sobreposto aos eventos na linha do tempo durante o MVP. | Consultoria de Sustentabilidade e ESG da JLL |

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

A Matriz de Rastreabilidade de Requisitos (RTM — *Requirements Traceability Matrix*) documenta a relação bidirecional entre as necessidades de negócio da **JLL**, os Requisitos Funcionais (RFs) da solução IoT, seus componentes de software/hardware, critérios de aceite, métodos de validação e evidências de atendimento.

Sua finalidade é permitir o rastreamento de cada requisito desde a sua origem até a sua validação em testes, assegurar a cobertura das diretrizes corporativas, prevenir a construção de funcionalidades sem justificativa e explicitar as pendências operacionais para acompanhamento contínuo da equipe e dos stakeholders.

---

#### 3.3.4.1. Matriz de Rastreabilidade Bidirecional dos Requisitos

| ID | Requisito (descrição + ator) | Origem | RN relacionada | Componente | Critério de aceite | Caso de teste | Evidência | Status de implementação | Status de validação | Responsável pelo acompanhamento | Pendências/observações |
|:---:|---|:---:|:---:|---|---|:---:|---|:---:|:---:|:---:|---|
| **RF01** | Autenticação com credenciais exclusivas e controle de acesso por perfil operacional.<br><br>**Ator:** Técnico de Campo, Gestor de Facilities e Consultor de Sustentabilidade | Kickoff JLL (Grupos 1 e 4) / Diretrizes de Segurança | `RN01` | Módulo de Autenticação / Supabase Auth (JWT em cookies HttpOnly) [Proposto na revisão — pendente de validação] | Bloqueio de login com credenciais incorretas; Técnico de Campo acessa exclusivamente a rota de campo com fila de alertas; Gestor acessa rota gerencial com dashboards analíticos; tentativa de acesso a rota não autorizada retorna código HTTP 403 [Proposto na revisão — pendente de validação] e grava registro em log. | **CT01** | Evidência prevista: log de autenticação e captura de tela de bloqueio HTTP 403 em rota restrita. | Em desenvolvimento | Não validado | Laiza Guimarães (Requisitos)<br>PENDENTE — definir responsável técnico | Supabase Auth e HTTP 403: Proposto na revisão — pendente de confirmação de arquitetura com a equipe; utilização de contas operacionais de teste na Sprint 1. |
| **RF02** | Registro de dispositivos IoT em campo e associação lógica a sensores, ativos prediais e hierarquia física.<br><br>**Ator:** Gestor de Facilities / Administrador | Kickoff JLL (Grupos 2 e 5) / Cadastro Operacional | `RN03`<br>`RN07` | Catálogo de Ativos e Dispositivos / Backend PostgreSQL [Proposto na revisão — pendente de validação] | Recusa de cadastro com retorno de erro HTTP 409 [Proposto na revisão — pendente de validação] caso `device_id` ou MAC já existam; para cada pacote recebido com o par (`device_id`, `sensor_id`), o backend resolve o ativo monitorado (`asset_id`), tipo de ativo (ex.: HVAC Tier 1) e localização predial (propriedade, bloco, andar). | **CT02** | Evidência prevista: script de migração do banco com constraints de unicidade e teste unitário de resolução relacional. | Em desenvolvimento | Não validado | Laiza Guimarães (Requisitos)<br>PENDENTE — definir responsável técnico | Carga inicial com dados de condomínio corporativo simulada na Sprint 1; validar hierarquia física definitiva com a JLL. |
| **RF03** | Conectividade Wi-Fi, reconexão automática e contingência de dados em buffer local não volátil sob desconexão.<br><br>**Ator:** Dispositivo IoT (Firmware ESP32) | Kickoff JLL (Grupo 1) / Infraestrutura Predial | `RN07` | Firmware do Microcontrolador (ESP32 / Memória Não Volátil) | Em caso de perda de sinal Wi-Fi, armazena amostras localmente com timestamp original de coleta (`timestamp_coleta`); retenção de até 1.000 amostras (~8h20 a 30 s de amostragem) sem perda [Definido pela equipe — pendente de homologação com a JLL]; ao atingir a capacidade máxima, aplica descarte circular FIFO (descarta a leitura mais antiga) e gera flag local `BUFFER_OVERFLOW`; após reconexão, retransmite dados retidos em ordem cronológica via MQTT com QoS 1. | **CT03** | Evidência prevista: log serial do ESP32 registrando amostras retidas durante corte controlado de rede e conferência de ingestão no backend. | Em desenvolvimento | Não validado | Ian Pimentel (Hardware)<br>Laiza Guimarães (Requisitos) | Ensaio em bancada programado; validar se a política FIFO circular em saturação atende à operação da JLL. |
| **RF04** | Coleta periódica não invasiva de grandezas elétricas, térmicas, vibração e consumo de utilidades.<br><br>**Ator:** Transdutores Físicos / Firmware ESP32 | Kickoff JLL (Grupos 2 e 5) / Preservação de Garantias | `RN03` | Módulo de Sensoriamento Físico (Transdutores de corrente split-core, sensores de temperatura, acelerômetros, sensores de pulso [SCT-013, DS18B20: Proposto na revisão — pendente de validação]) | Coleta a cada 30 segundos [Definido pela equipe — pendente de homologação com a JLL] de corrente RMS (A), temperatura de carcaça (°C), vibração mecânica (mm/s ou g), volume de água (m³) e energia elétrica (kWh) por acoplamento externo, sem perfuração ou intervenção elétrica interna que viole garantias do maquinário; leituras com valores elétricos fora da escala ou com falha de transdutor (como nulos/NaN ou desconexão) NÃO são descartadas pelo firmware, sendo enviadas ao broker com indicação de falha (`status = 'STATUS_SENSOR_FAULT'`) para tratamento no backend. | **CT04** | Evidência prevista: tabela de leituras brutas adquiridas por sensores físicos em bancada e relatório de aferição de escala. | Em desenvolvimento | Não validado | Ian Pimentel (Hardware)<br>Laiza Guimarães (Requisitos) | Chillers e hidrômetros industriais inacessíveis em laboratório simulados via bancada/Wokwi na Sprint 1; modelos exatos de sensores (SCT-013, DS18B20): Proposto na revisão — pendente de homologação. |
| **RF05** | Publicação de telemetrias em JSON estruturado via MQTT com QoS 1 e ingestão no backend com deduplicação.<br><br>**Ator:** Firmware ESP32 e Broker/Backend | Especificação Técnica / Termo de Abertura de Projeto de Inovação (TAPI JLL) | `RN07`<br>`RN08` | Pipeline de Ingestão MQTT / Broker MQTT (HiveMQ Cloud preliminar [Definido pela equipe — pendente de homologação com a JLL]) & Backend | O dispositivo publica no tópico `jll/{propriedade}/{ativo}/telemetria` [Definido pela equipe — pendente de homologação com a JLL] com QoS 1 [Definido pela equipe — pendente de homologação com a JLL] payload JSON com campos obrigatórios: `device_id`, `sensor_id` [Proposto na revisão — pendente de validação], `timestamp_coleta` (ISO 8601 UTC), `tipo_medicao`, `valor`, `unidade`, `status`; o backend processa o PUBACK e aplica deduplicação na persistência via chave única composta (`sensor_id` + `timestamp_coleta`) [Proposto na revisão — pendente de validação], descartando mensagens repetidas geradas pela semântica de entrega do QoS 1. | **CT05** | Evidência prevista: payload JSON capturado no broker e log de descarte de duplicata com mesma chave composta no banco de dados. | Em desenvolvimento | Não validado | Laiza Guimarães (Requisitos)<br>PENDENTE — definir responsável técnico | Homologar com a JLL a infraestrutura definitiva de broker MQTT (HiveMQ preliminar). |
| **RF06** | Validação sintático-semântica de telemetrias na ingestão e isolamento de falhas físicas de sensoriamento.<br><br>**Ator:** Pipeline de Validação (Backend) | Kickoff JLL (Grupo 5) / Auditoria e Integridade ESG | `RN08` | Módulo de Sanitização e Validação de Dados (Backend) | O validador compara leituras com tabela de limites físicos plausíveis (temperatura entre -20 °C e 150 °C [Proposto na revisão — pendente de validação]; corrente RMS dentro da capacidade nominal do sensor, ex.: limite superior de 100 A para transdutor de 100 A [Proposto na revisão — pendente de validação]); pacotes recebidos com flag de falha do firmware ou leituras fora dos limites plausíveis recebem a flag `STATUS_SENSOR_FAULT`, são arquivados em log de auditoria técnica e excluídos de consultas de médias, consumo acumulado e relatórios ESG; leituras plausíveis recebem `STATUS_NORMAL`. | **CT06** | Evidência prevista: log de telemetrias com `STATUS_SENSOR_FAULT` e query de totalização demonstrando exclusão desses registros. | Em desenvolvimento | Não validado | Laiza Guimarães (Requisitos)<br>PENDENTE — definir responsável técnico | Limiares numéricos: Proposto na revisão — pendente de validação com a equipe/JLL; método definitivo de imputação de dados ausentes pendente de definição técnica com a JLL pós-MVP (RN08). |
| **RF07** | Monitoramento em tempo real do estado operacional de ativos críticos e detecção de perda de comunicação.<br><br>**Ator:** Módulo de Monitoramento / Equipe Técnica e Gestores | Kickoff JLL (Grupos 2 e 4) / Gestão de Facilities | `RN03`<br>`RN07` | Módulo de Monitoramento Operacional (Frontend Web e WebSocket) | O sistema avalia parâmetros operacionais e atualiza o estado do ativo em tela: `Normal` (parâmetros nominais), `Atenção` (violação do limiar de atenção do RF08), `Crítico` (violação do limiar crítico do RF08); caso o intervalo sem nova mensagem de telemetria ultrapasse 90 segundos (3 ciclos nominais de 30 s) [Definido pela equipe — pendente de homologação com a JLL], o estado transita para `Desconectado`; a atualização visual ocorre em até 3 segundos após o processamento no backend [Proposto na revisão — pendente de validação]. | **CT07** | Evidência prevista: gravação de tela de transição de estados e registro de disparo de estado Desconectado após 90 s sem sinal. | Em desenvolvimento | Não validado | Laiza Guimarães (Requisitos)<br>PENDENTE — definir responsável técnico | Limiar de 90 segundos (3 ciclos) definido pela equipe; atualização visual em 3 s: Proposto na revisão — pendente de validação com a operação de campo da JLL. |
| **RF08** | Detecção de anomalias operacionais em ativos críticos e geração de alertas com supressão de repetição.<br><br>**Ator:** Motor de Regras (Backend) / Técnicos de Campo e Gestores | Kickoff JLL (Grupos 1, 2 e 4) / Gestão de Incidentes | `RN01`<br>`RN02`<br>`RN03` | Motor de Regras e Alertas (Backend) / Fila Operacional | Dispara alerta quando parâmetros de ativos Tier 1 violam limiares: 1) Temperatura de chiller: ultrapassa +10% da média móvel histórica de 7 dias sob carga estável (nível Atenção) ou +15% / temperatura absoluta >= 85 °C por mais de 60 s (nível Crítico) [Definido pela equipe — pendente de homologação com a JLL]; 2) Corrente elétrica RMS e vibração mecânica: limiares de Atenção e Crítico [Proposto na revisão — pendente de validação]; novos disparos para a mesma anomalia no mesmo ativo são suprimidos durante 60 minutos (janela de histerese) [Definido pela equipe — pendente de homologação com a JLL]; alerta crítico exibido no topo da fila móvel do técnico com destaque visual (crachá vermelho) e notificação em tela em até 5 segundos da ingestão [Proposto na revisão — pendente de validação]. | **CT08** | Evidência prevista: registro de alerta persistido no banco com severidade Crítica e teste automatizado de supressão de duplicatas em 60 min. | Em desenvolvimento | Não validado | Laiza Guimarães (Requisitos)<br>PENDENTE — definir responsável técnico | Baseline de 7 dias, limiares (+10%/+15%/85 °C) e supressão de 60 min: Definido pela equipe — pendente de calibração em campo com a JLL; notificação em 5 s e regras de corrente/vibração: Proposto na revisão — pendente de validação. Avaliar uso de desvio absoluto em °C em vez de percentual, pois percentual sobre a escala Celsius varia conforme a faixa de temperatura. |
| **RF09** | Consulta ao histórico de anomalias e emissão de ficha técnica padronizada em formato para impressão/PDF.<br><br>**Ator:** Técnico de Manutenção e Gestor de Facilities | Kickoff JLL (Grupo 4) / Procedimento Operacional | `RN02` | Módulo de Histórico e Gerador de Ficha Técnica (Frontend / PDF) | Permite filtrar anomalias por intervalo de datas, ativo e severidade; ao selecionar um alerta, gera ficha técnica em layout para impressão/PDF contendo: dados do ativo, localização predial, parâmetro causador, valor medido no disparo, data/hora e campos para preenchimento manual da intervenção pela equipe; o sistema não executa chamada a APIs externas de OS nem cria workflow de chamado. | **CT09** | Evidência prevista: arquivo PDF gerado com dados do evento e inspeção de código comprovando ausência de integração externa de OS. | Em desenvolvimento | Não validado | Laiza Guimarães (Requisitos)<br>PENDENTE — definir responsável técnico | Layout da ficha técnica sujeito à aprovação final pela gestão de manutenção da JLL. |
| **RF10** | Consolidação diária de consumos de água, energia e horas de operação em D-1 com reconsolidação para dados atrasados.<br><br>**Ator:** Agendador de Consolidação (Backend) / Gestor de Facilities | Kickoff JLL (Grupos 1 e 4) / Fechamento Operacional e ESG | `RN01` | Serviço Agendador de Consolidação (Backend / Cron Job) | Rotina executa à 00:00 BRT somando telemetrias válidas do dia D-1 (00:00:00 às 23:59:59 BRT), disponibilizando relatório preliminar às 06:00 BRT marcado como `PRELIMINAR` [Definido pela equipe — pendente de homologação com a JLL]; para contemplar o buffer offline de até ~8h20 (RF03/RN07), o sistema executa reconsolidação às 09:00 BRT, processando amostras atrasadas com base no `timestamp_coleta` por recálculo completo do agregado do dia a partir dos dados brutos deduplicados, com sobrescrita do registro (upsert) [Proposto na revisão — pendente de validação], emitindo relatório marcado como `CONSOLIDADO DEFINITIVO`; amostras que chegarem após as 09:00 BRT disparam job periódico de reconsolidação [Proposto na revisão — pendente de validação], incorporadas mediante marcação `REVISADO`. | **CT10** | Evidência prevista: registros na tabela agregada diária e log de execução do job às 00:00 e 09:00 comprovando atualização sem duplicidade. | Em desenvolvimento | Não validado | Laiza Guimarães (Requisitos)<br>PENDENTE — definir responsável técnico | Horários 00:00 e 06:00 BRT definidos pela equipe; reconsolidação às 09:00 BRT e periodicidade de jobs após as 09:00: Proposto na revisão — pendente de validação. |
| **RF11** | Painéis visuais (dashboards) com séries temporais de utilidades e operacionais com sobreposição temporal de anomalias.<br><br>**Ator:** Gestor de Facilities e Consultor de Sustentabilidade | Kickoff JLL (Grupos 1 e 4) / Termo de Abertura de Projeto de Inovação (TAPI JLL) | `RN01`<br>`RN03`<br>`RN06` | Módulo de Dashboards Gerenciais (Frontend Web) | Gráficos temporais de consumo (m³ e kWh) e parâmetros de máquina (°C, A, mm/s) com seleção de intervalo; sobreposição de anomalia: quando houver alerta registrado para o ativo, o gráfico exibe marcador vertical no momento da ocorrência; se a curva de consumo apresentar desvio superior a 15% em relação ao baseline do mesmo horário nos dias anteriores dentro de uma janela de até 2 horas antes ou depois do alerta [Proposto na revisão — pendente de validação], exibe anotação visual do desvio físico em ΔkWh ou Δm³; o sistema não calcula valores em Reais sem tarifas homologadas. | **CT11** | Evidência prevista: captura de tela do gráfico interativo com marcador temporal e cálculo do desvio físico associado. | Em desenvolvimento | Não validado | Laiza Guimarães (Requisitos)<br>PENDENTE — definir responsável técnico | Janela de 2 horas e limiar de 15%: Proposto na revisão — pendente de validação da regra de correlação com a JLL. |
| **RF12** | Cálculo de indicadores ESG normalizados por colaborador e por área útil com bloqueio de comparações heterogêneas.<br><br>**Ator:** Consultor de Sustentabilidade e Gestor de Contratos | Kickoff JLL (Grupos 1 e 5) / Diretrizes de Sustentabilidade ESG da JLL [Proposto na revisão — pendente de confirmação de certificação LEED específica] | `RN05` | Motor de Cálculo ESG e Módulo de Benchmarking Predial | O sistema calcula o indicador energético per capita (kWh/colaborador = E_total / N_colab) e hídrico per capita (m³/colaborador = V_total / N_colab); na ausência de contagem de colaboradores, calcula por área útil (kWh/m², m³/m²) e atribui a tag `PROVISORIO_AREA_UTIL` [Proposto na revisão — pendente de validação]; o ranking de benchmarking bloqueia comparações diretas entre edifícios com métricas distintas, permitindo ranquear apenas propriedades com mesma base (per capita com per capita, ou área com área). | **CT12** | Evidência prevista: relatório de sustentabilidade gerado com memorial de cálculo e mensagem de bloqueio de comparação mista em tela. | Em desenvolvimento | Não validado | Laiza Guimarães (Requisitos)<br>PENDENTE — definir responsável técnico | Média de colaboradores alocados alimentada por mock cadastral na Sprint 1; PENDENTE — integração com controle de acesso predial; confirmação de referência formal a LEED. |
| **RF13** | Exportação de séries temporais de telemetria, consumos consolidados e anomalias em arquivos tabulares `.csv`.<br><br>**Ator:** Gestor de Facilities, Consultor e Auditores | Termo de Abertura de Projeto de Inovação (TAPI JLL) (Interoperabilidade e Dados Abertos) | *N/A (TAPI JLL)* | Módulo de Exportação de Dados (Backend) | Permite filtrar por propriedade, ativo e intervalo de datas e exportar arquivo tabular com extensão `.csv` codificado em UTF-8, delimitador vírgula ou ponto-e-vírgula configurável; o arquivo inclui cabeçalho obrigatório com `device_id`, `sensor_id` [Proposto na revisão — pendente de validação], `timestamp_coleta` (ISO 8601), `grandeza`, `valor`, `unidade` e rótulo de validação (`STATUS_NORMAL` ou `STATUS_SENSOR_FAULT`), abrindo em softwares de planilha convencionais sem perda ou truncamento de caracteres. | **CT13** | Evidência prevista: arquivo CSV exportado e teste automatizado de validação de esquema de colunas e encoding UTF-8. | Em desenvolvimento | Não validado | Laiza Guimarães (Requisitos)<br>PENDENTE — definir responsável técnico | Funcionalidade obrigatória do escopo mínimo sustentada diretamente pelo Termo de Abertura de Projeto de Inovação (TAPI JLL). |

---

#### 3.3.4.2. Análise de Cobertura de Regras de Negócio e Gestão de Lacunas (Gap Analysis)

A tabela a seguir confronta as **Regras de Negócio da JLL (RN01 a RN08)** com os Requisitos Funcionais implementados no MVP, classificando a cobertura exclusivamente conforme as quatro categorias padronizadas e indicando o registro formal de acordo com a contratante:

| Regra de Negócio | Título / Diretriz Corporativa | Requisito(s) de Atendimento | Status de Cobertura | Justificativa Técnica & Registro de Acordo com a JLL |
|:---:|---|:---:|:---:|---|
| **RN01** | Segregação Operacional e Fechamento D-1 | `RF01`, `RF08`, `RF10`, `RF11` | **Coberta, validação pendente** | Os RFs cobrem a separação de perfis operacionais e a rotina de consolidação D-1. A validação depende da execução dos testes e da homologação do cronograma de fechamento (00:00 e 09:00 BRT). Registro de acordo formal sobre os horários com a JLL: PENDENTE. |
| **RN02** | Não Intervenção no Workflow de OS | `RF08`, `RF09` | **Coberta, validação pendente** | Os RFs implementam alerta e emissão de ficha técnica em PDF para preenchimento manual pela equipe de campo, sem criar workflow autônomo de chamados. Alinhado no Kickoff JLL (Grupo 4). Validação em bancada pendente de execução formal (CT08, CT09). |
| **RN03** | Priorização Crítica de HVAC / Climatização | `RF02`, `RF04`, `RF07`, `RF08`, `RF11` | **Parcialmente coberta** | Os requisitos cobrem a classificação Tier 1 e o monitoramento contínuo não invasivo. Porém, os limiares de alerta do RF08 apresentam proposta quantitativa apenas para temperatura de chiller (+10%/+15%/85 °C, ainda pendente de calibração empírica), enquanto os limiares operacionais de corrente elétrica e vibração mecânica permanecem pendentes de definição com a engenharia da JLL. Além disso, a validação experimental em bancada (CT04, CT07, CT08) permanece pendente de execução. |
| **RN04** | Aderência aos Ciclos de Manutenção Preventiva | *Nenhum RF associado no MVP* | **Não coberta (lacuna)** | **O MVP da Sprint 1 não possui Requisito Funcional para cálculo de calendário preventivo ou contagem de horímetro.** A regra atua como governança de referência corporativa para o backlog futuro. Acordo formal com a JLL sobre a postergação desta funcionalidade para sprints futuras: PENDENTE de formalização em ata. |
| **RN05** | Normalização ESG por Ocupante e Área Útil | `RF12` | **Coberta, validação pendente** | Implementa indicadores per capita e por área útil com bloqueio de ranking entre edifícios com bases heterogêneas. Metodologia alinhada no Kickoff JLL (Grupos 1 e 5). Validação pendente de execução de conferência matemática (CT12). |
| **RN06** | Correlação de Desgaste e Desperdício de Utilidades | `RF11` | **Parcialmente coberta** | O RF11 implementa a correlação temporal e física (ΔkWh, Δm³) sobreposta na linha do tempo. O cálculo do impacto financeiro em Reais foi suspenso pela ausência de tarifas contratuais homologadas de concessionárias. Aceite formal da JLL quanto à entrega exclusiva do desvio físico sem conversão monetária no MVP: PENDENTE de registro formal. |
| **RN07** | Continuidade sob Falhas de Conectividade | `RF02`, `RF03`, `RF05`, `RF07` | **Coberta, validação pendente** | Implementa buffer local em memória não volátil para até ~8h20 de desconexão (1.000 amostras a 30 s) e transmissão MQTT com QoS 1 com deduplicação no backend. Removida menção técnica indevida a retain. A validação em bancada da política de descarte FIFO em buffer cheio e a homologação do broker final permanecem PENDENTES. |
| **RN08** | Isolamento de Telemetrias Espúrias | `RF05`, `RF06` | **Parcialmente coberta** | O RF06 implementa o isolamento de leituras anômalas com a flag `STATUS_SENSOR_FAULT` e exclusão das médias prediais e consumos acumulados. A imputação estatística de dados ausentes foi adiada para pós-MVP. O Kickoff JLL confirmou que o tema está em aberto, mas a aprovação formal do isolamento sem imputação como entrega final do MVP permanece PENDENTE. |

---

#### 3.3.4.3. Rastreabilidade Reversa

Para assegurar que não existam requisitos funcionais órfãos nem capacidades de software sem especificação, detalham-se os dois sentidos da análise reversa:

1. **Requisitos Funcionais sem Regra de Negócio Associada:**
   * **`RF13` (Exportação de Séries Históricas e Telemetria em Formato .CSV):** Não decorre de uma política corporativa interna da JLL (RN01 a RN08), mas é expressamente justificado pelo **Termo de Abertura de Projeto de Inovação (TAPI JLL)** e pela especificação técnica de arquitetura de dados abertos, sendo essencial para permitir auditorias externas de sustentabilidade, interoperabilidade e importação por ferramentas analíticas de BI.

2. **Funcionalidades e Componentes Mencionados na Documentação sem RF Associado no MVP:**
   * **Módulo de Calendário de Manutenção Preventiva e Horímetro (`RN04`):** Necessidade corporativa da JLL mencionada no kickoff, sem Requisito Funcional correspondente no MVP; alocada no backlog de desenvolvimento pós-MVP.
   * **Módulo de Imputação Estatística de Dados Ausentes (`RN08`):** Algoritmo de interpolação/preenchimento de lacunas de telemetria; mencionado como pendência em aberto pela JLL, sem implementação no MVP.
   * **Conversor Monetário Dinâmico em Reais com Tarifas de Concessionárias (`RN06`):** Funcionalidade de cálculo financeiro suspensa no MVP por falta de tabelas tarifárias contratuais homologadas.
   * **Integração Bidirecional Automatizada com ERP/Sistema Legado de OS da JLL (`RN02`):** Interface de integração via API para abertura autônoma de chamados, fora do escopo do MVP para preservar o software legado da JLL.
   * **Canal de Notificação Externa por Telefonia / SMS Corporativo:** Notificação externa para incidentes críticos não atendidos [Proposto na revisão — pendente de validação; postergado para fases futuras do projeto].

---

#### 3.3.4.4. Gestão Consolidada de Pendências Técnicas e de Homologação

Para assegurar governança transparente, as pendências do projeto são categorizadas em dois grupos operacionais:

##### 1. Itens Definidos pela Equipe — Pendentes de Homologação com a JLL
Parâmetros e decisões de arquitetura que já constavam na documentação técnica do projeto, aguardando validação ou calibração de campo com a JLL:
* **Topologia MQTT e Broker:** Tópico `jll/{propriedade}/{ativo}/telemetria`, QoS 1 (PUBACK) e uso preliminar do HiveMQ Cloud (RF05).
* **Buffer Local Offline:** Capacidade preliminar de dimensionamento para até 1.000 amostras (~8h20 a 30 s) em memória não volátil (RF03).
* **Cadência de Aquisição:** Ciclo nominal de sensoriamento e amostragem a cada 30 segundos (RF04).
* **Heartbeat e Desconexão:** Limiar de ausência de sinal fixado em 90 segundos (3 ciclos nominais de 30 s) para transição para o estado `Desconectado` (RF07).
* **Limiares Térmicos de HVAC:** Baseline estável de 7 dias, nível Atenção em +10% e nível Crítico em +15% ou temperatura absoluta >= 85 °C por >= 60 s (RF08).
* **Supressão de Alertas Repetidos:** Janela de histerese de 60 minutos para novos disparos da mesma anomalia no mesmo ativo (RF08).
* **Horários da Consolidação D-1:** Rotina executada à 00:00 BRT sobre D-1 e relatórios preliminares gerados às 06:00 BRT (RF10).
* **Contrato de Payload JSON:** Campos obrigatórios `device_id`, `timestamp_coleta`, `tipo_medicao`, `valor`, `unidade` e `status` (RF05, RF13).

##### 2. Itens Propostos na Revisão — Pendentes de Validação com a Equipe
Propostas técnicas inseridas para resolução de lacunas de projeto, a serem alinhadas internamente com a equipe de engenharia:
* **Autenticação (RF01):** Adoção de Supabase Auth com JWT em cookies `HttpOnly` e retorno de código HTTP 403 para acessos negados.
* **Catálogo e Dispositivos (RF02):** Backend PostgreSQL e retorno de código HTTP 409 para duplicidade cadastral de MAC/`device_id`.
* **Instrumentação de Bancada (RF04):** Homologação dos transdutores de corrente SCT-013 e sensores de temperatura DS18B20.
* **Deduplicação de Ingestão (RF05):** Inclusão explícita do campo `sensor_id` e chave composta de unicidade (`sensor_id` + `timestamp_coleta`).
* **Validação Sintático-Semântica (RF06):** Faixa de limites físicos de temperatura (-20 °C a 150 °C) e limite superior de corrente RMS pela capacidade nominal do sensor.
* **Desempenho de Interface (RF07):** Latência máxima de 3 segundos para renderização visual do estado após processamento.
* **Alertas e Regras Críticas (RF08):** Parametrização nominal de limiares para corrente elétrica e vibração mecânica; latência de 5 segundos para alerta prioritário; avaliação do uso de desvio absoluto em °C em vez de percentual na escala Celsius.
* **Reprocessamento D-1 (RF10):** Reconsolidação às 09:00 BRT com recálculo completo a partir de dados brutos e sobrescrita (`upsert`); job de reconsolidação periódico pós-09:00 BRT (`REVISADO`).
* **Correlação Temporal (RF11):** Janela de 2 horas (antes/depois) e limiar de 15% para correlação entre anomalia física e desvio de utilidades.
* **Normalização ESG (RF12):** Tag `PROVISORIO_AREA_UTIL` para ausência de cadastro de ocupantes; confirmação de aplicação de critérios LEED.
* **Atribuição de Responsáveis:** Formalização de responsáveis técnicos de implementação para cada RF.

##### 3. Tabela Consolidada de Ações e Responsáveis

| Item Pendente | Origem / Regra | Natureza da Pendência | Ação Necessária | Responsável |
|:---|:---:|---|---|:---:|
| **Formalização de RF para Manutenção Preventiva** | `RN04` | Escopo Funcional | Registrar em ata de reunião com a JLL a postergação do cálculo automatizado de preventiva para o backlog pós-MVP. | Product Owner / Laiza Guimarães |
| **Aceite Formal da Redução de Escopo de Tarifas (R$)** | `RN06` | Escopo / Negócio | Obter validação formal da JLL para apresentação exclusiva de desvios físicos (ΔkWh, Δm³) no MVP. | Gestor de Contratos JLL / Consultoria ESG |
| **Aceite Formal do Isolamento sem Imputação** | `RN08` | Metodologia Analítica | Obter confirmação formal da JLL de que o isolamento com `STATUS_SENSOR_FAULT` é suficiente para a entrega do MVP. | Engenharia de Operações da JLL |
| **Calibração de Limiares Térmicos, Corrente e Vibração de HVAC** | `RN03` / `RF08` | Técnica / Parametrização | Calibrar em conjunto com a JLL os limiares térmicos (+10%/+15%/85 °C) e definir limiares nominais para corrente elétrica e vibração mecânica. | Engenharia de Manutenção JLL / Ian Pimentel |
| **Homologação da Janela de Fechamento (00:00 e 09:00 BRT)** | `RN01` / `RF10` | Operação / TI | Submeter à aprovação da JLL o fluxo de fechamento preliminar às 00:00 e reconsolidação às 09:00 BRT, bem como o gatilho pós-09:00. | Operação de TI JLL / Equipe de Backend |
| **Definição da Política em Buffer Cheio** | `RN07` / `RF03` | Firmware / IoT | Homologar com a JLL se o descarte FIFO circular das amostras mais antigas após 8h de desconexão é aceitável. | Ian Pimentel / Engenharia JLL |
| **Homologação da Infraestrutura de Broker MQTT** | `RF05` | Infraestrutura | Validar se o broker MQTT em nuvem atende às políticas de segurança de rede da JLL para o ambiente de produção. | Segurança da Informação JLL / Backend |
| **Validação de Modelos e Escalas de Sensores** | `RF04` / `RF06` | Hardware / Validação | Homologar com a equipe técnica os modelos de transdutores (SCT-013, DS18B20) e as escalas nominais máximas de corrente para validação no backend. | Ian Pimentel / Equipe de Hardware |
| **Definição de Responsáveis Técnicos por RF** | Todos os RFs | Gestão de Projeto | Confirmar formalmente a alocação de pessoas responsáveis técnicas para implementação e testes de cada RF. | Gerente de Projeto / Equipe G01 |

---

#### 3.3.4.5. Checklist de Verificação e Critérios de Aceite do Card #11

Para assegurar conformidade integral com a entrega da tarefa, o checklist abaixo afere os requisitos literais do Card #11:

##### Definition of Done (DoD)
* **Requisitos identificados e organizados com identificadores únicos:** `Atendido` (RF01 a RF13 documentados de forma individualizada).
* **Regras de negócio relacionadas aos requisitos correspondentes:** `Atendido` (RN01 a RN08 rastreadas bidirecionalmente).
* **Funcionalidades ou componentes associados quando aplicável:** `Atendido` (Módulos de software e hardware explicitados por RF).
* **Critérios de aceite registrados:** `Atendido` (Critérios objetivos e mensuráveis detalhados para cada requisito).
* **Casos de teste ou métodos de validação relacionados aos requisitos:** `Atendido` (CT01 a CT13 associados com evidências previstas).
* **Status de implementação e validação documentados:** `Atendido` (Colunas separadas: Implementação em desenvolvimento; Validação não validada).
* **Requisitos sem implementação ou evidência identificados como pendentes:** `Atendido (com pendências registradas)` (RN04 documentada como lacuna e pendências sinalizadas).
* **Matriz revisada quanto à consistência e à cobertura:** `Atendido` (Revisão bidirecional sem contradições lógicas ou técnicas).
* **Documento disponibilizado para revisão e validação:** `Atendido` (Seção 3.3.4 integrada ao documento oficial do projeto).
* **Commit realizado, caso a documentação esteja versionada no repositório:** `Atendido` (Commits sincronizados na branch `docs/matriz-rastreabilidade-jll`).
* **Reviewer aprovou a entrega:** `Depende da equipe` (Aguardando revisão formal pela revisora Ana).

##### Critérios de Aceite do Card #11
* **Cada requisito possui identificador único e descrição clara:** `Atendido`
* **É possível rastrear os requisitos até suas regras de negócio correspondentes:** `Atendido`
* **Os requisitos possuem critérios de aceite ou pendências explicitamente registradas:** `Atendido (com pendências registradas)`
* **Os métodos de validação estão associados aos requisitos quando aplicável:** `Atendido`
* **Requisitos sem implementação, teste ou evidência estão identificados:** `Atendido (com pendências registradas)`
* **A matriz permite verificar a cobertura dos requisitos e acompanhar seu status:** `Atendido`
* **As informações estão organizadas e disponíveis para consulta pela equipe:** `Atendido`
* **A matriz está coerente com o escopo e com a documentação do projeto JLL:** `Atendido`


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

<a id="r1"></a>[1] BRASIL. Lei nº 13.709, de 14 de agosto de 2018. Lei Geral de Proteção de Dados Pessoais (LGPD). Brasília, DF: Presidência da República, 2018. Disponível em: https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709compilado.htm.

<a id="r2"></a>[2] AUTORIDADE NACIONAL DE PROTEÇÃO DE DADOS (ANPD). Guia Orientativo: Cookies e Proteção de Dados Pessoais. Brasília: ANPD, 2022. Disponível em: https://www.gov.br/anpd/.

<a id="r3"></a>[3] AUTORIDADE NACIONAL DE PROTEÇÃO DE DADOS (ANPD). Guia Orientativo para Definições dos Agentes de Tratamento de Dados Pessoais e do Encarregado. Brasília: ANPD, 2022. Disponível em: https://www.gov.br/anpd/.

<a id="r4"></a>[4] CBRE GROUP, INC. CBRE Group, Inc. Reports Financial Results for Q4 and Full Year 2025. Dallas: CBRE, 12 fev. 2026. Disponível em: https://ir.cbre.com/press-releases/detail/261. Acesso em: 20 out. 2026.

<a id="r5"></a>[5] CUSHMAN & WAKEFIELD. Cushman & Wakefield Reports Financial Results for the Fourth Quarter and Full Year 2025. Chicago: Cushman & Wakefield, 19 fev. 2026. Disponível em: https://www.businesswire.com/news/home/20260218210611/en/Cushman-Wakefield-Reports-Financial-Results-for-the-Fourth-Quarter-and-Full-Year-2025. Acesso em: 20 out. 2026.

<a id="r6"></a>[6] COLLIERS INTERNATIONAL GROUP INC. Colliers Reports Fourth Quarter and Full Year 2025 Results. Toronto: Colliers, 13 fev. 2026. Disponível em: https://www.sec.gov/Archives/edgar/data/913353/000117184326000803/exh_991.htm. Acesso em: 20 out. 2026.

<a id="r7"></a>[7] JONES LANG LASALLE INCORPORATED (JLL). JLL Reports 2025 Financial Results for Fourth Quarter and Full Year. Chicago: JLL, 18 fev. 2026. Disponível em: https://ir.jll.com/news-releases/press-release-details/2026/JLL-Reports-2025-Financial-Results-for-Fourth-Quarter-and-Full-Year/default.aspx. Acesso em: 20 out. 2026.

<a id="r8"></a>[8] INSTITUTO DE TECNOLOGIA E LIDERANÇA (INTELI). TAPI – Projeto Parceiro JLL: 1AMD4 – Solução para IoT. São Paulo: Inteli, 2026. Documento interno.

<a id="r9"></a>[9] JONES LANG LASALLE INCORPORATED (JLL). Real estate's AI reality check: 90% of companies piloting, only 5% achieved all AI goals. Chicago: JLL, 28 out. 2025. Disponível em: https://www.jll.com/en-ca/newsroom/real-estates-ai-reality-check-companies-piloting-only-achieved-all-ai-goals. Acesso em: 20 out. 2026.

<a id="r10"></a>[10] UNITED NATIONS ENVIRONMENT PROGRAMME (UNEP); GLOBAL ALLIANCE FOR BUILDINGS AND CONSTRUCTION (GLOBALABC). Global Status Report for Buildings and Construction 2024/2025: Not just another brick in the wall. Nairobi: UNEP, 2025. Disponível em: https://www.unep.org/resources/report/global-status-report-buildings-and-construction-20242025. Acesso em: 20 out. 2026.

<a id="r11"></a>[11] PORTER, Michael E. The Five Competitive Forces That Shape Strategy. Harvard Business Review, Boston, v. 86, n. 1, p. 78-93, jan. 2008. Disponível em: https://hbr.org/2008/01/the-five-competitive-forces-that-shape-strategy. Acesso em: 20 out. 2026.
