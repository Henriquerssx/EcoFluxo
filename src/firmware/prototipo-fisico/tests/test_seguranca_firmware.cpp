// Suite comportamental de seguranca do firmware (Card #275, RNF06).
// Compila os 5 modulos reais do sketch (rede.cpp, portal.cpp, comandos.cpp, saidas.cpp, envio.cpp)
// contra stubs minimos de Arduino/ESP-IDF e segredos.example.h.
#include <assert.h>
#include <stdio.h>
#include <string.h>
#include <time.h>
#include <string>
#include "Arduino.h"
#include "WiFi.h"
#include "Preferences.h"
#include "WebServer.h"
#include "mqtt_client.h"
#include "Wire.h"
#include "config.h"
#include "rede.h"
#include "portal.h"
#include "comandos.h"
#include "saidas.h"
#include "envio.h"
#include "alerta.h"
#include "armazenamento.h"
#include "barramento.h"
#include "reinicio.h"
#include "sensores.h"
#include "telemetria.h"
#include "hora.h"

MockSerial Serial;
uint32_t g_mockMillis = 1000;
std::map<uint8_t, uint8_t> g_pinState;
uint32_t g_mockRandState = 0x12345678u;
MockWiFi WiFi;
std::map<std::string, std::map<std::string, std::vector<uint8_t>>> g_nvsStore;
bool g_nvsFailPut = false;
WebServer* g_lastPortalServer = nullptr;
MockMqtt g_mqtt;
TwoWire Wire;

// Implementacoes minimas dos modulos auxiliares do sketch nao exercitados aqui
static bool g_ledAlertaLigado = false;
void alertaPorComando(bool ligar) { g_ledAlertaLigado = ligar; }
void avaliaLimiarTemperatura(const Leitura*) {}
bool alertaLigado() { return g_ledAlertaLigado; }

bool sdOk = true;
bool gravacaoIncompleta = false;
bool falhaJanela = false;
static int g_aplicaNumeracaoCalls = 0;
static uint32_t g_ultimaBaseNumeracao = 0;
uint32_t bootAtual() { return 1; }
uint32_t montagensSD() { return 1; }
Numeracao numeracao() { return NUM_CARTAO; }
bool copiaProvisoriaAtiva() { return false; }
void atualizaCopiaProvisoria(uint8_t) {}
bool inicioDeLinha(uint8_t, uint32_t) { return true; }
uint32_t buscaAmostra(uint8_t, uint32_t) { return 0; }
uint32_t tamanhoArquivoSensor(uint8_t) { return 0; }
ResultadoLinha leLinhaSensor(uint8_t, uint32_t, char*, LinhaCsv&, uint32_t*) { return LINHA_FIM; }
void aplicaNumeracao(uint32_t base, uint32_t) { g_aplicaNumeracaoCalls++; g_ultimaBaseNumeracao = base; }
ResultadoI2C recuperaI2C(TwoWire&, uint8_t, uint8_t) { return I2C_LIVRE; }
const char* textoResultadoI2C(ResultadoI2C) { return "ok"; }
bool modoDegradado() { return false; }
int montaCabecalhoLote(char*, size_t, const char*) { return 0; }
int montaLinhaLote(char*, size_t, const LinhaCsv&) { return 0; }
bool montaTelemetriaCsv(char*, size_t, const char*, const LinhaCsv&) { return false; }
uint32_t uptimeSegundos() { return g_mockMillis / 1000; }

static bool semFalha(uint8_t) { return false; }
static const Sensor s0 = {"energia", "energia", "energia.csv", "", 0, nullptr, nullptr, nullptr, nullptr, nullptr, semFalha};
static const Sensor s1 = {"vazamento", "vazamento", "vaz.csv", "", 0, nullptr, nullptr, nullptr, nullptr, nullptr, semFalha};
static const Sensor s2 = {"ambiente", "ambiente", "amb.csv", "", 0, nullptr, nullptr, nullptr, nullptr, nullptr, semFalha};
static const Sensor s3 = {"presenca", "presenca", "pres.csv", "", 0, nullptr, nullptr, nullptr, nullptr, nullptr, semFalha};
static const Sensor s4 = {"vibracao", "vibracao", "vib.csv", "", 0, nullptr, nullptr, nullptr, nullptr, nullptr, semFalha};
static const Sensor s5 = {"ultrassom", "ultrassom", "ult.csv", "", 0, nullptr, nullptr, nullptr, nullptr, nullptr, semFalha};
const Sensor* const SENSORES[NUM_SENSORES] = {&s0, &s1, &s2, &s3, &s4, &s5};
const char* const TELAS_PENDENTES[] = {""};
const uint8_t NUM_TELAS_PENDENTES = 0;

static void simulaWifiGotIp() {
  WiFiEventInfo_t info = {};
  WiFi.eventCb(ARDUINO_EVENT_WIFI_STA_CONNECTED, info);
  WiFi.eventCb(ARDUINO_EVENT_WIFI_STA_GOT_IP, info);
}
static void simulaWifiDesconectado(uint8_t reason = 1) {
  WiFiEventInfo_t info = {};
  info.wifi_sta_disconnected.reason = reason;
  WiFi.eventCb(ARDUINO_EVENT_WIFI_STA_DISCONNECTED, info);
}
static void simulaMqttConectado() {
  esp_mqtt_event_t ev = {};
  g_mqtt.handler(nullptr, nullptr, MQTT_EVENT_CONNECTED, &ev);
}
static void simulaMqttDesconectado() {
  esp_mqtt_event_t ev = {};
  g_mqtt.handler(nullptr, nullptr, MQTT_EVENT_DISCONNECTED, &ev);
}
static void simulaSuback(int msgId, uint8_t returnCode = 0x01) {
  esp_mqtt_event_t ev = {};
  ev.msg_id = msgId;
  char rc = (char)returnCode;
  ev.data = &rc;
  ev.data_len = 1;
  g_mqtt.handler(nullptr, nullptr, MQTT_EVENT_SUBSCRIBED, &ev);
}
static void simulaMqttMsg(const char* topic, const char* data, bool retain = false,
                          int totalLen = -1, int offset = 0, int dataLen = -1) {
  esp_mqtt_event_t ev = {};
  ev.topic = topic;
  ev.topic_len = (int)strlen(topic);
  ev.data = data;
  ev.data_len = dataLen >= 0 ? dataLen : (data ? (int)strlen(data) : 0);
  ev.total_data_len = totalLen >= 0 ? totalLen : ev.data_len;
  ev.current_data_offset = offset;
  ev.retain = retain;
  g_mqtt.handler(nullptr, nullptr, MQTT_EVENT_DATA, &ev);
}

static const char* T_LED = "jll/predio-01/bancada-01/comando";
static const char* T_BUZ = "jll/predio-01/bancada-01/comando/buzzer";
static const char* T_SYNC = "jll/predio-01/bancada-01/sync/resposta";
static const char* T_STATUS = "jll/predio-01/bancada-01/status";
static const char* T_EV_CMD = "jll/predio-01/bancada-01/evento/comando";

static int g_passou = 0;
#define CHECK(cond, msg) do { \
  if (!(cond)) { fprintf(stderr, "FAIL: %s (line %d)\n", msg, __LINE__); exit(1); } \
  g_passou++; \
} while (0)

int main() {
  iniciaLeds();
  iniciaBuzzer();
  iniciaRede();
  iniciaEnvio();

  // 1. TLS CA certificate configured on MQTT client (usa segredos.example.h no build de teste)
  CHECK(g_mqtt.lastCfg.broker.verification.certificate != nullptr &&
        strstr(g_mqtt.lastCfg.broker.verification.certificate, "BEGIN CERTIFICATE") != nullptr,
        "TLS CA cert configurado");

  // 2. SUBACK confirmation: online only after all 3 SUBACKs accepted, sempre via enqueue (nao bloqueante)
  simulaWifiGotIp();
  g_mqtt.published.clear();
  g_mqtt.subscribedTopics.clear();
  g_mqtt.blockingPublishCalls = 0;
  simulaMqttConectado();
  CHECK(g_mqtt.subscribedTopics.size() == 3, "Assina 3 topicos");
  CHECK(!canalComandoPronto(), "Canal NAO pronto antes dos SUBACKs");
  CHECK(g_mqtt.published.empty(), "NAO publica online antes dos SUBACKs");
  simulaSuback(100, 0x01);
  simulaSuback(101, 0x01);
  CHECK(!canalComandoPronto(), "Canal NAO pronto com apenas 2/3 SUBACKs");
  simulaSuback(102, 0x01);
  CHECK(canalComandoPronto(), "Canal pronto apos 3/3 SUBACKs");
  CHECK(!g_mqtt.published.empty() && g_mqtt.published.back().topic == T_STATUS &&
        g_mqtt.published.back().payload == "online",
        "Publicou status=online apos 3/3 SUBACKs");
  CHECK(g_mqtt.blockingPublishCalls == 0, "Nenhuma chamada bloqueante esp_mqtt_client_publish no SUBACK");

  // 3. SUBACK rejection (0x80) publishes sem_comando
  simulaMqttDesconectado();
  g_mqtt.published.clear();
  g_mqtt.nextMsgId = 200;
  simulaMqttConectado();
  simulaSuback(200, 0x01);
  simulaSuback(201, 0x80);   // broker recusou assinatura do buzzer
  simulaSuback(202, 0x01);
  CHECK(!canalComandoPronto(), "Canal NAO pronto quando broker recusa 1 assinatura");
  CHECK(!g_mqtt.published.empty() && g_mqtt.published.back().topic == T_STATUS &&
        g_mqtt.published.back().payload == "sem_comando",
        "Publicou status=sem_comando ao recusar SUBACK");

  // 4. [A2] SUBACK timeout (PRAZO_SUBACK_MS) enfileira sem_comando sem bloquear o loop()
  simulaMqttDesconectado();
  g_mqtt.published.clear();
  g_mqtt.nextMsgId = 300;
  g_mockMillis = 5000;
  simulaMqttConectado();
  simulaSuback(300, 0x01);   // faltam 2 SUBACKs
  atualizaRede(14999);
  CHECK(g_mqtt.published.empty(), "Ainda dentro do prazo de SUBACK");
  atualizaRede(15000);
  CHECK(!canalComandoPronto(), "Canal NAO pronto apos timeout SUBACK");
  CHECK(!g_mqtt.published.empty() && g_mqtt.published.back().topic == T_STATUS &&
        g_mqtt.published.back().payload == "sem_comando",
        "Publicou status=sem_comando ao vencer PRAZO_SUBACK_MS");
  CHECK(g_mqtt.blockingPublishCalls == 0, "[A2] Timeout de SUBACK no loop() usou enqueue nao bloqueante");

  // Reconecta normalmente para os testes de comandos
  simulaMqttDesconectado();
  g_mqtt.nextMsgId = 400;
  simulaMqttConectado();
  simulaSuback(400, 0x01);
  simulaSuback(401, 0x01);
  simulaSuback(402, 0x01);
  CHECK(canalComandoPronto(), "Reconectado com canal pronto");

  // 5. Isolamento por topico
  g_mqtt.published.clear();
  g_ledAlertaLigado = false;
  g_pinState[PINO_BUZZER] = LOW;
  simulaMqttMsg(T_LED, "{\"comando\":\"buzzer\",\"acao\":\"on\",\"alerta_id\":\"x1\"}");
  tratarMensagemRecebida();
  CHECK(g_pinState[PINO_BUZZER] == LOW, "Buzzer enviado no topico LED bloqueado");
  CHECK(!g_mqtt.published.empty() && g_mqtt.published.back().topic == T_EV_CMD &&
        g_mqtt.published.back().payload.find("\"motivo\":\"topico_incompativel\"") != std::string::npos &&
        g_mqtt.published.back().payload.find("\"origem\":\"led\"") != std::string::npos,
        "Auditoria registrou topico_incompativel em evento/comando");

  g_mqtt.published.clear();
  simulaMqttMsg(T_BUZ, "{\"comando\":\"led_alerta\",\"acao\":\"ligar\"}");
  tratarMensagemRecebida();
  CHECK(!g_ledAlertaLigado, "LED enviado no topico buzzer bloqueado");
  CHECK(!g_mqtt.published.empty() && g_mqtt.published.back().payload.find("\"origem\":\"buzzer\"") != std::string::npos,
        "Auditoria registrou origem=buzzer");

  // 6. Mensagens retidas (defesa em profundidade)
  simulaMqttMsg(T_LED, "{\"comando\":\"led_alerta\",\"acao\":\"ligar\"}", true);
  tratarMensagemRecebida();
  CHECK(g_ledAlertaLigado, "LED retido restaurado");

  g_mqtt.published.clear();
  simulaMqttMsg(T_BUZ, "{\"comando\":\"buzzer\",\"acao\":\"on\",\"alerta_id\":\"ret1\"}", true);
  tratarMensagemRecebida();
  CHECK(g_pinState[PINO_BUZZER] == LOW, "Buzzer ON retido bloqueado na reconexao");
  CHECK(!g_mqtt.published.empty() && g_mqtt.published.back().payload.find("\"motivo\":\"retido_transitorio\"") != std::string::npos,
        "Auditoria registrou retido_transitorio");

  g_mqtt.published.clear();
  simulaMqttMsg(T_BUZ, "{\"comando\":\"buzzer\",\"acao\":\"bipe\",\"vezes\":2,\"alerta_id\":\"ret2\"}", true);
  tratarMensagemRecebida();
  CHECK(g_pinState[PINO_BUZZER] == LOW, "Bipe retido bloqueado na reconexao");

  // 7. Janela temporal TTL (ts)
  uint32_t agoraEpoch = (uint32_t)time(nullptr);
  char buf[160];
  g_mqtt.published.clear();
  snprintf(buf, sizeof(buf), "{\"comando\":\"buzzer\",\"acao\":\"bipe\",\"alerta_id\":\"exp1\",\"ts\":%lu}", (unsigned long)(agoraEpoch - 61));
  simulaMqttMsg(T_BUZ, buf, false);
  tratarMensagemRecebida();
  CHECK(g_pinState[PINO_BUZZER] == LOW, "Bipe expirado (61s atras) bloqueado");
  CHECK(!g_mqtt.published.empty() && g_mqtt.published.back().payload.find("\"motivo\":\"comando_expirado\"") != std::string::npos,
        "Auditoria registrou comando_expirado");

  g_mqtt.published.clear();
  snprintf(buf, sizeof(buf), "{\"comando\":\"buzzer\",\"acao\":\"on\",\"alerta_id\":\"fut1\",\"ts\":%lu}", (unsigned long)(agoraEpoch + 65));
  simulaMqttMsg(T_BUZ, buf, false);
  tratarMensagemRecebida();
  CHECK(g_pinState[PINO_BUZZER] == LOW, "Buzzer com ts futuro (+65s) bloqueado");
  CHECK(!g_mqtt.published.empty() && g_mqtt.published.back().payload.find("\"motivo\":\"timestamp_futuro\"") != std::string::npos,
        "Auditoria registrou timestamp_futuro");

  g_mqtt.published.clear();
  simulaMqttMsg(T_BUZ, "{\"comando\":\"buzzer\",\"acao\":\"bipe\",\"ts\":\"abc\"}", false);
  tratarMensagemRecebida();
  CHECK(g_pinState[PINO_BUZZER] == LOW, "ts nao numerico bloqueado");
  CHECK(!g_mqtt.published.empty() && g_mqtt.published.back().payload.find("\"motivo\":\"ts_invalido\"") != std::string::npos,
        "Auditoria registrou ts_invalido");

  // 8. Deduplicacao de bipe + desligamento offline em 5s com log
  g_mockMillis = 20000;
  snprintf(buf, sizeof(buf), "{\"comando\":\"buzzer\",\"acao\":\"bipe\",\"vezes\":2,\"alerta_id\":\"bipe-A\",\"ts\":%lu}", (unsigned long)agoraEpoch);
  simulaMqttMsg(T_BUZ, buf, false);
  tratarMensagemRecebida();
  CHECK(g_pinState[PINO_BUZZER] == HIGH && modoBuzzer() == BUZZER_AVISO, "Bipe valido acionado");

  simulaMqttDesconectado();
  simulaWifiDesconectado();
  Serial.clear();
  atualizaBuzzer(24999);
  CHECK(modoBuzzer() == BUZZER_AVISO, "Bipe ainda ativo aos 4999 ms");
  atualizaBuzzer(25000);
  CHECK(modoBuzzer() == BUZZER_DESLIGADO && g_pinState[PINO_BUZZER] == LOW, "Bipe desligou em 5000 ms mesmo OFFLINE");
  CHECK(Serial.log.find("saida=LOW, wifi=OFF, mqtt=OFF") != std::string::npos, "Serial registrou tempo, saida=LOW e rede OFF no bipe");

  simulaWifiGotIp();
  g_mqtt.nextMsgId = 500;
  simulaMqttConectado();
  simulaSuback(500, 0x01); simulaSuback(501, 0x01); simulaSuback(502, 0x01);
  g_mqtt.published.clear();
  simulaMqttMsg(T_BUZ, buf, false);
  tratarMensagemRecebida();
  CHECK(g_pinState[PINO_BUZZER] == LOW && modoBuzzer() == BUZZER_DESLIGADO, "Replay de bipe-A bloqueado");
  CHECK(!g_mqtt.published.empty() && g_mqtt.published.back().payload.find("\"motivo\":\"bipe_duplicado\"") != std::string::npos,
        "Auditoria registrou bipe_duplicado");

  // 9. Buffer circular de alertas Criticos (A -> B -> A) + [A1] replay de crit-A NAO interrompe bipe ativo
  g_mockMillis = 30000;
  snprintf(buf, sizeof(buf), "{\"comando\":\"buzzer\",\"acao\":\"on\",\"alerta_id\":\"crit-A\",\"ts\":%lu}", (unsigned long)agoraEpoch);
  simulaMqttMsg(T_BUZ, buf, false);
  tratarMensagemRecebida();
  CHECK(buzzerLigado() && g_pinState[PINO_BUZZER] == HIGH, "Critico A acionou buzzer");
  simulaMqttDesconectado();
  simulaWifiDesconectado();
  Serial.clear();
  atualizaBuzzer(35000);
  CHECK(!buzzerLigado() && g_pinState[PINO_BUZZER] == LOW, "Critico A desligou em 5000 ms OFFLINE");
  CHECK(Serial.log.find("5000 ms (saida=LOW, wifi=OFF, mqtt=OFF") != std::string::npos, "Serial registrou desligamento offline critico");

  simulaWifiGotIp();
  g_mqtt.nextMsgId = 520;
  simulaMqttConectado();
  simulaSuback(520, 0x01); simulaSuback(521, 0x01); simulaSuback(522, 0x01);

  g_mockMillis = 40000;
  snprintf(buf, sizeof(buf), "{\"comando\":\"buzzer\",\"acao\":\"on\",\"alerta_id\":\"crit-B\",\"ts\":%lu}", (unsigned long)agoraEpoch);
  simulaMqttMsg(T_BUZ, buf, false);
  tratarMensagemRecebida();
  CHECK(buzzerLigado(), "Critico B acionou buzzer");
  atualizaBuzzer(45000);
  CHECK(!buzzerLigado() && g_pinState[PINO_BUZZER] == LOW, "Critico B concluiu em 5000 ms");

  // [A1] Inicia bipe legitimo e envia replay de crit-A: bipe NAO deve ser interrompido!
  g_mockMillis = 46000;
  snprintf(buf, sizeof(buf), "{\"comando\":\"buzzer\",\"acao\":\"bipe\",\"vezes\":2,\"alerta_id\":\"bipe-B\",\"ts\":%lu}", (unsigned long)agoraEpoch);
  simulaMqttMsg(T_BUZ, buf, false);
  tratarMensagemRecebida();
  CHECK(modoBuzzer() == BUZZER_AVISO && g_pinState[PINO_BUZZER] == HIGH, "Bipe B ativo antes do replay");
  g_mqtt.published.clear();
  snprintf(buf, sizeof(buf), "{\"comando\":\"buzzer\",\"acao\":\"on\",\"alerta_id\":\"crit-A\",\"ts\":%lu}", (unsigned long)agoraEpoch);
  simulaMqttMsg(T_BUZ, buf, false);
  tratarMensagemRecebida();
  CHECK(modoBuzzer() == BUZZER_AVISO && g_pinState[PINO_BUZZER] == HIGH, "[A1] Replay de crit-A NAO interrompeu bipe legitimo em curso");
  CHECK(!g_mqtt.published.empty() && g_mqtt.published.back().payload.find("\"motivo\":\"alerta_ja_concluido\"") != std::string::npos,
        "[A1] Replay de crit-A auditado como alerta_ja_concluido");
  atualizaBuzzer(51000);
  CHECK(modoBuzzer() == BUZZER_DESLIGADO && g_pinState[PINO_BUZZER] == LOW, "Bipe B concluiu apos 5 s");

  // 10. [M2] Fragmentados e payloads > 128 B NAO ocupam filaComandos, NAO expulsam comandos validos e NAO duplicam contagem
  g_mqtt.published.clear();
  g_ledAlertaLigado = false;
  uint32_t perdidosAntes = comandosPerdidos();
  simulaMqttMsg(T_LED, "{\"comando\":\"led_alerta\",\"acao\":\"ligar\"}");
  std::string big(140, 'a');
  for (int k = 0; k < 5; k++) simulaMqttMsg(T_LED, big.c_str(), false, 140, 0, 140);
  for (int k = 0; k < 5; k++) simulaMqttMsg(T_BUZ, "{\"comando\":\"buzzer\"", false, 45, 0, 20);
  tratarMensagemRecebida();
  CHECK(g_ledAlertaLigado, "[M2] Rajada de 10 payloads malformados NAO expulsou comando valido da fila");
  CHECK(comandosPerdidos() - perdidosAntes == 10, "[M2] Contagem exata de 10 descartes sem duplicacao");
  CHECK(!g_mqtt.published.empty() && g_mqtt.published.back().payload.find("\"descartados\":10") != std::string::npos,
        "[M2] Auditoria reportou exatamente 10 descartes no lote");

  // Fila de 4 posicoes cheia com comandos validos: ultimo (desligar) vence -> estado seguro!
  g_mqtt.published.clear();
  g_ledAlertaLigado = true;
  simulaMqttMsg(T_LED, "{\"comando\":\"led_alerta\",\"acao\":\"ligar\"}");
  simulaMqttMsg(T_LED, "{\"comando\":\"led_alerta\",\"acao\":\"ligar\"}");
  simulaMqttMsg(T_LED, "{\"comando\":\"led_alerta\",\"acao\":\"ligar\"}");
  simulaMqttMsg(T_LED, "{\"comando\":\"led_alerta\",\"acao\":\"ligar\"}");
  simulaMqttMsg(T_LED, "{\"comando\":\"led_alerta\",\"acao\":\"desligar\"}");
  tratarMensagemRecebida();
  CHECK(!g_ledAlertaLigado, "Fila cheia manteve ultimo comando (desligar -> estado seguro)");
  CHECK(!g_mqtt.published.empty() && g_mqtt.published.back().payload.find("\"motivo\":\"fila_cheia\"") != std::string::npos,
        "Auditoria registrou fila_cheia");

  // 11. Sincronizacao: rejeita retida, fora da janela e pedido errado; aceita pedido exato
  g_mqtt.published.clear();
  atualizaEnvio(55000);
  uint32_t pedidoEnviado = 0;
  for (auto& m : g_mqtt.published) {
    if (m.topic.find("/sync/pedido") != std::string::npos) {
      const char* pos = strstr(m.payload.c_str(), "\"pedido\":");
      if (pos) pedidoEnviado = (uint32_t)strtoul(pos + 9, nullptr, 10);
    }
  }
  CHECK(pedidoEnviado != 0, "Envio publicou sync/pedido com nonce != 0");
  int callsAntes = g_aplicaNumeracaoCalls;
  snprintf(buf, sizeof(buf), "{\"pedido\":%lu,\"boot_id\":1,\"sensores\":{}}", (unsigned long)pedidoEnviado);
  simulaMqttMsg(T_SYNC, buf, true);
  tratarMensagemRecebida();
  CHECK(g_aplicaNumeracaoCalls == callsAntes, "sync/resposta retida bloqueada");

  snprintf(buf, sizeof(buf), "{\"pedido\":%lu,\"boot_id\":1,\"sensores\":{}}", (unsigned long)(pedidoEnviado + 1));
  simulaMqttMsg(T_SYNC, buf, false);
  tratarMensagemRecebida();
  CHECK(g_aplicaNumeracaoCalls == callsAntes, "sync/resposta com pedido errado bloqueada");

  snprintf(buf, sizeof(buf), "{\"pedido\":%lu,\"boot_id\":1,\"sensores\":{\"energia\":{\"ultima\":42}}}", (unsigned long)pedidoEnviado);
  simulaMqttMsg(T_SYNC, buf, false);
  tratarMensagemRecebida();
  CHECK(g_aplicaNumeracaoCalls == callsAntes + 1 && g_ultimaBaseNumeracao == 42, "sync/resposta valida aceita");

  Serial.clear();
  simulaMqttMsg(T_SYNC, buf, false);
  tratarMensagemRecebida();
  CHECK(g_aplicaNumeracaoCalls == callsAntes + 1, "Replay de sync/resposta fora da janela bloqueado");
  CHECK(Serial.log.find("fora da janela de espera") != std::string::npos, "Serial logou sync fora da janela");

  // 12. Portal Wi-Fi: 128-bit token, AP-only, [M3] Host obrigatorio em GET e POST, Origin/Referer, 405, sem CSS .b2
  g_mockMillis = 60000;
  alternaPortal(60000);
  CHECK(portalAberto(), "Portal aberto");
  std::string tok = tokenPortal();
  CHECK(tok.size() == 32, "Token do portal tem 32 hex (128 bits)");
  CHECK(tokenPortalValido(tok.c_str()), "Token valido aceito");
  CHECK(!tokenPortalValido("00000000000000000000000000000000"), "Token errado rejeitado");
  CHECK(!tokenPortalValido("curto"), "Token curto rejeitado");
  CHECK(g_lastPortalServer != nullptr, "WebServer do portal instanciado");

  IPAddress apIp(4, 3, 2, 1);
  IPAddress staIp(192, 168, 1, 50);

  g_lastPortalServer->dispatch(HTTP_GET, "/", staIp, {{"Host", "4.3.2.1"}});
  CHECK(g_lastPortalServer->lastStatus == 403, "Portal recusa acesso pela interface STA");

  // [M3] GET / e GET /status com Host externo (DNS rebinding) redirecionam sem vazar HTML nem token!
  g_lastPortalServer->dispatch(HTTP_GET, "/", apIp, {{"Host", "atacante.example"}});
  CHECK(g_lastPortalServer->lastStatus == 302 && g_lastPortalServer->respHeaders["Location"] == "http://4.3.2.1/" &&
        g_lastPortalServer->lastBody.find(tok) == std::string::npos,
        "[M3] GET / com Host divergente redireciona sem vazar token");
  g_lastPortalServer->dispatch(HTTP_GET, "/status", apIp, {{"Host", "atacante.example"}});
  CHECK(g_lastPortalServer->lastStatus == 302 && g_lastPortalServer->respHeaders["Location"] == "http://4.3.2.1/",
        "[M3] GET /status com Host divergente redireciona");

  // GET / valido com Host 4.3.2.1 -> 200 com cabecalhos defensivos, token e sem CSS residual .b2
  g_lastPortalServer->dispatch(HTTP_GET, "/", apIp, {{"Host", "4.3.2.1"}});
  CHECK(g_lastPortalServer->lastStatus == 200, "GET / no AP retorna 200");
  CHECK(g_lastPortalServer->respHeaders["X-Frame-Options"] == "DENY", "Header X-Frame-Options: DENY");
  CHECK(g_lastPortalServer->respHeaders["X-Content-Type-Options"] == "nosniff", "Header nosniff");
  CHECK(g_lastPortalServer->respHeaders["Cache-Control"].find("no-store") != std::string::npos, "Header Cache-Control no-store");
  CHECK(g_lastPortalServer->respHeaders["Content-Security-Policy"].find("frame-ancestors 'none'") != std::string::npos, "Header CSP");
  CHECK(g_lastPortalServer->lastBody.find("action='/procurar'") != std::string::npos, "HTML usa POST /procurar");
  CHECK(g_lastPortalServer->lastBody.find(tok) != std::string::npos, "HTML inclui token de 32 hex");
  CHECK(g_lastPortalServer->lastBody.find(".b2{") == std::string::npos, "[B3] CSS residual .b2 removido");

  // GET em rotas mutaveis -> 405
  g_lastPortalServer->dispatch(HTTP_GET, "/salvar", apIp, {{"Host", "4.3.2.1"}});
  CHECK(g_lastPortalServer->lastStatus == 405 && g_lastPortalServer->respHeaders["Allow"] == "POST", "GET /salvar -> 405");
  int scansAntes = WiFi.scanCalls;
  g_lastPortalServer->dispatch(HTTP_GET, "/procurar", apIp, {{"Host", "4.3.2.1"}});
  CHECK(g_lastPortalServer->lastStatus == 405 && WiFi.scanCalls == scansAntes, "GET /procurar -> 405 sem scan");
  g_lastPortalServer->dispatch(HTTP_GET, "/novo", apIp, {{"Host", "4.3.2.1"}});
  CHECK(g_lastPortalServer->lastStatus == 405, "GET /novo -> 405");

  // [M3] POST /salvar sem cabecalho Host (HTTP/1.0) -> 403 mesmo com token!
  g_lastPortalServer->dispatch(HTTP_POST, "/salvar", apIp, {}, {{"t", tok}, {"ssid_digitado", "NovaRede"}, {"senha", "12345678"}});
  CHECK(g_lastPortalServer->lastStatus == 403 && situacaoTeste().resultado == TESTE_PARADO,
        "[M3] POST /salvar sem Host recusado com 403");

  // POST /salvar sem token, com Origin externo, Origin: null, Host errado -> 403
  g_lastPortalServer->dispatch(HTTP_POST, "/salvar", apIp, {{"Host", "4.3.2.1"}, {"Origin", "http://4.3.2.1"}},
                               {{"ssid_digitado", "NovaRede"}, {"senha", "12345678"}});
  CHECK(g_lastPortalServer->lastStatus == 403 && situacaoTeste().resultado == TESTE_PARADO, "POST /salvar sem token recusado");
  g_lastPortalServer->dispatch(HTTP_POST, "/salvar", apIp, {{"Host", "4.3.2.1"}, {"Origin", "https://atacante.example"}},
                               {{"t", tok}, {"ssid_digitado", "NovaRede"}, {"senha", "12345678"}});
  CHECK(g_lastPortalServer->lastStatus == 403, "POST /salvar com Origin externo recusado");
  g_lastPortalServer->dispatch(HTTP_POST, "/salvar", apIp, {{"Host", "4.3.2.1"}, {"Origin", "null"}},
                               {{"t", tok}, {"ssid_digitado", "NovaRede"}, {"senha", "12345678"}});
  CHECK(g_lastPortalServer->lastStatus == 403, "POST /salvar com Origin: null recusado");
  g_lastPortalServer->dispatch(HTTP_POST, "/salvar", apIp, {{"Host", "evil.local"}, {"Origin", "http://4.3.2.1"}},
                               {{"t", tok}, {"ssid_digitado", "NovaRede"}, {"senha", "12345678"}});
  CHECK(g_lastPortalServer->lastStatus == 403, "POST /salvar com Host DNS-rebinding recusado");

  // POST /procurar autenticado -> 303 + scan
  g_lastPortalServer->dispatch(HTTP_POST, "/procurar", apIp, {{"Host", "4.3.2.1"}, {"Origin", "http://4.3.2.1"}}, {{"t", tok}});
  CHECK(g_lastPortalServer->lastStatus == 303 && WiFi.scanCalls == scansAntes + 1, "POST /procurar autenticado aceito");

  // [B3] Timeout de SUBACK durante ETAPA_BROKER no portal reporta FALHA_BROKER (nao FALHA_ASSINATURA)
  g_lastPortalServer->dispatch(HTTP_POST, "/salvar", apIp, {{"Host", "4.3.2.1"}, {"Origin", "http://4.3.2.1"}},
                               {{"t", tok}, {"ssid_digitado", "RedeSemSuback"}, {"senha", "SenhaForte99"}});
  CHECK(g_lastPortalServer->lastStatus == 303 && situacaoTeste().resultado == TESTE_ANDAMENTO, "Teste iniciado");
  simulaWifiGotIp();
  g_mockMillis = 61000; atualizaRede(61000);
  g_mockMillis = 61100; atualizaRede(61100);
  g_mqtt.nextMsgId = 580;
  simulaMqttConectado();
  g_mockMillis = 71100; atualizaRede(71100);   // estoura PRAZO_SUBACK_MS sem nenhum SUBACK
  CHECK(situacaoTeste().resultado == TESTE_FALHOU && situacaoTeste().motivo == FALHA_BROKER,
        "[B3] Timeout SUBACK no portal sinalizou FALHA_BROKER (nao FALHA_ASSINATURA)");

  // Volta ao formulario via POST /novo autenticado e conclui teste valido com gravacao atomica na NVS
  g_lastPortalServer->dispatch(HTTP_POST, "/novo", apIp, {{"Host", "4.3.2.1"}, {"Origin", "http://4.3.2.1"}}, {{"t", tok}});
  CHECK(g_lastPortalServer->lastStatus == 303 && situacaoTeste().resultado == TESTE_PARADO, "POST /novo reiniciou formulario");

  g_lastPortalServer->dispatch(HTTP_POST, "/salvar", apIp, {{"Host", "4.3.2.1"}, {"Origin", "http://4.3.2.1"}},
                               {{"t", tok}, {"ssid_digitado", "RedeLab24"}, {"senha", "SenhaForte99"}});
  CHECK(g_lastPortalServer->lastStatus == 303 && situacaoTeste().resultado == TESTE_ANDAMENTO, "POST /salvar valido aceito");
  simulaWifiGotIp();
  g_mockMillis = 72000; atualizaRede(72000);
  g_mockMillis = 72100; atualizaRede(72100);
  g_mqtt.nextMsgId = 600;
  simulaMqttConectado();
  simulaSuback(600, 0x01); simulaSuback(601, 0x01); simulaSuback(602, 0x01);
  g_mockMillis = 73000; atualizaRede(73000);
  CHECK(situacaoTeste().resultado == TESTE_OK, "Teste da rede concluido com sucesso");
  CHECK(g_nvsStore["rede_wifi"].count("rede") == 1, "Gravacao atomica unica na NVS (chave 'rede')");
  CHECK(!tokenPortalValido(tok.c_str()), "Token antigo invalidado apos salvar rede");
  CHECK(g_mqtt.blockingPublishCalls == 0, "Zero chamadas bloqueantes esp_mqtt_client_publish em toda a suite");

  printf("ALL %d FIRMWARE SECURITY C++ ASSERTIONS PASSED!\n", g_passou);
  return 0;
}
