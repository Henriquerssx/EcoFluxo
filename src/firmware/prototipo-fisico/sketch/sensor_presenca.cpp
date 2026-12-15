#include <Arduino.h>
#include "config.h"

#if USA_PRESENCA

#include <Wire.h>
#include <VL53L0X.h>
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
// FreeRTOS le cada distancia. Uma passagem e contada quando algo fica mais perto que LIMIAR_MM
// por AMOSTRAS_CONFIRMA leituras seguidas. A proxima so e contada depois que o feixe fica livre
// (acima de LIMIAR_MM + HISTERESE_MM, ou nada no alcance) por AMOSTRAS_CONFIRMA leituras.
// Uma pessoa parada no feixe conta uma vez; pessoas muito juntas podem contar como uma.
// captura() so le e zera a contagem da janela.

// sensor_id (RF05): modelo do sensor, no padrao da tabela telemetry do banco.
static const char SENSOR_ID[] = "VL53L0X";

// VALORES PROVISORIOS: ajustar na bancada conforme a largura da passagem (distancia ate a
// parede ou o batente oposto). O LCD mostra a distancia lida para ajudar na calibracao.
static const uint16_t LIMIAR_MM = 1000;      // mais perto que isso: algo no feixe
static const uint16_t HISTERESE_MM = 100;    // evita contar duas vezes perto do limiar
static const uint8_t AMOSTRAS_CONFIRMA = 2;  // leituras seguidas para confirmar ocupado ou livre

// O chip devolve cerca de 8190 mm quando nao ha nada no alcance.
static const uint16_t SEM_ALVO_MM = 8000;

static const uint32_t PERIODO_MEDICAO_MS = 50;   // tempo de cada medicao do chip: ~33 ms (padrao)
static const uint16_t TIMEOUT_LEITURA_MS = 100;
static const uint32_t PERIODO_RECONEXAO_MS = 1000;
static const uint8_t ERROS_DESCONECTA = 3;       // erros seguidos para considerar o sensor perdido
static const uint32_t ESPERA_WIRE1_MS = 200;

// Tarefa no nucleo do loop(), com prioridade acima dele (como a do botao): a gravacao no cartao
// nao atrasa as leituras. A tarefa passa quase todo o tempo bloqueada.
static const uint32_t PILHA_TAREFA = 3072;       // bytes; conferir com uxTaskGetStackHighWaterMark
static const UBaseType_t PRIORIDADE_TAREFA = 2;

static VL53L0X vl;

// Acumulado da janela: a tarefa escreve, captura() le e zera. Protegido pela trava.
static portMUX_TYPE trava = portMUX_INITIALIZER_UNLOCKED;
static uint16_t passagensJanela = 0;
static uint16_t leiturasJanela = 0;     // leituras validas na janela
static bool erroJanela = false;         // algum erro de leitura na janela
static bool conectado = false;          // sensor iniciado e respondendo
static uint16_t ultimaMm = 0;           // ultima distancia valida (diagnostico no LCD)

// Capturado no fim de cada janela e usado em fecha().
static uint16_t passagens = 0;
static uint16_t distanciaMm = 0;
static bool falhaSensor = false;        // sem resposta, erro de leitura ou nenhuma leitura na janela
static bool falhaPeriodo = false;
static bool falhaSensorAntes = false;

// Inicia o sensor e o modo continuo. Chamar com o Wire1 travado.
static bool conecta() {
  // O prazo vem antes do init(): sem ele (padrao 0), os lacos de espera da biblioteca dentro
  // do init() nao tem limite e podem prender a tarefa (e o Wire1) se o sensor nao responder.
  vl.setTimeout(TIMEOUT_LEITURA_MS);
  if (!vl.init()) return false;
  vl.startContinuous(PERIODO_MEDICAO_MS);
  return vl.last_status == 0;
}

// Le cada distancia, detecta as passagens e reconecta o sensor quando ele para de responder.
// Inscrita no watchdog de tarefas e alimentada a cada volta (50 ms ligado, 1 s reconectando):
// se a tarefa parar, o ESP32 reinicia. O sensor apenas desconectado nao para a tarefa.
static void tarefaPresenca(void*) {
  esp_task_wdt_add(NULL);
  bool ligado = conectado;
  bool ocupado = false;
  uint8_t seguidas = 0;   // leituras seguidas que contrariam o estado atual
  uint8_t erros = 0;
  for (;;) {
    esp_task_wdt_reset();
    vTaskDelay(pdMS_TO_TICKS(ligado ? PERIODO_MEDICAO_MS : PERIODO_RECONEXAO_MS));
    if (!travaWire1(ESPERA_WIRE1_MS)) continue;   // barramento ocupado pelo outro sensor

    if (!ligado) {
      ligado = conecta();
      liberaWire1();
      if (ligado) {
        ocupado = false;
        seguidas = 0;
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
      erroJanela = true;
      if (!ligado) conectado = false;
      portEXIT_CRITICAL(&trava);
      continue;
    }
    erros = 0;
    wire1Respondeu();

    bool perto = mm < LIMIAR_MM;
    bool longe = mm >= SEM_ALVO_MM || mm > LIMIAR_MM + HISTERESE_MM;
    bool contou = false;
    if ((!ocupado && perto) || (ocupado && longe)) {
      if (++seguidas >= AMOSTRAS_CONFIRMA) {
        ocupado = !ocupado;
        seguidas = 0;
        contou = ocupado;   // conta na chegada ao feixe
      }
    } else {
      seguidas = 0;
    }

    portENTER_CRITICAL(&trava);
    if (contou && passagensJanela < 0xFFFF) passagensJanela++;
    if (leiturasJanela < 0xFFFF) leiturasJanela++;
    ultimaMm = mm;
    portEXIT_CRITICAL(&trava);
  }
}

static void inicia() {
  vl.setBus(&Wire1);
  bool ok = false;
  if (travaWire1(ESPERA_WIRE1_MS)) {
    ok = conecta();
    liberaWire1();
  }
  conectado = ok;
  Serial.println(ok ? "VL53L0X no endereco 0x29"
                    : "!!! Sensor de presenca nao iniciado (confira SDA no GPIO 16, SCL no GPIO 17 e 3V3)");
  BaseType_t criada = xTaskCreatePinnedToCore(tarefaPresenca, "presenca", PILHA_TAREFA, NULL,
                                              PRIORIDADE_TAREFA, NULL, ARDUINO_RUNNING_CORE);
  if (criada != pdPASS) Serial.println("!!! Falha ao criar a tarefa do sensor de presenca");
}

// Le e zera a contagem da janela e verifica as falhas.
static void captura(uint32_t decorridoMs, bool janelaAtrasada) {
  (void)decorridoMs;
  portENTER_CRITICAL(&trava);
  passagens = passagensJanela;
  uint16_t leituras = leiturasJanela;
  bool erro = erroJanela;
  bool ok = conectado;
  distanciaMm = ultimaMm;
  passagensJanela = 0;
  leiturasJanela = 0;
  erroJanela = false;
  portEXIT_CRITICAL(&trava);

  // Falha (STATUS_SENSOR_FAULT): sensor sem resposta, erro de leitura ou nenhuma leitura na
  // janela (passagens podem ter sido perdidas), ou janela atrasada.
  falhaSensor = !ok || erro || leituras == 0;
  falhaPeriodo = janelaAtrasada || falhaSensor;

  if (falhaSensor != falhaSensorAntes) {   // aviso so na mudanca de estado
    Serial.println(falhaSensor ? "!!! Sensor de presenca sem resposta ou com erro de leitura"
                               : "Sensor de presenca voltou a responder");
    falhaSensorAntes = falhaSensor;
  }
}

// Monta a medicao do periodo e a tela do LCD.
static void fecha(Leitura& r) {
  r.falha = falhaPeriodo;
  r.n = 1;
  // Unica medicao do periodo: e tambem o tipoRestauro (so recupera amostra e boot_id).
  // Em falha, grava as passagens contadas ate o erro, com STATUS_SENSOR_FAULT (RN08).
  r.med[0] = {"passagens", "un", (float)passagens, 0, 0};

  // Uma tela: passagens do periodo na linha 1 (contagem, sem unidade) e a ultima distancia na
  // linha 2 (calibracao). Pior caso: "Passagens 65535" e "Distancia 7999mm" (16 colunas; de SEM_ALVO_MM para cima vira "Distancia --").
  r.nTelas = 1;
  if (falhaPeriodo) snprintf(r.tela[0][0], TAM_TEXTO_LCD, "Passagens --");
  else snprintf(r.tela[0][0], TAM_TEXTO_LCD, "Passagens %u", passagens);
  if (falhaSensor || distanciaMm >= SEM_ALVO_MM) snprintf(r.tela[0][1], TAM_TEXTO_LCD, "Distancia --");
  else snprintf(r.tela[0][1], TAM_TEXTO_LCD, "Distancia %umm", distanciaMm);
}

// Nao ha total acumulado: as passagens sao contadas de novo a cada periodo.
static void restaura(uint32_t) {}

// Informa se a falha i esta ativa (0: sem resposta ou erro de leitura).
static bool falhaAtiva(uint8_t i) {
  return i == 0 && falhaSensor;
}

// Mesma combinacao do sensor ambiente: sensor I2C sem resposta. O LED branco e o LCD dizem a
// qual sensor ela se refere.
static const uint8_t MASCARA_FALHA_PRESENCA[] = {
  LED_A | LED_R | LED_Z,   // 0: sensor de presenca sem resposta ou com erro de leitura
};

const Sensor sensorPresenca = {
  SENSOR_ID,
  "presenca",
  "/telemetria_presenca.csv",
  "passagens",
  sizeof(MASCARA_FALHA_PRESENCA),
  MASCARA_FALHA_PRESENCA,
  inicia,
  captura,
  fecha,
  restaura,
  falhaAtiva,
};

#endif
