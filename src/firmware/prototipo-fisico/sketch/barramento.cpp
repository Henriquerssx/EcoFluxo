#include <Arduino.h>
#include <Wire.h>
#include "config.h"
#include "barramento.h"

// Meio periodo do clock manual da recuperacao (~50 kHz, abaixo dos 100 kHz do barramento).
static const uint32_t MEIO_CLOCK_US = 10;
static const uint8_t PULSOS_RECUPERA = 9;

ResultadoI2C recuperaI2C(TwoWire& w, uint8_t sda, uint8_t scl) {
  w.end();
  pinMode(sda, INPUT_PULLUP);
  pinMode(scl, OUTPUT_OPEN_DRAIN);
  digitalWrite(scl, HIGH);
  delayMicroseconds(MEIO_CLOCK_US);
  bool estavaPreso = digitalRead(sda) == LOW;

  // Cada pulso deixa o escravo terminar de mandar um bit; ao fim do byte ele solta o SDA.
  for (uint8_t i = 0; i < PULSOS_RECUPERA && digitalRead(sda) == LOW; i++) {
    digitalWrite(scl, LOW);
    delayMicroseconds(MEIO_CLOCK_US);
    digitalWrite(scl, HIGH);
    delayMicroseconds(MEIO_CLOCK_US);
  }

  // STOP: SDA sobe com o SCL alto. Encerra a transacao interrompida nos escravos.
  digitalWrite(scl, LOW);
  pinMode(sda, OUTPUT_OPEN_DRAIN);
  digitalWrite(sda, LOW);
  delayMicroseconds(MEIO_CLOCK_US);
  digitalWrite(scl, HIGH);
  delayMicroseconds(MEIO_CLOCK_US);
  digitalWrite(sda, HIGH);
  delayMicroseconds(MEIO_CLOCK_US);
  pinMode(sda, INPUT_PULLUP);
  bool livre = digitalRead(sda) == HIGH;

  w.begin(sda, scl);
  if (!estavaPreso) return I2C_LIVRE;
  return livre ? I2C_LIBERADO : I2C_PRESO;
}

const char* textoResultadoI2C(ResultadoI2C r) {
  switch (r) {
    case I2C_LIVRE:    return "SDA livre";
    case I2C_LIBERADO: return "SDA estava preso e foi liberado";
    default:           return "SDA continua preso (fio, sensor ou curto)";
  }
}

#if USA_WIRE1

// Mutex em memoria estatica: nao usa o heap.
static StaticSemaphore_t memoriaTrava;
static SemaphoreHandle_t trava = NULL;

static const uint32_t ESPERA_RECUPERA_MS = 300;

static volatile bool respondeu = false;   // algum sensor do Wire1 respondeu neste periodo
static uint8_t periodosSemResposta = 0;

void iniciaWire1() {
  trava = xSemaphoreCreateMutexStatic(&memoriaTrava);
  Wire1.begin(PINO_SDA_WIRE1, PINO_SCL_WIRE1);
}

bool travaWire1(uint32_t esperaMs) {
  return trava != NULL && xSemaphoreTake(trava, pdMS_TO_TICKS(esperaMs)) == pdTRUE;
}

void liberaWire1() {
  xSemaphoreGive(trava);
}

void wire1Respondeu() {
  respondeu = true;
}

void verificaWire1() {
  bool ok = respondeu;
  respondeu = false;
  if (ok) {
    periodosSemResposta = 0;
    return;
  }
  if (++periodosSemResposta < PERIODOS_RECUPERA_I2C) return;
  periodosSemResposta = 0;   // nova tentativa depois de mais PERIODOS_RECUPERA_I2C periodos
  if (!travaWire1(ESPERA_RECUPERA_MS)) return;
  ResultadoI2C r = recuperaI2C(Wire1, PINO_SDA_WIRE1, PINO_SCL_WIRE1);
  liberaWire1();
  // Sensores so desconectados (SDA livre) nao geram mensagem a cada tentativa.
  if (r != I2C_LIVRE) {
    Serial.print("!!! Wire1 sem resposta, recuperacao do barramento: ");
    Serial.println(textoResultadoI2C(r));
  }
}

#endif
