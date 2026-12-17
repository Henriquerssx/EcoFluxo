#pragma once
#include <stdint.h>
#include "sensor.h"
#include "calculo_agua.h"

// Sensor de fluxo YF-S201 (so e compilado quando o perfil usa a agua). Conta os pulsos por
// interrupcao; as contas e as falhas ficam em CalculoAgua.
class SensorAgua : public Sensor {
 public:
  static constexpr uint8_t PINO_PADRAO = 27;   // fio amarelo (passando pelo divisor de tensao)

  explicit SensorAgua(uint8_t pino = PINO_PADRAO);

  void inicia() override;
  void captura(uint32_t decorridoMs, bool janelaAtrasada) override;
  void fecha(Leitura& r) const override { calculo.fecha(r); }
  void restaura(uint32_t pulsos) override { calculo.restaura(pulsos); }
  bool falhaAtiva(uint8_t i) const override { return calculo.falhaAtiva(i); }

 private:
  static void contaPulso(void* arg);   // interrupcao: arg e a instancia

  const uint8_t pino;
  volatile uint32_t pulsos = 0;        // contador bruto do sensor (so a interrupcao escreve)
  bool abaixoFaixaAntes = false;       // aviso na serial so na mudanca
  CalculoAgua calculo;
};
