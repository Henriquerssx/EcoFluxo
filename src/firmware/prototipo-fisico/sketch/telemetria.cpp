#include <Arduino.h>
#include "config.h"
#include "armazenamento.h"
#include "hora.h"
#include "rede.h"
#include "reinicio.h"
#include "sensores.h"
#include "telemetria.h"

static const size_t TAM_PAYLOAD = TAM_PAYLOAD_TELEMETRIA;

// O formato do JSON fica em formato.cpp (o mesmo para a RAM e para o cartao). Aqui ficam so as
// dependencias do dispositivo: o boot_id atual e o relogio.

static bool montaTelemetria(char* destino, size_t tamanho, const Ciclo& c, const Sensor* s,
                            bool falha, const Medicao& m) {
  return jsonDaMedicao(destino, tamanho, c, bootAtual(), s->id, falha, m);
}

// Linha deste boot gravada sem hora (decisao 10 do plano de envio): hora recalculada pelo uptime,
// ou nullptr se a linha ja tem hora, e de outro boot ou o relogio ainda nao e valido.
static const char* horaRecalculada(const LinhaCsv& l, char* ts, size_t tamanho) {
  if (l.horaValida || l.boot != bootAtual()) return nullptr;
  return horaDoUptime(l.uptimeS, ts, tamanho) ? ts : nullptr;
}

int montaLinhaLote(char* destino, size_t tamanho, const LinhaCsv& l) {
  char ts[sizeof(Ciclo::timestamp)];
  return itemLoteDaLinha(destino, tamanho, l, horaRecalculada(l, ts, sizeof(ts)));
}

int montaCabecalhoLote(char* destino, size_t tamanho, const char* sensorId) {
  return cabecalhoLote(destino, tamanho, sensorId);
}

bool montaTelemetriaCsv(char* destino, size_t tamanho, const char* sensorId, const LinhaCsv& l) {
  char ts[sizeof(Ciclo::timestamp)];
  return jsonDaLinha(destino, tamanho, sensorId, l, horaRecalculada(l, ts, sizeof(ts)));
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
