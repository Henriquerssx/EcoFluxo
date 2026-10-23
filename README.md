# Inteli - Instituto de Tecnologia e Liderança 

<p align="center">
<a href= "https://www.inteli.edu.br/"><img src="assets/inteli.png" alt="Inteli - Instituto de Tecnologia e Liderança" border="0" width=40% height=40%></a>
</p>

<br>

# EcoFluxo

## HydroVolt

## 👨‍🎓 Integrantes: 
- <a href="https://www.linkedin.com/in/ana-clara-silvestre-328706326/">Ana Clara da Silva Silvestre</a>
- <a href="https://www.linkedin.com/in/fabianadsouza/">Fabiana Dias de Souza</a>
- <a href="https://www.linkedin.com/in/heitor-goulart/">Heitor de Camargo Goulart</a>
- <a href="https://www.linkedin.com/in/jos%C3%A9-henrique-sant-ana-arruda-25568835a/">José Henrique Sant Ana Arruda</a>
- <a href="https://www.linkedin.com/in/laizaguimaraes/">Laiza Fernandes Guimarães</a>
- <a href="https://www.linkedin.com/in/lorena-cordeiro-kopke/">Lorena Cordeiro Kopke</a>
- <a href="https://www.linkedin.com/in/nathielegoncalves/">Nathiele Laisa de Mello Gonçalves</a>

## 👩‍🏫 Professores:
### Orientador(a) 
- <a href="https://www.linkedin.com/in/juliastateri/">Julia Stateri</a>
### Instrutores
- <a href="https://www.linkedin.com/in/heloisacandello/">Heloisa Caroline de Souza Pereira Candello</a>
- <a href="https://www.linkedin.com/in/henrique-mohallem-paiva-6854b460/">Henrique Mohallem Paiva</a>
- <a href="https://www.linkedin.com/in/roberto-c%C3%A2ndido-450582a0/">José Roberto Cândido da Silva</a>
- <a href="https://www.linkedin.com/in/laizaribeiro/">Laíza Ribeiro Silva</a>
- <a href="https://www.linkedin.com/in/marcelodesterro/">Marcelo de Paula do Desterro Gorini</a>

## 📜 Descrição

A EcoFluxo é uma plataforma de Internet das Coisas (IoT) para a gestão predial, desenvolvida em parceria com a JLL. Hoje, na maioria dos edifícios gerenciados pela empresa, o consumo de água e energia é apurado de forma manual e a manutenção segue cronogramas fixos, o que gera falhas descobertas tarde, manutenções desnecessárias e dificuldade para comparar edifícios e comprovar metas de sustentabilidade. A EcoFluxo reúne em um só lugar o monitoramento dos equipamentos críticos, o consumo de água e energia e os indicadores ESG, e se organiza em cinco pilares.

**1. Perfis e visões separadas (RF01 / RN01)**
- **Técnico de Manutenção (celular):** vê apenas a fila operacional de alertas em tempo real.
- **Coordenador de Facilities (computador):** acessa painéis e relatórios consolidados em D-1 (fechamento do dia anterior).
- **Consultor de Sustentabilidade (computador):** acessa os indicadores ESG, a comparação entre edifícios e a exportação dos dados.
- Qualquer tentativa de acessar a rota de outro perfil é bloqueada com erro HTTP 403.

**2. Coleta segura e resiliente (RF02, RF03, RF04 / RN03, RN07)**
- **Não invasiva:** sensores de contato e *split-core*, que não violam a garantia de *chillers*, bombas e quadros elétricos, com leituras a cada 30 segundos.
- **Contingência offline:** se o Wi-Fi cair, o ESP32 guarda até 1.000 medições e, ao reconectar, retransmite tudo em ordem cronológica (FIFO), sem duplicar registros no banco.

**3. Filtro de dados espúrios (RF05, RF06 / RN08)**
- Leituras fisicamente impossíveis ou de sensores desconectados recebem a marcação `STATUS_SENSOR_FAULT`.
- Elas ficam salvas para auditoria, mas são obrigatoriamente excluídas das médias e do cálculo de consumo de água e energia.

**4. Alertas e respeito ao sistema legado (RF07, RF08, RF09 / RN02, RN03)**
- **Limites de alerta (HVAC, criticidade máxima):** desvio de +10% gera Atenção; desvio de +15% ou temperatura acima de 85 °C gera Crítico; 90 segundos sem sinal deixam o equipamento como Desconectado.
- **Supressão:** uma janela de 60 minutos evita notificações repetidas da mesma falha.
- **Confirmação:** o técnico confirma que recebeu o alerta; se ninguém confirmar em 30 minutos, o alerta passa a Crítico e o Coordenador de Facilities é avisado.
- **Sem ordens de serviço próprias:** a plataforma gera uma ficha técnica em PDF para impressão, mas não abre chamados, para não conflitar com o sistema de chamados que a JLL já usa.

**5. Indicadores ESG e dashboards (RF10, RF11, RF12, RF13 / RN05, RN06)**
- **Consolidação D-1:** processada às 00:00 e disponibilizada às 06:00 (horário de Brasília).
- **Falha × desperdício:** os gráficos sobrepõem as falhas dos equipamentos à curva de consumo, mostrando o impacto em kWh e m³, sem estimar custos em reais enquanto não houver tarifa oficial.
- **Comparação justa:** a plataforma bloqueia comparações entre edifícios que usem bases diferentes (por exemplo, consumo por pessoa contra consumo por área).
- **Exportação:** download completo em `.csv`, em UTF-8.

Na sprint 1, a lógica de alertas foi validada em um protótipo no simulador Wokwi, com ESP32, botões, LEDs e display, que monitora um equipamento de ar-condicionado (HVAC-01) e um hidrômetro (AGUA-01). A documentação completa está em [document/documentacao.md](document/documentacao.md).

O link para o vídeo de demonstração será incluído na sprint 5.


## 📁 Estrutura de pastas

Dentre os arquivos e pastas presentes na raiz do projeto, definem-se:

- <b>assets</b>: aqui estão os arquivos relacionados a parte gráfica do projeto, ou seja, as imagens e vídeos que os representam (O logo do grupo pode ser adicionado nesta pasta).

- <b>document</b>: aqui estão todos os documentos do projeto, incluindo o manual de instruções (se aplicável). Há também uma pasta denominada <b>outros</b> onde estão presentes outros documentos complementares.

- <b>src</b>: Todo o código fonte criado para o desenvolvimento do projeto, incluindo firmware, notebooks, backend e frontend, se aplicáveis.

- <b>README.md</b>: arquivo que serve como guia e explicação geral sobre o projeto (o mesmo que você está lendo agora).

## 🔧 Instalação

O protótipo da sprint 1 roda no simulador Wokwi e não exige instalação local:

1. Acesse o projeto no Wokwi: https://wokwi.com/projects/478420812394755073
2. Clique em **Start Simulation** e use os botões E01 a E05 e o potenciômetro E06 para simular os sensores. As notificações aparecem no Serial Monitor.

O código do protótipo está em [src/firmware/prototipo-wokwi](src/firmware/prototipo-wokwi): `sketch.ino` (firmware), `diagram.json` (circuito) e `libraries.txt` (bibliotecas). Ele usa a placa ESP32 DevKit e as bibliotecas `Wire` e `LiquidCrystal_I2C`. A organização da pasta `src` está descrita em [src/README.md](src/README.md).

O link para o Manual de Instruções será incluído na sprint 4.


## 🗃 Histórico de lançamentos

* 0.1.0 - 23/10/2026
    * Sprint 1: entendimento do negócio, personas, requisitos funcionais, regras de negócio, matriz de rastreabilidade e protótipo inicial no Wokwi.

## 📋 Licença/License

<p xmlns:cc="http://creativecommons.org/ns#" xmlns:dct="http://purl.org/dc/terms/"><span property="dct:title">EcoFluxo</span> by <span property="cc:attributionName">Inteli, Ana Clara da Silva Silvestre, Fabiana Dias de Souza, Heitor de Camargo Goulart, José Henrique Sant Ana Arruda, Laiza Fernandes Guimarães, Lorena Cordeiro Kopke e Nathiele Laisa de Mello Gonçalves</span> is licensed under <a href="https://creativecommons.org/licenses/by/4.0/?ref=chooser-v1" target="_blank" rel="license noopener noreferrer" style="display:inline-block;">Attribution 4.0 International<img style="height:22px!important;margin-left:3px;vertical-align:text-bottom;" src="https://mirrors.creativecommons.org/presskit/icons/cc.svg?ref=chooser-v1" alt=""><img style="height:22px!important;margin-left:3px;vertical-align:text-bottom;" src="https://mirrors.creativecommons.org/presskit/icons/by.svg?ref=chooser-v1" alt=""></a></p>
