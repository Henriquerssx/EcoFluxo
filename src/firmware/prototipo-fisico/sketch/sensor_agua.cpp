#include <Arduino.h>
#include "config.h"

#if USA_AGUA

#include "sensor_agua.h"
#include "saidas.h"

// sensor_id (RF05): modelo do sensor, no padrao da tabela telemetry do banco.
static const char SENSOR_ID[] = "YF-S201";

static const uint8_t PINO_SENSOR = 27;   // fio amarelo (passando pelo divisor de tensao)

// YF-S201 (datasheets de fabricantes): F(Hz) = 7,5 x Q(L/min), faixa de 1 a 30 L/min.
static const float PULSOS_POR_LITRO = 450.0f;         // valor aproximado, calibrar com 1 L real
static const float PULSOS_POR_SEG_POR_LMIN = 7.5f;
static const float VAZAO_MIN_LMIN = 1.0f;             // abaixo disso a precisao nao e garantida pelo fabricante
static const float VAZAO_MAX_LMIN = 30.0f;            // acima disso a leitura e fisicamente impossivel

static volatile uint32_t pulsos = 0;                  // contador bruto do sensor (so a ISR escreve)
static uint32_t pulsosAnterior = 0;
static uint32_t pulsosValidosBoot = 0;                // pulsos validos desde este boot
static uint32_t pulsosValidosBase = 0;                // pulsos validos restaurados do cartao

// Capturado no fim de cada janela e usado em fecha().
static uint32_t deltaPeriodo = 0;
static float vazaoPeriodo = 0.0f;
static bool falhaPeriodo = false;
static bool falhaVazao = false;
static bool abaixoFaixaAntes = false;

// Interrupcao: soma um pulso a cada borda de descida do sinal do sensor.
static void IRAM_ATTR contaPulso() {
  pulsos++;
}

// Configura o pino do sensor e a interrupcao que conta os pulsos.
static void inicia() {
  pinMode(PINO_SENSOR, INPUT);
  attachInterrupt(digitalPinToInterrupt(PINO_SENSOR), contaPulso, FALLING);
}

// Fecha a contagem da janela, calcula a vazao e verifica as falhas.
static void captura(uint32_t decorridoMs, bool janelaAtrasada) {
  uint32_t p = pulsos;
  deltaPeriodo = p - pulsosAnterior;   // seguro contra estouro do contador
  pulsosAnterior = p;

  float seg = decorridoMs / 1000.0f;
  vazaoPeriodo = deltaPeriodo / (PULSOS_POR_SEG_POR_LMIN * seg);   // L/min

  // Falha: vazao acima da faixa fisica do sensor ou janela muito atrasada (amostra perdida).
  falhaVazao = vazaoPeriodo > VAZAO_MAX_LMIN;
  falhaPeriodo = janelaAtrasada || falhaVazao;
  if (!falhaPeriodo) pulsosValidosBoot += deltaPeriodo;   // RN08, RP14: leitura com falha fora do total

  // Abaixo da faixa garantida (1 L/min) a precisao nao e assegurada. Os pulsos continuam
  // contando no total (pode ser vazamento pequeno) e o aviso vai so ao Monitor Serial,
  // na mudanca de estado, sem alterar o status do CSV nem os LEDs.
  bool abaixoFaixa = deltaPeriodo > 0 && vazaoPeriodo < VAZAO_MIN_LMIN;
  if (abaixoFaixa != abaixoFaixaAntes) {
    Serial.println(abaixoFaixa ? "AVISO: vazao abaixo de 1 L/min, precisao do sensor nao garantida"
                               : "Vazao de volta a faixa do sensor ou sem fluxo");
    abaixoFaixaAntes = abaixoFaixa;
  }
}

// Monta as medicoes do periodo e as telas do LCD.
static void fecha(Leitura& r) {
  uint32_t totalPulsos = pulsosValidosBase + pulsosValidosBoot;
  float volPeriodo = deltaPeriodo / PULSOS_POR_LITRO;
  float volTotal = totalPulsos / PULSOS_POR_LITRO;

  r.falha = falhaPeriodo;
  r.n = 3;
  r.med[0] = {"vazao_instantanea", "L/min", vazaoPeriodo, 2, deltaPeriodo};
  r.med[1] = {"volume_periodo", "L", volPeriodo, 3, deltaPeriodo};
  r.med[2] = {"volume_acumulado", "L", volTotal, 3, totalPulsos};

  // Tela 1: volume do periodo e acumulado. Tela 2: estado e vazao instantanea.
  // Contador "n/2" no fim da linha 1 de cada tela.
  r.nTelas = 2;
  char tmp[TAM_TEXTO_LCD];
  if (falhaPeriodo) {
    textoComContador(r.tela[0][0], "SEM LEITURA", LARGURA_CONTADOR_L1, 1, 2);
    textoComContador(r.tela[1][0], "SEM LEITURA", LARGURA_CONTADOR_L1, 2, 2);
    snprintf(r.tela[1][1], TAM_TEXTO_LCD, "V:--");
  } else {
    snprintf(tmp, sizeof(tmp), "P:%.3fL", volPeriodo);
    textoComContador(r.tela[0][0], tmp, LARGURA_CONTADOR_L1, 1, 2);
    textoComContador(r.tela[1][0], "Vazao NORMAL", LARGURA_CONTADOR_L1, 2, 2);
    snprintf(r.tela[1][1], TAM_TEXTO_LCD, "V:%.2fL/min", vazaoPeriodo);   // cabe com " SD!"
  }
  snprintf(r.tela[0][1], TAM_TEXTO_LCD, "T:%.3f L", volTotal);
}

// Recebe do cartao o total de pulsos validos gravado antes do reinicio.
static void restaura(uint32_t pulsosTotal) {
  pulsosValidosBase = pulsosTotal;
}

// Informa se a falha i esta ativa (0: vazao acima do limite).
static bool falhaAtiva(uint8_t i) {
  return i == 0 && falhaVazao;
}

static const uint8_t MASCARA_FALHA_AGUA[] = {
  LED_R | LED_Z,   // 0: vazao acima de VAZAO_MAX_LMIN
};

const Sensor sensorAgua = {
  SENSOR_ID,
  "agua",
  "/telemetria_agua.csv",
  "volume_acumulado",
  sizeof(MASCARA_FALHA_AGUA),
  MASCARA_FALHA_AGUA,
  inicia,
  captura,
  fecha,
  restaura,
  falhaAtiva,
};

#endif
