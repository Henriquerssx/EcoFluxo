#include <Arduino.h>
#include <math.h>
#include <ctype.h>
#include <string.h>
#include "config.h"
#include "armazenamento.h"
#include "hora.h"
#include "rede.h"
#include "reinicio.h"
#include "sensores.h"
#include "telemetria.h"

static const size_t TAM_PAYLOAD = TAM_PAYLOAD_TELEMETRIA;

// Escreve o valor com as casas da medicao. NaN ou infinito nao existem em JSON: viram 0, e a
// medicao vai com STATUS_SENSOR_FAULT (o CSV continua com "nan"). Retorna false nesse caso.
static bool formataValor(char* destino, size_t tamanho, const Medicao& m) {
  if (isfinite(m.valor)) {
    snprintf(destino, tamanho, "%.*f", m.casas, m.valor);
    return true;
  }
  snprintf(destino, tamanho, "0");
  return false;
}

// true se o texto gravado no CSV ja e um numero JSON valido (ex.: "-12.30", "0").
static bool numeroJson(const char* s) {
  if (*s == '-') s++;
  if (!isdigit((unsigned char)*s)) return false;
  while (isdigit((unsigned char)*s)) s++;
  if (*s == '.') {
    s++;
    if (!isdigit((unsigned char)*s)) return false;
    while (isdigit((unsigned char)*s)) s++;
  }
  return *s == 0;
}

// true se o texto e NaN ou infinito como o printf grava ("nan", "-nan", "inf", "-inf").
static bool naoFinito(const char* s) {
  if (*s == '-' || *s == '+') s++;
  return strcasecmp(s, "nan") == 0 || strcasecmp(s, "inf") == 0;
}

// Monta o JSON de uma medicao. Os textos (ids, tipos, unidades e timestamp) sao constantes do
// firmware, sem aspas nem barras, entao nao precisam de escape.
static bool montaTelemetria(char* destino, size_t tamanho, const Ciclo& c, const Sensor* s,
                            bool falha, const Medicao& m) {
  char valor[24];
  if (!formataValor(valor, sizeof(valor), m)) falha = true;
  int n = snprintf(destino, tamanho,
                   "{\"device_id\":\"%s\",\"sensor_id\":\"%s\",\"timestamp_coleta\":\"%s\","
                   "\"tipo_medicao\":\"%s\",\"valor\":%s,\"unidade\":\"%s\",\"status\":\"%s\","
                   "\"pulsos\":%lu,\"amostra\":%lu,\"boot_id\":%lu,\"uptime_s\":%lu,"
                   "\"hora_valida\":%s}",
                   DEVICE_ID, s->id, c.timestamp, m.tipo, valor, m.unidade,
                   falha ? STATUS_FALHA : STATUS_NORMAL, (unsigned long)m.pulsos,
                   (unsigned long)c.amostra, (unsigned long)bootAtual(),
                   (unsigned long)c.uptimeS, c.horaValida ? "true" : "false");
  return n > 0 && (size_t)n < tamanho;   // truncado seria JSON invalido: nao publica
}

// Campos de uma linha do CSV ja prontos para o JSON (decisoes 10 e 12 do plano de envio).
struct CamposJson {
  const char* valor;
  const char* timestamp;
  bool falha;
  bool horaValida;
  char ts[26];   // hora recalculada, quando houver
};

// NaN/infinito vira 0 com falha; linha deste boot sem hora recebe a hora recalculada pelo uptime.
// false se o valor gravado nao for numero nem NaN/infinito (linha corrompida).
static bool preparaCampos(const LinhaCsv& l, CamposJson& c) {
  c.valor = l.valor;
  c.falha = strcmp(l.status, STATUS_FALHA) == 0;
  if (!numeroJson(c.valor)) {
    if (!naoFinito(c.valor)) return false;
    c.valor = "0";
    c.falha = true;
  }
  c.timestamp = l.timestamp;
  c.horaValida = l.horaValida;
  if (!c.horaValida && l.boot == bootAtual() && horaDoUptime(l.uptimeS, c.ts, sizeof(c.ts))) {
    c.timestamp = c.ts;
    c.horaValida = true;
  }
  return true;
}

int montaLinhaLote(char* destino, size_t tamanho, const LinhaCsv& l) {
  CamposJson c;
  if (!preparaCampos(l, c)) return -1;
  int n = snprintf(destino, tamanho, "[%lu,%lu,%lu,\"%s\",%d,\"%s\",%s,\"%s\",\"%s\",%lu]",
                   (unsigned long)l.amostra, (unsigned long)l.boot, (unsigned long)l.uptimeS,
                   c.timestamp, c.horaValida ? 1 : 0, l.tipo, c.valor, l.unidade,
                   c.falha ? STATUS_FALHA : STATUS_NORMAL, (unsigned long)l.pulsos);
  return n > 0 && (size_t)n < tamanho ? n : 0;
}

int montaCabecalhoLote(char* destino, size_t tamanho, const char* sensorId) {
  int n = snprintf(destino, tamanho,
                   "{\"device_id\":\"%s\",\"sensor_id\":\"%s\",\"colunas\":[\"amostra\",\"boot_id\","
                   "\"uptime_s\",\"timestamp_coleta\",\"hora_valida\",\"tipo_medicao\",\"valor\","
                   "\"unidade\",\"status\",\"pulsos\"],\"linhas\":[",
                   DEVICE_ID, sensorId);
  return n > 0 && (size_t)n < tamanho ? n : 0;
}

bool montaTelemetriaCsv(char* destino, size_t tamanho, const char* sensorId, const LinhaCsv& l) {
  CamposJson c;
  if (!preparaCampos(l, c)) return false;
  const char* valor = c.valor;
  const char* timestamp = c.timestamp;
  bool falha = c.falha;
  bool horaValida = c.horaValida;
  int n = snprintf(destino, tamanho,
                   "{\"device_id\":\"%s\",\"sensor_id\":\"%s\",\"timestamp_coleta\":\"%s\","
                   "\"tipo_medicao\":\"%s\",\"valor\":%s,\"unidade\":\"%s\",\"status\":\"%s\","
                   "\"pulsos\":%lu,\"amostra\":%lu,\"boot_id\":%lu,\"uptime_s\":%lu,"
                   "\"hora_valida\":%s}",
                   DEVICE_ID, sensorId, timestamp, l.tipo, valor, l.unidade,
                   falha ? STATUS_FALHA : STATUS_NORMAL, (unsigned long)l.pulsos,
                   (unsigned long)l.amostra, (unsigned long)l.boot, (unsigned long)l.uptimeS,
                   horaValida ? "true" : "false");
  return n > 0 && (size_t)n < tamanho;
}

uint8_t totalMedicoes(const Leitura* leituras) {
  uint8_t total = 0;
  for (uint8_t i = 0; i < NUM_SENSORES; i++) total += leituras[i].n;
  return total;
}

uint8_t publicarSensores(const Ciclo& c, const Leitura* leituras) {
  if (!mqttConectado()) return 0;   // sem cartao e sem broker, o ciclo se perde
  char payload[TAM_PAYLOAD];
  uint8_t enviadas = 0;
  // Primeira publicacao pela RAM neste boot: o motivo do reinicio vai antes, como a primeira linha
  // do boot no cartao. Sem cartao, so assim a plataforma registra o boot em device_boots e se sabe
  // se um ciclo de reinicios foi watchdog ou panic. Repetido (o cartao voltou e gravou a linha
  // dele), e ignorado pela plataforma.
  static bool motivoPublicado = false;
  if (!motivoPublicado && NUM_SENSORES > 0) {
    const Medicao motivo = {"motivo_reinicio", "cod", (float)codigoReinicio(), 0, 0};
    if (montaTelemetria(payload, sizeof(payload), c, SENSORES[0], false, motivo) &&
        publicaMqtt("telemetria", payload) > 0) {
      motivoPublicado = true;
    }
  }
  for (uint8_t i = 0; i < NUM_SENSORES; i++) {
    for (uint8_t j = 0; j < leituras[i].n; j++) {
      if (!montaTelemetria(payload, sizeof(payload), c, SENSORES[i], leituras[i].falha,
                           leituras[i].med[j])) continue;
      if (publicaMqtt("telemetria", payload) > 0) enviadas++;
    }
  }
  return enviadas;
}

bool publicarEventoSd(EstadoSd estado) {
  if (!mqttConectado()) return false;
  static const char* const MOTIVOS[] = {"", "ausente", "abrir", "incompleto", "degradado"};
  char payload[128];
  int n;
  if (estado == SD_ESTADO_OK) {
    n = snprintf(payload, sizeof(payload), "{\"device_id\":\"%s\",\"estado\":\"ok\",\"uptime_s\":%lu}",
                 DEVICE_ID, (unsigned long)uptimeSegundos());
  } else {
    n = snprintf(payload, sizeof(payload),
                 "{\"device_id\":\"%s\",\"estado\":\"falha\",\"motivo\":\"%s\",\"uptime_s\":%lu}",
                 DEVICE_ID, MOTIVOS[estado], (unsigned long)uptimeSegundos());
  }
  if (n <= 0 || (size_t)n >= sizeof(payload)) return false;
  return publicaMqtt("evento/sd", payload, true) > 0;
}

bool publicarEventoBotao(uint32_t acionamento, uint8_t tela, uint8_t totalTelas) {
  if (!mqttConectado()) return false;
  Ciclo c = {};
  c.uptimeS = uptimeSegundos();
  montaTimestamp(c);
  char payload[TAM_PAYLOAD];
  int n = snprintf(payload, sizeof(payload),
                   "{\"device_id\":\"%s\",\"evento\":\"botao\",\"acionamento\":%lu,"
                   "\"tela\":%u,\"total_telas\":%u,\"timestamp_coleta\":\"%s\","
                   "\"hora_valida\":%s,\"uptime_s\":%lu}",
                   DEVICE_ID, (unsigned long)acionamento, tela, totalTelas, c.timestamp,
                   c.horaValida ? "true" : "false", (unsigned long)c.uptimeS);
  if (n <= 0 || (size_t)n >= sizeof(payload)) return false;
  return publicaMqtt("evento/botao", payload) > 0;
}

bool publicarEventoBuzzer(ModoBuzzer modo) {
  if (!mqttConectado()) return false;
  static const char* const MODOS[] = {"desligado", "continuo", "aviso"};
  if (modo > BUZZER_AVISO) return false;
  char payload[96];
  int n = snprintf(payload, sizeof(payload), "{\"device_id\":\"%s\",\"modo\":\"%s\",\"uptime_s\":%lu}",
                   DEVICE_ID, MODOS[modo], (unsigned long)uptimeSegundos());
  if (n <= 0 || (size_t)n >= sizeof(payload)) return false;
  return publicaMqtt("evento/buzzer", payload, true) > 0;
}
