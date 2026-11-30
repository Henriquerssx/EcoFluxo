#include <Arduino.h>
#include <time.h>
#include <esp_timer.h>
#include "config.h"
#include "hora.h"

// Antes disso o relogio nao foi sincronizado (epoch ~ 14/11/2023, valor provisorio).
const time_t HORA_MINIMA_VALIDA = 1700000000;

static bool avisouSincronia = false;

uint32_t uptimeSegundos() {
  return (uint32_t)(esp_timer_get_time() / 1000000ULL);
}

// Define o fuso BRT (UTC-3) usado nos timestamps.
void iniciaHora() {
  setenv("TZ", FUSO_BRT, 1);   // BRT (UTC-3), RF10
  tzset();
}

static void formata(time_t t, char* destino, size_t tamanho) {
  struct tm info;
  localtime_r(&t, &info);
  strftime(destino, tamanho, "%Y-%m-%dT%H:%M:%S-03:00", &info);
}

bool horaDoUptime(uint32_t uptimeS, char* destino, size_t tamanho) {
  time_t agora = time(nullptr);
  uint32_t upAgora = uptimeSegundos();
  if (agora < HORA_MINIMA_VALIDA || uptimeS > upAgora) return false;
  formata(agora - (time_t)(upAgora - uptimeS), destino, tamanho);
  return true;
}

// Preenche o timestamp do ciclo, ou deixa vazio se o relogio nao for valido.
void montaTimestamp(Ciclo& c) {
  time_t t = time(nullptr);
  c.horaValida = (t >= HORA_MINIMA_VALIDA);
  c.timestamp[0] = 0;
  if (c.horaValida) {
    formata(t, c.timestamp, sizeof(c.timestamp));
    if (!avisouSincronia) {
      avisouSincronia = true;
      Serial.print("Hora sincronizada (NTP): ");
      Serial.println(c.timestamp);
    }
  }
}
