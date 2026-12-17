#include <Arduino.h>
#include "config.h"

#if USA_PRESENCA

#include <Wire.h>
#include <esp_task_wdt.h>
#include "sensor_presenca.h"
#include "barramento.h"
#include "saidas.h"

// Sensor de distancia a laser VL53L0X (ToF, endereco I2C 0x29) instalado atravessando uma
// passagem (porta ou corredor). Conta as passagens pelo feixe a cada periodo, sem camera e sem
// identificar ninguem. O VL53L0X nao divide o campo de visao em zonas: com um unico sensor nao
// ha como saber o sentido, e o firmware grava passagens, nao entradas, saidas nem ocupacao.
//
// Ligacao: VIN -> 3V3 | GND -> GND | SDA -> GPIO 16 | SCL -> GPIO 17 | XSHUT e GPIO1 soltos
// Divide o barramento Wire1 (so 3,3 V) com os sensores ambiente e de vibracao (ver barramento.h).
//
// Medicao: o sensor mede sozinho, em modo continuo, a cada PERIODO_MEDICAO_MS, e uma tarefa do
// FreeRTOS le cada distancia e conta as passagens (DetectorPassagem, calculo_presenca.h).
// captura() so le e zera a contagem da janela.

// sensor_id (RF05): modelo do sensor, no padrao da tabela telemetry do banco.
static const char SENSOR_ID[] = "VL53L0X";

static const uint32_t PERIODO_MEDICAO_MS = 50;   // tempo de cada medicao do chip: ~33 ms (padrao)
static const uint16_t TIMEOUT_LEITURA_MS = 100;
static const uint32_t PERIODO_RECONEXAO_MS = 1000;
static const uint8_t ERROS_DESCONECTA = 3;       // erros seguidos para considerar o sensor perdido
static const uint32_t ESPERA_WIRE1_MS = 200;

// Tarefa no nucleo do loop(), com prioridade acima dele (como a do botao): a gravacao no cartao
// nao atrasa as leituras. A tarefa passa quase todo o tempo bloqueada.
static const uint32_t PILHA_TAREFA = 3072;       // bytes; conferir com uxTaskGetStackHighWaterMark
static const UBaseType_t PRIORIDADE_TAREFA = 2;

// Mesma combinacao do sensor ambiente: sensor I2C sem resposta. O LED branco e o LCD dizem a
// qual sensor ela se refere.
static const uint8_t MASCARA_FALHA_PRESENCA[] = {
  LED_A | LED_R | LED_Z,   // 0: sensor de presenca sem resposta ou com erro de leitura
};

SensorPresenca::SensorPresenca()
    : Sensor(SENSOR_ID, "presenca", "/telemetria_presenca.csv", "passagens",
             sizeof(MASCARA_FALHA_PRESENCA), MASCARA_FALHA_PRESENCA) {}

// Inicia o sensor e o modo continuo. Chamar com o Wire1 travado.
bool SensorPresenca::conecta() {
  // O prazo vem antes do init(): sem ele (padrao 0), os lacos de espera da biblioteca dentro
  // do init() nao tem limite e podem prender a tarefa (e o Wire1) se o sensor nao responder.
  vl.setTimeout(TIMEOUT_LEITURA_MS);
  if (!vl.init()) return false;
  vl.startContinuous(PERIODO_MEDICAO_MS);
  return vl.last_status == 0;
}

void SensorPresenca::tarefa(void* arg) {
  static_cast<SensorPresenca*>(arg)->executaTarefa();
}

// Le cada distancia, detecta as passagens e reconecta o sensor quando ele para de responder.
// Inscrita no watchdog de tarefas e alimentada a cada volta (50 ms ligado, 1 s reconectando):
// se a tarefa parar, o ESP32 reinicia. O sensor apenas desconectado nao para a tarefa.
void SensorPresenca::executaTarefa() {
  esp_task_wdt_add(NULL);
  portENTER_CRITICAL(&trava);
  bool ligado = conectado;
  portEXIT_CRITICAL(&trava);
  DetectorPassagem detector;
  uint8_t erros = 0;
  for (;;) {
    esp_task_wdt_reset();
    vTaskDelay(pdMS_TO_TICKS(ligado ? PERIODO_MEDICAO_MS : PERIODO_RECONEXAO_MS));
    if (!travaWire1(ESPERA_WIRE1_MS)) continue;   // barramento ocupado pelo outro sensor

    if (!ligado) {
      ligado = conecta();
      liberaWire1();
      if (ligado) {
        detector.reinicia();
        erros = 0;
        portENTER_CRITICAL(&trava);
        conectado = true;
        portEXIT_CRITICAL(&trava);
      }
      continue;
    }

    uint16_t mm = vl.readRangeContinuousMillimeters();
    bool erro = vl.timeoutOccurred() || vl.last_status != 0 || mm == 65535;
    liberaWire1();

    if (erro) {
      if (++erros >= ERROS_DESCONECTA) ligado = false;   // tenta iniciar de novo
      portENTER_CRITICAL(&trava);
      janela.erro = true;
      if (!ligado) conectado = false;
      portEXIT_CRITICAL(&trava);
      continue;
    }
    erros = 0;
    wire1Respondeu();

    bool contou = detector.distancia(mm);

    portENTER_CRITICAL(&trava);
    if (contou && janela.passagens < 0xFFFF) janela.passagens++;
    if (janela.leituras < 0xFFFF) janela.leituras++;
    ultimaMm = mm;
    portEXIT_CRITICAL(&trava);
  }
}

void SensorPresenca::inicia() {
  vl.setBus(&Wire1);
  bool ok = false;
  if (travaWire1(ESPERA_WIRE1_MS)) {
    ok = conecta();
    liberaWire1();
  }
  conectado = ok;   // a tarefa ainda nao existe
  Serial.println(ok ? "VL53L0X no endereco 0x29"
                    : "!!! Sensor de presenca nao iniciado (confira SDA no GPIO 16, SCL no GPIO 17 e 3V3)");
  BaseType_t criada = xTaskCreatePinnedToCore(tarefa, nome, PILHA_TAREFA, this,
                                              PRIORIDADE_TAREFA, NULL, ARDUINO_RUNNING_CORE);
  if (criada != pdPASS) Serial.println("!!! Falha ao criar a tarefa do sensor de presenca");
}

// Le e zera a contagem da janela; as falhas sao decididas em CalculoPresenca.
void SensorPresenca::captura(uint32_t decorridoMs, bool janelaAtrasada) {
  (void)decorridoMs;
  portENTER_CRITICAL(&trava);
  JanelaPresenca j = janela;
  bool ok = conectado;
  uint16_t mm = ultimaMm;
  janela = JanelaPresenca();
  portEXIT_CRITICAL(&trava);

  calculo.captura(j, ok, mm, janelaAtrasada);

  bool falhaSensor = calculo.falhaDoSensor();
  if (falhaSensor != falhaSensorAntes) {   // aviso so na mudanca de estado
    Serial.println(falhaSensor ? "!!! Sensor de presenca sem resposta ou com erro de leitura"
                               : "Sensor de presenca voltou a responder");
    falhaSensorAntes = falhaSensor;
  }
}

#endif
