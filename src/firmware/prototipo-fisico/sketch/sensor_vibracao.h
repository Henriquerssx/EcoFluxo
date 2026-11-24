#pragma once
#include "sensor.h"

// Sensor de vibracao MPU-6050 (GY-521) no I2C (so e compilado quando o perfil usa a vibracao):
// grava a aceleracao RMS (g) de cada eixo e a resultante.
extern const Sensor sensorVibracao;
