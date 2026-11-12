#include <Arduino.h>
#include "botao.h"

// Circuito (debouncing por hardware):
//
//   3V3 --[R1 10k]--+------------------------ GPIO 14
//                   |
//                   +--[R2 1k]--[botao]------ GND
//                   |
//                 [C 1uF]  (+ no no do GPIO, - no GND)
//                   |
//                  GND
//
// Solto: C carrega por R1 e o no fica em 3,3 V. Pressionado: C descarrega por R2 e o no vai
// a cerca de 0,3 V. Constantes de tempo: subida R1 x C = 10 ms; descida (R1 || R2) x C = 0,9 ms.
// R2 tambem limita a corrente de descarga do capacitor pelos contatos do botao.
//
// Histerese (no lugar do 74HC14): o filtro RC tira o bounce, mas deixa a subida lenta. O pino
// digital do ESP32 tem um limiar so e, sem histerese, oscila quando a tensao passa devagar por
// ele, contando um acionamento a mais ao soltar o botao (medido: 89 a 94 eventos em 50 toques).
// Por isso o no e lido em tensao (ADC) com dois limiares, como um Schmitt trigger:
//   - so vira "pressionado" quando cai abaixo de LIMIAR_PRESSIONA_MV;
//   - so volta a "solto" quando sobe acima de LIMIAR_SOLTA_MV.
// Entre os dois, o estado nao muda. Nao ha delay() nem janela de tempo no codigo.
// Com um 74HC14 entre o no e o pino, basta voltar a ler o pino com digitalRead().
//
// O pino e lido no loop() (polling), e nao por interrupcao.

// GPIO 14: livre no projeto e fora dos pinos de strapping (0, 2, 5, 12, 15). O GPIO 34 ficou
// reservado a outro uso da equipe. O pull-up e o R1 externo; o interno do pino nao e usado.
// ATENCAO: o GPIO 14 e do ADC2, que nao funciona com o Wi-Fi ligado. Quando entrar o Wi-Fi
// (MQTT), passar o fio para um pino do ADC1 livre (ex.: GPIO 35) e trocar PINO_BOTAO.
static const uint8_t PINO_BOTAO = 14;

static const uint32_t LIMIAR_PRESSIONA_MV = 1500;   // abaixo disso: pressionado
static const uint32_t LIMIAR_SOLTA_MV = 2200;       // acima disso: solto

static bool pressionado = false;
static uint32_t acionamentos = 0;

// Configura o pino do botao e guarda o estado inicial (nao gera acionamento no boot).
void iniciaBotao() {
  pinMode(PINO_BOTAO, INPUT);
  analogSetPinAttenuation(PINO_BOTAO, ADC_11db);   // faixa de leitura ate ~3,1 V
  pressionado = analogReadMilliVolts(PINO_BOTAO) < LIMIAR_PRESSIONA_MV;
}

// Devolve true so na passagem de solto para pressionado; segurar o botao conta uma vez.
bool lerBotao() {
  uint32_t mv = analogReadMilliVolts(PINO_BOTAO);
  if (!pressionado && mv < LIMIAR_PRESSIONA_MV) {
    pressionado = true;
    acionamentos++;
    return true;
  }
  if (pressionado && mv > LIMIAR_SOLTA_MV) pressionado = false;
  return false;
}

uint32_t acionamentosBotao() {
  return acionamentos;
}
