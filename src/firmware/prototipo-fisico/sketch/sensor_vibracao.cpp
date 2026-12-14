#include <Arduino.h>
#include "config.h"

#if USA_VIBRACAO

#include <math.h>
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
// janela, captura() calcula a variancia sem a parte constante (gravidade e offset do chip):
//   RMS do eixo    = raiz da variancia (g)
//   RMS resultante = raiz da soma das variancias dos tres eixos (g)
// Velocidade em mm/s exigiria integrar o sinal e nao e calculada no dispositivo.

// sensor_id (RF05): modelo do sensor, no padrao da tabela telemetry do banco.
static const char SENSOR_ID[] = "MPU-6050";

static const uint8_t ENDERECO = 0x68;            // AD0 em GND (0x69 com AD0 no 3V3)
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
  {REG_SMPLRT_DIV,   0x01},   // 1 kHz / (1 + 1) = 500 amostras/s
  {REG_ACCEL_CONFIG, 0x18},   // escala de +/- 16 g
  {REG_INT_ENABLE,   BIT_FIFO_OFLOW},   // estouro da FIFO sinalizado em INT_STATUS (INT solto)
  {REG_FIFO_EN,      0x08},   // so o acelerometro entra na FIFO (6 bytes por amostra)
};
static const uint8_t NUM_CONFIGURACAO = sizeof(CONFIGURACAO) / sizeof(CONFIGURACAO[0]);

static const uint32_t AMOSTRAS_POR_S = 500;
static const float LSB_POR_G = 2048.0f;          // escala de +/- 16 g
static const uint8_t BYTES_AMOSTRA = 6;          // X, Y e Z, 16 bits cada
static const uint16_t TAM_FIFO = 1024;
// Bloco lido por transacao: multiplo de 6 que cabe no buffer de 128 bytes do Wire.
static const uint8_t BLOCO_FIFO = 126;

// Verificacoes de falha. VALORES PROVISORIOS: conferir na bancada com o sensor fixado.
// Modulo do vetor medio (gravidade + offset do chip): fora disto, sensor solto ou defeituoso.
static const float GRAVIDADE_MIN_G = 0.8f;
static const float GRAVIDADE_MAX_G = 1.2f;
// Amostras recebidas abaixo desta fracao do esperado na janela: amostras perdidas.
static const float FRACAO_MIN_AMOSTRAS = 0.8f;
// Faixa de operacao do chip. Temperatura interna fora dela: leitura corrompida.
static const float TEMP_MIN_C = -40.0f;
static const float TEMP_MAX_C = 85.0f;
// Amostras no limite da escala, na janela, a partir das quais a falha de saturacao e acusada.
// Uma batida isolada no sensor (poucas amostras) nao gera alerta.
static const uint32_t MIN_AMOSTRAS_SATURADAS = 5;
// Limite da janela que mantem exatas as contas em inteiros de 64 bits (2 min a 500 amostras/s).
static const uint32_t MAX_AMOSTRAS_JANELA = 60000;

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

// Causas de falha (bits). A ordem e a da lista NOMES_CAUSA.
static const uint16_t CAUSA_SEM_RESPOSTA = 1 << 0;   // erro de comunicacao no I2C
static const uint16_t CAUSA_CHIP         = 1 << 1;   // WHO_AM_I diferente do esperado
static const uint16_t CAUSA_REINICIOU    = 1 << 2;   // configuracao perdida (chip reiniciou)
static const uint16_t CAUSA_FIFO         = 1 << 3;   // FIFO estourou ou desalinhou
static const uint16_t CAUSA_POUCAS       = 1 << 4;   // poucas amostras na janela
static const uint16_t CAUSA_SATURACAO    = 1 << 5;   // amostra no limite da escala
static const uint16_t CAUSA_CONGELADO    = 1 << 6;   // eixo sem nenhuma variacao
static const uint16_t CAUSA_GRAVIDADE    = 1 << 7;   // vetor medio fora da faixa da gravidade
static const uint16_t CAUSA_TEMPERATURA  = 1 << 8;   // temperatura interna fora da faixa
static const char* const NOMES_CAUSA[] = {
  "sem resposta no I2C", "chip nao reconhecido", "configuracao perdida (chip reiniciou)",
  "FIFO estourou", "poucas amostras", "saturado (acima de 16 g)", "valor congelado",
  "gravidade fora da faixa", "temperatura interna fora da faixa",
};
static const uint8_t NUM_CAUSAS = sizeof(NOMES_CAUSA) / sizeof(NOMES_CAUSA[0]);

// Cada grupo de causas e uma falha da lista do sensor (LEDs em MASCARA_FALHA_VIBRACAO).
static const uint16_t GRUPO_COMUNICACAO = CAUSA_SEM_RESPOSTA | CAUSA_CHIP | CAUSA_REINICIOU |
                                          CAUSA_FIFO | CAUSA_POUCAS;
static const uint16_t GRUPO_SATURACAO = CAUSA_SATURACAO;
static const uint16_t GRUPO_IMPLAUSIVEL = CAUSA_CONGELADO | CAUSA_GRAVIDADE | CAUSA_TEMPERATURA;

// Acumulado da janela: a tarefa escreve, captura() le e zera. Protegido pela trava.
static portMUX_TYPE trava = portMUX_INITIALIZER_UNLOCKED;
static uint32_t amostrasJanela = 0;
static int64_t somaJanela[3] = {0, 0, 0};          // LSB
static int64_t somaQuadJanela[3] = {0, 0, 0};      // LSB^2
static uint16_t causasJanela = 0;                  // causas vistas pela tarefa na janela
static uint32_t saturadasJanela = 0;               // amostras no limite da escala na janela
static bool conectado = false;                     // sensor configurado e respondendo
static uint16_t falhaConexao = CAUSA_SEM_RESPOSTA; // por que nao conectou (sem resposta ou chip)
static float temperaturaChip = NAN;                // ultima leitura valida (diagnostico no LCD)
static volatile uint8_t whoAmI = 0;                // ultimo WHO_AM_I lido

// Capturado no fim de cada janela e usado em fecha().
static float rmsEixo[3] = {0.0f, 0.0f, 0.0f};      // g
static float rmsResultante = 0.0f;                 // g
static float gravidadeG = 0.0f;                    // modulo do vetor medio (diagnostico)
static float temperatura = NAN;
static uint16_t causas = 0;
static bool falhaPeriodo = false;
static uint16_t causasAntes = 0;

// ---------- Acesso aos registradores (chamar com o Wire1 travado) ----------

static bool escreveRegistro(uint8_t reg, uint8_t valor) {
  Wire1.beginTransmission(ENDERECO);
  Wire1.write(reg);
  Wire1.write(valor);
  return Wire1.endTransmission() == 0;
}

static bool leRegistros(uint8_t reg, uint8_t* destino, uint8_t n) {
  Wire1.beginTransmission(ENDERECO);
  Wire1.write(reg);
  if (Wire1.endTransmission(false) != 0) return false;
  if (Wire1.requestFrom(ENDERECO, (size_t)n) != n) return false;
  for (uint8_t i = 0; i < n; i++) destino[i] = Wire1.read();
  return true;
}

// Esvazia a FIFO e volta a enche-la (o reset so vale com a FIFO desligada). Le INT_STATUS
// para limpar um aviso de estouro antigo.
static bool reiniciaFifo() {
  uint8_t st;
  return escreveRegistro(REG_USER_CTRL, USER_FIFO_RESET) &&
         escreveRegistro(REG_USER_CTRL, USER_FIFO_EN) &&
         leRegistros(REG_INT_STATUS, &st, 1);
}

// Grava a configuracao e espera o acelerometro sair da espera antes de ligar a FIFO.
static bool configura() {
  for (uint8_t i = 0; i < NUM_CONFIGURACAO; i++) {
    if (!escreveRegistro(CONFIGURACAO[i].reg, CONFIGURACAO[i].valor)) return false;
  }
  vTaskDelay(pdMS_TO_TICKS(PARTIDA_MS));
  return reiniciaFifo();
}

// Confere o WHO_AM_I e configura o chip. Em falha, *motivo diz a causa.
static bool conecta(uint16_t* motivo) {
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

// Confere se a configuracao continua gravada (se nao, grava de novo) e le a temperatura
// interna. Retorna false em erro de comunicacao; as causas encontradas vao em *causasVolta.
static bool verificaConfiguracao(uint16_t* causasVolta, float* tempC) {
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
  float c = (int16_t)((t[0] << 8) | t[1]) / 340.0f + 36.53f;   // formula do fabricante
  if (c < TEMP_MIN_C || c > TEMP_MAX_C) *causasVolta |= CAUSA_TEMPERATURA;
  else *tempC = c;
  return true;
}

// ---------- Tarefa de leitura ----------

// Esvazia a FIFO a cada PERIODO_LEITURA_MS, acumula as amostras da janela, confere a
// configuracao a cada VERIFICA_CONFIG_MS e reconecta o sensor quando ele para de responder.
// Inscrita no watchdog de tarefas e alimentada a cada volta (100 ms ligado, 1 s reconectando):
// se a tarefa parar, o ESP32 reinicia. O sensor apenas desconectado nao para a tarefa.
static void tarefaVibracao(void*) {
  esp_task_wdt_add(NULL);
  bool ligado = conectado;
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
    float tempC = NAN;
    bool ok = true;

    if (millis() - ultimaVerificacao >= VERIFICA_CONFIG_MS && travaWire1(ESPERA_WIRE1_MS)) {
      ultimaVerificacao = millis();
      ok = verificaConfiguracao(&causasVolta, &tempC);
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
        if ((st & BIT_FIFO_OFLOW) || restante >= TAM_FIFO || restante % BYTES_AMOSTRA) {
          causasVolta |= CAUSA_FIFO;
          restante = 0;
          ok = reiniciaFifo();
        }
      }
      liberaWire1();
    }

    // Le em blocos, travando o barramento so durante cada bloco. Sem o barramento no prazo,
    // o que falta fica na FIFO para a proxima volta (os blocos tem amostras inteiras).
    uint32_t n = 0;
    uint32_t saturadas = 0;            // leituras de eixo no limite da escala
    int32_t soma[3] = {0, 0, 0};
    int64_t somaQuad[3] = {0, 0, 0};
    while (ok && restante > 0) {
      uint8_t tam = restante > BLOCO_FIFO ? BLOCO_FIFO : (uint8_t)restante;
      if (!travaWire1(ESPERA_WIRE1_MS)) break;
      ok = leRegistros(REG_FIFO_R_W, bloco, tam);
      liberaWire1();
      if (!ok) break;
      for (uint8_t i = 0; i < tam; i += BYTES_AMOSTRA) {
        for (uint8_t e = 0; e < 3; e++) {
          int16_t v = (int16_t)((bloco[i + 2 * e] << 8) | bloco[i + 2 * e + 1]);
          if (v == INT16_MAX || v == INT16_MIN) saturadas++;
          soma[e] += v;
          somaQuad[e] += (int32_t)v * v;
        }
        n++;
      }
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
    causasJanela |= causasVolta;
    saturadasJanela += saturadas;
    if (n > 0 && amostrasJanela + n <= MAX_AMOSTRAS_JANELA) {
      amostrasJanela += n;
      for (uint8_t e = 0; e < 3; e++) {
        somaJanela[e] += soma[e];
        somaQuadJanela[e] += somaQuad[e];
      }
    }
    if (!isnan(tempC)) temperaturaChip = tempC;
    if (!ligado) {
      conectado = false;
      falhaConexao = CAUSA_SEM_RESPOSTA;
    }
    portEXIT_CRITICAL(&trava);
  }
}

// ---------- Contrato do sensor ----------

static void inicia() {
  bool ok = false;
  uint16_t motivo = CAUSA_SEM_RESPOSTA;
  if (travaWire1(ESPERA_WIRE1_MS)) {
    ok = conecta(&motivo);
    liberaWire1();
  }
  conectado = ok;
  falhaConexao = ok ? 0 : motivo;
  if (ok) {
    Serial.println("MPU-6050 (vibracao) no endereco 0x68");
  } else if (motivo == CAUSA_CHIP) {
    Serial.print("!!! Sensor de vibracao nao reconhecido: WHO_AM_I = 0x");
    Serial.print(whoAmI, HEX);
    Serial.println(" (esperado 0x68)");
  } else {
    Serial.println("!!! Sensor de vibracao nao iniciado (confira SDA no GPIO 16, SCL no GPIO 17, 3V3 e AD0)");
  }
  BaseType_t criada = xTaskCreatePinnedToCore(tarefaVibracao, "vibracao", PILHA_TAREFA, NULL,
                                              PRIORIDADE_TAREFA, NULL, ARDUINO_RUNNING_CORE);
  if (criada != pdPASS) Serial.println("!!! Falha ao criar a tarefa do sensor de vibracao");
}

// Le e zera o acumulado da janela, calcula os RMS e verifica as falhas.
static void captura(uint32_t decorridoMs, bool janelaAtrasada) {
  portENTER_CRITICAL(&trava);
  uint32_t n = amostrasJanela;
  int64_t soma[3], somaQuad[3];
  for (uint8_t e = 0; e < 3; e++) {
    soma[e] = somaJanela[e];
    somaQuad[e] = somaQuadJanela[e];
    somaJanela[e] = 0;
    somaQuadJanela[e] = 0;
  }
  amostrasJanela = 0;
  uint16_t c = causasJanela;
  causasJanela = 0;
  uint32_t saturadas = saturadasJanela;
  saturadasJanela = 0;
  bool ok = conectado;
  uint16_t motivo = falhaConexao;
  temperatura = temperaturaChip;
  portEXIT_CRITICAL(&trava);

  if (saturadas >= MIN_AMOSTRAS_SATURADAS) c |= CAUSA_SATURACAO;

  if (!ok) {
    c |= motivo;
  } else if (n < (uint32_t)(FRACAO_MIN_AMOSTRAS * AMOSTRAS_POR_S * decorridoMs / 1000.0f)) {
    c |= CAUSA_POUCAS;
  }

  // Com amostras, os valores sao calculados mesmo em falha: vao gravados com a flag, como
  // registro bruto (RF06). Sem amostras, ficam os ultimos valores.
  if (n >= 2) {
    double somaVar = 0, somaMedia2 = 0;
    for (uint8_t e = 0; e < 3; e++) {
      // n*somaQuad - soma^2 = n^2 x variancia, exato em 64 bits ate MAX_AMOSTRAS_JANELA.
      int64_t num = (int64_t)n * somaQuad[e] - soma[e] * soma[e];
      if (num <= 0) {
        c |= CAUSA_CONGELADO;   // um acelerometro real sempre tem ruido
        num = 0;
      }
      double var = (double)num / ((double)n * n);
      rmsEixo[e] = (float)(sqrt(var) / LSB_POR_G);
      somaVar += var;
      double media = (double)soma[e] / n;
      somaMedia2 += media * media;
    }
    rmsResultante = (float)(sqrt(somaVar) / LSB_POR_G);
    gravidadeG = (float)(sqrt(somaMedia2) / LSB_POR_G);
    if (gravidadeG < GRAVIDADE_MIN_G || gravidadeG > GRAVIDADE_MAX_G) c |= CAUSA_GRAVIDADE;
  }

  causas = c;
  falhaPeriodo = janelaAtrasada || causas != 0;

  if (causas != causasAntes) {   // aviso so na mudanca, com as causas ativas
    if (causas == 0) {
      Serial.println("Sensor de vibracao voltou ao normal");
    } else {
      Serial.print("!!! Sensor de vibracao:");
      for (uint8_t i = 0; i < NUM_CAUSAS; i++) {
        if (!(causas & (1 << i))) continue;
        Serial.print(i ? " | " : " ");
        Serial.print(NOMES_CAUSA[i]);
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

// Valor de um eixo em 4 colunas, para os tres eixos caberem numa linha com a unidade: abaixo de 1 g sem
// o zero ("0.010" vira ".010"), de 1 a 10 g com duas casas ("1.23"), acima com uma ("12.3").
static void eixo4(char* destino, float v) {
  if (v < 0.9995f) snprintf(destino, 6, ".%03d", (int)lroundf(v * 1000.0f));
  else if (v < 9.995f) snprintf(destino, 6, "%.2f", v);
  else snprintf(destino, 6, "%.1f", v > 99.9f ? 99.9f : v);
}

// Monta as medicoes do periodo e as telas do LCD.
static void fecha(Leitura& r) {
  r.falha = falhaPeriodo;
  r.n = 4;
  r.med[0] = {"vibracao_rms_x", "g", rmsEixo[0], 3, 0};
  r.med[1] = {"vibracao_rms_y", "g", rmsEixo[1], 3, 0};
  r.med[2] = {"vibracao_rms_z", "g", rmsEixo[2], 3, 0};
  // Ultima medicao do periodo: e o tipoRestauro (so recupera amostra e boot_id).
  r.med[3] = {"vibracao_rms", "g", rmsResultante, 3, 0};

  // Telas (padrao em sensor.h):
  //   1 "Vibracao     1/3" / "0.012 g"            (vibracao total, RMS)
  //   2 "Vibracao XYZ 2/3" / ".010 .008 .005 g"   (por eixo, X Y Z nessa ordem; ".010" = 0,010 g)
  //   3 "Gravidade 1.00 g" / "NORMAL       3/3"   (ajuste: com o equipamento parado, perto de 1,00)
  // Na tela 2 cada eixo ocupa 4 colunas (eixo4); na 3, de 10 g para cima, uma casa a menos.
  r.nTelas = 3;
  textoComContador(r.tela[0][0], "Vibracao", LARGURA_CONTADOR_L1, 1, 3);
  if (falhaPeriodo) snprintf(r.tela[0][1], TAM_TEXTO_LCD, "SEM LEITURA");
  else snprintf(r.tela[0][1], TAM_TEXTO_LCD, "%.3f g", rmsResultante);

  textoComContador(r.tela[1][0], "Vibracao XYZ", LARGURA_CONTADOR_L1, 2, 3);
  char ex[6], ey[6], ez[6];
  eixo4(ex, rmsEixo[0]);
  eixo4(ey, rmsEixo[1]);
  eixo4(ez, rmsEixo[2]);
  snprintf(r.tela[1][1], TAM_TEXTO_LCD, "%s %s %s g", ex, ey, ez);

  snprintf(r.tela[2][0], TAM_TEXTO_LCD, gravidadeG < 9.995f ? "Gravidade %.2f g" : "Gravidade %.1f g", gravidadeG);
  const char* estado = (causas & GRUPO_COMUNICACAO) ? "FALHA I2C"
                     : (causas & GRUPO_SATURACAO)   ? "SATURADO"
                     : (causas & GRUPO_IMPLAUSIVEL) ? "IMPLAUSIVEL"
                     : falhaPeriodo                 ? "FALHA JANELA" : "NORMAL";
  textoComContador(r.tela[2][1], estado, LARGURA_CONTADOR_L2, 3, 3);
}

// Nao ha total acumulado: a vibracao e medida de novo a cada periodo.
static void restaura(uint32_t) {}

// Informa se a falha i esta ativa (0: comunicacao; 1: saturacao; 2: sinal implausivel).
static bool falhaAtiva(uint8_t i) {
  if (i == 0) return causas & GRUPO_COMUNICACAO;
  if (i == 1) return causas & GRUPO_SATURACAO;
  if (i == 2) return causas & GRUPO_IMPLAUSIVEL;
  return false;
}

// Mesmas combinacoes dos outros sensores: I2C sem resposta (ambiente e presenca), acima da
// capacidade (agua e energia) e sinal fora da faixa (energia e vazamento). O LED branco e o
// LCD dizem a qual sensor ela se refere.
static const uint8_t MASCARA_FALHA_VIBRACAO[] = {
  LED_A | LED_R | LED_Z,   // 0: sem resposta, chip nao reconhecido, chip reiniciou, FIFO ou poucas amostras
  LED_R | LED_Z,           // 1: aceleracao no limite da escala (+/- 16 g)
  LED_R,                   // 2: valor congelado, gravidade ou temperatura interna fora da faixa
};

const Sensor sensorVibracao = {
  SENSOR_ID,
  "vibracao",
  "/telemetria_vibracao.csv",
  "vibracao_rms",
  sizeof(MASCARA_FALHA_VIBRACAO),
  MASCARA_FALHA_VIBRACAO,
  inicia,
  captura,
  fecha,
  restaura,
  falhaAtiva,
};

#endif
