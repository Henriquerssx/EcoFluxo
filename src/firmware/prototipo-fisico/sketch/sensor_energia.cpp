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
// ciclos inteiros da rede. Por cobrir ciclos inteiros, a media de cada canal e o seu bias e:
//   variancia     = quadrado do valor RMS do sinal (mV^2)
//   covariancia   = media do produto instantaneo v x i sem o DC (mV^2) = potencia ativa
// No fim da janela, captura() junta as rajadas e converte para A, V e W. A energia do periodo
// e a potencia media x duracao da janela. O loop() nao espera a amostragem.
//
// As leituras dos dois canais sao alternadas, nao simultaneas: o atraso entre elas (uma
// conversao do ADC) e a defasagem propria do ZMPT101B nao sao compensados (ver pendencias).

// sensor_id (RF05): modelo do sensor, no padrao da tabela telemetry do banco.
static const char SENSOR_ID[] = "SCT-013+ZMPT101B";

// GPIO 39 (VN): ADC1, so entrada, sem pull interno e fora dos pinos de strapping. O jack sem o
// sensor deixa o pino flutuando (ver pendencias).
static const uint8_t PINO_CORRENTE = 39;
// GPIO 36 (VP): ADC1, so entrada, sem pull interno e fora dos pinos de strapping.
static const uint8_t PINO_TENSAO = 36;

static const float AMPERES_POR_VOLT = 30.0f;   // SCT-013 30A/1V: 30 A -> 1 V RMS
static const float FATOR_CALIBRACAO = 1.0f;    // PROVISORIO: ajustar com carga conhecida ou alicate amperimetro
static const float RUIDO_RMS_A = 0.0f;         // PROVISORIO: corrente lida sem carga, com o sensor no jack
static const float CORRENTE_MAX_A = 30.0f;     // capacidade nominal do sensor (RF06)

// Volts da rede por volt RMS no GPIO 36. Depende do trimpot e do divisor: PROVISORIO, calibrar
// com multimetro na tomada (novo = atual x tensao do multimetro / tensao exibida) e recalibrar
// sempre que o trimpot for mexido.
static const float VOLTS_REDE_POR_VOLT_PINO = 240.0f;
static const float RUIDO_RMS_V = 0.0f;         // PROVISORIO: tensao lida com o primario desligado
static const float TENSAO_MAX_V = 250.0f;      // PROVISORIO: acima disso o periodo e marcado como falha
// Inverte o sinal da potencia se o SCT-013 estiver abracando o condutor no sentido contrario
// (potencia ativa negativa com carga resistiva). PROVISORIO: conferir na bancada.
static const float SENTIDO_CORRENTE = 1.0f;

// Faixa em que a leitura calibrada do ADC do ESP32 e confiavel com atenuacao maxima
// (documentacao da Espressif, a confirmar para a placa usada). Amostra fora dela invalida
// o periodo, em vez de gravar um valor subestimado. Com o bias da corrente em ~1,34 V, o
// limite de cima e atingido a partir de cerca de 24 A RMS.
static const uint16_t ADC_MIN_MV = 150;
static const uint16_t ADC_MAX_MV = 2450;
// Bias da corrente esperado em ~1340 mV (divisor 10k/6k8 no 3V3: 3,3 x 6,8 / 16,8). Fora disto:
// divisor, capacitor ou jack com problema (VALORES PROVISORIOS).
static const uint16_t BIAS_I_MIN_MV = 1040;
static const uint16_t BIAS_I_MAX_MV = 1640;
// DC da tensao no GPIO 36: medido em ~1 V na bancada. Fora disto: modulo sem alimentacao,
// divisor ou fio com problema (VALORES PROVISORIOS, recentrar pelo DC da tela 3 do LCD).
static const uint16_t BIAS_V_MIN_MV = 700;
static const uint16_t BIAS_V_MAX_MV = 1600;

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
static double somaVarIJanela = 0;       // soma das variancias da corrente (mV^2)
static double somaVarVJanela = 0;       // soma das variancias da tensao (mV^2)
static double somaCovJanela = 0;        // soma das covariancias tensao x corrente (mV^2)
static uint32_t somaBiasIJanela = 0;    // soma das medias da corrente (mV)
static uint32_t somaBiasVJanela = 0;    // soma das medias da tensao (mV)
static uint16_t rajadasJanela = 0;
static bool foraIJanela = false;        // alguma amostra ou bias da corrente fora da faixa
static bool foraVJanela = false;        // alguma amostra ou bias da tensao fora da faixa
static uint16_t minVJanela = 0xFFFF;    // menor e maior amostra da tensao (ajuste do trimpot)
static uint16_t maxVJanela = 0;

// Capturado no fim de cada janela e usado em fecha().
static float correnteRms = 0.0f;
static float tensaoRms = 0.0f;
static float potenciaW = 0.0f;
static uint16_t biasIMv = 0;
static uint16_t biasVMv = 0;
static uint16_t minVMv = 0;
static uint16_t maxVMv = 0;
static bool semRajada = false;
static bool falhaSinalI = false;        // corrente: sinal fora da faixa do ADC ou bias fora
static bool falhaSinalV = false;        // tensao: sinal fora da faixa do ADC ou bias fora
static bool falhaAcimaI = false;        // corrente acima da capacidade do sensor
static bool falhaAcimaV = false;        // tensao acima de TENSAO_MAX_V
static bool falhaPeriodo = false;
static bool falhaSinalIAntes = false;
static bool falhaSinalVAntes = false;

// Energia ativa: so periodos sem falha entram no total (RN08, RP14).
static double energiaBootWh = 0;        // energia valida desde este boot
static uint32_t energiaBaseDecWh = 0;   // energia restaurada do cartao (decimos de Wh)

// Amostra uma rajada de ciclos inteiros da rede, alternando corrente e tensao, e entrega as
// variancias, a covariancia e as medias para a janela.
// Inscrita no watchdog de tarefas e alimentada a cada rajada (1 s): se a tarefa parar, o
// ESP32 reinicia.
static void tarefaEnergia(void*) {
  esp_task_wdt_add(NULL);
  TickType_t ultimo = xTaskGetTickCount();
  for (;;) {
    esp_task_wdt_reset();
    uint32_t n = 0;
    uint32_t somaI = 0, somaV = 0;
    uint64_t somaI2 = 0, somaV2 = 0, somaIV = 0;
    uint16_t minI = 0xFFFF, maxI = 0, minV = 0xFFFF, maxV = 0;
    int64_t inicio = esp_timer_get_time();
    while (esp_timer_get_time() - inicio < DURACAO_RAJADA_US) {
      // O ADC1 tambem e lido pelo botao e pelo vazamento: trava so o par, para nao segurar
      // as outras tarefas durante a rajada inteira (adc_compartilhado.h). ADC ocupado alem do
      // prazo: o par e perdido; sem nenhum par na rajada, ela nao entra na janela (semRajada).
      if (!travaAdc()) continue;
      uint16_t i = analogReadMilliVolts(PINO_CORRENTE);
      uint16_t v = analogReadMilliVolts(PINO_TENSAO);
      liberaAdc();
      somaI += i;
      somaV += v;
      somaI2 += (uint32_t)i * i;
      somaV2 += (uint32_t)v * v;
      somaIV += (uint32_t)i * v;
      if (i < minI) minI = i;
      if (i > maxI) maxI = i;
      if (v < minV) minV = v;
      if (v > maxV) maxV = v;
      n++;
    }
    if (n > 0) {
      double mI = (double)somaI / n;
      double mV = (double)somaV / n;
      double varI = (double)somaI2 / n - mI * mI;
      double varV = (double)somaV2 / n - mV * mV;
      double cov = (double)somaIV / n - mI * mV;
      if (varI < 0) varI = 0;
      if (varV < 0) varV = 0;
      bool foraI = minI < ADC_MIN_MV || maxI > ADC_MAX_MV ||
                   mI < BIAS_I_MIN_MV || mI > BIAS_I_MAX_MV;
      bool foraV = minV < ADC_MIN_MV || maxV > ADC_MAX_MV ||
                   mV < BIAS_V_MIN_MV || mV > BIAS_V_MAX_MV;
      portENTER_CRITICAL(&trava);
      somaVarIJanela += varI;
      somaVarVJanela += varV;
      somaCovJanela += cov;
      somaBiasIJanela += (uint32_t)(mI + 0.5);
      somaBiasVJanela += (uint32_t)(mV + 0.5);
      rajadasJanela++;
      if (foraI) foraIJanela = true;
      if (foraV) foraVJanela = true;
      if (minV < minVJanela) minVJanela = minV;
      if (maxV > maxVJanela) maxVJanela = maxV;
      portEXIT_CRITICAL(&trava);
    }
    vTaskDelayUntil(&ultimo, pdMS_TO_TICKS(PERIODO_RAJADA_MS));
  }
}

// Configura os pinos e o ADC e cria a tarefa de amostragem.
static void inicia() {
  configuraPinoAdc(PINO_CORRENTE);   // atenuacao, canal e calibracao antes da tarefa
  configuraPinoAdc(PINO_TENSAO);
  BaseType_t ok = xTaskCreatePinnedToCore(tarefaEnergia, "energia", PILHA_TAREFA, NULL,
                                          PRIORIDADE_TAREFA, NULL, NUCLEO_TAREFA);
  if (ok != pdPASS) Serial.println("!!! Falha ao criar a tarefa do sensor de energia");
}

// Valor RMS a partir da media das variancias (mV^2), com o ruido subtraido em quadratura.
static float rmsSemRuido(double mediaVar, float escala, float ruido) {
  float x = (float)sqrt(mediaVar) / 1000.0f * escala;
  float x2 = x * x - ruido * ruido;
  return x2 > 0.0f ? sqrtf(x2) : 0.0f;
}

// Junta as rajadas da janela, calcula corrente, tensao, potencia e energia e verifica as falhas.
static void captura(uint32_t decorridoMs, bool janelaAtrasada) {
  portENTER_CRITICAL(&trava);
  double somaVarI = somaVarIJanela;
  double somaVarV = somaVarVJanela;
  double somaCov = somaCovJanela;
  uint32_t somaBiasI = somaBiasIJanela;
  uint32_t somaBiasV = somaBiasVJanela;
  uint16_t n = rajadasJanela;
  bool foraI = foraIJanela;
  bool foraV = foraVJanela;
  uint16_t minV = minVJanela;
  uint16_t maxV = maxVJanela;
  somaVarIJanela = 0;
  somaVarVJanela = 0;
  somaCovJanela = 0;
  somaBiasIJanela = 0;
  somaBiasVJanela = 0;
  rajadasJanela = 0;
  foraIJanela = false;
  foraVJanela = false;
  minVJanela = 0xFFFF;
  maxVJanela = 0;
  portEXIT_CRITICAL(&trava);

  semRajada = (n == 0);
  if (semRajada) {
    correnteRms = 0.0f;
    tensaoRms = 0.0f;
    potenciaW = 0.0f;
    biasIMv = 0;
    biasVMv = 0;
    minVMv = 0;
    maxVMv = 0;
  } else {
    const float escalaI = AMPERES_POR_VOLT * FATOR_CALIBRACAO;
    correnteRms = rmsSemRuido(somaVarI / n, escalaI, RUIDO_RMS_A);
    tensaoRms = rmsSemRuido(somaVarV / n, VOLTS_REDE_POR_VOLT_PINO, RUIDO_RMS_V);
    // Covariancia em mV^2 -> V^2 no pino -> W na rede.
    potenciaW = (float)(somaCov / n) / 1.0e6f * escalaI * VOLTS_REDE_POR_VOLT_PINO * SENTIDO_CORRENTE;
    biasIMv = somaBiasI / n;
    biasVMv = somaBiasV / n;
    minVMv = minV;
    maxVMv = maxV;
  }

  // Falha (STATUS_SENSOR_FAULT): sinal de algum canal fora da faixa confiavel do ADC ou bias
  // fora do esperado, nenhuma rajada na janela, corrente ou tensao acima do limite ou janela
  // atrasada. Uma falha de qualquer canal invalida as quatro medicoes do periodo.
  falhaSinalI = foraI || semRajada;
  falhaSinalV = foraV || semRajada;
  falhaAcimaI = correnteRms > CORRENTE_MAX_A;
  falhaAcimaV = tensaoRms > TENSAO_MAX_V;
  falhaPeriodo = janelaAtrasada || falhaSinalI || falhaSinalV || falhaAcimaI || falhaAcimaV;

  // Energia do periodo: potencia media x duracao da janela. Potencia negativa (SCT-013 no
  // sentido contrario) nao desconta energia.
  if (!falhaPeriodo && potenciaW > 0.0f) {
    energiaBootWh += (double)potenciaW * decorridoMs / 3600000.0;
  }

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

// Monta as medicoes do periodo e as telas do LCD.
static void fecha(Leitura& r) {
  uint32_t totalDecWh = energiaBaseDecWh + (uint32_t)(energiaBootWh * 10.0);
  float energiaWh = totalDecWh / 10.0f;

  r.falha = falhaPeriodo;
  r.n = 4;
  r.med[0] = {"corrente_rms", "A", correnteRms, 2, 0};
  r.med[1] = {"tensao_rms", "V", tensaoRms, 1, 0};
  r.med[2] = {"potencia_ativa", "W", potenciaW, 1, 0};
  // Ultima medicao e tipoRestauro: a coluna "pulsos" carrega a energia em decimos de Wh.
  r.med[3] = {"energia_acumulada", "Wh", energiaWh, 1, totalDecWh};

  // Telas (padrao em sensor.h; pior caso de cada linha nos comentarios, sempre <= 16 colunas):
  //   1 "Potencia     1/4" / "7500.0 W"          3 "Energia      3/4" / "999999.9 Wh"
  //   2 "Tensao/Corr  2/4" / "250.0 V 30.00 A"   4 "DC 4095/4095 4/4" / "Pico 4095-4095mV"
  // A tela 4 e de ajuste (DC dos dois canais e excursao da tensao, para o trimpot): abreviacoes
  // na legenda da bancada. A energia ganhou tela propria porque cresce sem limite.
  r.nTelas = 4;
  char tmp[TAM_TEXTO_LCD];
  bool fI = falhaSinalI || falhaAcimaI;
  bool fV = falhaSinalV || falhaAcimaV;
  textoComContador(r.tela[0][0], "Potencia", LARGURA_CONTADOR_L1, 1, 4);
  if (falhaPeriodo) snprintf(r.tela[0][1], TAM_TEXTO_LCD, "SEM LEITURA");
  else snprintf(r.tela[0][1], TAM_TEXTO_LCD, "%.1f W", potenciaW);

  textoComContador(r.tela[1][0], "Tensao/Corr", LARGURA_CONTADOR_L1, 2, 4);
  // A falha de cada canal vem antes de "SEM LEITURA": falhaPeriodo tambem inclui fI e fV, entao
  // testa-la primeiro esconderia qual canal falhou. "SEM LEITURA" fica para a janela atrasada.
  if (fI && fV) snprintf(r.tela[1][1], TAM_TEXTO_LCD, "FALHA TENS+CORR");
  else if (fV) snprintf(r.tela[1][1], TAM_TEXTO_LCD, "FALHA TENSAO");
  else if (fI) snprintf(r.tela[1][1], TAM_TEXTO_LCD, "FALHA CORRENTE");
  else if (falhaPeriodo) snprintf(r.tela[1][1], TAM_TEXTO_LCD, "SEM LEITURA");
  else snprintf(r.tela[1][1], TAM_TEXTO_LCD, correnteRms < 9.995f ? "%.1f V %.2f A" : "%.1f V %.1f A", tensaoRms, correnteRms);

  textoComContador(r.tela[2][0], "Energia", LARGURA_CONTADOR_L1, 3, 4);
  snprintf(r.tela[2][1], TAM_TEXTO_LCD, "%.1f Wh", energiaWh);

  if (semRajada) {
    textoComContador(r.tela[3][0], "DC --/--", LARGURA_CONTADOR_L1, 4, 4);
    snprintf(r.tela[3][1], TAM_TEXTO_LCD, "Pico --");
  } else {
    snprintf(tmp, sizeof(tmp), "DC %u/%u", biasIMv, biasVMv);
    textoComContador(r.tela[3][0], tmp, LARGURA_CONTADOR_L1, 4, 4);
    // Menor e maior amostra da tensao, em mV (ADC de no maximo 4 digitos).
    snprintf(r.tela[3][1], TAM_TEXTO_LCD, "Pico %u-%umV", minVMv, maxVMv);
  }
}

// Recebe do cartao a energia acumulada (decimos de Wh) gravada antes do reinicio.
static void restaura(uint32_t decWh) {
  energiaBaseDecWh = decWh;
}

// Informa se a falha i esta ativa (0: acima da capacidade; 1: sinal fora da faixa).
static bool falhaAtiva(uint8_t i) {
  if (i == 0) return falhaAcimaI || falhaAcimaV;
  if (i == 1) return falhaSinalI || falhaSinalV;
  return false;
}

static const uint8_t MASCARA_FALHA_ENERGIA[] = {
  LED_R | LED_Z,   // 0: corrente acima de CORRENTE_MAX_A ou tensao acima de TENSAO_MAX_V
  LED_R,           // 1: sinal de corrente ou tensao fora da faixa do ADC, bias fora ou sem rajadas
};

const Sensor sensorEnergia = {
  SENSOR_ID,
  "energia",
  "/telemetria_energia.csv",
  "energia_acumulada",
  sizeof(MASCARA_FALHA_ENERGIA),
  MASCARA_FALHA_ENERGIA,
  inicia,
  captura,
  fecha,
  restaura,
  falhaAtiva,
};

#endif
