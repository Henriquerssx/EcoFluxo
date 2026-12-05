# Guias de marca e de interface: HydroVolt e EcoFluxo

**Projeto:** plataforma IoT de facilities, energia e água para a JLL
**Versão:** 1 · **Data:** 22/10/2026

> **Situação atual (04/12/2026):** a plataforma implementada adotou a identidade HydroVolt também nas telas, e não a paleta e a tipografia da JLL descritas abaixo: fontes Sora, Instrument Sans e Source Code Pro, vermelho `#E30613` e petróleo `#0B4A5A` (`src/frontend/app/hydrovolt.css`). O vermelho `#D5001C` ficou como cor de estado crítico.

---

## 1. Resumo

Este documento descreve os guias visuais criados para o projeto: a marca da nossa empresa, **HydroVolt**, e a plataforma entregue à JLL, **EcoFluxo**.

Os guias têm duas camadas:

- **Marca HydroVolt** (logo, apresentações, material comercial): identidade própria, com o vermelho `#D5001C` e o petróleo `#0B4A5A`.
- **Plataforma EcoFluxo** (telas e dashboards): segue os guias de cor e tipografia da JLL para parecer nativa ao universo do cliente. O vermelho da HydroVolt aparece só como acento.

| Entrega | O que contém | Onde está |
| --- | --- | --- |
| Guia de marca HydroVolt | Paleta, tipografia, logo, padrão gráfico, voz | Figma (quadro Fundamentos) e manual publicado |
| Templates de slides | Capa, conteúdo e divisor de seção, em 1920 × 1080 | Figma (Slide 1 a 3) |
| Tela de referência EcoFluxo | Visão geral do portfólio; só a estética, com dados fictícios | Figma |
| Manual de front-end | Regras e componentes da plataforma, derivados dos guias da JLL | Figma (quadro "Manual de front-end") |

---

## 2. Como as duas camadas se dividem

| Camada | Usar em | Cores | Tipografia |
| --- | --- | --- | --- |
| Marca HydroVolt | Logo, capas e slides, material comercial, site institucional | `red`, `base`, `base-deep`, `aqua`, `mist` | Sora, Instrument Sans, Source Code Pro |
| Plataforma EcoFluxo | Telas, dashboards, relatórios dentro do produto | Paleta JLL (`jll-*`, `rag-*`) e `red` como acento | Source Sans Pro e Source Serif Pro Italic |

Regra principal: não misturar as duas tipografias na mesma peça.

---

## 3. O que os guias da JLL dizem

Esta é a base usada na camada da plataforma. Tudo abaixo vem dos PDFs "Color Guidelines" e "Typography Guidelines".

### 3.1 Cor

- **Cores principais:** JLL Red `#E30613`, White `#FFFFFF`, Ocean `#BCDEE6`, Space `#003E51`, Sand `#E0C6AD` e Midnight `#131E29`.
- **Transparência:** usar em passos de 10% e evitar efeitos como multiply, que distorcem a cor.
- **Texto e fundo:**
  - Fundos claros (White, Ocean, Sand): texto Space ou Midnight.
  - Fundos escuros (Space, Midnight): texto White, Ocean ou Sand.
  - Texto vermelho nunca sobre Space ou Midnight.
- **Vermelho JLL:**
  - Sempre a 100% de opacidade, nunca como tint.
  - Texto vermelho só para destacar títulos ou informação-chave em fundo claro.
  - Ícones e gráficos vermelhos servem em qualquer fundo, exceto Space.
  - Não é cor de fundo.
  - O guia inclui botões de chamada para ação na definição de "gráficos".
- **Dados:** paletas categórica, de destaque, sequencial, divergente e RAG, todas desenhadas para WCAG 2.1 AA.
  - **Categórica:** a ordem importa; usar até seis categorias.
  - **Destaque:** Highlight 1 `#236075` e Highlight 2 `#8B979B`.
  - **Sem dado:** Null `#D4D4D4`.
  - **Sequencial:** até oito níveis.
  - **Divergente:** `#236075` e `#9C3901`.
- **RAG:** usa um vermelho diferente do JLL Red.
  - Paleta principal: Danger `#8C0F2E`, Warning `#AD3F01`, Success `#0DAB60`.
  - Paleta alternativa, pensada para daltonismo: Danger `#9C3901`, Warning `#B6C0C2`, Success `#08475E`.

### 3.2 Tipografia

- **Fonte da marca:** Source Sans Pro, nos pesos Light, Regular, SemiBold e Bold (mais Italic). O exemplo do guia usa título em Light 36 pt.
- **Caixa:** sentence case na maior parte do texto, inclusive títulos. Title case só para nomes de produto e marca. Evitar maiúsculas. A exceção é a ideia de marca "SEE A BRIGHTER WAY".
- **Alinhamento:** sempre à esquerda.
- **Source Serif Pro Italic:** para momentos de destaque, como parágrafo de abertura, legenda, número-chave e citação. Sem negrito e com uso moderado.
- **Entrelinha:** 1,5 vez o corpo no texto corrido e 1,2 vez nos títulos.
- **Cor padrão do texto:** Midnight.
- **Substitutas:** Arial Regular e Times New Roman Italic, quando as fontes da marca não estiverem disponíveis. O guia também lista substituições para árabe, chinês, japonês, coreano e tailandês; não se aplicam a este MVP em português.

---

## 4. Guia de marca HydroVolt

![Manual de marca HydroVolt: cores, tipografia, logo e co-branding](../../assets/guias/identidade-hydrovolt.png)

*Figura 1: manual de marca HydroVolt (versão 1), com cores, tipografia, logo e co-branding.*

### 4.1 Conceito

A marca combina o vermelho compartilhado com a JLL e um petróleo próprio, que separa a HydroVolt visualmente do cliente. O motivo gráfico é um sinal de sensor: um ponto vermelho que emite arcos concêntricos. Ele cabe bem no nome (água e energia) e na arquitetura IoT do projeto.

### 4.2 Cores

| Token | Claro | Escuro | Uso |
| --- | --- | --- | --- |
| `red` | `#D5001C` | `#FF5C6C` | Ponto do logo, botão primário, divisor de seção de slides |
| `base` | `#0B4A5A` | `#4CC3D0` | Cor base da empresa: quadrado do logo, títulos de destaque, ações secundárias |
| `base-deep` | `#072F3A` | `#12404C` | Capas e slides de abertura |
| `aqua` | `#0E8F85` | `#3DD3C4` | Série secundária de dados |
| `aqua-bright` | `#3DD3C4` | `#3DD3C4` | Detalhes sobre `base-deep` |
| `mist` | `#DCEEEE` | `#17414C` | Tint de seleção e áreas de apoio |

A marca ainda tem neutros (`surface`, `surface-raised`, `surface-sunken`, `ink`, `ink-muted`, `line`, `line-strong`) e dois estados (`ok` `#13774A` e `warn` `#8A5300`), todos com versão clara e escura.

**Proporção alvo em peças da marca:** 60% neutros, 25% `base` e `base-deep`, 10% `red`, 5% `aqua`.

### 4.3 Tipografia

| Papel | Fonte | Observação |
| --- | --- | --- |
| Display e títulos | Sora, 700 a 800 | Geométrica e sólida, na linha do wordmark da JLL sem copiá-lo |
| Texto e interface | Instrument Sans, 400 a 600 | Legível em tabelas e formulários |
| Dados e sobrelinhas | Source Code Pro, 400 a 500 | Substituiu a IBM Plex Mono |

Todas vêm do Google Fonts. As pilhas de fallback já estão nos tokens.

### 4.4 Logo e co-branding

- **Marca:** quadrado petróleo com ponto vermelho emitindo dois arcos de sinal, mais o wordmark.
- **Versões:** principal (fundo claro), reversa (quadrado branco e arcos petróleo, sobre `base-deep`) e marca isolada para ícone de app.
- **Área de respiro:** uma altura de "o" do wordmark em todos os lados. **Tamanho mínimo:** 24 px de altura de marca em tela e 8 mm em impresso.
- **Co-branding:** HydroVolt à esquerda e JLL à direita, na mesma altura, separados por um filete. O logotipo da JLL vem sempre do arquivo oficial do cliente, nunca redesenhado.
- **Não fazer:** girar, esticar, recolorir, trocar a cor do ponto, ou usar sobre fotografia sem camada `base-deep`.

### 4.5 Padrão gráfico

Arcos concêntricos saindo do encontro de dois blocos de cor, em traço de recorte ou em cor da paleta. Usar em capas e divisores de slide, no máximo um conjunto por slide. A plataforma não leva o padrão.

### 4.6 Voz

- Português do Brasil, tratando o usuário por "você".
- Frases curtas e técnicas. Ações começam com verbo no infinitivo: "Reconhecer alerta", "Exportar relatório".
- Sentence case em títulos e rótulos. Maiúsculas só em siglas (BMS, BI, ESG, IoT) e nomes próprios.
- Sem emoji.
- Números no padrão brasileiro (`1.234,5`), unidade com espaço e no SI: `4,2 mm/s`, `18.420 kWh`, `642 m³`.
- Todo estado tem palavra: Normal, Atenção, Crítico. Mensagens dizem o que, onde e há quanto tempo.

### 4.7 Templates de slides

Três arquétipos em 1920 × 1080:

| Slide | Fundo | Conteúdo |
| --- | --- | --- |
| Capa | `base-deep` | Sobrelinha em `aqua-bright`, título grande, padrão de arcos no canto inferior direito, logo e destinatário no rodapé |
| Conteúdo | `surface` | Título, três números de destaque (264.000 sites, 2,7 bi de pés², 53.000 profissionais, do briefing da JLL), fonte do dado e fluxo da arquitetura: sensores, gateways, plataforma central, analytics |
| Divisor de seção | `red` | Numeral grande, título e arcos em baixa opacidade |

Regra geral: um título e uma ideia por slide, números de destaque em fonte de dados e a fonte do dado sempre indicada.

---

## 5. Guia da plataforma EcoFluxo

A plataforma foi refeita a partir dos guias da JLL. O logo e o vermelho da HydroVolt ficam como identidade; o resto segue o cliente.


![Tela de referência da plataforma EcoFluxo: visão geral do portfólio](../../assets/guias/plataforma-ecofluxo-exemplo.png)

*Figura 2: tela de referência da plataforma EcoFluxo (visão geral do portfólio), com dados de exemplo apenas para demonstrar o estilo visual.*

### 5.1 Cores

| Token | Hex | Uso |
| --- | --- | --- |
| `jll-white` | `#FFFFFF` | Fundo de página |
| `jll-midnight` | `#131E29` | Texto padrão |
| `jll-midnight-70` | `#5A6169` | Texto secundário |
| `jll-space` | `#003E51` | Barra lateral, botão secundário, filetes de destaque, item selecionado |
| `jll-ocean` | `#BCDEE6` | Cor de apoio; base das tints |
| `jll-ocean-20` | `#F2F8FA` | Fundo de cards |
| `jll-sand` | `#E0C6AD` | Acentos pequenos, como o contador de alertas |
| `jll-highlight-1` | `#236075` | Série principal em gráficos |
| `jll-highlight-2` | `#8B979B` | Série de comparação |
| `jll-null` | `#D4D4D4` | Dado ausente |
| `jll-cat-1` a `jll-cat-10` | Ver guia JLL | Categorias, na ordem, até seis por gráfico |
| `rag-danger` | `#8C0F2E` | Status Crítico em ícones e barras |
| `rag-warning` | `#AD3F01` | Status Atenção em ícones e barras |
| `rag-success` | `#0DAB60` | Status Normal em ícones; nunca como texto |
| `red` | `#D5001C` | Acento: botão primário, links de chamada, ponto do logo |

Regras aplicadas dos guias:

- Midnight é o texto padrão.
- Sobre Space, texto White, Ocean ou Sand.
- O vermelho nunca é fundo de área, nunca é texto sobre Space e nunca é ícone sobre Space.
- Há um botão primário vermelho por tela.
- Status sempre com ícone e palavra, com o texto em Midnight. O verde de sucesso tem cerca de 3:1 de contraste sobre branco, por isso nunca serve de texto.
- A plataforma é em tema claro; os tokens `jll-*` não têm versão escura.

### 5.2 Tipografia

| Estilo | Fonte | Medidas |
| --- | --- | --- |
| `p-display` (título de página) | Source Sans Pro Light | 46/54 px |
| `p-h2` (título de card) | Source Sans Pro SemiBold | 21/28 px |
| `p-body` (texto e tabelas) | Source Sans Pro Regular | 16/24 px |
| `p-label` (rótulos e botões) | Source Sans Pro SemiBold | 14/20 px |
| `p-kpi` (números de destaque) | Source Serif Pro Italic | 54/60 px |
| `p-caption` (legendas e anotações) | Source Serif Pro Italic | 14/20 px |

Entrelinha de 1,5 no texto corrido e 1,2 em títulos. Texto sempre à esquerda e sem negrito no serifado. Sem as fontes da marca, usar Arial e Times New Roman Italic.

### 5.3 Forma e espaçamento

- Grade de 4 px; passos de 4, 8, 12, 16, 20, 24, 32, 40, 48 e 64 px.
- Cantos de 2 px em botões, campos, cards e blocos, na linha da geometria firme da JLL. Cantos totalmente arredondados só em chips de filtro e contadores.
- Cards são campos planos de cor, sem borda e sem sombra. A separação vem de filetes finos e de um filete `jll-space` de 3 px acima de tabelas. Sombra só em elementos flutuantes.
- Foco de teclado: anel de 2 px em `jll-space`, com 2 px de afastamento.

### 5.4 Componentes

Botão primário (vermelho) e secundário (contorno `jll-space`), campo de busca, chips de filtro, card de KPI, item de alerta, linha de tabela com barra de saúde e pílula de status.

### 5.5 Estrutura da tela

| Elemento | Medida e estilo |
| --- | --- |
| Barra lateral | 248 px, `jll-space`, logo reverso, item ativo destacado, contador em `jll-sand` |
| Barra superior | 64 px, filete inferior, migalhas, busca e alertas |
| Corpo | Margem de 40 px e 20 px entre cards |

Ordem de leitura: título de página, filtros, quatro KPIs, gráfico e alertas lado a lado, tabela de ativos.

### 5.6 Fazer e evitar

| Fazer | Evitar |
| --- | --- |
| Midnight como cor de texto padrão | Vermelho como fundo de área ou texto sobre Space |
| Um botão primário vermelho por tela | Mais de uma ação primária por tela |
| Status com ícone e palavra | Status só pela cor |
| Texto em sentence case, alinhado à esquerda | Títulos em maiúsculas ou texto centralizado |
| Séries na ordem do guia, até seis categorias | Negrito em Source Serif Pro Italic |
| Cards planos separados por filetes | Sombras em cards e cantos muito arredondados |

---

## 6. Manual de front-end (Figma)

O quadro "Manual de front-end" reúne, em um só lugar, o que o time de desenvolvimento precisa para implementar a plataforma:

1. Cabeçalho e metadados.
2. Seis princípios que resumem os guias da JLL aplicados à interface.
3. Cores principais e tints, ligadas às variáveis do arquivo.
4. Paletas de dados e as três cores de status.
5. Tipografia, com os seis estilos de texto criados no arquivo.
6. Espaçamento e forma.
7. Componentes (botões, campo, chips, KPI, alerta, tabela).
8. Estrutura da tela de referência.
9. Fazer e evitar.

![Manual de front-end da plataforma EcoFluxo](../../assets/guias/manual-front-ecofluxo.png)

*Figura 3: quadro "Manual de front-end" do Figma, com princípios, cores, tipografia, espaçamento, componentes e estrutura da tela.*

---

## 7. Onde está cada coisa

**Figma:** https://www.figma.com/design/F6b7czziukBY6j1BetsEoq/HydroVolt---EcoFluxo?node-id=0-1&t=zFuVL2nIFuQCpZSe-1

- **Quadros:** Fundamentos (cores, tipografia, logo), três slides, tela de referência da plataforma e manual de front-end.
- **Variáveis:** duas coleções, uma da marca (claro e escuro) e uma da paleta JLL da plataforma.
- **Estilos de texto:** seis estilos `p-*` da plataforma.



