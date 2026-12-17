#include <Arduino.h>
#include "config.h"

#if USA_AMBIENTE

#include <Wire.h>
#include "sensor_ambiente.h"
#include "barramento.h"
#include "saidas.h"

// Sensor ambiental AHT10 (temperatura e umidade relativa), I2C no endereco 0x38.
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

static const uint8_t MASCARA_FALHA_AMBIENTE[] = {
  LED_A | LED_R | LED_Z,   // 0: sensor ambiente sem resposta ou fora da faixa
};

SensorAmbiente::SensorAmbiente(uint8_t endereco_)
    : Sensor(SENSOR_ID, "ambiente", "/telemetria_ambiente.csv", "temperatura_ambiente",
             sizeof(MASCARA_FALHA_AMBIENTE), MASCARA_FALHA_AMBIENTE),
      endereco(endereco_) {}

// Inicializa o AHT10 no Wire1 (a biblioteca espera ~40 ms na inicializacao).
bool SensorAmbiente::conecta() {
  conectado = aht.begin(&Wire1, 0, endereco);
  return conectado;
}

// Verifica se o sensor ainda responde no endereco.
bool SensorAmbiente::responde() {
  if (!conectado) return false;
  Wire1.beginTransmission(endereco);
  return Wire1.endTransmission() == 0;
}

// O Wire1 ja foi iniciado no setup() (barramento.h).
void SensorAmbiente::inicia() {
  bool ok = false;
  if (travaWire1(ESPERA_WIRE1_MS)) {
    ok = conecta();
    liberaWire1();
  }
  if (ok) {
    Serial.printf("AHT10 (temperatura e umidade) no endereco 0x%02X\n", endereco);
    return;
  }
  Serial.println("!!! Sensor ambiente nao iniciado (confira SDA no GPIO 16, SCL no GPIO 17 e 3V3)");
}

// Le o periodo. Se o sensor parou de responder, tenta reconecta-lo (o begin() da biblioteca
// espera ~40 ms, so na tentativa de reconexao). Sem o barramento no prazo, o periodo e
// marcado como falha. A faixa de operacao e conferida em CalculoAmbiente.
void SensorAmbiente::captura(uint32_t decorridoMs, bool janelaAtrasada) {
  (void)decorridoMs;
  bool travou = travaWire1(ESPERA_WIRE1_MS);
  bool lida = travou && (responde() || conecta());
  float t = NAN, u = NAN;
  if (lida) {
    sensors_event_t evUmid, evTemp;
    lida = aht.getEvent(&evUmid, &evTemp);
    t = evTemp.temperature;
    u = evUmid.relative_humidity;
  }
  calculo.captura(lida, t, u, janelaAtrasada);
  bool falhaSensor = calculo.falhaDoSensor();
  if (!falhaSensor) wire1Respondeu();
  if (travou) liberaWire1();

  if (falhaSensor != falhaSensorAntes) {   // aviso so na mudanca de estado
    Serial.println(falhaSensor ? "!!! Sensor ambiente sem resposta ou leitura fora da faixa"
                               : "Sensor ambiente voltou a responder");
    falhaSensorAntes = falhaSensor;
  }
}

#endif
