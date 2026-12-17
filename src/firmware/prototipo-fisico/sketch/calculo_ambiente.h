#pragma once
#include <stdint.h>
#include "sensor.h"

// Regras do sensor ambiental AHT10, sem Arduino.h (testes/testes_sensores.cpp): faixa de
// operacao, ultimos valores validos e tela do LCD. O acesso ao I2C fica em sensor_ambiente.cpp.
class CalculoAmbiente {
 public:
  // Faixas de operacao do AHT10. Fora delas a leitura e tratada como falha.
  static constexpr float TEMP_MIN_C = -40.0f;
  static constexpr float TEMP_MAX_C = 85.0f;
  static constexpr float UMID_MIN = 0.0f;
  static constexpr float UMID_MAX = 100.0f;

  // lida: o sensor respondeu no I2C e entregou a leitura (sem ela, t e u sao ignorados).
  void captura(bool lida, float t, float u, bool janelaAtrasada);
  void fecha(Leitura& r) const;
  // Falha 0: sem resposta no I2C ou leitura fora da faixa.
  bool falhaAtiva(uint8_t i) const { return i == 0 && falhaSensor; }
  bool falhaDoSensor() const { return falhaSensor; }

 private:
  // Capturado no fim de cada janela e usado em fecha(). Em falha, ficam os ultimos valores validos.
  float temp = 0.0f;
  float umidade = 0.0f;
  bool falhaSensor = false;
  bool falhaPeriodo = false;
};
