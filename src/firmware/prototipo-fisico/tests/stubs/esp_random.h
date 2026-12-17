#pragma once
#include <stdint.h>
#include <stddef.h>
extern uint32_t g_mockRandState;
inline uint32_t esp_random() {
  g_mockRandState = g_mockRandState * 1664525u + 1013904223u;
  return g_mockRandState;
}
inline void esp_fill_random(void* buf, size_t len) {
  uint8_t* p = (uint8_t*)buf;
  for (size_t i = 0; i < len; i++) p[i] = (uint8_t)(esp_random() >> 16);
}
