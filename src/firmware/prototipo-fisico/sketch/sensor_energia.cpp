#include <Arduino.h>
#include "config.h"

#if USA_ENERGIA

#include <math.h>
#include <esp_timer.h>
#include "sensor_energia.h"
#include "saidas.h"

// Sensor de corrente nao invasivo SCT-013 30A/1V (saida em tensao, burden interno).
// Por enquanto mede so a corrente RMS. Potencia e energia (kWh) ficam para quando houver o
// sensor de tensao.
//
// Circuito (jack P2 de 3 pinos):
//
//   3V3 --[10k]--+--[6k8]-- GND
//                |    (10 uF em paralelo com o 6k8 ligado ao GND)
//          manga do jack (bias, ~1,34 V)
//
//   ponta (tip) do jack ------------------------------- GPIO 14
//
// O sensor entrega 1 V RMS a 30 A (33,3 mV RMS por ampere), centrado no bias. No pino:
//   V = bias +/- (raiz(2) x I_rms / 30)
//
// Medicao: uma tarefa do FreeRTOS no nucleo 0 faz, a cada PERIODO_RAJADA_MS, uma rajada de
// leituras do ADC durante CICLOS_RAJADA ciclos inteiros da rede. A media da rajada e o bias
// (exata por cobrir ciclos inteiros, e acompanha a deriva do divisor) e a variancia e o
// quadrado da tensao RMS do sensor. No fim da janela, captura() junta as rajadas:
//   I_rms = raiz(media das variancias) x AMPERES_POR_VOLT x FATOR_CALIBRACAO
// e subtrai o ruido do ADC em quadratura (RUIDO_RMS_A). O loop() nao espera a amostragem.

// PENDENTE: identificador ainda nao definido pela equipe.
static const char SENSOR_ID[] = "SENSOR_PENDENTE";

// GPIO 14: ADC2 (independente do ADC1, usado pelo botao e pelo vazamento). Sem Wi-Fi, o ADC2
// fica livre. Pino em INPUT, sem pull interno: o jack sem o sensor deixa o pino flutuando
// (ver pendencias).
static const uint8_t PINO_SENSOR = 14;

static const float AMPERES_POR_VOLT = 30.0f;   // SCT-013 30A/1V: 30 A -> 1 V RMS
static const float FATOR_CALIBRACAO = 1.0f;    // PROVISORIO: ajustar com carga conhecida ou alicate amperimetro
static const float RUIDO_RMS_A = 0.0f;         // PROVISORIO: corrente lida sem carga, com o sensor no jack
static const float CORRENTE_MAX_A = 30.0f;     // capacidade nominal do sensor (RF06)

// Faixa em que a leitura calibrada do ADC do ESP32 e confiavel com atenuacao maxima
// (documentacao da Espressif, a confirmar para a placa usada). Amostra fora dela invalida
// o periodo, em vez de gravar uma corrente subestimada. Com o bias em ~1,34 V (perto do meio
// dessa faixa), o limite de cima e atingido a partir de cerca de 24 A RMS.
static const uint16_t ADC_MIN_MV = 150;
static const uint16_t ADC_MAX_MV = 2450;
// Bias esperado de ~1340 mV (divisor 10k/6k8 no 3V3: 3,3 x 6,8 / 16,8). Fora disto: divisor, capacitor ou
// jack com problema (VALORES PROVISORIOS).
static const uint16_t BIAS_MIN_MV = 1040;
static const uint16_t BIAS_MAX_MV = 1640;

static const uint32_t FREQ_REDE_HZ = 60;
static const uint32_t CICLOS_RAJADA = 10;                                          // 166,7 ms a 60 Hz
static const int64_t DURACAO_RAJADA_US = 1000000LL * CICLOS_RAJADA / FREQ_REDE_HZ;
static const uint32_t PERIODO_RAJADA_MS = 1000;                                    // ~17% do nucleo 0

// Tarefa no nucleo 0: o loop() e a tarefa do botao ficam no nucleo 1 e nao sao afetados.
static const uint32_t PILHA_TAREFA = 3072;          // bytes; conferir com uxTaskGetStackHighWaterMark
static const UBaseType_t PRIORIDADE_TAREFA = 1;
static const BaseType_t NUCLEO_TAREFA = 0;

// Acumulado da janela: a tarefa soma, captura() le e zera. Protegido pela trava (dois nucleos).
static portMUX_TYPE trava = portMUX_INITIALIZER_UNLOCKED;
static double somaVarJanela = 0;        // soma das variancias das rajadas (mV^2)
static uint32_t somaBiasJanela = 0;     // soma das medias das rajadas (mV)
static uint16_t rajadasJanela = 0;
static bool foraFaixaJanela = false;    // alguma amostra ou bias fora da faixa

// Capturado no fim de cada janela e usado em fecha().
static float correnteRms = 0.0f;
static uint16_t biasMv = 0;
static bool semRajada = false;
static bool falhaSinal = false;         // sinal fora da faixa do ADC, bias fora ou sem rajadas
static bool falhaAcima = false;         // corrente acima da capacidade do sensor
static bool falhaPeriodo = false;
static bool falhaSinalAntes = false;

// Amostra uma rajada de ciclos inteiros da rede e entrega a variancia e a media para a janela.
static void tarefaCorrente(void*) {
  TickType_t ultimo = xTaskGetTickCount();
  for (;;) {
    uint32_t n = 0;
    uint32_t soma = 0;
    uint64_t somaQ = 0;
    uint16_t minMv = 0xFFFF;
    uint16_t maxMv = 0;
    int64_t inicio = esp_timer_get_time();
    while (esp_timer_get_time() - inicio < DURACAO_RAJADA_US) {
      uint16_t mv = analogReadMilliVolts(PINO_SENSOR);
      soma += mv;
      somaQ += (uint32_t)mv * mv;
      if (mv < minMv) minMv = mv;
      if (mv > maxMv) maxMv = mv;
      n++;
    }
    if (n > 0) {
      double media = (double)soma / n;
      double var = (double)somaQ / n - media * media;
      if (var < 0) var = 0;
      bool fora = minMv < ADC_MIN_MV || maxMv > ADC_MAX_MV ||
                  media < BIAS_MIN_MV || media > BIAS_MAX_MV;
      portENTER_CRITICAL(&trava);
      somaVarJanela += var;
      somaBiasJanela += (uint32_t)(media + 0.5);
      rajadasJanela++;
      if (fora) foraFaixaJanela = true;
      portEXIT_CRITICAL(&trava);
    }
    vTaskDelayUntil(&ultimo, pdMS_TO_TICKS(PERIODO_RAJADA_MS));
  }
}

// Configura o pino e o ADC e cria a tarefa de amostragem.
static void inicia() {
  pinMode(PINO_SENSOR, INPUT);
  analogSetPinAttenuation(PINO_SENSOR, ADC_11db);   // faixa de leitura ate ~3,1 V
  analogReadMilliVolts(PINO_SENSOR);   // configura o canal e a calibracao antes da tarefa
  BaseType_t ok = xTaskCreatePinnedToCore(tarefaCorrente, "corrente", PILHA_TAREFA, NULL,
                                          PRIORIDADE_TAREFA, NULL, NUCLEO_TAREFA);
  if (ok != pdPASS) Serial.println("!!! Falha ao criar a tarefa do sensor de corrente");
}

// Junta as rajadas da janela, calcula a corrente RMS e verifica as falhas.
static void captura(uint32_t decorridoMs, bool janelaAtrasada) {
  (void)decorridoMs;
  portENTER_CRITICAL(&trava);
  double somaVar = somaVarJanela;
  uint32_t somaBias = somaBiasJanela;
  uint16_t n = rajadasJanela;
  bool fora = foraFaixaJanela;
  somaVarJanela = 0;
  somaBiasJanela = 0;
  rajadasJanela = 0;
  foraFaixaJanela = false;
  portEXIT_CRITICAL(&trava);

  semRajada = (n == 0);
  if (semRajada) {
    correnteRms = 0.0f;
    biasMv = 0;
  } else {
    float vRms = (float)sqrt(somaVar / n) / 1000.0f;                 // V RMS do sensor
    float i = vRms * AMPERES_POR_VOLT * FATOR_CALIBRACAO;
    float i2 = i * i - RUIDO_RMS_A * RUIDO_RMS_A;                    // ruido em quadratura
    correnteRms = i2 > 0.0f ? sqrtf(i2) : 0.0f;
    biasMv = somaBias / n;
  }

  // Falha (STATUS_SENSOR_FAULT): sinal fora da faixa confiavel do ADC, bias fora do esperado,
  // nenhuma rajada na janela, corrente acima da capacidade do sensor ou janela atrasada.
  falhaSinal = fora || semRajada;
  falhaAcima = correnteRms > CORRENTE_MAX_A;
  falhaPeriodo = janelaAtrasada || falhaSinal || falhaAcima;

  if (falhaSinal != falhaSinalAntes) {   // aviso so na mudanca de estado
    Serial.println(falhaSinal ? "Corrente: sinal fora da faixa do ADC ou bias fora do esperado"
                              : "Corrente: sinal de volta a faixa");
    falhaSinalAntes = falhaSinal;
  }
}

// Monta a medicao do periodo e a tela do LCD.
static void fecha(Leitura& r) {
  r.falha = falhaPeriodo;
  r.n = 1;
  // Unica medicao do periodo: e tambem o tipoRestauro (so recupera amostra e boot_id).
  r.med[0] = {"corrente_rms", "A", correnteRms, 2, 0};

  // Uma tela: corrente e estado na linha 1, bias medido na linha 2 (diagnostico do divisor).
  r.nTelas = 1;
  if (falhaPeriodo) {
    snprintf(r.tela[0][0], TAM_TEXTO_LCD, "SEM LEITURA");
  } else {
    snprintf(r.tela[0][0], TAM_TEXTO_LCD, "I:%.2fA NORMAL", correnteRms);
  }
  if (semRajada) {
    snprintf(r.tela[0][1], TAM_TEXTO_LCD, "DC:--");
  } else {
    snprintf(r.tela[0][1], TAM_TEXTO_LCD, "DC:%umV", biasMv);   // cabe com " SD!"
  }
}

// Nao ha total acumulado: a corrente e medida de novo a cada periodo.
static void restaura(uint32_t) {}

// Informa se a falha i esta ativa (0: acima de 30 A; 1: sinal fora da faixa).
static bool falhaAtiva(uint8_t i) {
  if (i == 0) return falhaAcima;
  if (i == 1) return falhaSinal;
  return false;
}

static const uint8_t MASCARA_FALHA_ENERGIA[] = {
  LED_R | LED_Z,   // 0: corrente acima de CORRENTE_MAX_A
  LED_R,           // 1: sinal fora da faixa do ADC, bias fora do esperado ou sem rajadas
};

const Sensor sensorEnergia = {
  SENSOR_ID,
  "corrente",
  "/telemetria_energia.csv",
  "corrente_rms",
  sizeof(MASCARA_FALHA_ENERGIA),
  MASCARA_FALHA_ENERGIA,
  inicia,
  captura,
  fecha,
  restaura,
  falhaAtiva,
};

#endif
