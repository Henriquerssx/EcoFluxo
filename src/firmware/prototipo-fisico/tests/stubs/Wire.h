#pragma once
#include <stdint.h>
class TwoWire {
 public:
  void beginTransmission(uint8_t) {}
  uint8_t endTransmission() { return 0; }
};
extern TwoWire Wire;
