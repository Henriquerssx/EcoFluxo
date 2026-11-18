#pragma once
#include <Arduino.h>

// Conexao Wi-Fi e MQTT (RF03, RF05, RNF06). A rede roda fora do loop(): o Wi-Fi e o cliente
// MQTT do ESP-IDF (esp_mqtt) tem tarefas proprias, entao uma queda de rede ou do broker nao
// atrasa a medicao, a gravacao no cartao, o LCD nem o botao, e nao aciona o watchdog.
//
// Topicos (convencao documentada no README): jll/{propriedade}/{ativo}/{subtopico}, com
// MQTT_PROPRIEDADE e MQTT_ATIVO em config.h. Os dados de acesso ficam em segredos.h, fora do
// repositorio.

void iniciaRede();                 // no setup(): inicia o Wi-Fi e o cliente MQTT (nao bloqueia)
void atualizaRede(uint32_t agora); // no loop(): reforca a reconexao do Wi-Fi (nao bloqueia)

bool wifiConectado();              // Wi-Fi com endereco IP
bool mqttConectado();              // sessao ativa com o broker

// Publica em jll/{propriedade}/{ativo}/{subtopico} com QoS 1 (o broker confirma com PUBACK).
// Retorna false se nao houver sessao com o broker; a mensagem nao e guardada para depois.
bool publicaMqtt(const char* subtopico, const char* payload, bool retido = false);
