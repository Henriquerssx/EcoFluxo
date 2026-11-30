#pragma once
#include <stdint.h>

// Motivo do reinicio, contador de reinicios seguidos por watchdog ou panic (ciclo de
// reinicios) e verificacao do heap.
//
// O contador fica em memoria RTC nao inicializada (RTC_NOINIT_ATTR): sobrevive a reinicio por
// watchdog, panic e software, mas nao e flash, entao nao gasta a flash e nada e gravado na
// NVS. Ao ligar a energia o conteudo e lixo e e descartado (numero magico e motivo do reinicio).

// Chamar no inicio do setup(), antes de tudo: le o motivo, atualiza o contador e decide se
// este boot entra em modo degradado.
void iniciaReinicio();

// Texto do motivo do ultimo reinicio (literais na flash).
const char* motivoReinicio();

// Codigo do motivo (esp_reset_reason_t), gravado no cartao no inicio de cada boot (linha
// motivo_reinicio, armazenamento.cpp). A plataforma usa o codigo para reconstruir a hora das
// linhas sem hora: reinicio por software, panic ou watchdog nao desliga o ESP32 (intervalo curto).
uint8_t codigoReinicio();

// Reinicios seguidos por watchdog ou panic, contando este boot.
uint8_t reiniciosSeguidos();

// true se este boot entrou em modo degradado (ciclo de reinicios detectado): o cartao fica
// desativado ate o proximo reinicio pelo EN, desligamento ou reinicio por software.
bool modoDegradado();

// Chamar a cada periodo fechado. Depois de CICLOS_ZERA_REINICIOS periodos sem reiniciar,
// zera o contador (o modo degradado deste boot continua ate o proximo reinicio).
void periodoConcluido(uint32_t periodosBoot);

// Confere o heap. Abaixo do minimo, imprime o motivo e reinicia o ESP32 por software.
// Chamar logo depois de gravar o ciclo, para nao perder dados.
void verificaHeap();
