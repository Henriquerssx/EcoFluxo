#include <Arduino.h>
#include <string.h>
#include "cJSON.h"   // leitor de JSON do ESP-IDF, ja incluido no pacote ESP32
#include "rede.h"
#include "alerta.h"
#include "comandos.h"

static uint32_t perdidosAvisados = 0;

// Registra na serial que o payload foi ignorado e por que (CT56).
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
  bool ligar = false;
  if (!cJSON_IsString(comando)) motivo = "sem o campo comando";
  else if (strcmp(comando->valuestring, "led_alerta") != 0) motivo = "comando desconhecido";
  else if (!cJSON_IsString(acao)) motivo = "sem o campo acao";
  else if (strcmp(acao->valuestring, "ligar") == 0) ligar = true;
  else if (strcmp(acao->valuestring, "desligar") != 0) motivo = "acao desconhecida";
  cJSON_Delete(raiz);
  if (motivo) return ignora(m, motivo);

  alertaPorComando(ligar);
  Serial.print("Comando recebido: led_alerta ");
  Serial.println(ligar ? "ligar" : "desligar");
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
