#include <Arduino.h>
#include "botao.h"

// Circuito (debouncing por hardware):
//
//   3V3 --[R1 10k]--+--[R2 10k]--+------------- GPIO 35
//                   |            |
//                [botao]      [C 100nF]
//                   |            |
//                  GND          GND
//
// Solto: C carrega por R1 + R2 e o no do GPIO vai a 3,3 V. Pressionado: o no entre R1 e R2
// vai a 0 V e C descarrega por R2 ate 0 V. Constantes de tempo: subida (R1 + R2) x C = 2 ms;
// descida R2 x C = 1 ms.
// O bounce do contato acontece no no entre R1 e R2; o C so acompanha devagar, entao o pino
// nao ve o bounce.
//
// Histerese: o filtro RC tira o bounce, mas deixa as bordas lentas. O pino digital do ESP32
// tem um limiar so e, sem histerese, oscila quando a tensao passa devagar por ele, contando
// toques a mais. Por isso o no e lido em tensao (ADC) com dois limiares, como um Schmitt
// trigger:
//   - so vira "pressionado" quando cai abaixo de LIMIAR_PRESSIONA_MV;
//   - so volta a "solto" quando sobe acima de LIMIAR_SOLTA_MV.
// Entre os dois, o estado nao muda. Nao ha janela de tempo de debouncing no codigo.
//
// Leitura em tarefa propria: antes, o pino era lido no loop(). Enquanto o loop() estava
// ocupado (gravacao no cartao, escrita no LCD pelo I2C), um toque curto podia comecar e
// terminar sem nenhuma leitura, e o toque era perdido. Agora uma tarefa do FreeRTOS, com
// prioridade maior que a do loop(), le o pino a cada PERIODO_LEITURA_MS e so conta os
// toques; o loop() consome a contagem quando puder, sem perder nenhum.

// GPIO 35: somente entrada, do ADC1 e fora dos pinos de strapping (0, 2, 5, 12, 15). Nao
// tem pull-up interno; o pull-up e o R1 externo.
static const uint8_t PINO_BOTAO = 35;

static const uint32_t LIMIAR_PRESSIONA_MV = 1500;   // abaixo disso: pressionado
static const uint32_t LIMIAR_SOLTA_MV = 2200;       // acima disso: solto

// Tarefa de leitura. Prioridade 2: acima do loop() (prioridade 1), no mesmo nucleo, para
// interromper o loop() quando ele demora. A tarefa passa quase todo o tempo bloqueada.
static const uint32_t PERIODO_LEITURA_MS = 2;
static const uint32_t PILHA_TAREFA = 3072;          // bytes; conferir com folgaPilhaBotao()
static const UBaseType_t PRIORIDADE_TAREFA = 2;

static TaskHandle_t tarefa = NULL;
static volatile uint32_t acionamentos = 0;   // so a tarefa escreve (32 bits: leitura atomica)
static uint32_t consumidos = 0;              // so o loop() escreve

// Le o no a cada PERIODO_LEITURA_MS e conta um acionamento na passagem de solto para
// pressionado; segurar o botao conta uma vez.
static void tarefaBotao(void*) {
  bool pressionado = analogReadMilliVolts(PINO_BOTAO) < LIMIAR_PRESSIONA_MV;   // nao conta no boot
  TickType_t espera = pdMS_TO_TICKS(PERIODO_LEITURA_MS);
  if (espera == 0) espera = 1;
  for (;;) {
    uint32_t mv = analogReadMilliVolts(PINO_BOTAO);
    if (!pressionado && mv < LIMIAR_PRESSIONA_MV) {
      pressionado = true;
      acionamentos = acionamentos + 1;
    } else if (pressionado && mv > LIMIAR_SOLTA_MV) {
      pressionado = false;
    }
    vTaskDelay(espera);
  }
}

// Configura o pino do botao e cria a tarefa de leitura.
void iniciaBotao() {
  pinMode(PINO_BOTAO, INPUT);
  analogSetPinAttenuation(PINO_BOTAO, ADC_11db);   // faixa de leitura ate ~3,1 V
  BaseType_t ok = xTaskCreatePinnedToCore(tarefaBotao, "botao", PILHA_TAREFA, NULL,
                                          PRIORIDADE_TAREFA, &tarefa, ARDUINO_RUNNING_CORE);
  if (ok != pdPASS) {
    tarefa = NULL;
    Serial.println("!!! Falha ao criar a tarefa do botao");
  }
}

// Devolve true uma vez para cada acionamento ainda nao consumido. Se varios toques
// aconteceram enquanto o loop() estava ocupado, cada chamada consome um.
bool lerBotao() {
  if (consumidos == acionamentos) return false;
  consumidos++;
  return true;
}

uint32_t acionamentosBotao() {
  return acionamentos;
}

uint32_t folgaPilhaBotao() {
  return tarefa ? uxTaskGetStackHighWaterMark(tarefa) : 0;
}
