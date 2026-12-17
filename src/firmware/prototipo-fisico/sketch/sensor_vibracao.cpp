#include <Arduino.h>
#include "config.h"

#if USA_VIBRACAO

#include <Wire.h>
#include <esp_task_wdt.h>
#include "sensor_vibracao.h"
#include "barramento.h"
#include "saidas.h"

// Sensor de vibracao MPU-6050 (modulo GY-521), I2C no endereco 0x68 (AD0 em GND). Mede a
// vibracao mecanica como aceleracao RMS em g (RF04), por eixo e resultante. O giroscopio nao e
// usado e fica em espera.
//
// Ligacao: VCC -> 3V3 | GND -> GND | SDA -> GPIO 16 | SCL -> GPIO 17 | AD0 -> GND | INT solto
// Divide o barramento Wire1 (so 3,3 V) com os sensores ambiente e de presenca (ver barramento.h).
//
// Sem biblioteca: os registradores sao lidos direto. Assim o WHO_AM_I e conferido pelo proprio
// firmware, e nenhuma dependencia nova entra no binario.
//
// Medicao: o chip amostra sozinho o acelerometro a AMOSTRAS_POR_S, com filtro passa-baixas
// interno de 184 Hz (antialiasing), e guarda as amostras na sua FIFO de 1024 bytes (170
// amostras, 340 ms). Uma tarefa do FreeRTOS esvazia a FIFO a cada PERIODO_LEITURA_MS, em blocos
// de ate 21 amostras, travando o Wire1 so durante cada bloco. Os ~80 ms em que o AHT10 segura o
// barramento cabem na FIFO sem perder amostras.
// A tarefa so acumula, por eixo, a soma e a soma dos quadrados (inteiros exatos). No fim da
// janela, captura() passa o acumulado a CalculoVibracao (calculo_vibracao.h), que calcula os RMS
// e as causas de falha.

// sensor_id (RF05): modelo do sensor, no padrao da tabela telemetry do banco.
static const char SENSOR_ID[] = "MPU-6050";

static const uint8_t WHO_AM_I_ESPERADO = 0x68;   // valor do MPU-6050

// Registradores usados (mapa de registradores do MPU-6050).
static const uint8_t REG_SMPLRT_DIV   = 0x19;
static const uint8_t REG_CONFIG       = 0x1A;
static const uint8_t REG_ACCEL_CONFIG = 0x1C;
static const uint8_t REG_FIFO_EN      = 0x23;
static const uint8_t REG_INT_ENABLE   = 0x38;
static const uint8_t REG_INT_STATUS   = 0x3A;
static const uint8_t REG_TEMP_OUT_H   = 0x41;
static const uint8_t REG_USER_CTRL    = 0x6A;
static const uint8_t REG_PWR_MGMT_1   = 0x6B;
static const uint8_t REG_PWR_MGMT_2   = 0x6C;
static const uint8_t REG_FIFO_COUNT_H = 0x72;
static const uint8_t REG_FIFO_R_W     = 0x74;
static const uint8_t REG_WHO_AM_I     = 0x75;

static const uint8_t BIT_FIFO_OFLOW   = 0x10;    // INT_STATUS e INT_ENABLE
static const uint8_t USER_FIFO_EN     = 0x40;
static const uint8_t USER_FIFO_RESET  = 0x04;

// Configuracao gravada na conexao e conferida a cada VERIFICA_CONFIG_MS. Depois de uma queda
// de alimentacao o chip volta dormindo e com os valores padrao, e a diferenca aparece aqui.
struct RegValor {
  uint8_t reg;
  uint8_t valor;
};
static const RegValor CONFIGURACAO[] = {
  {REG_PWR_MGMT_1,   0x00},   // acordado, oscilador interno de 8 MHz, sensor de temperatura ligado
  {REG_PWR_MGMT_2,   0x07},   // giroscopio em espera (nao usado)
  {REG_CONFIG,       0x01},   // passa-baixas de 184 Hz no acelerometro, base de 1 kHz
  {REG_SMPLRT_DIV,   0x01},   // 1 kHz / (1 + 1) = 500 amostras/s (CalculoVibracao::AMOSTRAS_POR_S)
  {REG_ACCEL_CONFIG, 0x18},   // escala de +/- 16 g (CalculoVibracao::LSB_POR_G)
  {REG_INT_ENABLE,   BIT_FIFO_OFLOW},   // estouro da FIFO sinalizado em INT_STATUS (INT solto)
  {REG_FIFO_EN,      0x08},   // so o acelerometro entra na FIFO (6 bytes por amostra)
};
static const uint8_t NUM_CONFIGURACAO = sizeof(CONFIGURACAO) / sizeof(CONFIGURACAO[0]);

static const uint16_t TAM_FIFO = 1024;
// Bloco lido por transacao: multiplo de 6 que cabe no buffer de 128 bytes do Wire.
static const uint8_t BLOCO_FIFO = 126;

static const uint32_t PERIODO_LEITURA_MS = 100;    // ~50 amostras (300 bytes) por volta
static const uint32_t PERIODO_RECONEXAO_MS = 1000;
static const uint32_t VERIFICA_CONFIG_MS = 1000;
static const uint32_t PARTIDA_MS = 50;             // acelerometro saindo do modo de espera
static const uint8_t ERROS_DESCONECTA = 3;         // erros seguidos para considerar o sensor perdido
static const uint32_t ESPERA_WIRE1_MS = 50;        // sem o barramento: a FIFO guarda as amostras

// Tarefa no nucleo do loop(), com prioridade acima dele (como a da presenca): a gravacao no
// cartao nao atrasa a leitura da FIFO. A tarefa passa quase todo o tempo bloqueada.
static const uint32_t PILHA_TAREFA = 3072;         // bytes; conferir com uxTaskGetStackHighWaterMark
static const UBaseType_t PRIORIDADE_TAREFA = 2;

// Mesmas combinacoes dos outros sensores: I2C sem resposta (ambiente e presenca), acima da
// capacidade (agua e energia) e sinal fora da faixa (energia e vazamento). O LED branco e o
// LCD dizem a qual sensor ela se refere.
static const uint8_t MASCARA_FALHA_VIBRACAO[] = {
  LED_A | LED_R | LED_Z,   // 0: sem resposta, chip nao reconhecido, chip reiniciou, FIFO ou poucas amostras
  LED_R | LED_Z,           // 1: aceleracao no limite da escala (+/- 16 g)
  LED_R,                   // 2: valor congelado, gravidade ou temperatura interna fora da faixa
};

SensorVibracao::SensorVibracao(uint8_t endereco_)
    : Sensor(SENSOR_ID, "vibracao", "/telemetria_vibracao.csv", "vibracao_rms",
             sizeof(MASCARA_FALHA_VIBRACAO), MASCARA_FALHA_VIBRACAO),
      endereco(endereco_) {}

// ---------- Acesso aos registradores (chamar com o Wire1 travado) ----------

bool SensorVibracao::escreveRegistro(uint8_t reg, uint8_t valor) {
  Wire1.beginTransmission(endereco);
  Wire1.write(reg);
  Wire1.write(valor);
  return Wire1.endTransmission() == 0;
}

bool SensorVibracao::leRegistros(uint8_t reg, uint8_t* destino, uint8_t n) {
  Wire1.beginTransmission(endereco);
  Wire1.write(reg);
  if (Wire1.endTransmission(false) != 0) return false;
  if (Wire1.requestFrom(endereco, (size_t)n) != n) return false;
  for (uint8_t i = 0; i < n; i++) destino[i] = Wire1.read();
  return true;
}

// Esvazia a FIFO e volta a enche-la (o reset so vale com a FIFO desligada). Le INT_STATUS
// para limpar um aviso de estouro antigo.
bool SensorVibracao::reiniciaFifo() {
  uint8_t st;
  return escreveRegistro(REG_USER_CTRL, USER_FIFO_RESET) &&
         escreveRegistro(REG_USER_CTRL, USER_FIFO_EN) &&
         leRegistros(REG_INT_STATUS, &st, 1);
}

// Grava a configuracao e espera o acelerometro sair da espera antes de ligar a FIFO.
bool SensorVibracao::configura() {
  for (uint8_t i = 0; i < NUM_CONFIGURACAO; i++) {
    if (!escreveRegistro(CONFIGURACAO[i].reg, CONFIGURACAO[i].valor)) return false;
  }
  vTaskDelay(pdMS_TO_TICKS(PARTIDA_MS));
  return reiniciaFifo();
}

// Confere o WHO_AM_I e configura o chip. Em falha, *motivo diz a causa.
bool SensorVibracao::conecta(uint16_t* motivo) {
  uint8_t id;
  if (!leRegistros(REG_WHO_AM_I, &id, 1)) {
    *motivo = CAUSA_SEM_RESPOSTA;
    return false;
  }
  whoAmI = id;
  if (id != WHO_AM_I_ESPERADO) {
    *motivo = CAUSA_CHIP;
    return false;
  }
  if (!configura()) {
    *motivo = CAUSA_SEM_RESPOSTA;
    return false;
  }
  return true;
}

// Confere se a configuracao continua gravada (se nao, grava de novo) e a temperatura interna.
// Retorna false em erro de comunicacao; as causas encontradas vao em *causasVolta.
bool SensorVibracao::verificaConfiguracao(uint16_t* causasVolta) {
  bool igual = true;
  for (uint8_t i = 0; i < NUM_CONFIGURACAO && igual; i++) {
    uint8_t v;
    if (!leRegistros(CONFIGURACAO[i].reg, &v, 1)) return false;
    igual = v == CONFIGURACAO[i].valor;
  }
  uint8_t u;
  if (igual) {
    if (!leRegistros(REG_USER_CTRL, &u, 1)) return false;
    igual = (u & USER_FIFO_EN) != 0;
  }
  if (!igual) {
    *causasVolta |= CAUSA_REINICIOU;
    if (!configura()) return false;
  }

  uint8_t t[2];
  if (!leRegistros(REG_TEMP_OUT_H, t, 2)) return false;
  if (!CalculoVibracao::temperaturaValida(CalculoVibracao::temperaturaDoChip(t[0], t[1]))) {
    *causasVolta |= CAUSA_TEMPERATURA;
  }
  return true;
}

// ---------- Tarefa de leitura ----------

void SensorVibracao::tarefa(void* arg) {
  static_cast<SensorVibracao*>(arg)->executaTarefa();
}

// Esvazia a FIFO a cada PERIODO_LEITURA_MS, acumula as amostras da janela, confere a
// configuracao a cada VERIFICA_CONFIG_MS e reconecta o sensor quando ele para de responder.
// Inscrita no watchdog de tarefas e alimentada a cada volta (100 ms ligado, 1 s reconectando):
// se a tarefa parar, o ESP32 reinicia. O sensor apenas desconectado nao para a tarefa.
void SensorVibracao::executaTarefa() {
  esp_task_wdt_add(NULL);
  portENTER_CRITICAL(&trava);
  bool ligado = conectado;
  portEXIT_CRITICAL(&trava);
  uint8_t erros = 0;
  uint32_t ultimaVerificacao = millis();
  uint8_t bloco[BLOCO_FIFO];
  for (;;) {
    esp_task_wdt_reset();
    vTaskDelay(pdMS_TO_TICKS(ligado ? PERIODO_LEITURA_MS : PERIODO_RECONEXAO_MS));

    if (!ligado) {
      if (!travaWire1(ESPERA_WIRE1_MS)) continue;
      uint16_t motivo = CAUSA_SEM_RESPOSTA;
      ligado = conecta(&motivo);
      liberaWire1();
      if (ligado) {
        erros = 0;
        ultimaVerificacao = millis();
      }
      portENTER_CRITICAL(&trava);
      conectado = ligado;
      falhaConexao = ligado ? 0 : motivo;
      portEXIT_CRITICAL(&trava);
      continue;
    }

    uint16_t causasVolta = 0;
    bool ok = true;

    if (millis() - ultimaVerificacao >= VERIFICA_CONFIG_MS && travaWire1(ESPERA_WIRE1_MS)) {
      ultimaVerificacao = millis();
      ok = verificaConfiguracao(&causasVolta);
      liberaWire1();
    }

    // Quantos bytes ha na FIFO. Estouro ou contagem que nao fecha amostras inteiras: as
    // amostras ficaram desalinhadas, e a FIFO e esvaziada.
    uint16_t restante = 0;
    if (ok && travaWire1(ESPERA_WIRE1_MS)) {
      uint8_t st, c[2];
      ok = leRegistros(REG_INT_STATUS, &st, 1) && leRegistros(REG_FIFO_COUNT_H, c, 2);
      if (ok) {
        restante = (uint16_t)((c[0] << 8) | c[1]);
        if ((st & BIT_FIFO_OFLOW) || restante >= TAM_FIFO ||
            restante % CalculoVibracao::BYTES_AMOSTRA) {
          causasVolta |= CAUSA_FIFO;
          restante = 0;
          ok = reiniciaFifo();
        }
      }
      liberaWire1();
    }

    // Le em blocos, travando o barramento so durante cada bloco. Sem o barramento no prazo,
    // o que falta fica na FIFO para a proxima volta (os blocos tem amostras inteiras).
    AmostrasVibracao volta;
    while (ok && restante > 0) {
      uint8_t tam = restante > BLOCO_FIFO ? BLOCO_FIFO : (uint8_t)restante;
      if (!travaWire1(ESPERA_WIRE1_MS)) break;
      ok = leRegistros(REG_FIFO_R_W, bloco, tam);
      liberaWire1();
      if (!ok) break;
      volta.somaBloco(bloco, tam);
      restante -= tam;
    }

    if (ok) {
      erros = 0;
      wire1Respondeu();
    } else {
      causasVolta |= CAUSA_SEM_RESPOSTA;
      if (++erros >= ERROS_DESCONECTA) ligado = false;   // tenta conectar de novo
    }

    portENTER_CRITICAL(&trava);
    janela.acrescenta(volta, causasVolta);
    if (!ligado) {
      conectado = false;
      falhaConexao = CAUSA_SEM_RESPOSTA;
    }
    portEXIT_CRITICAL(&trava);
  }
}

// ---------- Contrato do sensor ----------

void SensorVibracao::inicia() {
  bool ok = false;
  uint16_t motivo = CAUSA_SEM_RESPOSTA;
  if (travaWire1(ESPERA_WIRE1_MS)) {
    ok = conecta(&motivo);
    liberaWire1();
  }
  conectado = ok;   // a tarefa ainda nao existe
  falhaConexao = ok ? 0 : motivo;
  if (ok) {
    Serial.printf("MPU-6050 (vibracao) no endereco 0x%02X\n", endereco);
  } else if (motivo == CAUSA_CHIP) {
    Serial.print("!!! Sensor de vibracao nao reconhecido: WHO_AM_I = 0x");
    Serial.print(whoAmI, HEX);
    Serial.println(" (esperado 0x68)");
  } else {
    Serial.println("!!! Sensor de vibracao nao iniciado (confira SDA no GPIO 16, SCL no GPIO 17, 3V3 e AD0)");
  }
  BaseType_t criada = xTaskCreatePinnedToCore(tarefa, nome, PILHA_TAREFA, this,
                                              PRIORIDADE_TAREFA, NULL, ARDUINO_RUNNING_CORE);
  if (criada != pdPASS) Serial.println("!!! Falha ao criar a tarefa do sensor de vibracao");
}

// Le e zera o acumulado da janela; os RMS e as causas de falha sao calculados em CalculoVibracao.
void SensorVibracao::captura(uint32_t decorridoMs, bool janelaAtrasada) {
  portENTER_CRITICAL(&trava);
  JanelaVibracao j = janela;
  janela = JanelaVibracao();
  bool ok = conectado;
  uint16_t motivo = falhaConexao;
  portEXIT_CRITICAL(&trava);

  calculo.captura(j, ok, motivo, decorridoMs, janelaAtrasada);

  uint16_t causas = calculo.causasAtivas();
  if (causas != causasAntes) {   // aviso so na mudanca, com as causas ativas
    if (causas == 0) {
      Serial.println("Sensor de vibracao voltou ao normal");
    } else {
      Serial.print("!!! Sensor de vibracao:");
      for (uint8_t i = 0; i < CalculoVibracao::NUM_CAUSAS; i++) {
        if (!(causas & (1 << i))) continue;
        Serial.print(i ? " | " : " ");
        Serial.print(CalculoVibracao::nomeCausa(i));
        if ((1 << i) == CAUSA_CHIP) {
          Serial.print(" (WHO_AM_I = 0x");
          Serial.print(whoAmI, HEX);
          Serial.print(')');
        }
      }
      Serial.println();
    }
    causasAntes = causas;
  }
}

#endif
