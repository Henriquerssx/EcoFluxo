#pragma once
#include <stdint.h>
#include "sensor.h"

// Contas e regras de falha do medidor de fluxo YF-S201, sem Arduino.h (testes/testes_sensores.cpp):
// vazao da janela, faixa do sensor, total de pulsos validos (RN08, RP14) e telas do LCD.
// A contagem dos pulsos (interrupcao) fica em sensor_agua.cpp.
class CalculoAgua {
 public:
  // YF-S201 (datasheets de fabricantes): F(Hz) = 7,5 x Q(L/min), faixa de 1 a 30 L/min.
  static constexpr float PULSOS_POR_LITRO = 450.0f;        // valor aproximado, calibrar com 1 L real
  static constexpr float PULSOS_POR_SEG_POR_LMIN = 7.5f;
  static constexpr float VAZAO_MIN_LMIN = 1.0f;   // abaixo disso a precisao nao e garantida pelo fabricante
  static constexpr float VAZAO_MAX_LMIN = 30.0f;  // acima disso a leitura e fisicamente impossivel

  // Fecha a janela com o contador bruto de pulsos (a diferenca e segura contra estouro do contador).
  void captura(uint32_t contador, uint32_t decorridoMs, bool janelaAtrasada);
  void fecha(Leitura& r) const;
  // Total de pulsos validos gravado antes do reinicio (coluna pulsos do volume_acumulado).
  void restaura(uint32_t pulsosTotal) { pulsosValidosBase = pulsosTotal; }
  // Falha 0: vazao acima de VAZAO_MAX_LMIN.
  bool falhaAtiva(uint8_t i) const { return i == 0 && falhaVazao; }
  // Ha pulsos, mas abaixo de VAZAO_MIN_LMIN: a precisao nao e assegurada. Os pulsos continuam no
  // total (pode ser vazamento pequeno) e o aviso vai so ao Monitor Serial, sem falha.
  bool abaixoFaixa() const { return deltaPeriodo > 0 && vazaoPeriodo < VAZAO_MIN_LMIN; }

 private:
  uint32_t pulsosAnterior = 0;
  uint32_t pulsosValidosBoot = 0;   // pulsos validos desde este boot
  uint32_t pulsosValidosBase = 0;   // pulsos validos restaurados do cartao
  // Capturado no fim de cada janela e usado em fecha().
  uint32_t deltaPeriodo = 0;
  float vazaoPeriodo = 0.0f;
  bool falhaPeriodo = false;
  bool falhaVazao = false;
};
