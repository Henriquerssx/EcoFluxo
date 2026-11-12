#pragma once
#include <stdint.h>

// Botao de troca de tela do LCD, com debouncing por hardware (filtro RC).
// O circuito e os valores de R e C estao em prototipo-documentacao.md.

void iniciaBotao();

// Le o pino e devolve true uma unica vez por acionamento (borda solto -> pressionado).
// Deve ser chamada a cada passagem do loop(), sem delay().
bool lerBotao();

// Acionamentos contados desde o boot (usado no teste dos 50 acionamentos).
uint32_t acionamentosBotao();
