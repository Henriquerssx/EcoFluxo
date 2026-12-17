#pragma once
#include "Arduino.h"
#include <map>
#include <string>
#include <vector>
#include <functional>

enum HTTPMethod { HTTP_GET = 1, HTTP_POST = 2 };
#define CONTENT_LENGTH_UNKNOWN ((size_t)-1)

struct MockClient {
  IPAddress ip = IPAddress(4, 3, 2, 1);
  IPAddress localIP() const { return ip; }
};

class WebServer;
class WebServer;
extern WebServer* g_lastPortalServer;
class WebServer {
 public:
  struct Route { std::string path; HTTPMethod method; std::function<void()> fn; };
  std::vector<Route> routes;
  std::function<void()> notFoundFn;
  std::vector<std::string> collectedHeaders;
  MockClient mockClient;
  std::map<std::string, std::string> reqArgs;
  std::map<std::string, std::string> reqHeaders;
  int lastStatus = 0;
  std::string lastContentType;
  std::string lastBody;
  std::map<std::string, std::string> respHeaders;

  explicit WebServer(uint16_t) { g_lastPortalServer = this; }
  void collectHeaders(const char* keys[], size_t count) {
    collectedHeaders.clear();
    for (size_t i = 0; i < count; i++) collectedHeaders.push_back(keys[i]);
  }
  void on(const char* path, HTTPMethod method, std::function<void()> fn) {
    routes.push_back({path, method, fn});
  }
  void onNotFound(std::function<void()> fn) { notFoundFn = fn; }
  void begin() {}
  void stop() {}
  void handleClient() {}
  MockClient client() { return mockClient; }
  void setContentLength(size_t) {}
  void sendHeader(const char* k, const char* v, bool = false) { respHeaders[k] = v ? v : ""; }
  void send(int code, const char* ct, const char* body) {
    lastStatus = code;
    lastContentType = ct ? ct : "";
    lastBody = body ? body : "";
  }
  void sendContent(const char* buf, size_t len) { lastBody.append(buf, len); }
  String arg(const char* k) {
    auto it = reqArgs.find(k);
    return it == reqArgs.end() ? String("") : String(it->second);
  }
  bool hasArg(const char* k) { return reqArgs.find(k) != reqArgs.end(); }
  String header(const char* k) {
    bool allowed = false;
    for (auto& h : collectedHeaders) if (h == k) allowed = true;
    if (!allowed) return String("");
    auto it = reqHeaders.find(k);
    return it == reqHeaders.end() ? String("") : String(it->second);
  }
  bool dispatch(HTTPMethod m, const char* path, IPAddress localIp,
                std::map<std::string, std::string> headers = {},
                std::map<std::string, std::string> args = {}) {
    mockClient.ip = localIp;
    reqHeaders = std::move(headers);
    reqArgs = std::move(args);
    lastStatus = 0;
    lastBody.clear();
    respHeaders.clear();
    for (auto& r : routes) {
      if (r.path == path && r.method == m) { r.fn(); return true; }
    }
    if (notFoundFn) { notFoundFn(); return true; }
    return false;
  }
};
extern WebServer* g_lastPortalServer;
