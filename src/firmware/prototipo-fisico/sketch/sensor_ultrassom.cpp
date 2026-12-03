#include <Arduino.h>
#include "config.h"

#if USA_ULTRASSOM

#include <math.h>
#include "sensor_ultrassom.h"
#include "saidas.h"

// Medidor de vazao ultrassonico TUF-2000M (transdutores de fixacao externa, nao invasivo),
// lido por Modbus RTU sobre RS485 atraves de um modulo TTL-RS485 com direcao automatica
// (sem pino DE/RE).
//
// Ligacao: TXD do modulo -> GPIO 14 (RX do ESP32) | RXD do modulo -> GPIO 15 (TX do ESP32)
//          VCC -> 3V3 | GND -> GND (comum com o medidor) | A e B -> A(+) e B(-) do TUF-2000M
// GPIO 15 e pino de strapping: como saida do ESP32 ligada a uma entrada do modulo, fica em nivel
// alto no boot (o padrao) e nao altera a inicializacao. Pode sair ruido no barramento durante o
// boot; o medidor o descarta pelo CRC.
//
// Configuracao no medidor: M62 = 9600 8N1 | M63 = MODBUS-RTU | M46 = endereco (ENDERECO_TUF).
//
// Comunicacao: leitor Modbus proprio e minimo (so a funcao 03, leitura de registradores, com
// CRC16), sem biblioteca externa. O motivo e o prazo de resposta: aqui ele e curto
// (TIMEOUT_RESPOSTA_MS) e, na primeira falha, as demais leituras do periodo nao sao feitas, de
// modo que um medidor desligado ocupa o loop() por no maximo um prazo por periodo.
//
// Registradores lidos (numeracao do manual; o endereco no protocolo e o numero - 1).
// Valores de 32 bits: palavra baixa primeiro (CDAB).
//   0001-0002  vazao (REAL, m3/h)
//   0005-0006  velocidade do fluxo (REAL, m/s)
//   0007-0008  velocidade do som no fluido (REAL, m/s; agua ~1450 a 1500, so diagnostico)
//   0009-0010  totalizador positivo, parte inteira (LONG)
//   0011-0012  totalizador positivo, fracao decimal (REAL)
//   0072       codigo de erro (bits; 0 = sem erro)
//   0092       etapa de trabalho (byte alto) e qualidade do sinal (byte baixo, 0 a 99)
//   1438       unidade do totalizador (0 = m3, 1 = L; demais unidades nao sao aceitas)
//   1440       multiplicador n do totalizador positivo: total = (N + Nf) x 10^(n - 3)
//
// Falha (STATUS_SENSOR_FAULT, RN08):
//   - sem resposta Modbus (prazo, CRC, excecao ou quadro invalido);
//   - codigo de erro grave do medidor (MASCARA_ERRO_GRAVE), unidade ou multiplicador do
//     totalizador nao aceitos, ou valores fora da escala do medidor.
//   Sinal baixo ou ruim e ajuste de ganho so geram aviso no Monitor Serial.
//
// Volume: o volume_acumulado e o totalizador positivo do proprio medidor, que continua contando
// com o ESP32 desligado. O volume_periodo e a diferenca do totalizador entre dois periodos lidos;
// num periodo com falha ele fica em 0, e o volume totalizado pelo medidor durante um erro grave
// dele nao entra em nenhum volume_periodo (RN08). Sem comunicacao, o volume do intervalo entra no
// primeiro periodo valido seguinte. O primeiro periodo apos o boot tem volume_periodo 0. Nada e
// restaurado do cartao: a coluna pulsos fica em 0.

// sensor_id (RF05): modelo do sensor, no padrao da tabela telemetry do banco.
static const char SENSOR_ID[] = "TUF-2000M";

static const int8_t PINO_RX = 14;          // TXD do modulo
static const int8_t PINO_TX = 15;          // RXD do modulo
static const uint32_t BAUD = 9600;         // M62
static const uint8_t ENDERECO_TUF = 1;     // M46

// Prazo para a resposta completa de uma leitura. Valores provisorios, ajustar na bancada.
static const uint32_t TIMEOUT_RESPOSTA_MS = 200;
// Silencio entre quadros: o Modbus RTU exige 3,5 caracteres (~4 ms a 9600 baud).
static const uint32_t ESPACO_QUADROS_MS = 5;

// Bits do codigo de erro (registrador 0072) tratados como falha: 0 sem sinal recebido,
// 3 tubo vazio, 4 falha de hardware, 8 RAM, 9 relogio, 10 parametros, 11 ROM.
static const uint16_t MASCARA_ERRO_GRAVE = (1u << 0) | (1u << 3) | (1u << 4) | (1u << 8) |
                                           (1u << 9) | (1u << 10) | (1u << 11);
// Bits que so geram aviso: 1 sinal baixo, 2 sinal ruim, 5 ajuste de ganho do receptor.
static const uint16_t MASCARA_ERRO_AVISO = (1u << 1) | (1u << 2) | (1u << 5);

// Velocidade maxima de fluxo do medidor (+-32 m/s). Acima disso a leitura e tratada como falha.
static const float VELOCIDADE_MAX_MS = 32.0f;

// Blocos lidos a cada periodo.
static const uint16_t END_MEDICOES = 0;      // registradores 0001 a 0012
static const uint8_t QTD_MEDICOES = 12;
static const uint16_t END_ESTADO = 71;       // registradores 0072 a 0092
static const uint8_t QTD_ESTADO = 21;
static const uint16_t END_TOTALIZADOR = 1437;   // registradores 1438 a 1440
static const uint8_t QTD_TOTALIZADOR = 3;

static const uint8_t MAX_REGISTRADORES = 21;     // maior bloco lido
static const uint8_t TAM_QUADRO = 5 + 2 * MAX_REGISTRADORES;

enum ResultadoModbus : uint8_t {
  MB_OK,
  MB_SEM_RESPOSTA,   // nenhum byte no prazo: fiacao, A/B invertidos, TX/RX trocados, endereco ou baud
  MB_INCOMPLETA,     // resposta cortada: ruido ou prazo curto
  MB_CRC,            // CRC invalido: ruido, baud/paridade diferentes ou falta de GND comum
  MB_EXCECAO,        // o medidor recusou o pedido (ex.: endereco de registrador nao suportado)
  MB_QUADRO,         // resposta de outro endereco ou fora do formato
};

static uint8_t quadro[TAM_QUADRO];

// Capturado no fim de cada janela e usado em fecha(). Em falha, ficam os ultimos valores validos.
static float vazaoM3h = 0.0f;
static float velocidadeMs = 0.0f;
static float somFluidoMs = 0.0f;
static uint8_t qualidade = 0;
static uint16_t codigoErro = 0;
static double totalM3 = 0.0;           // ultimo totalizador lido (m3)
static bool temTotal = false;          // ja houve uma leitura do totalizador neste boot
static double volumePeriodoM3 = 0.0;

static bool falhaComunicacao = false;
static bool falhaMedidor = false;
static bool falhaPeriodo = false;

// Avisos no Monitor Serial so na mudanca de estado.
static ResultadoModbus resultadoAntes = MB_OK;
static bool falhaMedidorAntes = false;
static uint16_t avisoAntes = 0;

// CRC16 do Modbus (polinomio 0xA001, inicio 0xFFFF).
static uint16_t crc16(const uint8_t* dados, uint8_t n) {
  uint16_t crc = 0xFFFF;
  for (uint8_t i = 0; i < n; i++) {
    crc ^= dados[i];
    for (uint8_t b = 0; b < 8; b++) crc = (crc & 1) ? (crc >> 1) ^ 0xA001 : crc >> 1;
  }
  return crc;
}

// Le qtd registradores a partir do endereco (funcao 03). Bloqueia no maximo TIMEOUT_RESPOSTA_MS
// (a espera do readBytes fica no driver da UART, sem ocupar a CPU).
static ResultadoModbus leRegistradores(uint16_t endereco, uint8_t qtd, uint16_t* destino) {
  uint8_t pedido[8] = {ENDERECO_TUF, 0x03, (uint8_t)(endereco >> 8), (uint8_t)endereco, 0, qtd, 0, 0};
  uint16_t crc = crc16(pedido, 6);
  pedido[6] = crc & 0xFF;   // CRC: byte baixo primeiro
  pedido[7] = crc >> 8;

  while (Serial2.available()) Serial2.read();   // descarta restos de uma resposta anterior
  vTaskDelay(pdMS_TO_TICKS(ESPACO_QUADROS_MS));
  Serial2.write(pedido, sizeof(pedido));
  Serial2.flush();                               // espera o fim da transmissao

  const uint8_t esperado = 5 + 2 * qtd;
  size_t n = Serial2.readBytes(quadro, esperado);
  if (n == 0) return MB_SEM_RESPOSTA;
  if (quadro[0] != ENDERECO_TUF) return MB_QUADRO;

  // Resposta de excecao: endereco, 0x83, codigo, CRC (5 bytes).
  if (n >= 5 && quadro[1] == 0x83) {
    return crc16(quadro, 3) == (uint16_t)(quadro[3] | (quadro[4] << 8)) ? MB_EXCECAO : MB_CRC;
  }
  if (n < esperado) return MB_INCOMPLETA;
  if (crc16(quadro, esperado - 2) != (uint16_t)(quadro[esperado - 2] | (quadro[esperado - 1] << 8))) {
    return MB_CRC;
  }
  if (quadro[1] != 0x03 || quadro[2] != 2 * qtd) return MB_QUADRO;

  for (uint8_t i = 0; i < qtd; i++) destino[i] = (quadro[3 + 2 * i] << 8) | quadro[4 + 2 * i];
  return MB_OK;
}

// TUF-2000M: palavra baixa primeiro (CDAB).
static float regsParaFloat(uint16_t primeiro, uint16_t segundo) {
  uint32_t bruto = ((uint32_t)segundo << 16) | primeiro;
  float f;
  memcpy(&f, &bruto, sizeof(f));
  return f;
}

static int32_t regsParaLong(uint16_t primeiro, uint16_t segundo) {
  return (int32_t)(((uint32_t)segundo << 16) | primeiro);
}

static const char* textoResultado(ResultadoModbus r) {
  switch (r) {
    case MB_SEM_RESPOSTA: return "sem resposta (fiacao, A/B invertidos, TX/RX trocados, endereco M46 ou baud M62)";
    case MB_INCOMPLETA:   return "resposta incompleta (ruido ou prazo curto)";
    case MB_CRC:          return "CRC invalido (ruido, baud/paridade diferentes ou falta de GND comum)";
    case MB_EXCECAO:      return "excecao do medidor (registrador nao suportado)";
    case MB_QUADRO:       return "resposta de outro endereco ou fora do formato";
    default:              return "ok";
  }
}

// Le os tres blocos. Na primeira falha, os seguintes nao sao lidos.
static ResultadoModbus leMedidor(uint16_t* med, uint16_t* est, uint16_t* tot) {
  ResultadoModbus r = leRegistradores(END_MEDICOES, QTD_MEDICOES, med);
  if (r == MB_OK) r = leRegistradores(END_ESTADO, QTD_ESTADO, est);
  if (r == MB_OK) r = leRegistradores(END_TOTALIZADOR, QTD_TOTALIZADOR, tot);
  return r;
}

static void inicia() {
  Serial2.begin(BAUD, SERIAL_8N1, PINO_RX, PINO_TX);
  Serial2.setTimeout(TIMEOUT_RESPOSTA_MS);

  uint16_t tot[QTD_TOTALIZADOR];
  ResultadoModbus r = leRegistradores(END_TOTALIZADOR, QTD_TOTALIZADOR, tot);
  if (r == MB_OK) {
    Serial.printf("TUF-2000M (Modbus, endereco %u): totalizador em %s, multiplicador %u\n",
                  ENDERECO_TUF, tot[0] == 0 ? "m3" : tot[0] == 1 ? "L" : "unidade nao aceita",
                  tot[2]);
    return;
  }
  Serial.printf("!!! TUF-2000M nao respondeu: %s (RX GPIO %d, TX GPIO %d)\n",
                textoResultado(r), PINO_RX, PINO_TX);
}

static void captura(uint32_t decorridoMs, bool janelaAtrasada) {
  (void)decorridoMs;
  uint16_t med[QTD_MEDICOES], est[QTD_ESTADO], tot[QTD_TOTALIZADOR];
  ResultadoModbus r = leMedidor(med, est, tot);

  falhaComunicacao = r != MB_OK;
  bool medidorOk = false;
  volumePeriodoM3 = 0.0;

  if (!falhaComunicacao) {
    float vazao = regsParaFloat(med[0], med[1]);
    float velocidade = regsParaFloat(med[4], med[5]);
    float som = regsParaFloat(med[6], med[7]);
    int32_t inteiro = regsParaLong(med[8], med[9]);
    float fracao = regsParaFloat(med[10], med[11]);
    codigoErro = est[0];
    qualidade = est[20] & 0xFF;
    uint16_t unidade = tot[0];
    uint16_t multiplicador = tot[2];

    bool configOk = (unidade == 0 || unidade == 1) && multiplicador <= 7;
    bool valoresOk = isfinite(vazao) && isfinite(velocidade) && isfinite(fracao) &&
                     fabsf(velocidade) <= VELOCIDADE_MAX_MS;
    bool erroGrave = (codigoErro & MASCARA_ERRO_GRAVE) != 0;

    if (configOk && valoresOk) {
      double total = ((double)inteiro + fracao) * pow(10.0, (int)multiplicador - 3);
      if (unidade == 1) total /= 1000.0;   // L -> m3
      double delta = temTotal ? total - totalM3 : 0.0;
      if (delta < 0.0) {
        Serial.println("AVISO: totalizador do TUF-2000M diminuiu (zerado no medidor?)");
        delta = 0.0;
      }
      medidorOk = !erroGrave;
      // O totalizador e sempre atualizado; o delta so entra no volume_periodo sem erro grave (RN08).
      if (medidorOk) volumePeriodoM3 = delta;
      totalM3 = total;
      temTotal = true;
    }
    if (medidorOk) {
      vazaoM3h = vazao;
      velocidadeMs = velocidade;
      somFluidoMs = som;
    }

    uint16_t aviso = codigoErro & MASCARA_ERRO_AVISO;
    if (aviso != avisoAntes) {
      if (aviso) Serial.printf("AVISO: TUF-2000M com sinal baixo/ruim ou ajustando ganho (erro 0x%04X, Q=%u)\n",
                               codigoErro, qualidade);
      avisoAntes = aviso;
    }
    if (!medidorOk && !falhaMedidorAntes) {
      Serial.printf("!!! TUF-2000M: erro 0x%04X, unidade %u, multiplicador %u, velocidade %.2f m/s\n",
                    codigoErro, unidade, multiplicador, velocidade);
    }
  }

  falhaMedidor = !falhaComunicacao && !medidorOk;
  falhaPeriodo = janelaAtrasada || falhaComunicacao || falhaMedidor;

  if (r != resultadoAntes) {
    if (r != MB_OK) Serial.printf("!!! TUF-2000M: %s\n", textoResultado(r));
    else Serial.println("TUF-2000M voltou a responder");
    resultadoAntes = r;
  }
  if (falhaMedidorAntes && !falhaMedidor && !falhaComunicacao) Serial.println("TUF-2000M sem erro grave");
  if (!falhaComunicacao) falhaMedidorAntes = falhaMedidor;
}

static void fecha(Leitura& r) {
  r.falha = falhaPeriodo;
  // O volume_acumulado e sempre a ultima medicao do periodo (tipoRestauro).
  r.n = 5;
  r.med[0] = {"vazao_instantanea", "m3/h", vazaoM3h, 4, 0};
  r.med[1] = {"velocidade_fluxo", "m/s", velocidadeMs, 3, 0};
  r.med[2] = {"qualidade_sinal", "0-99", (float)qualidade, 0, 0};
  r.med[3] = {"volume_periodo", "m3", (float)volumePeriodoM3, 4, 0};
  r.med[4] = {"volume_acumulado", "m3", (float)totalM3, 3, 0};

  // Tela 1: volume do periodo e acumulado. Tela 2: vazao e velocidade. Tela 3: diagnostico.
  r.nTelas = 3;
  char tmp[TAM_TEXTO_LCD];
  if (falhaPeriodo) {
    for (uint8_t t = 0; t < 3; t++) textoComContador(r.tela[t][0], "SEM LEITURA", LARGURA_CONTADOR_L1, t + 1, 3);
    snprintf(r.tela[1][1], TAM_TEXTO_LCD, "V:--");
  } else {
    snprintf(tmp, sizeof(tmp), "P:%.4fm3", volumePeriodoM3);
    textoComContador(r.tela[0][0], tmp, LARGURA_CONTADOR_L1, 1, 3);
    snprintf(tmp, sizeof(tmp), "Q:%.3fm3/h", vazaoM3h);
    textoComContador(r.tela[1][0], tmp, LARGURA_CONTADOR_L1, 2, 3);
    snprintf(r.tela[1][1], TAM_TEXTO_LCD, "V:%.3fm/s", velocidadeMs);
    snprintf(tmp, sizeof(tmp), "Sinal:%u", qualidade);
    textoComContador(r.tela[2][0], tmp, LARGURA_CONTADOR_L1, 3, 3);
  }
  snprintf(r.tela[0][1], TAM_TEXTO_LCD, "T:%.3fm3", totalM3);
  if (falhaComunicacao) snprintf(r.tela[2][1], TAM_TEXTO_LCD, "Sem Modbus");
  else snprintf(r.tela[2][1], TAM_TEXTO_LCD, "Erro:%04X", codigoErro);
}

// Nada a restaurar: o totalizador fica no proprio medidor.
static void restaura(uint32_t) {}

// Falha 0: sem resposta Modbus. Falha 1: erro grave, configuracao nao aceita ou valor fora da escala.
static bool falhaAtiva(uint8_t i) {
  if (i == 0) return falhaComunicacao;
  if (i == 1) return falhaMedidor;
  return false;
}

static const uint8_t MASCARA_FALHA_ULTRASSOM[] = {
  LED_A | LED_R | LED_Z,   // 0: medidor sem resposta Modbus
  LED_R,                   // 1: erro grave do medidor, configuracao nao aceita ou fora da escala
};

const Sensor sensorUltrassom = {
  SENSOR_ID,
  "ultrassom",
  "/telemetria_ultrassom.csv",
  "volume_acumulado",
  sizeof(MASCARA_FALHA_ULTRASSOM),
  MASCARA_FALHA_ULTRASSOM,
  inicia,
  captura,
  fecha,
  restaura,
  falhaAtiva,
};

#endif
