#include <Arduino.h>
#include "config.h"

#if USA_AGUA

#include "sensor_agua.h"
#include "saidas.h"

// sensor_id (RF05): modelo do sensor, no padrao da tabela telemetry do banco.
static const char SENSOR_ID[] = "YF-S201";

static const uint8_t MASCARA_FALHA_AGUA[] = {
  LED_R | LED_Z,   // 0: vazao acima de CalculoAgua::VAZAO_MAX_LMIN
};

SensorAgua::SensorAgua(uint8_t pino_)
    : Sensor(SENSOR_ID, "agua", "/telemetria_agua.csv", "volume_acumulado",
             sizeof(MASCARA_FALHA_AGUA), MASCARA_FALHA_AGUA),
      pino(pino_) {}

// Interrupcao: soma um pulso a cada borda de descida do sinal do sensor.
void IRAM_ATTR SensorAgua::contaPulso(void* arg) {
  static_cast<SensorAgua*>(arg)->pulsos++;
}

// Configura o pino do sensor e a interrupcao que conta os pulsos desta instancia.
void SensorAgua::inicia() {
  pinMode(pino, INPUT);
  attachInterruptArg(digitalPinToInterrupt(pino), contaPulso, this, FALLING);
}

// Fecha a contagem da janela; a vazao e as falhas sao calculadas em CalculoAgua.
void SensorAgua::captura(uint32_t decorridoMs, bool janelaAtrasada) {
  calculo.captura(pulsos, decorridoMs, janelaAtrasada);

  // Abaixo da faixa garantida (1 L/min): aviso so na mudanca de estado, sem alterar o status do
  // CSV nem os LEDs.
  bool abaixoFaixa = calculo.abaixoFaixa();
  if (abaixoFaixa != abaixoFaixaAntes) {
    Serial.println(abaixoFaixa ? "AVISO: vazao abaixo de 1 L/min, precisao do sensor nao garantida"
                               : "Vazao de volta a faixa do sensor ou sem fluxo");
    abaixoFaixaAntes = abaixoFaixa;
  }
}

#endif
