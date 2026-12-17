#pragma once
#include <stdint.h>
#include <Arduino.h>
#include "sensor.h"
#include "calculo_energia.h"

// Medidor de energia: corrente pelo SCT-013 30A/1V e tensao pelo ZMPT101B (so e compilado quando
// o perfil usa a energia). Mede corrente RMS, tensao RMS, potencia ativa e energia acumulada.
// A amostragem fica numa tarefa do FreeRTOS; as contas e as falhas ficam em CalculoEnergia.
class SensorEnergia : public Sensor {
 public:
  // GPIO 39 (VN) e GPIO 36 (VP): ADC1, so entrada, sem pull interno e fora dos pinos de strapping.
  // O jack sem o sensor deixa o pino da corrente flutuando (ver pendencias).
  static constexpr uint8_t PINO_CORRENTE_PADRAO = 39;
  static constexpr uint8_t PINO_TENSAO_PADRAO = 36;

  SensorEnergia(uint8_t pinoCorrente = PINO_CORRENTE_PADRAO, uint8_t pinoTensao = PINO_TENSAO_PADRAO);

  void inicia() override;
  void captura(uint32_t decorridoMs, bool janelaAtrasada) override;
  void fecha(Leitura& r) const override { calculo.fecha(r); }
  void restaura(uint32_t decWh) override { calculo.restaura(decWh); }
  bool falhaAtiva(uint8_t i) const override { return calculo.falhaAtiva(i); }

 private:
  static void tarefa(void* arg);   // arg e a instancia
  void executaTarefa();

  const uint8_t pinoCorrente;
  const uint8_t pinoTensao;

  // Acumulado da janela: a tarefa soma, captura() le e zera. Protegido pela trava (dois nucleos).
  portMUX_TYPE trava = portMUX_INITIALIZER_UNLOCKED;
  JanelaEnergia janela;

  bool falhaSinalIAntes = false;   // avisos na serial so na mudanca
  bool falhaSinalVAntes = false;
  CalculoEnergia calculo;
};
