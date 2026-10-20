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

### 3.1.5. Matriz de Riscos 	

&ensp; A Matriz de Riscos da Plataforma IoT para Gestão de Facilities tem como objetivo identificar e avaliar ameaças e oportunidades que possam influenciar o desenvolvimento do protótipo acadêmico realizado pelo Inteli em parceria com a JLL.

&ensp; A elaboração da matriz considera as diretrizes da ISO 31000:2018, que apresenta princípios e orientações para identificação, análise, avaliação e tratamento de riscos, bem como as boas práticas de gerenciamento de riscos em projetos apresentadas pelo Project Management Institute (ISO, 2018; PMI, 2024)[<sup>1</sup>](#r1) [<sup>2</sup>](#r2).

&ensp; Foram considerados riscos relacionados à qualidade dos dados, integração dos sistemas, segurança da informação, infraestrutura tecnológica, organização da equipe e cumprimento dos prazos. Também foram identificadas oportunidades relacionadas à eficiência operacional, sustentabilidade, validação da solução e colaboração entre os integrantes.

&ensp; Os riscos foram classificados conforme sua probabilidade de ocorrência, utilizando os níveis de 10% (muito baixa), 30% (baixa), 50% (moderada), 70% (alta) e 90% (muito alta), e seu impacto, dividido em muito baixo, baixo, moderado, alto e muito alto. As classificações representam estimativas iniciais baseadas nas características do projeto e deverão ser revisadas conforme o andamento das sprints.

<div align="center">
<p>Figura 4 – Matriz de Risco.</p>
<img src="../assets/matriz_De_risco.png">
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
| **Comunicação e Contingência** | Protocolo MQTT com retain/QoS 1, reconexão Wi-Fi autônoma e buffer não volátil local para retenção de amostras. | Perda prolongada de sinal e shafts prediais blindados simulados via atenuação e corte controlado de bancada. | Rede mesh predial e redundância de enlace via rede celular (LTE-M/NB-IoT). |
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
