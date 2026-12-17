#include <Arduino.h>
#include "config.h"

#if USA_ENERGIA

#include <math.h>
#include <esp_timer.h>
#include <esp_task_wdt.h>
#include "sensor_energia.h"
#include "saidas.h"
#include "adc_compartilhado.h"

// Medidor de energia: corrente pelo SCT-013 30A/1V (saida em tensao, burden interno) e tensao
// da rede pelo modulo ZMPT101B (transformador 2 mA : 2 mA + LM358). Mede corrente RMS, tensao
// RMS, potencia ativa e energia ativa acumulada.
//
// Circuito da corrente (jack P2 de 3 pinos):
//
//   3V3 --[10k]--+--[6k8]-- GND
//                |    (10 uF em paralelo com o 6k8 ligado ao GND)
//          manga do jack (bias, ~1,34 V)
//
//   ponta (tip) do jack ------------------------------- GPIO 39 (VN)
//
// O SCT-013 entrega 1 V RMS a 30 A (33,3 mV RMS por ampere), centrado no bias.
//
// Circuito da tensao (modulo ZMPT101B):
//
//   VCC -> 5V (VIN) | GND -> GND
//   OUT --[10k]--+--[10k]-- GND
//                |
//             GPIO 36 (VP)
//
//   Borne do primario: fase e neutro da rede (127 V). O primario fica na tensao da rede.
//
// O LM358 do modulo nao e rail-to-rail: em 5 V a saida fica centrada no meio da alimentacao e
// nao passa de ~3,5 V. O divisor 10k/10k leva o sinal para dentro da faixa confiavel do ADC.
// O trimpot do modulo define o ganho: ajustar com a rede ligada ate a tela 3 do LCD mostrar
// uma excursao de cerca de +/- 400 mV em torno do DC, longe da saturacao.
//
// Medicao: uma tarefa do FreeRTOS no nucleo 0 faz, a cada PERIODO_RAJADA_MS, uma rajada de
// leituras alternadas dos dois canais (corrente e tensao, ambos no ADC1) durante CICLOS_RAJADA
// ciclos inteiros da rede e entrega o resumo dela a janela. No fim da janela, captura() passa a
// janela a CalculoEnergia (calculo_energia.h), que converte para A, V e W e calcula a energia.
// O loop() nao espera a amostragem.
//
// As leituras dos dois canais sao alternadas, nao simultaneas: o atraso entre elas (uma
// conversao do ADC) e a defasagem propria do ZMPT101B nao sao compensados (ver pendencias).

// sensor_id (RF05): modelo do sensor, no padrao da tabela telemetry do banco.
static const char SENSOR_ID[] = "SCT-013+ZMPT101B";

static const uint32_t FREQ_REDE_HZ = 60;
static const uint32_t CICLOS_RAJADA = 10;                                          // 166,7 ms a 60 Hz
static const int64_t DURACAO_RAJADA_US = 1000000LL * CICLOS_RAJADA / FREQ_REDE_HZ;
static const uint32_t PERIODO_RAJADA_MS = 1000;                                    // ~17% do nucleo 0

// Tarefa no nucleo 0: o loop() e a tarefa do botao ficam no nucleo 1 e nao sao afetados.
static const uint32_t PILHA_TAREFA = 3072;          // bytes; conferir com uxTaskGetStackHighWaterMark
static const UBaseType_t PRIORIDADE_TAREFA = 1;
static const BaseType_t NUCLEO_TAREFA = 0;

static const uint8_t MASCARA_FALHA_ENERGIA[] = {
  LED_R | LED_Z,   // 0: corrente acima de CORRENTE_MAX_A ou tensao acima de TENSAO_MAX_V
  LED_R,           // 1: sinal de corrente ou tensao fora da faixa do ADC, bias fora ou sem rajadas
};

SensorEnergia::SensorEnergia(uint8_t pinoCorrente_, uint8_t pinoTensao_)
    : Sensor(SENSOR_ID, "energia", "/telemetria_energia.csv", "energia_acumulada",
             sizeof(MASCARA_FALHA_ENERGIA), MASCARA_FALHA_ENERGIA),
      pinoCorrente(pinoCorrente_), pinoTensao(pinoTensao_) {}

void SensorEnergia::tarefa(void* arg) {
  static_cast<SensorEnergia*>(arg)->executaTarefa();
}

// Amostra uma rajada de ciclos inteiros da rede, alternando corrente e tensao, e entrega o
// resumo (variancias, covariancia e medias) para a janela.
// Inscrita no watchdog de tarefas e alimentada a cada rajada (1 s): se a tarefa parar, o
// ESP32 reinicia.
void SensorEnergia::executaTarefa() {
  esp_task_wdt_add(NULL);
  TickType_t ultimo = xTaskGetTickCount();
  for (;;) {
    esp_task_wdt_reset();
    RajadaEnergia rajada;
    int64_t inicio = esp_timer_get_time();
    while (esp_timer_get_time() - inicio < DURACAO_RAJADA_US) {
      // O ADC1 tambem e lido pelo botao e pelo vazamento: trava so o par, para nao segurar
      // as outras tarefas durante a rajada inteira (adc_compartilhado.h). ADC ocupado alem do
      // prazo: o par e perdido; sem nenhum par na rajada, ela nao entra na janela.
      if (!travaAdc()) continue;
      uint16_t i = analogReadMilliVolts(pinoCorrente);
      uint16_t v = analogReadMilliVolts(pinoTensao);
      liberaAdc();
      rajada.soma(i, v);
    }
    if (rajada.n > 0) {
      ResumoRajada r = CalculoEnergia::resumeRajada(rajada);   // contas fora da trava
      portENTER_CRITICAL(&trava);
      janela.acrescenta(r);
      portEXIT_CRITICAL(&trava);
    }
    vTaskDelayUntil(&ultimo, pdMS_TO_TICKS(PERIODO_RAJADA_MS));
  }
}

// Configura os pinos e o ADC e cria a tarefa de amostragem.
void SensorEnergia::inicia() {
  configuraPinoAdc(pinoCorrente);   // atenuacao, canal e calibracao antes da tarefa
  configuraPinoAdc(pinoTensao);
  BaseType_t ok = xTaskCreatePinnedToCore(tarefa, nome, PILHA_TAREFA, this,
                                          PRIORIDADE_TAREFA, NULL, NUCLEO_TAREFA);
  if (ok != pdPASS) Serial.println("!!! Falha ao criar a tarefa do sensor de energia");
}

// Le e zera a janela; as contas e as falhas sao feitas em CalculoEnergia.
void SensorEnergia::captura(uint32_t decorridoMs, bool janelaAtrasada) {
  portENTER_CRITICAL(&trava);
  JanelaEnergia j = janela;
  janela = JanelaEnergia();
  portEXIT_CRITICAL(&trava);

  calculo.captura(j, decorridoMs, janelaAtrasada);

  bool falhaSinalI = calculo.falhaSinalCorrente();
  bool falhaSinalV = calculo.falhaSinalTensao();
  if (falhaSinalI != falhaSinalIAntes) {   // aviso so na mudanca de estado
    Serial.println(falhaSinalI ? "Corrente: sinal fora da faixa do ADC ou bias fora do esperado"
                               : "Corrente: sinal de volta a faixa");
    falhaSinalIAntes = falhaSinalI;
  }
  if (falhaSinalV != falhaSinalVAntes) {
    Serial.println(falhaSinalV ? "Tensao: sinal fora da faixa do ADC ou bias fora do esperado"
                               : "Tensao: sinal de volta a faixa");
    falhaSinalVAntes = falhaSinalV;
  }
}

#endif
