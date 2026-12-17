#pragma once
#include <stdint.h>

// Primitivas de tempo sobre o millis(), sem Arduino.h, para poderem ser compiladas e testadas no PC.
//
// Regra unica: comparar sempre o tempo decorrido (agora - marco >= intervalo), em uint32_t. Assim
// a conta continua certa na virada do millis() (~49,7 dias). Nunca comparar instante absoluto
// (agora < fim) nem o sinal de (int32_t)(agora - prazo): a partir de 2^31 ms (~24,86 dias) depois
// do prazo, a diferenca com sinal fica negativa e o prazo vencido parece estar no futuro.

// Espera curta depois de um evento (por exemplo, um erro de leitura do cartao).
// Ocupa 8 bytes; nao aloca memoria.
struct Espera {
  bool ativa = false;
  uint32_t desde = 0;

  // Comeca (ou recomeca) a espera no instante agora.
  void inicia(uint32_t agora) {
    ativa = true;
    desde = agora;
  }

  // true se nao ha espera ou se ela ja venceu; ao vencer, a espera e encerrada.
  bool liberada(uint32_t agora, uint32_t intervaloMs) {
    if (ativa && agora - desde < intervaloMs) return false;
    ativa = false;
    return true;
  }
};
