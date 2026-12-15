#include <Arduino.h>
#include "config.h"

#if USA_VAZAMENTO

#include "sensor_vazamento.h"
#include "adc_compartilhado.h"
#include "saidas.h"

// sensor_id (RF05): modelo do sensor, no padrao da tabela telemetry do banco.
static const char SENSOR_ID[] = "NIVEL-AGUA";

// GPIO 34: so entrada, ADC1, sem pull-up/pull-down interno. O modulo e alimentado em 3,3 V e
// o sinal (S) vai direto ao pino, sem divisor de tensao: os valores abaixo sao medidos no pino.
static const uint8_t PINO_SENSOR = 34;
static const uint8_t LEITURAS_MEDIA = 8;   // leituras do ADC por periodo, para suavizar ruido

// Limiar de "gota consideravel": uma gota que liga duas trilhas da placa faz o sinal subir.
// Fonte dos valores: teste na bancada pela equipe (placa seca x uma gota sobre as trilhas).
// A histerese evita alternar entre SECO e MOLHADO com o sinal perto do limiar.
static const uint16_t LIMIAR_MOLHADO_MV = 500;   // a partir daqui: molhado
static const uint16_t LIMIAR_SECO_MV = 300;      // abaixo daqui: volta a seco

// Falhas do proprio sensor. VALORES PROVISORIOS: medir na bancada o sinal com o sensor solto
// (pino flutuando: GPIO 34 nao tem pull interno), em curto e com a placa toda molhada.
// Diferenca entre a maior e a menor das LEITURAS_MEDIA leituras acima disto: sinal instavel,
// tipico de pino flutuando (sensor ou fio solto). Placa seca ou molhada da um sinal estavel.
static const uint16_t VARIACAO_MAX_MV = 300;
// Sinal acima disto: acima do que o modulo entrega em 3,3 V (sinal em curto com a alimentacao).
// Deve ficar acima do maior sinal medido com a placa toda molhada.
static const uint16_t SINAL_MAX_MV = 3000;

// Capturado no fim de cada janela e usado em fecha().
static uint16_t sinalMv = 0;
static bool molhado = false;
static bool falhaSensor = false;        // ADC indisponivel, sinal instavel ou acima do maximo
static bool falhaPeriodo = false;
static bool falhaSensorAntes = false;

static void inicia() {
  configuraPinoAdc(PINO_SENSOR);
}

static void captura(uint32_t decorridoMs, bool janelaAtrasada) {
  (void)decorridoMs;
  uint32_t soma = 0;
  uint16_t minMv = 0xFFFF, maxMv = 0;
  bool adcOk = true;
  for (uint8_t i = 0; i < LEITURAS_MEDIA && adcOk; i++) {
    uint16_t mv;
    adcOk = leAdcMv(PINO_SENSOR, &mv);
    if (!adcOk) break;
    soma += mv;
    if (mv < minMv) minMv = mv;
    if (mv > maxMv) maxMv = mv;
  }
  if (adcOk) sinalMv = soma / LEITURAS_MEDIA;

  // Falha: ADC ocupado alem do prazo, sinal instavel (sensor solto), sinal acima do maximo
  // (sinal em curto com a alimentacao) ou janela muito atrasada (amostra perdida).
  falhaSensor = !adcOk || (uint16_t)(maxMv - minMv) > VARIACAO_MAX_MV || sinalMv > SINAL_MAX_MV;
  falhaPeriodo = janelaAtrasada || falhaSensor;
  if (falhaSensor != falhaSensorAntes) {   // aviso so na mudanca de estado
    Serial.println(falhaSensor ? "!!! Vazamento: sinal instavel ou fora da faixa (sensor solto?)"
                               : "Vazamento: sinal de volta ao normal");
    falhaSensorAntes = falhaSensor;
  }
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

  // Uma tela: o nome na linha 1 (em maiusculas com "!" quando detecta agua) e o estado com o
  // sinal na linha 2. Pior caso: "MOLHADO 3300 mV" (15 colunas).
  r.nTelas = 1;
  snprintf(r.tela[0][0], TAM_TEXTO_LCD, "%s", !falhaPeriodo && molhado ? "VAZAMENTO!" : "Vazamento");
  if (falhaPeriodo) snprintf(r.tela[0][1], TAM_TEXTO_LCD, falhaSensor ? "FALHA SENSOR" : "SEM LEITURA");
  else snprintf(r.tela[0][1], TAM_TEXTO_LCD, "%s %u mV", molhado ? "MOLHADO" : "Seco", sinalMv);
}

// Nao ha total acumulado: o estado (seco/molhado) e lido de novo a cada periodo.
static void restaura(uint32_t) {}

// Informa se a falha i esta ativa (0: sinal instavel ou fora da faixa). A janela atrasada e
// tratada em saidas.cpp.
static bool falhaAtiva(uint8_t i) {
  return i == 0 && falhaSensor;
}

// Mesma combinacao da energia (sinal analogico fora da faixa). O LED branco e o LCD dizem a
// qual sensor ela se refere.
static const uint8_t MASCARA_FALHA_VAZAMENTO[] = {
  LED_R,   // 0: sinal instavel (sensor solto), acima do maximo ou ADC indisponivel
};

const Sensor sensorVazamento = {
  SENSOR_ID,
  "vazamento",
  "/telemetria_vazamento.csv",
  "vazamento_detectado",
  sizeof(MASCARA_FALHA_VAZAMENTO),
  MASCARA_FALHA_VAZAMENTO,
  inicia,
  captura,
  fecha,
  restaura,
  falhaAtiva,
};

#endif
