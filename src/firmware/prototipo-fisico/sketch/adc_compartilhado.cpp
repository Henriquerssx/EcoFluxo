#include <Arduino.h>
#include "adc_compartilhado.h"

// Mutex em memoria estatica: nao usa o heap. Criado na primeira configuracao de pino, que
// acontece no setup(), antes de qualquer tarefa que use o ADC existir.
static StaticSemaphore_t memoriaTrava;
static SemaphoreHandle_t trava = NULL;

bool travaAdc(uint32_t esperaMs) {
  if (trava == NULL) trava = xSemaphoreCreateMutexStatic(&memoriaTrava);
  return xSemaphoreTake(trava, pdMS_TO_TICKS(esperaMs)) == pdTRUE;
}

void liberaAdc() {
  xSemaphoreGive(trava);
}

void configuraPinoAdc(uint8_t pino) {
  // No setup() ninguem mais usa o ADC: se a trava nao vier, configura assim mesmo.
  bool travou = travaAdc();
  pinMode(pino, INPUT);
  analogSetPinAttenuation(pino, ADC_11db);
  analogReadMilliVolts(pino);
  if (travou) liberaAdc();
}

bool leAdcMv(uint8_t pino, uint16_t* mv) {
  if (!travaAdc()) return false;
  *mv = analogReadMilliVolts(pino);
  liberaAdc();
  return true;
}
