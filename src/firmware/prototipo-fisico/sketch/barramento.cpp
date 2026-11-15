#include <Arduino.h>
#include "config.h"

#if USA_WIRE1

#include <Wire.h>
#include "barramento.h"

// Mutex em memoria estatica: nao usa o heap.
static StaticSemaphore_t memoriaTrava;
static SemaphoreHandle_t trava = NULL;

void iniciaWire1() {
  trava = xSemaphoreCreateMutexStatic(&memoriaTrava);
  Wire1.begin(PINO_SDA_WIRE1, PINO_SCL_WIRE1);
}

bool travaWire1(uint32_t esperaMs) {
  return trava != NULL && xSemaphoreTake(trava, pdMS_TO_TICKS(esperaMs)) == pdTRUE;
}

void liberaWire1() {
  xSemaphoreGive(trava);
}

#endif
