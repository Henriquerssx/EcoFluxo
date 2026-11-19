#include <Arduino.h>
#include <WiFi.h>
#include <esp_log.h>
#include <time.h>
#include "mqtt_client.h"   // cliente MQTT do ESP-IDF (esp_mqtt), ja incluido no pacote ESP32
#include "config.h"
#include "rede.h"

#if __has_include("segredos.h")
  #include "segredos.h"
#else
  #error "Os segredos não estão definidos, preencha os dados de acesso no segredos.h."
#endif

// Biblioteca: o esp_mqtt foi escolhido porque publica com QoS 1
// (PUBACK), exigido para a fila do cartao so avancar depois da confirmacao (RF03, RF05), faz TLS,
// envia a mensagem de "offline" (Last Will) e reconecta sozinho numa tarefa propria.

static esp_mqtt_client_handle_t cliente = nullptr;
static volatile bool sessaoAtiva = false;
static volatile bool comIp = false;

static char topicoBase[64];
static char topicoStatus[80];
static char topicoComando[80];

static uint32_t desconectadoDesde = 0;   // millis() da ultima perda do Wi-Fi
static uint32_t ultimaTentativaWifi = 0;
static bool ntpIniciado = false;

// Mensagens recebidas no topico de comando: a tarefa do esp_mqtt so copia para esta fila, e o
// loop() trata (comandos.cpp). Assim, o LED e a serial nunca sao usados de duas tarefas.
static const UBaseType_t TAM_FILA_COMANDOS = 4;
static QueueHandle_t filaComandos = nullptr;
static volatile uint32_t comandosDescartados = 0;   // fila cheia

// Monta jll/{propriedade}/{ativo}/{subtopico}.
static void montaTopico(char* destino, size_t tamanho, const char* subtopico) {
  snprintf(destino, tamanho, "%s/%s", topicoBase, subtopico);
}

// Eventos do Wi-Fi (tarefa de eventos do ESP32).
static void aoEventoWifi(WiFiEvent_t evento, WiFiEventInfo_t info) {
  switch (evento) {
    case ARDUINO_EVENT_WIFI_STA_GOT_IP:
      comIp = true;
      Serial.print("Wi-Fi conectado: rede ");
      Serial.print(WiFi.SSID());
      Serial.print(", IP ");
      Serial.println(WiFi.localIP());
      break;
    case ARDUINO_EVENT_WIFI_STA_DISCONNECTED:
      if (comIp || desconectadoDesde == 0) {   // aviso so na mudanca de estado
        Serial.print("Wi-Fi desconectado (motivo ");
        Serial.print(info.wifi_sta_disconnected.reason);
        Serial.println("), tentando reconectar");
        desconectadoDesde = millis();
      }
      comIp = false;
      break;
    default:
      break;
  }
}

// Copia uma mensagem do topico de comando para a fila. Mensagens maiores que o limite vem em
// varios pedacos (MQTT_EVENT_DATA repetido): so o primeiro entra na fila, marcado como grande.
static void recebeDados(esp_mqtt_event_handle_t ev) {
  if (ev->current_data_offset > 0) return;   // continuacao: ja tratada no primeiro pedaco
  bool doComando = ev->topic_len == (int)strlen(topicoComando) &&
                   strncmp(ev->topic, topicoComando, ev->topic_len) == 0;
  if (!doComando) return;

  MensagemComando m = {};
  m.tamanho = ev->total_data_len;
  m.grande = ev->total_data_len > MAX_PAYLOAD_COMANDO;
  if (!m.grande) {
    memcpy(m.texto, ev->data, ev->data_len);
    m.texto[ev->data_len] = 0;
  }
  if (xQueueSend(filaComandos, &m, 0) != pdTRUE) comandosDescartados++;
}

// Eventos do MQTT. Ao conectar: publica "online" retido em {base}/status e assina {base}/comando.
static void aoEventoMqtt(void*, esp_event_base_t, int32_t id, void* dados) {
  esp_mqtt_event_handle_t ev = (esp_mqtt_event_handle_t)dados;
  switch ((esp_mqtt_event_id_t)id) {
    case MQTT_EVENT_CONNECTED:
      sessaoAtiva = true;
      esp_mqtt_client_publish(cliente, topicoStatus, "online", 0, 1, 1);
      esp_mqtt_client_subscribe(cliente, topicoComando, 1);
      Serial.print("MQTT conectado ao broker: online em ");
      Serial.print(topicoStatus);
      Serial.print(", assinando ");
      Serial.println(topicoComando);
      break;
    case MQTT_EVENT_DISCONNECTED:
      if (sessaoAtiva) Serial.println(" MQTT desconectado do broker, tentando reconectar");
      sessaoAtiva = false;
      break;
    case MQTT_EVENT_DATA:
      recebeDados(ev);
      break;
    case MQTT_EVENT_ERROR:
      // So o tipo do erro: o endereco do broker e as credenciais nao aparecem na serial.
      if (ev && ev->error_handle) {
        Serial.print(" MQTT sem conexao com o broker (erro ");
        Serial.print((int)ev->error_handle->error_type);
        Serial.print(", codigo ");
        Serial.print((int)ev->error_handle->connect_return_code);
        Serial.println(")");
      }
      break;
    default:
      break;
  }
}

void iniciaRede() {
  snprintf(topicoBase, sizeof(topicoBase), "jll/%s/%s", MQTT_PROPRIEDADE, MQTT_ATIVO);
  montaTopico(topicoStatus, sizeof(topicoStatus), "status");
  montaTopico(topicoComando, sizeof(topicoComando), "comando");
  filaComandos = xQueueCreate(TAM_FILA_COMANDOS, sizeof(MensagemComando));

  // Os logs internos do esp_mqtt e do TLS repetiriam cada tentativa; as mensagens acima bastam.
  esp_log_level_set("mqtt_client", ESP_LOG_NONE);
  esp_log_level_set("transport_base", ESP_LOG_NONE);
  esp_log_level_set("esp-tls", ESP_LOG_NONE);

  WiFi.persistent(false);       // nao grava SSID e senha na flash
  WiFi.mode(WIFI_STA);
  WiFi.setAutoReconnect(true);
  WiFi.onEvent(aoEventoWifi);
  WiFi.begin(WIFI_SSID, WIFI_SENHA);
  desconectadoDesde = millis();

  esp_mqtt_client_config_t cfg = {};
  cfg.broker.address.uri = MQTT_URI;
  cfg.broker.verification.certificate = MQTT_CA_CERT;   // TLS na porta 8883 (RNF06)
  cfg.credentials.client_id = DEVICE_ID;
  cfg.credentials.username = MQTT_USUARIO;
  cfg.credentials.authentication.password = MQTT_SENHA;
  cfg.session.keepalive = MQTT_KEEPALIVE_S;
  cfg.session.last_will.topic = topicoStatus;   // o broker publica "offline" se cair a conexao
  cfg.session.last_will.msg = "offline";
  cfg.session.last_will.qos = 1;
  cfg.session.last_will.retain = 1;
  cfg.network.reconnect_timeout_ms = MQTT_RECONEXAO_MS;
  cfg.network.timeout_ms = MQTT_TIMEOUT_MS;
  // Teto das mensagens a espera do PUBACK: protege a memoria (verificaHeap, reinicio.h) se o
  // broker demorar a confirmar. Cheio, a publicacao falha e o ciclo fica so no cartao.
  cfg.outbox.limit = MQTT_OUTBOX_MAX_BYTES;

  cliente = esp_mqtt_client_init(&cfg);
  if (!cliente) {
    Serial.println("!!! Falha ao criar o cliente MQTT");
    return;
  }
  esp_mqtt_client_register_event(cliente, MQTT_EVENT_ANY, aoEventoMqtt, nullptr);
  esp_mqtt_client_start(cliente);   // tenta conectar e reconecta sozinho a cada MQTT_RECONEXAO_MS
  Serial.print("Rede iniciada: dispositivo ");
  Serial.print(DEVICE_ID);
  Serial.print(", topicos em ");
  Serial.println(topicoBase);
}

// A reconexao automatica do Wi-Fi as vezes desiste quando o roteador demora a voltar.
// Com o primeiro IP, inicia a sincronizacao da hora (NTP), que o ESP32 repete sozinho.
void atualizaRede(uint32_t agora) {
  if (comIp) {
    if (!ntpIniciado) {
      configTzTime(FUSO_BRT, NTP_SERVIDOR_1, NTP_SERVIDOR_2);   // timestamp_coleta (RF05, RN07)
      ntpIniciado = true;
    }
    return;
  }
  if (agora - desconectadoDesde < WIFI_REFORCO_MS) return;
  if (agora - ultimaTentativaWifi < WIFI_REFORCO_MS) return;
  ultimaTentativaWifi = agora;
  WiFi.reconnect();
}

bool wifiConectado() { return comIp; }

bool mqttConectado() { return comIp && sessaoAtiva; }

bool publicaMqtt(const char* subtopico, const char* payload, bool retido) {
  if (!cliente || !mqttConectado()) return false;
  char topico[128];
  montaTopico(topico, sizeof(topico), subtopico);
  // esp_mqtt_client_enqueue nao espera a rede: a tarefa do esp_mqtt envia e aguarda o PUBACK.
  return esp_mqtt_client_enqueue(cliente, topico, payload, 0, 1, retido ? 1 : 0, true) >= 0;
}

bool recebeComando(MensagemComando& m) {
  return filaComandos && xQueueReceive(filaComandos, &m, 0) == pdTRUE;
}

uint32_t comandosPerdidos() { return comandosDescartados; }
