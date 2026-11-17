#pragma once
#include <stdint.h>

// Acesso ao ADC do ESP32 dividido entre tarefas (botao, energia e vazamento).
//
// O driver do ADC (adc_oneshot) nao espera a unidade ficar livre: se duas tarefas leem a
// mesma unidade ao mesmo tempo, uma delas recebe "adc oneshot read fail" e o
// analogReadMilliVolts() devolve 0 mV, que vira leitura falsa (toque fantasma no botao, DC
// puxado para baixo na energia). Por isso toda leitura e configuracao de pino analogico passa
// por estas funcoes, que usam um mutex unico.
//
// A trava tem prazo (ESPERA_ADC_MS): se uma tarefa travar segurando o ADC, as outras nao
// ficam presas para sempre; a leitura e tratada como falha por quem chamou.

// Prazo para obter o ADC. VALOR PROVISORIO: cada posse normal dura so uma ou duas conversoes.
const uint32_t ESPERA_ADC_MS = 100;

// Configura o pino como entrada analogica (atenuacao de 11 dB, faixa ate ~3,1 V) e faz a
// primeira leitura, que prepara o canal e a calibracao. Chamar no setup(), antes de criar a
// tarefa que le o pino.
void configuraPinoAdc(uint8_t pino);

// Le o pino em mV com o ADC travado. false: o ADC nao ficou livre no prazo (mv nao muda).
bool leAdcMv(uint8_t pino, uint16_t* mv);

// Trava e libera o ADC para varias leituras seguidas (ex.: tensao e corrente do mesmo par).
// Entre as duas chamadas, usar analogReadMilliVolts() direto. travaAdc() devolve false se o
// ADC nao ficou livre no prazo; nesse caso, nao chamar liberaAdc().
bool travaAdc(uint32_t esperaMs = ESPERA_ADC_MS);
void liberaAdc();
