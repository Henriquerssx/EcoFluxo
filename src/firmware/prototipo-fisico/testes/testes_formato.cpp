// Testes unitarios de sketch/formato.cpp (linha do CSV e JSON de telemetria). Comparam o JSON
// com a referencia capturada do firmware anterior a E5
// (referencia/referencia_json.h, gerada por captura/capturar_json.sh), byte a byte, e conferem
// que a mesma leitura gera o mesmo payload pela RAM e pelo cartao (RF04, RF05, RF13).
// Como rodar: ver testes/rodar_testes.sh.

#include <stdint.h>
#include <stdio.h>
#include <string.h>

// formato.cpp nao depende de Arduino.h: entra inteiro neste executavel.
#include "formato.cpp"
#include "referencia/referencia_json.h"
#include "unity.h"

void setUp(void) {}
void tearDown(void) {}

static Ciclo cicloDe(const RefRam& k) {
  Ciclo c = {};
  c.amostra = k.amostra;
  c.uptimeS = k.uptimeS;
  snprintf(c.timestamp, sizeof(c.timestamp), "%s", k.timestamp);
  c.horaValida = k.horaValida;
  return c;
}

static Medicao medicaoDe(const RefRam& k) {
  Medicao m = {k.tipo, k.unidade, k.valor, k.casas, k.pulsos};
  return m;
}

// Grava a medicao como linha do CSV e le de volta, como o envio pelo cartao faz.
static void gravaELe(const RefRam& k, char* linha, size_t tamanho, LinhaCsv& l) {
  Ciclo c = cicloDe(k);
  Medicao m = medicaoDe(k);
  int n = linhaCsvDaMedicao(linha, tamanho, c, REF_BOOT_ATUAL, k.sensorId, k.falha, m);
  TEST_ASSERT_TRUE_MESSAGE(n > 0, k.nome);
  TEST_ASSERT_EQUAL_CHAR_MESSAGE('\n', linha[n - 1], k.nome);
  linha[n - 1] = 0;
  TEST_ASSERT_TRUE_MESSAGE(interpretaLinha(linha, k.sensorId, l), k.nome);
}

static void confereTexto(bool ok, bool okEsperado, const char* esperado, const char* obtido,
                         const char* nome) {
  TEST_ASSERT_TRUE_MESSAGE(ok == okEsperado, nome);
  if (ok) TEST_ASSERT_EQUAL_STRING_MESSAGE(esperado, obtido, nome);
}

// As constantes do formato continuam as da captura.
static void test_constantes_da_referencia(void) {
  TEST_ASSERT_EQUAL_STRING(REF_DEVICE_ID, DEVICE_ID);
  TEST_ASSERT_EQUAL_STRING(REF_STATUS_NORMAL, STATUS_NORMAL);
  TEST_ASSERT_EQUAL_STRING(REF_STATUS_FALHA, STATUS_FALHA);
}

// Publicacao pela RAM: o mesmo JSON do firmware anterior.
static void test_json_pela_ram_igual_a_referencia(void) {
  char json[REF_TAM_PAYLOAD];
  for (const RefRam& k : REF_RAM) {
    Ciclo c = cicloDe(k);
    Medicao m = medicaoDe(k);
    bool ok = jsonDaMedicao(json, sizeof(json), c, REF_BOOT_ATUAL, k.sensorId, k.falha, m);
    confereTexto(ok, k.okRam, k.jsonRam, json, k.nome);
  }
}

// Envio pelo cartao: a medicao gravada no CSV e lida de volta gera o JSON e o item do lote
// do firmware anterior.
static void test_json_pelo_cartao_igual_a_referencia(void) {
  char linha[TAM_LINHA_CSV + 1];
  char json[REF_TAM_PAYLOAD];
  for (const RefRam& k : REF_RAM) {
    LinhaCsv l;
    gravaELe(k, linha, sizeof(linha), l);
    TEST_ASSERT_EQUAL_STRING_MESSAGE(k.valorCsv, l.valor, k.nome);
    bool ok = jsonDaLinha(json, sizeof(json), k.sensorId, l, nullptr);
    confereTexto(ok, k.okCsv, k.jsonCsv, json, k.nome);
    int n = itemLoteDaLinha(json, sizeof(json), l, nullptr);
    TEST_ASSERT_EQUAL_INT_MESSAGE(k.nLote, n, k.nome);
    if (n > 0) TEST_ASSERT_EQUAL_STRING_MESSAGE(k.lote, json, k.nome);
  }
}

// A mesma leitura sai com o mesmo payload pela RAM e pelo cartao. Unica excecao conhecida: valor
// com mais de 15 caracteres, cortado no buffer do CSV (nenhum sensor atual chega perto).
static void test_mesma_leitura_mesmo_json_pela_ram_e_pelo_cartao(void) {
  char linha[TAM_LINHA_CSV + 1];
  char ram[REF_TAM_PAYLOAD];
  char cartao[REF_TAM_PAYLOAD];
  for (const RefRam& k : REF_RAM) {
    if (strcmp(k.nome, "enorme_corta_no_csv") == 0) continue;
    Ciclo c = cicloDe(k);
    Medicao m = medicaoDe(k);
    TEST_ASSERT_TRUE_MESSAGE(
        jsonDaMedicao(ram, sizeof(ram), c, REF_BOOT_ATUAL, k.sensorId, k.falha, m), k.nome);
    LinhaCsv l;
    gravaELe(k, linha, sizeof(linha), l);
    TEST_ASSERT_TRUE_MESSAGE(jsonDaLinha(cartao, sizeof(cartao), k.sensorId, l, nullptr), k.nome);
    TEST_ASSERT_EQUAL_STRING_MESSAGE(ram, cartao, k.nome);
  }
}

// Linhas do CSV (texto gravado, corrompido, de outro boot ou com hora recalculada).
// A hora recalculada so vale para linha deste boot sem hora (regra de telemetria.cpp).
static void test_linhas_do_csv_iguais_a_referencia(void) {
  char json[REF_TAM_PAYLOAD];
  for (const RefCsv& k : REF_CSV) {
    LinhaCsv l = {k.amostra, k.boot, k.uptimeS, k.pulsos, k.horaValida,
                  k.timestamp, k.tipo, k.valor, k.unidade, k.status};
    const char* hora = k.relogioValido && !k.horaValida && k.boot == REF_BOOT_ATUAL
                           ? REF_HORA_RECALCULADA : nullptr;
    bool ok = jsonDaLinha(json, sizeof(json), k.sensorId, l, hora);
    confereTexto(ok, k.okCsv, k.jsonCsv, json, k.nome);
    int n = itemLoteDaLinha(json, sizeof(json), l, hora);
    TEST_ASSERT_EQUAL_INT_MESSAGE(k.nLote, n, k.nome);
    if (n > 0) TEST_ASSERT_EQUAL_STRING_MESSAGE(k.lote, json, k.nome);
  }
}

static void test_cabecalho_do_lote_igual_a_referencia(void) {
  char json[REF_TAM_PAYLOAD];
  for (const RefCabecalhoLote& k : REF_CABECALHO_LOTE) {
    int n = cabecalhoLote(json, sizeof(json), k.sensorId);
    TEST_ASSERT_EQUAL_INT_MESSAGE(k.n, n, k.sensorId);
    TEST_ASSERT_EQUAL_STRING_MESSAGE(k.texto, json, k.sensorId);
  }
}

// Payload que nao cabe e recusado (truncado seria JSON invalido), no mesmo limite de antes.
static void test_limites_de_buffer_iguais_a_referencia(void) {
  const RefRam& k = REF_RAM[0];
  Ciclo c = cicloDe(k);
  Medicao m = medicaoDe(k);
  char linha[TAM_LINHA_CSV + 1];
  LinhaCsv l;
  gravaELe(k, linha, sizeof(linha), l);
  char json[REF_TAM_PAYLOAD];
  for (const RefLimite& r : REF_LIMITE) {
    int obtido;
    if (strcmp(r.funcao, "montaTelemetria") == 0) {
      obtido = jsonDaMedicao(json, r.tamanho, c, REF_BOOT_ATUAL, k.sensorId, k.falha, m);
    } else if (strcmp(r.funcao, "montaTelemetriaCsv") == 0) {
      obtido = jsonDaLinha(json, r.tamanho, k.sensorId, l, nullptr);
    } else if (strcmp(r.funcao, "montaLinhaLote") == 0) {
      obtido = itemLoteDaLinha(json, r.tamanho, l, nullptr);
    } else {
      obtido = cabecalhoLote(json, r.tamanho, k.sensorId);
    }
    TEST_ASSERT_EQUAL_INT_MESSAGE(r.resultado, obtido, r.funcao);
  }
}

// Linha do CSV na ordem do cabecalho (armazenamento.cpp): amostra, boot_id, uptime_s,
// timestamp_coleta, hora_valida, device_id, sensor_id, tipo_medicao, valor, unidade, status, pulsos.
static void test_linha_csv_na_ordem_do_cabecalho(void) {
  char linha[TAM_LINHA_CSV];
  Ciclo c = {125, 40, "2026-11-18T10:00:00-03:00", true};
  Medicao m = {"temperatura_ambiente", "C", 24.3f, 1, 0};
  int n = linhaCsvDaMedicao(linha, sizeof(linha), c, 7, "AHT10", false, m);
  TEST_ASSERT_EQUAL_STRING(
      "125,7,40,2026-11-18T10:00:00-03:00,1,esp32-bancada-01,AHT10,temperatura_ambiente,24.3,C,"
      "STATUS_NORMAL,0\n", linha);
  TEST_ASSERT_EQUAL_INT((int)strlen(linha), n);

  // Sem hora (RF13): timestamp_coleta vazio e hora_valida 0. Falha de leitura com a flag (RN08).
  Ciclo semHora = {1, 30, "", false};
  Medicao nan = {"vazao_instantanea", "L/min", NAN, 2, 338};
  linhaCsvDaMedicao(linha, sizeof(linha), semHora, 7, "YF-S201", true, nan);
  TEST_ASSERT_EQUAL_STRING(
      "1,7,30,,0,esp32-bancada-01,YF-S201,vazao_instantanea,nan,L/min,STATUS_SENSOR_FAULT,338\n",
      linha);
}

// Copia do provisorio (armazenamento.cpp, copiaLinhas): a linha lida e reescrita renumerada,
// com os demais campos como estavam.
static void test_copia_renumerada_preserva_os_campos(void) {
  char linha[TAM_LINHA_CSV + 1] =
      "3,1,30,,0,esp32-bancada-01,AHT10,temperatura_ambiente,24.3,C,STATUS_NORMAL,0";
  LinhaCsv l;
  TEST_ASSERT_TRUE(interpretaLinha(linha, "AHT10", l));
  l.amostra += 1000;
  l.boot += 4;
  char saida[TAM_LINHA_CSV];
  int n = escreveLinhaCsv(saida, sizeof(saida), "AHT10", l);
  TEST_ASSERT_EQUAL_STRING(
      "1003,5,30,,0,esp32-bancada-01,AHT10,temperatura_ambiente,24.3,C,STATUS_NORMAL,0\n", saida);
  TEST_ASSERT_EQUAL_INT((int)strlen(saida), n);
}

// Linha que nao cabe no buffer: nada e gravado (0), em vez de uma linha cortada no cartao.
static void test_linha_csv_que_nao_cabe_e_recusada(void) {
  char linha[32];
  Ciclo c = {125, 40, "2026-11-18T10:00:00-03:00", true};
  Medicao m = {"temperatura_ambiente", "C", 24.3f, 1, 0};
  TEST_ASSERT_EQUAL_INT(0, linhaCsvDaMedicao(linha, sizeof(linha), c, 7, "AHT10", false, m));
}

// Linhas corrompidas ou de outro dispositivo/sensor nao entram na restauracao nem no envio.
static void test_interpreta_recusa_linha_invalida(void) {
  static const char* const INVALIDAS[] = {
    "1,7,30,,0,outro-esp32,AHT10,temperatura_ambiente,24.3,C,STATUS_NORMAL,0",       // device
    "1,7,30,,0,esp32-bancada-01,MPU-6050,temperatura_ambiente,24.3,C,STATUS_NORMAL,0", // sensor
    "1,7,30,,0,esp32-bancada-01,AHT10,temperatura_ambiente,24.3,C,STATUS_NORMAL",      // 11 campos
    "1,7,30,,0,esp32-bancada-01,AHT10,temperatura_ambiente,24.3,C,STATUS_NORMAL,0,9",  // 13 campos
    "x,7,30,,0,esp32-bancada-01,AHT10,temperatura_ambiente,24.3,C,STATUS_NORMAL,0",    // amostra
    "12345678901,7,30,,0,esp32-bancada-01,AHT10,temperatura_ambiente,24.3,C,STATUS_NORMAL,0",
    ",7,30,,0,esp32-bancada-01,AHT10,temperatura_ambiente,24.3,C,STATUS_NORMAL,0",     // vazio
    "1,7,30,,2,esp32-bancada-01,AHT10,temperatura_ambiente,24.3,C,STATUS_NORMAL,0",    // hora_valida
    "1,7,30,,0,esp32-bancada-01,AHT10,temperatura_ambiente,24.3,C,OUTRO,0",            // status
    "1,7,30,,0,esp32-bancada-01,AHT10,temperatura_ambiente,,C,STATUS_NORMAL,0",        // valor vazio
    "1,7,30,,0,esp32-bancada-01,AHT10,temperatura_ambiente,2\"4,C,STATUS_NORMAL,0",    // aspas
    "1,7,30,2026-11-18T10:00:00-03:00X,1,esp32-bancada-01,AHT10,temperatura_ambiente,24.3,C,"
    "STATUS_NORMAL,0",                                                                  // timestamp
  };
  for (const char* invalida : INVALIDAS) {
    char linha[TAM_LINHA_CSV + 1];
    snprintf(linha, sizeof(linha), "%s", invalida);
    LinhaCsv l;
    TEST_ASSERT_FALSE_MESSAGE(interpretaLinha(linha, "AHT10", l), invalida);
  }
}

int main(void) {
  UNITY_BEGIN();
  RUN_TEST(test_constantes_da_referencia);
  RUN_TEST(test_json_pela_ram_igual_a_referencia);
  RUN_TEST(test_json_pelo_cartao_igual_a_referencia);
  RUN_TEST(test_mesma_leitura_mesmo_json_pela_ram_e_pelo_cartao);
  RUN_TEST(test_linhas_do_csv_iguais_a_referencia);
  RUN_TEST(test_cabecalho_do_lote_igual_a_referencia);
  RUN_TEST(test_limites_de_buffer_iguais_a_referencia);
  RUN_TEST(test_linha_csv_na_ordem_do_cabecalho);
  RUN_TEST(test_copia_renumerada_preserva_os_campos);
  RUN_TEST(test_linha_csv_que_nao_cabe_e_recusada);
  RUN_TEST(test_interpreta_recusa_linha_invalida);
  return UNITY_END();
}
