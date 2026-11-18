#include <Arduino.h>
#include <time.h>
#include "config.h"
#include "hora.h"

// Antes disso o relogio nao foi sincronizado (epoch ~ 14/11/2023, valor provisorio).
const time_t HORA_MINIMA_VALIDA = 1700000000;

static bool avisouSincronia = false;

// Define o fuso BRT (UTC-3) usado nos timestamps.
void iniciaHora() {
  setenv("TZ", FUSO_BRT, 1);   // BRT (UTC-3), RF10
  tzset();
}

// Preenche o timestamp do ciclo, ou deixa vazio se o relogio nao for valido.
void montaTimestamp(Ciclo& c) {
  time_t t = time(nullptr);
  c.horaValida = (t >= HORA_MINIMA_VALIDA);
  c.timestamp[0] = 0;
  if (c.horaValida) {
    struct tm info;
    localtime_r(&t, &info);
    strftime(c.timestamp, sizeof(c.timestamp), "%Y-%m-%dT%H:%M:%S-03:00", &info);
    if (!avisouSincronia) {
      avisouSincronia = true;
      Serial.print("Hora sincronizada (NTP): ");
      Serial.println(c.timestamp);
    }
  }
}
