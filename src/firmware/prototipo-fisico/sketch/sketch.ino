// Medidor com ESP32 + sensores do perfil (config.h) + 5 LEDs de estado + LCD 16x2 I2C
// + microSD + Wi-Fi e MQTT
// Registra a cada periodo (INTERVALO_MS) as medicoes de cada sensor do perfil
// no CSV do sensor (ex.: /telemetria_agua.csv) no cartao microSD, no formato de colunas dos RF04, RF05 e RF13.
// Leitura fisicamente impossivel recebe STATUS_SENSOR_FAULT: e gravada (nao descartada)
// e nao entra no volume acumulado (RF04, RF06, RN08, RP14).
// Cada linha gravada e publicada no broker MQTT ({base}/telemetria, RF05) a partir do cartao, so
// considerada enviada depois do PUBACK (envio.*); com o cartao em falha, o ciclo e publicado
// direto da RAM e o estado do cartao vai, retido, em {base}/evento/sd (aviso na plataforma).
// Cada toque no botao vai em {base}/evento/botao, e o que o buzzer esta tocando vai, retido, em
// {base}/evento/buzzer. O alerta nos LEDs liga por comando MQTT ({base}/comando) ou pelo
// limiar local de temperatura de bancada; os demais limites e alertas ficam na plataforma.
// Hora real: NTP, iniciado com o primeiro IP. Sem hora valida, timestamp_coleta fica vazio
// e o par boot_id + uptime_s permite ao backend reconstruir a hora depois.
//
// Organizacao do codigo (cada arquivo na mesma pasta e compilado junto com este):
//   sketch.ino          esqueleto: ciclo de medicao, watchdog, setup e loop (nao conhece sensores)
//   config.h            perfil do dispositivo (agua, energia, vazamento, combinacoes ou dev) e parametros do ciclo
//   sensor.h            contrato que todo sensor cumpre (struct Sensor)
//   sensores.*          lista dos sensores do perfil escolhido
//   sensor_agua.*       sensor de agua YF-S201 (pino, calibracao, vazao, volume, falhas)
//   sensor_energia.*    energia: SCT-013 30A/1V (corrente) e ZMPT101B (tensao): corrente e tensao RMS,
//                       potencia ativa e energia acumulada (tarefa de amostragem propria)
//   sensor_vazamento.*  sensor de vazamento (nivel de agua e chuva, analogico): seco ou molhado
//   sensor_ambiente.*   sensor ambiental (I2C): AHT10 (temperatura e umidade)
//   sensor_presenca.*   sensor de distancia VL53L0X (I2C): passagens pelo feixe (tarefa de leitura propria)
//   sensor_vibracao.*   sensor de vibracao MPU-6050 (I2C): aceleracao RMS por eixo e resultante (tarefa de
//                       leitura propria, FIFO do chip)
//   sensor_ultrassom.*  medidor de vazao ultrassonico TUF-2000M (Modbus RTU, RS485): vazao, velocidade,
//                       qualidade do sinal e volume calculado pela vazao (leitor Modbus proprio)
//   barramento.*        segundo barramento I2C (Wire1), trava de acesso dividida pelos sensores I2C
//                       e recuperacao de barramento I2C preso (Wire1 e LCD)
//   adc_compartilhado.* trava de acesso ao ADC dividida pelo botao, energia e vazamento
//   armazenamento.*    cartao microSD: CSV, gravacao e restauracao da contagem
//   saidas.*            LCD (telas), LEDs de estado, buzzer ativo (ON/OFF) e logica de falhas
//   botao.*             botao: toque curto troca a tela do LCD, segurar abre o portal do Wi-Fi
//                       (debouncing por hardware, filtro RC)
//   reinicio.*          motivo do reinicio, ciclo de reinicios (modo degradado) e heap minimo
//   hora.*              fuso horario e timestamp
//   ciclo.h             identificacao de um periodo fechado
//   rede.*              Wi-Fi, MQTT (esp_mqtt, TLS, QoS 1) e NTP, fora do loop, com reconexao
//                       automatica e fila dos comandos recebidos; rede salva na NVS e abertura
//                       e fechamento do portal do Wi-Fi
//   portal.*            pagina do portal do Wi-Fi: DNS cativo, servidor web e busca de redes
//   envio.*             envio da telemetria a partir do cartao: cursor por sensor, janela de
//                       mensagens aguardando PUBACK e copia do cursor na memoria RTC
//   telemetria.*        publicacoes: JSON da telemetria (linha do CSV ou, com o cartao em falha,
//                       medicoes do ciclo na RAM) e evento do botao
//   comandos.*          validacao e execucao dos comandos recebidos (tratarMensagemRecebida)
//   alerta.*            alerta nos LEDs: comando MQTT e limiar local de temperatura
//   segredos.h          rede Wi-Fi reserva, senha do portal e dados do broker (fora do Git;
//                       modelo em segredos.example.h)
//
// Sensor de agua YF-S201: fio amarelo (sinal, passando pelo divisor de tensao) -> GPIO 27
// Sensor de vazamento: VCC -> 3V3 | GND -> GND | S (sinal) -> GPIO 34
// Sensor de corrente SCT-013 30A/1V (jack P2): ponta (tip) -> GPIO 39 (VN) | manga -> no do divisor de bias
//   (10k do 3V3 ao no, 6k8 do no ao GND, 10 uF em paralelo com o 6k8 do GND); detalhes em sensor_energia.cpp
// Sensor de tensao ZMPT101B: VCC -> 5V (VIN) | GND -> GND | OUT -> divisor 10k/10k ao GND, no do meio -> GPIO 36 (VP)
//   | borne do primario -> fase e neutro da rede (127 V); detalhes em sensor_energia.cpp
// LCD I2C: GND -> GND | VCC -> 5V (VIN) | SDA -> GPIO 21 | SCL -> GPIO 22
// Sensor ambiente AHT10 (I2C 0x38, barramento proprio, Wire1): VCC -> 3V3 | GND -> GND
//   | SDA -> GPIO 16 | SCL -> GPIO 17
//   Separado do LCD porque o adaptador do LCD tem pull-ups para 5 V em SDA/SCL.
// Sensor de presenca VL53L0X (I2C 0x29, mesmo barramento Wire1 do ambiente): VIN -> 3V3 | GND -> GND
//   | SDA -> GPIO 16 | SCL -> GPIO 17 | XSHUT e GPIO1 soltos
// Sensor de vibracao MPU-6050 / GY-521 (I2C 0x68, mesmo barramento Wire1): VCC -> 3V3 | GND -> GND
//   | SDA -> GPIO 16 | SCL -> GPIO 17 | AD0 -> GND | INT solto
// Medidor ultrassonico TUF-2000M (Modbus RTU, 9600 8N1, endereco 1), por modulo TTL-RS485 com direcao
//   automatica: TXD do modulo -> GPIO 14 | RXD do modulo -> GPIO 15 | VCC -> 3V3 | GND -> GND
//   | A e B -> A(+) e B(-) do medidor (GND comum com o medidor)
// Modulo microSD (SPI): CS -> GPIO 5 | SCK -> GPIO 18 | MOSI -> GPIO 23 | MISO -> GPIO 19
//                       VCC -> 5V | GND -> GND
// LEDs (cada um com resistor proprio, catodo no GND):
//   verde GPIO 33 | amarelo GPIO 25 | vermelho GPIO 26 | azul GPIO 32 | branco GPIO 4
// Buzzer ativo: GPIO 13 (em {base}/comando/buzzer: ON transitorio sem retain + ts, OFF retido;
//   inicia desligado, toca continuamente por 5 s ao receber ON e desliga sozinho ou ao receber OFF)
// Botao: GPIO 35, com pull-up de 10k no 3V3, botao do pull-up ao GND,
//   10k do pull-up ao pino e capacitor de 100nF do pino ao GND; leitura por ADC com
//   histerese, numa tarefa propria do FreeRTOS (detalhes em botao.cpp)
//   Toque curto: proxima tela do LCD (contado ao soltar). Segurar 10 s (TEMPO_SEGURAR_PORTAL_MS):
//   abre o portal do Wi-Fi, a rede "EcoFluxo" (senha no segredos.h) com a pagina em
//   http://4.3.2.1 para escolher a rede e a senha; segurar 10 s de novo fecha. Ao salvar, o
//   ESP32 conecta na rede nova sem reiniciar; sem salvar, o portal fecha sozinho em 5 min.
//   A rede salva fica na NVS; sem rede salva, vale a reserva do segredos.h.
// Bibliotecas: "LiquidCrystal I2C" (Frank de Brabander); "Adafruit AHTX0", com as
//   dependencias "Adafruit Unified Sensor", "Adafruit BusIO" e "Adafruit SH110X" (esta ultima exigida
//   pelo pacote; so nos perfis com o ambiente); "VL53L0X" (Pololu, so nos perfis com a presenca).
//   O MPU-6050 nao usa biblioteca: os registradores sao lidos direto (sensor_vibracao.cpp).
//   O TUF-2000M nao usa biblioteca: o Modbus RTU (funcao 03 e CRC16) fica em sensor_ultrassom.cpp.
// SD, SPI, Wire, WiFi, esp_task_wdt, o cliente MQTT do ESP-IDF (mqtt_client.h) e o leitor de
// JSON cJSON ja vem com o pacote ESP32.
// Watchdog de tarefas (WDT_TIMEOUT_S): vigia o loop() e as tarefas do botao, da energia, da
// presenca e da vibracao. Travou: o ESP32 reinicia e a contagem e restaurada do cartao.
// O cartao deve estar formatado em FAT32.
//
// Combinacoes dos LEDs (V verde, A amarelo, R vermelho, Z azul):
//   V      sistema saudavel e ciclo gravado
//   V+A    funcionando, mas sem gravar no cartao (ausente, FAT32 errado, erro ao abrir)
//   V+A+Z  funcionando, gravacao incompleta no cartao (ex.: cartao cheio)
//   V+Z    funcionando, LCD sem resposta no I2C
//   V+R    modo degradado: 3 reinicios seguidos por watchdog ou panic; cartao desativado ate o
//          EN ou desligar (o V+A do cartao aparece junto)
//   R+Z    falha de medicao: vazao acima de 30 L/min (agua), corrente acima de 30 A ou tensao acima de 250 V (energia)
//          ou aceleracao no limite da escala de 16 g (vibracao)
//   R      falha de medicao de sinal: energia (corrente ou tensao fora da faixa do ADC ou
//          bias fora do esperado), vazamento (sinal instavel, sensor solto, ou acima do maximo),
//          vibracao (valor congelado, gravidade ou temperatura interna do chip fora da faixa) ou
//          ultrassom (erro grave do medidor ou fora da escala)
//   A+R    falha de medicao: janela de medicao maior que 15 s
//   A+R+Z  falha de medicao de um sensor I2C: ambiente (sem resposta ou leitura fora da faixa),
//          presenca (sem resposta ou erro de leitura) ou vibracao (sem resposta, chip nao
//          reconhecido, chip reiniciado, FIFO estourada ou poucas amostras); tambem o ultrassom
//          sem resposta Modbus
//   A      sem Wi-Fi: medicao e gravacao no cartao continuam
//   A+Z    com Wi-Fi, mas sem conexao com o broker MQTT
//   V+Z piscando  portal do Wi-Fi aberto (o azul pisca a cada 0,5 s; no V+Z do LCD ele fica
//          fixo). Medicao e gravacao no cartao continuam
//   V+A piscando  alerta: comando MQTT de ligar ou temperatura no limiar local (o amarelo
//          pisca a cada 0,5 s; no V+A do cartao ele fica fixo)
//   V+A+R+Z+B so no teste de lampadas, logo apos a inicializacao
//   nenhum aceso: sem energia ou ESP32 travado
// O branco (B) nao faz parte das combinacoes: indica o perfil compilado (config.h) e diz a quais
// sensores as demais luzes se referem. Piscando (1 s): PERFIL_DEV (bancada completa). Aceso fixo:
// qualquer outro perfil (o LCD mostra o titulo do perfil na inicializacao).
// Vazamento detectado (sensor molhado) nao e falha: aparece so no LCD; o alerta vem da plataforma.
// O vermelho pisca rapido (S03) dentro das combinacoes que o usam; os demais ficam fixos.
// Com mais de uma falha ativa, as combinacoes se alternam a cada ROTACAO_LED_MS.

#include <esp_task_wdt.h>
#include <esp_system.h>
#include <Wire.h>
#include "config.h"
#include "ciclo.h"
#include "sensores.h"
#include "armazenamento.h"
#include "hora.h"
#include "saidas.h"
#include "botao.h"
#include "reinicio.h"
#if USA_WIRE1
#include "barramento.h"
#endif
#include "rede.h"
#include "telemetria.h"
#include "envio.h"
#include "comandos.h"
#include "alerta.h"

uint32_t amostraBoot = 0;                      // periodos fechados desde este boot
uint32_t inicioJanela = 0;

bool falhaJanela = false;                      // lida por saidas.cpp para escolher os LEDs

// ---------- Ciclo de medicao ----------

// Fecha a janela de medicao: captura os sensores, grava o ciclo e atualiza o LCD e a serial.
void fechaPeriodo(uint32_t agora) {
  uint32_t decorrido = agora - inicioJanela;
  inicioJanela = agora;

  // Janela muito atrasada (amostra perdida ou loop travado) invalida a leitura de todos os sensores.
  falhaJanela = decorrido > TOLERANCIA_JANELA_MS;

  // Cada sensor fecha a sua contagem antes do cartao ser consultado.
  for (uint8_t i = 0; i < NUM_SENSORES; i++) SENSORES[i]->captura(decorrido, falhaJanela);
#if USA_WIRE1
  verificaWire1();   // nenhum sensor do Wire1 respondeu ha varios periodos: libera o barramento
#endif

  // Tenta o cartao antes de montar as medicoes, para a base restaurada entrar no total deste ciclo.
  // Em modo degradado o cartao fica desativado ate o proximo reinicio.
  // Cartao em falha: nova tentativa com espera crescente (1 periodo, depois 2, 4... ate
  // SD_ESPERA_MAX_MS). Remontar um cartao com mau contato a cada periodo prende o loop e faz o aviso
  // do cartao abrir e fechar a cada tentativa.
  static uint32_t sdFalhouEm = 0;
  static uint32_t sdEspera = 0;   // 0: tenta ja (primeira falha depois de funcionar)
  if (sdOk) {
    sdEspera = 0;
  } else if (!modoDegradado() && (sdEspera == 0 || agora - sdFalhouEm >= sdEspera)) {
    sdOk = iniciaSD();
    if (sdOk) {
      sdEspera = 0;
    } else {
      sdEspera = sdEspera == 0 ? INTERVALO_MS
               : (sdEspera >= SD_ESPERA_MAX_MS / 2 ? SD_ESPERA_MAX_MS : sdEspera * 2);
      sdFalhouEm = agora;
    }
  }

  amostraBoot++;

  Ciclo c;
  c.amostra = amostraBase + amostraBoot;
  c.uptimeS = uptimeSegundos();
  guardaNumeracao(c.amostra);   // memoria RTC: o proximo boot nao repete este numero
  montaTimestamp(c);

  // Estatico (memoria global), nao na pilha do loop(): com 4 telas por sensor sao ~1,9 KB, e esta
  // funcao ainda grava no cartao e publica no MQTT. So o loop() chama, entao nao ha reentrada.
  static Leitura leituras[NUM_SENSORES];
  memset(leituras, 0, sizeof(leituras));
  for (uint8_t i = 0; i < NUM_SENSORES; i++) SENSORES[i]->fecha(leituras[i]);

  gravaCiclo(c, leituras);
  avaliaLimiarTemperatura(leituras);
  // Com o cartao ok, a telemetria sai do CSV (atualizaEnvio, no loop). Com o cartao em falha,
  // inclusive gravacao incompleta, o ciclo e publicado direto da RAM.
  // Sem numeracao definida (cartao nao lido e sincronizacao sem resposta), nada sai da RAM: o
  // boot_id 0 colidiria no banco com o de outro boot sem cartao.
  bool pelaRam = !sdOk || gravacaoIncompleta;
  bool semNumeracao = pelaRam && !numeracaoDefinida();
  uint8_t publicadas = pelaRam && !semNumeracao ? publicarSensores(c, leituras) : 0;

  // O LCD mostra a tela escolhida pelo botao, com os valores deste periodo.
  verificaLcd();
  guardaTelas(leituras);

  Serial.print("amostra=");
  Serial.print(c.amostra);
  for (uint8_t i = 0; i < NUM_SENSORES; i++) {
    // Nome do sensor antes das suas medicoes, para identificar de quem e cada status.
    Serial.print(" [");
    Serial.print(SENSORES[i]->nome);
    Serial.print(']');
    for (uint8_t j = 0; j < leituras[i].n; j++) {
      const Medicao& m = leituras[i].med[j];
      Serial.print(' ');
      Serial.print(m.tipo);
      Serial.print('=');
      Serial.print(m.valor, m.casas);
      Serial.print(' ');
      Serial.print(m.unidade);
    }
    Serial.print(' ');
    Serial.print(leituras[i].falha ? STATUS_FALHA : STATUS_NORMAL);
  }
  Serial.print(" SD=");
  Serial.print(sdOk ? (gravacaoIncompleta ? "INCOMPLETO" : "OK") : "ERRO");
  Serial.print(" LCD=");
  Serial.print(lcdOk ? "OK" : "ERRO");
  // Cartao ok: linhas gravadas e ainda sem PUBACK. Cartao em falha: mensagens entregues ao
  // cliente MQTT neste ciclo / medicoes do ciclo.
  if (!pelaRam) {
    uint32_t pendentes = linhasPendentes();
    Serial.print(" pendente=");
    if (pendentes == LINHAS_DESCONHECIDAS) Serial.println('?');   // aguardando a sincronizacao
    else Serial.println(pendentes);
  } else if (semNumeracao) {
    Serial.println(" MQTT=SEM_NUMERACAO");
  } else if (mqttConectado()) {
    Serial.print(" MQTT=");
    Serial.print(publicadas);
    Serial.print('/');
    Serial.println(totalMedicoes(leituras));
  } else {
    Serial.println(" MQTT=OFF");
  }

  // Depois de gravado o ciclo: zera o contador de reinicios apos um tempo estavel e reinicia
  // de forma controlada se o heap estiver no fim (reinicio.h).
  periodoConcluido(amostraBoot);
  verificaHeap();
}

// ---------- Setup e loop ----------

// Configura o watchdog para reiniciar o ESP32 se o loop() ou uma tarefa inscrita (botao,
// energia, presenca, vibracao) travar.
void iniciaWatchdog() {
#if ESP_ARDUINO_VERSION_MAJOR >= 3
  esp_task_wdt_config_t cfg = {};
  cfg.timeout_ms = WDT_TIMEOUT_S * 1000;
  cfg.idle_core_mask = 0;
  cfg.trigger_panic = true;
  if (esp_task_wdt_reconfigure(&cfg) != ESP_OK) esp_task_wdt_init(&cfg);
#else
  esp_task_wdt_init(WDT_TIMEOUT_S, true);
#endif
  esp_task_wdt_add(NULL);   // monitora a tarefa do loop()
}

// Inicia a serial, o controle de reinicios, o watchdog, a hora, os LEDs, os sensores, o LCD
// e o cartao. O watchdog vem antes de qualquer tarefa ser criada, para que as tarefas do botao,
// da energia, da presenca e da vibracao possam se inscrever nele.
void setup() {
  Serial.begin(115200);
  iniciaReinicio();
  Serial.print("Reinicio: ");
  Serial.print(motivoReinicio());
  Serial.print(" (seguidos por watchdog/panic: ");
  Serial.print(reiniciosSeguidos());
  Serial.println(')');
  if (modoDegradado()) {
    Serial.println("!!! Modo degradado: ciclo de reinicios, cartao desativado ate o EN ou desligar");
  }

  iniciaWatchdog();
  iniciaHora();

  iniciaLeds();
  iniciaBuzzer();
  iniciaBotao();
  // Barramento I2C do LCD (Wire) e, nos perfis com sensores I2C, o barramento deles (Wire1).
  Wire.begin(PINO_SDA, PINO_SCL);
#if USA_WIRE1
  iniciaWire1();
#endif
  for (uint8_t i = 0; i < NUM_SENSORES; i++) SENSORES[i]->inicia();

  iniciaLcd();

  // Em modo degradado o cartao nao e tentado: e a causa mais provavel do ciclo de reinicios.
  sdOk = modoDegradado() ? false : iniciaSD();
  mostraInicio(sdOk);
  if (!modoDegradado()) {
    Serial.println(sdOk ? "SD iniciado" : "!!! Falha ao iniciar o SD (confira fiacao e FAT32)");
  }

  iniciaEnvio();  // copia do cursor de envio na memoria RTC (vale apos reinicio sem falta de energia)
  iniciaRede();   // nao bloqueia: Wi-Fi e MQTT conectam em segundo plano

  inicioJanela = millis();
  iniciaTesteLampadas(inicioJanela);
}

// Alimenta o watchdog, fecha o periodo no tempo certo, le o botao e atualiza os LEDs.
void loop() {
  esp_task_wdt_reset();
  uint32_t agora = millis();
  if (agora - inicioJanela >= INTERVALO_MS) fechaPeriodo(agora);

  // Botao segurado por TEMPO_SEGURAR_PORTAL_MS: abre ou fecha o portal do Wi-Fi.
  if (lerPedidoPortal()) alternaPortal(agora);

  // Cada acionamento passa para a proxima tela do LCD. A linha na serial numera os
  // acionamentos, para conferir o teste dos 50 toques.
  if (lerBotao()) {
    proximaTela();
    Serial.print("botao=");
    Serial.print(acionamentosBotao());
    Serial.print(" tela=");
    Serial.print(telaLcd());
    Serial.print('/');
    Serial.print(totalTelasLcd());
    Serial.print(" pilha_livre=");
    Serial.print(folgaPilhaBotao());
    bool publicado = publicarEventoBotao(acionamentosBotao(), telaLcd(), totalTelasLcd());
    Serial.print(" mqtt=");
    Serial.println(publicado ? "OK" : "OFF");
  }

  atualizaRede(agora);
  atualizaEnvio(agora);   // telemetria a partir do cartao, com confirmacao (PUBACK)
  // Estado do cartao para a plataforma ({base}/evento/sd, retido): publicado na mudanca e, se o
  // broker estiver fora nesse momento, na proxima conexao. O primeiro estado sai na primeira conexao.
  static uint8_t sdPublicado = 0xFF;
  EstadoSd estadoSd = estadoCartao();
  if (estadoSd != sdPublicado && publicarEventoSd(estadoSd)) sdPublicado = estadoSd;
  // O portal abre pelo botao e fecha sozinho (rede salva ou tempo maximo): o LCD troca de tela
  // na mudanca.
  static bool portalAntes = false;
  if (portalAberto() != portalAntes) {
    portalAntes = portalAberto();
    redesenhaLcd();
  }
  tratarMensagemRecebida();   // comandos do broker: alerta nos LEDs e ON/OFF do buzzer ativo
  atualizaLeds(agora);
  atualizaAvisoLcd(agora);   // cartao sem gravar: linha 2 alterna com "Cartao SD: ERRO"
  atualizaBuzzer(agora);
  // O que o buzzer esta tocando, para a plataforma ({base}/evento/buzzer, retido): publicado na
  // mudanca e, se o broker estiver fora nesse momento, na proxima conexao.
  static uint8_t buzzerPublicado = 0xFF;
  ModoBuzzer modo = modoBuzzer();
  if (modo != buzzerPublicado && publicarEventoBuzzer(modo)) buzzerPublicado = modo;
}
