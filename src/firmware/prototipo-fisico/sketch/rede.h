#pragma once
#include <Arduino.h>
#include "config.h"

// Conexao Wi-Fi e MQTT (RF03, RF05, RNF06). A rede roda fora do loop(): o Wi-Fi e o cliente
// MQTT do ESP-IDF (esp_mqtt) tem tarefas proprias, entao uma queda de rede ou do broker nao
// atrasa a medicao, a gravacao no cartao, o LCD nem o botao, e nao aciona o watchdog.
//
// Topicos (convencao documentada no guia do codigo): jll/{propriedade}/{ativo}/{subtopico},
// com MQTT_PROPRIEDADE e MQTT_ATIVO em config.h. Os dados de acesso ficam em segredos.h, fora
// do repositorio. O que e publicado esta em telemetria.h, e o tratamento dos comandos, em
// comandos.h.

// Maior payload aceito no topico de comando. Acima disso, a mensagem e ignorada sem ser lida.
const uint16_t MAX_PAYLOAD_COMANDO = 128;

// Maior resposta aceita em {base}/sync/resposta: cerca de 200 bytes por sensor (sensor_id,
// "ultima" e ate 5 intervalos "faltam"). Acima disso, a resposta e ignorada.
const uint16_t MAX_PAYLOAD_SYNC = 64 + NUM_SENSORES * 200;

// Mensagem recebida em {base}/comando ou {base}/comando/buzzer, copiada pela tarefa do esp_mqtt
// para o loop().
struct MensagemComando {
  uint32_t tamanho;                     // tamanho total do payload, em bytes
  bool grande;                          // maior que MAX_PAYLOAD_COMANDO: texto nao copiado
  char texto[MAX_PAYLOAD_COMANDO + 1];  // payload terminado em zero
};

// Rede Wi-Fi: a escolhida no portal (portal.h) fica na NVS (Preferences, namespace NVS_REDE em
// rede.cpp). Sem rede salva na NVS, vale a reserva WIFI_SSID / WIFI_SENHA do segredos.h.

void iniciaRede();                 // no setup(): inicia o Wi-Fi e o cliente MQTT (nao bloqueia)
// No loop(): reforca a reconexao do Wi-Fi, inicia o NTP e, com o portal aberto, atende a pagina
// e fecha o portal (rede salva ou TEMPO_MAXIMO_PORTAL_MS sem salvar).
void atualizaRede(uint32_t agora);

bool wifiConectado();              // Wi-Fi com endereco IP
bool mqttConectado();              // sessao ativa com o broker

// Abre o portal do Wi-Fi ou, se ja estiver aberto, fecha e volta para a rede salva. Chamar do
// loop() quando o botao completar TEMPO_SEGURAR_PORTAL_MS (lerPedidoPortal, botao.h).
void alternaPortal(uint32_t agora);
bool portalAberto();               // rede do portal no ar (inclui a espera apos salvar)

// Chamada pela pagina do portal (portal.cpp) ao salvar: grava a rede na NVS (so se mudou) e
// agenda a troca: depois de ESPERA_APOS_SALVAR_MS o portal fecha e o ESP32 conecta na rede
// nova, sem reiniciar. ssid com 1 a 32 caracteres; senha vazia (rede aberta) ou 8 a 63.
// Retorna false se a NVS nao gravou (a rede atual continua valendo).
bool salvaRedeWifi(const char* ssid, const char* senha);

// Publica em jll/{propriedade}/{ativo}/{subtopico} com QoS 1 (o broker confirma com PUBACK).
// Retorna o msg_id (> 0) da mensagem entregue ao cliente MQTT, ou negativo se nao houver sessao
// com o broker ou se o outbox estiver cheio (a mensagem nao e guardada para depois). Entregue ao
// cliente nao significa recebida: a confirmacao chega depois por recebeConfirmacao().
int publicaMqtt(const char* subtopico, const char* payload, bool retido = false);

// Confirmacao (PUBACK) de uma mensagem publicada, copiada pela tarefa do esp_mqtt para o loop().
// MQTT_EVENT_DELETED (mensagem expirada no outbox) nao chega: o pacote ESP32 do Arduino e
// compilado sem MQTT_REPORT_DELETED_MESSAGES. Mensagem sem confirmacao e tratada por prazo
// (ENVIO_PRAZO_PUBACK_MS, envio.cpp).
bool recebeConfirmacao(int& msgId);

// Conta as sessoes com o broker (muda a cada MQTT_EVENT_CONNECTED). O envio usa para saber que
// houve reconexao.
uint32_t sessoesMqtt();

// Proxima mensagem recebida no topico de comando, sem esperar. false se a fila estiver vazia.
bool recebeComando(MensagemComando& m);

// Resposta da sincronizacao recebida em {base}/sync/resposta (montada pela tarefa do esp_mqtt num
// buffer estatico unico). true e o texto (terminado em zero) se ha uma resposta a tratar; depois de
// tratar, chamar liberaRespostaSync(). Enquanto a anterior nao for liberada, as novas sao ignoradas
// (o dispositivo repete o pedido).
bool recebeRespostaSync(const char** texto, uint16_t* tamanho);
void liberaRespostaSync();

// Mensagens de comando descartadas porque a fila estava cheia (diagnostico).
uint32_t comandosPerdidos();
