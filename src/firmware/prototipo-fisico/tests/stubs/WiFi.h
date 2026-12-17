#pragma once
#include "Arduino.h"
#include <vector>

enum wifi_mode_t { WIFI_STA = 1, WIFI_AP_STA = 3 };
enum wifi_auth_mode_t {
  WIFI_AUTH_OPEN = 0,
  WIFI_AUTH_WEP,
  WIFI_AUTH_WPA_PSK,
  WIFI_AUTH_WPA2_PSK,
  WIFI_AUTH_WPA_WPA2_PSK,
  WIFI_AUTH_ENTERPRISE,
  WIFI_AUTH_WPA3_PSK,
  WIFI_AUTH_WPA2_WPA3_PSK,
  WIFI_AUTH_WPA3_ENT_192,
  WIFI_AUTH_WPA3_ENTERPRISE,
  WIFI_AUTH_WPA2_WPA3_ENTERPRISE,
  WIFI_AUTH_WPA_ENTERPRISE,
  WIFI_AUTH_WPA3_EXT_PSK,
  WIFI_AUTH_WPA3_EXT_PSK_MIXED_MODE
};
struct wifi_ap_record_t {
  uint8_t ssid[33];
  int8_t rssi;
  wifi_auth_mode_t authmode;
};
#define WIFI_SCAN_RUNNING -1
#define WIFI_SCAN_FAILED -2

enum WiFiEvent_t {
  ARDUINO_EVENT_WIFI_STA_CONNECTED = 1,
  ARDUINO_EVENT_WIFI_STA_GOT_IP = 2,
  ARDUINO_EVENT_WIFI_STA_DISCONNECTED = 3
};
struct WiFiEventInfo_t {
  struct { uint8_t reason; } wifi_sta_disconnected;
};
enum {
  WIFI_REASON_AUTH_FAIL = 202,
  WIFI_REASON_4WAY_HANDSHAKE_TIMEOUT = 15,
  WIFI_REASON_HANDSHAKE_TIMEOUT = 204,
  WIFI_REASON_MIC_FAILURE = 14,
  WIFI_REASON_AUTH_EXPIRE = 2,
  WIFI_REASON_ASSOC_LEAVE = 8,
  WIFI_REASON_NO_AP_FOUND = 201,
  WIFI_REASON_NO_AP_FOUND_W_COMPATIBLE_SECURITY = 210,
  WIFI_REASON_NO_AP_FOUND_IN_AUTHMODE_THRESHOLD = 211,
  WIFI_REASON_802_1X_AUTH_FAILED = 212
};

struct MockWiFi {
  IPAddress apIp = IPAddress(4, 3, 2, 1);
  IPAddress staIp = IPAddress(192, 168, 1, 50);
  std::string currentSsid;
  int16_t scanResult = 0;
  int scanCalls = 0;
  std::vector<wifi_ap_record_t> scanList;
  std::function<void(WiFiEvent_t, WiFiEventInfo_t)> eventCb;
  void persistent(bool) {}
  void mode(wifi_mode_t) {}
  void setAutoReconnect(bool) {}
  void onEvent(std::function<void(WiFiEvent_t, WiFiEventInfo_t)> cb) { eventCb = cb; }
  void begin(const char* s, const char*) { currentSsid = s ? s : ""; }
  void disconnect() {}
  void reconnect() {}
  bool softAPConfig(IPAddress ip, IPAddress, IPAddress) { apIp = ip; return true; }
  bool softAP(const char*, const char*) { return true; }
  void softAPdisconnect(bool) {}
  IPAddress softAPIP() const { return apIp; }
  IPAddress localIP() const { return staIp; }
  String SSID() const { return String(currentSsid); }
  int16_t scanComplete() const { return scanResult; }
  void scanDelete() {}
  void scanNetworks(bool) { scanCalls++; }
  void* getScanInfoByIndex(int16_t i) { return (i >= 0 && (size_t)i < scanList.size()) ? &scanList[i] : nullptr; }
};
extern MockWiFi WiFi;
