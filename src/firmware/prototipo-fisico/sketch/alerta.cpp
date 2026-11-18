#include <Arduino.h>
#include <string.h>
#include "config.h"
#include "sensores.h"
#include "alerta.h"

static bool porComando = false;
static bool porLimiar = false;

void alertaPorComando(bool ligado) { porComando = ligado; }

void avaliaLimiarTemperatura(const Leitura* leituras) {
  bool acima = false;
  for (uint8_t i = 0; i < NUM_SENSORES; i++) {
    if (leituras[i].falha) continue;   // falha do sensor nao e anomalia de operacao (RF06)
    for (uint8_t j = 0; j < leituras[i].n; j++) {
      const Medicao& m = leituras[i].med[j];
      if (strcmp(m.tipo, "temperatura_ambiente") == 0 && m.valor >= LIMIAR_TEMPERATURA_ALERTA_C) {
        acima = true;
      }
    }
  }
  if (acima != porLimiar) {
    Serial.print(acima ? "Alerta local: temperatura no limiar ou acima de "
                       : "Alerta local encerrado: temperatura abaixo de ");
    Serial.print(LIMIAR_TEMPERATURA_ALERTA_C, 1);
    Serial.println(" C");
  }
  porLimiar = acima;
}

bool alertaLigado() { return porComando || porLimiar; }
