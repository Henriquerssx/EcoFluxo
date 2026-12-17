#include <Arduino.h>
#include <ctype.h>
#include <string.h>
#include <time.h>
#include "cJSON.h"   // leitor de JSON do ESP-IDF, ja incluido no pacote ESP32
#include "config.h"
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

static const time_t EPOCH_NTP_MINIMO = 1700000000L;   // ~nov/2023: indica relogio sincronizado via NTP
static const uint8_t MAX_BIPES_RECENTES = 8;
static char bipesRecentes[MAX_BIPES_RECENTES][48] = {};
static uint8_t proxBipeRecente = 0;

static uint32_t ultFilaCheia = 0;          // descartes por fila cheia ja avisados na serial
static uint32_t ultPayloadGrande = 0;      // descartes por tamanho > MAX_PAYLOAD_COMANDO ja avisados
static uint32_t ultFragmentada = 0;        // descartes por fragmentacao ja avisados
static uint32_t descartadosValidacao = 0;  // descartados em executa() por validacao/seguranca
static uint32_t totalPublicados = 0;       // ja enviados a auditoria da plataforma
// Em lotes com multiplos descartes antes da publicacao de evento/comando, motivo/origem refletem
// o descarte mais recente do lote enquanto total/descartados refletem a contagem exata acumulada.
static char ultimoMotivoDescarte[40] = "";
static int8_t ultimaOrigemDescarte = -1;

// Compara duas strings ASCII ignorando maiusculas e minusculas.
static bool igualSemCaixa(const char* a, const char* b) {
  while (*a && *b) {
    if (tolower((unsigned char)*a) != tolower((unsigned char)*b)) return false;
    a++;
    b++;
  }
  return *a == '\0' && *b == '\0';
}

// Inteiro sem sinal de 32 bits num item cJSON (numero inteiro de 0 a 4294967295).
static bool inteiro32(const cJSON* item, uint32_t* v) {
  if (!cJSON_IsNumber(item)) return false;
  double d = item->valuedouble;
  if (d < 0 || d > 4294967295.0 || d != (double)(uint32_t)d) return false;
  *v = (uint32_t)d;
  return true;
}

static const char* nomeOrigem(OrigemComando origem) {
  return origem == ORIGEM_LED ? "led" : "buzzer";
}

static bool bipeJaProcessado(const char* id) {
  if (!id || !id[0]) return false;
  for (uint8_t i = 0; i < MAX_BIPES_RECENTES; i++) {
    if (strcmp(bipesRecentes[i], id) == 0) return true;
  }
  return false;
}

static void registraBipeProcessado(const char* id) {
  if (!id || !id[0] || bipeJaProcessado(id)) return;
  snprintf(bipesRecentes[proxBipeRecente], sizeof(bipesRecentes[0]), "%s", id);
  proxBipeRecente = (proxBipeRecente + 1) % MAX_BIPES_RECENTES;
}

// Registra na serial e acumula para auditoria ({base}/evento/comando) o descarte e seu motivo.
static void ignora(const MensagemComando& m, const char* codigo, const char* detalhe, bool jaContadoNaRede = false) {
  snprintf(ultimoMotivoDescarte, sizeof(ultimoMotivoDescarte), "%s", codigo);
  ultimaOrigemDescarte = (int8_t)m.origem;
  if (!jaContadoNaRede) descartadosValidacao++;
  Serial.print("Comando ignorado (");
  Serial.print(m.tamanho);
  Serial.print(" bytes, ");
  Serial.print(nomeOrigem(m.origem));
  Serial.print(", ");
  Serial.print(codigo);
  Serial.print("): ");
  Serial.println(detalhe);
}

// Valida o payload e executa o comando. Retorna sem agir em qualquer erro: nada chega ao GPIO
// sem a mensagem inteira, valida e vinda do topico daquele comando.
//   - {base}/comando so aceita led_alerta; {base}/comando/buzzer so aceita buzzer. Assim a ACL
//     do broker por topico isola de fato o LED do buzzer.
//   - Mensagem retida reentregue ao assinar (reconexao ou reinicio): o LED e um estado persistente
//     e e restaurado; no buzzer, so o "desligar" vale. Ligar (toque de 5 s) e bipe sao eventos
//     transitorios de quando foram publicados e nao tocam de novo depois.
//   - Comandos transitorios com campo "ts" (epoch em segundos) sao descartados fora da janela de
//     TTL_COMANDO_TRANSITORIO_S quando o relogio NTP esta sincronizado; bipes com "alerta_id" (ou
//     "cmd_id") sao deduplicados em buffer circular.
static void executa(const MensagemComando& m) {
  if (m.grande) return ignora(m, "payload_grande", "payload maior que o limite", true);
  if (m.incompleta) return ignora(m, "mensagem_fragmentada", "mensagem fragmentada", true);
  if (m.tamanho == 0) return ignora(m, "payload_vazio", "payload vazio");

  cJSON* raiz = cJSON_ParseWithLength(m.texto, m.tamanho);
  if (!raiz || !cJSON_IsObject(raiz)) {
    cJSON_Delete(raiz);
    return ignora(m, "json_invalido", "nao e um JSON valido");
  }
  const cJSON* comando = cJSON_GetObjectItemCaseSensitive(raiz, "comando");
  const cJSON* acao = cJSON_GetObjectItemCaseSensitive(raiz, "acao");
  const cJSON* alertaIdJson = cJSON_GetObjectItemCaseSensitive(raiz, "alerta_id");
  const cJSON* cmdIdJson = cJSON_GetObjectItemCaseSensitive(raiz, "cmd_id");
  const cJSON* tsJson = cJSON_GetObjectItemCaseSensitive(raiz, "ts");
  const char* codigoErro = nullptr;
  const char* detalheErro = nullptr;
  TipoComando tipo = CMD_NENHUM;
  bool ligar = false;
  uint8_t bipes = 0;   // acao "bipe": aviso de 5 s em grupos de bipes curtos (sem retain)
  char alertaId[48] = "";
  bool temTs = (tsJson != nullptr);
  uint32_t ts = 0;
  bool tsValido = temTs && inteiro32(tsJson, &ts);

  if (!cJSON_IsString(comando)) {
    codigoErro = "sem_comando";
    detalheErro = "sem o campo comando";
  } else if (strcmp(comando->valuestring, "led_alerta") == 0) {
    tipo = CMD_LED_ALERTA;
    if (!cJSON_IsString(acao)) { codigoErro = "sem_acao"; detalheErro = "sem o campo acao"; }
    else if (strcmp(acao->valuestring, "ligar") == 0) ligar = true;
    else if (strcmp(acao->valuestring, "desligar") != 0) { codigoErro = "acao_desconhecida"; detalheErro = "acao desconhecida"; }
  } else if (strcmp(comando->valuestring, "buzzer") == 0) {
    tipo = CMD_BUZZER;
    if (!cJSON_IsString(acao)) { codigoErro = "sem_acao"; detalheErro = "sem o campo acao"; }
    else if (igualSemCaixa(acao->valuestring, "on") || igualSemCaixa(acao->valuestring, "ligar")) ligar = true;
    else if (igualSemCaixa(acao->valuestring, "bipe")) {
      const cJSON* vezes = cJSON_GetObjectItemCaseSensitive(raiz, "vezes");
      bipes = 2;
      if (cJSON_IsNumber(vezes) && vezes->valuedouble >= 1 && vezes->valuedouble <= 5) bipes = (uint8_t)vezes->valuedouble;
    }
    else if (!igualSemCaixa(acao->valuestring, "off") && !igualSemCaixa(acao->valuestring, "desligar")) {
      codigoErro = "acao_desconhecida";
      detalheErro = "acao desconhecida";
    }
    if (!codigoErro) {
      if (cJSON_IsString(alertaIdJson) && alertaIdJson->valuestring && alertaIdJson->valuestring[0]) {
        snprintf(alertaId, sizeof(alertaId), "%s", alertaIdJson->valuestring);
      } else if (cJSON_IsString(cmdIdJson) && cmdIdJson->valuestring && cmdIdJson->valuestring[0]) {
        snprintf(alertaId, sizeof(alertaId), "%s", cmdIdJson->valuestring);
      }
    }
  } else {
    codigoErro = "comando_desconhecido";
    detalheErro = "comando desconhecido";
  }
  cJSON_Delete(raiz);
  if (codigoErro) return ignora(m, codigoErro, detalheErro);
  if ((tipo == CMD_LED_ALERTA && m.origem != ORIGEM_LED) || (tipo == CMD_BUZZER && m.origem != ORIGEM_BUZZER)) {
    return ignora(m, "topico_incompativel", "comando fora do topico dele");
  }
  if (tipo == CMD_BUZZER && m.retida && (ligar || bipes)) {
    return ignora(m, "retido_transitorio", "ordem retida de tocar (evento antigo, nao repete na reconexao)");
  }
  if (tipo == CMD_BUZZER && (ligar || bipes) && temTs) {
    if (!tsValido) return ignora(m, "ts_invalido", "campo ts invalido");
    time_t agoraEpoch = time(nullptr);
    if (agoraEpoch >= EPOCH_NTP_MINIMO) {
      int64_t diferenca = (int64_t)agoraEpoch - (int64_t)ts;
      if (diferenca > (int64_t)TTL_COMANDO_TRANSITORIO_S) {
        return ignora(m, "comando_expirado", "comando transitorio fora da janela de validade");
      }
      if (diferenca < -(int64_t)TTL_COMANDO_TRANSITORIO_S) {
        return ignora(m, "timestamp_futuro", "timestamp do comando acima da tolerancia futura");
      }
    }
  }

  if (tipo == CMD_LED_ALERTA) {
    alertaPorComando(ligar);
    Serial.print("Comando recebido: led_alerta ");
    Serial.println(ligar ? "ligar" : "desligar");
  } else if (tipo == CMD_BUZZER && bipes) {
    if (alertaId[0] && bipeJaProcessado(alertaId)) {
      return ignora(m, "bipe_duplicado", "aviso sonoro ja processado para este alerta");
    }
    bool tocou = bipaAviso(bipes);
    if (tocou && alertaId[0]) registraBipeProcessado(alertaId);
    Serial.print("Comando recebido: buzzer aviso de 5 s, grupos de ");
    Serial.print(bipes);
    Serial.println(tocou ? " bipes" : " bipes (ignorado: toque de alerta Critico em curso)");
  } else if (tipo == CMD_BUZZER) {
    bool mudou = acionaBuzzer(ligar, alertaId[0] ? alertaId : nullptr);
    if (!mudou && ligar && buzzerConcluidoAlerta()) {
      return ignora(m, "alerta_ja_concluido", "ciclo de 5 s ja concluido para este alerta");
    }
    Serial.print("Comando recebido: buzzer ");
    Serial.print(ligar ? "ON" : "OFF");
    if (!mudou) {
      Serial.print(ligar ? " (ja estava ligado)" : " (ja estava desligado)");
    }
    Serial.println();
  }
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
  DescarteRede desc = descartesRede();
  if (desc.payloadGrande != ultPayloadGrande) {
    Serial.print("!!! Comandos descartados na recepcao (payload > limite): ");
    Serial.println(desc.payloadGrande - ultPayloadGrande);
    snprintf(ultimoMotivoDescarte, sizeof(ultimoMotivoDescarte), "payload_grande");
    ultimaOrigemDescarte = desc.ultimaOrigem;
    ultPayloadGrande = desc.payloadGrande;
  }
  if (desc.fragmentada != ultFragmentada) {
    Serial.print("!!! Comandos descartados na recepcao (mensagem fragmentada): ");
    Serial.println(desc.fragmentada - ultFragmentada);
    snprintf(ultimoMotivoDescarte, sizeof(ultimoMotivoDescarte), "mensagem_fragmentada");
    ultimaOrigemDescarte = desc.ultimaOrigem;
    ultFragmentada = desc.fragmentada;
  }
  if (desc.filaCheia != ultFilaCheia) {
    Serial.print("!!! Comandos descartados (fila de 4 posicoes cheia, sai o mais antigo): ");
    Serial.println(desc.filaCheia - ultFilaCheia);
    snprintf(ultimoMotivoDescarte, sizeof(ultimoMotivoDescarte), "fila_cheia");
    ultimaOrigemDescarte = desc.ultimaOrigem;
    ultFilaCheia = desc.filaCheia;
  }
  // A plataforma grava o descarte (recepcao/fila ou rejeicao de seguranca) na auditoria
  // ({base}/evento/comando). Sem broker, tenta de novo depois, com o acumulado.
  uint32_t total = desc.filaCheia + desc.payloadGrande + desc.fragmentada + descartadosValidacao;
  if (total != totalPublicados && mqttConectado()) {
    char p[192];
    int n = snprintf(p, sizeof(p), "{\"device_id\":\"%s\",\"descartados\":%lu,\"total\":%lu",
                     DEVICE_ID, (unsigned long)(total - totalPublicados), (unsigned long)total);
    if (n > 0 && (size_t)n < sizeof(p) && ultimoMotivoDescarte[0]) {
      n += snprintf(p + n, sizeof(p) - (size_t)n, ",\"motivo\":\"%s\"", ultimoMotivoDescarte);
    }
    if (n > 0 && (size_t)n < sizeof(p) && ultimaOrigemDescarte >= 0) {
      n += snprintf(p + n, sizeof(p) - (size_t)n, ",\"origem\":\"%s\"",
                    nomeOrigem((OrigemComando)ultimaOrigemDescarte));
    }
    if (n > 0 && (size_t)n < sizeof(p)) {
      n += snprintf(p + n, sizeof(p) - (size_t)n, ",\"uptime_s\":%lu}", (unsigned long)uptimeSegundos());
    }
    if (n > 0 && (size_t)n < sizeof(p) && publicaMqtt("evento/comando", p) > 0) {
      totalPublicados = total;
      ultimoMotivoDescarte[0] = '\0';
      ultimaOrigemDescarte = -1;
    }
  }
}
