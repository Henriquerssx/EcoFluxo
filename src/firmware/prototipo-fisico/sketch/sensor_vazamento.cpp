#include <Arduino.h>
#include "config.h"

#if USA_VAZAMENTO

#include "sensor_vazamento.h"
#include "adc_compartilhado.h"
#include "saidas.h"

// sensor_id (RF05): modelo do sensor, no padrao da tabela telemetry do banco.
static const char SENSOR_ID[] = "NIVEL-AGUA";

// Mesma combinacao da energia (sinal analogico fora da faixa). O LED branco e o LCD dizem a
// qual sensor ela se refere.
static const uint8_t MASCARA_FALHA_VAZAMENTO[] = {
  LED_R,   // 0: sinal instavel (sensor solto), acima do maximo ou ADC indisponivel
};

SensorVazamento::SensorVazamento(uint8_t pino_)
    : Sensor(SENSOR_ID, "vazamento", "/telemetria_vazamento.csv", "vazamento_detectado",
             sizeof(MASCARA_FALHA_VAZAMENTO), MASCARA_FALHA_VAZAMENTO),
      pino(pino_) {}

void SensorVazamento::inicia() {
  configuraPinoAdc(pino);
}

// Le o ADC LEITURAS_MEDIA vezes; as falhas e o estado seco ou molhado sao decididos em
// CalculoVazamento. A janela atrasada e tratada em saidas.cpp.
void SensorVazamento::captura(uint32_t decorridoMs, bool janelaAtrasada) {
  (void)decorridoMs;
  uint32_t soma = 0;
  uint16_t minMv = 0xFFFF, maxMv = 0;
  bool adcOk = true;
  for (uint8_t i = 0; i < LEITURAS_MEDIA && adcOk; i++) {
    uint16_t mv;
    adcOk = leAdcMv(pino, &mv);
    if (!adcOk) break;
    soma += mv;
    if (mv < minMv) minMv = mv;
    if (mv > maxMv) maxMv = mv;
  }

  bool molhadoAntes = calculo.molhado();
  calculo.captura(adcOk, (uint16_t)(soma / LEITURAS_MEDIA), minMv, maxMv, janelaAtrasada);

  bool falhaSensor = calculo.falhaDoSensor();
  if (falhaSensor != falhaSensorAntes) {   // aviso so na mudanca de estado
    Serial.println(falhaSensor ? "!!! Vazamento: sinal instavel ou fora da faixa (sensor solto?)"
                               : "Vazamento: sinal de volta ao normal");
    falhaSensorAntes = falhaSensor;
  }
  if (calculo.molhado() != molhadoAntes) {   // aviso so na mudanca de estado
    Serial.println(calculo.molhado() ? "Vazamento: sensor MOLHADO" : "Vazamento: sensor SECO");
  }
}

#endif
