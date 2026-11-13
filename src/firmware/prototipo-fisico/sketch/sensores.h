#pragma once
#include "config.h"
#include "sensor.h"

// Sensores do perfil escolhido em config.h.
extern const Sensor* const SENSORES[NUM_SENSORES];

// Telas do LCD reservadas para os sensores do BOM que ainda nao tem codigo (nome da
// medicao na linha 1 e "sem sensor" na linha 2). O botao passa por elas depois das telas
// dos sensores implementados.
extern const char* const TELAS_PENDENTES[];
extern const uint8_t NUM_TELAS_PENDENTES;
