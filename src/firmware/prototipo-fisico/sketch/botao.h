#pragma once
#include <stdint.h>

// Botao de troca de tela do LCD, com debouncing por hardware (filtro RC) e histerese na
// leitura por ADC. O circuito e as constantes de tempo estao em botao.cpp.

// Configura o pino e cria a tarefa do FreeRTOS que le o botao.
void iniciaBotao();

// Devolve true uma vez para cada acionamento (borda solto -> pressionado) ainda nao
// consumido. Deve ser chamada no loop(); toques feitos enquanto o loop() estava ocupado
// nao se perdem.
bool lerBotao();

// Acionamentos contados desde o boot (usado no teste dos 50 acionamentos).
uint32_t acionamentosBotao();

// Menor folga ja registrada na pilha da tarefa do botao, em bytes (diagnostico).
uint32_t folgaPilhaBotao();
