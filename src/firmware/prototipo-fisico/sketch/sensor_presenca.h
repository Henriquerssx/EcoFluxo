#pragma once
#include "sensor.h"

// Sensor de distancia a laser VL53L0X no I2C (so e compilado quando o perfil usa a presenca).
// Conta as passagens pelo feixe a cada periodo, sem o sentido (entrada ou saida).
extern const Sensor sensorPresenca;
