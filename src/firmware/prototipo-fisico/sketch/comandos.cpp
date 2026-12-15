#include <Arduino.h>
#include <ctype.h>
#include <string.h>
#include "cJSON.h"   // leitor de JSON do ESP-IDF, ja incluido no pacote ESP32
#include "rede.h"
#include "alerta.h"
#include "saidas.h"
#include "envio.h"
#include "sensores.h"
#include "comandos.h"
#include "hora.h"

enum TipoComando : uint8_t {
  CMD_NENHUM = 0,
  CMD_LED_ALERTA,
  CMD_BUZZER,
};

static uint32_t perdidosAvisados = 0;    // ja escritos na serial
static uint32_t perdidosPublicados = 0;   // ja enviados a auditoria da plataforma

// Compara duas strings ASCII ignorando maiusculas e minusculas.
static bool igualSemCaixa(const char* a, const char* b) {
  while (*a && *b) {
    if (tolower((unsigned char)*a) != tolower((unsigned char)*b)) return false;
    a++;
    b++;
  }
  return *a == '\0' && *b == '\0';
}

// Registra na serial que o payload foi ignorado e por que.
static void ignora(const MensagemComando& m, const char* motivo) {
  Serial.print("Comando ignorado (");
  Serial.print(m.tamanho);
  Serial.print(" bytes): ");
  Serial.println(motivo);
}

// Valida o payload e executa o comando. Retorna sem agir em qualquer erro: nada chega ao GPIO
// sem a mensagem inteira, valida e vinda do topico daquele comando.
//   - {base}/comando so aceita led_alerta; {base}/comando/buzzer so aceita buzzer. Assim a ACL
//     do broker por topico isola de fato o LED do buzzer.
//   - Mensagem retida reentregue ao assinar (reconexao ou reinicio): o LED e um estado persistente
//     e e restaurado; no buzzer, so o "desligar" vale. Ligar (toque de 5 s) e bipe sao eventos
//     transitorios de quando foram publicados e nao tocam de novo depois.
static void executa(const MensagemComando& m) {
  if (m.grande) return ignora(m, "payload maior que o limite");
  if (m.incompleta) return ignora(m, "mensagem fragmentada");
  if (m.tamanho == 0) return ignora(m, "payload vazio");

  cJSON* raiz = cJSON_ParseWithLength(m.texto, m.tamanho);
  if (!raiz || !cJSON_IsObject(raiz)) {
    cJSON_Delete(raiz);
    return ignora(m, "nao e um JSON valido");
  }
  const cJSON* comando = cJSON_GetObjectItemCaseSensitive(raiz, "comando");
  const cJSON* acao = cJSON_GetObjectItemCaseSensitive(raiz, "acao");
  const cJSON* alertaIdJson = cJSON_GetObjectItemCaseSensitive(raiz, "alerta_id");
  const char* motivo = nullptr;
  TipoComando tipo = CMD_NENHUM;
  bool ligar = false;
  uint8_t bipes = 0;   // acao "bipe": aviso de 5 s em grupos de bipes curtos (sem retain)
  char alertaId[48] = "";

  if (!cJSON_IsString(comando)) {
    motivo = "sem o campo comando";
  } else if (strcmp(comando->valuestring, "led_alerta") == 0) {
    tipo = CMD_LED_ALERTA;
    if (!cJSON_IsString(acao)) motivo = "sem o campo acao";
    else if (strcmp(acao->valuestring, "ligar") == 0) ligar = true;
    else if (strcmp(acao->valuestring, "desligar") != 0) motivo = "acao desconhecida";
  } else if (strcmp(comando->valuestring, "buzzer") == 0) {
    tipo = CMD_BUZZER;
    if (!cJSON_IsString(acao)) motivo = "sem o campo acao";
    else if (igualSemCaixa(acao->valuestring, "on") || igualSemCaixa(acao->valuestring, "ligar")) ligar = true;
    else if (igualSemCaixa(acao->valuestring, "bipe")) {
      const cJSON* vezes = cJSON_GetObjectItemCaseSensitive(raiz, "vezes");
      bipes = 2;
      if (cJSON_IsNumber(vezes) && vezes->valuedouble >= 1 && vezes->valuedouble <= 5) bipes = (uint8_t)vezes->valuedouble;
    }
    else if (!igualSemCaixa(acao->valuestring, "off") && !igualSemCaixa(acao->valuestring, "desligar")) motivo = "acao desconhecida";
    if (!motivo && cJSON_IsString(alertaIdJson) && alertaIdJson->valuestring) {
      snprintf(alertaId, sizeof(alertaId), "%s", alertaIdJson->valuestring);
    }
  } else {
    motivo = "comando desconhecido";
  }
  cJSON_Delete(raiz);
  if (motivo) return ignora(m, motivo);
  if ((tipo == CMD_LED_ALERTA && m.origem != ORIGEM_LED) || (tipo == CMD_BUZZER && m.origem != ORIGEM_BUZZER)) {
    return ignora(m, "comando fora do topico dele");
  }
  if (tipo == CMD_BUZZER && m.retida && (ligar || bipes)) {
    return ignora(m, "ordem retida de tocar (evento antigo, nao repete na reconexao)");
  }

  if (tipo == CMD_LED_ALERTA) {
    alertaPorComando(ligar);
    Serial.print("Comando recebido: led_alerta ");
    Serial.println(ligar ? "ligar" : "desligar");
  } else if (tipo == CMD_BUZZER && bipes) {
    bool tocou = bipaAviso(bipes);
    Serial.print("Comando recebido: buzzer aviso de 5 s, grupos de ");
    Serial.print(bipes);
    Serial.println(tocou ? " bipes" : " bipes (ignorado: toque de alerta Critico em curso)");
  } else if (tipo == CMD_BUZZER) {
    bool mudou = acionaBuzzer(ligar, alertaId[0] ? alertaId : nullptr);
    Serial.print("Comando recebido: buzzer ");
    Serial.print(ligar ? "ON" : "OFF");
    if (!mudou) {
      if (ligar && buzzerConcluidoAlerta()) Serial.print(" (ciclo de 5 s ja concluido para este alerta)");
      else Serial.print(ligar ? " (ja estava ligado)" : " (ja estava desligado)");
    }
    Serial.println();
  }
}

// Inteiro sem sinal de 32 bits num item cJSON (numero inteiro de 0 a 4294967295).
static bool inteiro32(const cJSON* item, uint32_t* v) {
  if (!cJSON_IsNumber(item)) return false;
  double d = item->valuedouble;
  if (d < 0 || d > 4294967295.0 || d != (double)(uint32_t)d) return false;
  *v = (uint32_t)d;
  return true;
}

// Interpreta {base}/sync/resposta e entrega ao envio. Sensor desconhecido e ignorado; resposta
// malformada e descartada inteira (o dispositivo repete o pedido).
static void trataRespostaSync(const char* texto, uint16_t tamanho) {
  cJSON* raiz = cJSON_ParseWithLength(texto, tamanho);
  RespostaSync r = {};
  const char* motivo = nullptr;
  const cJSON* sensores = raiz ? cJSON_GetObjectItemCaseSensitive(raiz, "sensores") : nullptr;
  if (!cJSON_IsObject(raiz)) motivo = "nao e um JSON valido";
  // Identificador do pedido em curso (envio.cpp): a resposta precisa devolve-lo. Resposta sem ele,
  // de outro pedido ou fora da espera e descartada em aoReceberSync.
  else if (!inteiro32(cJSON_GetObjectItemCaseSensitive(raiz, "pedido"), &r.pedido)) motivo = "sem o identificador do pedido";
  else if (!inteiro32(cJSON_GetObjectItemCaseSensitive(raiz, "boot_id"), &r.bootId)) motivo = "boot_id invalido";
  else if (!cJSON_IsObject(sensores)) motivo = "sem o campo sensores";
  for (uint8_t i = 0; i < NUM_SENSORES && !motivo; i++) {
    const cJSON* s = cJSON_GetObjectItemCaseSensitive(sensores, SENSORES[i]->id);
    if (!s) continue;   // sensor sem dados no banco: o envio manda o arquivo inteiro
    if (!cJSON_IsObject(s) || !inteiro32(cJSON_GetObjectItemCaseSensitive(s, "ultima"), &r.s[i].ultima)) {
      motivo = "ultima invalida";
      break;
    }
    r.s[i].presente = true;
    const cJSON* faltam = cJSON_GetObjectItemCaseSensitive(s, "faltam");
    const cJSON* par;
    cJSON_ArrayForEach(par, faltam) {
      if (r.s[i].nFaltam >= SYNC_MAX_FALTAM) break;   // os seguintes saem na proxima conferencia
      uint32_t de, ate;
      if (!cJSON_IsArray(par) || cJSON_GetArraySize(par) != 2 ||
          !inteiro32(cJSON_GetArrayItem(par, 0), &de) || !inteiro32(cJSON_GetArrayItem(par, 1), &ate) ||
          de > ate) {
        motivo = "intervalo faltam invalido";
        break;
      }
      r.s[i].de[r.s[i].nFaltam] = de;
      r.s[i].ate[r.s[i].nFaltam] = ate;
      r.s[i].nFaltam++;
    }
  }
  cJSON_Delete(raiz);
  if (motivo) {
    Serial.print("Resposta de sincronizacao ignorada: ");
    Serial.println(motivo);
    return;
  }
  aoReceberSync(r);
}

void tratarMensagemRecebida() {
  MensagemComando m;
  while (recebeComando(m)) executa(m);
  const char* texto;
  uint16_t tamanho;
  if (recebeRespostaSync(&texto, &tamanho)) {
    trataRespostaSync(texto, tamanho);
    liberaRespostaSync();
  }
  uint32_t perdidos = comandosPerdidos();
  if (perdidos != perdidosAvisados) {
    Serial.print("!!! Comandos descartados (fila cheia, sai o mais antigo): ");
    Serial.println(perdidos - perdidosAvisados);
    perdidosAvisados = perdidos;
  }
  // A plataforma grava o descarte na auditoria ({base}/evento/comando). Sem broker, tenta de novo
  // depois, com o acumulado.
  if (perdidos != perdidosPublicados && mqttConectado()) {
    char p[128];
    int n = snprintf(p, sizeof(p), "{\"device_id\":\"%s\",\"descartados\":%lu,\"total\":%lu,\"uptime_s\":%lu}",
                     DEVICE_ID, (unsigned long)(perdidos - perdidosPublicados), (unsigned long)perdidos,
                     (unsigned long)uptimeSegundos());
    if (n > 0 && (size_t)n < sizeof(p) && publicaMqtt("evento/comando", p) > 0) perdidosPublicados = perdidos;
  }
}
