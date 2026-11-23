#pragma once
#include <stdint.h>

// Botao de troca de tela do LCD e de abertura do portal do Wi-Fi (segurando), com debouncing por hardware (filtro RC) e histerese na
// leitura por ADC. O circuito e as constantes de tempo estao em botao.cpp.

// Configura o pino e cria a tarefa do FreeRTOS que le o botao.
void iniciaBotao();

// Devolve true uma vez para cada acionamento (toque curto, contado na soltura) ainda nao
// consumido. Deve ser chamada no loop(); toques feitos enquanto o loop() estava ocupado
// nao se perdem. Toque que chegou a TEMPO_SEGURAR_PORTAL_MS (config.h) nao conta aqui.
bool lerBotao();

// Devolve true uma vez para cada vez que o botao ficou pressionado por TEMPO_SEGURAR_PORTAL_MS
// (pedido para abrir ou fechar o portal do Wi-Fi). Deve ser chamada no loop().
bool lerPedidoPortal();

// Acionamentos contados desde o boot (usado no teste dos 50 acionamentos).
uint32_t acionamentosBotao();

// Menor folga ja registrada na pilha da tarefa do botao, em bytes (diagnostico).
uint32_t folgaPilhaBotao();
