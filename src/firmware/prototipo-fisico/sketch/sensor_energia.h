#pragma once
#include "sensor.h"

// Medidor de energia: corrente pelo SCT-013 30A/1V e tensao pelo ZMPT101B (so e compilado quando
// o perfil usa a energia). Mede corrente RMS, tensao RMS, potencia ativa e energia acumulada.
extern const Sensor sensorEnergia;
