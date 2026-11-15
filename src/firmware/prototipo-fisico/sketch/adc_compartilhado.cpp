#include <Arduino.h>
#include "adc_compartilhado.h"

// Mutex em memoria estatica: nao usa o heap. Criado na primeira configuracao de pino, que
// acontece no setup(), antes de qualquer tarefa que use o ADC existir.
static StaticSemaphore_t memoriaTrava;
static SemaphoreHandle_t trava = NULL;

void travaAdc() {
  if (trava == NULL) trava = xSemaphoreCreateMutexStatic(&memoriaTrava);
  xSemaphoreTake(trava, portMAX_DELAY);
}

void liberaAdc() {
  xSemaphoreGive(trava);
}

void configuraPinoAdc(uint8_t pino) {
  travaAdc();
  pinMode(pino, INPUT);
  analogSetPinAttenuation(pino, ADC_11db);
  analogReadMilliVolts(pino);
  liberaAdc();
}

uint16_t leAdcMv(uint8_t pino) {
  travaAdc();
  uint16_t mv = analogReadMilliVolts(pino);
  liberaAdc();
  return mv;
}
