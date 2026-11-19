#include <Arduino.h>
#include <math.h>
#include "config.h"
#include "armazenamento.h"
#include "hora.h"
#include "rede.h"
#include "sensores.h"
#include "telemetria.h"

// Maior payload montado aqui (a telemetria tem cerca de 300 bytes).
static const size_t TAM_PAYLOAD = 384;

// Escreve o valor com as casas da medicao. NaN ou infinito nao existem em JSON: viram null.
static void formataValor(char* destino, size_t tamanho, const Medicao& m) {
  if (isfinite(m.valor)) snprintf(destino, tamanho, "%.*f", m.casas, m.valor);
  else snprintf(destino, tamanho, "null");
}

// Monta o JSON de uma medicao. Os textos (ids, tipos, unidades e timestamp) sao constantes do
// firmware, sem aspas nem barras, entao nao precisam de escape.
static bool montaTelemetria(char* destino, size_t tamanho, const Ciclo& c, const Sensor* s,
                            bool falha, const Medicao& m) {
  char valor[24];
  formataValor(valor, sizeof(valor), m);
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

uint8_t totalMedicoes(const Leitura* leituras) {
  uint8_t total = 0;
  for (uint8_t i = 0; i < NUM_SENSORES; i++) total += leituras[i].n;
  return total;
}

uint8_t publicarSensores(const Ciclo& c, const Leitura* leituras) {
  if (!mqttConectado()) return 0;   // o ciclo fica so no cartao (reenvio da fila: RF03)
  char payload[TAM_PAYLOAD];
  uint8_t enviadas = 0;
  for (uint8_t i = 0; i < NUM_SENSORES; i++) {
    for (uint8_t j = 0; j < leituras[i].n; j++) {
      if (!montaTelemetria(payload, sizeof(payload), c, SENSORES[i], leituras[i].falha,
                           leituras[i].med[j])) continue;
      if (publicaMqtt("telemetria", payload)) enviadas++;
    }
  }
  return enviadas;
}

bool publicarEventoBotao(uint32_t acionamento, uint8_t tela, uint8_t totalTelas) {
  if (!mqttConectado()) return false;
  Ciclo c = {};
  c.uptimeS = millis() / 1000;
  montaTimestamp(c);
  char payload[TAM_PAYLOAD];
  int n = snprintf(payload, sizeof(payload),
                   "{\"device_id\":\"%s\",\"evento\":\"botao\",\"acionamento\":%lu,"
                   "\"tela\":%u,\"total_telas\":%u,\"timestamp_coleta\":\"%s\","
                   "\"hora_valida\":%s,\"uptime_s\":%lu}",
                   DEVICE_ID, (unsigned long)acionamento, tela, totalTelas, c.timestamp,
                   c.horaValida ? "true" : "false", (unsigned long)c.uptimeS);
  if (n <= 0 || (size_t)n >= sizeof(payload)) return false;
  return publicaMqtt("evento/botao", payload);
}
