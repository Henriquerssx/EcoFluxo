#include <Arduino.h>
#include "config.h"

#if USA_ULTRASSOM

#include <esp_task_wdt.h>
#include <esp_timer.h>
#include "sensor_ultrassom.h"
#include "saidas.h"

// Medidor de vazao ultrassonico TUF-2000M (transdutores de fixacao externa, nao invasivo),
// lido por Modbus RTU sobre RS485 atraves de um modulo TTL-RS485 com direcao automatica
// (sem pino DE/RE).
//
// Ligacao: TXD do modulo -> GPIO 14 (RX do ESP32) | RXD do modulo -> GPIO 15 (TX do ESP32)
//          VCC -> 3V3 | GND -> GND (comum com o medidor) | A e B -> A(+) e B(-) do TUF-2000M
// GPIO 15 e pino de strapping: como saida do ESP32 ligada a uma entrada do modulo, fica em nivel
// alto no boot (o padrao) e nao altera a inicializacao. Pode sair ruido no barramento durante o
// boot; o medidor o descarta pelo CRC.
//
// Configuracao no medidor: M62 = 9600 8N1 | M63 = MODBUS-RTU | M46 = endereco (SensorUltrassom::ENDERECO_PADRAO).
//
// Comunicacao: leitor Modbus proprio e minimo (so a funcao 03, leitura de registradores, com
// CRC16, em modbus.h), sem biblioteca externa. O motivo e o prazo de resposta: aqui ele e curto
// (TIMEOUT_RESPOSTA_MS) e, na primeira falha, as demais leituras do periodo nao sao feitas, de
// modo que um medidor desligado ocupa o loop() por no maximo um prazo por periodo.
//
// Registradores lidos (numeracao do manual; o endereco no protocolo e o numero - 1).
// Valores de 32 bits: palavra baixa primeiro (CDAB).
//   0001-0002  vazao (REAL, m3/h)
//   0005-0006  velocidade do fluxo (REAL, m/s)
//   0007-0008  velocidade do som no fluido (REAL, m/s; agua ~1450 a 1500, so diagnostico)
//   0009-0010  totalizador positivo, parte inteira (LONG)
//   0011-0012  totalizador positivo, fracao decimal (REAL)
//   0072       codigo de erro (bits; 0 = sem erro)
//   0092       etapa de trabalho (byte alto) e qualidade do sinal (byte baixo, 0 a 99)
//   1438-1442  unidade e multiplicadores do totalizador (so no diagnostico da inicializacao)
//
// Falhas (STATUS_SENSOR_FAULT, RN08) e avisos: ver calculo_ultrassom.h.
//
// Volume pela vazao (03/12): uma tarefa no nucleo 0 le a vazao a cada segundo (PERIODO_AMOSTRA_MS) e
// soma vazao x tempo. So soma a amostra valida: com resposta Modbus, sem erro grave, sinal a partir
// de QUALIDADE_MIN_VOLUME e vazao acima de CORTE_VAZAO_M3H (ruido do zero e fluxo no sentido
// contrario nao somam). O volume_periodo e essa soma na janela, e o volume_acumulado e a soma desde a
// instalacao, guardada em mL na coluna pulsos e restaurada do cartao apos um reinicio. O totalizador
// do medidor nao e mais usado: na bancada, o volume dele saiu 5 a 10 vezes o da vazao, conforme o
// multiplicador configurado no medidor, e um teste de 500 mL marcou 2,7 L. A vazao e a velocidade
// publicadas sao a media das amostras validas da janela (antes, uma leitura so no fim dela).
// Antes de medir, faca o zero do medidor (M42) com o tubo cheio e o registro fechado: com a agua
// parada, a vazao lida deve ficar abaixo de CORTE_VAZAO_M3H; acima disso o ruido tambem soma.
// So a tarefa usa o Modbus (Serial2) depois da inicializacao.

// sensor_id (RF05): modelo do sensor, no padrao da tabela telemetry do banco.
static const char SENSOR_ID[] = "TUF-2000M";

static const uint32_t BAUD = 9600;         // M62

// Prazo para a resposta completa de uma leitura. Valores provisorios, ajustar na bancada.
static const uint32_t TIMEOUT_RESPOSTA_MS = 200;
// Silencio entre quadros: o Modbus RTU exige 3,5 caracteres (~4 ms a 9600 baud).
static const uint32_t ESPACO_QUADROS_MS = 5;

static const uint32_t PILHA_TAREFA = 4096;        // bytes; conferir com uxTaskGetStackHighWaterMark
static const UBaseType_t PRIORIDADE_TAREFA = 1;
static const BaseType_t NUCLEO_TAREFA = 0;

// Blocos lidos a cada amostra (vazao, velocidade, erro e sinal) e, na inicializacao, o totalizador.
static const uint16_t END_MEDICOES = 0;      // registradores 0001 a 0012
static const uint16_t END_ESTADO = 71;       // registradores 0072 a 0092
static const uint16_t END_TOTALIZADOR = 1437;   // registradores 1438 a 1440 (diagnostico)
static const uint8_t QTD_TOTALIZADOR = 3;

static const uint8_t MASCARA_FALHA_ULTRASSOM[] = {
  LED_A | LED_R | LED_Z,   // 0: medidor sem resposta Modbus
  LED_R,                   // 1: erro grave do medidor, configuracao nao aceita ou fora da escala
};

SensorUltrassom::SensorUltrassom(int8_t pinoRx_, int8_t pinoTx_, uint8_t endereco_)
    : Sensor(SENSOR_ID, "ultrassom", "/telemetria_ultrassom.csv", "volume_acumulado",
             sizeof(MASCARA_FALHA_ULTRASSOM), MASCARA_FALHA_ULTRASSOM),
      pinoRx(pinoRx_), pinoTx(pinoTx_), escravo(endereco_) {}

// Le qtd registradores a partir do endereco (funcao 03). Bloqueia no maximo TIMEOUT_RESPOSTA_MS
// (a espera do readBytes fica no driver da UART, sem ocupar a CPU).
ResultadoModbus SensorUltrassom::leRegistradores(uint16_t endereco, uint8_t qtd, uint16_t* destino) {
  uint8_t pedido[TAM_PEDIDO_MODBUS];
  montaPedidoModbus(escravo, endereco, qtd, pedido);

  while (Serial2.available()) Serial2.read();   // descarta restos de uma resposta anterior
  vTaskDelay(pdMS_TO_TICKS(ESPACO_QUADROS_MS));
  Serial2.write(pedido, sizeof(pedido));
  Serial2.flush();                               // espera o fim da transmissao

  size_t n = Serial2.readBytes(quadro, 5 + 2 * qtd);
  return interpretaRespostaModbus(quadro, n, escravo, qtd, destino);
}

void SensorUltrassom::tarefa(void* arg) {
  static_cast<SensorUltrassom*>(arg)->executaTarefa();
}

// Tarefa no nucleo 0: le a vazao a cada segundo e soma o volume (vazao x tempo) da janela. Inscrita
// no watchdog de tarefas e alimentada a cada amostra: se a tarefa parar, o ESP32 reinicia.
void SensorUltrassom::executaTarefa() {
  esp_task_wdt_add(NULL);
  TickType_t ultimo = xTaskGetTickCount();
  int64_t anteriorUs = 0;   // ultima amostra com resposta Modbus
  for (;;) {
    esp_task_wdt_reset();
    uint16_t med[CalculoUltrassom::QTD_MEDICOES], est[CalculoUltrassom::QTD_ESTADO];
    ResultadoModbus r = leRegistradores(END_MEDICOES, CalculoUltrassom::QTD_MEDICOES, med);
    if (r == MB_OK) r = leRegistradores(END_ESTADO, CalculoUltrassom::QTD_ESTADO, est);
    int64_t agoraUs = esp_timer_get_time();

    AmostraUltrassom a;
    if (r == MB_OK) {
      a = CalculoUltrassom::avaliaAmostra(med, est, CalculoUltrassom::intervaloMs(agoraUs, anteriorUs));
      anteriorUs = agoraUs;
    }

    portENTER_CRITICAL(&trava);
    janela.acrescenta(r, a);
    portEXIT_CRITICAL(&trava);
    vTaskDelayUntil(&ultimo, pdMS_TO_TICKS(CalculoUltrassom::PERIODO_AMOSTRA_MS));
  }
}

void SensorUltrassom::inicia() {
  Serial2.begin(BAUD, SERIAL_8N1, pinoRx, pinoTx);
  Serial2.setTimeout(TIMEOUT_RESPOSTA_MS);

  uint16_t tot[QTD_TOTALIZADOR];
  ResultadoModbus r = leRegistradores(END_TOTALIZADOR, QTD_TOTALIZADOR, tot);
  if (r == MB_OK) {
    Serial.printf("TUF-2000M (Modbus, endereco %u): totalizador em %s, multiplicador %u (nao usado no volume)\n",
                  escravo, tot[0] == 0 ? "m3" : tot[0] == 1 ? "L" : "unidade nao aceita",
                  tot[2]);
    // Diagnostico: registradores 1437 a 1442 (unidades e multiplicadores do totalizador do medidor).
    uint16_t cfg[6];
    if (leRegistradores(1436, 6, cfg) == MB_OK) {
      Serial.printf("TUF-2000M registradores 1437-1442: %u %u %u %u %u %u\n", cfg[0], cfg[1], cfg[2], cfg[3], cfg[4], cfg[5]);
    }
  } else {
    Serial.printf("!!! TUF-2000M nao respondeu: %s (RX GPIO %d, TX GPIO %d)\n",
                  textoResultadoModbus(r), pinoRx, pinoTx);
  }
  Serial.printf("TUF-2000M: volume pela vazao a cada %lu ms, corte %.3f m3/h, sinal minimo %u\n",
                (unsigned long)CalculoUltrassom::PERIODO_AMOSTRA_MS, CalculoUltrassom::CORTE_VAZAO_M3H,
                CalculoUltrassom::QUALIDADE_MIN_VOLUME);
  // A tarefa e criada mesmo sem resposta: ela tenta de novo a cada amostra.
  BaseType_t ok = xTaskCreatePinnedToCore(tarefa, nome, PILHA_TAREFA, this,
                                          PRIORIDADE_TAREFA, NULL, NUCLEO_TAREFA);
  if (ok != pdPASS) Serial.println("!!! Falha ao criar a tarefa do medidor ultrassonico");
}

// Fecha a janela: le e zera o que a tarefa somou; as falhas sao decididas em CalculoUltrassom.
void SensorUltrassom::captura(uint32_t decorridoMs, bool janelaAtrasada) {
  (void)decorridoMs;
  portENTER_CRITICAL(&trava);
  JanelaUltrassom j = janela;
  janela.zera();
  portEXIT_CRITICAL(&trava);

  calculo.captura(j, janelaAtrasada);

  bool falhaComunicacao = calculo.falhaDeComunicacao();
  bool falhaMedidor = calculo.falhaDoMedidor();
  uint8_t qualidade = calculo.qualidadeSinal();
  if (j.resultado != resultadoAntes) {
    if (j.resultado != MB_OK) Serial.printf("!!! TUF-2000M: %s\n", textoResultadoModbus(j.resultado));
    else Serial.println("TUF-2000M voltou a responder");
    resultadoAntes = j.resultado;
  }
  uint16_t aviso = j.erro & CalculoUltrassom::MASCARA_ERRO_AVISO;
  if (!falhaComunicacao && aviso != avisoAntes) {
    if (aviso) Serial.printf("AVISO: TUF-2000M com sinal baixo/ruim ou ajustando ganho (erro 0x%04X, Q=%u)\n",
                             j.erro, qualidade);
    avisoAntes = aviso;
  }
  bool sinalBaixo = !falhaComunicacao && qualidade < CalculoUltrassom::QUALIDADE_MIN_VOLUME;
  if (sinalBaixo != sinalBaixoAntes) {
    if (sinalBaixo) Serial.printf("AVISO: TUF-2000M com sinal %u (minimo %u): o volume nao soma ate o sinal voltar\n",
                                  qualidade, CalculoUltrassom::QUALIDADE_MIN_VOLUME);
    sinalBaixoAntes = sinalBaixo;
  }
  if (falhaMedidor && !falhaMedidorAntes) {
    Serial.printf("!!! TUF-2000M: erro 0x%04X, velocidade %.2f m/s\n", j.erro, j.velocidadeErro);
  }
  if (falhaMedidorAntes && !falhaMedidor && !falhaComunicacao) Serial.println("TUF-2000M sem erro grave");
  if (!falhaComunicacao) falhaMedidorAntes = falhaMedidor;
}

#endif
