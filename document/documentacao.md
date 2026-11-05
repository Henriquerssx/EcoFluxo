# Documentação IoTDoc - Módulo 4 - Inteli

**_Os trechos em itálico servem apenas como guia para o preenchimento da seção. Por esse motivo, não devem fazer parte da documentação final_**

## Grupo HydroVolt | Plataforma EcoFluxo

#### Integrantes

- Ana Clara da Silva Silvestre
- Fabiana Dias de Souza
- Heitor de Camargo Goulart
- José Henrique Sant Ana Arruda
- Laiza Fernandes Guimarães
- Lorena Cordeiro Kopke
- Nathiele Laisa de Mello Gonçalves

<img src="../assets/inteli.png">

## Sumário

[1. Introdução](#c1)

[2. Metodologia](#c2)

[3. Desenvolvimento e Resultados](#c3)

[4. Conclusões e Recomendações](#c4)

[5. Referências](#c5)

<br>


# <a name="c1"></a>1. Introdução (sprint 1)

&nbsp;&nbsp;&nbsp;&nbsp;A Jones Lang LaSalle Incorporated (JLL) é uma corporação global de serviços imobiliários comerciais e gestão de investimentos, integrante do ranking Fortune 500 e com presença em mais de 80 países [<sup>1</sup>](#r1). No Brasil, a companhia atua no mercado imobiliário corporativo com sede em São Paulo e escritório no Rio de Janeiro [<sup>2</sup>](#r2). Sua principal área de atuação é a gestão integrada de propriedades e *facilities* (*Workplace Management*), e a empresa se posiciona no mercado pela inovação e pela sustentabilidade (ESG), com foco na eficiência de recursos e na descarbonização do ambiente construído [<sup>1</sup>](#r1).

&nbsp;&nbsp;&nbsp;&nbsp;Na gestão predial, o acompanhamento dos equipamentos críticos e do consumo de água e energia ainda é feito, na maioria dos edifícios, de forma manual e descentralizada. As rotinas de manutenção apoiam-se em cronogramas preventivos estáticos e recomendações genéricas de fabricantes, sem considerar como cada equipamento está operando. Isso gera manutenções preventivas desnecessárias, falhas operacionais inesperadas e demora para identificar anomalias, vazamentos e desperdícios de recursos [<sup>1</sup>](#r1).

&nbsp;&nbsp;&nbsp;&nbsp;As falhas imprevistas e os reparos corretivos emergenciais elevam os custos operacionais suportados por seus clientes corporativos, além de aumentarem o risco de paralisações que afetam diretamente as atividades de trabalho. Para a JLL, os registros fragmentados dificultam a avaliação comparativa de desempenho (*benchmarking*) entre os edifícios gerenciados e prejudicam a comprovação de conformidade com critérios de certificações sustentáveis, como o LEED (*Leadership in Energy and Environmental Design*), o que reduz a competitividade dos seus serviços [<sup>1</sup>](#r1).

## 1.1 Objetivos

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


## 1.2 Proposta da solução

&nbsp;&nbsp;&nbsp;&nbsp;A solução proposta, chamada EcoFluxo, é uma plataforma de Internet das Coisas (IoT) voltada à gestão integrada de *facilities* prediais no portfólio corporativo gerenciado pela JLL. Ela reúne, em um só lugar, o monitoramento contínuo dos equipamentos críticos, o acompanhamento do consumo de utilidades (água e energia elétrica) e os indicadores de sustentabilidade [<sup>1</sup>](#r1).

&nbsp;&nbsp;&nbsp;&nbsp;A plataforma automatiza a captura contínua de parâmetros operacionais e de consumo nos edifícios. Com esses dados, a manutenção deixa de seguir só o calendário e passa a ser preditiva: anomalias de funcionamento, sinais de desgaste ou consumo atípico são identificados cedo [<sup>1</sup>](#r1). Isso atende aos objetivos da seção 1.1, reduzindo paradas operacionais não planejadas, reduzindo despesas com intervenções corretivas emergenciais e prevenindo desperdícios hídricos e energéticos.

&nbsp;&nbsp;&nbsp;&nbsp;A proposta é modular e escalável, o que permite sua implantação progressiva de acordo com os diferentes níveis de maturidade tecnológica dos clientes corporativos atendidos pela JLL. A solução tem uma visão para cada público: técnicos de manutenção, que recebem os alertas de falha; coordenadores de *facilities*, que acompanham o desempenho de cada edifício; e consultores de sustentabilidade, que comparam os edifícios do portfólio (*benchmarking*) e preparam relatórios para certificações como o LEED [<sup>1</sup>](#r1).

## 1.3 Justificativa

&nbsp;&nbsp;&nbsp;&nbsp;A gestão eficiente dos edifícios é estratégica para a sustentabilidade, a reputação e a competitividade das operações da JLL. Em edifícios de grande porte, paradas imprevistas em equipamentos essenciais interrompem as atividades dos ocupantes e geram custos altos com reparos emergenciais [<sup>1</sup>](#r1). Além disso, sem medição contínua de água e energia, os desperdícios passam despercebidos e fica difícil comprovar as metas ambientais exigidas por clientes e investidores.

&nbsp;&nbsp;&nbsp;&nbsp;A solução traz benefícios em três dimensões [<sup>1</sup>](#r1):

- **Operacional:** troca a manutenção reativa pela preditiva, aumentando a confiabilidade dos equipamentos e dando às equipes de *facilities* informação a tempo de decidir;
- **Financeiro:** pode reduzir custos com menos falhas críticas, menos preventivas redundantes e menos desperdícios e vazamentos;
- **Ambiental:** apoia as metas ESG e certificações como o LEED, com uso eficiente da água e menor pegada de carbono, em alinhamento aos Objetivos de Desenvolvimento Sustentável da ONU (ODS 6, 7, 11, 12 e 13).

&nbsp;&nbsp;&nbsp;&nbsp;A solução se diferencia por automatizar a coleta de dados e emitir alertas antes das falhas, e por reunir manutenção, consumo e sustentabilidade em uma única plataforma, enquanto o mercado usa ferramentas separadas de vários fornecedores. Essa integração também diminui a dependência da JLL em relação a plataformas de terceiros e fortalece sua diferenciação no setor [<sup>1</sup>](#r1).

&nbsp;&nbsp;&nbsp;&nbsp;Os ganhos de eficiência e as economias são benefícios esperados a partir do diagnóstico da JLL e serão confirmados nos testes do projeto (seção 3.1.3.5).

# <a name="c2"></a>2. Metodologia (sprint 3)

_Descreva as etapas da metodologia RM-ODP que foram utilizadas para o desenvolvimento, citando o referencial teórico. Você deve apenas enunciar os métodos, sem dizer ainda como ele foi aplicado e quais resultados obtidos._

# <a name="c3"></a>3. Desenvolvimento e Resultados 

## 3.1. Domínio de Fundamentos de Negócio

### 3.1.1. Contexto da Indústria (sprint 1)	

&nbsp;&nbsp;&nbsp;&nbsp;A JLL atua no setor de serviços imobiliários comerciais (*Commercial Real Estate Services*), com foco no segmento de gestão integrada de propriedades e *facilities* (*Integrated Facilities Management*) para clientes corporativos. É um setor global, cada vez mais dependente de dados e tecnologia, no qual poucas multinacionais disputam os grandes contratos.

&nbsp;&nbsp;&nbsp;&nbsp;**Concorrência.** O mercado é liderado por poucas consultorias globais, todas com operação no Brasil. A **CBRE Group**, maior empresa do setor, faturou US$ 40,6 bilhões em 2025, US$ 23,2 bilhões deles em gestão de *facilities* e propriedades, segmento que cresceu 14,9% puxado por *data centers* [<sup>3</sup>](#r3). A **Cushman & Wakefield** faturou US$ 10,3 bilhões (alta de 9%), US$ 3,6 bilhões deles em serviços de *facilities* [<sup>4</sup>](#r4). Já a **Colliers** faturou US$ 5,6 bilhões (alta de 15%) e se diferencia por combinar serviços imobiliários, engenharia e gestão de investimentos [<sup>5</sup>](#r5). A JLL é a segunda maior, com US$ 26,1 bilhões em 2025 [<sup>6</sup>](#r6), e compete pela escala do *Workplace Management*: 264 mil *sites* e 53 mil profissionais de *facilities* [<sup>1</sup>](#r1).

&nbsp;&nbsp;&nbsp;&nbsp;**Modelo de negócio.** O setor é B2B e tem dois tipos de receita. A **transacional** vem de comissões sobre locação, compra e venda de imóveis e depende dos ciclos econômicos e dos juros. A **recorrente** vem de contratos plurianuais em que a empresa administra equipes, fornecedores e manutenção dos edifícios do cliente em troca de taxas, em geral ligadas a acordos de nível de serviço (SLAs) e metas de desempenho. Na JLL, essa receita recorrente é predominante: o segmento *Real Estate Management Services*, que inclui o *Workplace Management*, gerou US$ 20,0 bilhões dos US$ 26,1 bilhões faturados em 2025, crescendo 11% no ano [<sup>6</sup>](#r6). Como poucos fornecedores de escala parecida disputam os contratos, ganha quem consegue mostrar resultados mensuráveis ao cliente, como redução de custos, disponibilidade dos equipamentos e economia de água e energia.

&nbsp;&nbsp;&nbsp;&nbsp;**Tendências.** Três tendências principais orientam a evolução do setor. A primeira é a **digitalização da operação predial com IoT e inteligência artificial**: segundo pesquisa da JLL com mais de 1.500 executivos, 92% das empresas já testam IA, mas só 5% atingiram todos os objetivos, e a qualidade dos dados é a principal barreira [<sup>7</sup>](#r7). A segunda é a **descarbonização e a pressão por critérios ESG**: o setor de edificações e construção responde por 32% do consumo global de energia e 34% das emissões globais de CO₂ [<sup>8</sup>](#r8); por isso, clientes e investidores cobram medição contínua e comprovação de metas, com indicadores como o EUI (*Energy Use Intensity*) e o WUI (*Water Use Intensity*) [<sup>1</sup>](#r1). A terceira é a **troca da manutenção preventiva pela preditiva e a especialização** em nichos críticos, como *data centers* e engenharia [<sup>3</sup>](#r3) e [<sup>5</sup>](#r5). As três apontam para o que este projeto propõe: dados confiáveis de operação e consumo para a gestão preditiva e as metas de sustentabilidade.

#### 3.1.1.1. Análise das 5 Forças de Porter

&nbsp;&nbsp;&nbsp;&nbsp;Para entender o ambiente competitivo em que a JLL está inserida, a equipe aplicou o modelo das Cinco Forças de Porter. Segundo Porter [<sup>9</sup>](#r9), a rentabilidade de um setor não depende apenas da disputa entre concorrentes diretos, mas também do poder de barganha de clientes e fornecedores, da ameaça de novos entrantes e da ameaça de produtos ou serviços substitutos. A análise considera o segmento de gestão integrada de *facilities*, usa dados públicos e informações da reunião com a JLL, classifica cada força como baixa, média ou alta e indica como a plataforma pode ajudar em cada uma. A Figura 1 resume a análise.

<div align="center">
<sub>Figura 1 – Análise das 5 Forças de Porter da JLL</sub><br>
<img src="../assets/negocios/5-forcas-porter.png" width="100%"><br>
<sup>Fonte: elaborado pelos autores (2026).</sup>
</div>

&nbsp;&nbsp;&nbsp;&nbsp;Em resumo, a rivalidade e o poder dos clientes são altos. A escala da JLL, as barreiras de entrada e o custo de internalizar a gestão predial protegem sua posição, mas a dependência de parceiros de tecnologia e o surgimento de novas empresas focadas nos dados dos edifícios são pontos de atenção. Uma plataforma própria responde a várias dessas forças ao mesmo tempo.

&nbsp;&nbsp;&nbsp;&nbsp;**Rivalidade entre concorrentes (alta).** A JLL disputa os mesmos clientes com CBRE, Cushman & Wakefield e Colliers, que oferecem serviços muito parecidos. Por isso, na hora de fechar ou renovar um contrato, o preço e o custo final para o cliente pesam bastante. A JLL se destaca pela escala e pelas startups parceiras, que cobram menos que os grandes fabricantes. Além disso, os próprios contratos exigem que a JLL apresente pelo menos uma iniciativa de inovação aos clientes, o que leva a disputa também para o campo da tecnologia. Uma plataforma própria reforça essa vantagem, porque permite levar o monitoramento a clientes grandes e pequenos com um custo mais acessível e mostrar, com dados, a economia gerada.

&nbsp;&nbsp;&nbsp;&nbsp;**Ameaça de novos entrantes (média).** Entrar nesse mercado exige escala, presença em várias regiões, equipes numerosas e relacionamento de longo prazo com os clientes, o que protege a JLL de novos concorrentes com o mesmo pacote de serviços. O risco maior vem de empresas de tecnologia que entram por partes específicas da operação, como monitoramento de consumo, automação e manutenção preditiva. Essas empresas não substituem a JLL na gestão completa dos edifícios, mas podem capturar parte do valor gerado pelos dados de operação. Ter uma solução própria de monitoramento reduz esse espaço e mantém com a JLL o controle sobre as informações dos clientes.

&nbsp;&nbsp;&nbsp;&nbsp;**Poder de barganha dos fornecedores (médio).** De um lado, a JLL tem muitas opções de mão de obra técnica e de empresas subcontratadas de manutenção, limpeza e serviços prediais, o que limita o poder desses fornecedores. De outro, ela depende de parceiros de tecnologia para oferecer o monitoramento IoT aos clientes [<sup>1</sup>](#r1). Para manter o custo baixo, a JLL dá preferência a startups, já que revender equipamentos de grandes fabricantes pode sair duas ou três vezes mais caro para o cliente depois de somadas as taxas e a margem da operação. A empresa mantém uma base de startups parceiras e troca de fornecedor quando um deles deixa de atender ao que o cliente precisa, o que reduz o poder de cada parceiro. Mesmo assim, essa relação tem riscos: uma startup que cresceu atendendo clientes da JLL passou a cobrar, na renovação do contrato, um valor que já não compensava, e alguns parceiros não liberam acesso aos dados por API, o que impede cruzar essas informações com outros sistemas, como o controle de acesso. Por ser própria e modular, a plataforma deste projeto diminui essa dependência e evita que a JLL fique presa a um fornecedor no futuro.

&nbsp;&nbsp;&nbsp;&nbsp;**Poder de barganha dos clientes (alto).** Os clientes são grandes empresas, com contratos longos e de alto valor, que negociam preço, exigem SLAs e metas de desempenho e comparam fornecedores com facilidade. Há casos em que o mesmo cliente divide seu portfólio entre duas prestadoras, cada uma responsável por uma região do país, e avalia uma em relação à outra. O que mais pesa para eles é o risco de parar a operação: uma falha no ar-condicionado de um galpão logístico ou de um *data center*, por exemplo, pode interromper o trabalho e gerar prejuízo em pouco tempo. Clientes e investidores também cobram redução de custos e comprovação de metas ambientais, como as exigidas pela certificação LEED [<sup>1</sup>](#r1). Por outro lado, trocar de prestador envolve custos e riscos de transição, o que dá alguma estabilidade aos contratos em andamento. Nesse cenário, mostrar com dados a economia gerada e as falhas evitadas fortalece a JLL na hora de negociar e de renovar contratos.

&nbsp;&nbsp;&nbsp;&nbsp;**Ameaça de produtos substitutos (média).** O principal substituto dos serviços da JLL é o próprio cliente cuidar da gestão de seus prédios com uma equipe interna (*in-house*) ou contratar cada serviço diretamente com fornecedores especializados, sem uma gestora integrada. O cliente também pode comprar sistemas de monitoramento direto dos fabricantes ou de startups. Ainda assim, internalizar a gestão exige formar equipes especializadas, administrar vários fornecedores e montar relatórios de consumo e de sustentabilidade, algo caro e difícil de fazer sem a escala da JLL. A solução reforça esse diferencial ao reunir manutenção, consumo e sustentabilidade em um só lugar.

### 3.1.2. Análise SWOT (sprint 1)	

&nbsp;&nbsp;&nbsp;&nbsp;A análise SWOT organiza, em quatro quadrantes, os fatores que influenciam a atuação de uma empresa. Forças (*Strengths*) e fraquezas (*Weaknesses*) são aspectos internos, que dependem da própria JLL. Oportunidades (*Opportunities*) e ameaças (*Threats*) são aspectos externos, que vêm do mercado, dos clientes e dos concorrentes. A análise usa os dados das seções 3.1.1 e 3.1.1.1 e da reunião de *kickoff* com a JLL. A Figura 2 apresenta a matriz.

<div align="center">
<sub>Figura 2 – Análise SWOT da JLL</sub><br>
<img src="../assets/negocios/analise-swot.png" width="100%"><br>
<sup>Fonte: elaborado pelos autores (2026).</sup>
</div>

&nbsp;&nbsp;&nbsp;&nbsp;**Forças.** A principal força da JLL é a escala. A empresa faturou US$ 26,1 bilhões em 2025, a segunda maior receita entre as consultorias do setor, e US$ 20,0 bilhões desse total vieram de contratos de gestão predial, que cresceram 11% no ano [<sup>6</sup>](#r6). Essa receita é recorrente e dá estabilidade ao negócio. A operação de *Workplace Management* gerencia 264 mil *sites* com 53 mil profissionais de *facilities* e 20 mil especialistas em engenharia e tecnologia [<sup>1</sup>](#r1). A JLL também mantém uma base de startups parceiras, que permite levar tecnologia aos clientes a um custo menor do que o dos grandes fabricantes.

&nbsp;&nbsp;&nbsp;&nbsp;**Fraquezas.** Na maioria dos edifícios gerenciados, o consumo de água e energia ainda é apurado de forma manual e descentralizada, e a manutenção segue cronogramas fixos, sem considerar a condição real dos equipamentos [<sup>1</sup>](#r1). O monitoramento IoT existe em poucos projetos e depende de parceiros terceiros, alguns dos quais não liberam acesso aos dados por API. Com os dados fragmentados, fica difícil comparar o desempenho entre edifícios e comprovar metas ambientais, como as exigidas pelo LEED.

&nbsp;&nbsp;&nbsp;&nbsp;**Oportunidades.** O setor passa por uma digitalização com IoT e inteligência artificial, em que a qualidade dos dados é a principal barreira [<sup>7</sup>](#r7), e clientes e investidores cobram cada vez mais metas ESG e certificações como o LEED [<sup>8</sup>](#r8). Há ainda a transição da manutenção preventiva para a preditiva, o crescimento de nichos críticos, como *data centers* [<sup>3</sup>](#r3), e uma grande base de clientes que ainda não tem monitoramento.

&nbsp;&nbsp;&nbsp;&nbsp;**Ameaças.** A rivalidade é alta: CBRE, Cushman & Wakefield e Colliers oferecem serviços parecidos e disputam os mesmos clientes [<sup>3, 4, 5</sup>](#r3). Os clientes têm alto poder de negociação. Startups de tecnologia entram por partes da operação, como monitoramento e manutenção preditiva, e podem capturar o valor dos dados dos edifícios. Já os parceiros de tecnologia podem aumentar preços na renovação ou restringir o acesso aos dados, como já aconteceu com a JLL.

&nbsp;&nbsp;&nbsp;&nbsp;Em resumo, a JLL tem escala e contratos estáveis, mas ainda depende de processos manuais e de parceiros para monitorar os edifícios. A plataforma proposta aproveita a escala da JLL e a demanda por manutenção preditiva e por ESG para reduzir a dependência de fornecedores e mostrar aos clientes, com dados, a economia gerada.

### 3.1.3. Descrição da Solução a ser Desenvolvida (sprint 1)	

#### 3.1.3.1 Qual é o problema a ser resolvido

&nbsp;&nbsp;&nbsp;&nbsp;Na maioria dos edifícios gerenciados pela JLL, o acompanhamento dos equipamentos críticos e do consumo de água e energia ainda é feito de forma manual e descentralizada [<sup>1</sup>](#r1). As manutenções seguem cronogramas preventivos fixos e recomendações genéricas dos fabricantes, sem levar em conta como cada equipamento está de fato operando. Com isso, há manutenções feitas antes da hora, falhas que aparecem sem aviso e demora para perceber vazamentos e desperdícios.

&nbsp;&nbsp;&nbsp;&nbsp;Esse modelo pesa tanto para os clientes quanto para a própria JLL. Para o cliente, uma falha no ar-condicionado de um galpão logístico ou de um *data center* pode parar a operação e gerar prejuízo em pouco tempo, além do custo dos reparos emergenciais. Para a JLL, os dados fragmentados dificultam comparar o desempenho entre edifícios e comprovar as metas ambientais exigidas por certificações como o LEED, justamente os resultados que os clientes cobram na hora de negociar e renovar contratos.

&nbsp;&nbsp;&nbsp;&nbsp;Há ainda um problema de dependência. Hoje, a JLL oferece monitoramentos por meio de parceiros terceiros, em um número pequeno de projetos [<sup>1</sup>](#r1). Segundo a própria JLL, essa relação já trouxe aumento de preço na renovação e falta de acesso aos dados por API, e comprar a solução de grandes fabricantes sai mais caro para o cliente (seção 3.1.1.1).

#### 3.1.3.2 Qual a solução proposta (visão de negócios)

&nbsp;&nbsp;&nbsp;&nbsp;A solução é a EcoFluxo, uma plataforma própria de Internet das Coisas (IoT) para a gestão predial, que reúne em um só lugar o monitoramento dos equipamentos críticos, o consumo de água e energia e os indicadores de sustentabilidade dos edifícios gerenciados pela JLL. Sensores instalados nos sistemas de climatização (HVAC), *chillers*, bombas e quadros elétricos medem continuamente grandezas como temperatura, corrente elétrica, vibração e consumo, e enviam esses dados para a plataforma. A instalação é não invasiva, ou seja, não exige abrir ou perfurar os equipamentos, o que preserva a garantia dos fabricantes.

&nbsp;&nbsp;&nbsp;&nbsp;Com esses dados, a plataforma identifica cedo sinais de desgaste, funcionamento fora do normal ou consumo atípico e avisa a equipe responsável antes que o problema vire uma falha. Assim, a manutenção passa a considerar a condição real de cada equipamento. Os mesmos dados alimentam relatórios de consumo e de sustentabilidade padronizados, que permitem comparar o desempenho entre edifícios.

&nbsp;&nbsp;&nbsp;&nbsp;Por ser própria e modular, a plataforma pode ser implantada aos poucos, de acordo com o nível de maturidade tecnológica de cada cliente, e diminui a dependência da JLL em relação a fornecedores externos [<sup>1</sup>](#r1). Ela também foi pensada para conviver com os processos que a JLL já usa: gera alertas e uma ficha técnica para o atendimento, mas não substitui o sistema de chamados da empresa. Além disso, enquanto não houver tarifas de energia e água homologadas, o impacto dos desperdícios é apresentado em kWh e m³, e não em reais.

#### 3.1.3.3 Como a solução proposta deverá ser utilizada

&nbsp;&nbsp;&nbsp;&nbsp;A plataforma será usada por três perfis da operação de *facilities*, cada um com uma visão adequada à sua rotina, conforme as personas apresentadas na seção 3.2.1.

&nbsp;&nbsp;&nbsp;&nbsp;O **Técnico de Manutenção** usa a plataforma pelo celular, em campo. Ele recebe em tempo real uma fila de alertas com os equipamentos que apresentaram anomalia, confirma que viu o alerta, vai até o equipamento e registra o atendimento na ficha técnica gerada pela plataforma.

&nbsp;&nbsp;&nbsp;&nbsp;O **Coordenador de *Facilities*** acompanha, pelo computador, o estado dos equipamentos e o consumo de água e energia de cada edifício em painéis com os dados consolidados do dia anterior. Ele usa essas informações para priorizar alertas, planejar manutenções e distribuir as demandas entre os técnicos. Se um alerta ficar 30 minutos sem que o técnico confirme o recebimento, a plataforma o eleva para crítico e avisa o coordenador.

&nbsp;&nbsp;&nbsp;&nbsp;O **Consultor de Sustentabilidade** usa os indicadores de consumo de energia e água por colaborador e por metro quadrado para comparar o desempenho entre os edifícios do portfólio. Ele também exporta o histórico de dados em planilha para montar relatórios ESG e reunir evidências para certificações como o LEED.

#### 3.1.3.4 Quais os benefícios trazidos pela solução proposta

&nbsp;&nbsp;&nbsp;&nbsp;Os benefícios respondem aos problemas da seção 3.1.3.1 e se dividem em quatro dimensões.

&nbsp;&nbsp;&nbsp;&nbsp;**Operacional.** Com o monitoramento contínuo e os alertas precoces, a equipe identifica anomalias antes que elas virem falhas e reduz o risco de parada dos equipamentos críticos, que é a principal preocupação dos clientes.

&nbsp;&nbsp;&nbsp;&nbsp;**Financeiro.** Menos manutenções corretivas emergenciais, menos preventivas feitas antes da hora e a detecção mais rápida de vazamentos e desperdícios de água e energia reduzem o custo operacional pago pelo cliente.

&nbsp;&nbsp;&nbsp;&nbsp;**Ambiental.** A medição contínua e padronizada do consumo facilita comparar edifícios, acompanhar metas de redução de consumo e comprovar os requisitos de certificações como o LEED.

&nbsp;&nbsp;&nbsp;&nbsp;**Estratégico.** Ter uma plataforma própria reduz a dependência da JLL em relação a startups e fabricantes, mantém com a empresa o controle sobre os dados dos clientes e permite levar o monitoramento a mais clientes com um custo menor. Com dados sobre a economia gerada e as falhas evitadas, a JLL ganha argumentos para negociar e renovar contratos em um mercado disputado.

&nbsp;&nbsp;&nbsp;&nbsp;Esses benefícios ainda são esperados e serão medidos conforme a seção 3.1.3.5.

#### 3.1.3.5 Qual será o critério de sucesso e qual medida será utilizada para o avaliar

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

&nbsp;&nbsp;&nbsp;&nbsp;As medidas serão verificadas primeiro nos testes do protótipo (seção 3.4) e depois na validação com as equipes técnicas e os gestores de *facilities* da JLL, prevista no TAPI [<sup>1</sup>](#r1). As metas de 95% e 80% foram propostas pela equipe e serão confirmadas com a JLL. Já a redução de custos e de consumo, citada na seção 3.1.3.4, só poderá ser medida depois que a solução for implantada em edifícios reais, comparando os indicadores antes e depois da instalação. 
	
### 3.1.4. Value Proposition Canvas (sprint 1)	

&nbsp;&nbsp;&nbsp;&nbsp;O *Value Proposition Canvas* mostra se uma solução atende, de fato, ao que o cliente precisa. Ele tem dois lados. O perfil do cliente reúne as tarefas que ele tenta realizar, as dores que atrapalham essas tarefas e os ganhos que ele espera ter. O mapa de valor reúne os produtos e serviços oferecidos, como eles aliviam essas dores e como criam esses ganhos [<sup>10</sup>](#r10). Neste canvas, o cliente é a operação de *facilities* da JLL, representada pelas três personas (seção 3.2.1). Quando o canvas fala em evitar paradas ou reduzir custos, refere-se aos edifícios dos clientes da JLL, que ela precisa atender bem para renovar os contratos. A Figura 3 apresenta o canvas.

<div align="center">
<sub>Figura 3 – Value Proposition Canvas da plataforma EcoFluxo</sub><br>
<img src="../assets/negocios/canvas-proposta-valor.png" width="100%"><br>
<sup>Fonte: elaborado pelos autores (2026).</sup>
</div>

&nbsp;&nbsp;&nbsp;&nbsp;**Perfil do cliente.** A principal tarefa da equipe de *facilities* da JLL é manter funcionando os equipamentos críticos dos edifícios que ela administra, como climatização, *chillers*, bombas e quadros elétricos, porque uma parada pode interromper a operação dos clientes da JLL. Além disso, ela precisa planejar as manutenções, acompanhar o consumo de água e energia, comparar os edifícios do portfólio e reunir evidências para relatórios ESG e certificações como o LEED. As dores vêm da forma como isso é feito hoje: o consumo é apurado de forma manual e descentralizada, a manutenção segue um calendário fixo e as falhas e os vazamentos só são percebidos depois que acontecem [<sup>1</sup>](#r1). Soma-se a isso a dependência de parceiros de tecnologia (seção 3.1.3.1). Os ganhos que a JLL espera são saber de um problema antes que ele vire falha, ter indicadores padronizados entre os edifícios e mostrar aos seus clientes, com dados, a economia gerada e as falhas evitadas, o que fortalece a empresa na hora de renovar contratos.

&nbsp;&nbsp;&nbsp;&nbsp;**Mapa de valor.** O mapa de valor foi montado a partir dos requisitos funcionais (seção 3.3.1) e das regras de negócio (seção 3.3.2) do MVP. A solução combina sensores não invasivos que medem temperatura, corrente, vibração e consumo de água e energia (RF04), painéis web com o histórico dos equipamentos e do consumo (RF11), uma fila de alertas para os técnicos, acessível pelo celular (RF08), uma ficha técnica para o atendimento (RF09) e a exportação dos dados em arquivo .csv (RF13). Para aliviar as dores, a plataforma mede o consumo de forma contínua e automática, classifica cada equipamento como normal, em atenção, crítico ou desconectado (RF07) e gera um alerta quando uma leitura sai dos limites cadastrados para aquele equipamento (RF08). Para que os dados sejam confiáveis, a plataforma também separa as leituras com defeito de sensor e guarda as medições quando a rede cai (RF03 e RF06). Para criar ganhos, ela consolida os dados do dia anterior para o planejamento (RF10), mostra o efeito das falhas no consumo em kWh e m³ (RN06) e compara os edifícios com indicadores de consumo por colaborador e por metro quadrado (RF12).

&nbsp;&nbsp;&nbsp;&nbsp;Cada dor do perfil do cliente tem pelo menos um alívio correspondente no mapa de valor, e os ganhos esperados estão ligados a funções que a plataforma vai oferecer. A manutenção preditiva completa, com avisos alinhados aos ciclos de manutenção preventiva da JLL (RN04), fica para depois do MVP. Por isso, esse encaixe ainda precisa ser confirmado nos testes do protótipo e nas validações com a JLL.

### 3.1.5. Matriz de Riscos (sprint 1)

&nbsp;&nbsp;&nbsp;&nbsp;A Matriz de Riscos da plataforma EcoFluxo identifica e avalia as ameaças e oportunidades que podem influenciar o desenvolvimento do protótipo.

&nbsp;&nbsp;&nbsp;&nbsp;A matriz segue as diretrizes da ISO 31000:2018 e as boas práticas de gerenciamento de riscos do Project Management Institute [<sup>11, 12</sup>](#r11).

&nbsp;&nbsp;&nbsp;&nbsp;As ameaças envolvem qualidade dos dados, integração dos sistemas, segurança da informação, infraestrutura, organização da equipe e prazos. As oportunidades envolvem acesso antecipado aos dados da JLL, integração e validação antecipadas, troca de conhecimento e reaproveitamento de soluções.

&nbsp;&nbsp;&nbsp;&nbsp;Cada risco foi classificado por probabilidade (10% muito baixa, 30% baixa, 50% moderada, 70% alta e 90% muito alta) e por impacto (de muito baixo a muito alto). São estimativas iniciais, revisadas a cada sprint. A Figura 4 apresenta a matriz.

<div align="center">
<sub>Figura 4 – Matriz de Riscos</sub><br>
<img src="../assets/negocios/matriz_de_risco.png" width="100%"><br>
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

### 3.1.6. Política de Privacidade de acordo com a LGPD (sprint 1)

&nbsp;&nbsp;&nbsp;&nbsp;A Política de Privacidade da plataforma EcoFluxo apresenta as diretrizes de utilização e proteção dos dados empregados no protótipo acadêmico desenvolvido pelo Inteli em parceria com a JLL. O documento considera os princípios de finalidade, necessidade, transparência e segurança estabelecidos pela Lei Geral de Proteção de Dados Pessoais (LGPD), Lei nº 13.709/2018 [<sup>13</sup>](#r13).

#### 3.1.6.1 Informações gerais sobre a empresa / organização

&nbsp;&nbsp;&nbsp;&nbsp;A EcoFluxo é um protótipo acadêmico desenvolvido pelo grupo HydroVolt, formado por estudantes do Inteli, em parceria com a JLL. A solução tem como objetivo monitorar equipamentos e o consumo de recursos prediais, disponibilizando informações para técnicos de manutenção, coordenadores de *facilities* e consultores de sustentabilidade por meio de uma aplicação web responsiva.

#### 3.1.6.2 Informações sobre o tratamento de dados

&nbsp;&nbsp;&nbsp;&nbsp;O projeto utilizará dados reais de sensores fornecidos pela JLL para desenvolver e testar as funcionalidades de monitoramento. Os usuários do protótipo serão fictícios, evitando a coleta intencional de dados pessoais reais. Caso os dados operacionais permitam identificar pessoas, seu tratamento deverá observar as disposições da LGPD [<sup>13</sup>](#r13).

#### 3.1.6.3 Quais são os dados coletados

&nbsp;&nbsp;&nbsp;&nbsp;Serão utilizados dados de sensores, como temperatura, vibração, corrente elétrica e consumo de água e energia, além da contagem de pessoas nos ambientes. Essa contagem é feita por um sensor de distância, sem câmera, e registra apenas o número de pessoas, sem identificar ninguém. Para autenticação, serão criadas três contas fictícias, correspondentes aos perfis Técnico de Manutenção, Coordenador de *Facilities* e Consultor de Sustentabilidade, com e-mail e senha. Além dos dados informados pelo usuário, os serviços de hospedagem podem registrar automaticamente o endereço IP, o navegador utilizado e a data e o horário de cada acesso.

#### 3.1.6.4 Onde os dados são coletados

&nbsp;&nbsp;&nbsp;&nbsp;Os dados operacionais serão fornecidos pela JLL, a partir de seus sensores e sistemas de monitoramento. As informações dos usuários fictícios serão cadastradas pela equipe de desenvolvimento para realização dos testes.

#### 3.1.6.5 Para quais finalidades os dados serão utilizados

&nbsp;&nbsp;&nbsp;&nbsp;Os dados coletados pela plataforma EcoFluxo possuem finalidades operacionais e de governança estritas, amparadas por bases legais específicas da LGPD [<sup>13</sup>](#r13) e do Marco Civil da Internet (Lei nº 12.965/2014):
1. **Dados Operacionais de Telemetria (vazão, volume, corrente, temperatura, vibração e ocupação):** Coletados sob a base legal do **Legítimo Interesse** (Art. 7º, IX da LGPD) e execução contratual com a JLL, com a finalidade exclusiva de monitorar o funcionamento de maquinários prediais críticos, analisar o balanço hídrico/energético, detectar precocemente vazamentos e anomalias mecânicas, disparar alertas técnicos e gerar relatórios de sustentabilidade e ESG.
2. **Registros de Conexão e Acesso à Aplicação (endereço IP, porta lógica, data, horário, identificador de sessão e rotas acessadas):** Coletados sob a base legal de **Cumprimento de Obrigação Legal** (Art. 7º, II da LGPD c/c **Art. 15 da Lei nº 12.965/2014 — Marco Civil da Internet**), com a finalidade estrita de rastrear acessos administrativos, mitigar incidentes de segurança cibernética, assegurar a integridade da plataforma e manter registro probatório de intervenções críticas nos equipamentos monitorados.

#### 3.1.6.6 Onde os dados ficam armazenados 

&nbsp;&nbsp;&nbsp;&nbsp;Os dados da aplicação serão armazenados no Supabase, enquanto a plataforma web será hospedada na Vercel. O acesso às informações deverá ser restrito aos usuários e responsáveis autorizados, conforme as permissões estabelecidas no sistema.

#### 3.1.6.7 Qual o período de armazenamento dos dados (retenção) e condições de descarte

&nbsp;&nbsp;&nbsp;&nbsp;O ciclo de vida dos dados na plataforma EcoFluxo obedece a políticas formais de retenção e descarte automatizado:
1. **Registros de Conexão e Acesso à Aplicação:** São retidos pelo período estrito de **6 meses (180 dias)**, em cumprimento obrigatório ao Artigo 15 da Lei nº 12.965/2014 (Marco Civil da Internet). Ao término desse prazo, os logs de acesso são descartados de forma definitiva e automatizada por meio de rotinas agendadas (*cron jobs*) de expurgo no banco de dados.
2. **Séries Temporais de Telemetria dos Sensores:** Os dados brutos de alta frequência são mantidos por até **12 meses** para subsidiar curvas de sazonalidade e auditorias energéticas/hídricas anuais da JLL. Após esse período, as leituras brutas passam por processo de agregação estatística (médias mensais) e desvinculação completa de quaisquer metadados de identificação física ou privativa, tornando-os permanentemente anonimizados nos termos do Art. 12 da LGPD.
3. **Credenciais e Cadastros de Operadores:** São retidos apenas durante a vigência do contrato ou prestação de serviços com a JLL, sendo eliminados de forma segura em até **30 dias** após o encerramento do vínculo ou revogação formal de acesso solicitada pelo gestor predial.

#### 3.1.6.8 Uso de cookies e/ou tecnologias semelhantes

&nbsp;&nbsp;&nbsp;&nbsp;A plataforma utilizará cookies para autenticação. Após o login com e-mail e senha, o token JWT será armazenado em um cookie com atributo HttpOnly, que impede sua leitura direta por scripts executados no navegador. Não está prevista a utilização de cookies para publicidade ou rastreamento comercial [<sup>14</sup>](#r14).

#### 3.1.6.9 Com quem esses dados são compartilhados (parceiros, fornecedores, subcontratados)

&nbsp;&nbsp;&nbsp;&nbsp;Os dados serão utilizados pela equipe acadêmica responsável pelo desenvolvimento e pela JLL, conforme as autorizações do projeto. O Supabase e a Vercel serão utilizados como fornecedores de infraestrutura tecnológica. Não está previsto o compartilhamento público dos dados operacionais reais.

&nbsp;&nbsp;&nbsp;&nbsp;Os dados operacionais fornecidos pela JLL serão utilizados exclusivamente para as finalidades acadêmicas autorizadas. O acesso aos arquivos e códigos que contenham informações restritas deverá ser limitado aos integrantes autorizados do projeto, não sendo permitida sua divulgação pública sem autorização da empresa parceira.

#### 3.1.6.10 Informações sobre medidas de segurança adotadas pela empresa

&nbsp;&nbsp;&nbsp;&nbsp;A plataforma utilizará autenticação por e-mail e senha, com tokens JWT armazenados em cookies HttpOnly, além de controle de acesso conforme os perfis Técnico de Manutenção, Coordenador de *Facilities* e Consultor de Sustentabilidade. Os dados serão armazenados no Supabase, enquanto a aplicação será hospedada na Vercel.

&nbsp;&nbsp;&nbsp;&nbsp;Como medidas complementares, deverão ser adotadas a proteção das credenciais, a utilização de conexões HTTPS, a restrição de acesso ao banco de dados e o controle de permissões dos usuários. Essas práticas estão relacionadas às medidas de segurança previstas no artigo 46 da LGPD [<sup>13</sup>](#r13).

#### 3.1.6.11 Orientações sobre como a empresa/organização atende aos direitos dos usuários

&nbsp;&nbsp;&nbsp;&nbsp;Em conformidade com o Artigo 18 da LGPD [<sup>13</sup>](#r13), todo titular de dados (como operadores da JLL e técnicos de manutenção cadastrados na plataforma) tem assegurado o direito de obter, mediante requisição expressa: (i) confirmação da existência de tratamento; (ii) acesso aos dados; (iii) correção de dados incompletos, inexatos ou desatualizados; (iv) anonimização, bloqueio ou eliminação de dados desnecessários ou excessivos; e (v) revogação do consentimento, quando aplicável.

#### 3.1.6.12 Informações sobre como o titular de dados pode solicitar e exercer os seus direitos

&nbsp;&nbsp;&nbsp;&nbsp;Para exercer qualquer um dos direitos previstos no Art. 18 da LGPD, o titular deve encaminhar solicitação formal ao canal centralizado de privacidade do projeto:
- **E-mail do Canal de Privacidade:** `privacidade.ecofluxo@hydrovolt.com.br` (com cópia para a encarregada acadêmica designada).
- **Procedimento e SLA de Atendimento:** O titular recebe confirmação imediata de recebimento do protocolo em até **24 horas úteis**. A manifestação formal e o fornecimento de relatório conclusivo ou execução da exclusão/correção requerida serão cumpridos em no máximo **15 dias corridos**, em estrita observância ao **Artigo 19, inciso II da LGPD**.

#### 3.1.6.13 Informações de contato do Data Protection Officer (DPO) ou encarregado de proteção de dados da organização

&nbsp;&nbsp;&nbsp;&nbsp;Em consonância com o Artigo 41 da LGPD [<sup>15</sup>](#r15), a equipe estabelece a governança de privacidade e indica o ponto de contato formal do Encarregado pelo Tratamento de Dados Pessoais (DPO):

- **Encarregada de Proteção de Dados (DPO Acadêmica):** Nathiele Laisa de Mello Gonçalves  
- **E-mail Institucional:** nathiele.goncalves@sou.inteli.edu.br  
- **Canal de Privacidade do Projeto:** privacidade.ecofluxo@hydrovolt.com.br  

&nbsp;&nbsp;&nbsp;&nbsp;O Encarregado atua como canal de comunicação entre a equipe de desenvolvimento da EcoFluxo, os operadores da JLL e a Autoridade Nacional de Proteção de Dados (ANPD), sendo responsável por acolher comunicações, orientar a equipe quanto às práticas de segurança da informação e adotar as providências cabíveis para o pleno cumprimento da legislação.

&nbsp;&nbsp;&nbsp;&nbsp;Esta Política de Privacidade poderá ser atualizada ao longo do desenvolvimento do protótipo, especialmente caso ocorram alterações nas funcionalidades, nos dados utilizados, nas tecnologias de armazenamento ou nas medidas de segurança adotadas. As atualizações serão registradas na documentação do projeto.


### 3.1.7. Bill of Material (BOM) (sprint 1)

&nbsp;&nbsp;&nbsp;&nbsp;O BOM (Bill of Material) é a lista completa dos materiais necessários para construir o produto. Neste projeto, ele detalha os componentes do protótipo físico da plataforma EcoFluxo, com quantidade, referência no esquema, modelo e valor estimado de cada item. As Tabelas 2 e 3 reproduzem o template de BOM fornecido, adaptado ao protótipo.

#### Escopo do BOM

&nbsp;&nbsp;&nbsp;&nbsp;O BOM refere-se ao **protótipo de bancada**, que reproduz fisicamente o circuito validado no simulador Wokwi (seção 3.4.1) e o complementa com os sensores reais previstos no requisito RF04. O desenvolvimento do projeto passa por três níveis de maturidade:

1. **Protótipo simulado (Wokwi):** o ESP32 lê entradas simuladas (botões e potenciômetro), aciona LEDs de estado e exibe informações em um display LCD. Serve para validar a lógica do firmware, os estados de alerta e as mensagens, sem depender de sensores físicos.
2. **Protótipo de bancada (escopo deste BOM):** o mesmo circuito montado em protoboard, com sensores reais para corrente elétrica (SCT-013), temperatura (DS18B20), vibração (MPU-6050), vazão de água (YF-S201), nível de reservatório (HC-SR04), temperatura, umidade e pressão do ambiente (BME280), que permite relacionar o consumo do ar-condicionado ou do aquecimento às condições do ambiente, e contagem de pessoas (VL53L1X), que associa o consumo de energia da climatização à ocupação e alimenta os indicadores por colaborador (RF12). Um módulo relé aciona uma minibomba, o que permite gerar fluxo de água para a demonstração do sensor de vazão.
3. **Instalação em campo:** aplicação em ativos reais dos edifícios gerenciados pela JLL (HVAC, bombas e quadros elétricos). Esse nível está fora do escopo do MVP, conforme o TAPI [<sup>1</sup>](#r1), que prevê o uso de dispositivos de referência na validação técnica do piloto.

#### Critérios de escolha dos componentes

&nbsp;&nbsp;&nbsp;&nbsp;A seleção dos itens partiu de três critérios: (i) cobrir as grandezas exigidas pelo MVP do TAPI [<sup>1</sup>](#r1), que são consumo de água, temperatura, corrente elétrica e vibração, com geração de alertas e exportação de dados; (ii) reaproveitar o material que a equipe já possui; e (iii) limitar a compra ao mínimo necessário, dado o orçamento restrito do projeto.

&nbsp;&nbsp;&nbsp;&nbsp;Como o protótipo é montado em protoboard, sem placa de circuito impresso, as categorias do template foram adaptadas. Em vez de capacitores e circuitos integrados SMD, os itens estão organizados por função: microcontrolador, sensores, atuador e demonstração de água, sinalização e interface, componentes passivos e diversos. A coluna de referências usa os mesmos identificadores do esquema do Wokwi (E01 a E06 e S01 a S07), de modo que cada linha da lista corresponde a um ponto do circuito.

#### Lista de componentes

<div align="center">
<sub>Tabela 2 – Identificação do BOM</sub>
</div>

| Campo | Valor |
|---|---|
| **Título do projeto** | EcoFluxo - Plataforma IoT para Gestão de Facilities (JLL) |
| **Autor** | Grupo HydroVolt |
| **Número do documento** | S/N |
| **Revisão** | 0.0 |
| **Total de componentes do protótipo** | 50 |

<div align="center">
<sup>Fonte: elaborado pelos autores (2026).</sup>
</div>

<div align="center">
<sub>Tabela 3 – Lista de componentes do protótipo de bancada</sub>
</div>

| Item | Qtd. | Referência | Código do componente (fabricante) | Fornecedor / Distribuidor | Data Cotação | Link / Referência da Cotação | Valor do componente (R$) | Valor unitário estimado (R$) |
| --- | ---: | --- | --- | --- | :---: | :--- | ---: | ---: |
| **Microcontrolador** | | | | | | | | |
| ESP32 DevKit (30/38 pinos) | 1 | U1 | ESP32-DevKitC / ESP-WROOM-32 | CurtoCircuito | 28/10/2026 | [curtocircuito.com.br/esp32](https://curtocircuito.com.br) | 50,00 | 50,00 |
| *Somatório* | — | — | — | — | — | — | **50,00** | — |
| **Sensores** | | | | | | | | |
| Sensor de corrente não invasivo SCT-013 | 1 | SCT1 | SCT-013 | Robocore | 28/10/2026 | [robocore.net/sct013](https://robocore.net) | 55,00 | 55,00 |
| Sensor de vazão de água YF-S201 (1/2") | 1 | FS1 | YF-S201 | Baú da Eletrônica | 28/10/2026 | [baudaeletronica.com.br/yfs201](https://baudaeletronica.com.br) | 30,00 | 30,00 |
| Sensor de temperatura, umidade e pressão do ambiente BME280 (GY-BME280) | 1 | ENV1 | BME280 / GY-BME280 (I2C 0x76 ou 0x77) | CurtoCircuito | 28/10/2026 | [curtocircuito.com.br/bme280](https://curtocircuito.com.br) | 30,00 | 30,00 |
| Sensor de temperatura DS18B20 com sonda à prova d'água | 1 | T1 | DS18B20 (sonda inox/cabo 1 m) | Eletrogate | 28/10/2026 | [eletrogate.com/ds18b20](https://eletrogate.com) | 12,90 | 12,90 |
| Acelerômetro/giroscópio MPU-6050 (GY-521) | 1 | VIB1 | MPU-6050 / GY-521 (I2C 0x68) | Baú da Eletrônica | 28/10/2026 | [baudaeletronica.com.br/mpu6050](https://baudaeletronica.com.br) | 18,00 | 18,00 |
| Sensor ultrassônico de nível de reservatório HC-SR04 | 1 | US1 | HC-SR04 | CurtoCircuito | 28/10/2026 | [curtocircuito.com.br/hcsr04](https://curtocircuito.com.br) | 12,00 | 12,00 |
| Sensor de distância a laser VL53L1X (ToF) para contagem de pessoas | 1 | TOF1 | VL53L1X (I2C 0x29) | Robocore | 28/10/2026 | [robocore.net/vl53l1x](https://robocore.net) | 70,00 | 70,00 |
| *Somatório* | — | — | — | — | — | — | **227,90** | — |
| **Atuador e demonstração de água** | | | | | | | | |
| Módulo relé 1 canal 5V | 1 | K1 | Módulo relé 5V 1 canal (JQC-3FF) | CurtoCircuito | 28/10/2026 | [curtocircuito.com.br/rele-5v](https://curtocircuito.com.br) | 8,00 | 8,00 |
| Minibomba de água submersível 3-6V | 1 | P1 | Minibomba DC 3-6V (tipo JT-180) | Eletrogate | 28/10/2026 | [eletrogate.com/bomba-jt180](https://eletrogate.com) | 15,00 | 15,00 |
| Mangueira de silicone transparente (1 m) | 1 | - | Mangueira silicone ~6-8 mm | Mercado Livre / Varejo | 28/10/2026 | [mercadolivre.com.br](https://mercadolivre.com.br) | 8,00 | 8,00 |
| Adaptador espigão rosca 1/2" para mangueira | 2 | - | Conexão espigão 1/2" BSP | Leroy Merlin | 28/10/2026 | [leroymerlin.com.br](https://leroymerlin.com.br) | 10,00 | 5,00 |
| Diodo 1N4007 (proteção da bomba) | 1 | D1 | 1N4007 | Baú da Eletrônica | 28/10/2026 | [baudaeletronica.com.br/1n4007](https://baudaeletronica.com.br) | 0,30 | 0,30 |
| Fonte USB 5V 2A independente (bomba) | 1 | - | Carregador USB 5V 2A | CurtoCircuito | 28/10/2026 | [curtocircuito.com.br/fonte-5v](https://curtocircuito.com.br) | 20,00 | 20,00 |
| Reservatório (garrafa PET 2 L ou balde pequeno) | 1 | - | Recipiente reaproveitado | Reaproveitamento | 28/10/2026 | Material de Laboratório | 0,00 | 0,00 |
| *Somatório* | — | — | — | — | — | — | **61,30** | — |
| **Sinalização e interface** | | | | | | | | |
| LED 5mm verde - S01 Normal | 1 | S01 | LED 5mm difuso verde | CurtoCircuito | 28/10/2026 | [curtocircuito.com.br/led-verde](https://curtocircuito.com.br) | 0,30 | 0,30 |
| LED 5mm amarelo - S02 Alerta | 1 | S02 | LED 5mm difuso amarelo | CurtoCircuito | 28/10/2026 | [curtocircuito.com.br/led-amarelo](https://curtocircuito.com.br) | 0,30 | 0,30 |
| LED 5mm vermelho - S03 Crítico/Falha | 1 | S03 | LED 5mm difuso vermelho | CurtoCircuito | 28/10/2026 | [curtocircuito.com.br/led-vermelho](https://curtocircuito.com.br) | 0,30 | 0,30 |
| LED 5mm azul - S04 Comunicação | 1 | S04 | LED 5mm difuso azul | CurtoCircuito | 28/10/2026 | [curtocircuito.com.br/led-azul](https://curtocircuito.com.br) | 0,30 | 0,30 |
| LED 5mm branco - S06 Água | 1 | S06 | LED 5mm branco | CurtoCircuito | 28/10/2026 | [curtocircuito.com.br/led-branco](https://curtocircuito.com.br) | 0,50 | 0,50 |
| Botão táctil (push button) 6x6mm | 5 | E01 a E05 | Chave táctil 6x6x5mm | Baú da Eletrônica | 28/10/2026 | [baudaeletronica.com.br/push-button](https://baudaeletronica.com.br) | 2,00 | 0,40 |
| Potenciômetro 10kΩ (carga simulada) | 1 | E06 | Trimpot/pot linear B10K | Baú da Eletrônica | 28/10/2026 | [baudaeletronica.com.br/pot-10k](https://baudaeletronica.com.br) | 3,00 | 3,00 |
| Display LCD 16x2 (HD44780) | 1 | S07 | LCD 1602 (fundo azul) | CurtoCircuito | 28/10/2026 | [curtocircuito.com.br/lcd1602](https://curtocircuito.com.br) | 20,00 | 20,00 |
| Módulo adaptador I2C para LCD (PCF8574) | 1 | S07 | PCF8574 backpack (I2C 0x27) | CurtoCircuito | 28/10/2026 | [curtocircuito.com.br/pcf8574](https://curtocircuito.com.br) | 8,00 | 8,00 |
| *Somatório* | — | — | — | — | — | — | **34,70** | — |
| **Componentes passivos** | | | | | | | | |
| Resistor 330Ω 1/4W (LEDs) | 5 | R1 a R5 | Resistor 330Ω 5% | Baú da Eletrônica | 28/10/2026 | [baudaeletronica.com.br/res-330r](https://baudaeletronica.com.br) | 0,50 | 0,10 |
| Resistor 10kΩ 1/4W (bias do SCT-013) | 2 | R6, R7 | Resistor 10kΩ 5% | Baú da Eletrônica | 28/10/2026 | [baudaeletronica.com.br/res-10k](https://baudaeletronica.com.br) | 0,20 | 0,10 |
| Resistor 4,7kΩ 1/4W (pull-up DS18B20) | 1 | R8 | Resistor 4,7kΩ 5% | Baú da Eletrônica | 28/10/2026 | [baudaeletronica.com.br/res-4k7](https://baudaeletronica.com.br) | 0,10 | 0,10 |
| Resistor 1kΩ 1/4W (divisores de tensão do YF-S201 e do ECHO do HC-SR04) | 6 | R9 a R14 | Resistor 1kΩ 5% | Baú da Eletrônica | 28/10/2026 | [baudaeletronica.com.br/res-1k](https://baudaeletronica.com.br) | 0,60 | 0,10 |
| Resistor burden 33Ω 1/4W | 1 | R15 | Resistor 33Ω 5% | Baú da Eletrônica | 28/10/2026 | [baudaeletronica.com.br/res-33r](https://baudaeletronica.com.br) | 0,10 | 0,10 |
| Capacitor eletrolítico 10µF/16V | 1 | C1 | Capacitor 10µF 16V | Baú da Eletrônica | 28/10/2026 | [baudaeletronica.com.br/cap-10uf](https://baudaeletronica.com.br) | 0,50 | 0,50 |
| *Somatório* | — | — | — | — | — | — | **2,00** | — |
| **Diversos e infraestrutura** | | | | | | | | |
| Protoboard 830 pontos | 1 | PB1 | Protoboard 830 furos | CurtoCircuito | 28/10/2026 | [curtocircuito.com.br/protoboard-830](https://curtocircuito.com.br) | 20,00 | 20,00 |
| Kit jumpers macho-macho (40 un) | 1 | - | Jumper M-M 20cm | CurtoCircuito | 28/10/2026 | [curtocircuito.com.br/jumpers-mm](https://curtocircuito.com.br) | 12,00 | 12,00 |
| Kit jumpers macho-fêmea (40 un) | 1 | - | Jumper M-F 20cm | CurtoCircuito | 28/10/2026 | [curtocircuito.com.br/jumpers-mf](https://curtocircuito.com.br) | 12,00 | 12,00 |
| Conector P2 3,5mm fêmea (breakout) para SCT-013 | 1 | J1 | Jack P2 estéreo fêmea p/ protoboard | Baú da Eletrônica | 28/10/2026 | [baudaeletronica.com.br/jack-p2](https://baudaeletronica.com.br) | 3,00 | 3,00 |
| Cabo USB para ESP32 (micro-USB ou USB-C) | 1 | - | Cabo USB dados | CurtoCircuito | 28/10/2026 | [curtocircuito.com.br/cabo-usb](https://curtocircuito.com.br) | 10,00 | 10,00 |
| *Somatório* | — | — | — | — | — | — | **57,00** | — |
| **TOTAL GERAL** | **50** | — | — | — | — | — | **R$ 432,90** | — |

<div align="center">
<sup>Fonte: elaborado pelos autores (2026).</sup>
</div>

*Nota metodológica sobre as cotações: Todos os valores unitários foram cotados entre 26/10/2026 e 28/10/2026 em distribuidores e fornecedores formais de componentes eletrônicos atuantes no mercado brasileiro (CurtoCircuito, Baú da Eletrônica, Robocore e Eletrogate), considerando preços à vista com incidência de tributos (ICMS e IPI). Os links indicados nas linhas da tabela registram a rastreabilidade da origem dos custos estimados para aquisição no território nacional.*

#### Observações

- **Itens simulados por entradas manuais:** o potenciômetro (E06) e os botões E01, E02 e E05 permitem simular carga, vibração, temperatura e vazão em bancada, o que facilita testar os alertas sem depender de carga real. Esses itens são mantidos mesmo com os sensores reais instalados.
- **Consumo de energia:** o SCT-013 mede apenas corrente. O consumo em kWh será estimado com tensão nominal e fator de potência fixos, declarados como premissa. A medição real de tensão ficou fora do escopo, por exigir ligação direta à rede elétrica.
- **Armazenamento em caso de queda de rede (RF03):** será feito na memória flash do próprio ESP32, sem uso de cartão microSD.
- **Resistor de 33 Ω:** necessário apenas se o modelo do SCT-013 for o de saída em corrente (-000). Nos modelos com saída em tensão, o resistor já é interno ao sensor.
- **Segurança:** o SCT-013 é não invasivo e deve abraçar um único condutor de uma carga controlada. O protótipo não deve ser ligado diretamente à rede elétrica.

#### Evolução para instalação em campo

&nbsp;&nbsp;&nbsp;&nbsp;Em uma instalação real, o protótipo precisaria ser adaptado. Seriam necessários: caixa com proteção contra poeira e umidade (IP65) e fonte industrial; sensores de corrente dimensionados para a carga do equipamento monitorado; sensor de temperatura de contato e acelerômetro industrial no lugar do MPU-6050; placa de circuito impresso no lugar da protoboard; e conectividade planejada para o ambiente (Wi-Fi, 4G ou LoRaWAN). Essa evolução está prevista como etapa futura do projeto.

## 3.2. Domínio de Fundamentos de Experiência de Usuário 

### 3.2.1. Personas (sprint 1)	

&nbsp;&nbsp;&nbsp;&nbsp;Uma persona é uma representação fictícia, porém realista, de um grupo de usuários da solução [<sup>16</sup>](#r16), construída a partir de informações reais sobre esse público [<sup>17</sup>](#r17). Neste projeto, as personas orientam a priorização dos requisitos funcionais e das regras de negócio (seções 3.3.1 e 3.3.2) e sustentam a rastreabilidade entre persona, requisito e teste na Matriz de Rastreabilidade (seção 3.3.4). Foram definidas três personas, do nível estratégico ao operacional: Consultor de Sustentabilidade, Coordenador de *Facilities* e Técnico de Manutenção.

&nbsp;&nbsp;&nbsp;&nbsp;As três são protopersonas: registram o conhecimento disponível e as inferências da equipe, sem pesquisa direta com usuários [<sup>18</sup>](#r18). Para reduzir a parte especulativa, partem do Termo de Abertura do Projeto do Inteli (TAPI) [<sup>1</sup>](#r1), da reunião de *kickoff* com a JLL e de frameworks de competências consolidados.

##### Justificativa Metodológica: Framework O*NET versus CBO e Adaptação ao Contexto Brasileiro

&nbsp;&nbsp;&nbsp;&nbsp;A escolha da base de dados ocupacional **O*NET (Occupational Information Network)** do Departamento de Trabalho dos EUA [<sup>19</sup>](#r19) frente à **CBO (Classificação Brasileira de Ocupações)** decorre de fundamentação metodológica centrada no usuário:
1. **Limitação Instrumental da CBO:** A CBO brasileira foi estruturada primariamente para fins de registro cadastral, censitário, estatístico e fiscal/previdenciário pelo Ministério do Trabalho e Emprego (MTE). Dessa forma, a CBO descreve atribuições genéricas e títulos de cargos, mas carece de uma taxonomia detalhada sobre *Knowledge, Skills, Abilities (KSAs)*, estilos individuais de tomada de decisão, perfis de tarefas cognitivas e interações com tecnologias digitais e automação predial emergente.
2. **Vantagem Analítica do O*NET:** O O*NET fornece métricas quantitativas e padronizadas sobre atividades de trabalho diárias (*Generalized Work Activities*), ferramentas de software utilizadas, estilos de trabalho (*Work Styles*) e níveis de tolerância ao estresse e à criticidade de falhas [<sup>20-24</sup>](#r20).
3. **Equivalência e De-Para com o CBO:** Para assegurar que as personas reflitam com fidelidade o mercado de trabalho nacional, a equipe estabeleceu a correlação formal entre as ocupações O*NET e seus respectivos códigos na CBO brasileira, procedendo a adaptações essenciais à realidade operacional da JLL e às peculiaridades brasileiras:

<div align="center">
<sub>Tabela 3.1 – Matriz de Equivalência O*NET x CBO e Adaptações à Realidade Brasileira</sub>
</div>

| Nível Organizacional | Ocupação de Referência no O*NET | Código CBO Equivalente | Título Ocupacional CBO | Adaptações Específicas à Realidade Brasileira e à JLL |
| :--- | :--- | :---: | :--- | :--- |
| **Estratégico (Persona 1)** | *Sustainability Specialists* (13-1199.05) [<sup>24</sup>](#r24) | **1421-05** | Gerente de Operações e Serviços Prediais / Analista de Sustentabilidade | Adequação ao ecossistema regulatório nacional e metas ESG locais: comprovação de metas hídricas/energéticas perante concessionárias estaduais (ex.: Sabesp) e requisitos de certificações sustentáveis amplamente adotadas no Brasil (LEED Brasil e AQUA-HQE). |
| **Tático / Intermediário (Persona 2)** | *Facilities Managers* (11-3013.00) [<sup>20</sup>](#r20) | **2142-05** | Engenheiro Civil / Manutenção Predial | Alinhamento com as normas técnicas brasileiras de instalações e manutenção: **ABNT NBR 5626** (Instalações prediais de água fria e quente) e **ABNT NBR 14037** (Manuais de operação e manutenção de edifícios), além de gestão de contratos com prestadores terceirizados locais. |
| **Operacional (Persona 3)** | *Maintenance and Repair Workers, General* (49-9071.00) [<sup>23</sup>](#r23) | **3144-10** | Técnico de Manutenção Predial / Hidráulica | Adaptação à infraestrutura mista brasileira, caracterizada pela convivência simultânea entre hidrômetros analógicos legados (leitura por ponteiro/dígito) e sensores digitais IoT, exigindo conformidade com normas regulamentadoras nacionais de segurança do trabalho (**NR-10** para instalações elétricas e **NR-35** para trabalho em altura). |

<div align="center">
<sup>Fonte: elaborado pelos autores (2026).</sup>
</div>

##### Contextualização e Aplicação do DigComp ao Ambiente Predial Brasileiro

&nbsp;&nbsp;&nbsp;&nbsp;O referencial **DigComp (Digital Competence Framework)** da Comissão Europeia [<sup>25</sup>](#r25) foi adotado para calibrar a complexidade das interfaces da solução de acordo com a proficiência digital real observada nos profissionais da JLL no Brasil. Enquanto profissionais de níveis estratégico e tático apresentam domínio avançado em manipulação analítica de dados e planilhas, a força técnica de campo (técnicos hidráulicos e eletricistas) atua predominantemente no **nível básico/fundacional (Níveis 2 a 3 do DigComp)**. 

&nbsp;&nbsp;&nbsp;&nbsp;Isso fundamenta a decisão de design de **não exigir interpretação de dashboards complexos ou manipulação de parâmetros matemáticos na camada operacional de campo**, direcionando a experiência para alertas em cartões com código de cores semafórico universal, confirmações em 1 toque e comandos diretos no display local do microcontrolador.

&nbsp;&nbsp;&nbsp;&nbsp;Como essas personas são hipóteses de trabalho [<sup>18</sup>](#r18), cada ficha traz as suposições de maior risco e o rastreamento dos insumos fornecidos diretamente pela JLL nas reuniões de imersão. A equipe utilizou ferramentas de IA generativa para refinamento sintático e estilístico das fichas, sendo que todos os dados factuais, dores e correlações técnicas foram propostos e validados criticamente pelo grupo.

#### Persona 1: Pedro Vaz, Consultor de Sustentabilidade

&nbsp;&nbsp;&nbsp;&nbsp;A Figura 5 apresenta Pedro Vaz, persona que representa o perfil Consultor de Sustentabilidade, nível estratégico da solução.

<div align="center">
<sub>Figura 5 – Persona 1: Pedro Vaz, Consultor de Sustentabilidade</sub><br>
<img src="../assets/ux/sustentabilidade.png" alt="Template da persona Pedro Vaz, Consultor de Sustentabilidade" width="100%"><br>
<sup>Fonte: elaborado pelos autores (2026).</sup>
</div>

**Informações**

- **Idade:** 38 anos;
- **Local de atuação:** escritório da JLL, com análise do portfólio de vários edifícios;
- **Cargo:** Consultor de Sustentabilidade na equipe de Sustentabilidade e ESG da JLL, responde ao Gerente da área;
- **Escolaridade:** graduação em Engenharia Civil e pós-graduação em Construção Sustentável (a ocupação de referência costuma exigir bacharelado ou mestrado para novos contratados) [<sup>24</sup>](#r24);
- **Experiência:** 14 anos de carreira, 8 deles em sustentabilidade de edifícios (ESG predial); a ocupação de referência pertence à Job Zone 4, que pressupõe vários anos de experiência [<sup>24</sup>](#r24);
- **Letramento digital:** avançado em quatro das cinco áreas e intermediário em uma (DigComp 3.0) [<sup>25</sup>](#r25).

&nbsp;&nbsp;&nbsp;&nbsp;Pedro Vaz tem 38 anos e é engenheiro civil com pós-graduação em Construção Sustentável. Integra a equipe de Sustentabilidade e ESG da JLL, trabalha no escritório, em ambiente climatizado e com jornada regular de 40 horas semanais, e acompanha os indicadores de intensidade de consumo de energia e água de vários edifícios do portfólio, normalizados por área e por ocupante. Com base em séries históricas exportadas, elabora relatórios, apoia metas de descarbonização e subsidia certificações como o LEED. Usa e-mail, telefone e conversas presenciais todos os dias e coordena outras pessoas sem ser seu supervisor. Sua rotina é dificultada porque a apuração do consumo ocorre de forma manual, descentralizada e fragmentada, o que torna trabalhosa a comparação entre edifícios e a comprovação dos números apresentados. Como a precisão das informações é muito importante, pois erros têm consequências relevantes [<sup>24</sup>](#r24), ele precisa poder comprovar cada número que utiliza.

> “Preciso comparar os edifícios com a mesma régua e conseguir comprovar cada número que levo para um relatório ou uma certificação.”
>
> *Citação fictícia, criada pela equipe.*

**Metas**

- Comparar o consumo de energia e água dos edifícios na mesma base;
- Exportar séries históricas padronizadas para analisá-las em ferramentas de BI;
- Dimensionar o desvio físico de energia e água quando um edifício consome fora do esperado;
- Conhecer a completude e a validade dos dados antes de apresentá-los;
- Comprovar os números levados a relatórios e certificações.

**Necessidades**

- Acesso por perfil próprio de Consultor de Sustentabilidade;
- Dados de desempenho, consumo e indicadores ESG consolidados do dia anterior (D-1), disponibilizados às 06:00 BRT;
- Indicadores de energia e água normalizados por ocupante e por área, com comparação restrita a edifícios de mesma base métrica;
- Anomalias dos equipamentos sobrepostas à curva de consumo, expressas em impacto físico (kWh e m³);
- Exportação de séries históricas, indicadores consolidados e histórico de anomalias em formato `.csv`;
- Sinalização de dados incompletos ou insuficientes e de métrica provisória.

**Desafios e dores**

- Apuração do consumo de utilidades manual, descentralizada e fragmentada;
- Dificuldade de comparar o desempenho entre edifícios (*benchmarking*);
- Dificuldade de comprovar a conformidade com critérios de certificações como o LEED;
- Ausência de medições contínuas, que torna invisíveis os desperdícios de água e energia;
- Dificuldade de comprovar métricas ambientais exigidas por clientes e investidores;
- Uso de ferramentas isoladas e fragmentadas de múltiplos fornecedores.

**Responsabilidades** [<sup>24</sup>](#r24)

- Monitorar indicadores de consumo de energia e água;
- Comparar o desempenho entre edifícios do portfólio (*benchmarking*);
- Exportar séries históricas e elaborar relatórios e apresentações;
- Apoiar metas de descarbonização e certificações como o LEED;
- Avaliar iniciativas de sustentabilidade por custo, viabilidade técnica e aceitação;
- Pesquisar questões regulatórias, técnicas e de mercado relacionadas à sustentabilidade;
- Criar e manter planos e documentos de projetos de sustentabilidade;
- Ministrar treinamentos sobre sustentabilidade aos colaboradores.

**Ferramentas que usa hoje** [<sup>24</sup>](#r24)

- Excel, Power BI, Tableau e SQL, para análise de dados;
- Outlook, Word, PowerPoint e SharePoint, para comunicação e documentos.

**Cenários de uso**

&nbsp;&nbsp;&nbsp;&nbsp;Pedro usa a plataforma no escritório, em computador, com tempo para analisar os dados:

- **Fechamento da apuração mensal:** precisa de indicadores de energia e água normalizados por ocupante e por área para comparar os edifícios na mesma base;
- **Relatório ou auditoria de certificação:** exporta séries históricas padronizadas em `.csv` para analisá-las em ferramentas de BI e comprovar os números apresentados;
- **Consumo fora do esperado em um edifício:** vê as anomalias dos equipamentos sobre a curva de consumo para dimensionar o desvio físico de energia e água;
- **Apresentação de resultados:** confere a completude e a validade dos dados para não levar números distorcidos a clientes e investidores.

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

- Pedro usa hoje as ferramentas típicas da ocupação de referência no O*NET. *Como validar:* perguntar à JLL quais ferramentas a equipe de Sustentabilidade e ESG utiliza;
- Ele precisa de valores do impacto físico em kWh e m³, o que depende da homologação de tarifas pela JLL, pendência já registrada na documentação (seção 3.1.3.2, que apresenta o impacto em kWh e m³ enquanto não houver tarifas homologadas, e regra de negócio `RN06`, na seção 3.3.2.1, que condiciona a estimativa em reais a tarifas contratuais homologadas). *Como validar:* confirmar com a JLL a homologação das tarifas.

**Rastreabilidade JLL: Insumos Coletados do Parceiro**
- **Fonte Primária na JLL:** Reunião de *Kickoff* Institucional e Apresentação do Desafio de Sustentabilidade Predial da JLL.
- **Dores Reais Registradas da JLL:** Dificuldade extrema em fechar o balanço hídrico/energético mensal entre prédios comerciais distintos, alto tempo despendido em auditorias manuais e risco de distorção de consumo per capita decorrente da adesão pós-pandemia ao modelo de trabalho híbrido.
- **Onde Entrou na Ficha:** Seções *Desafios e dores* (apuração manual descentralizada) e *Metas* (normalização de consumos per capita e por área construída).
- **Implicação Direta na Interface EcoFluxo:** Implementação do módulo de Sustentabilidade com cálculo automático de benchmarking per capita e botão de exportação de relatórios auditáveis em `.csv` (RF12 e RF13).

#### Persona 2: Juliana Ribeiro, Coordenadora de *Facilities*

&nbsp;&nbsp;&nbsp;&nbsp;A Figura 6 apresenta Juliana Ribeiro, persona que representa o perfil Coordenadora de *Facilities*, nível intermediário entre o estratégico e o operacional.

<div align="center">
<sub>Figura 6 – Persona 2: Juliana Ribeiro, Coordenadora de <i>Facilities</i></sub><br>
<img src="../assets/ux/coordenadora.png" alt="Template da persona Juliana Ribeiro, Coordenadora de Facilities" width="100%"><br>
<sup>Fonte: elaborado pelos autores (2026).</sup>
</div>

**Informações**

- **Idade:** 38 anos;
- **Local de atuação:** São Paulo (SP), onde coordena três edifícios corporativos atendidos pela JLL;
- **Cargo:** Coordenadora de *Facilities*, responde ao Gestor de Contratos;
- **Escolaridade:** graduação em Administração e pós-graduação em Gestão de *Facilities*;
- **Experiência:** 15 anos em *facilities*, 5 deles na coordenação;
- **Letramento digital:** avançado em duas das cinco áreas e intermediário em três (DigComp 3.0) [<sup>25</sup>](#r25).

&nbsp;&nbsp;&nbsp;&nbsp;Juliana Ribeiro tem 38 anos e é coordenadora de *facilities* na JLL, responsável pela operação de três edifícios corporativos em São Paulo. Começou como analista, foi supervisora de manutenção e hoje divide a semana entre o edifício onde fica sua base e visitas aos outros dois. Acompanha o plano de manutenção preventiva de cada cliente, distribui as demandas entre as equipes técnicas e reúne os números de consumo e de ocorrências que viram relatório para o gestor de contratos e para o cliente. No escritório trabalha no notebook; em campo, no celular.

> “Quero começar o dia sabendo como está cada edifício e ser avisada antes que um problema pare a operação.”
>
> *Citação fictícia, criada pela equipe.*

**Metas**

- Começar o dia sabendo como cada edifício fechou o dia anterior, para definir prioridades sem montar planilhas;
- Ser avisada na hora quando um problema puder parar a operação de um cliente;
- Entender por que o consumo de um edifício subiu, se por vazamento, defeito em equipamento ou mais pessoas no prédio;
- Comparar seus edifícios de forma justa, levando em conta quantas pessoas usam cada um.

**Necessidades**

- Um resumo diário de cada edifício, com o consumo de água e energia e o funcionamento dos equipamentos no dia anterior;
- Gráficos do consumo ao longo do tempo, com marcação dos momentos em que algum equipamento apresentou problema;
- Receber os alertas críticos também fora do escritório e ser avisada de novo quando ninguém tiver respondido;
- Ver o estado dos equipamentos de todos os edifícios em uma única tela;
- Comparar o consumo entre edifícios por pessoa e por área, e cruzar com a ocupação de cada dia da semana;
- Separar o que é vazamento do que é consumo normal;
- Definir o que é crítico para cada cliente, já que isso muda de contrato para contrato;
- Confiar nos números, sabendo quando um dia ficou com dados incompletos ou quando um sensor falhou;
- Exportar os dados para montar os relatórios do cliente.

**Desafios e dores**

- O consumo ainda é levantado à mão pelos técnicos e chega até ela em planilhas soltas;
- Nas plataformas dos parceiros, vazamento e consumo aparecem misturados;
- Cada edifício depende de ferramentas de fornecedores diferentes, com custo, idioma e prioridades que a JLL não controla;
- Falhas no ar-condicionado, o equipamento que mais causa paradas, costumam ser descobertas tarde; já houve uma falha séria no *data center* de um cliente;
- A manutenção preventiva segue um calendário fixo, de 3, 6 ou 12 meses, mesmo quando o equipamento não precisa, e não evita as falhas entre um ciclo e outro;
- É difícil comparar edifícios de tamanhos e ocupações diferentes.

**Responsabilidades**

- Garantir que os edifícios estejam seguros e bem mantidos;
- Supervisionar a manutenção dos equipamentos, com atenção especial à climatização;
- Definir prioridades e distribuir as demandas entre os técnicos;
- Acompanhar o plano de manutenção preventiva de cada cliente;
- Preparar os relatórios de operação e de consumo para o gestor de contratos e para o cliente;
- Controlar o orçamento de contratos, equipamentos e materiais;
- Treinar a equipe nos procedimentos.

**Ferramentas que usa hoje**

- Notebook com planilhas, apresentações e e-mail;
- Sistema de ordens de serviço da JLL, para acompanhar os chamados;
- Plataformas de monitoramento de parceiros, nos edifícios que as possuem;
- Sistema de automação predial (BMS), quando o edifício tem;
- WhatsApp, para falar com técnicos e fornecedores.

**Cenários de uso**

&nbsp;&nbsp;&nbsp;&nbsp;Juliana usa a plataforma em momentos diferentes do dia, entre o escritório e as visitas aos edifícios:

- **Início do dia, no escritório (notebook):** confere como cada edifício fechou o dia anterior, vê se algum consumo saiu do esperado e define as prioridades da equipe;
- **Alerta crítico durante o dia:** quando um equipamento importante entra em estado crítico, o técnico recebe o alerta no celular e Juliana o vê no painel. Se ninguém confirmar o alerta, ela é avisada de novo e decide se aciona apoio;
- **Visita a outro edifício (celular):** consulta o estado dos equipamentos daquele prédio antes de conversar com a equipe local;
- **Fechamento do mês (notebook):** compara o consumo dos edifícios por pessoa e por área e exporta os dados para o relatório do cliente.

**Letramento digital**

&nbsp;&nbsp;&nbsp;&nbsp;Juliana está no nível avançado do DigComp 3.0 em duas das cinco áreas e no intermediário em três [<sup>25</sup>](#r25). Na prática:

- **Busca, avaliação e gestão de informação (intermediário):** reúne sozinha as planilhas dos técnicos e os dados das plataformas dos parceiros nos relatórios de rotina, mas recorre à equipe técnica quando precisa investigar um número que não fecha;
- **Comunicação e colaboração (avançado):** coordena técnicos, fornecedores, gestor e cliente por e-mail, telefone, mensagens e reuniões on-line;
- **Criação de conteúdo (intermediário):** monta relatórios e apresentações a partir de modelos, sem automatizar a coleta dos dados;
- **Segurança, bem-estar e uso responsável (intermediário):** segue as regras da empresa sobre acesso e sigilo dos dados dos clientes;
- **Identificação e resolução de problemas (avançado):** escolhe e combina ferramentas digitais com autonomia para resolver problemas variados, como buscar outra fonte de dados quando a plataforma de um parceiro falha ou montar um controle próprio em planilha, mas não configura sistemas.

&nbsp;&nbsp;&nbsp;&nbsp;Para o projeto, isso significa que Juliana não terá dificuldade com gráficos e filtros, mas precisa de telas que mostrem o essencial primeiro, porque divide a atenção entre ligações, mensagens e reuniões.

**Hipóteses a validar**

&nbsp;&nbsp;&nbsp;&nbsp;Por ser uma protopersona, as características de Juliana Ribeiro são hipóteses de trabalho, elaboradas sem pesquisa direta com usuários [<sup>18</sup>](#r18). As suposições de maior risco são:
- O que a JLL considera crítico, aquilo que para o negócio, é o mesmo que a plataforma classifica como crítico. *Como validar:* pedir à JLL os critérios de criticidade de um cliente;
- É a coordenação que compara edifícios de clientes diferentes, e não o gestor de contratos. *Como validar:* perguntar à JLL quem usa essa comparação e para qual decisão;
- A forma proposta para tratar dados ausentes dos sensores atende a coordenação, já que a JLL deixou o tema em aberto. *Como validar:* mostrar à JLL um exemplo de dia com dados incompletos.

**Rastreabilidade JLL: Insumos Coletados do Parceiro**
- **Fonte Primária na JLL:** Entrevistas de Alinhamento Técnico com a Liderança Operacional de *Facilities* da JLL.
- **Dores Reais Registradas da JLL:** Sobrecarga na gestão de múltiplos edifícios com sistemas heterogêneos, tempo excessivo despendido na triagem de alarmes falsos gerados por picos pontuais de demanda e ausência de uma visão unificada correlacionando anomalias térmicas/vibratórias em chillers com picos de consumo elétrico.
- **Onde Entrou na Ficha:** Seções *Desafios e dores* (divisão de atenção entre múltiplos chamados e mensagens) e *Critérios de sucesso* (redução do tempo de resposta sem inundação de notificações repetitivas).
- **Implicação Direta na Interface EcoFluxo:** Dashboard gerencial desktop com gráfico temporal integrado (sobreposição de anomalias sobre consumo físico), histerese de 60 minutos para supressão de alarmes redundantes e escala de criticidade Tier 1 para chillers e bombas (RF07, RF08 e RF11).

#### Persona 3: Marcos Oliveira, Técnico de Manutenção Predial

&nbsp;&nbsp;&nbsp;&nbsp;A Figura 7 apresenta Marcos Oliveira, persona que representa o perfil Técnico de Manutenção Predial, nível operacional da solução.

<div align="center">
<sub>Figura 7 – Persona 3: Marcos Oliveira, Técnico de Manutenção Predial</sub><br>
<img src="../assets/ux/tecnico.png" alt="Template da persona Marcos Oliveira, Técnico de Manutenção Predial" width="100%"><br>
<sup>Fonte: elaborado pelos autores (2026).</sup>
</div>

**Informações**

- **Idade:** 34 anos;
- **Local de atuação:** edifício corporativo atendido pela JLL em São Paulo (SP), onde atua como residente;
- **Cargo:** Técnico de Manutenção Predial (elétrica, hidráulica e climatização), responde à Coordenadora de *Facilities*;
- **Escolaridade:** curso técnico em Refrigeração e Climatização, com os treinamentos de segurança em eletricidade (NR-10) e de trabalho em altura (NR-35); cursa Eletrotécnica à noite;
- **Experiência:** 14 anos em manutenção predial, 10 deles como técnico;
- **Letramento digital:** intermediário em duas das cinco áreas e básico em três (DigComp 3.0) [<sup>25</sup>](#r25).

&nbsp;&nbsp;&nbsp;&nbsp;Marcos Oliveira tem 34 anos e é técnico de manutenção residente em um edifício corporativo atendido pela JLL em São Paulo. Começou como auxiliar de manutenção e, depois do curso técnico, passou a trabalhar com ar-condicionado em prédios de escritórios. Hoje executa as manutenções preventivas, atende as ocorrências do prédio e anota à mão o consumo de água e energia nos medidores. Passa a maior parte do turno em casa de máquinas, subsolos e áreas técnicas, com o celular como principal canal com a coordenação.

> “Preciso saber na hora que um equipamento saiu do normal, para agir antes que ele pare.”
>
> *Citação fictícia, criada pela equipe.*

**Metas**

- Ficar sabendo na hora quando um equipamento sair do normal, para chegar antes que ele pare;
- Atender primeiro o que é mais grave, sem receber o mesmo alerta várias vezes;
- Saber, antes de descer à casa de máquinas, se o problema está no equipamento ou no sensor;
- Deixar de anotar o consumo à mão.

**Necessidades**

- Alertas no celular, na hora, com o equipamento, o local, o valor medido e a gravidade;
- Uma tela simples, só com a lista de alertas, sem gráficos;
- Alertas críticos em destaque, com prioridade para ar-condicionado, *chillers* e bombas;
- Saber se o problema é do equipamento, do sensor ou da conexão;
- Ser avisado mesmo com o celular no bolso, por som ou vibração;
- Conseguir usar a plataforma com sinal fraco;
- Confirmar que viu o alerta com poucos toques, mesmo de luvas;
- Imprimir uma ficha do alerta no computador do prédio e consultar o histórico do equipamento, sem abrir uma ordem de serviço paralela.

**Desafios e dores**

- O consumo de água e energia ainda é levantado à mão nos medidores;
- Falhas no ar-condicionado costumam ser descobertas quando o equipamento já parou;
- A manutenção preventiva segue um calendário fixo, mesmo quando o equipamento não precisa;
- O sinal de celular e de internet é fraco em várias áreas do prédio;
- Ferramentas com muitos gráficos e telas cheias não funcionam no celular em campo; ele prefere algo simples, focado em alertas;
- A mesma ocorrência precisa ser registrada em vários lugares: na mensagem para a coordenação, no sistema de ordens de serviço e no papel.

**Responsabilidades**

- Executar o plano de manutenção preventiva do cliente, em ciclos de 3, 6 ou 12 meses, com inspeção de motores e correias, troca de filtros e limpeza do ar-condicionado;
- Diagnosticar falhas, consultando manuais e diagramas dos fabricantes;
- Testar circuitos e componentes elétricos e trocar o que estiver com defeito;
- Procurar vazamentos em tubulações e conexões;
- Conversar com os ocupantes sobre problemas de climatização;
- Registrar os serviços no sistema de ordens de serviço e imprimir o chamado quando necessário;
- Levantar o consumo de água e energia nos medidores.

**Ferramentas que usa hoje**

- Celular, com WhatsApp e e-mail;
- Computador do prédio, para consultar e imprimir chamados no sistema de ordens de serviço da JLL;
- Planilhas, para lançar as leituras de consumo;
- Sistema de automação predial (BMS), quando o prédio tem;
- Multímetro, alicate amperímetro e termômetro.

**Cenários de uso**

&nbsp;&nbsp;&nbsp;&nbsp;Marcos usa a plataforma quase sempre no celular, em pé e entre um atendimento e outro:

- **Ronda e preventivas (celular):** está com as mãos ocupadas, muitas vezes de luvas, e só olha o celular quando ele vibra. Precisa entender o alerta em poucos segundos;
- **Alerta crítico (celular):** quando um *chiller* ou uma bomba entra em estado crítico, recebe o alerta na hora, com o local e o valor medido, e confirma que vai atender. A coordenadora vê o mesmo alerta no painel dela;
- **Casa de máquinas ou subsolo (barulho e sinal fraco):** precisa ver o último estado do equipamento mesmo quando a conexão cai;
- **Depois do atendimento (computador do prédio):** imprime a ficha do alerta para registrar o atendimento no sistema de ordens de serviço da JLL.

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
- **Fonte Primária na JLL:** Dinâmica de Imersão e Observação das Rotinas de Manutenção Predial nos Edifícios Gerenciados pela JLL.
- **Dores Reais Registradas da JLL:** Desgaste físico em rondas manuais exaustivas por subsolos e barriletes escuros, anotações em prancheta de papel sujeitas a erros de digitação e rasuras, dificuldade de comunicação em áreas com sombra de sinal celular e desconhecimento precoce de falhas mecânicas (descobertas apenas após reclamação de ocupantes ou quebra total).
- **Onde Entrou na Ficha:** Seções *Desafios e dores* (apuração manual nos medidores e falhas descobertas tardiamente), *Metas* (eliminar anotações em papel) e *Cenários de uso* (atendimento em áreas ruidosas e com luvas).
- **Implicação Direta na Interface EcoFluxo:** Interface mobile responsiva focada estritamente em fila de ocorrências (sem gráficos densos), cartões com semáforo visual de alta legibilidade, display LCD local para leitura física direta no barrilete e mecanismo de buffer offline para retenção de dados durante perda de sinal (RF01, RF03 e RF08).

### 3.2.2. Jornada do Usuário e Storyboard (sprint 2)	

#### Metodologia e Processo de Construção dos Artefatos de UX

&nbsp;&nbsp;&nbsp;&nbsp;O mapeamento da experiência do usuário no projeto EcoFluxo foi concebido com base nos preceitos do *Design Thinking* e do design centrado no usuário (*User-Centered Design*, UCD) [<sup>16, 27</sup>](#r16), com foco exclusivo nas demandas operacionais da persona principal, **Marcos Oliveira** (Técnico de Manutenção Predial), e suas interações com as personas secundárias **Juliana Ribeiro** (Coordenadora de *Facilities*) e **Pedro Vaz** (Consultor de Sustentabilidade).

&nbsp;&nbsp;&nbsp;&nbsp;Para assegurar profundidade analítica, rastreabilidade técnica e coerência narrativa, o processo de construção dos artefatos seguiu quatro etapas estruturadas:

1. **Definição de escopo e recorte operacional:** A equipe delimitou o início da jornada no momento da abertura do turno técnico matutino (inspeção e leitura de utilidades) e o término no fechamento do chamado técnico (registro formal da ocorrência). Esse recorte permitiu capturar o ciclo completo de um dia de trabalho real, desde a rotina preventiva até o tratamento de anomalias críticas em campo;
2. **Construção e customização dos templates de jornada:** Em vez de utilizar modelos genéricos de mercado, a equipe elaborou um template específico para o contexto predial e IoT industrial, estruturado em cinco fases cronológicas e avaliado em nove dimensões sistemáticas: o que muda entre os cenários, ações executadas, interferência de outros atores, pensamento verbalizado, sentimento na escala de Likert de -2 (vale de frustração) a +2 (pico de satisfação), *touchpoints* tecnológicos, resposta esperada da plataforma, pontos de atenção para testes de campo e melhorias ancoradas diretamente nos Requisitos Funcionais ([RF01] a [RF13]);
3. **Desenvolvimento do roteiro textual do storyboard:** Com base no mapa da jornada futura, foi elaborado um roteiro sequencial em seis cenas cronológicas (seguindo as diretrizes metodológicas do Nielsen Norman Group e de Buxton [<sup>27, 28</sup>](#r27)), detalhando o ambiente físico (iluminação, ruído, sinal Wi-Fi), as circunstâncias de uso com EPIs em campo, as decisões técnicas da persona, o comportamento reativo da aplicação móvel/IoT e as diretrizes estéticas e de enquadramento para a posterior ilustração gráfica dos quadros;
4. **Validação cruzada e matriz de transformação (De ➔ Para):** Os artefatos foram confrontados em uma matriz comparativa de transformação operacional (Quadro 1), assegurando que cada dor diagnosticada na jornada atual possua uma resposta funcional explícita na jornada futura e no storyboard.

##### Declaração sobre o Uso de Inteligência Artificial

&nbsp;&nbsp;&nbsp;&nbsp;Em conformidade com as diretrizes acadêmicas de integridade e transparência do Inteli, registra-se que ferramentas de Inteligência Artificial Generativa baseadas em Modelos de Linguagem de Larga Escala (LLMs) foram utilizadas pelo grupo exclusivamente como instrumento de apoio metodológico e técnico durante a Sprint 2. A atuação da ferramenta concentrou-se em:

- **Simulação e refinamento de cenários operacionais:** Apoio na ideação e validação lógica de parâmetros industriais típicos da rotina de HVAC e hidrômetros corporativos (como ordens de grandeza de corrente elétrica RMS, faixas de vibração mecânica e tolerâncias de SLA operacional);
- **Aprimoramento estilístico e coesão textual:** Revisão de fluidez, paralelismo gramatical e padronização da linguagem acadêmica formal nos detalhamentos textuais das cenas do storyboard e das fases da jornada;
- **Verificação de cobertura e rastreabilidade funcional:** Cruzamento analítico entre as dores identificadas na jornada do usuário e os requisitos funcionais já especificados na arquitetura técnica do projeto.

&nbsp;&nbsp;&nbsp;&nbsp;A definição do problema de negócio, a caracterização da persona Marcos Oliveira, a estruturação das cinco fases das jornadas, a tomada de decisão sobre os fluxos operacionais e a validação crítica final de todo o material foram realizadas integralmente pelos integrantes da equipe.

#### Jornada Atual do Usuário: Marcos Oliveira (Técnico de Manutenção Predial)

&nbsp;&nbsp;&nbsp;&nbsp;O mapeamento da jornada atual retrata a rotina operacional de **Marcos Oliveira** (34 anos, Técnico de Manutenção Predial residente em um edifício corporativo atendido pela JLL em São Paulo) **antes da implementação da plataforma EcoFluxo**. A análise evidencia como a ausência de monitoramento contínuo e a dependência de controles manuais impactam sua tomada de decisão em campo e se conectam às demais personas da operação: **Juliana Ribeiro** (Coordenadora de *Facilities*) e **Pedro Vaz** (Consultor de Sustentabilidade). A Figura 8 apresenta o mapa visual consolidado dessa experiência.

<div align="center">
<sub>Figura 8: Mapa visual da jornada atual: Marcos Oliveira, Técnico de Manutenção Predial</sub><br>
<img src="../assets/ux/mapa-jornada-atual-marcos.png" alt="Mapa visual da jornada atual de Marcos Oliveira, Técnico de Manutenção Predial" width="100%"><br>
<sup>Fonte: elaborado pelos autores (2026).</sup>
</div>

**Escopo e recorte da jornada atual**

- **Persona principal:** Marcos Oliveira, Técnico de Manutenção Predial (*“Preciso saber na hora que um equipamento saiu do normal, para agir antes que ele pare.”*);
- **Contexto operacional:** consumo de água e energia anotado à mão nos medidores, manutenção preventiva guiada exclusivamente por calendário fixo e baixo monitoramento automatizado dos ativos críticos;
- **Início da jornada (Começa):** início do turno, na saída para a ronda técnica de inspeção e leitura dos medidores;
- **Final da jornada (Termina):** conclusão do registro formal do atendimento realizado em campo.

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
<sub>Figura 9: Mapa visual da jornada futura: Marcos Oliveira, Técnico de Manutenção Predial</sub><br>
<img src="../assets/ux/jornada-futura-tecnico.png" alt="Mapa visual da jornada futura de Marcos Oliveira, Técnico de Manutenção Predial" width="100%"><br>
<sup>Fonte: elaborado pelos autores (2026).</sup>
</div>

**Escopo e recorte da jornada futura**

- **Persona principal:** Marcos Oliveira, Técnico de Manutenção Predial (*“Preciso saber na hora que um equipamento saiu do normal, para agir antes que ele pare.”*);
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
   - **O que muda:** o alerta preditivo chega antes do agravamento da falha ou desvio, convertendo uma atuação antes caótica em preventiva;
   - **Ações realizadas:** confirma a ciência do alerta recebido com poucos toques no celular, em tela pensada para uso mesmo com luvas;
   - **Quem interfere:** **Juliana** visualiza simultaneamente o mesmo alerta no painel de controle e não precisa telefonar para cobrar Marcos; caso ele não confirme o recebimento do alerta em até 30 minutos, Juliana é avisada automaticamente pelo sistema para acionar apoio técnico;
   - **Pensamento:** *“Há tempo para agir.”*;
   - **Sentimento (escala de -2 a +2):** **Pico de satisfação: No controle (+2)**, revertendo o antigo vale emocional (-2) ao atuar de forma proativa antes que o problema cause impacto no edifício;
   - **Touchpoints utilizados:** celular e alertas;
   - **Resposta da plataforma EcoFluxo:** alerta detalhado identificando o equipamento, sua localização, o valor medido e o nível de gravidade;
   - **Pontos de atenção:** os limites de disparo e o prazo de tolerância de 30 minutos são preliminares e serão calibrados durante os testes práticos;
   - **Melhorias alcançadas:** menor risco de interrupção no fornecimento e mitigação de paradas não programadas em ativos críticos (*Tier 1*) via alertas preditivos antecipados ([RF08](#rf08)).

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
   - **Ações realizadas:** gera a ficha técnica do atendimento e registra a conclusão na ordem de serviço (OS) corporativa da JLL;
   - **Quem interfere:** **Juliana** acompanha a confirmação registrada em tempo real no painel de *facilities*, sem necessidade de exigir relatório manual por WhatsApp; **Pedro** utiliza o histórico automatizado de consumo e eventos, sem demandar repasse manual de dados por Marcos;
   - **Pensamento:** *“Registro uma única vez e concluo.”*;
   - **Sentimento (escala de -2 a +2):** **Aliviado (+1)**, com a finalização do chamado de forma rápida e sem burocracia duplicada;
   - **Touchpoints utilizados:** computador do prédio e sistema corporativo de OS da JLL;
   - **Resposta da plataforma EcoFluxo:** ficha técnica consolidada do alerta disponível para consulta e impressão;
   - **Pontos de atenção:** a plataforma EcoFluxo não substitui o sistema de OS corporativo da JLL, funcionando como integradora e geradora da evidência técnica;
   - **Melhorias alcançadas:** registro único e padronizado via emissão de ficha técnica ([RF09](#rf09)), eliminando a triplicidade e o repasse manual de informações para relatórios corporativos ([RF10](#rf10), [RF13](#rf13)).

**Picos de satisfação e estabilidade emocional**

- **Pico de satisfação (+2, No controle, na Etapa 3):** representa a grande virada operacional proporcionada pela solução. Ao receber o alerta com antecedência, Marcos deixa de ser surpreendido por ligações de cobrança decorrentes de queixas de ocupantes, obtendo controle total da situação antes da ocorrência de paradas críticas;
- **Consistência emocional positiva (+1):** diferentemente da jornada atual (que acumulava sentimentos negativos e sobrecarga), todas as demais etapas sustentam percepção positiva (+1: Confiante, No controle, Seguro e Aliviado), refletindo a eliminação da prancheta, alinhamento transparente com a coordenação e encerramento sem retrabalho.

**Insights extraídos da jornada futura**

- **Transição (mesma rotina, com aviso antecipado):** a rotina de ronda e inspeção física é mantida sem rupturas bruscas, sendo enriquecida por avisos imediatos e priorização clara;
- **Papel da solução (o técnico deixa de ser o último a saber):** a plataforma inverte o fluxo de comunicação operacional, garantindo que o técnico de campo tome ciência da anomalia antes da coordenação e dos ocupantes ([RF08](#rf08));
- **Riscos e validações nos testes:** os ganhos operacionais projetados, os parâmetros de tolerância (como o prazo de 30 minutos) e a estabilidade da transmissão de dados em áreas de subsolo deverão ser comprovados durante as fases de testes em campo.

#### Matriz Comparativa de Transformação Operacional (De ➔ Para)

&nbsp;&nbsp;&nbsp;&nbsp;A matriz a seguir consolida a comparação direta entre a rotina operacional atual e a experiência proporcionada pela plataforma EcoFluxo, evidenciando as métricas de impacto, a redução de fricção e a rastreabilidade direta com os requisitos funcionais do projeto (seção 3.3.1).

<div align="center">
<sub>Quadro 1: Matriz comparativa de transformação operacional: Jornada Atual vs. Jornada Futura</sub>
</div>

| Etapa da jornada | Como opera hoje (Jornada Atual) | Como opera com o EcoFluxo (Jornada Futura) | Impacto operacional e rastreabilidade funcional |
| :--- | :--- | :--- | :--- |
| **1. Ronda e inspeção** | Leitura manual de medidores em prancheta de papel; posterior transcrição em planilhas sujeita a erro humano de digitação (-1). | Ronda técnica sem prancheta; telemetria contínua com meta de 95% de coleta automática de água e energia (+1). | Elimina a transcrição manual na raiz e libera tempo técnico para foco em inspeções visuais preventivas ([**RF03**](#rf03), [**RF04**](#rf04), [**RF06**](#rf06)). |
| **2. Priorização técnica** | Manutenção guiada por calendário cronológico estático, consumindo tempo em equipamentos saudáveis sem visibilidade de desvios (0). | Fila de atendimento priorizada dinamicamente pelo estado operacional real dos ativos, com o equipamento mais crítico no topo (+1). | Redução de horas técnicas gastas em preventivas desnecessárias; alinhamento automático com as prioridades da coordenação ([**RF07**](#rf07), [**RF08**](#rf08)). |
| **3. Tratamento de desvio (Crítica)** | Desvio identificado apenas após queixa de ocupantes e ligação de cobrança da coordenação; atuação puramente reativa e sob pressão (-2). | Alerta preditivo no celular do técnico com identificador, local, valor e gravidade antes da falha; prazo de 30 min para aceite (+2). | Reversão do vale de estresse em pico de controle; resposta ágil que previne a indisponibilidade de ativos críticos *Tier 1* ([**RF08**](#rf08)). |
| **4. Diagnóstico em campo** | Busca manual de causas em manuais físicos e no subsolo com sinal oscilante; dúvida se o defeito é mecânico ou erro de sensor (-1). | Diagnóstico direcionado com separação explícita entre anomalia física do ativo e falha instrumental do sensor (+1). | Redução do tempo médio de reparo (MTTR); chamados a fornecedores especializados realizados com dados técnicos precisos ([**RF03**](#rf03), [**RF06**](#rf06)). |
| **5. Registro e encerramento** | Triplicidade de apontamento da mesma ocorrência: mensagem no WhatsApp, ficha em papel e sistema de OS corporativo (+1 mas exausto). | Geração de ficha técnica padronizada em um clique para lançamento oficial e direto na OS corporativa da JLL (+1 aliviado). | Eliminação do retrabalho burocrático no encerramento do chamado; dados padronizados e imediatos para a governança ESG ([**RF09**](#rf09), [**RF10**](#rf10), [**RF13**](#rf13)). |

<div align="center">
<sup>Fonte: elaborado pelos autores (2026).</sup>
</div>

&nbsp;&nbsp;&nbsp;&nbsp;A evolução mapeada entre a jornada atual e a futura fundamenta diretamente a arquitetura de requisitos da solução: a eliminação da coleta manual ancora os requisitos de telemetria e cadastro de dispositivos ([**RF02**](#rf02), [**RF03**](#rf03), [**RF04**](#rf04)); a detecção antecipada sustenta as regras de alarme, a fila operacional e o escalonamento ([**RF07**](#rf07), [**RF08**](#rf08)); e a unificação do registro subsidia a centralização de indicadores de consumo, a emissão de fichas técnicas padronizadas e os relatórios corporativos ([**RF06**](#rf06), [**RF09**](#rf09), [**RF10**](#rf10), [**RF13**](#rf13)).

#### Storyboard da Experiência com a Solução: Marcos Oliveira (Técnico de Manutenção Predial)

&nbsp;&nbsp;&nbsp;&nbsp;A Figura 10 apresenta o storyboard visual da experiência futura de **Marcos Oliveira** ao longo de um turno de trabalho com a plataforma EcoFluxo, ilustrando em seis cenas sequenciais (*1. Contexto*, *2. Problema*, *3. Decisão de agir*, *4. Atendimento*, *5. Registro* e *6. Resultado*) o ambiente operacional, as interações e decisões do técnico, a articulação com os demais atores (**Juliana Ribeiro**, **Pedro Vaz**, **fornecedor** e **ocupante**) e as respostas automatizadas da solução [<sup>27, 28</sup>](#r27).

<div align="center">
<sub>Figura 10 – Storyboard da experiência com a plataforma EcoFluxo: um turno de Marcos Oliveira</sub><br>
<img src="../assets/ux/storyboard-solucao-marcos.png" alt="Storyboard de um turno de Marcos Oliveira utilizando a plataforma EcoFluxo em 6 cenas" width="100%"><br>
<sup>Fonte: elaborado pelos autores (2026).</sup>
</div>

&nbsp;&nbsp;&nbsp;&nbsp;O roteiro textual a seguir sintetiza de forma objetiva a transição da manutenção reativa para a preditiva ao longo das seis cenas ilustradas, detalhando as circunstâncias reais de uso, as decisões práticas do técnico, as respostas da plataforma e a relação com os requisitos e testes do projeto.

##### Contexto Geral e Ambientação

- **Ambiente:** Edifício corporativo em São Paulo (SP), incluindo subsolo técnico, casa de máquinas no 12º pavimento e oficina operacional;
- **Circunstâncias:** Ruído de maquinário, oscilação de conectividade em áreas subterrâneas e uso obrigatório de EPIs (como luvas de proteção);
- **Gatilho inicial:** Início do turno matutino (07h45), momento em que antes era realizada a anotação manual de medidores em papel;
- **Personagens:** Marcos Oliveira (técnico de manutenção, protagonista), em alinhamento operacional com Juliana Ribeiro (coordenadora de *facilities*), Pedro Vaz (consultor de sustentabilidade), fornecedor especializado e ocupantes do prédio.

---

##### Roteiro Sequencial das Cenas

###### Cena 1: Início de Turno e Ronda sem Prancheta
- **Ambiente:** Corredor técnico e sala de barramentos no subsolo;
- **Ação e decisão da persona:** No início do turno, Marcos calça as luvas de proteção e consulta o smartphone corporativo antes de iniciar a ronda de inspeção, decidindo começar a verificação pelo ativo sinalizado em *Atenção*;
- **Quem interfere:** Juliana define e acompanha a prioridade do dia no painel consolidado, alinhando a fila de trabalho de Marcos antes que qualquer falha ocorra;
- **Interação e resposta da plataforma:** No aplicativo EcoFluxo, visualiza que a telemetria não invasiva já consolidou automaticamente as leituras ([RF03](#rf03), [RF04](#rf04)), indicando 95% dos pontos medidos sem desvios e listando os ativos ordenados por criticidade ([RF07](#rf07));
- **Relação com requisitos e testes:** Requisitos [**RF01**](#rf01), [**RF03**](#rf03), [**RF04**](#rf04) e [**RF07**](#rf07); Regras `RN01`, `RN03`, `RN07`, `RP01` e `RP10`; Casos de Teste **CT01** (autoteste e operação normal), **CT18** (coleta periódica de água) e **CT22** (leitura de carga operacional);
- **Sentimento e pensamento:** Confiante (+1). *"Ronda liberada e sem papelada. Posso focar direto na checagem visual dos equipamentos."*;
- **Orientação visual:** Plano médio de Marcos sorrindo ao olhar o smartphone no subsolo. Ao fundo, medidores com o gancho de prancheta vazio. Tela do celular em close-up com gráficos verdes estáveis e carimbo de conferência;
- *Legenda:* Quadro 1: Ronda sem prancheta. A telemetria automática consolida água e energia, liberando Marcos de anotações manuais.

###### Cena 2: Notificação Preditiva em Tempo Real
- **Ambiente:** Circulação do 8º pavimento, durante inspeção de rotina;
- **Ação e decisão da persona:** O smartphone vibra com sinal sonoro prioritário. Marcos interrompe a caminhada e acessa o alerta na tela de bloqueio, decidindo priorizar o atendimento imediato;
- **Quem interfere:** Juliana está em visita a outro edifício corporativo, mas visualiza simultaneamente o mesmo alerta no painel gerencial, dando segurança a Marcos de que a coordenação já está ciente sem necessidade de telefonemas;
- **Interação e resposta da plataforma:** O EcoFluxo exibe notificação crítica para o equipamento `HVAC-01` (12º andar), com corrente de 28,4 A (nominal: 18,0 A) e vibração mecânica excessiva ([RF07](#rf07), [RF08](#rf08)). O sistema descarta falha de sensor (`STATUS_SENSOR_FAULT` falso, [RF06](#rf06)) e abre janela de 30 minutos para aceite antes de escalar à coordenação;
- **Relação com requisitos e testes:** Requisitos [**RF05**](#rf05), [**RF06**](#rf06), [**RF07**](#rf07) e [**RF08**](#rf08); Regras `RN01`, `RN03`, `RP01`, `RP02`, `RP11` e `RP12`; Casos de Teste **CT02** (detecção de anomalia com alerta ao técnico), **CT05** e **CT10** (múltiplos desvios gerando crítico), **CT13** (agravamento em atendimento), **CT19** (consumo alto) e **CT20** (suspeita de vazamento contínuo);
- **Sentimento e pensamento:** Atento e proativo (+1). *"O ar-condicionado do 12º andar está sobrecarregando. Vou intervir antes que pare e os escritórios esquentem."*;
- **Orientação visual:** Primeiro plano do smartphone vibrando na mão de Marcos, com escritórios ao fundo funcionando normalmente. Tela exibindo alerta vermelho, dados anômalos e identificador do ativo;
- *Legenda:* Quadro 2: Detecção antecipada. O EcoFluxo alerta Marcos sobre a anomalia no HVAC-01 antes que a falha afete os ocupantes.

###### Cena 3: Aceite Ágil e Alinhamento com a Coordenação
- **Ambiente:** Hall da escadaria técnica em direção ao 12º andar;
- **Ação e decisão da persona:** Usando luvas de proteção em deslocamento rápido, Marcos assume a ocorrência com um único toque antes do prazo limite de escalonamento;
- **Quem interfere:** Juliana acompanha no painel que Marcos assumiu o chamado no prazo, cancelando o escalonamento automático sem necessidade de cobrança por telefone;
- **Interação e resposta da plataforma:** Marcos clica no botão amplo *"Confirmar Atendimento"*. O status muda para *"Em atendimento"*, o temporizador de SLA é interrompido e o painel de Juliana Ribeiro é atualizado em tempo real ([RF01](#rf01), [RF08](#rf08)), dispensando mensagens paralelas;
- **Relação com requisitos e testes:** Requisitos [**RF01**](#rf01) e [**RF08**](#rf08); Regras `RN01`, `RN02`, `RP03`, `RP04` e `RP08`; Casos de Teste **CT03** (confirmação no prazo cancelando aviso ao gestor), **CT06** (assunção de evento crítico), **CT07** (limite de 15 s com escalonamento), **CT08** (prevenção de repetição de alerta), **CT09** (confirmação dupla idempotente) e **CT12** (confirmação sem ocorrência);
- **Sentimento e pensamento:** No controle (+2). *"Assumi com um toque. A coordenação já está alinhada e sei exatamente o que está acontecendo."*;
- **Orientação visual:** Divisão de tela (*split-screen*): à esquerda, Marcos de luvas clica no botão verde no celular; à direita, Juliana em sua mesa visualiza o chamado assumido no monitor;
- *Legenda:* Quadro 3: Triagem instantânea. Com um toque, Marcos assume o atendimento no celular, sincronizando o status com a coordenação sem mensagens paralelas.

###### Cena 4: Diagnóstico em Campo e Operação Offline
- **Ambiente:** Casa de máquinas do 12º andar, ruidosa e com sinal Wi-Fi oscilante;
- **Ação e decisão da persona:** Marcos inspeciona direto o conjunto motor-correia do HVAC-01, sabendo previamente que o status é anomalia física real do maquinário (*Crítico*) e não falha instrumental de sensor (*STATUS_SENSOR_FAULT*), decidindo consultar o fornecedor;
- **Quem interfere:** O fornecedor especializado orienta de forma assertiva sobre a peça a partir dos dados precisos repassados por Marcos, permitindo o reparo imediato sem espera por visita presencial;
- **Interação e resposta da plataforma:** Com a oscilação de rede, o aplicativo ativa o modo contingencial com dados em cache local (*buffer offline*, [RF03](#rf03)). Marcos constata folga na correia de transmissão e executa o retensionamento mecânico, com os dados protegidos de perda ([RF06](#rf06));
- **Relação com requisitos e testes:** Requisitos [**RF03**](#rf03), [**RF06**](#rf06) e [**RF07**](#rf07); Regras `RN07`, `RN08`, `RP05`, `RP06`, `RP07`, `RP09` e `RP14`; Casos de Teste **CT04** (reparo, retorno ao normal e cálculo do MTTR), **CT11**, **CT14** e **CT15** (isolamento de leitura em falha de sensor), **CT16** e **CT17** (recuperação de comunicação) e **CT21** (normalização após intervenção);
- **Sentimento e pensamento:** Seguro e focado (+1). *"Diagnóstico certeiro. O defeito era na correia e corrigi a tempo, antes de danificar o motor."*;
- **Orientação visual:** Plano médio de Marcos ajustando a correia mecânica com ferramentas. Celular posicionado em suporte magnético indicando modo offline ativo com histórico estável;
- *Legenda:* Quadro 4: Diagnóstico assertivo. Ciente de que os sensores estavam corretos, Marcos atua direto na correia mecânica, com o app acessível mesmo sem sinal de rede.

###### Cena 5: Validação Imediata do Reparo
- **Ambiente:** Painel de comando elétrico do HVAC-01 na casa de máquinas;
- **Ação e decisão da persona:** Concluído o reparo físico, Marcos recoloca as proteções, religa o disjuntor e decide aguardar a confirmação de telemetria antes de deixar o local;
- **Quem interfere:** O fornecedor valida remotamente os parâmetros elétricos reportados, dispensando abertura de chamado adicional;
- **Interação e resposta da plataforma:** Com a recuperação de rede, o dispositivo descarrega os registros acumulados em ordem cronológica ([RF03](#rf03)). O LED verde acende no protótipo e o app exibe corrente caindo para 17,6 A e vibração estável, alterando o status para *Normal* ([RF07](#rf07));
- **Relação com requisitos e testes:** Requisitos [**RF03**](#rf03), [**RF04**](#rf04) e [**RF07**](#rf07); Regras `RN03`, `RN07`, `RP05` e `RP07`; Casos de Teste **CT04** (retorno a normal com duração registrada), **CT16** (comunicação restabelecida) e **CT21** (estabilização do consumo);
- **Sentimento e pensamento:** Satisfeito e validado (+2). *"Corrente normalizada em 17,6 A. O equipamento voltou ao padrão nominal e o reparo está comprovado na hora."*;
- **Orientação visual:** Primeiro plano de Marcos observando o painel iluminado com LEDs verdes e a curva de corrente no celular estabilizando na faixa verde;
- *Legenda:* Quadro 5: Validação em tempo real. O EcoFluxo comprova o retorno aos parâmetros nominais antes de Marcos deixar a casa de máquinas.

###### Cena 6: Encerramento com Registro Único
- **Ambiente:** Posto técnico de manutenção, em bancada com computador corporativo;
- **Ação e decisão da persona:** Marcos acessa a plataforma no computador para formalizar o encerramento do chamado na ordem de serviço (OS) corporativa da JLL de uma só vez;
- **Quem interfere:** Juliana acompanha o fechamento em tempo real no dashboard gerencial e não solicita relatórios paralelos via WhatsApp; Pedro Vaz recebe os dados auditáveis de sustentabilidade sem erros de digitação ([RF13](#rf13)); os ocupantes seguem suas atividades sem perceber nenhuma interrupção;
- **Interação e resposta da plataforma:** Marcos clica em *"Exportar Ficha Técnica"* no EcoFluxo e vincula o relatório padronizado à OS ([RF09](#rf09), [RF10](#rf10)). A plataforma mantém o histórico consolidado em D-1, calcula os indicadores WUI/EUI ([RF12](#rf12)) e exporta séries temporais completas ([RF13](#rf13));
- **Relação com requisitos e testes:** Requisitos [**RF09**](#rf09), [**RF10**](#rf10), [**RF11**](#rf11), [**RF12**](#rf12) e [**RF13**](#rf13); Regras `RN01`, `RN02`, `RN05`, `RN06`, `RN08`, `RP05`, `RP10` e `RP13`; Casos de Teste **CT04** (registro formal do histórico), **CT18** (totalização e WUI no Serial) e **CT21** (consumo estabilizado);
- **Sentimento e pensamento:** Aliviado e valorizado (+1). *"Tudo resolvido e registrado de primeira em um único lugar, sem relatórios em papel ou retrabalho."*;
- **Orientação visual:** Plano médio de Marcos à mesa de trabalho, visualizando a ficha técnica concluída no monitor com selo verde de fechamento e integração com a OS corporativa;
- *Legenda:* Quadro 6: Registro único e integrado. A emissão da ficha técnica encerra o chamado em um clique, integrando coordenação e governança ESG sem retrabalho.

---

##### Matriz Sequencial e Rastreabilidade do Storyboard

&nbsp;&nbsp;&nbsp;&nbsp;O Quadro 2 consolida a matriz sequencial de rastreabilidade do *storyboard*, conectando cada cena visual às ações da persona, à resposta da plataforma EcoFluxo, aos Requisitos Funcionais (seção 3.3.1), às Regras de Negócio e do Protótipo (seções 3.3.2 e 3.4.1.5) e aos Casos de Teste validados (seção 3.4.1.10).

<div align="center">
<sub>Quadro 2: Matriz sequencial e rastreabilidade do storyboard: narrativa, interações, requisitos e testes</sub>
</div>

| Cena | Etapa da jornada | Ambiente | Estado emocional | Ação da persona (Marcos) | Resposta da plataforma EcoFluxo | Requisitos e Regras (`RF` / `RN` / `RP`) | Casos de Teste relacionados (seção 3.4.1.10) |
| :---: | :--- | :--- | :---: | :--- | :--- | :---: | :---: |
| **1** | Ronda sem prancheta | Subsolo técnico | Confiante (+1) | Confere fechamento matinal no smartphone e inicia inspeção visual sem prancheta. | Apresenta consumo consolidado automaticamente por telemetria não invasiva e lista ativos por criticidade. | [**RF01**](#rf01), [**RF03**](#rf03), [**RF04**](#rf04), [**RF07**](#rf07)<br>`RN01`, `RN03`, `RN07`<br>`RP01`, `RP10` | **CT01**, **CT18**, **CT22** |
| **2** | Alerta antes do desvio | Circulação (8º andar) | Atento (+1) | Interrompe o trajeto ao receber vibração e som prioritário no celular. | Emite alerta crítico com parâmetros anômalos no HVAC-01 antes de parada física ou queixas de ocupantes. | [**RF05**](#rf05), [**RF06**](#rf06), [**RF07**](#rf07), [**RF08**](#rf08)<br>`RN01`, `RN03`<br>`RP01`, `RP02`, `RP11`, `RP12` | **CT02**, **CT05**, **CT10**, **CT13**, **CT19**, **CT20** |
| **3** | Decisão de agir | Escadaria de serviço | No controle (+2) | Pressiona botão amplo de aceite no celular mesmo calçando luvas de proteção. | Trava contador de SLA, assume ocorrência, cancela escalonamento e sincroniza em tempo real com Juliana. | [**RF01**](#rf01), [**RF08**](#rf08)<br>`RN01`, `RN02`<br>`RP03`, `RP04`, `RP08` | **CT03**, **CT06**, **CT07**, **CT08**, **CT09**, **CT12** |
| **4** | Diagnóstico direcionado | Casa de Máquinas (12º andar) | Seguro (+1) | Acessa dados em cache offline, checa integridade de sensores e ajusta correia mecânica. | Mantém dados acessíveis via buffer offline, descarta falha instrumental e isola erro real do ativo. | [**RF03**](#rf03), [**RF06**](#rf06), [**RF07**](#rf07)<br>`RN07`, `RN08`<br>`RP05`, `RP06`, `RP07`, `RP09`, `RP14` | **CT04**, **CT11**, **CT14**, **CT15**, **CT16**, **CT17**, **CT21** |
| **5** | Validação do reparo | Casa de Máquinas (painel) | Satisfeito (+2) | Religa equipamento e acompanha estabilização de grandezas no app e display. | Faz flush do buffer após reconexão, acende LED verde e altera status para Normal com duração registrada. | [**RF03**](#rf03), [**RF04**](#rf04), [**RF07**](#rf07)<br>`RN03`, `RN07`<br>`RP05`, `RP07` | **CT04**, **CT16**, **CT21** |
| **6** | Registro único | Posto de manutenção | Aliviado (+1) | Emite Ficha Técnica padronizada em um clique e conclui OS corporativa. | Gera evidência técnica consolidada com telemetria, atualizando coordenação e dados ESG sem retrabalho. | [**RF09**](#rf09), [**RF10**](#rf10), [**RF11**](#rf11), [**RF12**](#rf12), [**RF13**](#rf13)<br>`RN01`, `RN02`, `RN05`, `RN06`, `RN08`<br>`RP05`, `RP10`, `RP13` | **CT04**, **CT18**, **CT21** |

<div align="center">
<sup>Fonte: elaborado pelos autores (2026).</sup>
</div>

##### Benefícios Operacionais Evidenciados

1. **Atuação preventiva:** Alerta antecipado no celular antes do desvio térmico nos escritórios, evitando chamados de emergência sob pressão;
2. **Diagnóstico rápido:** Distinção entre falhas de leitura e anomalias físicas ([RF06](#rf06)), reduzindo o tempo médio de reparo (MTTR);
3. **Resiliência em campo:** Operação estável mesmo com oscilação de sinal via buffer offline ([RF03](#rf03));
4. **Comunicação unificada:** Eliminação de ligações e mensagens paralelas via sincronização direta com o painel de coordenação;
5. **Registro sem retrabalho:** Substituição de apontamentos triplos por ficha técnica única padronizada ([RF09](#rf09)), municiando os indicadores corporativos ([RF10](#rf10), [RF13](#rf13)).

#### Documentação do Uso de Inteligência Artificial (Jornadas e Storyboard)

&nbsp;&nbsp;&nbsp;&nbsp;Em conformidade com as diretrizes de transparência acadêmica do projeto, a equipe documenta que utilizou ferramentas de **Inteligência Artificial generativa** como recurso de apoio na construção dos artefatos da seção 3.2.2, distribuindo seu uso em duas frentes controladas:

1. **Geração das ilustrações visuais do Storyboard (Figura 10):** os quadros ilustrados das seis cenas foram gerados por síntese de imagem assistida por IA a partir de *prompts* descritivos elaborados pela equipe, que especificaram o personagem principal (Marcos Oliveira), o uniforme técnico, o ambiente de casa de máquinas e escritório predial, os elementos de interface (alertas no celular, semáforo de status no equipamento e ficha técnica no computador) e a progressão narrativa. As imagens geradas passaram por curadoria e composição gráfica pela equipe para assegurar consistência visual e fidelidade ao contexto real das operações da JLL;
2. **Revisão textual e estruturação da síntese comparativa:** modelos de linguagem de grande porte (LLMs) foram empregados como apoio para revisão gramatical, padronização terminológica e organização tabular da rastreabilidade entre etapas da jornada, cenas do *storyboard*, requisitos funcionais (`RF01` a `RF13`), regras (`RN01` a `RN08` e `RP01` a `RP14`) e casos de teste (`CT01` a `CT22`).

&nbsp;&nbsp;&nbsp;&nbsp;Todo o conteúdo analítico — incluindo o recorte das fases da jornada atual e futura, a escala emocional de `-2` a `+2`, a identificação de picos de satisfação e vales de frustração, os pontos de interferência entre as personas (Marcos Oliveira, Juliana Ribeiro e Pedro Vaz), o roteiro das seis cenas do *storyboard* e o vínculo com os requisitos e testes do protótipo — foi concebido, verificado e validado integralmente pelos integrantes do grupo a partir do TAPI [<sup>1</sup>](#r1) e dos alinhamentos com a JLL.

## 3.3. Solução Técnica	

### 3.3.1. Requisitos Funcionais (sprint 1, refinar e atualizar até sprint 5)

&nbsp;&nbsp;&nbsp;&nbsp;Os requisitos funcionais a seguir definem o comportamento esperado e as capacidades operacionais da plataforma IoT de gestão predial da JLL para a entrega do MVP (Sprint 1). O escopo contempla o monitoramento contínuo de ativos críticos (sistemas de climatização HVAC, chillers, bombas e quadros elétricos), o acompanhamento do consumo de utilidades (água e energia elétrica), a detecção de anomalias com emissão de alertas e o fornecimento de dados para benchmarking de sustentabilidade.

&nbsp;&nbsp;&nbsp;&nbsp;A especificação descreve o que o sistema deve fazer em termos de entradas, saídas e critérios de aceitação objetivos, separando as funcionalidades das metas quantitativas de desempenho e latência, que serão detalhadas na Sprint 2 na seção de Requisitos Não Funcionais. A rastreabilidade com as regras de negócio da JLL (RN01 a RN08) é indicada na Tabela 4.

#### Matriz de Requisitos Funcionais (MVP)

<div align="center">
<sub>Tabela 4 – Requisitos funcionais do MVP</sub>
</div>

| ID | Nome | Descrição | Ator ou componente | Entradas | Saídas | Critério de aceitação | Prioridade | Regra de negócio relacionada |
|:---:|:---|:---|:---|:---|:---|:---|:---:|:---:|
| <a id="rf01"></a>**RF01** | **Autenticação, Chave de Identificação de Usuário e Controle de Acesso por Perfil (RBAC)** | O sistema deve autenticar usuários mediante **definição de chave de identificação de usuário** (credenciais corporativas exclusivas via e-mail corporativo e senha) e controlar o **acesso a plataformas de dashboard** gerenciais e rotas operacionais conforme o perfil atribuído (`Técnico de Manutenção`, `Coordenador de Facilities`, `Consultor de Sustentabilidade`). | Módulo de Controle de Acesso / Usuário | Identificador de usuário (e-mail corporativo), senha de acesso e rota/operação requisitada na interface. | Sessão autenticada ativa com concessão de acesso ao escopo autorizado e liberação da interface correspondente, ou recusa com mensagem informativa / código HTTP 403 (Acesso Negado) para rotas não autorizadas. | O sistema valida a identidade contra o repositório de usuários, autorizando exclusivamente credenciais ativas e corretas; o perfil `Técnico de Manutenção` acessa exclusivamente a interface móvel com a fila operacional de alertas e chamados; o perfil `Coordenador de Facilities` acessa o painel gerencial desktop com dashboards analíticos, histórico e consolidações; o perfil `Consultor de Sustentabilidade` acessa os indicadores ESG, o benchmarking entre propriedades e a exportação de dados em `.csv`; qualquer tentativa de acesso a recursos fora do escopo do perfil resulta em bloqueio com código HTTP 403. | Alta (MVP) | `RN01` |
| <a id="rf02"></a>**RF02** | **Cadastro, Definição de Devices na Plataforma e Associação de Ativos Prediais** | O sistema deve permitir a **definição de devices dentro da plataforma** por meio do registro unívoco de dispositivos IoT em campo (`device_id` e endereço MAC) e sua associação lógica aos respectivos sensores instalados, aos ativos prediais monitorados (HVAC/chillers, bombas de água, quadros de energia, ramais/hidrômetros) e à localização física hierárquica (propriedade, bloco, andar e ambiente). | Coordenador de Facilities / Administrador do Sistema | Identificador exclusivo do dispositivo (`device_id`), endereço físico MAC, lista de sensores acoplados com tipos de grandeza, identificador do ativo (`asset_id`), classificação de criticidade (Tier 1 ou standard) e localização física. | Registro persistido no catálogo de dispositivos e mapeamento relacional entre ativo, device e sensor gravado na base de dados. | O sistema recusa o cadastro e sinaliza erro (código HTTP 409 – Conflito) caso o `device_id` ou o endereço MAC já existam na base de dados; toda telemetria recebida com um dado par (`device_id`, `sensor_id`) é resolvida pelo backend para a correta definição de device e ativo predial cadastrado (`asset_id`) e sua localização física correspondente. | Alta (MVP) | `RN03`, `RN07` |
| <a id="rf03"></a>**RF03** | **Conectividade Wi-Fi e Contingência com Buffer Offline** | O dispositivo IoT deve manter conexão sem fio com a rede Wi-Fi corporativa configurada, executar tentativas periódicas automáticas de reconexão sob perda de enlace e armazenar localmente as medições em memória não volátil (buffer offline) durante períodos de desconexão, retransmitindo o lote retido em ordem cronológica com marcação temporal original após a recuperação da rede. | Dispositivo IoT / Firmware do Microcontrolador | Credenciais de rede Wi-Fi (SSID e senha), status do enlace de rede e leituras de telemetria adquiridas durante a desconexão. | Enlace Wi-Fi restabelecido, descarregamento (*flush*) sequencial das telemetrias acumuladas contendo os timestamps originais de aquisição e identificadores de sequência para evitar duplicações no backend. | Durante a desconexão da rede Wi-Fi, o dispositivo continua registrando amostras com timestamps originais de aquisição gerados localmente e armazena os dados em memória não volátil (capacidade preliminar dimensionada para até 1.000 amostras); após a reconexão, as telemetrias retidas são retransmitidas em ordem cronológica (FIFO), contendo identificador único de mensagem ou timestamp que permite ao backend registrar as leituras sem criar entradas duplicadas no banco de dados. | Alta (MVP) | `RN07` |
| <a id="rf04"></a>**RF04** | **Coleta Não Invasiva de Leituras Operacionais e Utilities** | O sistema deve coletar periodicamente, por meio de sensoriamento estritamente não invasivo em campo, grandezas operacionais de maquinários críticos e consumos de utilidades, contemplando: temperatura de superfície/carcaça (°C), corrente elétrica eficaz/RMS (A), vibração mecânica (aceleração em g ou velocidade RMS em mm/s), vazão instantânea de água (m³/h ou L/min), volume acumulado de água (m³) e consumo acumulado de energia elétrica ativa (kWh), além da temperatura e da umidade do ambiente (°C e %) e da contagem de pessoas no ambiente (número de ocupantes). | Sensores / Dispositivo IoT (Hardware de Campo) | Sinais analógicos ou digitais gerados por transdutores compatíveis (transformadores de corrente split-core, sensores térmicos de contato, acelerômetros, medidores de pulso volumétrico, medidores elétricos de energia, sensores ambientais e sensores de distância para contagem de pessoas) e relógio do microcontrolador. | Estrutura interna contendo identificador do sensor (`sensor_id`), tipo da grandeza física (`tipo_medicao`), valor quantificado (`valor`), unidade padronizada (`unidade`), horário da captura (`timestamp_coleta`) e indicador de falha (`status`). | O sensoriamento adquire cada grandeza com transdutor compatível sem abertura estrutural ou perfuração invasiva que viole garantias de fábrica de chillers, bombas ou quadros elétricos; leituras com valores elétricos fora da escala ou falha de transdutor (como nulos/NaN) não são descartadas pelo firmware, sendo transmitidas com indicação de falha (`status = 'STATUS_SENSOR_FAULT'`) para isolamento pelo backend (RF06); o ciclo nominal de amostragem opera no intervalo preliminar de 30 segundos (parametrizável conforme o tipo de ativo). | Alta (MVP) | `RN03` |
| <a id="rf05"></a>**RF05** | **Formatação, Publicação e Ingestão de Telemetria MQTT** | O dispositivo IoT deve empacotar os registros de telemetria coletados em mensagens leves no formato JSON e publicá-las em tópicos no broker MQTT, cabendo à plataforma central subscrever os tópicos correspondentes, decodificar a mensagem, extrair os metadados de identificação e persistir os registros para processamento. | Dispositivo IoT (Publicador MQTT) / Plataforma Central (Assinante MQTT) | Dados estruturados no dispositivo contendo identificador do dispositivo (`device_id`), identificador do sensor (`sensor_id`), carimbo de data/hora de coleta (`timestamp_coleta`), vetor de medições com tipo, valor numérico e unidade, e código de diagnóstico de integridade do hardware (`status`). | Mensagem publicada no broker MQTT e registros decodificados persistidos na camada de armazenamento da plataforma. | A mensagem transmitida pelo dispositivo contém payload JSON válido com todos os campos obrigatórios (`device_id`, `sensor_id`, `timestamp_coleta`, `tipo_medicao`, `valor`, `unidade`, `status`); a plataforma central decodifica a mensagem recebida e persiste os dados associados à origem; a adoção de QoS 1 com PUBACK, a estrutura de tópicos `jll/{propriedade}/{ativo}/telemetria` e a base de séries temporais constituem escolhas arquiteturais preliminares do projeto para o MVP, pendentes de homologação final de infraestrutura. | Alta (MVP) | `RN07`, `RN08` |
| <a id="rf06"></a>**RF06** | **Validação de Dados e Isolamento de Falhas de Sensoriamento** | O sistema deve validar sintática e semanticamente todas as telemetrias recebidas na ingestão, diferenciando leituras fisicamente impossíveis ou corrompidas (falha de hardware/sensor) de leituras atípicas que representem anomalias operacionais reais, atribuindo a flag `STATUS_SENSOR_FAULT` aos dados impossíveis, mantendo o registro bruto para auditoria e excluindo-os dos cálculos de consumo e benchmarking. | Pipeline de Validação de Dados (Backend) | Pacotes brutos de telemetria ingeridos e tabela de limites físicos absolutos de sensoriamento (e.g. temperatura entre -20°C e 150°C, corrente RMS dentro da capacidade nominal do sensor). | Registros válidos liberados para o pipeline analítico; registros com falha física marcados com `STATUS_SENSOR_FAULT`, armazenados em log de auditoria técnica e excluídos dos totalizadores de consumo. | O validador intercepta valores fisicamente impossíveis, pacotes já recebidos com indicação de falha do firmware ou leituras ausentes/desconexões, gravando o registro bruto com a flag `STATUS_SENSOR_FAULT` em log de falhas de hardware; consultas e rotinas de cálculo de médias, consumo acumulado e indicadores ESG excluem os registros com essa flag, sem descartar a linha bruta necessária para auditoria; leituras atípicas porém fisicamente plausíveis (e.g., sobrecorrente de pico) não recebem a flag de falha de sensor e são encaminhadas para avaliação de anomalia operacional. | Alta (MVP) | `RN08` |
| <a id="rf07"></a>**RF07** | **Monitoramento em Tempo Real do Estado de Ativos Críticos** | O sistema deve monitorar e apresentar o estado operacional dos ativos prediais (com prioridade para equipamentos críticos Tier 1 como HVAC, chillers e bombas) e a conectividade dos dispositivos de campo, categorizando a condição do equipamento nos estados `Normal`, `Atenção`, `Crítico` ou `Desconectado`, com base em regras de transição explícitas. | Módulo de Monitoramento / Equipe Técnica e Gestores | Telemetrias validadas recebidas dos sensores, limiares operacionais cadastrados do ativo e timestamp da última mensagem de telemetria transmitida (*heartbeat*). | Indicador visual de estado do ativo atualizado na interface (`Normal`, `Atenção`, `Crítico` ou `Desconectado`) acompanhado da data/hora da última comunicação. | O sistema avalia as regras de transição de estado: transita para `Normal` quando todos os parâmetros monitorados estão dentro da faixa nominal; transita para `Atenção` quando qualquer parâmetro atinge o limiar de atenção do RF08; transita para `Crítico` quando parâmetros atingem o limiar crítico do RF08; transita para `Desconectado` quando o tempo decorrido desde a última transmissão ultrapassa o limiar de tolerância configurado (parâmetro preliminar de 3 ciclos nominais sem telemetria); a interface reflete a nova condição de estado assim que processada pelo backend. | Alta (MVP) | `RN03`, `RN07` |
| <a id="rf08"></a>**RF08** | **Detecção de Anomalias Operacionais e Geração de Alertas** | O sistema deve avaliar continuamente as telemetrias válidas recebidas frente aos parâmetros operacionais cadastrados para cada ativo, detectando violações de limiares de segurança, gerando eventos de alerta com nível de severidade e notificando os usuários conforme seus papéis (fila de trabalho móvel para técnicos e painel gerencial para gestores). | Motor de Regras e Alertas (Backend) / Técnicos e Gestores | Telemetrias operacionais aprovadas pelo validador e limiares de severidade cadastrados para o ativo. | Evento de alerta gerado com identificador único, ativo associado, grandeza violada, valor medido, nível de severidade e notificação visual direcionada na interface. | A identificação de parâmetro fora dos limites nominais gera um registro de alerta no banco de dados e adiciona a notificação visual na lista de ocorrências do usuário; os limiares de referência adotados no *kickoff* para HVAC (+10% para atenção, +15% ou temperatura > 85°C para crítico) constituem parâmetros preliminares de calibração que devem ser parametrizáveis por tipo de equipamento; alertas classificados como críticos são apresentados com destaque visual imediato para a equipe técnica de campo; disparos repetidos para a mesma anomalia do mesmo ativo são suprimidos por uma janela de histerese preliminar de 60 minutos; o técnico confirma o recebimento do alerta na interface móvel, com registro do horário da confirmação, e um alerta que não for confirmado em 30 minutos (prazo preliminar, configurável por ativo) passa a `Crítico` e é notificado ao `Coordenador de Facilities`. | Alta (MVP) | `RN01`, `RN02`, `RN03` |
| <a id="rf09"></a>**RF09** | **Emissão de Ficha Técnica Padronizada e Histórico de Eventos** | O sistema deve permitir a consulta ao histórico de anomalias e eventos operacionais por meio de filtros e disponibilizar a geração de uma ficha técnica padronizada em formato para impressão/PDF ao selecionar um alerta, contendo dados do ativo, localização, leitura anômala causadora e formulário para registro manual de atendimento pela equipe de manutenção, sem criar workflow autônomo de ordens de serviço. | Módulo Operacional / Técnico de Manutenção ou Coordenador de Facilities | Parâmetros de busca (intervalo de datas, ativo, severidade) ou seleção de um alerta específico. | Tabela paginada com registros históricos de ocorrências ou documento formatado (layout para impressão/PDF) contendo os dados do ativo, localização predial (edifício, bloco, andar), valor medido no disparo, data/hora da ocorrência e campos para anotação da intervenção física. | O histórico retorna os eventos filtrados correspondentes aos critérios de busca; a geração da ficha padronizada renderiza todos os campos de identificação do evento e do equipamento sem acionar chamadas a sistemas externos de ordens de serviço ou criar concorrência com o sistema corporativo legado de chamados da JLL, atendendo integralmente à restrição de negócio da `RN02`. | Média (MVP) | `RN02` |
| <a id="rf10"></a>**RF10** | **Consolidação Diária de Consumos e Desempenho em D-1** | O sistema deve executar rotina automática de consolidação diária agregando os volumes de consumo de água (m³), o consumo de energia elétrica (kWh) e as horas de operação dos ativos por setor e propriedade, referenciada ao fuso horário oficial de Brasília (BRT, UTC-3), tratando dados que cheguem com atraso e prevenindo duplicidades em reprocessamentos. | Serviço Agendador de Consolidação (Backend) | Amostras válidas de telemetria coletadas na janela compreendida entre as 00:00:00 e as 23:59:59 (BRT) do dia anterior (D-1). | Registros consolidados diários persistidos na base analítica por ativo, setor e edifício para disponibilização gerencial. | A rotina consolida os dados válidos do dia D-1 utilizando o fuso horário oficial (BRT); registros de telemetria que cheguem com atraso (decorrentes de descarregamento de buffer offline) são integrados aos totais diários correspondentes por recálculo completo do agregado do dia a partir dos dados brutos deduplicados, com sobrescrita do registro (upsert); o horário de execução às 00:00:00 BRT e a disponibilização dos relatórios às 06:00:00 BRT representam parâmetros preliminares de negócio da equipe, sujeitos a confirmação com as rotinas operacionais da JLL. | Alta (MVP) | `RN01` |
| <a id="rf11"></a>**RF11** | **Dashboards Gerenciais e Representação Gráfica dos Dados Coletados** | O sistema deve fornecer painéis de controle visuais (dashboards) em ambiente web apresentando a **representação gráfica dos dados coletados** (gráficos de séries temporais de parâmetros operacionais como temperatura, corrente e vibração, e consumo de utilidades como água em m³ e energia em kWh), permitindo a seleção de ativos, grandezas e intervalos de tempo, e exibindo os eventos de anomalia sobrepostos à curva de consumo na mesma linha temporal quando houver dados suficientes. | Módulo de Dashboards (Frontend Web) / Coordenador de Facilities | Seleção de propriedade, ativo, grandezas físicas e intervalo de datas desejado. | Gráficos interativos de séries temporais (linhas e barras) com eixos dimensionados, unidades de engenharia identificadas e marcadores visuais de ocorrências de anomalia mecânica sobre a linha do tempo de consumo. | O painel renderiza os dados históricos solicitados exibindo com precisão a representação gráfica dos dados coletados (valor numérico, data/hora e unidade de medida em cada ponto da série temporal); quando existirem eventos de anomalia registrados no período, o gráfico apresenta marcadores visuais sobrepostos à curva de consumo para permitir análise comparativa pela equipe técnica, sem inferir causalidade definitiva de forma automatizada no escopo do MVP. | Alta (MVP) | `RN01`, `RN03`, `RN06` |
| <a id="rf12"></a>**RF12** | **Indicadores ESG Normalizados e Benchmarking de Consumo** | O sistema deve calcular indicadores de intensidade de consumo energético e hídrico aplicando normalização por ocupante e por área construída, e disponibilizar funcionalidade de comparação básica de desempenho (*benchmarking*) entre propriedades do portfólio da JLL que compartilhem a mesma metodologia de apuração. | Módulo de Sustentabilidade / Consultor JLL e Coordenador de Facilities | Consumo mensal consolidado de energia (kWh) e água (m³), total médio de colaboradores alocados e área construída útil (m²) de cada edifício selecionado. | Indicadores de intensidade calculados (energético per capita em $\text{kWh/colaborador}$, energético por área em $\text{kWh/m}^2$, hídrico per capita em $\text{m}^3\text{/colaborador}$ e hídrico por área em $\text{m}^3\text{/m}^2$) e gráfico comparativo com classificação de eficiência entre propriedades com dados compatíveis. | O sistema calcula separadamente os indicadores per capita e por área conforme os critérios definidos na regra de negócio RN05; caso os dados de ocupação não estejam disponíveis para um edifício, o sistema omite o cálculo per capita e sinaliza explicitamente a ausência do dado, restringindo o benchmarking entre propriedades exclusivamente à métrica comum disponível (ou per capita, ou área), prevenindo rankings distorcidos ou incomparáveis. | Alta (MVP) | `RN05` |
| <a id="rf13"></a>**RF13** | **Exportação de Séries Históricas e Telemetria em Formato .CSV** | O sistema deve permitir a exportação dos dados de medições de telemetria, indicadores consolidados de utilidades e histórico de anomalias em arquivos tabulares padronizados com extensão `.csv`, contendo metadados de identificação, cabeçalhos explicativos e codificação de caracteres padronizada para auditorias externas e análises em ferramentas de BI. | Usuário (Coordenador de Facilities / Consultor de Sustentabilidade) / Módulo de Exportação | Seleção de propriedade, intervalo de datas, tipo de conjunto de dados a exportar (telemetria de ativos, consumo de utilidades ou histórico de alertas) e comando de exportação. | Arquivo tabular com extensão `.csv` em codificação UTF-8 e delimitador padronizado disponibilizado para download. | O arquivo gerado contém cabeçalho estruturado com colunas para identificador do ativo/dispositivo, data/hora em formato ISO 8601, grandeza, unidade de medida, valor numérico e rótulo de validação (`STATUS_NORMAL` ou `STATUS_SENSOR_FAULT`), sendo legível e interpretável sem truncamento de caracteres em softwares de planilha convencionais; a funcionalidade é parte integrante do escopo mínimo sustentado pelo TAPI da JLL. | Alta (MVP) | N/A (Funcionalidade sustentada diretamente pela especificação do MVP no documento TAPI da JLL) |

<div align="center">
<sup>Fonte: elaborado pelos autores (2026).</sup>
</div>

### 3.3.2. Regras de Negócio (sprint 1, refinar até sprint 5)

&nbsp;&nbsp;&nbsp;&nbsp;As regras de negócio a seguir estabelecem as diretrizes corporativas, políticas de governança, restrições operacionais e lógicas de cálculo da plataforma IoT desenvolvida para a **JLL (Jones Lang LaSalle)**. O levantamento foi estruturado a partir das sessões formais de alinhamento (*kickoff*) e entrevistas com a liderança de engenharia e gestão de facilities da contratante, garantindo aderência estrita aos processos da empresa, aos contratos corporativos vigentes e às fronteiras de escopo do MVP. Todas as regras foram redigidas de forma objetiva, mensurável e testável, associando-se diretamente aos Requisitos Funcionais (RFs) correspondentes, conforme a Tabela 5.

<div align="center">
<sub>Tabela 5 – Regras de negócio da JLL</sub>
</div>

| ID | Regra de Negócio (Enunciado Normativo) | RF(s) Relacionado(s) | Condição de Aplicação | Entradas & Saídas | Restrições & Exceções de Negócio | Critério de Validação | Status de Homologação |
|:---:|---|:---:|---|---|---|---|:---:|
| **RN01** | **Política de Consolidação Temporal e Segregação Operacional da Informação:** O sistema DEVE segregar a disponibilização dos dados conforme a função operacional: para o atendimento técnico em campo, as informações operacionais e alertas acionáveis devem ser fornecidos em tempo real; para a gestão estratégica de contratos e facilities, os dados de desempenho, consumo e indicadores ESG devem ser consolidados em **D-1** (fechamento diário), assegurando bases históricas auditáveis e sem flutuações intradiárias transitórias. | `RF01`<br>`RF08`<br>`RF10`<br>`RF11` | Autenticação do usuário e rotinas de exibição/processamento de dados na plataforma. | **E:** Perfil do usuário (`Técnico de Manutenção`, `Coordenador de Facilities` ou `Consultor de Sustentabilidade`), telemetrias em tempo real e base histórica agregada.<br>**S:** Fila de alertas em tempo real (visão de campo) ou relatórios/dashboards consolidados em D-1 (visão gestora). | Vedada a alteração retroativa de consolidações já fechadas sem registro de reprocessamento em log de auditoria. Diretriz de usabilidade: interfaces de campo devem priorizar visualização leve e acionável. | Verificação de permissões e conferência de que relatórios gerenciais utilizam exclusivamente a base fechada D-1. | **Preliminar** |
| **RN02** | **Desacoplamento e Não Intervenção no Workflow Corporativo de Ordens de Serviço (OS):** Ao identificar anomalias ou violações de parâmetros operacionais, a plataforma DEVE gerar eventos de alerta e disponibilizar a emissão de ficha técnica padronizada para atendimento, sendo VEDADA a criação autônoma de workflow completo de OS no escopo da plataforma, de modo a prevenir conflito, redundância ou descontinuidade no sistema corporativo legado de chamados da JLL. | `RF08`<br>`RF09` | Detecção de anomalia ou ultrapassagem de limiares operacionais cadastrados. | **E:** Registro de anomalia (`asset_id`, grandeza violada, severidade, timestamp de disparo).<br>**S:** Notificação de alerta na plataforma e ficha técnica padronizada para impressão/PDF. | A integração automatizada via API com o ERP/sistema de chamados da JLL é tratada como evolução futura, fora do escopo do MVP. | Confirmação de que o ciclo do alerta gera notificação e ficha descritiva sem acionar criação de chamado em software externo. | **Preliminar** |
| **RN03** | **Priorização Crítica de Sistemas HVAC / Climatização:** Equipamentos de ar-condicionado central, chillers e bombas de água gelada DEVEM ser classificados com nível de criticidade máxima (*Tier 1*). O monitoramento contínuo desses ativos tem prioridade operacional absoluta de processamento e resposta, tolerando desvios térmicos e mecânicos apenas dentro de faixas estritas de segurança para assegurar a continuidade de ambientes corporativos críticos. | `RF02`<br>`RF04`<br>`RF07`<br>`RF08`<br>`RF11` | Cadastro de equipamentos, processamento contínuo de regras de alerta e categorização de risco. | **E:** Tipo de ativo (`HVAC_CHILLER`, `BOMBA`), telemetrias operacionais (temperatura de carcaça, corrente RMS, vibração mecânica).<br>**S:** Classificação 'Tier 1' no catálogo de ativos, estado operacional atualizado e alertas prioritários. | Restrições de instalação física: o sensoriamento deve ser estritamente não invasivo (sensores de contato e split-core), sem desmontagem ou perfuração que viole garantias do maquinário. | Simulação de anomalia térmica em chiller gerando notificação crítica prioritária em tempo hábil para a equipe técnica. | **Preliminar** |
| **RN04** | **Alinhamento à Periodicidade Contratual de Manutenção Preventiva:** O acompanhamento preditivo, o registro contínuo de horas de operação (horímetro estimado) e o histórico consolidado de intervenções operacionais DEVEM sincronizar-se e fornecer subsídios diretos para os ciclos de manutenção preventiva padronizados adotados pela JLL: **trimestral (3 meses), semestral (6 meses) e anual (12 meses)**, emitindo fichas técnicas padronizadas de diagnóstico e avisos de tendência com antecedência para viabilizar o planejamento prévio de sobressalentes e equipes em campo. | `RF07`<br>`RF08`<br>`RF09`<br>`RF10` | Módulo de gestão operacional, histórico de eventos de anomalia e consolidação de horas de uso dos equipamentos Tier 1. | **E:** Timestamp de ocorrências, histórico consolidado D-1 de horas de operação e fichas técnicas emitidas.<br>**S:** Relatório histórico de anomalias acumuladas por equipamento para direcionamento das rotinas preventivas trimestrais e semestrais. | A emissão de alertas e fichas subsidia a decisão humana das equipes de facilities sem gerar abertura autônoma de ordens de serviço no software externo da JLL (conforme restrição da RN02). | Conferência no banco de dados e nos dashboards de que as fichas técnicas e os eventos acumulados alimentam diretamente os relatórios preventivos dos ciclos trimestral e semestral. | **Implementado no MVP (Interface e Histórico de Apoio às Preventivas)** |

<div align="center">
<sup>Fonte: elaborado pelos autores (2026).</sup>
</div>

### 3.3.3. Requisitos Não Funcionais — 8 Eixos ISO/IEC 25010 (sprints 2 a 5)

&nbsp;&nbsp;&nbsp;&nbsp;A especificação de qualidade da plataforma EcoFluxo apoia-se no modelo internacional **ISO/IEC 25010 (Systems and software Quality Requirements and Evaluation — SQuaRE)**, que estrutura as características de qualidade de software e hardware em oito eixos complementares. Para assegurar verificabilidade técnica e atendimento pleno aos critérios de aceitação, cada eixo foi associado a subcaracterísticas fundamentais, métricas quantitativas, metas numéricas objetivas para o MVP e métodos empíricos de validação:

<div align="center">
<sub>Tabela 5.1 – Requisitos Não Funcionais segundo os 8 Eixos da ISO/IEC 25010</sub>
</div>

| Eixo ISO/IEC 25010 | Subcaracterística | Métrica Objetiva de Avaliação | Unidade | Meta Numérica (Critério de Aceitação no MVP) | Método e Ferramenta de Verificação |
| :--- | :--- | :--- | :---: | :--- | :--- |
| **1. Adequação Funcional** | Completude Funcional | Proporção de requisitos funcionais essenciais do MVP implementados e homologados | $\%$ | $\ge 100\%$ das funções de leitura, alerta e persistência operacionais | Execução completa da suíte de casos de teste da RTM (seção 3.3.4). |
| **2. Eficiência de Desempenho** | Comportamento Temporal | Tempo decorrido entre a detecção do limiar de anomalia no sensor e a sinalização física/serial | $\text{ms}$ | Latência total $\le 1200\text{ ms}$ entre leitura anômala e disparo do alarme | Cronometragem por carimbo de data/hora de alta resolução (`micros()`) no ESP32. |
| **3. Compatibilidade** | Interoperabilidade | Taxa de conformidade dos pacotes de dados frente ao schema JSON padronizado da plataforma | $\%$ | $100\%$ dos pacotes transmitidos aderentes à especificação formal (zero rejeições) | Validação automática de payloads ingeridos via biblioteca `jsonschema` no backend. |
| **4. Usabilidade** | Reconhecibilidade e Apreensibilidade | Tempo médio despendido pelo operador técnico para identificar e compreender o estado de alarme | $\text{s}$ | Tempo de reconhecimento visual $\le 5,0\text{ s}$ na interface móvel ou display local | Teste cronometrado com usuários representativos da persona operacional Marcos Oliveira. |
| **5. Confiabilidade** | Tolerância a Falhas e Recuperabilidade | Tempo de reinicialização e restabelecimento operacional automático após travamento de software | $\text{s}$ | Recuperação autônoma do microcontrolador em $\le 5,0\text{ s}$ via Watchdog Timer (WDT) | Injeção deliberada de falha de execução (`while(1)`) e medição de reinício pelo hardware WDT. |
| **6. Segurança** | Confidencialidade e Autenticidade | Presença de credenciais de Wi-Fi, banco ou broker codificadas em texto plano no código público | contagem | $0$ credenciais expostas no código-fonte versionado do repositório | Varredura estática de vulnerabilidades e credenciais com ferramentas linter e git hooks. |
| **7. Manutenibilidade** | Modularidade e Analisabilidade | Fragmentação e variação da memória heap dinâmica do firmware durante execução contínua | bytes | $0\text{ bytes}$ de perda ou vazamento de heap alocado dinamicamente após 24h de uso | Substituição integral da classe `String` por `snprintf` e medição via `esp_get_free_heap_size()`. |
| **8. Portabilidade** | Adaptabilidade | Compatibilidade cruzada do código-fonte entre o simulador Wokwi e a placa física de bancada | $\%$ | $100\%$ do firmware executável em ambas as plataformas sem alteração no código | Compilação e execução bem-sucedida do mesmo sketch no Wokwi e no ESP32 físico. |

<div align="center">
<sup>Fonte: elaborado pelos autores (2026).</sup>
</div>

### 3.3.4. Matriz de Rastreabilidade (RTM) (sprints 1 a 5)

&nbsp;&nbsp;&nbsp;&nbsp;A Matriz de Rastreabilidade de Requisitos (RTM) consolida a rastreabilidade bidirecional da solução IoT desenvolvida para a **JLL**, vinculando as Personas atendidas, os Requisitos Funcionais (RFs), as Regras de Negócio corporativas (RNs), os critérios objetivos de aceitação, os Casos de Teste (CTs) e as evidências planejadas para validação do sistema ao longo das sprints. A Tabela 6 apresenta a matriz atualizada, contemplando a cobertura completa de testes inclusive para conectividade Wi-Fi e publicação MQTT.

<div align="center">
<sub>Tabela 6 – Matriz de rastreabilidade de requisitos</sub>
</div>

| Persona / Ator | RF | RN(s) Relacionada(s) | Critério de Aceite / Comportamento Esperado | Regra do protótipo → Caso de teste (seção 3.4.1) | Evidência Planejada |
|---|:---:|:---:|---|:---:|---|
| **Técnico de Manutenção**, **Coordenador de Facilities**, **Consultor de Sustentabilidade** | RF01 | RN01 | Bloqueio de login com credenciais incorretas; Técnico de Manutenção acessa exclusivamente a rota móvel operacional com fila de alertas; Coordenador de Facilities acessa rota desktop com dashboards analíticos; Consultor de Sustentabilidade acessa os indicadores ESG, o benchmarking e a exportação .csv; tentativa de acesso não autorizada retorna código HTTP 403 e registra log de auditoria. | Planejado (sprints 2 a 5) | Log de autenticação no backend e captura de tela de bloqueio HTTP 403 em rota restrita. |
| **Coordenador de Facilities** | RF02 | RN03, RN07 | Recusa de cadastro com retorno de erro HTTP 409 caso device_id ou MAC já existam; para cada pacote recebido com o par (device_id, sensor_id), o backend resolve o ativo monitorado (asset_id), classificação de criticidade (ex.: HVAC Tier 1) e localização predial (bloco, andar). | Planejado (sprints 2 a 5) | Script de migração do banco com constraints de unicidade e teste unitário de resolução relacional. |
| **Dispositivo IoT** (Firmware ESP32) | RF03 | RN04, RN07 | Em caso de perda de sinal Wi-Fi, armazena amostras localmente com timestamp original de coleta (timestamp_coleta), retendo até 1.000 amostras sem perda; ao restabelecer conexão, retransmite os dados retidos em estrita ordem cronológica via MQTT com QoS 1 sem duplicidade. | RP15 → CT23 | Log serial do ESP32 registrando amostras retidas durante corte controlado de rede e conferência de ingestão no backend. |
| **Dispositivo IoT** (Transdutores) | RF04 | RN03 | Coleta a cada 30 segundos de grandezas elétricas (corrente RMS via transdutor split-core), térmicas (temperatura de carcaça em chillers e bombas), vibração mecânica, consumo de utilidades (vazão e volume de água e energia em kWh), condições do ambiente (temperatura e umidade) e contagem de pessoas, de forma estritamente não invasiva e sem violação de garantias do maquinário. | RP10 → CT18 | Tabela de leituras brutas adquiridas por sensores de bancada e inspeção visual de instalação física não invasiva. |
| **Dispositivo IoT**, **Backend** | RF05 | RN04, RN07, RN08 | Publicação de payload JSON padronizado com metadados obrigatórios (device_id, sensor_id, timestamp_coleta, tipo_medicao, valor, unidade e status); descarte idempotente de mensagens duplicadas via chave primária composta (sensor_id, timestamp_coleta) e aviso de desconexão via LWT. | RP16 → CT24 | Payload JSON capturado no broker MQTT e log de inserção idempotente na base de dados. |
| **Coordenador de Facilities** | RF06 | RN08 | Leituras com valores fora dos limites físicos absolutos recebem a flag STATUS_SENSOR_FAULT, são registradas em log técnico de inconsistência e expurgadas compulsoriamente de cálculos de consumo e médias de utilidades. | RP06, RP09, RP14 → CT08, CT11, CT14, CT15 | Log de telemetrias com STATUS_SENSOR_FAULT e teste automatizado comprovando não interferência nos totalizadores de consumo. |
| **Técnico de Manutenção** | RF07 | RN03, RN04, RN07 | Apresentação em tempo real do estado operacional de ativos críticos Tier 1, categorizados em Normal, Atenção, Crítico ou Desconectado (transição para Desconectado sob ausência de telemetria por 90 segundos / 3 ciclos de amostragem). | RP01, RP02, RP05, RP07 → CT02, CT04, CT05, CT08, CT10, CT13, CT16, CT17 | Gravação de tela de transição de estados na interface web e teste de timeout/heartbeat de desconexão. |
| **Técnico de Manutenção** | RF08 | RN01, RN02, RN03, RN04 | Disparo de alerta de Atenção para desvio térmico contínuo de $+10\%$ e Crítico para $+15\%$ ou temperatura de carcaça $> 85^\circ\text{C}$; supressão automática de disparos repetidos para a mesma anomalia em janela de histerese de 60 minutos; confirmação do alerta pelo técnico com registro do horário e, sem confirmação em 30 minutos, elevação para Crítico com aviso ao Coordenador de Facilities. | RP01, RP02, RP03, RP04, RP08, RP11, RP12 → CT02, CT03, CT05, CT06, CT07, CT08, CT09, CT10, CT12, CT13, CT17, CT19, CT20, CT21 | Registro de alerta persistido no banco com severidade correta e log de supressão por histerese temporal. |
| **Técnico de Manutenção** | RF09 | RN02, RN04 | Seleção de alerta gerando ficha técnica padronizada em formato para impressão/PDF contendo identificador do ativo, localização, data/hora, grandeza anômala e valor medido, fornecendo subsídio documental às rotinas preventivas sem abertura autônoma de chamado em software externo. | RP05 → CT04 | Arquivo PDF gerado com dados do evento e confirmação de não acionamento de API de OS externa. |
| **Coordenador de Facilities** | RF10 | RN01, RN04 | Execução de rotina diária às 00:00 BRT agregando consumos, horas de operação e KPIs do dia anterior (00:00 às 23:59 BRT), disponibilizando relatórios às 06:00 BRT; recálculo idempotente do agregado do dia (upsert) para amostras atrasadas vindas de contingência de rede. | Planejado (sprints 2 a 5) | Registros na tabela agregada diária e log de execução do job às 00:00 BRT comprovando atualização sem duplicidade. |
| **Coordenador de Facilities**, **Consultor de Sustentabilidade** | RF11 | RN01, RN03, RN06 | Renderização gráfica de séries temporais de consumo (m³ e kWh) com marcadores de sobreposição no momento da falha mecânica, exibindo anotação visual do desvio físico ($\Delta\text{kWh}$ e $\Delta\text{m}^3$), sem arbitrar valores monetários fictícios em Reais. | Planejado (sprints 2 a 5) | Captura de tela do gráfico interativo com marcador temporal e cálculo do desvio físico associado. |
| **Consultor de Sustentabilidade** | RF12 | RN05 | Cálculo dos índices de consumo per capita (kWh/colaborador e m³/colaborador) e por área útil (kWh/m² e m³/m²); bloqueio algorítmico de comparações de ranking entre propriedades avaliadas sob bases métricas divergentes. | RP13 → CT18 | Relatório de sustentabilidade gerado com memorial de cálculo e mensagem de bloqueio de comparação mista em tela. |
| **Coordenador de Facilities**, **Consultor de Sustentabilidade** | RF13 | *N/A (TAPI JLL)* | Exportação de arquivo tabular .csv em codificação UTF-8 e delimitador padronizado, contendo colunas com device_id, timestamp_coleta (ISO 8601), grandeza, valor, unidade e rótulo de validação (STATUS_NORMAL ou STATUS_SENSOR_FAULT), legível sem perda de caracteres. | RP10 → CT18 | Arquivo CSV exportado e teste automatizado de validação de esquema de colunas e encoding UTF-8. |

<div align="center">
<sup>Fonte: elaborado pelos autores (2026).</sup>
</div>

> **Nota de Rastreabilidade sobre a RN04 (Alinhamento Preventivo no MVP):** A regra corporativa **RN04 (Alinhamento à Periodicidade Contratual de Manutenção Preventiva)** está plenamente integrada ao MVP por meio dos requisitos `RF07` (estado operacional em tempo real), `RF08` (detecção de desvios térmicos e mecânicos que antecipam quebras), `RF09` (geração de ficha técnica padronizada para registro das intervenções físicas) e `RF10` (consolidação de horas de uso e consumos em D-1). A plataforma fornece às equipes de *facilities* da JLL a base de dados histórica necessária para o planejamento tempestivo dos ciclos preventivos trimestrais, semestrais e anuais.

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


### 3.3.6. Arquitetura do Protótipo (sprint 4)	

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

### 3.4.1. Protótipo Inicial do Projeto usando o Simulador Wokwi (sprint 1)

**Link do protótipo no Wokwi:** [https://wokwi.com/projects/478420812394755073](https://wokwi.com/projects/478420812394755073)

&nbsp;&nbsp;&nbsp;&nbsp;Antes da construção do circuito no simulador, a equipe definiu o cenário de uso, as entradas, as saídas, os estados e as regras de comportamento do protótipo. Essa definição orienta a implementação do firmware e serve de base para os casos de teste. Por usar componentes simples (botões, LEDs, um potenciômetro e um display), o protótipo representa uma fatia reduzida do MVP descrito nas seções 3.3.1 e 3.3.2, preservando a lógica de negócio e simplificando apenas a aquisição dos sinais. Ao longo da seção, as entradas são identificadas pelo prefixo **E**, as saídas pelo prefixo **S** e as regras do protótipo pelo prefixo **RP** (Regra do Protótipo).

#### 3.4.1.1. Cenário de Uso

&nbsp;&nbsp;&nbsp;&nbsp;O protótipo simula um **circuito IoT instalado em um edifício corporativo gerenciado pela JLL**, montado com um ESP32 DevKit V1 (o mesmo tipo de microcontrolador previsto para os nós IoT reais) e responsável por monitorar dois pontos que cobrem os dois eixos do MVP:

- **Manutenção: equipamento de ar-condicionado central (HVAC-01):** representa a máquina que resfria o prédio (*chiller*) ou a unidade que distribui o ar frio nos andares (*fan coil*), com sensores que medem vibração e temperatura. Por ser um equipamento essencial para o funcionamento do prédio, ele tem prioridade máxima de monitoramento (RN03).
- **Consumo de água: hidrômetro do prédio (AGUA-01):** representa o medidor instalado na entrada de água do edifício, que envia um sinal (pulso) a cada 10 litros consumidos. Com isso, é possível acompanhar o consumo e identificar gastos altos ou vazamentos.

&nbsp;&nbsp;&nbsp;&nbsp;No dispositivo real, esses sensores enviariam leituras a um gateway. No Wokwi, **os botões simulam os eventos dos sensores e as ações do técnico**, **os LEDs e o display representam a sinalização local de status do ativo** e o **Serial Monitor representa as notificações e o histórico de eventos** que seriam enviados à plataforma. Nas notificações, o gestor corresponde ao perfil Coordenador de *Facilities* e o time de sustentabilidade, ao perfil Consultor de Sustentabilidade (seção 3.2.1).

&nbsp;&nbsp;&nbsp;&nbsp;Com isso, o protótipo cobre o monitoramento em tempo real do estado dos ativos (RF07), a detecção de anomalias com notificação (RF08), o isolamento de falhas de sensoriamento (RF06), a coleta de consumo de utilidades (RF04), a base para normalização e comparação entre propriedades (RF12) e o histórico exportável em formato CSV (RF13).

#### 3.4.1.2. Entradas

&nbsp;&nbsp;&nbsp;&nbsp;As entradas representam o que, no prédio real, seria detectado por um sensor ou feito pelo técnico. Os cinco botões e o potenciômetro de carga do protótipo estão descritos na Tabela 7.

<div align="center">
<sub>Tabela 7 – Entradas do protótipo</sub>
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

&nbsp;&nbsp;&nbsp;&nbsp;As saídas mostram ao técnico, no próprio local, a situação do equipamento e do consumo de água, e registram os avisos que seriam enviados à plataforma. Os LEDs, o display e o Serial Monitor estão descritos na Tabela 8.

<div align="center">
<sub>Tabela 8 – Saídas do protótipo</sub>
</div>

| ID | Componente | Pino | O que indica |
|:---:|:---|:---:|:---|
| **S01** | LED verde | 25 | Equipamento funcionando normalmente |
| **S02** | LED amarelo | 33 | Aceso: um problema detectado. Piscando devagar: alerta já em atendimento |
| **S03** | LED vermelho | 32 | Aceso: situação crítica. Piscando rápido: falha de sensor. Piscando devagar: situação crítica já em atendimento |
| **S04** | LED azul | 23 | Piscando: o sistema está se comunicando normalmente. Apagado: sem comunicação |
| **S05** | Serial Monitor | Não se aplica | Avisos enviados a cada pessoa e histórico de eventos, em um formato que pode ser aberto como planilha |
| **S06** | LED de água (branco) | 19 | Pisca a cada pulso de água recebido. Aceso: consumo alto. Piscando rápido: suspeita de vazamento |
| **S07** | Display LCD 16x2 | 21 e 22 | 1ª linha: situação do HVAC-01 e carga. 2ª linha: consumo do período e WUI. Permite consultar o status sem o Serial Monitor. Durante uma falha de sensor, mostra "SEM LEITURA" |

<div align="center">
<sup>Fonte: elaborado pelos autores (2026).</sup>
</div>

#### 3.4.1.4. Estados do Sistema

&nbsp;&nbsp;&nbsp;&nbsp;O sistema acompanha o HVAC e o consumo de água de forma independente: um problema em um não altera o outro. A única exceção é a falha de sensor (E04), que afeta os dois.

&nbsp;&nbsp;&nbsp;&nbsp;As situações possíveis do HVAC-01 estão descritas na Tabela 9. Quando duas acontecem ao mesmo tempo, vale a mais grave, nesta ordem: falha de sensor, crítico, alerta ou em atendimento, normal.

<div align="center">
<sub>Tabela 9 – Situações do HVAC-01</sub>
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

&nbsp;&nbsp;&nbsp;&nbsp;As situações do medidor AGUA-01 estão descritas na Tabela 10. O consumo é avaliado a cada 10 segundos e, se houver duas situações, vale a mais grave, nesta ordem: sem leitura, suspeita de vazamento, consumo alto, consumo normal.

<div align="center">
<sub>Tabela 10 – Situações do medidor AGUA-01</sub>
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

&nbsp;&nbsp;&nbsp;&nbsp;As regras definem o que o sistema faz entre a leitura das entradas e o acionamento das saídas, e indicam quando cada mudança de situação acontece. Cada regra está ligada ao requisito funcional (RF) ou à regra de negócio (RN) da JLL que representa, conforme descrito na Tabela 11.

<div align="center">
<sub>Tabela 11 – Regras do protótipo</sub>
</div>

| ID | Regra | Rastreabilidade |
|:---:|:---|:---:|
| **RP01** | Um problema no HVAC (vibração ou temperatura) coloca o equipamento em alerta e avisa o técnico. | `RF07`, `RF08` |
| **RP02** | Dois problemas ao mesmo tempo colocam o equipamento em situação crítica e avisam o técnico e o gestor. | `RF07`, `RF08`, `RN03` |
| **RP03** | Se o técnico não confirmar um alerta em 15 segundos, a situação passa a crítica e o gestor é avisado. O prazo representa, de forma reduzida, o tempo de atendimento previsto em contrato (30 minutos no RF08). | `RF08` |
| **RP04** | Quando o técnico confirma o alerta (E03), o aviso ao gestor é cancelado, a situação passa a "em atendimento" e o tempo de resposta fica registrado. | `RF08` |
| **RP05** | Quando todos os problemas são resolvidos, o equipamento volta ao normal e o sistema registra quanto tempo o problema durou, o que permite calcular o tempo médio de reparo. | `RF07`, `RF09` |
| **RP06** | Durante uma falha de sensor, os botões de vibração e temperatura são ignorados, e o sistema registra que essas leituras foram descartadas. | `RF06`, `RN08` |
| **RP07** | Quando a comunicação volta, o sistema reavalia a situação com base nos problemas que continuam ativos, sem voltar direto ao normal. | `RF07`, `RN07` |
| **RP08** | Se o técnico confirmar sem haver nenhum alerta, nada muda, e o sistema registra que não havia evento ativo. | `RF08` |
| **RP09** | Toques muito rápidos ou acidentais são ignorados, e segurar o botão pressionado conta como um único toque, evitando leituras falsas. | `RF06` |
| **RP10** | Cada pulso de água soma 10 litros ao consumo total. A cada 10 segundos, o sistema registra o consumo do período e o total acumulado. | `RF04`, `RF13` |
| **RP11** | Consumo de 50 litros ou mais em 10 segundos é considerado alto, e o técnico e o time de sustentabilidade são avisados. | `RF08` |
| **RP12** | Se o consumo não zera por três períodos seguidos, há suspeita de vazamento, e o técnico e o gestor são avisados. Em um prédio sem vazamento, sempre há momentos sem consumo. | `RF08`, `RN06` |
| **RP13** | A cada 10 segundos, o sistema calcula o consumo de água por metro quadrado (WUI), dividindo o total de litros pela área do prédio (2.000 m², valor fictício). Esse indicador permite comparar prédios de tamanhos diferentes. | `RF12`, `RN05` |
| **RP14** | Durante uma falha de sensor, os pulsos de água são ignorados e não entram no consumo, e o sistema registra que foram descartados. | `RF06`, `RN08` |

<div align="center">
<sup>Fonte: elaborado pelos autores (2026).</sup>
</div>

#### 3.4.1.6. Relação entre Entrada, Processamento e Saída

&nbsp;&nbsp;&nbsp;&nbsp;Para verificar o funcionamento do protótipo, cada ação nas entradas foi relacionada à regra aplicada e ao resultado esperado nas saídas. Essas situações, que servem de base para os casos de teste, estão descritas na Tabela 12.

<div align="center">
<sub>Tabela 12 – Relação entre entrada, processamento e saída</sub>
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

&nbsp;&nbsp;&nbsp;&nbsp;O circuito montado no simulador está apresentado na Figura 11. Os cinco botões (E01 a E05) ficam na parte de baixo da protoboard e os cinco LEDs (S01 a S04 e S06) na parte de cima, cada um com um resistor de 330 Ω. O potenciômetro de carga (E06) e o display LCD (S07) ficam ligados diretamente ao ESP32, e todos os componentes compartilham o mesmo terra (GND).

<div align="center">
<sub>Figura 11 – Circuito do protótipo HVAC-01 + AGUA-01 no Wokwi</sub><br>
<img src="../assets/computacao/prototipo-wokwi/circuito-wokwi-hvac01-agua01.png" width="100%"><br>
<sup>Fonte: elaborado pelos autores (2026).</sup>
</div>

#### 3.4.1.8. Arquitetura Inicial do Código

&nbsp;&nbsp;&nbsp;&nbsp;Nesta etapa foi construída a estrutura base do código, que organiza as entradas e saídas do protótipo e serve de ponto de partida para as regras descritas na seção 3.4.1.5. O código já identifica cada botão pressionado e registra o evento no Serial Monitor, faz o autoteste dos LEDs ao ligar e mantém o LED azul piscando para indicar que o sistema está em funcionamento. A versão atual do código, que já inclui o comportamento funcional descrito na seção 3.4.1.9, está disponível em [src/firmware/prototipo-wokwi/sketch.ino](../src/firmware/prototipo-wokwi/sketch.ino), junto com o circuito (`diagram.json`) e a lista de bibliotecas (`libraries.txt`) exportados do Wokwi.

&nbsp;&nbsp;&nbsp;&nbsp;O código foi dividido em duas classes, `Botao` e `Led`, que representam os componentes físicos do protótipo e são usadas em `setup()` e `loop()`, e em quatro funções auxiliares, cada uma com uma responsabilidade específica: `registrar()` escreve as mensagens no Serial Monitor, `autoteste()` acende todos os LEDs por 1 segundo ao ligar, `lerEntradas()` verifica quais botões foram pressionados e `indicarFuncionamento()` faz o LED azul piscar sem travar a leitura dos botões. Os nomes seguem os mesmos identificadores usados nesta seção, como `PINO_E01_VIBRACAO` e `PINO_S04_AZUL`, e estão em português, como no restante do projeto. O resultado da execução no simulador está apresentado na Figura 12.

<div align="center">
<sub>Figura 12 – Execução da arquitetura inicial do código no Wokwi</sub><br>
<img src="../assets/computacao/prototipo-wokwi/arquitetura-inicial.png" width="100%"><br>
<sup>Fonte: elaborado pelos autores (2026).</sup>
</div>

#### 3.4.1.9. Comportamento Funcional

&nbsp;&nbsp;&nbsp;&nbsp;Nesta etapa, o código passou a aplicar as situações e regras definidas nas seções 3.4.1.4 e 3.4.1.5. Para isso, foram criadas duas novas classes, uma para cada equipamento monitorado: `MonitorHVAC`, que decide a situação do HVAC-01, controla o prazo de 15 segundos para o técnico confirmar e calcula o tempo médio de reparo, e `MedidorAgua`, que soma os pulsos, fecha um período a cada 10 segundos, identifica consumo alto e suspeita de vazamento e calcula o WUI. A classe `Botao` passou a ignorar toques instáveis ou com menos de 30 milissegundos, a classe `Led` passou a funcionar por modos (apagado, aceso, piscando devagar e piscando rápido), e novas funções passaram a ler a carga do potenciômetro, atualizar os LEDs e atualizar o display. A cada repetição do `loop()`, o sistema lê os botões, verifica os prazos, atualiza os LEDs e o display e registra no Serial Monitor cada mudança de situação, indicando quem deve ser avisado e a situação atual dos dois equipamentos.

&nbsp;&nbsp;&nbsp;&nbsp;A Figura 13 mostra o sistema durante uma falha de sensor, com o display indicando "SEM LEITURA" e o pulso de água sendo descartado.

<div align="center">
<sub>Figura 13 – Comportamento do protótipo durante uma falha de sensor no Wokwi</sub><br>
<img src="../assets/computacao/prototipo-wokwi/comportamento-funcional.png" width="100%"><br>
<sup>Fonte: elaborado pelos autores (2026).</sup>
</div>

#### 3.4.1.10. Casos de Teste

&nbsp;&nbsp;&nbsp;&nbsp;Os casos de teste verificam no Wokwi as situações e regras descritas nas seções anteriores, cobrindo a inicialização, cada botão e cada sinalização dos LEDs e do display. Eles são classificados em **sucesso** (funcionamento esperado), **limite** (prazos, quantidades e botões segurados, repetidos ou acionados juntos) e **falha** (ações inválidas, perda de comunicação e recuperação). Cada caso parte do sistema recém-ligado, exceto quando indica outro caso como ponto de partida, e está descrito na Tabela 13.

<div align="center">
<sub>Tabela 13 – Casos de teste do protótipo no Wokwi</sub>
</div>

| CT | Tipo | Situação no prédio | Entrada | Procedimento | Saída esperada | Critério de aprovação |
|:---:|:---:|:---|:---:|:---|:---|:---|
| **CT01** | Sucesso | Sistema ligado no início do expediente | Nenhuma | Iniciar a simulação sem tocar nos botões | Todos os LEDs acendem por 1 s, depois verde aceso, azul piscando e display com NORMAL | Nenhum LED falha no autoteste e o sistema termina em Normal |
| **CT02** | Sucesso | Chiller começa a vibrar acima do normal | E01 | Apertar E01 uma vez | Amarelo aceso, display com ALERTA e aviso ao técnico no Serial | Apenas o amarelo do semáforo aceso e um único aviso ao técnico |
| **CT03** | Sucesso | Técnico assume o atendimento | E03 | A partir do CT02, apertar E03 antes de 15 s | Amarelo piscando devagar, tempo de resposta registrado e aviso ao gestor cancelado | Gestor não é avisado e o tempo de resposta aparece no Serial |
| **CT04** | Sucesso | Equipamento reparado | E01 | A partir do CT03, apertar E01 novamente | Verde aceso, duração da ocorrência e tempo médio de reparo registrados | Sistema volta a Normal e a duração é registrada |
| **CT05** | Sucesso | Vibração e temperatura altas no mesmo equipamento | E01 e E02 | Apertar E01 e, em seguida, E02 | Vermelho aceso e aviso ao técnico e ao gestor | Amarelo apaga e apenas o vermelho fica aceso |
| **CT06** | Sucesso | Técnico assume uma situação crítica | E03 | A partir do CT05, apertar E03 | Vermelho piscando devagar e gestor avisado de que o técnico assumiu | Vermelho deixa de ficar aceso fixo e passa a piscar devagar |
| **CT07** | Limite | Técnico não responde dentro do prazo | E01 | Apertar E01 e aguardar 15 s sem apertar E03 | Aos 15 s, vermelho aceso, prazo expirado e aviso ao gestor | Amarelo permanece até 14 s e a mudança ocorre aos 15 s |
| **CT08** | Limite | Botão mantido pressionado | E01 | Segurar E01 por 3 s e soltar | Um único registro de problema detectado e amarelo aceso | Soltar o botão não desfaz o alerta nem gera novo registro |
| **CT09** | Limite | Técnico confirma duas vezes | E03 | A partir do CT03, apertar E03 de novo | Nada muda e o Serial informa que o evento já está em atendimento | Tempo de resposta não é registrado novamente |
| **CT10** | Limite | Dois sensores disparam juntos | E01 e E02 | Apertar E01 e E02 ao mesmo tempo | Vermelho aceso e aviso ao técnico e ao gestor | Situação final é Crítico, com apenas o vermelho aceso |
| **CT11** | Limite | Vibração detectada logo após a perda de comunicação | E04 e E01 | Apertar E04 e, em seguida, E01 | Vermelho piscando rápido e leitura de vibração descartada | A vibração não gera alerta enquanto a falha estiver ativa |
| **CT12** | Falha | Confirmação sem nenhuma ocorrência | E03 | Com tudo normal, apertar E03 | Nada muda e o Serial informa que não havia evento ativo | Nenhum LED muda de estado |
| **CT13** | Falha | Novo problema durante o atendimento | E02 | A partir do CT03, apertar E02 | Vermelho aceso, agravamento registrado e aviso ao técnico e ao gestor | Sistema exige nova confirmação com E03 |
| **CT14** | Falha | Gateway perde a comunicação durante um alerta | E04 | A partir do CT02, apertar E04 | Vermelho piscando rápido, azul e LED de água apagados, display com SEM LEITURA e aviso ao técnico | Nenhum outro LED do semáforo aceso e status marcado como sem leitura |
| **CT15** | Falha | Leituras chegam sem comunicação | E02 e E05 | A partir do CT14, apertar E02 e E05 | Nenhum LED muda e o Serial registra leitura e pulso descartados | Situação e total de água permanecem iguais |
| **CT16** | Falha | Comunicação restabelecida dentro do prazo | E04 | A partir do CT14, antes de 15 s do início do alerta, apertar E04 | Amarelo aceso, azul volta a piscar e medição de água recomeça | Sistema volta a Alerta, e não a Normal |
| **CT17** | Limite | Comunicação restabelecida após o prazo | E04 | Repetir o CT16 apertando E04 depois de 15 s do início do alerta | Vermelho aceso e aviso ao técnico e ao gestor | Prazo de 15 s continua contando durante a falha |
| **CT18** | Sucesso | Uso normal de água no prédio | E05 | Apertar E05 três vezes em um mesmo período de 10 s | LED de água pisca 3 vezes e o Serial registra 30 L e o WUI | Total igual a 30 L e consumo normal |
| **CT19** | Limite | Consumo no limite do esperado | E05 | Apertar E05 quatro vezes em um período e cinco vezes no seguinte | Com 40 L, consumo normal. Com 50 L, LED de água aceso e aviso ao técnico e à sustentabilidade | Consumo alto aparece somente a partir de 50 L |
| **CT20** | Falha | Vazamento na tubulação | E05 | Apertar E05 uma vez em cada período, por três períodos seguidos | LED de água piscando rápido e aviso ao técnico e ao gestor | Suspeita aparece somente no terceiro período |
| **CT21** | Falha | Vazamento interrompido | Nenhuma | A partir do CT20, aguardar um período sem apertar E05 | LED de água deixa de piscar e consumo volta ao normal | Volta a Consumo normal no primeiro período sem consumo |
| **CT22** | Sucesso | Carga do equipamento varia ao longo do dia | E06 | Girar o potenciômetro de 0 a 100% | Display mostra a carga e o Serial registra cada mudança de 5% ou mais | Situação do HVAC não muda com a carga |
| **CT23** | Sucesso / Limite | Conectividade Wi-Fi e Contingência de Buffer Local (RF03) | Firmware / Wi-Fi | Interromper sinal do AP Wi-Fi por 60 s durante coletas e restabelecer em seguida | Amostras retidas em buffer com timestamp original; ao reconectar, dados são descarregados em ordem FIFO sem duplicatas | Zero perda de telemetrias durante a janela de desconexão e transmissão sequencial na reconexão |
| **CT24** | Sucesso / Falha | Publicação MQTT e Notificação de Queda via LWT (RF05) | Broker MQTT | Desconectar subitamente a alimentação do ESP32 | Broker identifica perda de heartbeat e dispara mensagem Last Will and Testament (LWT) para a central da JLL | Status do ativo no painel transita para Desconectado e log de auditoria registra o horário exato da queda |
| **CT25** | Falha | Detecção Física de Cabo Rompido ou Pino Flutuante no Sensor Analógico | ADC / Hardware | Desconectar fisicamente o pino de sinal do sensor de carga/pressão (GPIO 34) | Leitura do ADC cai para < 80; firmware acusa automaticamente falha de hardware sem botão de teste; LED de falha acende e LCD exibe 'CABO ROMPIDO/ADC' | Transição autônoma para estado de falha física sem intervenção manual de operador |
| **CT26** | Falha | Verificação e Diagnóstico I2C na Inicialização do Display LCD | Barramento I2C | Iniciar o microcontrolador com os pinos SDA/SCL desconectados do display LCD | Função setup() detecta ausência de ACK no endereço 0x27, emite log crítico no Serial Monitor e sinaliza falha física no LED de emergência | Falha no periférico I2C é diagnosticada imediatamente no boot, prevenindo travamento do laço principal |
| **CT27** | Falha | Recuperação Automática do Sistema via Watchdog Timer (WDT) | CPU / Software | Injetar laço infinito deliberado (while(1)) no laço principal do firmware | Laço cessa a alimentação do cão de guarda; após 5 segundos, o Watchdog Timer nativo reseta o ESP32 e restabelece a execução normal | Sistema reinicia autonomamente em tempo $\le 5\text{ s}$ e retoma a leitura dos sensores sem intervenção física |
| **CT28** | Sucesso / Preditivo | Antecipação Preditiva de Falha por Tendência de Queda de Pressão (CT-NEG-003) | Sensores / Algoritmo | Injetar microvazamento de 0,6 L/min e queda linear de 0,08 bar/hora entre 01h15 e 02h05 | Sistema detecta tendência de anomalia contínua às 02h05 e emite alerta preditivo com 5h55 de antecedência antes da abertura do prédio (08h00) | Alerta preditivo emitido com severidade média e antecedência temporal suficiente para reparo sem parada predial |

<div align="center">
<sup>Fonte: elaborado pelos autores (2026).</sup>
</div>

&nbsp;&nbsp;&nbsp;&nbsp;Todos os casos foram executados no Wokwi e aprovados. Os prazos foram medidos pelos horários do Serial Monitor, que seguem o relógio do ESP32 e não dependem da velocidade da simulação no navegador.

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

<a id="r13"></a>[13] BRASIL. **Lei nº 13.709, de 14 de agosto de 2018**. Lei Geral de Proteção de Dados Pessoais (LGPD). Brasília, DF: Presidência da República, 2018. Disponível em: https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709compilado.htm.

<a id="r14"></a>[14] AUTORIDADE NACIONAL DE PROTEÇÃO DE DADOS (ANPD). **Guia Orientativo**: Cookies e Proteção de Dados Pessoais. Brasília: ANPD, 2022. Disponível em: https://www.gov.br/anpd/.

<a id="r15"></a>[15] AUTORIDADE NACIONAL DE PROTEÇÃO DE DADOS (ANPD). **Guia Orientativo para Definições dos Agentes de Tratamento de Dados Pessoais e do Encarregado**. Brasília: ANPD, 2022. Disponível em: https://www.gov.br/anpd/.

<a id="r16"></a>[16] DYKES, Taylor. **Personas make users memorable**. Fremont: Nielsen Norman Group, 3 out. 2025. Disponível em: https://www.nngroup.com/articles/persona/. Acesso em: 19 out. 2026.

<a id="r17"></a>[17] FLAHERTY, Kim. **Personas 101**. Fremont: Nielsen Norman Group, 18 mar. 2024. 1 vídeo (4 min). Disponível em: https://www.nngroup.com/videos/personas-101/. Acesso em: 19 out. 2026.

<a id="r18"></a>[18] LAUBHEIMER, Page. **3 persona types**: lightweight, qualitative, and statistical. Fremont: Nielsen Norman Group, 21 jun. 2020. Disponível em: https://www.nngroup.com/articles/persona-types/. Acesso em: 19 out. 2026.

<a id="r19"></a>[19] ESTADOS UNIDOS. Department of Labor. Employment and Training Administration. **O*NET OnLine**. Washington, DC, 2026. Disponível em: https://www.onetonline.org/. Acesso em: 20 out. 2026.

<a id="r20"></a>[20] ESTADOS UNIDOS. Department of Labor. Employment and Training Administration. **11-3013.00 - Facilities Managers**. In: O*NET OnLine. Washington, DC, 2026. Disponível em: https://www.onetonline.org/link/summary/11-3013.00. Acesso em: 20 out. 2026.

<a id="r21"></a>[21] ESTADOS UNIDOS. Department of Labor. Employment and Training Administration. **49-1011.00 - First-Line Supervisors of Mechanics, Installers, and Repairers**. In: O*NET OnLine. Washington, DC, 2026. Disponível em: https://www.onetonline.org/link/summary/49-1011.00. Acesso em: 20 out. 2026.

<a id="r22"></a>[22] ESTADOS UNIDOS. Department of Labor. Employment and Training Administration. **49-9021.00 - Heating, Air Conditioning, and Refrigeration Mechanics and Installers**. In: O*NET OnLine. Washington, DC, 2026. Disponível em: https://www.onetonline.org/link/summary/49-9021.00. Acesso em: 20 out. 2026.

<a id="r23"></a>[23] ESTADOS UNIDOS. Department of Labor. Employment and Training Administration. **49-9071.00 - Maintenance and Repair Workers, General**. In: O*NET OnLine. Washington, DC, 2026. Disponível em: https://www.onetonline.org/link/summary/49-9071.00. Acesso em: 20 out. 2026.

<a id="r24"></a>[24] ESTADOS UNIDOS. Department of Labor. Employment and Training Administration. **13-1199.05 - Sustainability Specialists**. In: O*NET OnLine. Washington, DC, 2026. Disponível em: https://www.onetonline.org/link/summary/13-1199.05. Acesso em: 20 out. 2026.

<a id="r25"></a>[25] EUROPEAN COMMISSION. Joint Research Centre. **DigComp 3.0**. Brussels: European Commission, [2025]. Disponível em: https://joint-research-centre.ec.europa.eu/scientific-activities/key-competences-lifelong-learning/digital-competence-framework-digcomp/digcomp-30_en. Acesso em: 20 out. 2026.

<a id="r26"></a>[26] BROWN, Maddie. **Personas are living documents**: design them to evolve. Fremont: Nielsen Norman Group, 7 ago. 2024. 1 vídeo (3 min). Disponível em: https://www.nngroup.com/videos/personas-are-living-documents/. Acesso em: 19 out. 2026.

<a id="r27"></a>[27] HARLEY, Aurora. **Storyboards to help visualize UX in 7 steps**. Fremont: Nielsen Norman Group, 16 fev. 2014. Disponível em: https://www.nngroup.com/articles/storyboards-visualize-ideas/. Acesso em: 29 out. 2026.

<a id="r28"></a>[28] BUXTON, Bill. **Sketching User Experiences**: getting the design right and the right design. San Francisco: Morgan Kaufmann, 2007.
