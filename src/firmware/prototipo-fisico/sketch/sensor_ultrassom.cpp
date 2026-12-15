#include <Arduino.h>
#include "config.h"

#if USA_ULTRASSOM

#include <math.h>
#include <esp_task_wdt.h>
#include <esp_timer.h>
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
//   1438-1442  unidade e multiplicadores do totalizador (so no diagnostico da inicializacao)
//
// Falha (STATUS_SENSOR_FAULT, RN08):
//   - sem resposta Modbus (prazo, CRC, excecao ou quadro invalido);
//   - nenhuma amostra valida na janela: codigo de erro grave do medidor (MASCARA_ERRO_GRAVE) ou
//     valores fora da escala do medidor.
//   Sinal baixo ou ruim e ajuste de ganho geram aviso no Monitor Serial; abaixo de
//   QUALIDADE_MIN_VOLUME a amostra continua valida para vazao e velocidade, mas nao soma volume.
//
// Volume pela vazao (03/12): uma tarefa no nucleo 0 le a vazao a cada segundo (PERIODO_AMOSTRA_MS) e
// soma vazao x tempo. So soma a amostra valida: com resposta Modbus, sem erro grave, sinal a partir
// de QUALIDADE_MIN_VOLUME e vazao acima de CORTE_VAZAO_M3H (ruido do zero e fluxo no sentido
// contrario nao somam). O volume_periodo e essa soma na janela, e o volume_acumulado e a soma desde a
// instalacao, guardada em mL na coluna pulsos e restaurada do cartao apos um reinicio. O totalizador
// do medidor nao e mais usado: na bancada, o volume dele saiu 5 a 10 vezes o da vazao, conforme o
// multiplicador configurado no medidor, e um teste de 500 mL marcou 2,7 L. A vazao e a velocidade
// publicadas sao a media das amostras validas da janela (antes, uma leitura so no fim dela).
// Antes de medir, faca o zero do medidor (M42) com o tubo cheio e o registro fechado: com a agua
// parada, a vazao lida deve ficar abaixo de CORTE_VAZAO_M3H; acima disso o ruido tambem soma.
// So a tarefa usa o Modbus (Serial2) depois da inicializacao.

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

// Volume pela vazao. Valores provisorios, ajustar na bancada.
static const uint32_t PERIODO_AMOSTRA_MS = 1000;   // leitura da vazao a cada 1 s
// Corte de vazao minima: abaixo disso a amostra nao soma volume (ruido do zero). 0,03 m3/h = 0,5 L/min.
static const float CORTE_VAZAO_M3H = 0.03f;
// 1 com os transdutores no sentido da seta do fluxo; -1 se estiverem invertidos (montante e jusante
// trocados), para a vazao a favor do fluxo sair positiva.
static const float SENTIDO_VAZAO = 1.0f;
// Qualidade minima do sinal (0 a 99) para somar volume (manual: a partir de 60 a medicao e confiavel).
static const uint8_t QUALIDADE_MIN_VOLUME = 60;
// Amostra com intervalo maior que isso (leitura atrasada) soma so um periodo, nunca o buraco inteiro.
static const uint32_t INTERVALO_MAX_MS = 2500;
static const uint32_t PILHA_TAREFA = 4096;        // bytes; conferir com uxTaskGetStackHighWaterMark
static const UBaseType_t PRIORIDADE_TAREFA = 1;
static const BaseType_t NUCLEO_TAREFA = 0;

// Blocos lidos a cada amostra (vazao, velocidade, erro e sinal) e, na inicializacao, o totalizador.
static const uint16_t END_MEDICOES = 0;      // registradores 0001 a 0012
static const uint8_t QTD_MEDICOES = 12;
static const uint16_t END_ESTADO = 71;       // registradores 0072 a 0092
static const uint8_t QTD_ESTADO = 21;
static const uint16_t END_TOTALIZADOR = 1437;   // registradores 1438 a 1440 (diagnostico)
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

// Acumulado da janela: a tarefa soma, captura() le e zera. Protegido pela trava (dois nucleos).
static portMUX_TYPE trava = portMUX_INITIALIZER_UNLOCKED;
static double volumeJanelaM3 = 0.0;       // soma de vazao x tempo das amostras que somam volume
static double somaVazaoJanela = 0.0;      // vazao media da janela (amostras validas)
static double somaVelocidadeJanela = 0.0;
static uint32_t somaQualidadeJanela = 0;  // qualidade media (amostras com resposta)
static uint16_t amostrasValidasJanela = 0;   // com resposta e sem erro grave
static uint16_t amostrasLidasJanela = 0;     // com resposta Modbus
static uint16_t erroJanela = 0;              // OR dos codigos de erro da janela
static ResultadoModbus resultadoJanela = MB_OK;
static float velocidadeErroJanela = 0.0f;    // velocidade da ultima amostra lida (mensagem de erro)

// Resultado do periodo (captura() -> fecha()). Em falha, vazao e velocidade ficam as ultimas validas.
static float vazaoM3h = 0.0f;
static float velocidadeMs = 0.0f;
static uint8_t qualidade = 0;
static uint16_t codigoErro = 0;
static double volumePeriodoM3 = 0.0;
static double volumeDesdeBootM3 = 0.0;   // somado neste boot
static double volumeBaseM3 = 0.0;        // restaurado do cartao (coluna pulsos do volume_acumulado, em mL)

static bool falhaComunicacao = false;
static bool falhaMedidor = false;
static bool falhaPeriodo = false;

// Avisos no Monitor Serial so na mudanca de estado.
static ResultadoModbus resultadoAntes = MB_OK;
static bool falhaMedidorAntes = false;
static uint16_t avisoAntes = 0;
static bool sinalBaixoAntes = false;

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

// Tarefa no nucleo 0: le a vazao a cada segundo e soma o volume (vazao x tempo) da janela. Inscrita
// no watchdog de tarefas e alimentada a cada amostra: se a tarefa parar, o ESP32 reinicia.
static void tarefaUltrassom(void*) {
  esp_task_wdt_add(NULL);
  TickType_t ultimo = xTaskGetTickCount();
  int64_t anteriorUs = 0;   // ultima amostra com resposta Modbus
  for (;;) {
    esp_task_wdt_reset();
    uint16_t med[QTD_MEDICOES], est[QTD_ESTADO];
    ResultadoModbus r = leRegistradores(END_MEDICOES, QTD_MEDICOES, med);
    if (r == MB_OK) r = leRegistradores(END_ESTADO, QTD_ESTADO, est);
    int64_t agoraUs = esp_timer_get_time();

    bool lida = r == MB_OK, valida = false;
    float vazao = 0.0f, velocidade = 0.0f;
    uint8_t q = 0;
    uint16_t erro = 0;
    double volume = 0.0;
    if (lida) {
      vazao = regsParaFloat(med[0], med[1]) * SENTIDO_VAZAO;
      velocidade = regsParaFloat(med[4], med[5]) * SENTIDO_VAZAO;
      erro = est[0];
      q = est[20] & 0xFF;
      valida = isfinite(vazao) && isfinite(velocidade) && fabsf(velocidade) <= VELOCIDADE_MAX_MS &&
               (erro & MASCARA_ERRO_GRAVE) == 0;
      uint32_t dtMs = anteriorUs ? (uint32_t)((agoraUs - anteriorUs) / 1000) : PERIODO_AMOSTRA_MS;
      if (dtMs > INTERVALO_MAX_MS) dtMs = PERIODO_AMOSTRA_MS;
      if (valida && q >= QUALIDADE_MIN_VOLUME && vazao > CORTE_VAZAO_M3H) {
        volume = (double)vazao / 3600.0 * (double)dtMs / 1000.0;   // m3/h x s -> m3
      }
      anteriorUs = agoraUs;
    }

    portENTER_CRITICAL(&trava);
    resultadoJanela = r;
    if (lida) {
      amostrasLidasJanela++;
      somaQualidadeJanela += q;
      erroJanela |= erro;
      velocidadeErroJanela = velocidade;
    }
    if (valida) {
      amostrasValidasJanela++;
      somaVazaoJanela += vazao;
      somaVelocidadeJanela += velocidade;
      volumeJanelaM3 += volume;
    }
    portEXIT_CRITICAL(&trava);
    vTaskDelayUntil(&ultimo, pdMS_TO_TICKS(PERIODO_AMOSTRA_MS));
  }
}

static void inicia() {
  Serial2.begin(BAUD, SERIAL_8N1, PINO_RX, PINO_TX);
  Serial2.setTimeout(TIMEOUT_RESPOSTA_MS);

  uint16_t tot[QTD_TOTALIZADOR];
  ResultadoModbus r = leRegistradores(END_TOTALIZADOR, QTD_TOTALIZADOR, tot);
  if (r == MB_OK) {
    Serial.printf("TUF-2000M (Modbus, endereco %u): totalizador em %s, multiplicador %u (nao usado no volume)\n",
                  ENDERECO_TUF, tot[0] == 0 ? "m3" : tot[0] == 1 ? "L" : "unidade nao aceita",
                  tot[2]);
    // Diagnostico: registradores 1437 a 1442 (unidades e multiplicadores do totalizador do medidor).
    uint16_t cfg[6];
    if (leRegistradores(1436, 6, cfg) == MB_OK) {
      Serial.printf("TUF-2000M registradores 1437-1442: %u %u %u %u %u %u\n", cfg[0], cfg[1], cfg[2], cfg[3], cfg[4], cfg[5]);
    }
  } else {
    Serial.printf("!!! TUF-2000M nao respondeu: %s (RX GPIO %d, TX GPIO %d)\n",
                  textoResultado(r), PINO_RX, PINO_TX);
  }
  Serial.printf("TUF-2000M: volume pela vazao a cada %lu ms, corte %.3f m3/h, sinal minimo %u\n",
                (unsigned long)PERIODO_AMOSTRA_MS, CORTE_VAZAO_M3H, QUALIDADE_MIN_VOLUME);
  // A tarefa e criada mesmo sem resposta: ela tenta de novo a cada amostra.
  BaseType_t ok = xTaskCreatePinnedToCore(tarefaUltrassom, "ultrassom", PILHA_TAREFA, NULL,
                                          PRIORIDADE_TAREFA, NULL, NUCLEO_TAREFA);
  if (ok != pdPASS) Serial.println("!!! Falha ao criar a tarefa do medidor ultrassonico");
}

// Fecha a janela: le e zera o que a tarefa somou e verifica as falhas.
static void captura(uint32_t decorridoMs, bool janelaAtrasada) {
  (void)decorridoMs;
  portENTER_CRITICAL(&trava);
  double volume = volumeJanelaM3;
  double somaVazao = somaVazaoJanela;
  double somaVelocidade = somaVelocidadeJanela;
  uint32_t somaQualidade = somaQualidadeJanela;
  uint16_t validas = amostrasValidasJanela;
  uint16_t lidas = amostrasLidasJanela;
  uint16_t erro = erroJanela;
  ResultadoModbus r = resultadoJanela;
  float velocidadeErro = velocidadeErroJanela;
  volumeJanelaM3 = 0.0;
  somaVazaoJanela = 0.0;
  somaVelocidadeJanela = 0.0;
  somaQualidadeJanela = 0;
  amostrasValidasJanela = 0;
  amostrasLidasJanela = 0;
  erroJanela = 0;
  portEXIT_CRITICAL(&trava);

  // Sem nenhuma resposta Modbus na janela: falha de comunicacao. Com resposta, mas nenhuma amostra
  // valida (erro grave do medidor ou valor fora da escala): falha do medidor (RN08).
  falhaComunicacao = lidas == 0;
  falhaMedidor = !falhaComunicacao && validas == 0;
  falhaPeriodo = janelaAtrasada || falhaComunicacao || falhaMedidor;
  if (!falhaComunicacao) {
    codigoErro = erro;
    qualidade = (uint8_t)((somaQualidade + lidas / 2) / lidas);
  }
  if (validas) {
    vazaoM3h = (float)(somaVazao / validas);
    velocidadeMs = (float)(somaVelocidade / validas);
  }
  // So amostras validas somam volume; o acumulado recebe tudo o que foi medido, mesmo numa janela
  // atrasada (o volume_periodo dela vai com STATUS_SENSOR_FAULT e fica fora dos totais da plataforma).
  volumePeriodoM3 = volume;
  volumeDesdeBootM3 += volume;

  if (r != resultadoAntes) {
    if (r != MB_OK) Serial.printf("!!! TUF-2000M: %s\n", textoResultado(r));
    else Serial.println("TUF-2000M voltou a responder");
    resultadoAntes = r;
  }
  uint16_t aviso = erro & MASCARA_ERRO_AVISO;
  if (!falhaComunicacao && aviso != avisoAntes) {
    if (aviso) Serial.printf("AVISO: TUF-2000M com sinal baixo/ruim ou ajustando ganho (erro 0x%04X, Q=%u)\n",
                             erro, qualidade);
    avisoAntes = aviso;
  }
  bool sinalBaixo = !falhaComunicacao && qualidade < QUALIDADE_MIN_VOLUME;
  if (sinalBaixo != sinalBaixoAntes) {
    if (sinalBaixo) Serial.printf("AVISO: TUF-2000M com sinal %u (minimo %u): o volume nao soma ate o sinal voltar\n",
                                  qualidade, QUALIDADE_MIN_VOLUME);
    sinalBaixoAntes = sinalBaixo;
  }
  if (falhaMedidor && !falhaMedidorAntes) {
    Serial.printf("!!! TUF-2000M: erro 0x%04X, velocidade %.2f m/s\n", erro, velocidadeErro);
  }
  if (falhaMedidorAntes && !falhaMedidor && !falhaComunicacao) Serial.println("TUF-2000M sem erro grave");
  if (!falhaComunicacao) falhaMedidorAntes = falhaMedidor;
}

static void fecha(Leitura& r) {
  r.falha = falhaPeriodo;
  double totalM3 = volumeBaseM3 + volumeDesdeBootM3;
  // Acumulado em mL na coluna pulsos (restauracao apos reinicio): ate 4.294 m3 cabe em 32 bits.
  double totalMl = totalM3 * 1e6;
  uint32_t totalPulsos = totalMl >= 4294967295.0 ? 4294967295u : (uint32_t)llround(totalMl);
  // O volume_acumulado e sempre a ultima medicao do periodo (tipoRestauro).
  r.n = 5;
  r.med[0] = {"vazao_instantanea", "m3/h", vazaoM3h, 4, 0};
  r.med[1] = {"velocidade_fluxo", "m/s", velocidadeMs, 3, 0};
  r.med[2] = {"qualidade_sinal", "0-99", (float)qualidade, 0, 0};
  // Volumes com 6 casas em m3 (resolucao de 1 mL), para testes pequenos como o de 500 mL.
  r.med[3] = {"volume_periodo", "m3", (float)volumePeriodoM3, 6, 0};
  r.med[4] = {"volume_acumulado", "m3", (float)totalM3, 6, totalPulsos};

  // Telas (padrao em sensor.h):
  //   1 "Agua total   1/3" / "345.678 L"     (acumulado; em falha continua o ultimo total)
  //   2 "Vazao        2/3" / "20.57 L/min"   (em L/min, mais familiar que m3/h)
  //   3 "Sinal 85     3/3" / "Erro 0000"     (ajuste: qualidade 0 a 99, bom a partir de 60)
  // O volume do ciclo e a velocidade continuam indo para a plataforma; saem so do display.
  r.nTelas = 3;
  char tmp[TAM_TEXTO_LCD];
  textoComContador(r.tela[0][0], "Agua total", LARGURA_CONTADOR_L1, 1, 3);
  if (totalM3 < 1.0) snprintf(r.tela[0][1], TAM_TEXTO_LCD, "%.3f L", totalM3 * 1000.0);
  else snprintf(r.tela[0][1], TAM_TEXTO_LCD, "%.1f L", totalM3 * 1000.0);
  textoComContador(r.tela[1][0], "Vazao", LARGURA_CONTADOR_L1, 2, 3);
  if (falhaPeriodo) snprintf(r.tela[1][1], TAM_TEXTO_LCD, "SEM LEITURA");
  else snprintf(r.tela[1][1], TAM_TEXTO_LCD, "%.2f L/min", vazaoM3h * 1000.0 / 60.0);
  if (falhaPeriodo) snprintf(tmp, sizeof(tmp), "Sinal --");
  else snprintf(tmp, sizeof(tmp), "Sinal %u", qualidade);
  textoComContador(r.tela[2][0], tmp, LARGURA_CONTADOR_L1, 3, 3);
  if (falhaComunicacao) snprintf(r.tela[2][1], TAM_TEXTO_LCD, "Sem Modbus");
  else snprintf(r.tela[2][1], TAM_TEXTO_LCD, "Erro %04X", codigoErro);
}

// Recebe do cartao o volume acumulado gravado antes do reinicio (coluna pulsos, em mL).
static void restaura(uint32_t pulsos) {
  volumeBaseM3 = (double)pulsos / 1e6;
}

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
