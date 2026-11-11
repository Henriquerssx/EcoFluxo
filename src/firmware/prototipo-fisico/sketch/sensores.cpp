#include "sensores.h"

#if USA_AGUA
#include "sensor_agua.h"
#endif
#if USA_VAZAMENTO
#include "sensor_vazamento.h"
#endif

// A ordem desta lista e a ordem das telas do LCD.
const Sensor* const SENSORES[NUM_SENSORES] = {
#if USA_AGUA
  &sensorAgua,
#endif
#if USA_VAZAMENTO
  &sensorVazamento,
#endif
};
