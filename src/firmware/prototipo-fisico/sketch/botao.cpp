#include <Arduino.h>
#include <esp_task_wdt.h>
#include "botao.h"
#include "adc_compartilhado.h"
#include "config.h"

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
//
// Toque curto ou longo: o tipo do toque so e decidido pelo tempo pressionado.
//   - solto antes de TEMPO_SEGURAR_PORTAL_MS: conta um acionamento (troca de tela), na soltura;
//   - pressionado por TEMPO_SEGURAR_PORTAL_MS: conta um pedido de portal (portal.h) na hora,
//     sem esperar soltar; a soltura que vem depois nao conta como acionamento.
// Assim, segurar o botao para abrir o portal nao troca a tela nem publica um evento de botao.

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
static const uint16_t VOLTAS_WDT = 500;             // 500 x 2 ms: alimenta o watchdog a cada ~1 s

static TaskHandle_t tarefa = NULL;
static volatile uint32_t acionamentos = 0;   // so a tarefa escreve (32 bits: leitura atomica)
static uint32_t consumidos = 0;              // so o loop() escreve
static volatile uint32_t pedidosPortal = 0;  // so a tarefa escreve
static uint32_t pedidosConsumidos = 0;       // so o loop() escreve

// Le o no a cada PERIODO_LEITURA_MS. Na soltura, conta um acionamento se o toque foi curto;
// pressionado por TEMPO_SEGURAR_PORTAL_MS, conta um pedido de portal (uma vez por toque).
// Inscrita no watchdog de tarefas: se parar de voltar ao inicio do laco, o ESP32 reinicia.
static void tarefaBotao(void*) {
  esp_task_wdt_add(NULL);
  uint16_t mv = 0xFFFF;                 // sem leitura: considera solto
  leAdcMv(PINO_BOTAO, &mv);
  bool pressionado = mv < LIMIAR_PRESSIONA_MV;
  // Pressionado no boot: esse toque nao conta como acionamento nem abre o portal.
  bool longo = pressionado;             // toque atual ja virou pedido de portal (ou e do boot)
  TickType_t inicioToque = 0;
  const TickType_t TICKS_PORTAL = pdMS_TO_TICKS(TEMPO_SEGURAR_PORTAL_MS);
  TickType_t espera = pdMS_TO_TICKS(PERIODO_LEITURA_MS);
  if (espera == 0) espera = 1;
  uint16_t voltas = 0;
  for (;;) {
    // Alimenta o watchdog a cada VOLTAS_WDT voltas (~1 s), nao a cada leitura de 2 ms.
    if (++voltas >= VOLTAS_WDT) {
      esp_task_wdt_reset();
      voltas = 0;
    }
    vTaskDelay(espera);
    // ADC ocupado alem do prazo: pula esta leitura, sem mudar o estado.
    if (!leAdcMv(PINO_BOTAO, &mv)) continue;
    if (!pressionado && mv < LIMIAR_PRESSIONA_MV) {
      pressionado = true;
      longo = false;
      inicioToque = xTaskGetTickCount();
    } else if (pressionado && mv > LIMIAR_SOLTA_MV) {
      pressionado = false;
      if (!longo) acionamentos = acionamentos + 1;
    } else if (pressionado && !longo && xTaskGetTickCount() - inicioToque >= TICKS_PORTAL) {
      longo = true;
      pedidosPortal = pedidosPortal + 1;
    }
  }
}

// Configura o pino do botao e cria a tarefa de leitura.
void iniciaBotao() {
  configuraPinoAdc(PINO_BOTAO);   // faixa de leitura ate ~3,1 V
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

// Devolve true uma vez para cada vez que o botao completou TEMPO_SEGURAR_PORTAL_MS pressionado.
bool lerPedidoPortal() {
  if (pedidosConsumidos == pedidosPortal) return false;
  pedidosConsumidos++;
  return true;
}

uint32_t acionamentosBotao() {
  return acionamentos;
}

uint32_t folgaPilhaBotao() {
  return tarefa ? uxTaskGetStackHighWaterMark(tarefa) : 0;
}
