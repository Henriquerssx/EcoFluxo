#pragma once
#include <Arduino.h>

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

// Mensagem recebida em {base}/comando, copiada pela tarefa do esp_mqtt para o loop().
struct MensagemComando {
  uint32_t tamanho;                     // tamanho total do payload, em bytes
  bool grande;                          // maior que MAX_PAYLOAD_COMANDO: texto nao copiado
  char texto[MAX_PAYLOAD_COMANDO + 1];  // payload terminado em zero
};

void iniciaRede();                 // no setup(): inicia o Wi-Fi e o cliente MQTT (nao bloqueia)
void atualizaRede(uint32_t agora); // no loop(): reforca a reconexao do Wi-Fi e inicia o NTP

bool wifiConectado();              // Wi-Fi com endereco IP
bool mqttConectado();              // sessao ativa com o broker

// Publica em jll/{propriedade}/{ativo}/{subtopico} com QoS 1 (o broker confirma com PUBACK).
// Retorna false se nao houver sessao com o broker; a mensagem nao e guardada para depois.
bool publicaMqtt(const char* subtopico, const char* payload, bool retido = false);

// Proxima mensagem recebida no topico de comando, sem esperar. false se a fila estiver vazia.
bool recebeComando(MensagemComando& m);

// Mensagens de comando descartadas porque a fila estava cheia (diagnostico).
uint32_t comandosPerdidos();
