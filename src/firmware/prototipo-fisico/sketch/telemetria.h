#pragma once
#include <stdint.h>
#include "ciclo.h"
#include "sensor.h"

// Publicacoes MQTT do dispositivo (RF05), todas com QoS 1 e payload JSON.
//
// {base}/telemetria: uma mensagem por medicao, com os mesmos campos da linha do CSV e da tabela
// telemetry do banco. Os sete primeiros sao os obrigatorios do RF05; os demais permitem ordenar
// e desduplicar no backend (RN07). Exemplo:
//   {"device_id":"esp32-bancada-01","sensor_id":"AHT10",
//    "timestamp_coleta":"2026-11-18T10:00:00-03:00","tipo_medicao":"temperatura_ambiente",
//    "valor":24.3,"unidade":"C","status":"STATUS_NORMAL",
//    "pulsos":0,"amostra":125,"boot_id":3,"uptime_s":40,"hora_valida":true}
// timestamp_coleta fica vazio ("") e hora_valida false enquanto a hora nao foi sincronizada.
//
// {base}/evento/botao: uma mensagem por acionamento do botao. Exemplo:
//   {"device_id":"esp32-bancada-01","evento":"botao","acionamento":3,"tela":2,"total_telas":9,
//    "timestamp_coleta":"2026-11-18T10:00:05-03:00","hora_valida":true,"uptime_s":45}

// Publica as medicoes do ciclo fechado (leituras[i] pertence a SENSORES[i]). Sem conexao com o
// broker, nada e publicado e o ciclo fica so no cartao. Retorna quantas mensagens foram
// entregues ao cliente MQTT.
uint8_t publicarSensores(const Ciclo& c, const Leitura* leituras);

// Total de medicoes do ciclo (o que publicarSensores tenta publicar).
uint8_t totalMedicoes(const Leitura* leituras);

// Publica o evento do botao com o numero do acionamento e a tela exibida no LCD.
bool publicarEventoBotao(uint32_t acionamento, uint8_t tela, uint8_t totalTelas);
