#pragma once
#include <stdint.h>
#include <Adafruit_AHTX0.h>
#include "sensor.h"
#include "calculo_ambiente.h"

// Sensor ambiental AHT10 no I2C (so e compilado quando o perfil usa o ambiente):
// grava temperatura e umidade relativa. As regras ficam em CalculoAmbiente.
class SensorAmbiente : public Sensor {
 public:
  static constexpr uint8_t ENDERECO_PADRAO = 0x38;   // AHT10 (0x39 com o pino de endereco no VCC)

  explicit SensorAmbiente(uint8_t endereco = ENDERECO_PADRAO);

  void inicia() override;
  void captura(uint32_t decorridoMs, bool janelaAtrasada) override;
  void fecha(Leitura& r) const override { calculo.fecha(r); }
  // restaura: sem total acumulado (temperatura e umidade sao lidas de novo a cada periodo).
  bool falhaAtiva(uint8_t i) const override { return calculo.falhaAtiva(i); }

 private:
  bool conecta();
  bool responde();

  const uint8_t endereco;
  Adafruit_AHTX0 aht;
  bool conectado = false;          // begin() ja teve sucesso
  bool falhaSensorAntes = false;   // aviso na serial so na mudanca
  CalculoAmbiente calculo;
};
