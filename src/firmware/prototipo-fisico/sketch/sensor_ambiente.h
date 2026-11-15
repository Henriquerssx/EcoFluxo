#pragma once
#include "sensor.h"

// Sensor ambiental da placa GY-BME/P280 no I2C (so e compilado quando o perfil usa o
// ambiente). Detecta o chip: BME280 grava temperatura e umidade; BMP280, so temperatura.
extern const Sensor sensorAmbiente;
