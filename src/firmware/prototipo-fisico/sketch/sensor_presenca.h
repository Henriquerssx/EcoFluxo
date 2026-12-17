#pragma once
#include <stdint.h>
#include <Arduino.h>
#include <VL53L0X.h>
#include "sensor.h"
#include "calculo_presenca.h"

// Sensor de distancia a laser VL53L0X no I2C (so e compilado quando o perfil usa a presenca).
// Conta as passagens pelo feixe a cada periodo, sem o sentido (entrada ou saida). A leitura
// fica numa tarefa do FreeRTOS; a deteccao e as falhas ficam em calculo_presenca.h.
// O endereco I2C e o padrao do chip (0x29): uma segunda instancia exigiria mudar o endereco de
// uma delas pelo XSHUT.
class SensorPresenca : public Sensor {
 public:
  SensorPresenca();

  void inicia() override;
  void captura(uint32_t decorridoMs, bool janelaAtrasada) override;
  void fecha(Leitura& r) const override { calculo.fecha(r); }
  // restaura: sem total acumulado (as passagens sao contadas de novo a cada periodo).
  bool falhaAtiva(uint8_t i) const override { return calculo.falhaAtiva(i); }

 private:
  static void tarefa(void* arg);   // arg e a instancia
  void executaTarefa();
  bool conecta();

  VL53L0X vl;

  // Acumulado da janela: a tarefa escreve, captura() le e zera. Protegido pela trava.
  portMUX_TYPE trava = portMUX_INITIALIZER_UNLOCKED;
  JanelaPresenca janela;
  bool conectado = false;          // sensor iniciado e respondendo
  uint16_t ultimaMm = 0;           // ultima distancia valida (diagnostico no LCD)

  bool falhaSensorAntes = false;   // aviso na serial so na mudanca
  CalculoPresenca calculo;
};
