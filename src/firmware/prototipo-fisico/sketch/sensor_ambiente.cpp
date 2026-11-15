#include <Arduino.h>
#include "config.h"

#if USA_AMBIENTE

#include <math.h>
#include <Wire.h>
#include <Adafruit_BME280.h>
#include <Adafruit_BMP280.h>
#include "sensor_ambiente.h"
#include "barramento.h"
#include "saidas.h"

// Sensor ambiental da Bosch na placa GY-BME/P280, que pode vir com um de dois chips:
//   BME280 (ID 0x60): temperatura e umidade relativa
//   BMP280 (ID 0x58): so temperatura (nao mede umidade)
// O chip e detectado pelo registrador de ID ao conectar, e so as medicoes que ele oferece
// sao gravadas. A pressao (medida pelos dois) nao e usada e fica desligada.
//
// Fica no segundo barramento I2C do ESP32 (Wire1), separado do LCD: o adaptador do LCD tem
// pull-ups para 5 V no seu barramento, e este fica so em 3,3 V. O Wire1 e iniciado no setup()
// e dividido com o sensor de presenca, que o le numa tarefa propria: todo acesso ao Wire1 fica
// entre travaWire1() e liberaWire1() (barramento.h).
//
// Ligacao: VCC -> 3V3 | GND -> GND | SDA -> GPIO 16 | SCL -> GPIO 17
//          SDO -> GND (endereco 0x76; no 3V3 o endereco passa a 0x77)
//          CSB -> 3V3 (precisa estar em nivel alto ao ligar, senao o chip entra em modo SPI)
//
// Modo normal: o sensor converte sozinho a cada ~1 s e captura() so le o ultimo valor,
// sem esperar conversao.

// PENDENTE: identificador ainda nao definido pela equipe.
static const char SENSOR_ID[] = "SENSOR_PENDENTE";

// Espera pelo Wire1 quando o sensor de presenca esta usando o barramento.
static const uint32_t ESPERA_WIRE1_MS = 300;

static const uint8_t ENDERECOS[] = {0x76, 0x77};   // SDO no GND ou no 3V3
static const uint8_t REG_CHIP_ID = 0xD0;
static const uint8_t ID_BME280 = 0x60;
static const uint8_t ID_BMP280 = 0x58;

// Faixas de operacao dos chips (datasheets da Bosch). Fora delas a leitura e tratada como falha.
static const float TEMP_MIN_C = -40.0f;
static const float TEMP_MAX_C = 85.0f;
static const float UMID_MIN = 0.0f;
static const float UMID_MAX = 100.0f;

enum Chip : uint8_t { CHIP_NENHUM, CHIP_BME280, CHIP_BMP280 };

static Adafruit_BME280 bme;
static Adafruit_BMP280 bmp(&Wire1);
static Chip chip = CHIP_NENHUM;         // chip conectado agora
static bool temUmidade = false;         // ultimo chip conectado mede umidade (BME280)
static uint8_t endereco = 0;

// Capturado no fim de cada janela e usado em fecha().
static float temperatura = 0.0f;
static float umidade = 0.0f;
static bool falhaSensor = false;        // sem resposta no I2C, chip desconhecido ou fora da faixa
static bool falhaPeriodo = false;
static bool falhaSensorAntes = false;

// Le o registrador de identificacao do chip. 0xFF: sem resposta.
static uint8_t leChipId(uint8_t addr) {
  Wire1.beginTransmission(addr);
  Wire1.write(REG_CHIP_ID);
  if (Wire1.endTransmission() != 0) return 0xFF;
  if (Wire1.requestFrom(addr, (uint8_t)1) != 1) return 0xFF;
  return Wire1.read();
}

// Procura o sensor nos dois enderecos, identifica o chip e o configura.
// Devolve true se encontrou um BME280 ou um BMP280.
static bool conecta() {
  chip = CHIP_NENHUM;
  endereco = 0;
  for (uint8_t i = 0; i < sizeof(ENDERECOS); i++) {
    uint8_t addr = ENDERECOS[i];
    uint8_t id = leChipId(addr);
    if (id == ID_BME280 && bme.begin(addr, &Wire1)) {
      bme.setSampling(Adafruit_BME280::MODE_NORMAL,
                      Adafruit_BME280::SAMPLING_X1,      // temperatura
                      Adafruit_BME280::SAMPLING_NONE,    // pressao desligada
                      Adafruit_BME280::SAMPLING_X1,      // umidade
                      Adafruit_BME280::FILTER_OFF,
                      Adafruit_BME280::STANDBY_MS_1000);
      chip = CHIP_BME280;
    } else if (id == ID_BMP280 && bmp.begin(addr, ID_BMP280)) {
      bmp.setSampling(Adafruit_BMP280::MODE_NORMAL,
                      Adafruit_BMP280::SAMPLING_X1,      // temperatura
                      Adafruit_BMP280::SAMPLING_NONE,    // pressao desligada
                      Adafruit_BMP280::FILTER_OFF,
                      Adafruit_BMP280::STANDBY_MS_1000);
      chip = CHIP_BMP280;
    }
    if (chip != CHIP_NENHUM) {
      endereco = addr;
      temUmidade = (chip == CHIP_BME280);
      return true;
    }
  }
  return false;
}

// Verifica se o sensor ainda responde no endereco encontrado.
static bool responde() {
  if (chip == CHIP_NENHUM) return false;
  Wire1.beginTransmission(endereco);
  return Wire1.endTransmission() == 0;
}

// O Wire1 ja foi iniciado no setup() (barramento.h).
static void inicia() {
  bool ok = false;
  uint8_t ids[sizeof(ENDERECOS)];
  memset(ids, 0xFF, sizeof(ids));
  if (travaWire1(ESPERA_WIRE1_MS)) {
    ok = conecta();
    // Diagnostico: le o ID de qualquer chip que responda nos enderecos.
    if (!ok) {
      for (uint8_t i = 0; i < sizeof(ENDERECOS); i++) ids[i] = leChipId(ENDERECOS[i]);
    }
    liberaWire1();
  }
  if (ok) {
    Serial.print(chip == CHIP_BME280 ? "BME280 (temperatura e umidade)"
                                     : "BMP280 (so temperatura, sem umidade)");
    Serial.print(" no endereco 0x");
    Serial.println(endereco, HEX);
    return;
  }
  Serial.println("!!! Sensor ambiente nao iniciado (confira SDA no GPIO 16, SCL no GPIO 17, 3V3, SDO e CSB)");
  for (uint8_t i = 0; i < sizeof(ENDERECOS); i++) {
    uint8_t id = ids[i];
    if (id == 0xFF) continue;
    Serial.print("    chip no endereco 0x");
    Serial.print(ENDERECOS[i], HEX);
    Serial.print(" com ID desconhecido 0x");
    Serial.println(id, HEX);
  }
}

// Le o periodo. Se o sensor parou de responder, tenta reconecta-lo e identifica o chip de
// novo (o begin() da biblioteca espera ~100 ms, so na tentativa de reconexao). Sem o
// barramento no prazo, o periodo e marcado como falha.
static void captura(uint32_t decorridoMs, bool janelaAtrasada) {
  (void)decorridoMs;
  bool travou = travaWire1(ESPERA_WIRE1_MS);
  bool ok = travou && (responde() || conecta());
  if (ok) {
    float t, u = 0.0f;
    if (chip == CHIP_BME280) {
      t = bme.readTemperature();   // antes da umidade (a compensacao da umidade usa a temperatura)
      u = bme.readHumidity();
      ok = !isnan(u) && u >= UMID_MIN && u <= UMID_MAX;
    } else {
      t = bmp.readTemperature();
    }
    ok = ok && !isnan(t) && t >= TEMP_MIN_C && t <= TEMP_MAX_C;
    if (ok) {
      temperatura = t;
      umidade = u;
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
  // Em falha, grava os ultimos valores validos com STATUS_SENSOR_FAULT (RN08). A umidade so
  // entra se o ultimo chip conectado for um BME280. A temperatura e sempre a ultima medicao
  // do periodo: e o tipoRestauro (so recupera amostra e boot_id).
  r.n = 0;
  if (temUmidade) r.med[r.n++] = {"umidade_relativa", "%", umidade, 1, 0};
  r.med[r.n++] = {"temperatura_ambiente", "C", temperatura, 1, 0};

  r.nTelas = 1;
  if (falhaPeriodo) {
    snprintf(r.tela[0][0], TAM_TEXTO_LCD, "SEM LEITURA");
  } else if (temUmidade) {
    snprintf(r.tela[0][0], TAM_TEXTO_LCD, "T:%.1fC U:%.0f%%", temperatura, umidade);
  } else {
    snprintf(r.tela[0][0], TAM_TEXTO_LCD, "T:%.1fC", temperatura);
  }
  snprintf(r.tela[0][1], TAM_TEXTO_LCD, "Ambiente");   // cabe com " SD!"
}

// Nao ha total acumulado: temperatura e umidade sao lidas de novo a cada periodo.
static void restaura(uint32_t) {}

// Informa se a falha i esta ativa (0: sem resposta, chip desconhecido ou fora da faixa).
static bool falhaAtiva(uint8_t i) {
  return i == 0 && falhaSensor;
}

static const uint8_t MASCARA_FALHA_AMBIENTE[] = {
  LED_A | LED_R | LED_Z,   // 0: sensor ambiente sem resposta, chip desconhecido ou fora da faixa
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
