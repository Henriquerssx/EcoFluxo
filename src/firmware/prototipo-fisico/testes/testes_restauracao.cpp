// Testes unitarios da restauracao da contagem pelo fim do CSV (sketch/formato.cpp,
// ultimaLinhaDoTipo), usada por armazenamento.cpp depois de um reinicio (RN07, RF03).
// O CSV de cada caso e montado com as mesmas funcoes que gravam no cartao.
// Como rodar: ver testes/rodar_testes.sh.

#include <stdint.h>
#include <stdio.h>
#include <string.h>

// formato.cpp nao depende de Arduino.h: entra inteiro neste executavel.
#include "formato.cpp"
#include "unity.h"

// Sensor de energia: a ultima medicao do periodo e o tipoRestauro, e a coluna pulsos carrega a
// energia acumulada em decimos de Wh.
static const char SENSOR[] = "SCT-013+ZMPT101B";
static const char TIPO[] = "energia_acumulada";
static const uint32_t BOOT = 7;

static char csv[8192];
static size_t tamCsv;

void setUp(void) {
  csv[0] = 0;
  tamCsv = 0;
}
void tearDown(void) {}

static void acrescenta(const char* texto) {
  size_t n = strlen(texto);
  TEST_ASSERT_TRUE(tamCsv + n < sizeof(csv));
  memcpy(csv + tamCsv, texto, n + 1);
  tamCsv += n;
}

// Linha de um sensor, com ou sem hora (com hora, a linha fica ~26 bytes maior).
static void acrescentaLinha(const char* sensor, bool comHora, uint32_t amostra, const char* tipo,
                            const char* unidade, float valor, uint8_t casas, uint32_t pulsos) {
  Ciclo c = {};
  c.amostra = amostra;
  c.uptimeS = amostra * 10;
  if (comHora) {
    snprintf(c.timestamp, sizeof(c.timestamp), "%s", "2026-11-18T10:00:00-03:00");
    c.horaValida = true;
  }
  Medicao m = {tipo, unidade, valor, casas, pulsos};
  char linha[TAM_LINHA_CSV];
  TEST_ASSERT_TRUE(linhaCsvDaMedicao(linha, sizeof(linha), c, BOOT, sensor, false, m) > 0);
  acrescenta(linha);
}

static void acrescentaMedicao(uint32_t amostra, const char* tipo, const char* unidade, float valor,
                              uint8_t casas, uint32_t pulsos) {
  acrescentaLinha(SENSOR, false, amostra, tipo, unidade, valor, casas, pulsos);
}

// Um periodo do sensor de energia, na ordem gravada pelo firmware (tipoRestauro por ultimo).
static void acrescentaPeriodo(uint32_t amostra, uint32_t decWh) {
  acrescentaMedicao(amostra, "corrente_rms", "A", 1.25f, 2, 0);
  acrescentaMedicao(amostra, "tensao_rms", "V", 127.4f, 1, 0);
  acrescentaMedicao(amostra, "potencia_ativa", "W", 156.2f, 1, 0);
  acrescentaMedicao(amostra, TIPO, "Wh", decWh / 10.0f, 1, decWh);
}

// Cabecalho como o armazenamento.cpp grava (println: termina em \r\n).
static void acrescentaCabecalho(void) {
  acrescenta("amostra,boot_id,uptime_s,timestamp_coleta,hora_valida,device_id,sensor_id,"
             "tipo_medicao,valor,unidade,status,pulsos\r\n");
}

// Restaura como o armazenamento.cpp: so os ultimos TAM_CAUDA_CSV bytes do arquivo.
static bool restauraDo(const char* sensor, const char* tipo, LinhaCsv& l, char* linha) {
  size_t n = tamCsv > TAM_CAUDA_CSV ? TAM_CAUDA_CSV : tamCsv;
  return ultimaLinhaDoTipo(csv + tamCsv - n, n, n == tamCsv, sensor, tipo, linha, l);
}

static bool restaura(LinhaCsv& l, char* linha) { return restauraDo(SENSOR, TIPO, l, linha); }

static void confereRestaurada(uint32_t amostra, uint32_t decWh) {
  char linha[TAM_LINHA_CSV];
  LinhaCsv l;
  TEST_ASSERT_TRUE(restaura(l, linha));
  TEST_ASSERT_EQUAL_UINT32(amostra, l.amostra);
  TEST_ASSERT_EQUAL_UINT32(BOOT, l.boot);
  TEST_ASSERT_EQUAL_UINT32(decWh, l.pulsos);
  TEST_ASSERT_EQUAL_STRING(TIPO, l.tipo);
}

static void confereNadaRestaurado(void) {
  char linha[TAM_LINHA_CSV];
  LinhaCsv l;
  TEST_ASSERT_FALSE(restaura(l, linha));
}

// Caso normal: a ultima linha do tipoRestauro, do ultimo periodo gravado.
static void test_restaura_a_ultima_linha_valida(void) {
  acrescentaCabecalho();
  acrescentaPeriodo(1, 1000);
  acrescentaPeriodo(2, 1003);
  acrescentaPeriodo(3, 1007);
  confereRestaurada(3, 1007);
}

// Queda de energia durante a gravacao: a linha final sem '\n' e ignorada, mesmo que pareca
// completa ate o meio da coluna pulsos (12 de 1012).
static void test_ignora_linha_incompleta_no_fim(void) {
  acrescentaCabecalho();
  acrescentaPeriodo(1, 1000);
  acrescentaPeriodo(2, 1003);
  acrescenta("3,7,30,,0,esp32-bancada-01,SCT-013+ZMPT101B,energia_acumulada,101.2,Wh,STATUS_NORMAL,12");
  confereRestaurada(2, 1003);
}

// Periodo interrompido: as medicoes do periodo 3 foram gravadas, mas a do tipoRestauro foi cortada.
static void test_periodo_interrompido_volta_ao_periodo_anterior(void) {
  acrescentaCabecalho();
  acrescentaPeriodo(1, 1000);
  acrescentaPeriodo(2, 1003);
  acrescentaMedicao(3, "corrente_rms", "A", 1.25f, 2, 0);
  acrescentaMedicao(3, "tensao_rms", "V", 127.4f, 1, 0);
  acrescenta("3,7,30,,0,esp32-bancada-01,SCT-0");
  confereRestaurada(2, 1003);
}

// Linha completa, mas corrompida, no fim do arquivo: e pulada.
static void test_ignora_linha_corrompida_no_fim(void) {
  acrescentaCabecalho();
  acrescentaPeriodo(1, 1000);
  acrescentaPeriodo(2, 1003);
  acrescenta("3,7,30,,0,esp32-bancada-01,SCT-013+ZMPT101B,energia_acu\xFF\x01mulada,1,Wh,STATUS_NORMAL,9\n");
  acrescenta("lixo sem virgulas\n");
  acrescenta("x,7,30,,0,esp32-bancada-01,SCT-013+ZMPT101B,energia_acumulada,101.2,Wh,STATUS_NORMAL,1012\n");
  confereRestaurada(2, 1003);
}

// Linha do tipoRestauro de outro dispositivo ou com status desconhecido nao vale.
static void test_ignora_linha_de_outro_dispositivo(void) {
  acrescentaCabecalho();
  acrescentaPeriodo(1, 1000);
  acrescenta("2,7,20,,0,outro-esp32,SCT-013+ZMPT101B,energia_acumulada,999.9,Wh,STATUS_NORMAL,9999\n");
  acrescenta("2,7,20,,0,esp32-bancada-01,SCT-013+ZMPT101B,energia_acumulada,999.9,Wh,OUTRO,9999\n");
  confereRestaurada(1, 1000);
}

// Linha com TAM_LINHA_CSV caracteres ou mais no fim e pulada (nao cabe no buffer).
static void test_ignora_linha_longa_demais(void) {
  acrescentaCabecalho();
  acrescentaPeriodo(1, 1000);
  char longa[TAM_LINHA_CSV + 8];
  memset(longa, 'a', sizeof(longa) - 2);
  longa[sizeof(longa) - 2] = '\n';
  longa[sizeof(longa) - 1] = 0;
  acrescenta(longa);
  confereRestaurada(1, 1000);
}

// Boot novo que reiniciou logo depois da linha motivo_reinicio (antes das medicoes): a contagem
// volta ao ultimo periodo completo.
static void test_ignora_motivo_reinicio_de_boot_novo(void) {
  acrescentaCabecalho();
  acrescentaPeriodo(1, 1000);
  acrescentaPeriodo(2, 1003);
  acrescenta("3,8,0,,0,esp32-bancada-01,SCT-013+ZMPT101B,motivo_reinicio,4,cod,STATUS_NORMAL,0\n");
  confereRestaurada(2, 1003);
}

// Arquivo longo: so os ultimos TAM_CAUDA_CSV bytes sao lidos, e a cauda comeca no meio de uma
// linha. A ultima linha do tipoRestauro continua inteira dentro dela.
static void test_arquivo_maior_que_a_cauda(void) {
  acrescentaCabecalho();
  for (uint32_t a = 1; a <= 20; a++) acrescentaPeriodo(a, 1000 + a);
  TEST_ASSERT_TRUE(tamCsv > TAM_CAUDA_CSV);
  TEST_ASSERT_TRUE(csv[tamCsv - TAM_CAUDA_CSV - 1] != '\n');   // a cauda comeca no meio de uma linha
  confereRestaurada(20, 1020);
}

// Pior caso da cauda: ultrassom (5 linhas por periodo, com hora) e o periodo seguinte cortado por
// uma queda de energia antes do volume_acumulado. A linha do periodo anterior continua na cauda.
static void test_ultrassom_com_periodo_cortado_restaura_o_volume(void) {
  static const char US[] = "TUF-2000M";
  acrescentaCabecalho();
  for (uint32_t a = 120; a <= 126; a++) {
    acrescentaLinha(US, true, a, "vazao_instantanea", "m3/h", 1.2345f, 4, 0);
    acrescentaLinha(US, true, a, "velocidade_fluxo", "m/s", 0.5f, 3, 0);
    acrescentaLinha(US, true, a, "qualidade_sinal", "0-99", 80.0f, 0, 0);
    acrescentaLinha(US, true, a, "volume_periodo", "m3", 0.0005f, 6, 0);
    if (a < 126) acrescentaLinha(US, true, a, "volume_acumulado", "m3", 4294.967295f, 6, 4294967295u);
  }
  acrescenta("126,7,1260,2026-11-18T10:00:00-03:00,1,esp32-bancada-01,TUF-2000M,volume_acum");
  char linha[TAM_LINHA_CSV];
  LinhaCsv l;
  TEST_ASSERT_TRUE(restauraDo(US, "volume_acumulado", l, linha));
  TEST_ASSERT_EQUAL_UINT32(125, l.amostra);
  TEST_ASSERT_EQUAL_UINT32(4294967295u, l.pulsos);
}

// Cauda que comeca no meio da unica linha do tipoRestauro: cortada no inicio, "125,7,..." parece
// a linha valida "25,7,...". Ela e descartada, em vez de restaurar a amostra errada.
static void test_primeira_linha_da_cauda_cortada_e_descartada(void) {
  acrescentaCabecalho();
  acrescentaMedicao(125, TIPO, "Wh", 101.2f, 1, 1012);
  const char* corte = strstr(csv, "\n125,") + 2;   // cauda a partir de "25,7,..."
  size_t n = tamCsv - (size_t)(corte - csv);
  char linha[TAM_LINHA_CSV];
  LinhaCsv l;
  TEST_ASSERT_FALSE(ultimaLinhaDoTipo(corte, n, false, SENSOR, TIPO, linha, l));
  // A mesma linha, lida com o arquivo inteiro, e restaurada.
  TEST_ASSERT_TRUE(ultimaLinhaDoTipo(csv, tamCsv, true, SENSOR, TIPO, linha, l));
  TEST_ASSERT_EQUAL_UINT32(125, l.amostra);
}

// Linhas com \r\n (como o cabecalho gravado por println) tambem sao lidas.
static void test_aceita_fim_de_linha_crlf(void) {
  acrescentaCabecalho();
  acrescenta("1,7,10,,0,esp32-bancada-01,SCT-013+ZMPT101B,energia_acumulada,100.0,Wh,STATUS_NORMAL,1000\r\n");
  confereRestaurada(1, 1000);
}

// Sem nenhuma linha do tipoRestauro valida, nada e restaurado.
static void test_sem_linha_do_tipo_nada_e_restaurado(void) {
  confereNadaRestaurado();   // arquivo vazio
  acrescentaCabecalho();
  confereNadaRestaurado();   // so o cabecalho
  acrescentaMedicao(1, "corrente_rms", "A", 1.25f, 2, 0);
  acrescentaMedicao(1, "tensao_rms", "V", 127.4f, 1, 0);
  confereNadaRestaurado();   // so outros tipos
  acrescenta("2,7,20,,0,esp32-bancada-01,AHT10,energia_acumulada,1.0,Wh,STATUS_NORMAL,10\n");
  confereNadaRestaurado();   // outro sensor
}

int main(void) {
  UNITY_BEGIN();
  RUN_TEST(test_restaura_a_ultima_linha_valida);
  RUN_TEST(test_ignora_linha_incompleta_no_fim);
  RUN_TEST(test_periodo_interrompido_volta_ao_periodo_anterior);
  RUN_TEST(test_ignora_linha_corrompida_no_fim);
  RUN_TEST(test_ignora_linha_de_outro_dispositivo);
  RUN_TEST(test_ignora_linha_longa_demais);
  RUN_TEST(test_ignora_motivo_reinicio_de_boot_novo);
  RUN_TEST(test_arquivo_maior_que_a_cauda);
  RUN_TEST(test_ultrassom_com_periodo_cortado_restaura_o_volume);
  RUN_TEST(test_primeira_linha_da_cauda_cortada_e_descartada);
  RUN_TEST(test_aceita_fim_de_linha_crlf);
  RUN_TEST(test_sem_linha_do_tipo_nada_e_restaurado);
  return UNITY_END();
}
