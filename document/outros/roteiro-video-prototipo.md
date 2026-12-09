# Primeiro roteiro do vídeo do EcoFluxo

**Duração prevista** 2 min 55 s. Grave a bancada e a tela com a mesma sessão de demonstração. Use cortes entre ciclos de leitura e mantenha visíveis as unidades, o nome do ativo e o estado do alerta.

| Tempo | O que mostrar | Narração sugerida |
| --- | --- | --- |
| 0:00–0:15 | Bancada montada e visão geral do painel do gestor. | “O EcoFluxo foi desenvolvido para ajudar a equipe de Facilities da JLL a acompanhar os ativos de um edifício, identificar desvios e consultar o histórico de medições.” |
| 0:15–0:45 | Close no ESP32, no LCD e nos LEDs. Mostre no painel os ativos de climatização, energia, água e vazamento. Enquadre LCD e painel lado a lado no mesmo ciclo para comparar tensão, corrente e potência. | “O ESP32 coleta as medições da bancada e envia os dados para o painel. Aqui, a tensão, a corrente e a potência ativa aparecem no LCD e no detalhe do ativo com os mesmos valores.” |
| 0:45–1:30 | Mostre o limiar de atenção do ar-condicionado na tela **Limites**. Aqueça o AHT10 com os dedos. Enquadre a leitura cruzando o limiar, o alerta na central e o LED amarelo piscando. Mostre a ficha na visão do técnico com o valor medido, o limite e o estado. | “O gestor configura o limite pela plataforma. Quando a temperatura ultrapassa esse valor, o EcoFluxo abre um alerta de Atenção e aciona o LED amarelo da bancada. O técnico vê qual ativo exige atendimento, a leitura que disparou o alerta e a situação atual.” |
| 1:30–2:00 | Corte entre os momentos da queda e do retorno do Wi-Fi. Mostre a bancada ainda medindo, o estado **Desconectado** no painel e o histórico depois da sincronização. | “Se a rede cair, o painel indica a perda de comunicação e a bancada continua medindo e gravando no cartão microSD. Quando a conexão volta, o dispositivo sincroniza as leituras armazenadas.” |
| 2:00–2:40 | Abra **Comparar edifícios** como consultor ESG. Aponte o período, um indicador de intensidade de consumo e a qualidade dos dados. Mostre **Exportar dados**. Se a Luna estiver disponível na sessão de gravação, mostre uma resposta curta à pergunta “Como está a saúde dos dados do prédio?”. | “A visão ESG permite selecionar um período, comparar indicadores de consumo e verificar a qualidade dos dados. Esses registros também podem ser exportados para análise.” |
| 2:40–2:55 | Volte à visão geral com a bancada em operação. | “Com as leituras, o histórico e os alertas no mesmo lugar, a equipe de Facilities pode acompanhar a operação e priorizar os ativos que precisam de atenção.” |

## Preparação da gravação

- Faça um ensaio do CS02 com o limiar de atenção ajustado à temperatura da sala, abaixo de 35 °C, e sem alerta aberto para o ar-condicionado. Reserve tempo para capturar a leitura acima do limiar e o LED. Os cenários CS01 e CS03 orientam a comparação do LCD com o painel, e o CS05 orienta a gravação da reconexão. Os testes estão na [seção 3.4.4 da documentação](../documentacao.md).
- Confirme quais canais de alerta estão ativos no ambiente final. Se houver SMS ou e-mail, use parte do bloco de alertas para mostrar a notificação chegando, com o ativo e a leitura visíveis e os dados pessoais ocultos.
- Aproveite a sessão para fotografar a bancada final montada e capturar os dashboards para a seção 3.4.5. Após a edição, confira o limite de 3 minutos, teste o acesso ao vídeo sem login e coloque o link público no [README do projeto](../../README.md).
