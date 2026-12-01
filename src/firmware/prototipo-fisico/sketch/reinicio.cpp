#include <Arduino.h>
#include <esp_attr.h>
#include <esp_system.h>
#include <esp_heap_caps.h>
#include "reinicio.h"

// Reinicios seguidos por watchdog ou panic para entrar em modo degradado (decisao da equipe).
static const uint8_t REINICIOS_DEGRADADO = 3;
// Periodos sem reiniciar para considerar o dispositivo estavel e zerar o contador (100 s).
static const uint32_t CICLOS_ZERA_REINICIOS = 10;

// Heap minimo antes do reinicio controlado. VALORES PROVISORIOS: medir na bancada
// ESP.getFreeHeap() e ESP.getMinFreeHeap() em execucao longa e ajustar.
static const uint32_t HEAP_MIN_LIVRE = 20000;        // bytes livres no total
static const uint32_t HEAP_MIN_MAIOR_BLOCO = 8192;   // maior bloco contiguo (fragmentacao)

static const uint32_t MAGICO = 0x52454943;   // marca de conteudo valido na memoria RTC

// Memoria RTC nao inicializada: 8 bytes, nao e flash.
static RTC_NOINIT_ATTR uint32_t rtcMagico;
static RTC_NOINIT_ATTR uint32_t rtcSeguidos;

static esp_reset_reason_t motivo = ESP_RST_UNKNOWN;
static bool degradado = false;
static bool zerado = false;

static bool motivoTravamento(esp_reset_reason_t m) {
  return m == ESP_RST_TASK_WDT || m == ESP_RST_INT_WDT || m == ESP_RST_WDT || m == ESP_RST_PANIC;
}

void iniciaReinicio() {
  motivo = esp_reset_reason();
  if (rtcMagico != MAGICO || motivo == ESP_RST_POWERON) {
    rtcMagico = MAGICO;
    rtcSeguidos = 0;
  }
  // So travamentos contam. EN, desligamento, brownout e reinicio por software zeram.
  if (motivoTravamento(motivo)) {
    if (rtcSeguidos < 0xFF) rtcSeguidos++;
  } else {
    rtcSeguidos = 0;
  }
  degradado = rtcSeguidos >= REINICIOS_DEGRADADO;
}

uint8_t codigoReinicio() { return (uint8_t)motivo; }

const char* motivoReinicio() {
  switch (motivo) {
    case ESP_RST_POWERON:   return "energia ligada";
    case ESP_RST_EXT:       return "pino EN/RESET";
    case ESP_RST_SW:        return "reinicio por software";
    case ESP_RST_PANIC:     return "falha do programa (panic)";
    case ESP_RST_INT_WDT:   return "WATCHDOG de interrupcao";
    case ESP_RST_TASK_WDT:  return "WATCHDOG de tarefa";
    case ESP_RST_WDT:       return "WATCHDOG";
    case ESP_RST_BROWNOUT:  return "queda de tensao (brownout)";
    case ESP_RST_DEEPSLEEP: return "saida do deep sleep";
    default:                return "desconhecido";
  }
}

uint8_t reiniciosSeguidos() {
  return (uint8_t)rtcSeguidos;
}

bool modoDegradado() {
  return degradado;
}

void periodoConcluido(uint32_t periodosBoot) {
  if (zerado || periodosBoot < CICLOS_ZERA_REINICIOS) return;
  rtcSeguidos = 0;
  zerado = true;
}

void verificaHeap() {
  uint32_t livre = ESP.getFreeHeap();
  uint32_t bloco = heap_caps_get_largest_free_block(MALLOC_CAP_8BIT);
  if (livre >= HEAP_MIN_LIVRE && bloco >= HEAP_MIN_MAIOR_BLOCO) return;
  Serial.print("!!! Heap baixo (livre=");
  Serial.print(livre);
  Serial.print(" maior_bloco=");
  Serial.print(bloco);
  Serial.println("), reiniciando");
  Serial.flush();
  esp_restart();
}
