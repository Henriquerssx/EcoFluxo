#pragma once
#include <stdint.h>
#include <string>
#include <vector>
#include <functional>

typedef const char* esp_event_base_t;
#define MQTT_EVENT_ANY -1

enum esp_mqtt_event_id_t {
  MQTT_EVENT_ERROR = 0,
  MQTT_EVENT_CONNECTED,
  MQTT_EVENT_DISCONNECTED,
  MQTT_EVENT_SUBSCRIBED,
  MQTT_EVENT_PUBLISHED,
  MQTT_EVENT_DATA
};
enum esp_mqtt_error_type_t {
  MQTT_ERROR_TYPE_NONE = 0,
  MQTT_ERROR_TYPE_SUBSCRIBE_FAILED = 3
};
struct esp_mqtt_error_codes_t {
  esp_mqtt_error_type_t error_type;
  int connect_return_code;
};
struct esp_mqtt_event_t {
  int msg_id;
  const char* topic;
  int topic_len;
  const char* data;
  int data_len;
  int total_data_len;
  int current_data_offset;
  bool retain;
  esp_mqtt_error_codes_t* error_handle;
};
typedef esp_mqtt_event_t* esp_mqtt_event_handle_t;
typedef void* esp_mqtt_client_handle_t;

struct esp_mqtt_client_config_t {
  struct {
    struct { const char* uri; } address;
    struct { const char* certificate; } verification;
  } broker;
  struct {
    const char* client_id;
    const char* username;
    struct { const char* password; } authentication;
  } credentials;
  struct {
    int keepalive;
    struct { const char* topic; const char* msg; int qos; int retain; } last_will;
  } session;
  struct { int reconnect_timeout_ms; int timeout_ms; } network;
  struct { uint32_t limit; } outbox;
  struct { int out_size; } buffer;
};

struct PublishedMqttMsg {
  std::string topic;
  std::string payload;
  int qos;
  int retain;
};
struct MockMqtt {
  std::vector<std::string> subscribedTopics;
  std::vector<PublishedMqttMsg> published;
  std::function<void(void*, esp_event_base_t, int32_t, void*)> handler;
  int nextMsgId = 100;
  bool failSubscribe = false;
  int blockingPublishCalls = 0;
  int enqueueCalls = 0;
  esp_mqtt_client_config_t lastCfg = {};
  void reset() {
    subscribedTopics.clear();
    published.clear();
    nextMsgId = 100;
    failSubscribe = false;
    blockingPublishCalls = 0;
    enqueueCalls = 0;
  }
};
extern MockMqtt g_mqtt;

inline esp_mqtt_client_handle_t esp_mqtt_client_init(const esp_mqtt_client_config_t* cfg) {
  if (cfg) g_mqtt.lastCfg = *cfg;
  return (void*)0x1234;
}
inline int esp_mqtt_client_register_event(esp_mqtt_client_handle_t, int32_t,
                                          void (*fn)(void*, esp_event_base_t, int32_t, void*), void*) {
  g_mqtt.handler = fn;
  return 0;
}
inline int esp_mqtt_client_start(esp_mqtt_client_handle_t) { return 0; }
inline int esp_mqtt_client_reconnect(esp_mqtt_client_handle_t) { return 0; }
inline int esp_mqtt_client_subscribe(esp_mqtt_client_handle_t, const char* topic, int) {
  if (g_mqtt.failSubscribe) return -1;
  g_mqtt.subscribedTopics.push_back(topic ? topic : "");
  return g_mqtt.nextMsgId++;
}
inline int esp_mqtt_client_publish(esp_mqtt_client_handle_t, const char* topic, const char* data,
                                   int len, int qos, int retain) {
  g_mqtt.blockingPublishCalls++;
  std::string p = data ? (len > 0 ? std::string(data, len) : std::string(data)) : "";
  g_mqtt.published.push_back({topic ? topic : "", p, qos, retain});
  return g_mqtt.nextMsgId++;
}
inline int esp_mqtt_client_enqueue(esp_mqtt_client_handle_t, const char* topic, const char* data,
                                   int len, int qos, int retain, bool) {
  g_mqtt.enqueueCalls++;
  std::string p = data ? (len > 0 ? std::string(data, len) : std::string(data)) : "";
  g_mqtt.published.push_back({topic ? topic : "", p, qos, retain});
  return g_mqtt.nextMsgId++;
}
