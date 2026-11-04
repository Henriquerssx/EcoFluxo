#include "sensores.h"

#if USA_AGUA
#include "sensor_agua.h"
#endif

const Sensor* const SENSORES[NUM_SENSORES] = {
#if USA_AGUA
  &sensorAgua,
#endif
};
