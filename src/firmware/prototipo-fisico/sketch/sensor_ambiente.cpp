#include <Arduino.h>
#include "config.h"

#if USA_AMBIENTE

#include <math.h>
#include <Wire.h>
#include <Adafruit_AHTX0.h>
#include "sensor_ambiente.h"
#include "barramento.h"
#include "saidas.h"

// Sensor ambiental AHT10 (temperatura e umidade relativa), I2C no endereco fixo 0x38.
//
// Fica no segundo barramento I2C do ESP32 (Wire1), separado do LCD: o adaptador do LCD tem
// pull-ups para 5 V no seu barramento, e este fica so em 3,3 V. O Wire1 e iniciado no setup()
// e dividido com os sensores de presenca e de vibracao, que o leem em tarefas proprias: todo acesso ao Wire1 fica
// entre travaWire1() e liberaWire1() (barramento.h).
//
// Ligacao: VCC -> 3V3 | GND -> GND | SDA -> GPIO 16 | SCL -> GPIO 17
//
// O AHT10 nao tem modo continuo: cada leitura dispara uma conversao de ~80 ms, feita pela
// biblioteca dentro de captura(), com o Wire1 travado (a espera de 300 ms do sensor de presenca
// cobre esse tempo).

// sensor_id (RF05): modelo do sensor, no padrao da tabela telemetry do banco.
static const char SENSOR_ID[] = "AHT10";

// Espera pelo Wire1 quando o sensor de presenca esta usando o barramento.
static const uint32_t ESPERA_WIRE1_MS = 300;

static const uint8_t ENDERECO = 0x38;   // fixo no AHT10

// Faixas de operacao do AHT10. Fora delas a leitura e tratada como falha.
static const float TEMP_MIN_C = -40.0f;
static const float TEMP_MAX_C = 85.0f;
static const float UMID_MIN = 0.0f;
static const float UMID_MAX = 100.0f;

static Adafruit_AHTX0 aht;
static bool conectado = false;          // begin() ja teve sucesso

// Capturado no fim de cada janela e usado em fecha().
static float temperatura = 0.0f;
static float umidade = 0.0f;
static bool falhaSensor = false;        // sem resposta no I2C ou fora da faixa
static bool falhaPeriodo = false;
static bool falhaSensorAntes = false;

// Inicializa o AHT10 no Wire1 (a biblioteca espera ~40 ms na inicializacao).
static bool conecta() {
  conectado = aht.begin(&Wire1, 0, ENDERECO);
  return conectado;
}

// Verifica se o sensor ainda responde no endereco.
static bool responde() {
  if (!conectado) return false;
  Wire1.beginTransmission(ENDERECO);
  return Wire1.endTransmission() == 0;
}

// O Wire1 ja foi iniciado no setup() (barramento.h).
static void inicia() {
  bool ok = false;
  if (travaWire1(ESPERA_WIRE1_MS)) {
    ok = conecta();
    liberaWire1();
  }
  if (ok) {
    Serial.println("AHT10 (temperatura e umidade) no endereco 0x38");
    return;
  }
  Serial.println("!!! Sensor ambiente nao iniciado (confira SDA no GPIO 16, SCL no GPIO 17 e 3V3)");
}

// Le o periodo. Se o sensor parou de responder, tenta reconecta-lo (o begin() da biblioteca
// espera ~40 ms, so na tentativa de reconexao). Sem o barramento no prazo, o periodo e
// marcado como falha.
static void captura(uint32_t decorridoMs, bool janelaAtrasada) {
  (void)decorridoMs;
  bool travou = travaWire1(ESPERA_WIRE1_MS);
  bool ok = travou && (responde() || conecta());
  if (ok) {
    sensors_event_t evUmid, evTemp;
    ok = aht.getEvent(&evUmid, &evTemp);
    float t = evTemp.temperature;
    float u = evUmid.relative_humidity;
    ok = ok && !isnan(t) && !isnan(u) && t >= TEMP_MIN_C && t <= TEMP_MAX_C &&
         u >= UMID_MIN && u <= UMID_MAX;
    if (ok) {
      temperatura = t;
      umidade = u;
      wire1Respondeu();
    }
  }
  if (travou) liberaWire1();

  falhaSensor = !ok;
  falhaPeriodo = janelaAtrasada || falhaSensor;

  if (falhaSensor != falhaSensorAntes) {   // aviso so na mudanca de estado
    Serial.println(falhaSensor ? "!!! Sensor ambiente sem resposta ou leitura fora da faixa"
                               : "Sensor ambiente voltou a responder");
    falhaSensorAntes = falhaSensor;
  }
}

static void fecha(Leitura& r) {
  r.falha = falhaPeriodo;
  // Em falha, grava os ultimos valores validos com STATUS_SENSOR_FAULT (RN08). A temperatura
  // e sempre a ultima medicao do periodo: e o tipoRestauro (so recupera amostra e boot_id).
  r.n = 0;
  r.med[r.n++] = {"umidade_relativa", "%", umidade, 1, 0};
  r.med[r.n++] = {"temperatura_ambiente", "C", temperatura, 1, 0};

  // Uma tela: "Temp. e umidade" / "24.3 C  55%" (com o simbolo de grau). Pior caso: "-40.0 C  100%".
  r.nTelas = 1;
  snprintf(r.tela[0][0], TAM_TEXTO_LCD, "Temp. e umidade");
  if (falhaPeriodo) snprintf(r.tela[0][1], TAM_TEXTO_LCD, "SEM LEITURA");
  else snprintf(r.tela[0][1], TAM_TEXTO_LCD, "%.1f" GRAU_LCD "C  %.0f%%", temperatura, umidade);
}

// Nao ha total acumulado: temperatura e umidade sao lidas de novo a cada periodo.
static void restaura(uint32_t) {}

// Informa se a falha i esta ativa (0: sem resposta ou fora da faixa).
static bool falhaAtiva(uint8_t i) {
  return i == 0 && falhaSensor;
}

static const uint8_t MASCARA_FALHA_AMBIENTE[] = {
  LED_A | LED_R | LED_Z,   // 0: sensor ambiente sem resposta ou fora da faixa
};

const Sensor sensorAmbiente = {
  SENSOR_ID,
  "ambiente",
  "/telemetria_ambiente.csv",
  "temperatura_ambiente",
  sizeof(MASCARA_FALHA_AMBIENTE),
  MASCARA_FALHA_AMBIENTE,
  inicia,
  captura,
  fecha,
  restaura,
  falhaAtiva,
};

#endif
