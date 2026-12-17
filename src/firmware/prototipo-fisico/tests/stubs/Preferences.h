#pragma once
#include "Arduino.h"
#include <map>
#include <vector>
#include <string>

extern std::map<std::string, std::map<std::string, std::vector<uint8_t>>> g_nvsStore;
extern bool g_nvsFailPut;

class Preferences {
  std::string ns;
  bool open = false;
 public:
  bool begin(const char* name, bool readOnly = false) {
    ns = name;
    if (readOnly && g_nvsStore.find(ns) == g_nvsStore.end()) return false;
    open = true;
    return true;
  }
  void end() { open = false; }
  bool isKey(const char* k) {
    if (!open) return false;
    auto it = g_nvsStore.find(ns);
    return it != g_nvsStore.end() && it->second.find(k) != it->second.end();
  }
  size_t getBytesLength(const char* k) {
    if (!isKey(k)) return 0;
    return g_nvsStore[ns][k].size();
  }
  size_t getBytes(const char* k, void* buf, size_t maxLen) {
    if (!isKey(k)) return 0;
    auto& v = g_nvsStore[ns][k];
    size_t n = v.size() < maxLen ? v.size() : maxLen;
    memcpy(buf, v.data(), n);
    return n;
  }
  size_t putBytes(const char* k, const void* buf, size_t len) {
    if (!open || g_nvsFailPut) return 0;
    std::vector<uint8_t> v(len);
    memcpy(v.data(), buf, len);
    g_nvsStore[ns][k] = std::move(v);
    return len;
  }
  uint8_t getUChar(const char*, uint8_t def = 0) { return def; }
  size_t getString(const char*, char* out, size_t) { if (out) out[0] = 0; return 0; }
  bool remove(const char* k) {
    if (!open) return false;
    return g_nvsStore[ns].erase(k) > 0;
  }
};
