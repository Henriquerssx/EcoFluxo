#pragma once
#include "Arduino.h"
enum class DNSReplyCode { NoError = 0 };
class DNSServer {
 public:
  void setErrorReplyCode(DNSReplyCode) {}
  bool start(uint16_t, const char*, IPAddress) { return true; }
  void stop() {}
};
