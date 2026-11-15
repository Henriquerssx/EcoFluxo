#include "sensores.h"

#if USA_AGUA
#include "sensor_agua.h"
#endif
#if USA_ENERGIA
#include "sensor_energia.h"
#endif
#if USA_VAZAMENTO
#include "sensor_vazamento.h"
#endif
#if USA_AMBIENTE
#include "sensor_ambiente.h"
#endif

// A ordem desta lista e a ordem das telas do LCD.
const Sensor* const SENSORES[NUM_SENSORES] = {
#if USA_AGUA
  &sensorAgua,
#endif
#if USA_ENERGIA
  &sensorEnergia,
#endif
#if USA_VAZAMENTO
  &sensorVazamento,
#endif
#if USA_AMBIENTE
  &sensorAmbiente,
#endif
};

// Ao implementar um destes sensores, apagar aqui as linhas das medicoes que ele passa a
// mostrar nas proprias telas (Leitura::tela). Ate 16 caracteres por nome.
const char* const TELAS_PENDENTES[] = {
  "Temp. sonda",        // DS18B20
  "Vibracao",           // MPU-6050
  "Nivel reservat.",    // HC-SR04
  "Pessoas",            // VL53L1X
};
const uint8_t NUM_TELAS_PENDENTES = sizeof(TELAS_PENDENTES) / sizeof(TELAS_PENDENTES[0]);
