#pragma once
#include <stdint.h>

// Segundo barramento I2C do ESP32 (Wire1, PINO_SDA_WIRE1 e PINO_SCL_WIRE1 em config.h), so em
// 3,3 V, compartilhado pelos sensores I2C do perfil (ambiente e presenca). Fica separado do
// barramento do LCD (Wire), cujo adaptador tem pull-ups para 5 V.
//
// O sensor de presenca le o barramento numa tarefa propria e o sensor ambiente le no loop().
// A trava interna da biblioteca Wire protege so cada transacao: o byte recebido fica num buffer
// que outra tarefa pode sobrescrever antes do read(). Por isso todo acesso ao Wire1 (incluindo
// as chamadas das bibliotecas dos sensores) fica entre travaWire1() e liberaWire1().

void iniciaWire1();                    // no setup(), antes dos sensores
bool travaWire1(uint32_t esperaMs);    // false: o barramento nao ficou livre no prazo
void liberaWire1();
