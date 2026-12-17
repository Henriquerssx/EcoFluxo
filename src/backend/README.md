# EcoFluxo · Plataforma (backend e painel)

&ensp; Este guia explica como a plataforma EcoFluxo funciona e como executá-la do zero. A plataforma recebe as medições da bancada (ESP32) pelo broker MQTT, grava no banco Supabase e mostra os dados no painel web, onde a Luna, agente de IA, responde perguntas sobre eles.

&ensp; A plataforma tem duas partes, que rodam juntas:

- **Backend** (`src/backend`, esta pasta): servidor em Node.js com Express. Assina o broker, grava as leituras no banco e oferece a API usada pelo painel e pela Luna.
- **Painel** (`src/frontend`): aplicação web em Next.js, com login e uma visão para cada perfil, além da Luna.

## Como funciona

```text
ESP32 ──MQTT/TLS──> EMQX Cloud ──> backend (ingestão) ──> Supabase ──> API ──> painel (Next.js)
                                                                        └──> Luna (Google Gemini)
```

1. O ESP32 publica uma medição por sensor a cada 10 s no tópico `jll/predio-01/bancada-01/telemetria`, no broker EMQX Cloud.
2. O backend assina `jll/+/+/telemetria`, `telemetria/lote`, `status`, `evento/botao`, `evento/sd`, `evento/buzzer` e `sync/pedido`, confere se o JSON tem os campos obrigatórios e identifica o dispositivo pelo `device_id` (coluna `devices.device_code` no banco). O `evento/botao` também é conferido (campos e tópico de origem): o último toque de cada aparelho fica em memória, aparece no cartão do aparelho na tela Ativos do gestor e chega ao vivo pelo evento `botao`.
3. Cada medição é gravada na tabela `telemetry`, no ativo do seu sensor:

   | Ativo | Sensores |
   |---|---|
   | Caixa d'água | vazão (YF-S201 invasivo ou TUF-2000M ultrassônico, veja "Sensores de água") e vazamento |
   | Caixa de energia | corrente (SCT-013) e tensão (ZMPT101B) |
   | Ar-condicionado | temperatura e umidade (AHT10) e vibração (MPU-6050) |
   | Presença de pessoas | VL53L0X |

4. O painel pede os dados à API e se atualiza sozinho quando chega uma leitura nova (eventos em tempo real).

&ensp; Regras importantes:

- O backend é o **único** serviço que grava no banco. Dois serviços gravando ao mesmo tempo duplicariam leituras.
- Um ativo fica **Desconectado** após 3 ciclos sem leitura (30 s com o ciclo de 10 s da bancada).
- Leituras com `STATUS_SENSOR_FAULT` são gravadas para auditoria, mas ficam fora dos totais e das médias.
- Leituras válidas fora dos limiares geram alertas (veja "Alertas e visão do técnico"). Falha de sensor não gera alerta de limite (não é anomalia do equipamento), mas 3 ciclos seguidos de falha do mesmo sensor abrem o aviso "Falha no sensor" (desconectado ou com defeito), resolvido sozinho na primeira leitura válida dele.
- O consumo por hora usa horas cheias do relógio (14:00 às 15:00, por exemplo), calculado a partir dos valores acumulados que o ESP32 envia.

## Login e perfis de acesso

&ensp; A plataforma exige login (RF01 / RNF06). A senha é conferida pelo Supabase Auth, que a guarda com hash bcrypt, e o perfil vem da tabela `profiles`. Depois do login, o backend cria a sessão como um JWT (HS256) em um cookie `HttpOnly`, que expira em 8 horas (`SESSAO_HORAS`, de 1 a 12) ou quando a pessoa clica em **Sair**.

&ensp; As telas de cada perfil (Indicadores, Comparar e Exportar ficam só com o consultor, por decisão do grupo):

| Perfil (`profiles.role`) | Telas | Rotas da API |
|---|---|---|
| Gestor(a) de facilities (`facilities_coordinator`) | Visão geral (`/`), Ativos (`/ativos`, com avisos para os técnicos), Alertas (`/alertas`), Limites de alerta (`/limites`), Fechamento de ontem (`/fechamento`) e Segurança 2FA (`/seguranca`) | `/api/visao-geral`, `/api/ativos`, `/api/alertas`, `/api/limites`, `/api/avisos`, `/api/fechamentos`, `/api/sensores-agua`, `/api/luz-alerta`, `/api/auth/2fa/*` |
| Consultor(a) de sustentabilidade ESG (`sustainability_consultant`) | Indicadores (`/indicadores`), Comparar edifícios (`/comparar`), Validar fatura (`/faturas`), Exportar dados (`/exportar`) e Segurança 2FA (`/seguranca`) | `/api/indicadores`, `/api/comparacao`, `/api/fechamentos`, `/api/faturas/validar`, `/api/auth/2fa/*` |
| Técnico(a) de manutenção (`maintenance_technician`) | Fila de campo e ficha técnica (`/campo`) e Segurança 2FA (`/seguranca`) | `/api/campo`, `/api/campo/alertas/*`, `/api/auth/2fa/*` |

- Sem sessão, qualquer página leva para `/login`, e a API responde 401.
- A página de outro perfil mostra "Acesso negado" (HTTP 403), e a rota da API dele também responde 403. Os dois casos ficam em `audit_logs` como `ACCESS_DENIED`: na página, o middleware do painel avisa o backend, que confere a sessão antes de registrar.
- E-mail ou senha errados mostram só "E-mail ou senha incorretos.", sem dizer se o e-mail existe. Depois de 5 erros seguidos, o e-mail fica bloqueado por 15 minutos.
- A Luna atende os três perfis, mas cada um só recebe os dados da própria visão. As ferramentas da Luna filtram os dados pelo perfil antes de enviá-los ao Gemini: o consultor recebe consumo e indicadores ESG, sem alertas, dispositivos ou medições operacionais; o técnico recebe só os prédios dele, sem os acumulados de consumo; e o histórico de medições aceita só as medições do perfil. Veja **Luna: perfis, contexto e personalização**, abaixo.
- `/api/indicadores` não traz alertas nem a lista de dispositivos: da conexão, só o resumo que o aviso "Bancada sem conexão" usa. `/api/saude` mostra os detalhes do fluxo só para o(a) gestor(a); para os outros perfis e sem login, responde só que o servidor está no ar.
- **Camada de sustentabilidade (consultor ESG).** Em **Comparar edifícios**, todos os prédios usam a mesma régua: período de 7, 30 ou 90 dias, só leituras válidas (RN08) e normalização por área útil (EUI e WUI, anualizados) e por ocupante (RN05), com `area_m2` e `occupants_count` da tabela `locations`. A tela mostra:
  - quatro indicadores do grupo selecionado: energia por ocupante, água por ocupante por dia, energia projetada para 12 meses e leituras válidas (com dias com dados e falhas excluídas);
  - o consumo no tempo: uma barra por dia em 7 e 30 dias e uma por semana em 90 dias (13 barras, a última terminando hoje), com média e pico;
  - com dois ou mais edifícios, a comparação entre eles (por ocupante, por m² ou total) e a tabela ordenada pelo índice;
  - o cartão **LEED O+M**: as cinco categorias de desempenho do LEED v4.1 O+M e o que a plataforma comprova de cada uma, ou seja, energia (33 pontos) e água (15) medidas, experiência humana (20) em parte, transporte (14) e resíduos (8) fora. Também traz o **índice ponderado** (0 a 100): energia vale 33/48 (metade por m², metade por ocupante) e água 15/48 (L/ocupante·dia), e a menor intensidade entre os edifícios elegíveis recebe 100;
  - a **rastreabilidade** recolhida: ativo, dispositivo, sensor, última leitura e contribuição de cada fonte no período.

  **Validar fatura** (`/faturas`) é uma tela própria do consultor: escolhe o edifício, o tipo (energia ou água), o período e os valores da fatura, e a plataforma compara com o consumo medido e a tarifa contratada (ou a referência do Inteli), com as fórmulas usadas (`POST /api/faturas/validar`; nada é gravado). Os alertas de sustentabilidade (critérios LEED, qualidade e completude dos dados) continuam calculados em `/api/comparacao` (campo `alertas` de cada edifício), mas não aparecem mais como cartão na tela.

  Valores pequenos mudam de unidade para ficarem legíveis (kWh → Wh, m³ → L, L → mL). Os critérios de comparação e a organização da tela estão na documentação (seção 3.4.4.6). A área e a ocupação da bancada vêm do Inteli: 10.000 m² de campus e 452 alunos matriculados, fixos no backend como referência de teste (`CADASTRO_REFERENCIA` em `models/sustentabilidade.js`). O valor de `locations`, quando cadastrado, tem prioridade.

  **Exportar dados** gera um Excel (`.xlsx`, uma aba por conjunto mais a aba Metodologia) ou um CSV (UTF-8 com BOM, `;`), com os indicadores ESG, o consumo diário, a rastreabilidade e o consumo por hora. A regra está em `models/sustentabilidade.js`.
- **Leitura objetiva (gestor e técnico).** A ficha do alerta mostra o valor **No disparo** e o valor **Agora** (se voltou ao normal), a faixa configurada com a norma e, quando o Crítico vem do escalonamento, avisa que foi por tempo sem atendimento. As outras leituras do ativo ficam recolhidas, e os eixos X, Y e Z da vibração aparecem na linha da vibração RMS (documentação, seção 3.4.4.7).
- **Idioma.** A tag **en · pt** no topo do painel troca a interface entre português e inglês: os textos fixos das telas (dicionário em `src/frontend/lib/idioma.ts` e `src/frontend/lib/traducoes.ts`), os textos montados com valores (regras com variáveis), os textos fixos que vêm do backend (títulos e mensagens de alerta, fontes dos limites, mensagens de erro, nomes dos ativos padrão), os números no formato inglês (4,58 → 4.58; 1.610,761 → 1,610.761) e o título da aba do navegador. A Luna responde em inglês pela IA; os nomes cadastrados (edifícios, ativos personalizados) e as planilhas exportadas ficam em português.
- **Esqueceu a senha?** leva a `/recuperar-senha`. O Supabase envia um link que abre `/redefinir-senha`, onde a pessoa cria uma senha nova (10 a 128 caracteres, com letra e número). A resposta do pedido é sempre a mesma, exista o e-mail ou não. Cada link vale uma vez e por até 1 hora. Depois da troca, as sessões abertas daquela conta deixam de valer.

<div align="center">
<sub>Figura – Tela de login da plataforma</sub>

<img src="../../assets/evidencias_plataforma/sp04-181-pagina-de-login.png" alt="Tela de login do EcoFluxo com e-mail, senha, link Esqueceu a senha e botão Entrar" width="80%">

<sup>Fonte: elaborado pelos autores (2026).</sup>
</div>

### Camadas de segurança

| Camada | Como | Biblioteca |
|---|---|---|
| Senha | Hash bcrypt no Supabase Auth; o backend nunca guarda nem registra senhas | Supabase Auth |
| Sessão | JWT HS256 com emissor, público, validade e `jti` conferidos em toda chamada; cookie `HttpOnly`, `SameSite=Lax` e `Secure` atrás de HTTPS. Sessões encerradas (Sair ou troca de senha) continuam recusadas depois de reiniciar o backend: as revogações são remontadas de `audit_logs` na partida | `jose` |
| Validação | Corpo de cada pedido de login e senha validado no navegador e no servidor, com as mesmas regras | `zod`, `react-hook-form` |
| Força bruta | 20 tentativas de login por IP a cada 15 min e 5 erros seguidos por e-mail (pausa de 15 min); 5 pedidos de recuperação por IP por hora | `express-rate-limit` |
| CSRF | Pedidos que alteram algo só são aceitos vindos do painel: `Origin` precisa ser uma das origens do `PAINEL_URL` (`Origin: null` é recusado), `Sec-Fetch-Site` precisa ser `same-origin`, e um pedido com o cookie da sessão precisa trazer um dos dois. Recusas vão para a auditoria como `CSRF_BLOCKED` | — |
| Cabeçalhos | API com `helmet`; painel com CSP, `X-Frame-Options: DENY`, `nosniff`, `Referrer-Policy`, `Permissions-Policy` e HSTS | `helmet`, `next.config.ts` |
| Recuperação de senha | Token do link amarrado ao último pedido de recuperação da conta (menos de 1 h) e de uso único: depois da troca, a sessão do link é revogada no Supabase Auth | Supabase Auth |
| Auditoria | Login (sucesso e falha), saída, acesso negado (API e páginas), pedidos recusados por origem e recuperação de senha gravados em `audit_logs`, com IP e navegador | — |
| Login com Google (OAuth 2.0) | Fluxo Authorization Code + PKCE (`S256`) + `state` + `nonce` via redirect no backend, validação RS256 do `id_token` e política *fail-closed* contra `public.profiles` (contas não pré-cadastradas são bloqueadas e auditadas como `LOGIN_GOOGLE` / `NO_PROFILE`) | `jose` |
| Verificação em 2 etapas (2FA) | TOTP 6 dígitos (RFC 6238, janela ±30 s) e 8 códigos de recuperação com consumo atômico no PostgreSQL (`consumir_totp_mfa` e `consumir_backup_mfa`), segredo cifrado em AES-256-GCM em `public.user_mfa` (RLS `service_role`), política *fail-closed* (HTTP 503 em erro de consulta) e desafio obrigatório tanto no login por senha quanto no login com Google (`ecofluxo_mfa_pendente`, `HttpOnly`, 5 min) | `node:crypto`, `jose` |
| Enumeração | Mesma mensagem para e-mail inexistente e senha errada, no login e na recuperação | — |

### Luna: perfis, contexto e personalização

&ensp; A Luna (`services/lunaService.js`) recebe a pergunta, a conversa recente, a **tela aberta** e os **ajustes da pessoa**. Ela chama o Gemini com as ferramentas do perfil. Os dados da tela já vão junto com a pergunta, então a maioria das respostas sai numa chamada só.

| Perfil | Instruções (objetivo) | Ferramentas | Contexto da tela |
|---|---|---|---|
| Gestor(a) | Priorizar o que pede decisão agora (alertas críticos, ativos sem comunicação, escalonamentos) e o resumo do dia | `resumo_painel`, `listar_ativos`, `listar_alertas`, `ficha_alerta`, `historico_medicao`, `saude_fluxo`, `fechamento_d1` | Ficha aberta na Central de alertas: `ficha_alerta` vai junto. Fechamento de ontem: `fechamento_d1` vai junto |
| Consultor(a) ESG | Saúde e desempenho de sustentabilidade de cada prédio: intensidade por ocupante e por m² antes do total, confiabilidade do dado (leituras válidas, dias com dados) e motivo de ficar fora do índice LEED | `resumo_indicadores`, `indicadores_esg` (7, 30 ou 90 dias), `historico_medicao` (só consumo), `fechamento_d1` | Comparar edifícios e Exportar dados: `indicadores_esg` de 30 dias vai junto |
| Técnico(a) | Rotina de manutenção: o que é mais crítico, por onde começar (ordem: Crítico, climatização, Tier 1, mais antigo), o que aconteceu e o que verificar; lembrar que a OS fica no sistema da JLL | `fila_de_manutencao`, `ficha_alerta`, `listar_alertas`, `listar_ativos`, `historico_medicao` (sem acumulados), só dos prédios dele | Ficha do alerta aberta: `ficha_alerta` e a fila vão junto |

- **Regras gerais das instruções (todos os perfis):**
  - buscar o dado antes de citar números e nunca inventar;
  - texto corrido sem markdown, porque a resposta também é falada;
  - unidades legíveis (Wh e L para valores pequenos);
  - não citar nomes internos (broker, banco, ferramentas, ids);
  - responder no idioma escolhido;
  - dizer a que período o dado se refere: tempo real (com o horário da última leitura), uma janela ("nas últimas 24 h") ou o fechamento consolidado de ontem (D-1, com a data).
- **Período de referência em toda resposta:** além do texto, a resposta traz o campo `periodo`, que a tela mostra como selo abaixo do texto: "Tempo real · última leitura 09/12 às 14:30" (nos indicadores ESG, com a janela: "Tempo real · últimos 30 dias · última leitura 09/12 às 14:30") ou "Consolidado D-1 · 08/12/2026". O horário da última leitura vai junto com a pergunta ao Gemini e é lido pelo índice `idx_telemetry_status_time`, sem varrer a tabela. O técnico vê só a última comunicação dos ativos dos prédios dele. Perguntas sobre ontem usam `fechamento_d1`, o mesmo consolidado da tela Fechamento de ontem.
- **Sugestões de perguntas:** a tela inicial do chat mostra de 3 a 5 sugestões por perfil e pela tela aberta (`sugestoesDo`, em `frontend/lib/luna.ts`), incluindo a pergunta do consolidado D-1 para a gestão e para a consultoria ESG.

  O texto completo fica em `SISTEMA` e `FOCO`, em `services/lunaService.js`.
- **Contexto da tela** (`contexto: { tela, alertaId }`): só valores conhecidos (`visao`, `ativos`, `alertas`, `limites`, `indicadores`, `comparar`, `exportar`, `inicio`, `campo-alertas`, `conta`, `ficha`) e id de alerta no formato UUID. O contexto informa a Luna, mas nunca amplia o que o perfil pode ver: um consultor que envie um id de alerta não recebe a ficha.
- **Ajustes** (`ajustes: { estilo, recomendacoes, idioma, tratamento }`), escolhidos em Luna > ajustes:
  - respostas curtas (1 ou 2 frases) ou detalhadas (até 4 frases);
  - recomendação do próximo passo;
  - idioma, que segue a tag en · pt;
  - como a Luna chama a pessoa: até 30 caracteres, só letras, espaço, apóstrofo, ponto e hífen, para não virar instrução escondida.
- **Conversa:** continua ao trocar de tela e ao recarregar a página. Fica no `sessionStorage` da aba, separada por conta.
- **Sem conexão:** a Luna mostra "Sem conexão: indisponível" e responde na hora que está sem conexão, sem travar a tela.
- **Agente, dentro do Gemini gratuito.** Cada rodada de ferramentas é uma requisição ao Gemini, e o plano gratuito limita requisições por minuto e por dia. Por isso:
  - **Uma requisição por pergunta, na maioria dos casos.** Os dados da tela vão junto com a pergunta, e cada ferramenta traz numa consulta só o que levaria várias rodadas. Por exemplo, `diagnostico_ativo` traz a tendência de todas as medições de um ativo e as leituras relacionadas (presença e potência do ar-condicionado). São no máximo 4 rodadas por pergunta.
  - **Cota própria abaixo do limite do Google:** `GEMINI_LIMITE_DIA` (padrão 200) e `GEMINI_LIMITE_MINUTO` (padrão 10), mais um limite de 6 perguntas por minuto por pessoa. Passou do limite, a Luna responde **sem IA**, com os dados de agora, e avisa. Também responde sem IA se o Gemini estiver fora do ar ou se a chave não estiver configurada, para todos os perfis.
  - **Cache de 60 s:** a mesma pergunta, na mesma tela e com a mesma conversa recente, reaproveita a resposta.
  - **Ações:** as respostas trazem botões que navegam sem nova chamada, como "Abrir: alerta X" para o técnico, "Abrir Comparar edifícios" ou "Exportar o relatório" para o consultor e "Abrir a Central de alertas" para o gestor. Cada perfil só recebe ações para as próprias telas.
  - **Uso no `/api/saude`** (gestor): `luna.cota` mostra as chamadas de hoje, os limites, as respostas do cache e as respostas sem IA por cota.
- **Testes:** perguntas de teste por perfil, com o Gemini simulado, em `tests/luna.test.js`. Incluem o diagnóstico fora do escopo, o resumo sem IA, as ações por perfil, o cache e a cota (nenhuma chamada ao Gemini depois do limite).

## Alertas e visão do técnico

&ensp; O backend tem um motor de alertas (RF08) que avalia cada leitura **válida** logo depois de gravá-la. Ele compara o valor com os limiares do tipo de ativo: a partir do limiar de atenção, cria um alerta de **Atenção**; a partir do crítico, um alerta **Crítico**.

| Categoria | Medição | Atenção | Crítico | Referência |
|---|---|---|---|---|
| Temperatura | `temperatura_ambiente` (Ar-condicionado) | ≥ 27 °C | ≥ 30 °C | ABNT NBR 16401-2 |
| Umidade | `umidade_relativa` (Ar-condicionado) | ≥ 65% | ≥ 75% | ABNT NBR 16401-2 |
| Vibração | `vibracao_rms` (Ar-condicionado) | ≥ 0,5 g | ≥ 1 g | Referência de mercado |
| Energia elétrica | `corrente_rms` (Caixa de energia) | ≥ 16 A | ≥ 20 A | ABNT NBR 5410 (circuito de 20 A) |
| Energia elétrica | `potencia_ativa` | ≥ 2.000 W | ≥ 2.400 W | Circuito de 20 A em 127 V |
| Energia elétrica | `tensao_rms` | ≥ 133 V ou < 117 V | ≥ 135 V ou < 110 V | ANEEL PRODIST Módulo 8 |
| Consumo de água | `vazao_instantanea` (Caixa d'água) | ≥ 12 L/min | ≥ 20 L/min | ABNT NBR 5626 |
| Vazamento | `vazamento_detectado` | — | água detectada | Sensor de nível no piso |
| Comunicação | dispositivo sem leitura por 3 ciclos | sempre Atenção | — | RF07 |

- **Onde ficam os limiares:** na tabela `asset_thresholds`, cadastrados pela gestão na tela **Limites de alerta** (veja abaixo), sem regravar o ESP32 (RNF07). O `database/seeds.sql` também cadastra os da bancada. Sem cadastro para uma medição, valem os mesmos valores como padrão em `models/regrasAlerta.js`.
- **Leitura espúria (RN08):** um valor fora da faixa física do sensor (por exemplo, 150 °C no AHT10, umidade acima de 100 % ou mais de 100 A no SCT-013) é gravado como `STATUS_SENSOR_FAULT`, mesmo que o firmware o tenha marcado como válido. Ele vai para o log do backend (`[instrumentação]`), soma em `espurias` na rota `/api/saude` e fica fora dos alertas e dos totais. As faixas ficam em `LIMITES_FISICOS` (`models/regrasAlerta.js`); `min_physical_limit` e `max_physical_limit` em `asset_thresholds` valem no lugar delas.
- **Alertas e avisos:** alertas são falhas ou anomalias que pedem ação (leitura fora do limite); avisos são informativos (dispositivo sem comunicação e avisos da gestão) e não escalam para Crítico.
- **Prioridade (RN03 e RNF02):** na fila do técnico e na Central, os Críticos vêm primeiro; na mesma severidade, HVAC/climatização primeiro, depois os demais ativos Tier 1.
- **Tempo real e perfis:** o alerta novo chega pelo `/api/eventos` sem recarregar a página e aparece como notificação na tela. O evento vai só para o gestor e para o técnico do prédio do alerta; o consultor ESG não recebe alertas operacionais.
- **Sem repetição:** enquanto houver um alerta aberto para o mesmo ativo e medição, não surge outro. Depois de resolvido, a mesma medição volta a gerar alerta em 2 minutos (ajustável em Limites, campo "Após resolver, alertar de novo em").
- **Escalonamento:** alerta aberto sem atendimento passa para Crítico no prazo do limite (`ack_timeout_minutes`, ajustável em Limites; 30 minutos sem cadastro).
- **Agravamento:** se um alerta está aberto em Atenção e chega uma leitura acima do limite crítico, o mesmo alerta passa a Crítico (não abre outro).
- **Aviso de comunicação:** abre depois de 3 ciclos sem leitura e é resolvido sozinho quando a bancada volta a enviar (sem OS, porque não houve intervenção). Não acende o LED e não muda o estado do ativo.
- **Níveis e buzzer:** Crítico (agir agora) acende o LED e toca o buzzer contínuo por 5 s; Atenção (verificar hoje) acende o LED; Aviso (informativo: comunicação, cartão microSD, falha de sensor e aviso da gestão) não acende o LED. O aviso do cartão, o de falha de sensor e o da gestão tocam no ESP32 um aviso sonoro de 5 s em grupos de 2 bipes curtos com pausa (3 bipes por grupo se o aviso da gestão for Crítico), sem retain.
- **Estado do buzzer:** o ESP32 publica em `evento/buzzer`, com retenção e só na mudança, o que o buzzer está tocando: `continuo` (alerta Crítico), `aviso` (bipes de 5 s) ou `desligado`. O backend valida o `modo` e a origem do tópico e repassa ao painel pelo evento SSE `buzzer`, visível só para o gestor. Nada é gravado no banco.
- **Aviso do cartão microSD:** abre quando o ESP32 publica falha em `evento/sd` (cartão ausente, erro ao abrir, gravação incompleta ou modo degradado). Só é resolvido depois de 5 minutos de cartão estável. Uma nova falha nesse intervalo mantém o mesmo aviso aberto, então um cartão com mau contato, que oscila entre falha e ok, não abre e resolve vários avisos seguidos.
- **Escopo do técnico:** os prédios vêm de `app_metadata.predios` e são relidos a cada minuto. Se a gestão tirar um prédio, o técnico deixa de vê-lo em até 1 minuto, sem precisar sair.
- **Tempo real por perfil:** alertas vão para o gestor e para o técnico do prédio; `status` e `botao` da bancada, só para o gestor; o consultor recebe só a contagem de leituras novas.
- **Escopo do limite:** o limite cadastrado vale para todos os ativos do mesmo tipo no mesmo local, e cada medição guarda um sentido (acima ou abaixo); o outro lado segue a norma.
- **Leituras reenviadas do cartão (RF03):** leituras com mais de 5 minutos, que chegam do buffer offline depois de uma queda de rede, vão para o histórico, mas não abrem alerta nem acendem o LED.
- **Leitura mais grave do lote:** entre várias leituras da mesma medição num lote, vale a mais extrema (a maior no limite de cima, a menor no de baixo).
- **LED de alerta:** ao abrir um alerta, a plataforma publica `{"comando":"led_alerta","acao":"ligar"}` em `{base}/comando`, e desliga o LED quando o último alerta do dispositivo é resolvido. Para isso, o usuário do backend no EMQX possui permissão de **Publish** restrita aos tópicos de controle (`jll/+/+/comando`, `jll/+/+/comando/buzzer` e `jll/+/+/sync/resposta`, conforme Tabela 27 da documentação). O comando fica retido no broker, então o ESP32 recebe o último estado do LED ao reconectar. Logo depois de reiniciar o backend, antes da primeira mensagem do ESP32, o tópico usado é o de `MQTT_PREFIXO_PADRAO`.
- **Buzzer ativo (alertas Críticos):** quando um alerta operacional nasce, agrava ou escalona para **Crítico**, a plataforma publica `{"comando":"buzzer","acao":"on","alerta_id":"<id>","ts":<epoch_s>}` com **`retain: false`** em `{base}/comando/buzzer` (tópico próprio, separado de `led_alerta` em `{base}/comando`), e publica `{"comando":"buzzer","acao":"off"}` com **`retain: true`** quando o último alerta Crítico do dispositivo é resolvido. Ao receber `on`, o ESP32 valida a janela temporal (`TTL_COMANDO_TRANSITORIO_S = 60 s`) e a deduplicação em anel de `alerta_id`, toca continuamente por **5 segundos** e desliga sozinho (ou antes, se receber `off`), mantendo o LED de alerta aceso até a resolução; caso algum cliente publique `on`/`bipe` retido indevidamente, o firmware descarta (`retido_transitorio`) e audita em `evento/comando`. Alertas em **Atenção** e avisos de comunicação não acionam o buzzer.

### Fechamento automático do consumo de ontem (D-1)

&ensp; Toda noite, às **00:05 (BRT)**, o backend fecha o dia anterior sozinho (`services/fechamentoService.js`): soma a energia (kWh) e a água (m³) de cada edifício entre 00:00 e 24:00, pela mesma regra do painel e da comparação (diferença do acumulado entre as fronteiras do dia, só leituras válidas), e grava em `fechamentos_diarios` uma linha por dia e por edifício, com as emissões de escopo 2, o custo estimado (referência do Inteli em `models/sustentabilidade.js`) e se todos os medidores leram dentro do dia. De manhã o relatório já está pronto:

- **Gestor(a) de facilities:** tela **Fechamento de ontem** (`/fechamento`), no menu lateral em **Relatórios**: total do portfólio, comparação com o dia anterior, cada edifício e os últimos 7 dias, para começar o dia sabendo como cada edifício fechou o anterior. Em **Atalhos** fica só **Limites de alerta**.
- **Consultor(a) ESG:** o mesmo cartão em Indicadores, com o fechamento dos **últimos 30 dias** (total do mês consolidado e cada dia, base dos indicadores do RF12; o RNF01 confere esses 30 dias contra a planilha), e o conjunto **Fechamentos diários (D-1)** em Exportar dados (Excel ou CSV, 7, 30 ou 90 dias). Ao ligar, o backend fecha os 30 dias que faltarem.

&ensp; Os dois perfis seguem o Quadro 3 da documentação (painéis de consumo consolidados em D-1 para o Coordenador de Facilities e o Consultor de Sustentabilidade).

&ensp; A rotina é idempotente (chave única dia + edifício: fechar de novo só regrava a mesma linha). Se o servidor estava desligado à meia-noite (deploy, plano gratuito do Render que dorme), ao ligar ele fecha os dias que faltam dos últimos 7; e quem abre o relatório antes disso recebe o D-1 fechado na hora. Para gravar no banco, rode uma vez `database/fechamento-diario.sql` no SQL Editor; sem a tabela, os fechamentos ficam na memória do servidor e o log avisa.

### Sensores de água: YF-S201 ou TUF-2000M (ultrassônico)

&ensp; A caixa d'água pode ser medida por dois sensores com dados diferentes, e o backend identifica o sensor **a cada leitura** (`models/sensoresAgua.js` e `services/sensorAguaService.js`), antes da faixa física, da gravação e dos alertas:

| Perfil | Tipo | Medições publicadas (unidade) |
|---|---|---|
| `YF-S201` | Invasivo (turbina no cano, pulsos contados pelo ESP32) | `vazao_instantanea` (L/min), `volume_periodo` (L), `volume_acumulado` (L) |
| `TUF-2000M` | Ultrassônico não invasivo (Modbus RTU) | `vazao_instantanea` (m³/h, negativa = fluxo reverso ou ruído perto do zero), `velocidade_fluxo` (m/s), `qualidade_sinal` (0-99), `volume_periodo` (m³), `volume_acumulado` (m³, calculado pelo ESP32 integrando vazão × tempo a cada 1 s e restaurado do microSD) |

1. **Pelo `sensor_id`** da leitura (aceita apelidos como `TUF2000M` e `YF_S201`).
2. **Pela escolha da gestão** para aquele dispositivo e `sensor_id` (tabela `sensores_agua_escolhas`).
3. **Pela assinatura** da leitura: medição que só um perfil publica (`velocidade_fluxo`, `qualidade_sinal`) ou unidade nativa (`m3/h` é TUF, `L/min` é YF).
4. **Sem reconhecimento** (e com uma unidade que algum perfil aceita; unidade que nenhum aceita é payload inválido, sem pergunta): a leitura é rejeitada (log, contador `rejeitadas` em `/api/saude`) e guardada em quarentena na memória (até 300 leituras, 24 h). O cartão **Medidor de água** pergunta à gestão qual sensor está instalado; ao confirmar, a escolha é gravada e as leituras guardadas entram na plataforma.

&ensp; O tratamento segue o perfil: a faixa física (RN08) e os limiares de alerta comparam o valor na unidade de referência (vazão em L/min, volume em L; 1 m³/h = 16,667 L/min), e a leitura é gravada como veio, com o `sensor_id` que o ESP32 publicou (a sincronização do cartão SD e a chave única usam esse valor; o perfil é resolvido na leitura, inclusive pela escolha da gestão). Payload inválido ou unidade não aceita para o perfil é rejeitado sem derrubar a ingestão. **Trocar o sensor não exige ajuste:** a próxima leitura já recebe o novo tratamento, o painel avisa a troca e o consumo não soma o salto entre o acumulado do YF-S201 (L) e o acumulado do TUF-2000M (m³). Um aumento do acumulado maior do que o sensor consegue medir entre as duas leituras comparadas (vazão máxima do perfil × o tempo entre elas) também conta como zero. A troca só é registrada (log e aviso ao painel) se o sensor anterior ficou ao menos 1 minuto; dois sensores alternando no mesmo dispositivo não inundam o log.

&ensp; No painel, o cartão **Medidor de água** (Visão geral do gestor; o consultor usa só a exportação da água) muda com o sensor: o TUF-2000M mostra vazão com o equivalente em L/min, velocidade do fluxo, qualidade do sinal (barra com o mínimo confiável 60 do manual), volume acumulado e volume do ciclo; o YF-S201 continua com vazão, volume do ciclo e acumulado. Em **Exportar dados**, os conjuntos **Água por sensor** e **Água por medição** trazem as leituras consolidadas do período (7, 30 ou 90 dias) em Excel ou CSV: válidas e com falha, mínimo, média e máximo na unidade publicada e na de referência, volume (m³) e qualidade do sinal. A consolidação roda no banco (`consolidar_agua`); sem a função, o backend agrega as 20.000 leituras mais recentes de cada medição e a planilha informa a origem. O consolidado fica 1 minuto em cache no servidor. O Excel segue o layout EcoFluxo (faixa de título, cabeçalho azul-petróleo congelado com filtro, linhas alternadas e aba de metodologia), e o cabeçalho com os dados de cada aba é uma **Tabela do Excel** (`Tabela_Agua_por_sensor`, `Tabela_Metodologia`...): no Power BI ou no Power Query, escolha a tabela (não a aba) no navegador e o cabeçalho já vem certo, sem remover as linhas do título. No CSV (separador `;` e vírgula decimal), importe com a localidade Português (Brasil).

### Visão geral e Central de alertas (gestor)

&ensp; Na **Visão geral** (`/`), o gestor vê:
- os indicadores consolidados no topo: energia e água das últimas 24 h, alertas abertos e disponibilidade dos ativos, além do gráfico de consumo por hora;
- os alertas abertos por severidade (críticos e em atenção), com link para a Central;
- a taxa de reconhecimento;
- os ativos fora do normal, com HVAC destacado e no topo (RN03).

&ensp; O **sino** lista os alertas abertos; tocar num deles abre a ficha na Central.

&ensp; Na **Central de alertas** (`/alertas`), o gestor vê o resumo e a lista em duas abas, **Alertas** e **Avisos**, com filtro de situação (abertos, resolvidos ou todos). Cada linha abre a **ficha somente leitura** (RF09, Quadro 3), que traz:
- ativo, anomalia, horário, responsável e limite;
- o **registro do atendimento**, com a correção descrita pelo técnico e o número da OS da JLL;
- o histórico com data e hora;
- as últimas leituras do ativo.

&ensp; O gestor não altera o atendimento: isso é do técnico.

### Limites de alerta (gestor)

&ensp; Em **Limites** (`/limites`), o gestor vê, para cada ativo, as medições monitoradas com uma barra das três faixas: **Normal** (sem alerta), **Atenção** e **Crítico**. Cada medição mostra a origem do valor: o padrão da norma ou o cadastro da gestão, com o nome de quem salvou e quando. Em **Editar**, o gestor define:

- **Quando avisar:** acima ou abaixo do normal. Na tabela, um crítico menor que o de atenção quer dizer "abaixo do normal", e o lado não cadastrado continua pelo padrão: com a tensão baixa cadastrada, a tensão alta segue a ANEEL;
- **Atenção a partir de** e **Crítico a partir de**, com a prévia da barra enquanto digita. A atenção precisa vir antes do crítico no sentido escolhido; o vazamento é sempre Crítico;
- **Escalonar para Crítico após** (5 min a 24 h) e **Após resolver, alertar de novo em** (padrão 2 min, até 24 h).

&ensp; O valor é gravado em `asset_thresholds` no local do ativo e vale a partir da próxima leitura. **Voltar ao padrão** apaga o cadastro. Cada mudança vai para `audit_logs` (`THRESHOLD_UPDATED` com os valores de antes e depois, ou `THRESHOLD_RESET`).

### Hidrômetro parado (CT36)

&ensp; A cada 5 minutos o motor de alertas confere, em cada dispositivo com hidrômetro, desde quando o acumulado de água (`volume_acumulado`, YF-S201 ou TUF-2000M) está no mesmo valor, só com leituras válidas e com o dispositivo comunicando (sem comunicação é o aviso "Bancada sem comunicação"). As horas paradas viram a medição `horas_sem_fluxo` da caixa d'água, configurável em **Limites** como as outras: padrão **Atenção a partir de 24 h** e **Crítico a partir de 72 h** (prédio comercial em uso tem consumo todo dia; num prédio que fecha no fim de semana, suba o limite). O alerta "Hidrômetro parado" acende o LED, toca o buzzer no Crítico, escalona e vai para a auditoria como os outros. Quando o hidrômetro volta a registrar consumo, o alerta é resolvido sozinho ("O hidrômetro voltou a registrar consumo") e o LED apaga se não sobrar outro alerta; subir o limite não resolve. O firmware não diferencia fluxo zero de sensor desligado (os dois chegam como 0 válido): é o tempo parado que denuncia o defeito.

### Luz de alerta pelo painel (CT56)

&ensp; Em **Ativos**, o cartão **Luz de alerta** mostra cada aparelho com o tópico de comando, se está comunicando, o estado que os alertas pedem (acesa com algum alerta aberto; avisos não contam) e o último comando manual. **Acender** e **Apagar** publicam `{"comando":"led_alerta","acao":"ligar"|"desligar"}` em `{base}/comando` (retido, QoS 1) e esperam a confirmação do broker (PUBACK): a tela diz "Broker confirmou o recebimento" ou o motivo de não ter entregado. O aparelho não devolve confirmação de execução, então a prova do CT56 é a luz na bancada (verde fixo com amarelo piscando = alerta; com outras falhas os padrões se alternam a cada 2 s). Ao terminar, **Voltar ao automático** manda o estado dos alertas. Cada comando vai para `audit_logs` (`ALERT_LIGHT_COMMAND`). O ESP32 também acende a luz sozinho com a temperatura a partir de 35 °C.

### Avisos para os técnicos (gestor)

&ensp; Na tela **Ativos**, o botão **Avisar técnicos** (no topo ou no detalhe de um ativo) abre um formulário com o ativo, a prioridade (Atenção ou Crítico), o título e a mensagem. O aviso entra na fila de campo dos técnicos do prédio como "Aviso da gestão", com o mesmo atendimento dos alertas automáticos. Ele fica em `alerts` com `tipo_medicao = 'aviso'`, sem leitura, e não escalona sozinho. O envio vai para `audit_logs` como `NOTICE_CREATED`, e a ficha mostra quem enviou.

### App de campo (técnico)

&ensp; A visão do técnico (`/campo`) é um app simples, pensado para o celular, com uma barra inferior (Início, Alertas, Luna e Conta). No computador, as mesmas telas ficam nas abas do topo.

- **Início:** quantos alertas esperam atendimento, o próximo atendimento sugerido e o atalho para a lista.
- **Alertas:** a fila com filtros (Todos, Crítico, Atenção, Em atendimento).
- **Ficha do equipamento:** localização, anomalia (ou o texto do aviso), leitura no disparo, responsável, limite configurado e histórico. O botão do rodapé conduz o atendimento.
- **Conta:** dados do usuário, prédios sob a responsabilidade dele e Sair.

&ensp; Na fila, o técnico vê só os alertas abertos dos prédios sob a responsabilidade dele, do mais crítico para o menos crítico, com os Tier 1 primeiro. Os prédios ficam no `app_metadata.predios` da conta no Supabase Auth, que só o servidor altera. O `npm run usuarios:teste` já atribui a "Bancada de testes" ao técnico de teste.

&ensp; Ao tocar num alerta, abre a ficha do equipamento. O atendimento segue três passos:

1. **Aberto:** o alerta acabou de ser criado.
2. **Em atendimento:** o técnico toca em "Confirmar atendimento". O alerta fica no nome dele (`acknowledged_by`).
3. **Resolvido:** o técnico toca em "Registrar correção", descreve o que foi feito e informa o número da OS no sistema da JLL. A plataforma não abre nem fecha OS (RN02); guarda só a referência em `technical_notes`.

&ensp; Cada mudança, inclusive a criação e o escalonamento pela plataforma, fica em `audit_logs`, com o usuário e o horário.

### Simular um alerta pelo MQTTX

&ensp; Com a bancada desligada, publique no tópico `jll/predio-01/bancada-01/telemetria` uma leitura fora da faixa. Por exemplo, alto consumo de água:

```json
{"device_id":"esp32-bancada-01","sensor_id":"YF-S201","timestamp_coleta":"","tipo_medicao":"vazao_instantanea","valor":14.5,"unidade":"L/min","status":"STATUS_NORMAL","amostra":1,"boot_id":999,"hora_valida":false}
```

&ensp; O alerta "Alto consumo de água" aparece em segundos na fila do técnico e na Central de alertas da gestora. Para outros casos, troque `tipo_medicao` e `valor`: `temperatura_ambiente` com `31` (sensor `AHT10`, unidade `C`) gera um alerta Crítico, e `vazamento_detectado` com `1` (sensor `NIVEL-AGUA`, unidade `bool`) gera "Vazamento detectado".

## Plataforma instalável e offline (PWA)

&ensp; O painel é um Progressive Web App: pode ser instalado no celular e no computador e abre sem internet, com os últimos dados recebidos.

- **Instalar (só o técnico):** o app instalável é o do técnico de campo. O manifest fica só na página `/campo`, então o navegador oferece **Instalar app** apenas ali (build de produção, `npm run build` e `npm start`), e os botões **Instalar app** (cabeçalho) e **Instalar o app no celular** (tela Conta) aparecem só para o técnico. Gestor e consultor usam o painel no navegador, sem a opção de instalar; o modo offline (service worker) continua valendo para todos. A instalação exige HTTPS ou `localhost`.
- **Arquivos:**
  - `src/frontend/public/manifest.webmanifest` é o único manifest, ligado pelo `layout.tsx`, com os ícones da marca em `public/icons/` (192, 512 e maskable);
  - `src/frontend/public/sw.js` é o service worker;
  - `src/frontend/lib/pwa.ts` faz o registro, os avisos de conexão e a fila de ações.
- **O que fica offline:**
  - a casca das telas do perfil e os arquivos do Next;
  - as consultas da API do perfil: sessão, visão geral, ativos, alertas, limites, indicadores, comparação, fila de campo e fichas.
  O fluxo em tempo real (`/api/eventos`) e a Luna precisam de conexão.
- **Estratégia:**
  - telas e dados: rede primeiro; sem rede, vale a última cópia salva, com a hora em que foi salva;
  - arquivos com hash do Next: cache primeiro.
- **Caches:** são versionados (`ecofluxo-telas-v1` e `ecofluxo-dados-v1`). Ao publicar uma versão nova, troque `VERSAO` no `sw.js`; ao ativar, as versões antigas são apagadas, sem acumular nem duplicar.
- **Isolamento por conta (aparelho compartilhado):**
  - cada conta tem o próprio cache de dados (`ecofluxo-dados-v1-<usuário>`); ao trocar de conta ou sair, os das outras contas são apagados;
  - cada troca de sessão abre uma nova "geração": a resposta de uma consulta iniciada antes da troca não é salva nem reaproveitada;
  - a fila só é enviada pela conta que a criou, e o envio para se a sessão mudar no meio;
  - cada ação reenviada leva o cabeçalho `X-EcoFluxo-Autor`, e o backend recusa com 409 (`CONTA_DIFERENTE`) se a conta autenticada não for a que criou a ação; a ação continua guardada para a conta certa;
  - correção editada enquanto a anterior era enviada: só a versão confirmada sai da fila, e a edição continua salva, com versão e chave de idempotência próprias.
- **Estados na tela (como no PecSync):**
  - o cabeçalho mostra sempre **Online**, **Offline** ou **Sincronizando** (no celular, um ponto colorido);
  - a faixa aparece só quando pede atenção: **Sem conexão** (hora dos dados e ações aguardando), **Sincronizando**, **Envios pendentes** (com o botão **Sincronizar agora**), **Envio recusado** e a confirmação rápida **Conectado** ou **Sincronizado**;
  - a conexão é confirmada por uma sondagem em `/api/saude` (a cada 20 s online e a cada 3 s offline, e ao voltar para a aba): Wi-Fi sem internet ou backend fora do ar também contam como offline.
- **Sem internet:**
  - a tela abre com o aviso **Offline · dados de dd/mm, hh:mm**;
  - quando a conexão volta, o aviso some e os dados se atualizam sozinhos, sem recarregar a página.
- **Ações do técnico offline** (iniciar atendimento e registrar correção):
  - ficam numa fila no aparelho (IndexedDB), com a chave `ação:alerta`. Tocar de novo no mesmo botão não duplica;
  - a ficha mostra **Envio pendente**;
  - ao reconectar, a fila é enviada na ordem em que as ações foram feitas, só com a sessão de quem as fez;
  - cada ação leva o cabeçalho `Idempotency-Key`. Se a resposta se perder e a ação for reenviada, o backend devolve o mesmo resultado sem executar de novo (`services/idempotenciaService.js`). Repetir a mesma ação do mesmo técnico também não muda nada nem audita de novo (`campoService.js`);
  - uma ação recusada (por exemplo, quando outra pessoa assumiu o alerta) sai da fila e aparece num aviso.
- **Testar offline:**
  1. Abra a plataforma pelo build de produção e entre com um usuário.
  2. No DevTools, aba **Application**, confira o manifest e o service worker ativo.
  3. Em **Network**, marque **Offline** e recarregue: a tela abre com o aviso.
  4. Como técnico, inicie um atendimento: ele fica como **Envio pendente**.
  5. Desmarque **Offline**: a ação é enviada e os dados se atualizam.
- **Desenvolvimento:** com `npm run dev`, o service worker é registrado como `/sw.js?modo=dev` e vai à rede primeiro também nos arquivos do Next, que não têm hash em desenvolvimento. Para testar a instalação, use o build de produção.

## Estrutura de pastas

```text
src/
├── backend/                # Servidor da plataforma (esta pasta)
│   ├── config/                 # Leitura do .env
│   ├── controllers/            # Tratamento das requisições e respostas HTTP
│   ├── database/               # Cliente do Supabase (chave service_role, só no servidor)
│   ├── middlewares/            # Controle de acesso: exige sessão e o perfil de cada rota
│   ├── models/                 # Regras puras: telemetria, consolidação por ativo, regras de alerta, sessão e perfis
│   ├── repositories/           # Consultas às tabelas telemetry, devices, assets e alerts
│   ├── routes/                 # Rotas da API (/api/*)
│   ├── scripts/                # usuariosTeste.js: cria os usuários de teste (npm run usuarios:teste)
│   ├── services/               # Login, ingestão MQTT, motor de alertas, telas, atendimento do técnico, Luna e voz
│   ├── tests/                  # Testes automatizados (node --test, sem banco)
│   ├── server.js               # Ponto de entrada
│   ├── .env.example            # Modelo das variáveis de ambiente
│   └── Dockerfile              # Imagem do backend
└── frontend/               # Painel web
    ├── app/                    # Páginas: login, telas de cada perfil e acesso negado
    ├── components/             # Login, telas, gráficos e a Luna (components/luna)
    ├── lib/                    # Sessão, rotas de cada perfil, chamadas à API, formatação e tipos
    ├── middleware.ts           # Antes de cada página: login e rotas do perfil
    ├── next.config.ts          # Repasse de /api/* para o backend
    └── Dockerfile              # Imagem do painel
```

&ensp; Na raiz do repositório ficam o `docker-compose.yml`, que sobe as duas partes com Docker, e a pasta `database/`, com os scripts SQL do banco.

## Configuração para desenvolvimento e execução do código

&ensp; Esta seção descreve o passo a passo para baixar, configurar, executar e validar a plataforma em uma máquina local. Ao final, qualquer pessoa deve conseguir receber as medições do broker, vê-las no painel e rodar os testes.

### Pré-requisitos

- Git, para clonar o repositório.
- Node.js 22 ou superior, com `npm`.
- Um projeto no [Supabase](https://supabase.com/) (o plano gratuito basta).
- Acesso ao broker EMQX Cloud do projeto, com um usuário para o backend (seção 3.4.3.22 da [documentação](../../document/documentacao.md)).
- Opcional: uma chave da API do Google Gemini, para a Luna responder com IA. Sem ela, a Luna responde com regras locais.
- Opcional: Docker Desktop, para subir tudo com um comando.
- Para testar sem o ESP32: o [MQTTX Web](https://mqttx.app/web-client), cliente MQTT no navegador.

### 1. Baixar o código

```sh
git clone https://git.inteli.edu.br/graduacao/2026-2b/t26/g01.git
cd g01
```

### 2. Preparar o banco de dados

&ensp; No Supabase, abra o `SQL Editor` e execute, nesta ordem:

1. `database/schema.sql`: cria as tabelas, os tipos e as regras de acesso.
2. `database/seeds.sql`: cadastra o local da bancada, os 4 ativos (caixa d'água, caixa de energia, ar-condicionado e presença de pessoas) e o dispositivo `esp32-bancada-01`. Antes de executar, troque o `mac_address` de exemplo (`AA:BB:CC:DD:EE:FF`) pelo MAC real do ESP32. O script pode ser executado de novo sem duplicar nada.

&ensp; **Banco que já estava em uso (antes do envio pelo cartão microSD):** não rode o `schema.sql` nem o `seeds.sql`. Rode só `database/migracao-envio-sd.sql`, nesta ordem:

1. Pare o backend. Banco e backend mudam juntos: backend novo com banco antigo, ou o contrário, falha em todo lote de telemetria. Com o backend parado, o ESP32 guarda as leituras no cartão e as reenvia depois.
2. No SQL Editor, rode o **passo 1** da migração (só conferência) e leia os números.
3. Rode o **passo 2** inteiro: é um único bloco `DO $migracao$ ... $migracao$;` (selecione do `DO` até o `$migracao$;` final). Ele roda numa transação própria: se der erro, nada muda, e pode ser rodado de novo depois de uma tentativa interrompida.
4. Rode o **passo 3** (funções) e o **passo 4** (conferência).
5. Suba o backend novo (`npm start`) e grave o firmware novo no ESP32.

&ensp; A migração mantém todas as leituras. Só apaga as cópias reais (o mesmo dado gravado duas vezes) e registra tudo o que mudou em `telemetry_migracao_sd`; o passo 5 desfaz. Ela também cadastra o tópico da bancada em `devices.topico_mqtt`. Para conferir a migração antes, rode os testes em PostgreSQL de `database/testes` (`npm install` e `npm test` nessa pasta).

&ensp; **Fechamento diário (D-1):** em banco novo ou já em uso, rode também `database/fechamento-diario.sql` (idempotente). Ele cria a tabela `fechamentos_diarios`, onde o backend grava o consumo de ontem de cada edifício toda noite às 00:05 (BRT).

&ensp; **Sensor ultrassônico (TUF-2000M):** rode também `database/migracao-sensor-ultrassonico.sql` (idempotente). Ele cria a tabela `sensores_agua_escolhas` (o sensor que a gestão informou para cada dispositivo) e a função `consolidar_agua`, que agrega as leituras de água no banco para a exportação. Sem a migração, a escolha fica na memória do servidor (o log avisa) e a consolidação é feita no backend.

&ensp; Sem o dispositivo cadastrado, o backend recebe as mensagens, mas não grava: o `device_id` aparece no log do backend e em `naoCadastrados`, na rota `/api/saude` (com login de gestor(a)).

&ensp; O passo 4 do `seeds.sql` liga os usuários de teste aos seus perfis. Ele só encontra as contas depois que elas existem no Supabase Auth, o que é feito no passo 5 abaixo; por isso, rode o `seeds.sql` de novo depois de criar as contas pelo painel do Supabase. Com o `npm run usuarios:teste`, o perfil já é gravado e não é preciso rodar de novo.

### 3. Configurar as variáveis de ambiente

&ensp; O backend lê as variáveis do arquivo `src/backend/.env`. Copie o modelo e preencha:

```sh
cd src/backend
cp .env.example .env
```

```env
PORTA=3000
HOST=127.0.0.1

SUPABASE_URL=https://SEU_PROJETO.supabase.co
SUPABASE_CHAVE_SERVICO=CHAVE_SERVICE_ROLE

MQTT_URL=mqtts://ENDERECO_DO_BROKER:8883
MQTT_USUARIO=USUARIO_DO_BACKEND
MQTT_SENHA=SENHA_DO_BACKEND
MQTT_CLIENT_ID=ecofluxo-backend-01
MQTT_TOPICO_BASE=jll
MQTT_PREFIXO_PADRAO=jll/predio-01/bancada-01

HEARTBEAT_S=90

GEMINI_API_KEY=CHAVE_DO_GEMINI
GEMINI_MODELO=gemini-3.5-flash-lite
GEMINI_MODELO_VOZ=gemini-3.8-flash-lite-tts
GEMINI_VOZ=Kore

SESSAO_SEGREDO=TROQUE_POR_UM_SEGREDO_ALEATORIO
SESSAO_HORAS=8
MFA_CHAVE_CRIPTO=TROQUE_POR_UMA_CHAVE_MFA_DE_32_CARACTERES
PAINEL_URL=http://localhost:3001

GOOGLE_CLIENT_ID=SEU_GOOGLE_CLIENT_ID
GOOGLE_CLIENT_SECRET=SEU_GOOGLE_CLIENT_SECRET
GOOGLE_REDIRECT_URI=

SENHA_TESTE_GESTOR=TROQUE_A_SENHA
SENHA_TESTE_CONSULTOR=TROQUE_A_SENHA
SENHA_TESTE_TECNICO=TROQUE_A_SENHA
```

&ensp; Descrição das variáveis:

- `PORTA` e `HOST`: endereço da API. O padrão `127.0.0.1:3000` deixa a API visível só na própria máquina.
- `SUPABASE_URL`: endereço do projeto, em Supabase > `Project Settings` > `API`.
- `SUPABASE_CHAVE_SERVICO`: chave `service_role` (secreta), na mesma tela. Ela ignora as regras de acesso do banco, por isso fica só no servidor e nunca vai para o painel.
- `MQTT_URL`: endereço do broker com TLS, no formato `mqtts://<endereço>:8883`, em EMQX Cloud > `Overview`.
- `MQTT_USUARIO` e `MQTT_SENHA`: usuário próprio do backend no EMQX, com permissão para **assinar e publicar** em `jll/#` (EMQX > `Access Control` > `Authorization`: `Subscribe` e `Publish`). Sem o Publish, o LED de alerta não acende.
- `MQTT_CLIENT_ID`: identificação do backend no broker. Com um valor fixo, o broker guarda as mensagens enquanto o backend está desligado por pouco tempo.
- `MQTT_TOPICO_BASE`: primeiro nível dos tópicos, sem barra: `jll`.
- `MQTT_PREFIXO_PADRAO`: tópico da bancada sem o último nível (`jll/predio-01/bancada-01`), usado no comando do LED antes da primeira mensagem do ESP32 depois de um reinício.
- `HEARTBEAT_S`: segundos sem leitura até um ativo sem dispositivo cadastrado ficar Desconectado. Com dispositivo, vale 3 vezes o `sampling_interval_s` do cadastro.
- `GEMINI_API_KEY`: chave do Google AI Studio (`Get API key`). Opcional.
- `GEMINI_MODELO`, `GEMINI_MODELO_VOZ` e `GEMINI_VOZ`: modelo de texto, modelo de voz e voz feminina da Luna. Os valores do modelo já funcionam.
- `GEMINI_LIMITE_DIA` e `GEMINI_LIMITE_MINUTO`: cota da Luna no plano gratuito do Gemini (padrões 200 e 10). Deixe abaixo do limite do modelo no Google AI Studio. Ao atingir o limite, a Luna responde sem IA, com os dados de agora.
- **Referências ESG do Inteli (no código, não no `.env`):** fator de emissão do SIN (MCTI, média anual de 2023: 0,0385 kg CO2e/kWh), benchmark de energia e de água dos alertas de sustentabilidade e tarifas contratadas usadas na validação de faturas ficam em `REFERENCIA_INTELI` (`models/sustentabilidade.js`), ao lado da área (10.000 m²) e da ocupação (452 alunos) do campus, cada valor com a fonte mostrada na tela. Sem benchmark definido, os alertas comparam com a mediana do portfólio; sem tarifa definida, o consultor informa a do contrato na validação.
- `SESSAO_SEGREDO`: segredo que assina o cookie da sessão, com no mínimo 32 caracteres. Gere um com `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`. Sem ele, o backend usa um segredo temporário, e todos precisam entrar de novo quando o servidor reinicia.
- `SESSAO_HORAS`: duração da sessão, em horas (de 1 a 12).
- `MFA_CHAVE_CRIPTO`: chave de pelo menos 32 caracteres para cifrar em AES-256-GCM os segredos TOTP na tabela `public.user_mfa` (aplique `database/migracao-mfa-2fa.sql` no Supabase). Obrigatória em produção quando o 2FA for utilizado.
- `PAINEL_URL`: endereço do painel. É a origem aceita nos pedidos que alteram algo (proteção contra CSRF) e a base do link do e-mail de recuperação de senha. Para abrir o painel por mais de um endereço, separe-os por vírgula; o primeiro vai no e-mail (`localhost` e `127.0.0.1` valem como o mesmo endereço). Cadastre também `PAINEL_URL/redefinir-senha` em Supabase > `Authentication` > `URL Configuration` > `Redirect URLs`; sem isso, o link do e-mail leva para a URL padrão do projeto.
- `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` e `GOOGLE_REDIRECT_URI` *(opcionais)*: credenciais OAuth 2.0 Web do Google Cloud Console para o botão **Entrar com Google**. Cadastre `PAINEL_URL/api/auth/google/callback` como URI de redirecionamento autorizado (ou informe `GOOGLE_REDIRECT_URI` para sobrescrever). Somente contas Google com e-mail verificado e já cadastradas em `public.profiles` conseguem entrar (*fail-closed*).
- `SENHA_TESTE_GESTOR`, `SENHA_TESTE_CONSULTOR` e `SENHA_TESTE_TECNICO`: senhas dos usuários de teste, com 10 a 128 caracteres, pelo menos uma letra e um número (a mesma política da troca de senha; o `npm run usuarios:teste` recusa as fracas). Escolha as suas; elas ficam só no `.env`.

&ensp; O `.env` está no `.gitignore` e não vai para o repositório. Nunca coloque chaves reais no `.env.example`.

&ensp; O painel não precisa de `.env` para rodar na mesma máquina: por padrão, ele repassa `/api/*` para `http://127.0.0.1:3000`. Para outro endereço, defina `BACKEND_URL` (modelo em `src/frontend/.env.example`) **antes** do `npm run build`, porque o Next grava esse repasse no build.

### 4. Instalar as dependências

```sh
cd src/backend
npm install

cd ../frontend
npm install
```

### 5. Criar os usuários de teste

&ensp; Com o `.env` preenchido, crie um usuário para cada perfil:

```sh
cd src/backend
npm run usuarios:teste
```

&ensp; O script cria as contas no Supabase Auth (com o e-mail já confirmado) e grava o perfil de cada uma. Rodar de novo só atualiza nome, perfil e senha. As senhas nunca aparecem na saída.

| Perfil | E-mail | Senha |
|---|---|---|
| Gestor(a) de facilities | `gestor.ecofluxo@example.com` | `SENHA_TESTE_GESTOR` do `.env` |
| Consultor(a) de sustentabilidade ESG | `consultor.ecofluxo@example.com` | `SENHA_TESTE_CONSULTOR` do `.env` |
| Técnico(a) de manutenção | `tecnico.ecofluxo@example.com` | `SENHA_TESTE_TECNICO` do `.env` |

&ensp; Outra opção é criar as contas em Supabase > `Authentication` > `Users` > `Add user`, com `Auto Confirm User` marcado, e depois rodar o `database/seeds.sql` de novo para gravar os perfis.

### 6. Executar a plataforma

&ensp; Use dois terminais, a partir da raiz do repositório.

&ensp; Terminal 1, backend:

```sh
cd src/backend
npm start
```

&ensp; Terminal 2, painel:

```sh
cd src/frontend
npm run build
npm start
```

&ensp; Com os valores padrão, a plataforma fica disponível em:

```text
http://localhost:3001            # painel (abre no login)
http://127.0.0.1:3000/api/saude  # responde { ok: true } quando o backend está no ar
```

&ensp; Entre com um dos usuários de teste: cada perfil cai na própria tela inicial. O nome e o perfil aparecem no menu lateral e no avatar do cabeçalho, onde fica também o botão **Sair**.

&ensp; No terminal do backend, a conexão certa aparece assim:

```text
[http] API em http://127.0.0.1:3000/api
[mqtt] conectado ao broker; assinando jll/+/+/telemetria, jll/+/+/status, jll/+/+/evento/botao, jll/+/+/sync/pedido, jll/+/+/telemetria/lote, jll/+/+/evento/sd, jll/+/+/evento/buzzer
```

&ensp; Para desenvolver com recarga automática, use `npm run dev` nas duas pastas no lugar de `npm start` (no painel, sem o `npm run build`).

#### Com Docker

&ensp; Com o `src/backend/.env` preenchido, na raiz do repositório:

```sh
docker compose up -d --build      # backend + painel em http://127.0.0.1:3001
docker compose logs -f backend    # acompanhar a ingestão
docker compose down               # parar
```

&ensp; No Docker, a porta 3000 do backend não fica aberta na máquina: só o painel a acessa, pela rede interna. A API passa pelo painel, então o estado do fluxo fica em `http://127.0.0.1:3001/api/saude` (e não na porta 3000), com login de gestor(a).

&ensp; Use o Docker **ou** o `npm start`, nunca os dois ao mesmo tempo: os dois usariam o mesmo `MQTT_CLIENT_ID`, e o broker derruba uma das conexões.

#### Em nuvem (Render + Vercel)

&ensp; A arquitetura em nuvem usa **Supabase Cloud** (`sa-east-1`), **EMQX Cloud Serverless** (MQTT/TLS `8883`), **Render** (backend Docker para ingestão MQTT, API e SSE) e **Vercel** (painel Next.js com HTTPS automático e PWA instalável). Nenhuma credencial fica no repositório nem no frontend (`RNF06`). No MVP, o plano gratuito do Render entra em *spin-down* após ~15 min sem requisições HTTP (pausando a ingestão até o próximo acesso); para operação contínua 24/7 na JLL, use plano *always-on*.

1. **Backend no Render (`render.yaml`):** crie um serviço via **New > Blueprint** (usando [`render.yaml`](../../render.yaml) na raiz) ou **New > Web Service (Docker)** apontando para `./src/backend/Dockerfile` (contexto `./src/backend`, *healthcheck* `/api/saude`). O backend lê automaticamente `PORT` do Render com bind em `0.0.0.0` e aceita `TRUST_PROXY` (`1` por padrão para evitar *spoofing* em acesso direto ao Render; ajuste para `2` se validar que todo tráfego passa exclusivamente por Vercel → Render). Cadastre no cofre do Render `SUPABASE_URL`, `SUPABASE_CHAVE_SERVICO`, `MQTT_URL`, `MQTT_USUARIO`, `MQTT_SENHA`, `SESSAO_SEGREDO` e `MFA_CHAVE_CRIPTO` (ou `generateValue`), `PAINEL_URL` e, opcionalmente, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REDIRECT_URI` e `GEMINI_API_KEY`.
2. **Frontend na Vercel (`src/frontend`):** importe o repositório com **Root Directory** = `src/frontend` (configurado com [`src/frontend/vercel.json`](../frontend/vercel.json)) e defina apenas `BACKEND_URL=https://<seu-backend>.onrender.com` (sem barra no final). Toda chamada `/api/*` passa pelo rewrite HTTPS da Vercel no mesmo domínio.
3. **Fechar a integração HTTPS e OAuth:** copie a URL pública da Vercel (`https://<seu-app>.vercel.app`), configure-a em `PAINEL_URL` no Render, adicione `https://<seu-app>.vercel.app/redefinir-senha` em **Supabase > Authentication > URL Configuration > Redirect URLs** e, se usar o Login com Google, cadastre `https://<seu-app>.vercel.app/api/auth/google/callback` no **Google Cloud Console**.
4. **Validar online e instalar a PWA:** acesse `https://<seu-app>.vercel.app`, teste o login dos três perfis (`RF01`), confirme a telemetria ao vivo do ESP32 no painel e verifique `/icons/icon-192.png`, `/icons/icon-512.png`, `/manifest.webmanifest` e a instalação da PWA. O guia completo está em [`document/outros/infraestrutura_nuvem_card133.md`](../../document/outros/infraestrutura_nuvem_card133.md).

### 7. Executar os testes

```sh
cd src/backend
npm test
```

&ensp; Os testes cobrem a validação da telemetria, o estado dos ativos, a consolidação por ativo, os cálculos do painel, a sessão (assinatura, expiração e cookie), o controle de acesso das rotas e da origem, o login (bloqueio por e-mail, revogação e troca de senha com link de uso único), a resposta de `/api/indicadores` e a Luna: o isolamento das ferramentas por perfil, a fila do técnico, a ficha do alerta, os indicadores ESG do consultor e a validação do contexto da tela e dos ajustes. Eles não usam o banco nem o broker, então rodam sem o `.env`. Para conferir os tipos do painel, use `npm run typecheck` em `src/frontend`.

&ensp; **Testes de longa duração (1 h enviando sem falhas; 24 h sem internet):** o relatório de entrega lê o banco e confere, por sensor, os ciclos esperados e recebidos, os ciclos faltando na numeração (`amostra` de cada `boot_id`), os ciclos incompletos, os reinícios do aparelho e o maior intervalo entre ciclos, com o veredito do teste (sai com código 0 se aprovado):

```sh
cd src/backend
npm run relatorio:entrega -- --dispositivo esp32-bancada-01 --horas 1
npm run relatorio:entrega -- --dispositivo esp32-bancada-01 --de 2026-12-03T13:00:00-03:00 --ate 2026-12-04T13:00:00-03:00 --csv entrega-24h.csv
```

&ensp; Critérios: nenhum ciclo faltando, nenhum incompleto, nenhum reinício, ao menos 99% dos ciclos esperados e nenhum intervalo maior que dois ciclos (mais 5 s). Falha de sensor aparece no relatório, mas não reprova o envio (a leitura chegou). Para o teste de 24 h, rode o relatório depois que o aparelho voltou e terminou de reenviar o cartão (`descartadas` em `/api/saude` mostra se a fila do backend precisou descartar e pedir de novo ao cartão). Rode os testes com o backend acordado: no plano gratuito do Render o serviço dorme após 15 min sem acesso.

### 8. Validar o fluxo completo

&ensp; Com o backend e o painel rodando e o login feito como gestor(a), ligue o ESP32 da bancada ou simule uma leitura pelo MQTTX Web:

1. Conecte o MQTTX Web ao EMQX Cloud com a credencial de testes (seção 3.4.3.22 da documentação).
2. Publique no tópico `jll/predio-01/bancada-01/telemetria`, com QoS 1:

   ```json
   {"device_id":"esp32-bancada-01","sensor_id":"YF-S201","timestamp_coleta":"","tipo_medicao":"vazao_instantanea","valor":4.5,"unidade":"L/min","status":"STATUS_NORMAL","amostra":1,"boot_id":1,"hora_valida":false}
   ```

3. Confira o resultado:

| Onde | O que deve aparecer |
|---|---|
| `http://localhost:3001/api/saude`, na mesma aba do login de gestor(a) | `ingestao.gravadas` aumenta e `naoCadastrados` fica vazio |
| Painel, tela **Ativos** | Caixa d'água com a vazão de 4,5 L/min |
| Supabase, tabela `telemetry` | Uma linha nova do sensor `YF-S201` |
| Painel, botão da Luna | Resposta a "Qual a vazão agora?" |

&ensp; Com `hora_valida: false`, o backend usa a hora de chegada da mensagem.

## API

| Rota | Quem acessa | O que devolve |
|---|---|---|
| `POST /api/auth/entrar` | Público | Login com `{ email, senha }`: cria o cookie da sessão e devolve o usuário |
| `GET /api/auth/google` | Público | Inicia o login com Google (OAuth 2.0 + PKCE): grava cookie temporário `HttpOnly` e redireciona ao Google |
| `GET /api/auth/google/callback` | Público | Valida `state`, PKCE, `id_token` (RS256 + `email_verified`) e `public.profiles` (*fail-closed*); cria o cookie da sessão e redireciona ao painel |
| `GET /api/auth/sessao` | Público | Usuário da sessão atual, ou 401 |
| `POST /api/auth/sair` | Público | Encerra a sessão e apaga o cookie |
| `POST /api/auth/recuperar` | Público | Pede o e-mail de recuperação de senha para `{ email }` (resposta sempre igual) |
| `POST /api/auth/redefinir` | Público | Troca a senha com `{ token, senha }`, usando o token do link do e-mail (uso único) |
| `POST /api/auth/2fa/verificar` | Desafio 2FA | Valida e consome atomicamente código TOTP ou código de recuperação único e emite `ecofluxo_sessao` |
| `GET /api/auth/2fa/status` | Todos os perfis | Retorna se o 2FA está ativo e quantos códigos de recuperação restam |
| `POST /api/auth/2fa/iniciar` | Todos os perfis | Gera segredo TOTP cifrado pendente e QR Code SVG local (`otpauth://`) |
| `POST /api/auth/2fa/ativar` | Todos os perfis | Confirma o 1º código TOTP, ativa o 2FA e retorna os 8 códigos de recuperação (1 única vez) |
| `POST /api/auth/2fa/desativar` | Todos os perfis | Desativa o 2FA mediante código TOTP válido ou senha atual |
| `POST /api/auth/acesso-negado` | Com login | Aviso do middleware do painel: registra `ACCESS_DENIED` se `{ pagina }` existir e não for do perfil |
| `GET /api/saude` | Público (detalhes só para gestor(a)) | Estado do broker, da ingestão, do banco e da Luna |
| `GET /api/visao-geral` | Gestor(a) | Consumo de energia e água em 24 h, alertas, mapa de ocorrências, disponibilidade, ativos e medições |
| `GET /api/ativos` | Gestor(a) | Ativos com estado e a última leitura de cada sensor |
| `GET /api/alertas` | Gestor(a) | Alertas dos últimos 30 dias |
| `GET /api/alertas/:id` | Gestor(a) | Ficha somente leitura do alerta: histórico, responsável e registro do técnico (correção e OS) |
| `GET /api/indicadores` | Consultor(a) ESG | Consumo de energia e água hora a hora (24 h e 24 h anteriores) e o resumo da conexão |
| `GET /api/comparacao?dias=7\|30\|90` | Consultor(a) ESG | Por edifício no período, só com leituras válidas: energia (kWh), água (m³), EUI/WUI, consumo por ocupante, série diária, qualidade dos dados, emissões de escopo 2, índice ponderado, rastreabilidade (ativo, dispositivo, sensor) e alertas de sustentabilidade (critérios LEED O+M contra o benchmark, qualidade dos dados e tendência) |
| `GET /api/luz-alerta` | Gestor(a) | Luz de alerta (CT56): cada aparelho com o tópico de comando, se está comunicando, o estado pelos alertas abertos, o último comando manual (com a confirmação do broker) e o último toque no botão da bancada (`ultimoToque`: acionamento, tela exibida e hora de chegada) |
| `POST /api/luz-alerta` | Gestor(a) | `{ dispositivo, acao: "ligar" \| "desligar" \| "automatico" }`: publica o comando da luz (retido) e espera o PUBACK do broker; 503 com o motivo se o broker não confirmar. Auditoria `ALERT_LIGHT_COMMAND` |
| `GET /api/fechamentos?dias=1..90` | Gestor(a) e consultor(a) ESG | Fechamentos automáticos do consumo diário (D-1 fechado às 00:05 BRT e os dias anteriores, do mais recente ao mais antigo): por dia, o total do portfólio e cada edifício com energia (kWh), água (m³), emissões de escopo 2 (kg CO2e), custo estimado (R$) e se a medição foi completa; mais o próximo fechamento e a metodologia. Padrão: 7 dias |
| `GET /api/sensores-agua` | Gestor(a) | Perfis de sensor de água, cada dispositivo com o sensor identificado (e como: `sensor_id`, gestão ou assinatura), a troca de sensor, as últimas leituras de cada medição e as pendências (sensor não reconhecido, com as leituras guardadas) |
| `POST /api/sensores-agua/identificar` | Gestor(a) | `{ dispositivo, sensorId, perfil: "YF-S201" \| "TUF-2000M" }`: informa o sensor instalado; grava a escolha (auditoria `WATER_SENSOR_SET`) e libera as leituras guardadas. 409 se o `sensor_id` já é reconhecido |
| `GET /api/sensores-agua/consolidado?dias=1\|7\|30\|90` | Gestor(a) e consultor(a) ESG | Leituras de água consolidadas por dispositivo, sensor e medição no período: válidas, com falha, mínimo, média, máximo e última, na unidade publicada e na de referência, volume (m³) e qualidade do sinal. Padrão: 7 dias |
| `POST /api/faturas/validar` | Consultor(a) ESG | Confere uma fatura de energia ou de água `{ edificio, tipo, inicio, fim, quantidade, valor, tarifaContratada? }` contra o consumo medido no período e a tarifa contratada: tarifa efetiva, desvio da tarifa (alerta acima de 15%, abusiva acima de 30%), desvio do consumo (alerta acima de 10%, com ao menos 75% dos dias medidos), valor esperado, cobrança excedente e as fórmulas. Nada é gravado |
| `GET /api/campo` | Técnico(a) | Alertas abertos dos prédios do técnico (mais crítico primeiro) e estado de cada ativo |
| `GET /api/campo/alertas/:id` | Técnico(a) | Ficha técnica do ativo, leitura do disparo, limite e histórico de eventos |
| `POST /api/campo/alertas/:id/atendimento` | Técnico(a) | Aberto → em atendimento. Aceita `Idempotency-Key`: o reenvio da mesma ação (PWA offline) devolve o mesmo resultado, sem executar de novo |
| `POST /api/campo/alertas/:id/resolver` | Técnico(a) | Em atendimento → resolvido, com `{ descricao, os }`. Aceita `Idempotency-Key`, como o atendimento |
| `GET /api/limites` | Gestor(a) | Limites de alerta de cada ativo e medição, com a origem (padrão ou cadastro) |
| `PUT /api/limites/:ativoId/:medicao` | Gestor(a) | Grava o limite com `{ sentido, atencao, critico, ackMin, supressaoMin }` |
| `DELETE /api/limites/:ativoId/:medicao` | Gestor(a) | Volta ao padrão da norma |
| `POST /api/avisos` | Gestor(a) | Aviso para os técnicos com `{ ativoId, nivel, titulo, mensagem }` |
| `POST /api/luna` | Todos os perfis | Resposta da Luna para `{ pergunta, historico, contexto, ajustes }`, com as ferramentas de dados do perfil e os cartões da resposta (fila, ficha, indicadores) |
| `POST /api/luna/voz` | Todos os perfis | Fala da Luna em WAV (voz feminina do Gemini) |
| `GET /api/eventos` | Todos os perfis | Eventos em tempo real (SSE) para o painel se atualizar |

&ensp; Sem sessão, as rotas que não são públicas respondem 401; com o perfil errado, 403.

## Banco e volume de dados

- Com todos os sensores, o ESP32 gera cerca de 4.300 linhas por hora ligado. O Supabase gratuito tem 500 MB, que bastam para semanas de testes.
- A mesma leitura nunca entra duas vezes: a tabela `telemetry` tem uma restrição única (`uq_telemetry_dedup`) por dispositivo, sensor, amostra, `boot_id` e medição, sem a hora. Assim o reenvio do cartão microSD, com hora ou sem, encontra a chave e é ignorado. Chave repetida com **outro** valor não é reenvio: a leitura nova não entra, e a colisão fica no log e em `conflitos` / `ultimosConflitos` da rota `/api/saude`.
- Lote com uma linha recusada pelo banco (dado inválido) é gravado linha a linha: só a recusada é separada (`invalidas` / `ultimasInvalidas` no `/api/saude`) e a fila não trava. Se o banco ainda não tiver a estrutura nova, as leituras esperam na fila e o log pede a migração.
- A coluna `hora_origem` diz de onde veio a hora de cada leitura: `dispositivo` (NTP), `reconstruida` ou `estimada` (calculada pelo boot, para leituras reenviadas do cartão sem relógio), `recepcao` (provisória, corrigida em até 30 s) ou `legado` (anterior à migração). Leituras do backlog sem hora não disparam alerta.
- Para apagar leituras antigas, execute `database/limpeza-telemetria.sql` no SQL Editor do Supabase. Ele mostra o tamanho do banco e quantas leituras sairiam antes de apagar. Apaga as leituras com mais de 3 dias que já saíram da janela da sincronização do cartão (as últimas 17.280 amostras de cada sensor) ou que não vieram do cartão, e mantém o maior `boot_id` de cada dispositivo. Assim o ESP32 não reenvia do cartão o que acabou de ser apagado. Com 3 dias, a comparação de 30 e 90 dias do consultor fica só com o que sobrar.

## Problemas comuns

| Sintoma | Causa e solução |
|---|---|
| `[mqtt] o broker recusou a assinatura de: ...` | O usuário do backend não tem permissão de assinatura. No EMQX, em `Access Control` > `Authorization`, permita `Subscribe` e `Publish` em `jll/#` para ele e reinicie o backend. |
| `[banco] não configurado` | `SUPABASE_URL` ou `SUPABASE_CHAVE_SERVICO` vazios ou com o valor de exemplo no `.env`. |
| `[ingestão] o banco não tem a estrutura que este backend espera (42...)` | O backend novo subiu antes da migração. Pare o backend, rode `database/migracao-envio-sd.sql` (veja o passo 2 da configuração) e suba de novo. As leituras esperam na fila e no cartão do ESP32. |
| `[ingestão] "..." publicou em ..., mas o tópico dele é ...` | O ESP32 está publicando num tópico diferente do cadastrado em `devices.topico_mqtt`. Atualize o cadastro ou o `MQTT_PROPRIEDADE` / `MQTT_ATIVO` do `config.h`. |
| `[ingestão] dispositivo "..." não está na tabela devices` | O `device_id` não está cadastrado. Execute o `database/seeds.sql` (passo 2). |
| `[ingestão] telemetria ignorada em ...` | O JSON publicado não tem algum campo obrigatório; a mensagem diz qual. |
| Painel abre, mas sem dados | O backend não está rodando ou o painel foi compilado com outro `BACKEND_URL`. Inicie o backend e refaça o `npm run build`. |
| O backend se desconecta e reconecta sem parar | Há outra cópia do backend (Docker ou outro terminal) com o mesmo `MQTT_CLIENT_ID`. Deixe só uma. |
| "E-mail ou senha incorretos." com a senha certa | A conta não existe no Supabase Auth ou o e-mail não foi confirmado. Rode `npm run usuarios:teste` (passo 5). |
| "Sua conta não tem um perfil de acesso à plataforma." | A conta existe, mas não tem linha em `profiles`. Rode o `database/seeds.sql` de novo ou o `npm run usuarios:teste`. |
| O e-mail de recuperação não chega | O plano gratuito do Supabase envia poucos e-mails por hora, e os e-mails `@example.com` dos usuários de teste não existem. Use uma conta com e-mail real ou configure um SMTP próprio no Supabase. |
| O link do e-mail abre a página errada | Falta cadastrar `PAINEL_URL/redefinir-senha` em `Redirect URLs` no Supabase. |
| Volta para o login depois de reiniciar o backend | `SESSAO_SEGREDO` vazio no `.env`: o segredo temporário muda a cada início. Defina um segredo fixo. |
| A Luna responde sem IA | `GEMINI_API_KEY` ausente ou cota gratuita do Gemini esgotada. As respostas locais continuam funcionando. |
