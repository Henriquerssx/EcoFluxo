#include <Arduino.h>
#include "config.h"

#if USA_VAZAMENTO

#include "sensor_vazamento.h"
#include "adc_compartilhado.h"

// PENDENTE: identificador ainda nao definido pela equipe.
static const char SENSOR_ID[] = "SENSOR_PENDENTE";

// GPIO 34: so entrada, ADC1, sem pull-up/pull-down interno. O sinal do modulo (alimentado
// em 5 V) chega ao pino por um divisor de tensao: os valores abaixo sao medidos NO PINO.
static const uint8_t PINO_SENSOR = 34;
static const uint8_t LEITURAS_MEDIA = 8;   // leituras do ADC por periodo, para suavizar ruido

// Limiar de "gota consideravel": uma gota que liga duas trilhas da placa faz o sinal subir.
// Fonte dos valores: teste na bancada pela equipe (placa seca x uma gota sobre as trilhas).
// A histerese evita alternar entre SECO e MOLHADO com o sinal perto do limiar.
static const uint16_t LIMIAR_MOLHADO_MV = 500;   // a partir daqui: molhado
static const uint16_t LIMIAR_SECO_MV = 300;      // abaixo daqui: volta a seco

// Capturado no fim de cada janela e usado em fecha().
static uint16_t sinalMv = 0;
static bool molhado = false;
static bool falhaPeriodo = false;

static void inicia() {
  configuraPinoAdc(PINO_SENSOR);
}

static void captura(uint32_t decorridoMs, bool janelaAtrasada) {
  (void)decorridoMs;
  uint32_t soma = 0;
  for (uint8_t i = 0; i < LEITURAS_MEDIA; i++) soma += leAdcMv(PINO_SENSOR);
  sinalMv = soma / LEITURAS_MEDIA;

  // Falha: so a janela muito atrasada (amostra perdida), como no sensor de agua.
  falhaPeriodo = janelaAtrasada;
  if (falhaPeriodo) return;   // mantem o estado anterior

  bool antes = molhado;
  if (sinalMv >= LIMIAR_MOLHADO_MV) molhado = true;
  else if (sinalMv < LIMIAR_SECO_MV) molhado = false;
  if (molhado != antes) {   // aviso so na mudanca de estado
    Serial.println(molhado ? "Vazamento: sensor MOLHADO" : "Vazamento: sensor SECO");
  }
}

static void fecha(Leitura& r) {
  r.falha = falhaPeriodo;
  r.n = 2;
  r.med[0] = {"sinal_vazamento", "mV", (float)sinalMv, 0, 0};
  // Ultima medicao do periodo: e o tipoRestauro (so recupera amostra e boot_id).
  r.med[1] = {"vazamento_detectado", "bool", molhado ? 1.0f : 0.0f, 0, 0};

  // Uma tela: estado e sinal na linha 1, aviso na linha 2.
  r.nTelas = 1;
  if (falhaPeriodo) {
    snprintf(r.tela[0][0], TAM_TEXTO_LCD, "SEM LEITURA");
    snprintf(r.tela[0][1], TAM_TEXTO_LCD, "Vazamento");
  } else {
    snprintf(r.tela[0][0], TAM_TEXTO_LCD, "%s %umV", molhado ? "MOLHADO" : "SECO", sinalMv);
    snprintf(r.tela[0][1], TAM_TEXTO_LCD, "%s", molhado ? "VAZAMENTO!" : "Sem vazam.");
  }
}

// Nao ha total acumulado: o estado (seco/molhado) e lido de novo a cada periodo.
static void restaura(uint32_t) {}

static bool falhaAtiva(uint8_t) {
  return false;   // sem falhas proprias; a janela atrasada e tratada em saidas.cpp
}

const Sensor sensorVazamento = {
  SENSOR_ID,
  "vazamento",
  "/telemetria_vazamento.csv",
  "vazamento_detectado",
  0,
  nullptr,
  inicia,
  captura,
  fecha,
  restaura,
  falhaAtiva,
};

#endif
