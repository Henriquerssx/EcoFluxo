#pragma once
#include <stdint.h>
#include "sensor.h"
#include "calculo_vazamento.h"

// Sensor de vazamento (modulo de nivel de agua e chuva, saida analogica).
// So e compilado quando o perfil usa o vazamento. Le o ADC; as regras ficam em CalculoVazamento.
class SensorVazamento : public Sensor {
 public:
  // GPIO 34: so entrada, ADC1, sem pull-up/pull-down interno. O modulo e alimentado em 3,3 V e
  // o sinal (S) vai direto ao pino, sem divisor de tensao: os valores sao medidos no pino.
  static constexpr uint8_t PINO_PADRAO = 34;
  static constexpr uint8_t LEITURAS_MEDIA = 8;   // leituras do ADC por periodo, para suavizar ruido

  explicit SensorVazamento(uint8_t pino = PINO_PADRAO);

  void inicia() override;
  void captura(uint32_t decorridoMs, bool janelaAtrasada) override;
  void fecha(Leitura& r) const override { calculo.fecha(r); }
  // restaura: sem total acumulado (o estado seco ou molhado e lido de novo a cada periodo).
  bool falhaAtiva(uint8_t i) const override { return calculo.falhaAtiva(i); }

 private:
  const uint8_t pino;
  bool falhaSensorAntes = false;   // avisos na serial so na mudanca
  CalculoVazamento calculo;
};
