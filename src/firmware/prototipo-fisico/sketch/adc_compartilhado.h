#pragma once
#include <stdint.h>

// Acesso ao ADC do ESP32 dividido entre tarefas (botao, energia e vazamento).
//
// O driver do ADC (adc_oneshot) nao espera a unidade ficar livre: se duas tarefas leem a
// mesma unidade ao mesmo tempo, uma delas recebe "adc oneshot read fail" e o
// analogReadMilliVolts() devolve 0 mV, que vira leitura falsa (toque fantasma no botao, DC
// puxado para baixo na energia). Por isso toda leitura e configuracao de pino analogico passa
// por estas funcoes, que usam um mutex unico.

// Configura o pino como entrada analogica (atenuacao de 11 dB, faixa ate ~3,1 V) e faz a
// primeira leitura, que prepara o canal e a calibracao. Chamar no setup(), antes de criar a
// tarefa que le o pino.
void configuraPinoAdc(uint8_t pino);

// Le o pino em mV com o ADC travado.
uint16_t leAdcMv(uint8_t pino);

// Trava e libera o ADC para varias leituras seguidas (ex.: tensao e corrente do mesmo par).
// Entre as duas chamadas, usar analogReadMilliVolts() direto.
void travaAdc();
void liberaAdc();
