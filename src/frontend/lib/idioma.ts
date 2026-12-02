// Idioma da interface (pt ou en). A plataforma é escrita em português; em inglês, os textos fixos da
// interface (menus, títulos, rótulos, botões, estados) são trocados no navegador por este dicionário,
// nos nós de texto e nos atributos aria-label, placeholder, title e data-tip. Um MutationObserver
// reaplica a tradução quando o React atualiza a tela, e voltar para pt restaura o texto original.
// Dados (nomes de ativos e edifícios, mensagens gravadas, respostas da Luna) ficam como vieram.

export type Idioma = 'pt' | 'en';
const CHAVE = 'ecofluxo.idioma';

const DIC: Record<string, string> = {
  // Navegação e cabeçalho
  'Visão geral': 'Overview', 'Visão geral do portfólio': 'Portfolio overview', 'Ativos': 'Assets', 'Alertas': 'Alerts',
  'Limites': 'Thresholds', 'Limites de alerta': 'Alert thresholds', 'Indicadores': 'Indicators', 'Indicadores de consumo': 'Consumption indicators',
  'Comparar edifícios': 'Compare buildings', 'Exportar dados': 'Export data', 'Central de alertas': 'Alert center', 'Portfólio': 'Portfolio',
  'Sudeste': 'Southeast', 'Atalhos': 'Shortcuts', 'Edifícios': 'Buildings', 'Olá,': 'Hello,', 'Sair': 'Sign out', 'Conta': 'Account',
  'Atualizar agora': 'Refresh now', 'Atualizado': 'Updated', 'Abrir menu lateral': 'Open side menu', 'Menu lateral': 'Side menu',
  'Buscar dispositivo ou medição': 'Search device or measurement', 'Buscar, ex.: temperatura': 'Search, e.g. temperature',
  'Cadastrar edifício': 'Add building', 'Aguardando ação': 'Awaiting action', 'Sem comunicação': 'No communication',
  'Perfil de acesso': 'Access profile', 'Você entrou como': 'Signed in as', 'Ir para a minha tela': 'Go to my screen',
  'Pendentes na sua fila': 'Pending in your queue', 'Prédios sob sua responsabilidade': 'Buildings you are responsible for',
  'Abrir a Central de alertas': 'Open the alert center', 'Ver alertas': 'View alerts', 'Ver todas': 'View all', 'Ver todos os ativos': 'View all assets',
  'Mostrar menos': 'Show less', 'Fechar': 'Close', 'Cancelar': 'Cancel', 'Enviar': 'Send', 'Editar': 'Edit', 'Abrir': 'Open',
  'Salvando…': 'Saving…', 'Enviando…': 'Sending…', 'Entrando…': 'Signing in…', 'Opcional': 'Optional', 'Todos': 'All', 'Hoje': 'Today',
  'Página anterior': 'Previous page', 'Próxima página': 'Next page', 'Limpar filtros': 'Clear filters', 'Voltar ao padrão': 'Reset to default',
  // Estados e níveis
  'Normal': 'Normal', 'Atenção': 'Warning', 'Crítico': 'Critical', 'Críticos': 'Critical', 'Desconectado': 'Disconnected', 'Conectado': 'Connected',
  'Aberto': 'Open', 'Abertos': 'Open', 'abertos': 'open', 'Em atendimento': 'In progress', 'Resolvido': 'Resolved', 'Resolvidos': 'Resolved',
  'Escalonado': 'Escalated', 'Válida': 'Valid', 'Falha de sensor': 'Sensor fault', 'Sem sinal': 'No signal', 'Sem dado': 'No data',
  'Aguardando atendimento': 'Awaiting response', 'Alerta resolvido': 'Alert resolved', 'Normal: sem alerta': 'Normal: no alert',
  'Atenção: alerta para o técnico': 'Warning: alert for the technician', 'Crítico: alerta com prioridade': 'Critical: priority alert',
  'Abaixo do normal': 'Below normal', 'Acima do normal': 'Above normal',
  // Visão geral
  'Alertas abertos': 'Open alerts', 'Alertas críticos abertos': 'Open critical alerts', 'Alertas recentes': 'Recent alerts',
  'Disponibilidade': 'Availability', 'Estado dos ativos': 'Asset status', 'Ativos que precisam de atenção': 'Assets needing attention',
  'Ativos sob controle': 'Assets under control', 'Mapa de ocorrências': 'Incident map', 'Janela do mapa': 'Map window',
  'Alertas por edifício e por dia': 'Alerts by building and day', 'Ocorrências que precisam de atenção': 'Incidents needing attention',
  'Medições recebidas': 'Received measurements', 'Última leitura de cada medição': 'Latest reading of each measurement',
  'Aguardando a primeira leitura da bancada.': 'Waiting for the first bench reading.', 'Reconhecimento': 'Acknowledgement',
  'Taxa de reconhecimento': 'Acknowledgement rate', 'Próximo atendimento sugerido': 'Suggested next action', 'Avisar técnicos': 'Notify technicians',
  'Consumo de energia nas últimas 24 h': 'Energy consumption in the last 24 h', 'Consumo de energia nas últimas 24 horas': 'Energy consumption in the last 24 hours',
  'Energia, água e alertas': 'Energy, water and alerts', 'Semanal': 'Weekly', 'Quinzenal': 'Biweekly', 'Saúde': 'Health', 'Sem leitura em 24 h': 'No reading in 24 h',
  // Tabelas e campos
  'Medição': 'Measurement', 'Dispositivo': 'Device', 'Valor': 'Value', 'Recebida': 'Received', 'Status': 'Status', 'Ativo': 'Asset',
  'Edifício': 'Building', 'Local': 'Location', 'Localização': 'Location', 'Leitura': 'Reading', 'Estado': 'Status', 'Situação': 'Status',
  'Severidade': 'Severity', 'Prioridade': 'Priority', 'Ocorrência': 'Incident', 'Equipamento': 'Equipment', 'Horário': 'Time', 'Título': 'Title',
  'Responsável': 'Assignee', 'Tipo de ativo': 'Asset type', 'Lista de ativos': 'Asset list', 'Buscar por nome ou código': 'Search by name or code',
  'Comunicação': 'Communication', 'Leituras dos sensores': 'Sensor readings', 'Nenhuma leitura deste ativo ainda.': 'No readings for this asset yet.',
  'Do mesmo ambiente': 'Same room', '· lidos em outros ativos': '· read on other assets', 'Climatização': 'HVAC', 'Energia': 'Energy', 'Água': 'Water',
  'Presença': 'Occupancy', 'Principal': 'Main',
  // Medições
  'Corrente': 'Current', 'Tensão': 'Voltage', 'Potência ativa': 'Active power', 'Energia acumulada': 'Cumulative energy', 'Vazão': 'Flow rate',
  'Volume no ciclo': 'Cycle volume', 'Volume acumulado': 'Cumulative volume', 'Sinal de vazamento': 'Leak signal', 'Vazamento detectado': 'Leak detected',
  'Temperatura': 'Temperature', 'Umidade relativa': 'Relative humidity', 'Passagens': 'Passages', 'Vibração RMS': 'RMS vibration',
  'Vibração RMS · eixo X': 'RMS vibration · X axis', 'Vibração RMS · eixo Y': 'RMS vibration · Y axis', 'Vibração RMS · eixo Z': 'RMS vibration · Z axis',
  'Tempo sem leitura': 'Time without reading', 'Sim': 'Yes', 'Não': 'No',
  // Alertas e ficha
  'Alertas e avisos': 'Alerts and notices', 'Alertas ou avisos': 'Alerts or notices', 'Avisos abertos': 'Open notices', 'Aviso': 'Notice', 'Alerta': 'Alert',
  'Filtrar alertas': 'Filter alerts', 'Nenhum alerta aberto.': 'No open alerts.', 'No disparo': 'At trigger', 'Agora': 'Now',
  'Faixa configurada': 'Configured range', 'Atendimento': 'Response', 'Histórico': 'History', 'Outras leituras do ativo': 'Other asset readings',
  'Crítico por tempo: ficou sem atendimento além do prazo. O valor está na faixa de atenção.': 'Critical by time: no response within the deadline. The value is in the warning range.',
  'Por que Crítico': 'Why Critical', 'Sem atendimento além do prazo': 'No response within the deadline', 'O valor está na faixa de atenção.': 'The value is in the warning range.',
  'voltou ao normal': 'back to normal', 'ainda fora do limite': 'still out of range', 'sem leitura recente': 'no recent reading', 'Sem leitura recente': 'No recent reading',
  'Ninguém ainda': 'No one yet', 'Aguardando um técnico iniciar.': 'Waiting for a technician to start.', 'Carregando a ficha…': 'Loading the record…',
  'Ficha do equipamento': 'Equipment record', 'Anomalia': 'Anomaly', 'Imprimir a ficha': 'Print the record', 'Voltar aos alertas': 'Back to alerts',
  'Iniciar atendimento': 'Start response', 'Registrar correção': 'Log fix', 'Concluir atendimento': 'Finish response', 'Correção registrada': 'Fix logged',
  'Registro do atendimento': 'Response log', 'O que foi feito': 'What was done', 'Nº da OS no sistema da JLL': 'JLL work order no.',
  'A OS continua no sistema da JLL; aqui fica só a referência.': 'The work order stays in the JLL system; only the reference is kept here.',
  'Ocorrências anteriores': 'Previous incidents', 'Aviso da gestão': 'Management notice', 'Últimas leituras': 'Latest readings',
  // Avisos e limites
  'Enviar aviso': 'Send notice', 'Aviso para os técnicos': 'Notice for technicians', 'O que o técnico precisa saber': 'What the technician needs to know',
  'Como os limites funcionam': 'How thresholds work', 'Prévia das faixas': 'Range preview', 'Sentido do alerta': 'Alert direction',
  'Quando avisar': 'When to alert', 'Escalonar para Crítico após (min)': 'Escalate to Critical after (min)', 'Após resolver, alertar de novo em (min)': 'After resolving, alert again in (min)',
  'Carregando os limites…': 'Loading thresholds…', 'Não foi possível carregar os limites agora.': 'Could not load thresholds right now.',
  'Sem limite: esta medição não gera alerta': 'No threshold: this measurement does not alert', 'Seco': 'Dry', 'Água no piso': 'Water on floor',
  'Seco: normal. Água no piso: crítico.': 'Dry: normal. Water on floor: critical.', 'Ajuste os valores para ver as faixas.': 'Adjust the values to see the ranges.',
  // Indicadores, comparação e exportação
  'Energia por hora': 'Energy per hour', 'Água por hora': 'Water per hour', 'Pico de energia': 'Energy peak', 'Leituras válidas': 'Valid readings',
  'Leituras válidas nas últimas 24 h': 'Valid readings in the last 24 h', 'Energia nas': 'Energy in the', 'Água nas': 'Water in the', 'últimas 24 h': 'last 24 h',
  'nas últimas 24 h': 'in the last 24 h', 'Últimas 24 h': 'Last 24 h', 'Últimas 48 h': 'Last 48 h', '24 h anteriores': 'Previous 24 h', 'por hora': 'per hour',
  'Gráfico': 'Chart', 'Tabela': 'Table', 'Forma de exibição': 'Display mode', 'Indicador': 'Indicator', 'Normalização': 'Normalization', 'Período': 'Period',
  'Últimos 7 dias': 'Last 7 days', 'Últimos 30 dias': 'Last 30 days', 'Últimos 90 dias': 'Last 90 days', 'Por m²': 'Per m²', 'Por ocupante': 'Per occupant',
  'Total': 'Total', 'Carbono': 'Carbon', 'Edifícios na comparação': 'Buildings in comparison', 'Menor intensidade': 'Lowest intensity',
  'em relação à média': 'vs. average', 'Menor': 'Lowest', 'Maior': 'Highest', 'Demais': 'Others', 'Régua da comparação': 'Comparison criteria',
  'Mesmo período e unidade': 'Same period and unit', 'Só leituras válidas (RN08)': 'Valid readings only (RN08)', 'Área útil cadastrada (RN05)': 'Floor area registered (RN05)',
  'Ocupação cadastrada (RN05)': 'Occupancy registered (RN05)', 'Base do EUI e do WUI': 'Basis for EUI and WUI', 'Base do consumo por ocupante': 'Basis for per-occupant use',
  'Qualidade mínima do dado': 'Minimum data quality', 'Prédio offline não parece econômico': 'An offline building should not look efficient',
  'Indicadores por edifício': 'Indicators by building', 'Qualidade do dado': 'Data quality', 'Escopo 2': 'Scope 2', 'Índice ponderado': 'Weighted index',
  'Inspirado no LEED v4.1 O+M · 0 a 100': 'Based on LEED v4.1 O+M · 0 to 100', 'Consolidação diária': 'Daily consolidation',
  'Janelas de 24 h · média, dia de maior consumo e projeção para 12 meses no ritmo atual': '24 h windows · average, peak day and 12-month projection at the current rate',
  'Energia/dia (kWh)': 'Energy/day (kWh)', 'Maior dia (kWh)': 'Peak day (kWh)', 'Projeção anual (kWh)': 'Annual projection (kWh)', 'Água/dia (m³)': 'Water/day (m³)',
  'Maior dia (m³)': 'Peak day (m³)', 'Projeção anual (m³)': 'Annual projection (m³)', 'Rastreabilidade dos dados': 'Data traceability',
  'De onde vem cada número: ativo, dispositivo, sensor e a última leitura de consumo': 'Where each number comes from: asset, device, sensor and latest consumption reading',
  'Última leitura': 'Latest reading', 'No período': 'In period', 'Referência': 'Reference', 'Sem ativo': 'No asset',
  'Nenhuma medição de consumo recebida deste edifício.': 'No consumption measurement received from this building.',
  'Só os acumulados (energia e volume) entram nos totais; potência e vazão ficam como referência. Leituras com falha de sensor aparecem aqui, mas não entram nos cálculos (RN08).': 'Only cumulative meters (energy and volume) count toward totals; power and flow are reference only. Sensor-fault readings appear here but are excluded from calculations (RN08).',
  'Calculando os indicadores de cada edifício…': 'Calculating each building\u2019s indicators…', 'Montar o arquivo': 'Build the file', 'Formato': 'Format',
  'Formato do arquivo': 'File format', 'Excel (.xlsx)': 'Excel (.xlsx)', 'Conjuntos de dados': 'Datasets', 'Período dos indicadores': 'Indicator period',
  'Período do consumo por hora': 'Hourly consumption period', 'Pré-visualização': 'Preview', 'Sem registros para exibir.': 'No records to show.',
  'Pronto para o relatório ESG?': 'Ready for the ESG report?', 'Checagem para o relatório ESG': 'ESG report check', 'Opções da exportação': 'Export options',
  'Arquivo gerado': 'File generated', 'Copiar CSV': 'Copy CSV', 'Baixar novamente': 'Download again', 'Voltar aos indicadores': 'Back to indicators',
  'Exportar planilha': 'Export spreadsheet', 'Exportar CSV': 'Export CSV', 'Início do arquivo CSV': 'Start of the CSV file',
  'Indicadores ESG por edifício': 'ESG indicators by building', 'EUI, WUI, por ocupante, qualidade e índice ponderado': 'EUI, WUI, per occupant, quality and weighted index',
  'Consumo diário': 'Daily consumption', 'Energia e água de cada dia, por edifício': 'Energy and water per day, by building', 'Rastreabilidade': 'Traceability',
  'Ativo, dispositivo, sensor e última leitura': 'Asset, device, sensor and latest reading', 'Consumo por hora': 'Hourly consumption',
  'Últimas 24 h ou 48 h, hora a hora': 'Last 24 h or 48 h, hour by hour',
  'Uma aba por conjunto, números como número e a aba Metodologia.': 'One sheet per dataset, numbers as numbers, plus a Methodology sheet.',
  'Um conjunto por arquivo, UTF-8, separado por ponto e vírgula.': 'One dataset per file, UTF-8, semicolon-separated.',
  'Desempenho LEED O+M': 'LEED O+M performance', 'Categorias de desempenho do LEED v4.1 O+M': 'LEED v4.1 O+M performance categories',
  'com medição contínua na plataforma': 'continuously measured by the platform', 'Medido': 'Measured', 'Parcial': 'Partial',
  'Fora da plataforma': 'Outside the platform', 'Experiência humana': 'Human experience', 'Transporte': 'Transportation', 'Resíduos': 'Waste',
  'Temperatura e umidade medidas; faltam CO₂, TVOC e pesquisa com ocupantes': 'Temperature and humidity measured; CO₂, TVOC and occupant survey missing',
  'Pesquisa de deslocamento dos ocupantes': 'Occupant commuting survey', 'Pesagem e destinação dos resíduos': 'Waste weighing and disposal',
  'pts': 'pts', 'de 90 pts': 'of 90 pts',
  'LEED O+M': 'LEED O+M', 'O que a plataforma comprova (v4.1)': 'What the platform proves (v4.1)', 'medidos de forma contínua': 'continuously measured',
  'Fora': 'Out', 'kWh por ocupante e por m²': 'kWh per occupant and per m²', 'Litros por ocupante por dia': 'Liters per occupant per day',
  'Temperatura e umidade; faltam CO₂ e TVOC': 'Temperature and humidity; CO₂ and TVOC missing', 'Pesquisa de deslocamento': 'Commuting survey',
  'Pesagem e destinação': 'Weighing and disposal', 'precisa de dois edifícios': 'needs two buildings', 'nenhum edifício elegível': 'no eligible building',
  'Água por ocupante, por dia': 'Water per occupant, per day', 'Energia em 12 meses': 'Energy over 12 months', 'Comparação entre edifícios': 'Building comparison',
  'Por edifício': 'By building', 'Rastreabilidade dos dados ': 'Data traceability ', 'referência Inteli': 'Inteli reference',
  'Com um segundo edifício, a tela compara os dois e calcula o índice.': 'With a second building, the screen compares both and computes the index.',
  'Energia por dia': 'Energy per day', 'Água por dia': 'Water per day', 'Energia por semana': 'Energy per week', 'Água por semana': 'Water per week', 'Calculando o consumo do período…': 'Calculating the period\u2019s consumption…',
  'Personalização': 'Personalization', 'Tamanho das respostas': 'Answer length', 'Curtas': 'Short', 'Detalhadas': 'Detailed',
  'Curtas vão direto ao dado. Detalhadas explicam o que o dado significa para você.': 'Short answers go straight to the data. Detailed ones explain what it means for you.',
  'Recomendar o próximo passo': 'Suggest the next step',
  'No fim da resposta, uma sugestão prática: por onde começar, o que verificar ou o que melhora o indicador.': 'At the end of the answer, a practical tip: where to start, what to check or what improves the indicator.',
  'Como a Luna chama você': 'What Luna calls you',
  'Em branco, ela usa o nome da sua conta. O idioma segue a tag en · pt do topo.': 'Blank: she uses your account name. The language follows the en · pt tag at the top.',
  'Sem conexão: indisponível': 'Offline: unavailable',
  'Por onde eu começo?': 'Where do I start?', 'Quais são os mais críticos?': 'Which are the most critical?', 'O que aconteceu nas últimas 24 h?': 'What happened in the last 24 h?',
  'Algum ativo está sem comunicação?': 'Is any asset offline?', 'Explique este alerta': 'Explain this alert', 'O que devo verificar primeiro?': 'What should I check first?',
  'Ele já voltou ao normal?': 'Is it back to normal?', 'Já aconteceu antes neste ativo?': 'Has it happened before on this asset?',
  'Como está a saúde dos dados do prédio?': 'How healthy is the building data?', 'O prédio entra no índice LEED? Por quê?': 'Does the building qualify for the LEED index? Why?',
  'Qual a energia por ocupante nos últimos 30 dias?': 'What is the energy per occupant in the last 30 days?', 'Qual foi o dia de maior consumo?': 'Which day had the highest consumption?',
  'Resuma este alerta': 'Summarize this alert', 'Quem está atendendo?': 'Who is handling it?', 'Resuma os alertas abertos': 'Summarize the open alerts',
  'Qual é o mais crítico agora?': 'Which one is most critical now?', 'Algum alerta escalonou por falta de atendimento?': 'Did any alert escalate for lack of response?',

  'Abrir Comparar edifícios': 'Open Compare buildings', 'Exportar o relatório (Excel ou CSV)': 'Export the report (Excel or CSV)',
  'Avisos': 'Notices', 'agir agora': 'act now', 'verificar hoje': 'check today', 'informativo, sem urgência': 'informational, not urgent', 'Do mais grave ao menos grave': 'Most to least severe', 'Aguardando': 'Waiting', 'Comece por aqui': 'Start here', 'aguardando atendimento': 'waiting for service', 'Histórico do atendimento': 'Service history', 'Todos os ativos estão normais.': 'All assets are normal.', 'Alerta crítico': 'Critical alert', 'Alerta de atenção': 'Warning alert', 'Aviso crítico': 'Critical notice', 'Subiu para Crítico': 'Raised to Critical', 'Ver': 'View', 'Fechar o aviso': 'Close the notice', 'Falha identificada no cartão microSD': 'microSD card failure detected', 'Crítico · comece por aqui': 'Critical · start here', 'Atenção · próximo da fila': 'Warning · next in queue', 'Aviso · próximo da fila': 'Notice · next in queue', 'Como resolver': 'How to fix', 'Tendência da energia no período': 'Energy trend in the period', 'Dados para o relatório': 'Data for the report', 'Prontos': 'Ready', 'Cobertura parcial': 'Partial coverage', 'Cobertura insuficiente': 'Insufficient coverage', 'Poucos dias com dados': 'Few days with data', 'consumo subindo': 'consumption rising', 'consumo caindo': 'consumption falling', 'estável': 'stable', 'Energia fora do horário comercial (19h às 7h) · últimas 24 h': 'Energy outside business hours (7 pm to 7 am) · last 24 h', 'Destaques para o relatório ESG': 'ESG report highlights', 'Fila por nível': 'Queue by level',
  'Instalar app': 'Install app', 'Instalar o app no celular': 'Install the app on your phone', 'Envio pendente': 'Pending upload', 'Correção salva no aparelho. Será enviada quando a conexão voltar.': 'Fix saved on this device. It will be sent when the connection is back.',
  'Sem conexão': 'Offline', 'Sincronizando': 'Syncing', 'Envios pendentes': 'Pending uploads', 'Sincronizar agora': 'Sync now', 'Envio recusado': 'Upload rejected', 'Sincronizado': 'Synced', 'Dados atualizados.': 'Data updated.', 'Sem dados salvos neste aparelho.': 'No data saved on this device.', '1 ação aguarda conexão para sincronizar.': '1 action waiting for connection to sync.', '1 ação ainda precisa ser enviada.': '1 action still needs to be sent.', '1 ação enviada. Dados atualizados.': '1 action sent. Data updated.', 'Online': 'Online',
  'Tentar agora': 'Try now', 'Não foi possível abrir a plataforma agora. Assim que a conexão voltar, ela abre sozinha.': 'The platform could not open right now. It will open on its own when the connection is back.',
  // Técnico e Luna
  'Equipe de manutenção': 'Maintenance team', 'Técnico · alertas e atendimento': 'Technician · alerts and response', 'Navegação do app de campo': 'Field app navigation',
  'Início': 'Home', 'Pergunte à Luna': 'Ask Luna', 'Luna, agente de dados': 'Luna, data agent', 'Abrir a Luna, agente de IA': 'Open Luna, AI agent',
  'Fechar a Luna': 'Close Luna', 'Ajustes da Luna': 'Luna settings', 'Seus ajustes da Luna': 'Your Luna settings', 'Seus ajustes': 'Your settings',
  'Apagar a conversa': 'Clear conversation', 'Voltar à conversa': 'Back to conversation', 'Consultando os dados…': 'Checking the data…', 'Ouvir a voz': 'Play voice',
  'Voz da Luna': 'Luna\u2019s voice', 'Seguir o cursor com o olhar': 'Follow the cursor with her eyes', 'Entrada ao abrir a plataforma': 'Intro when opening the platform',
  'Responder com a IA (Google Gemini)': 'Answer with AI (Google Gemini)',
  // Acesso
  'Erro 403 · acesso negado': 'Error 403 · access denied', 'Esta área não pertence ao seu perfil': 'This area is not part of your profile',
};

// Textos montados em tempo de execução ("há 7 s", "30/11 às 14:57", "Exibindo 8 de 20").
const REGRAS: [RegExp, string][] = [
  [/^há (\d+) (s|min|h|d)$/, '$1 $2 ago'],
  [/^Exibindo (\d+) de (\d+)$/, 'Showing $1 of $2'],
  [/^(\d+) de (\d+)$/, '$1 of $2'],
  [/^(\d\d\/\d\d) às (\d\d:\d\d)$/, '$1 at $2'],
  [/^Últimos (\d+) dias$/, 'Last $1 days'],
  [/^Outras leituras do ativo \((\d+)\)$/, 'Other asset readings ($1)'],
  [/^há (.+)$/, '$1 ago'],
  // PWA: status e faixa de sincronização
  [/^Dados de (.+)\.$/, 'Data from $1.'],
  [/^(\d+) ações aguardam conexão para sincronizar\.$/, '$1 actions waiting for connection to sync.'],
  [/^Enviando (\d+) ações? salvas? no aparelho…$/, 'Sending $1 saved action(s)…'],
  [/^(\d+) ações ainda precisam ser enviadas\.$/, '$1 actions still need to be sent.'],
  [/^(\d+) ações enviadas\. Dados atualizados\.$/, '$1 actions sent. Data updated.'],
];

function traduzir(s: string): string | null {
  const k = s.trim();
  if (!k) return null;
  let en = DIC[k];
  if (en === undefined) for (const [re, r] of REGRAS) if (re.test(k)) { en = k.replace(re, r); break; }
  return en === undefined || en === k ? null : s.replace(k, en);
}

const ATRIBUTOS = ['aria-label', 'placeholder', 'title', 'data-tip'];
const PULAR = 'script,style,textarea,input,[translate="no"],.idioma,.msg';
const escritoTxt = new WeakMap<Node, string>(), originalTxt = new WeakMap<Node, string>();
const escritoAttr = new WeakMap<Element, Record<string, string>>(), originalAttr = new WeakMap<Element, Record<string, string>>();
let atual: Idioma = 'pt';
let observador: MutationObserver | null = null;

const pular = (n: Node) => {
  const el = n.nodeType === 1 ? (n as Element) : n.parentElement;
  return !el || !!el.closest(PULAR);
};

function noTexto(n: Node) {
  if (pular(n)) return;
  const v = n.nodeValue ?? '';
  if (atual === 'pt') {
    if (escritoTxt.get(n) === v && originalTxt.has(n)) n.nodeValue = originalTxt.get(n)!;
    return;
  }
  if (escritoTxt.get(n) === v) return; // já traduzido por nós
  const en = traduzir(v);
  if (en === null) return;
  originalTxt.set(n, v);
  escritoTxt.set(n, en);
  n.nodeValue = en;
}

// Atributos: só pulam os blocos marcados (a Luna, a tag de idioma); em input e textarea só o valor
// digitado fica de fora (o placeholder é traduzido).
const PULAR_ATRIBUTOS = 'script,style,[translate="no"],.idioma,.msg';
function noElemento(el: Element) {
  if (el.closest(PULAR_ATRIBUTOS)) return;
  for (const a of ATRIBUTOS) {
    const v = el.getAttribute(a);
    if (v === null) continue;
    const esc = escritoAttr.get(el) ?? {}, orig = originalAttr.get(el) ?? {};
    if (atual === 'pt') {
      if (esc[a] === v && orig[a] !== undefined) el.setAttribute(a, orig[a]);
      continue;
    }
    if (esc[a] === v) continue;
    const en = traduzir(v);
    if (en === null) continue;
    orig[a] = v; esc[a] = en;
    originalAttr.set(el, orig); escritoAttr.set(el, esc);
    el.setAttribute(a, en);
  }
}

function varrer(raiz: Node) {
  if (raiz.nodeType === 3) { noTexto(raiz); return; }
  if (raiz.nodeType !== 1) return;
  noElemento(raiz as Element);
  const w = document.createTreeWalker(raiz, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
  for (let n = w.nextNode(); n; n = w.nextNode()) {
    if (n.nodeType === 3) noTexto(n); else noElemento(n as Element);
  }
}

/** Idioma salvo neste navegador (pt se não houver ou se o armazenamento estiver bloqueado). */
export function idiomaSalvo(): Idioma {
  try { return localStorage.getItem(CHAVE) === 'en' ? 'en' : 'pt'; } catch { return 'pt'; }
}

/** Aplica o idioma na página inteira e mantém aplicado enquanto a tela muda. */
export function aplicarIdioma(idioma: Idioma) {
  atual = idioma;
  try { localStorage.setItem(CHAVE, idioma); } catch { /* sem armazenamento: vale só nesta visita */ }
  document.documentElement.lang = idioma === 'en' ? 'en' : 'pt-BR';
  varrer(document.body);
  if (idioma === 'en' && !observador) {
    observador = new MutationObserver((lista) => {
      for (const m of lista) {
        if (m.type === 'characterData') noTexto(m.target);
        else if (m.type === 'attributes') noElemento(m.target as Element);
        else m.addedNodes.forEach(varrer);
      }
    });
    observador.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATRIBUTOS });
  } else if (idioma === 'pt' && observador) {
    observador.disconnect();
    observador = null;
  }
}
