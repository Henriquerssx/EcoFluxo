#pragma once
#include <stdint.h>
#include <stddef.h>
#include <string.h>
#include <stdio.h>
#include <stdlib.h>
#include <ctype.h>
#include <string>
#include <vector>
#include <deque>
#include <map>
#include <functional>

#define HIGH 1
#define LOW 0
#define OUTPUT 1
#define INPUT 0

typedef unsigned int UBaseType_t;
typedef int BaseType_t;
#define pdTRUE 1
#define pdFALSE 0

struct MockQueue {
  size_t cap;
  size_t itemSize;
  std::deque<std::vector<uint8_t>> items;
};
typedef MockQueue* QueueHandle_t;

inline QueueHandle_t xQueueCreate(UBaseType_t len, size_t itemSize) {
  auto* q = new MockQueue();
  q->cap = len;
  q->itemSize = itemSize;
  return q;
}
inline BaseType_t xQueueSend(QueueHandle_t q, const void* item, uint32_t) {
  if (!q || q->items.size() >= q->cap) return pdFALSE;
  std::vector<uint8_t> buf(q->itemSize);
  memcpy(buf.data(), item, q->itemSize);
  q->items.push_back(std::move(buf));
  return pdTRUE;
}
inline BaseType_t xQueueReceive(QueueHandle_t q, void* out, uint32_t) {
  if (!q || q->items.empty()) return pdFALSE;
  memcpy(out, q->items.front().data(), q->itemSize);
  q->items.pop_front();
  return pdTRUE;
}

class IPAddress {
 public:
  uint8_t oct[4];
  IPAddress(uint8_t a=0, uint8_t b=0, uint8_t c=0, uint8_t d=0) { oct[0]=a; oct[1]=b; oct[2]=c; oct[3]=d; }
  uint8_t operator[](int i) const { return oct[i]; }
  bool operator==(const IPAddress& o) const { return memcmp(oct, o.oct, 4) == 0; }
  bool operator!=(const IPAddress& o) const { return !(*this == o); }
};

class String {
 public:
  std::string s;
  String() {}
  String(const char* p) : s(p ? p : "") {}
  String(const std::string& p) : s(p) {}
  size_t length() const { return s.size(); }
  const char* c_str() const { return s.c_str(); }
  void trim() {
    size_t a = 0;
    while (a < s.size() && isspace((unsigned char)s[a])) a++;
    size_t b = s.size();
    while (b > a && isspace((unsigned char)s[b - 1])) b--;
    s = s.substr(a, b - a);
  }
};

struct MockSerial {
  std::string log;
  void print(const char* t) { if (t) log += t; }
  void print(int v) { log += std::to_string(v); }
  void print(unsigned int v) { log += std::to_string(v); }
  void print(unsigned long v) { log += std::to_string(v); }
  void print(const String& v) { log += v.s; }
  void print(const IPAddress& ip) {
    char b[32];
    snprintf(b, sizeof(b), "%u.%u.%u.%u", ip[0], ip[1], ip[2], ip[3]);
    log += b;
  }
  void println() { log += "\n"; }
  template<typename T> void println(const T& v) { print(v); log += "\n"; }
  void clear() { log.clear(); }
};
extern MockSerial Serial;

extern uint32_t g_mockMillis;
inline uint32_t millis() { return g_mockMillis; }

extern std::map<uint8_t, uint8_t> g_pinState;
inline void pinMode(uint8_t, uint8_t) {}
inline void digitalWrite(uint8_t pin, uint8_t val) { g_pinState[pin] = val; }
inline void configTzTime(const char*, const char*, const char*) {}

typedef int portMUX_TYPE;
#define portMUX_INITIALIZER_UNLOCKED 0
inline void portENTER_CRITICAL(portMUX_TYPE*) {}
inline void portEXIT_CRITICAL(portMUX_TYPE*) {}
