// Testes unitarios do fechamento dos lacos da leitura do CSV e da busca por amostra
// (sketch/leitura_csv.cpp), usados pelo envio do backlog e pela sincronizacao (RN07, RNF05).
// Verifica que a busca binaria e a busca linear de buscaAmostraCsv terminam com numero de voltas
// limitado, inclusive com erro de leitura, arquivo vazio, linha cortada e linhas corrompidas, e
// que a linha devolvida e a primeira com amostra >= alvo. O CSV de cada caso e montado com as
// mesmas funcoes que gravam no cartao.
// Como rodar: ver testes/rodar_testes.sh.

#include <stdint.h>
#include <stdio.h>
#include <string.h>

// formato.cpp e leitura_csv.cpp nao dependem de Arduino.h: entram inteiros neste executavel.
#include "formato.cpp"
#include "leitura_csv.cpp"
#include "unity.h"

static const char SENSOR[] = "AHT10";
// Cabecalho do CSV (armazenamento.cpp, que depende do cartao e nao entra aqui).
static const char CABECALHO[] =
  "amostra,boot_id,uptime_s,timestamp_coleta,hora_valida,device_id,sensor_id,"
  "tipo_medicao,valor,unidade,status,pulsos";

// ---------- CSV na memoria, com erros de leitura provocados ----------

static char csv[300000];
static uint32_t tamCsv;
static uint32_t offsets[3000];   // offset de cada linha de dados (amostra i + 1 em offsets[i])
static uint32_t nLinhas;

// Conta as voltas dos lacos da busca. Um laco sem fim faz o teste falhar aqui (a Unity sai do
// teste com longjmp), em vez de travar o job do CI.
static const uint32_t VOLTAS_LACO_SEM_FIM = 100000;
static uint32_t voltas;
static void contaVolta() {
  if (++voltas > VOLTAS_LACO_SEM_FIM) TEST_FAIL_MESSAGE("laco da busca sem fim");
}

class CsvMemoria : public ArquivoCsv, public FonteCsv {
 public:
  uint32_t pos = 0;
  // Erros provocados (desligados por padrao).
  bool posicionaFalha = false;      // posiciona() sempre falha (cartao fora)
  bool leByteFalha = false;         // leByte() sempre devolve -1
  bool leFalha = false;             // le() sempre devolve 0
  uint32_t erroNaLinha = 0xFFFFFFFF;   // linha() devolve LINHA_ERRO neste offset
  uint32_t chamadasLinha = 0;

  // ArquivoCsv e FonteCsv
  bool posiciona(uint32_t offset) override {
    if (posicionaFalha || offset > tamCsv) return false;
    pos = offset;
    return true;
  }
  int leByte() override {
    if (leByteFalha || pos >= tamCsv) return -1;
    return (uint8_t)csv[pos++];
  }
  // ArquivoCsv
  size_t le(uint8_t* destino, size_t n) override {
    if (leFalha) return 0;
    size_t k = 0;
    while (k < n && pos < tamCsv) destino[k++] = (uint8_t)csv[pos++];
    return k;
  }
  // FonteCsv
  uint32_t tamanho() const override { return tamCsv; }
  ResultadoLinha linha(uint32_t offset, char* buf, LinhaCsv& l, uint32_t* prox) override {
    chamadasLinha++;
    if (offset == erroNaLinha) return LINHA_ERRO;
    return leLinhaCsv(*this, tamCsv, offset, SENSOR, buf, l, prox);
  }
};

static void acrescenta(const char* texto) {
  size_t n = strlen(texto);
  TEST_ASSERT_TRUE(tamCsv + n < sizeof(csv));
  memcpy(csv + tamCsv, texto, n + 1);
  tamCsv += n;
}

static void acrescentaLinha(uint32_t amostra) {
  Ciclo c = {};
  c.amostra = amostra;
  c.uptimeS = amostra * 10;
  Medicao m = {"temperatura_ambiente", "C", 24.5f, 1, 0};
  char linha[TAM_LINHA_CSV + 1];
  TEST_ASSERT_TRUE(linhaCsvDaMedicao(linha, sizeof(linha), c, 3, SENSOR, false, m) > 0);
  TEST_ASSERT_TRUE(nLinhas < sizeof(offsets) / sizeof(offsets[0]));
  offsets[nLinhas++] = tamCsv;
  acrescenta(linha);
}

// Cabecalho e as amostras 1 a n.
static void montaCsv(uint32_t n) {
  acrescenta(CABECALHO);
  acrescenta("\r\n");   // o cabecalho e gravado com println
  for (uint32_t a = 1; a <= n; a++) acrescentaLinha(a);
}

// Primeira linha com amostra >= alvo, calculada sem busca (amostras 1 a nLinhas em ordem).
static uint32_t esperado(uint32_t alvo) {
  if (alvo <= 1) return offsets[0];
  if (alvo > nLinhas) return tamCsv;
  return offsets[alvo - 1];
}

// Voltas maximas aceitas: a busca binaria reduz o trecho a menos da metade mais algumas linhas a
// cada volta, e a linear percorre no maximo o trecho curto (2 x TAM_LINHA_CSV) e o que vem depois
// dele ate a linha procurada.
static uint32_t limiteVoltas(uint32_t tam) {
  uint32_t log2 = 0;
  while ((1u << log2) < tam && log2 < 31) log2++;
  return 3 * log2 + 2 * TAM_LINHA_CSV / 20 + 2;
}

void setUp(void) {
  csv[0] = 0;
  tamCsv = 0;
  nLinhas = 0;
  voltas = 0;
}
void tearDown(void) {}

// ---------- Busca correta ----------

static void test_busca_encontra_a_primeira_linha_com_amostra_maior_ou_igual(void) {
  montaCsv(2000);
  CsvMemoria f;
  const uint32_t alvos[] = {0, 1, 2, 3, 999, 1000, 1001, 1999, 2000, 2001, 50000};
  for (uint32_t alvo : alvos) {
    voltas = 0;
    TEST_ASSERT_EQUAL_UINT32(esperado(alvo), buscaAmostraCsv(f, alvo, contaVolta));
    TEST_ASSERT_TRUE(voltas <= limiteVoltas(tamCsv));
  }
}

static void test_arquivo_vazio_e_so_com_cabecalho(void) {
  CsvMemoria f;
  TEST_ASSERT_EQUAL_UINT32(0, buscaAmostraCsv(f, 10, contaVolta));
  TEST_ASSERT_EQUAL_UINT32(0, voltas);

  montaCsv(0);   // so o cabecalho: e linha invalida, pulada
  TEST_ASSERT_EQUAL_UINT32(tamCsv, buscaAmostraCsv(f, 1, contaVolta));
  TEST_ASSERT_TRUE(voltas <= 2);
}

static void test_ultima_linha_cortada_para_a_busca_nela(void) {
  montaCsv(500);
  uint32_t inicioCortada = tamCsv;
  acrescenta("501,3,5010,,0,esp32-banc");   // queda de energia no meio da escrita, sem '\n'
  CsvMemoria f;
  TEST_ASSERT_EQUAL_UINT32(inicioCortada, buscaAmostraCsv(f, 501, contaVolta));
  TEST_ASSERT_TRUE(voltas <= limiteVoltas(tamCsv));
  TEST_ASSERT_EQUAL_UINT32(offsets[249], buscaAmostraCsv(f, 250, nullptr));
}

static void test_linhas_corrompidas_e_longas_sao_puladas(void) {
  montaCsv(300);
  acrescenta("lixo,sem,formato\n");
  char longa[2 * TAM_LINHA_CSV + 2];
  memset(longa, 'x', sizeof(longa) - 2);
  longa[sizeof(longa) - 2] = '\n';
  longa[sizeof(longa) - 1] = 0;
  acrescenta(longa);   // maior que o buffer de leitura
  for (uint32_t a = 301; a <= 600; a++) acrescentaLinha(a);
  CsvMemoria f;
  TEST_ASSERT_EQUAL_UINT32(offsets[300], buscaAmostraCsv(f, 301, contaVolta));
  TEST_ASSERT_TRUE(voltas <= limiteVoltas(tamCsv));
  voltas = 0;
  TEST_ASSERT_EQUAL_UINT32(offsets[449], buscaAmostraCsv(f, 450, contaVolta));
  TEST_ASSERT_TRUE(voltas <= limiteVoltas(tamCsv));
}

// ---------- Erros de leitura ----------

static void test_cartao_fora_devolve_o_inicio_sem_ler_nada(void) {
  montaCsv(1000);
  CsvMemoria f;
  f.posicionaFalha = true;
  TEST_ASSERT_EQUAL_UINT32(0, buscaAmostraCsv(f, 700, contaVolta));
  TEST_ASSERT_EQUAL_UINT32(1, voltas);
}

static void test_erro_na_leitura_byte_a_byte_termina_e_acha_pela_busca_linear(void) {
  montaCsv(1000);
  CsvMemoria f;
  f.leByteFalha = true;   // a busca binaria nunca acha o inicio de linha: o trecho so encolhe
  TEST_ASSERT_EQUAL_UINT32(offsets[0], buscaAmostraCsv(f, 1, contaVolta));
  TEST_ASSERT_TRUE(voltas <= limiteVoltas(tamCsv));
}

static void test_erro_na_leitura_da_linha_termina_e_devolve_onde_parou(void) {
  montaCsv(1000);
  CsvMemoria f;
  f.leFalha = true;   // toda leitura de linha da LINHA_ERRO
  TEST_ASSERT_EQUAL_UINT32(0, buscaAmostraCsv(f, 700, contaVolta));
  TEST_ASSERT_TRUE(voltas <= limiteVoltas(tamCsv));

  CsvMemoria g;
  g.erroNaLinha = offsets[699];   // erro bem na linha procurada
  voltas = 0;
  TEST_ASSERT_EQUAL_UINT32(offsets[699], buscaAmostraCsv(g, 700, contaVolta));
  TEST_ASSERT_TRUE(voltas <= limiteVoltas(tamCsv));
}

static void test_arquivo_so_com_linhas_invalidas_termina(void) {
  for (int i = 0; i < 2000; i++) acrescenta("linha,corrompida,no,cartao\n");
  CsvMemoria f;
  TEST_ASSERT_EQUAL_UINT32(tamCsv, buscaAmostraCsv(f, 5, contaVolta));
  // A busca linear passa por cada linha uma vez: o numero de voltas fica limitado pelas linhas.
  TEST_ASSERT_TRUE(voltas <= 2000 + limiteVoltas(tamCsv));
}

// ---------- Leitura de uma linha ----------

static void test_leitura_de_linha_no_fim_cortada_e_longa(void) {
  acrescenta("abc\r\n");
  acrescenta("cortada");
  CsvMemoria f;
  char buf[TAM_LINHA_CSV + 1];
  uint32_t prox = 0;
  TEST_ASSERT_EQUAL(LINHA_OK, leLinhaBruta(f, tamCsv, 0, buf, &prox));
  TEST_ASSERT_EQUAL_STRING("abc", buf);
  TEST_ASSERT_EQUAL_UINT32(5, prox);
  TEST_ASSERT_EQUAL(LINHA_FIM, leLinhaBruta(f, tamCsv, prox, buf, &prox));     // sem '\n'
  TEST_ASSERT_EQUAL(LINHA_FIM, leLinhaBruta(f, tamCsv, tamCsv, buf, &prox));   // no fim

  setUp();
  char longa[TAM_LINHA_CSV + 40];
  memset(longa, 'y', sizeof(longa) - 2);
  longa[sizeof(longa) - 2] = '\n';
  longa[sizeof(longa) - 1] = 0;
  acrescenta(longa);
  acrescenta("ok\n");
  TEST_ASSERT_EQUAL(LINHA_INVALIDA, leLinhaBruta(f, tamCsv, 0, buf, &prox));
  TEST_ASSERT_EQUAL_UINT32(sizeof(longa) - 1, prox);
  TEST_ASSERT_EQUAL(LINHA_OK, leLinhaBruta(f, tamCsv, prox, buf, &prox));

  f.leByteFalha = true;   // erro no meio do pulo da linha longa
  TEST_ASSERT_EQUAL(LINHA_ERRO, leLinhaBruta(f, tamCsv, 0, buf, &prox));
}

int main(void) {
  UNITY_BEGIN();
  RUN_TEST(test_busca_encontra_a_primeira_linha_com_amostra_maior_ou_igual);
  RUN_TEST(test_arquivo_vazio_e_so_com_cabecalho);
  RUN_TEST(test_ultima_linha_cortada_para_a_busca_nela);
  RUN_TEST(test_linhas_corrompidas_e_longas_sao_puladas);
  RUN_TEST(test_cartao_fora_devolve_o_inicio_sem_ler_nada);
  RUN_TEST(test_erro_na_leitura_byte_a_byte_termina_e_acha_pela_busca_linear);
  RUN_TEST(test_erro_na_leitura_da_linha_termina_e_devolve_onde_parou);
  RUN_TEST(test_arquivo_so_com_linhas_invalidas_termina);
  RUN_TEST(test_leitura_de_linha_no_fim_cortada_e_longa);
  return UNITY_END();
}
