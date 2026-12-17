#pragma once
#include <stdint.h>

// Identificacao de um periodo fechado, comum a todos os sensores.
struct Ciclo {
  uint32_t amostra;
  uint32_t uptimeS;
  char timestamp[26];     // ISO 8601 com offset, vazio se a hora nao e valida
  bool horaValida;
};

// Periodos fechados desde este boot (definido e incrementado em sketch.ino). armazenamento.cpp
// le para somar a base restaurada do cartao ou da plataforma: amostra = amostraBase + amostraBoot.
extern uint32_t amostraBoot;
