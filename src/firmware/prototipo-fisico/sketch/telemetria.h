#pragma once
#include <stdint.h>
#include <stddef.h>
#include "ciclo.h"
#include "sensor.h"
#include "armazenamento.h"
#include "saidas.h"

// Maior payload de uma mensagem individual (a telemetria tem cerca de 300 bytes).
const size_t TAM_PAYLOAD_TELEMETRIA = 384;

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

// Com o cartao funcionando, a telemetria sai do CSV (envio.h, montaTelemetriaCsv). Valor NaN
// ou infinito vai como 0 com STATUS_SENSOR_FAULT (o CSV continua gravando "nan"). Uma linha
// deste boot gravada sem hora sai com a hora recalculada pelo uptime e hora_valida true.

// Publica as medicoes do ciclo fechado direto da RAM (leituras[i] pertence a SENSORES[i]).
// Usada so com o cartao em falha (ausente, erro ao abrir, gravacao incompleta ou modo
// degradado). Sem conexao com o broker, nada e publicado e o ciclo se perde. Retorna quantas
// mensagens foram entregues ao cliente MQTT.
uint8_t publicarSensores(const Ciclo& c, const Leitura* leituras);

// Monta o JSON de {base}/telemetria a partir de uma linha do CSV do sensor sensorId. Retorna
// false se o valor gravado nao for numero nem NaN/infinito ou se o payload nao couber.
bool montaTelemetriaCsv(char* destino, size_t tamanho, const char* sensorId, const LinhaCsv& l);

// {base}/telemetria/lote (backlog, fase 3 do plano de envio): um sensor por lote, linhas na ordem
// do CSV, com as mesmas regras da mensagem individual. Exemplo:
//   {"device_id":"esp32-bancada-01","sensor_id":"AHT10",
//    "colunas":["amostra","boot_id","uptime_s","timestamp_coleta","hora_valida","tipo_medicao",
//               "valor","unidade","status","pulsos"],
//    "linhas":[[125,3,40,"2026-11-18T10:00:00-03:00",1,"temperatura_ambiente",24.3,"C","STATUS_NORMAL",0]]}
// montaCabecalhoLote escreve ate o '[' de "linhas"; montaLinhaLote escreve um item de "linhas".
// Devolvem os bytes escritos, 0 se nao couber, e montaLinhaLote -1 se a linha estiver corrompida.
int montaCabecalhoLote(char* destino, size_t tamanho, const char* sensorId);
int montaLinhaLote(char* destino, size_t tamanho, const LinhaCsv& l);

// Total de medicoes do ciclo (o que publicarSensores tenta publicar).
uint8_t totalMedicoes(const Leitura* leituras);

// {base}/evento/sd (retido): estado do cartao, publicado so na mudanca (sketch.ino). Exemplos:
//   {"device_id":"esp32-bancada-01","estado":"falha","motivo":"ausente","uptime_s":120}
//   {"device_id":"esp32-bancada-01","estado":"ok","uptime_s":300}
// Motivos: ausente, abrir, incompleto, degradado. A plataforma abre um aviso na falha e o resolve
// com "ok". Retorna false se nao houver sessao com o broker (tentar de novo depois).
bool publicarEventoSd(EstadoSd estado);

// Publica o evento do botao com o numero do acionamento e a tela exibida no LCD.
bool publicarEventoBotao(uint32_t acionamento, uint8_t tela, uint8_t totalTelas);

// {base}/evento/buzzer (retido): o que o buzzer esta tocando, publicado so na mudanca (sketch.ino).
//   {"device_id":"esp32-bancada-01","modo":"continuo","uptime_s":1234}
// Modos: continuo (alerta Critico, 5 s), aviso (grupos de bipes, 5 s), desligado. Retorna false se
// nao houver sessao com o broker (tentar de novo depois).
bool publicarEventoBuzzer(ModoBuzzer modo);
