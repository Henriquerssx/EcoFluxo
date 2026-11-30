#include <Arduino.h>
#include <ctype.h>
#include <string.h>
#include "cJSON.h"   // leitor de JSON do ESP-IDF, ja incluido no pacote ESP32
#include "rede.h"
#include "alerta.h"
#include "saidas.h"
#include "comandos.h"

enum TipoComando : uint8_t {
  CMD_NENHUM = 0,
  CMD_LED_ALERTA,
  CMD_BUZZER,
};

static uint32_t perdidosAvisados = 0;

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

// Valida o payload e executa o comando. Retorna sem agir em qualquer erro.
static void executa(const MensagemComando& m) {
  if (m.grande) return ignora(m, "payload maior que o limite");
  if (m.tamanho == 0) return ignora(m, "payload vazio");

  cJSON* raiz = cJSON_ParseWithLength(m.texto, m.tamanho);
  if (!raiz || !cJSON_IsObject(raiz)) {
    cJSON_Delete(raiz);
    return ignora(m, "nao e um JSON valido");
  }
  const cJSON* comando = cJSON_GetObjectItemCaseSensitive(raiz, "comando");
  const cJSON* acao = cJSON_GetObjectItemCaseSensitive(raiz, "acao");
  const char* motivo = nullptr;
  TipoComando tipo = CMD_NENHUM;
  bool ligar = false;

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
    else if (!igualSemCaixa(acao->valuestring, "off") && !igualSemCaixa(acao->valuestring, "desligar")) motivo = "acao desconhecida";
  } else {
    motivo = "comando desconhecido";
  }
  cJSON_Delete(raiz);
  if (motivo) return ignora(m, motivo);

  if (tipo == CMD_LED_ALERTA) {
    alertaPorComando(ligar);
    Serial.print("Comando recebido: led_alerta ");
    Serial.println(ligar ? "ligar" : "desligar");
  } else if (tipo == CMD_BUZZER) {
    bool mudou = acionaBuzzer(ligar);
    Serial.print("Comando recebido: buzzer ");
    Serial.print(ligar ? "ON" : "OFF");
    if (!mudou) Serial.print(ligar ? " (ja estava ligado)" : " (ja estava desligado)");
    Serial.println();
  }
}

void tratarMensagemRecebida() {
  MensagemComando m;
  while (recebeComando(m)) executa(m);
  uint32_t perdidos = comandosPerdidos();
  if (perdidos != perdidosAvisados) {
    Serial.print("!!! Comandos descartados (fila cheia): ");
    Serial.println(perdidos - perdidosAvisados);
    perdidosAvisados = perdidos;
  }
}
