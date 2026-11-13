#pragma once
#include "sensor.h"

// Sensor de corrente nao invasivo SCT-013 30A/1V (so e compilado quando o perfil usa a energia).
// Por enquanto mede so a corrente RMS: potencia e energia dependem do sensor de tensao.
extern const Sensor sensorEnergia;
