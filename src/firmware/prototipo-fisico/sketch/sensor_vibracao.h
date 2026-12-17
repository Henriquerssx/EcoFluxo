#pragma once
#include <stdint.h>
#include <Arduino.h>
#include "sensor.h"
#include "calculo_vibracao.h"

// Sensor de vibracao MPU-6050 (GY-521) no I2C (so e compilado quando o perfil usa a vibracao):
// grava a aceleracao RMS (g) de cada eixo e a resultante. A leitura da FIFO fica numa tarefa do
// FreeRTOS; as contas e as falhas ficam em CalculoVibracao.
class SensorVibracao : public Sensor {
 public:
  static constexpr uint8_t ENDERECO_PADRAO = 0x68;   // AD0 em GND (0x69 com AD0 no 3V3)

  explicit SensorVibracao(uint8_t endereco = ENDERECO_PADRAO);

  void inicia() override;
  void captura(uint32_t decorridoMs, bool janelaAtrasada) override;
  void fecha(Leitura& r) const override { calculo.fecha(r); }
  // restaura: sem total acumulado (a vibracao e medida de novo a cada periodo).
  bool falhaAtiva(uint8_t i) const override { return calculo.falhaAtiva(i); }

 private:
  static void tarefa(void* arg);   // arg e a instancia
  void executaTarefa();
  // Acesso aos registradores (chamar com o Wire1 travado).
  bool escreveRegistro(uint8_t reg, uint8_t valor);
  bool leRegistros(uint8_t reg, uint8_t* destino, uint8_t n);
  bool reiniciaFifo();
  bool configura();
  bool conecta(uint16_t* motivo);
  bool verificaConfiguracao(uint16_t* causasVolta);

  const uint8_t endereco;

  // Acumulado da janela: a tarefa escreve, captura() le e zera. Protegido pela trava.
  portMUX_TYPE trava = portMUX_INITIALIZER_UNLOCKED;
  JanelaVibracao janela;
  bool conectado = false;                      // sensor configurado e respondendo
  uint16_t falhaConexao = CAUSA_SEM_RESPOSTA;  // por que nao conectou (sem resposta ou chip)
  volatile uint8_t whoAmI = 0;                 // ultimo WHO_AM_I lido

  uint16_t causasAntes = 0;                    // aviso na serial so na mudanca
  CalculoVibracao calculo;
};
