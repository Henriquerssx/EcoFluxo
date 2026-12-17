#pragma once
#include <stdint.h>
#include <Arduino.h>
#include "sensor.h"
#include "calculo_ultrassom.h"

// Medidor de vazao ultrassonico TUF-2000M via Modbus RTU (so e compilado quando o perfil usa o
// ultrassom). A comunicacao fica numa tarefa do FreeRTOS, na UART2 (Serial2); as contas e as
// falhas ficam em CalculoUltrassom e a montagem dos quadros em modbus.h.
class SensorUltrassom : public Sensor {
 public:
  static constexpr int8_t PINO_RX_PADRAO = 14;     // TXD do modulo
  static constexpr int8_t PINO_TX_PADRAO = 15;     // RXD do modulo
  static constexpr uint8_t ENDERECO_PADRAO = 1;    // M46 no medidor

  SensorUltrassom(int8_t pinoRx = PINO_RX_PADRAO, int8_t pinoTx = PINO_TX_PADRAO,
                  uint8_t endereco = ENDERECO_PADRAO);

  void inicia() override;
  void captura(uint32_t decorridoMs, bool janelaAtrasada) override;
  void fecha(Leitura& r) const override { calculo.fecha(r); }
  void restaura(uint32_t pulsos) override { calculo.restaura(pulsos); }
  bool falhaAtiva(uint8_t i) const override { return calculo.falhaAtiva(i); }

 private:
  static constexpr uint8_t MAX_REGISTRADORES = 21;   // maior bloco lido
  static constexpr uint8_t TAM_QUADRO = 5 + 2 * MAX_REGISTRADORES;

  static void tarefa(void* arg);   // arg e a instancia
  void executaTarefa();
  ResultadoModbus leRegistradores(uint16_t endereco, uint8_t qtd, uint16_t* destino);

  const int8_t pinoRx;
  const int8_t pinoTx;
  const uint8_t escravo;           // endereco Modbus do medidor
  uint8_t quadro[TAM_QUADRO];      // resposta Modbus (so a tarefa usa depois da inicializacao)

  // Acumulado da janela: a tarefa soma, captura() le e zera. Protegido pela trava (dois nucleos).
  portMUX_TYPE trava = portMUX_INITIALIZER_UNLOCKED;
  JanelaUltrassom janela;

  // Avisos no Monitor Serial so na mudanca de estado.
  ResultadoModbus resultadoAntes = MB_OK;
  bool falhaMedidorAntes = false;
  uint16_t avisoAntes = 0;
  bool sinalBaixoAntes = false;

  CalculoUltrassom calculo;
};
