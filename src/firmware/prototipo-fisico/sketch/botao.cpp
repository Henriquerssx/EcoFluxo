#include <Arduino.h>
#include "botao.h"

// Circuito (debouncing por hardware):
//
//   3V3 --[R1 10k]--+------------------------ GPIO 14
//                   |
//                   +--[R2 1k]--[botao]------ GND
//                   |
//                 [C 10uF]  (+ no no do GPIO, - no GND)
//                   |
//                  GND
//
// Solto: C carrega por R1 e o pino fica em 3,3 V (nivel alto).
// Pressionado: C descarrega por R2 e o pino vai a cerca de 0,3 V (nivel baixo).
// Constantes de tempo: subida R1 x C = 100 ms; descida (R1 || R2) x C = 9,1 ms.
// O pino leva cerca de 16 ms para cair abaixo do limiar baixo e cerca de 130 ms para
// voltar acima do limiar alto, mais que o bounce dos contatos (poucos ms). Assim, o
// bounce nao chega ao pino e o codigo nao precisa de delay() nem de janela de tempo:
// basta comparar a leitura atual com a anterior e contar a borda solto -> pressionado.
// R2 tambem limita a corrente de descarga do capacitor pelos contatos do botao.
//
// O pino e lido no loop() (polling), e nao por interrupcao: numa borda lenta, como a do
// filtro RC, uma interrupcao poderia disparar mais de uma vez enquanto o nivel passa pelo
// limiar. Um acionamento mantem o nivel baixo por pelo menos uns 150 ms (toque + subida),
// tempo de sobra para o loop() ver a borda mesmo quando o cartao SD atrasa uma passagem.

// GPIO 14: livre no projeto e fora dos pinos de strapping (0, 2, 5, 12, 15). O GPIO 34 ficou
// reservado a outro uso da equipe. O pull-up e o R1 externo; o interno do pino nao e usado.
static const uint8_t PINO_BOTAO = 14;

// Nivel do pino com o botao pressionado. Se for usado o 74HC14 (Schmitt trigger inversor)
// entre o filtro e o pino, a logica se inverte: trocar para HIGH.
static const int NIVEL_PRESSIONADO = LOW;

static int nivelAnterior = !NIVEL_PRESSIONADO;
static uint32_t acionamentos = 0;

// Configura o pino do botao e guarda o nivel inicial (nao gera acionamento no boot).
void iniciaBotao() {
  pinMode(PINO_BOTAO, INPUT);
  nivelAnterior = digitalRead(PINO_BOTAO);
}

// Devolve true so na passagem de solto para pressionado; segurar o botao conta uma vez.
bool lerBotao() {
  int nivel = digitalRead(PINO_BOTAO);
  bool pressionou = (nivel == NIVEL_PRESSIONADO && nivelAnterior != NIVEL_PRESSIONADO);
  nivelAnterior = nivel;
  if (pressionou) acionamentos++;
  return pressionou;
}

uint32_t acionamentosBotao() {
  return acionamentos;
}
