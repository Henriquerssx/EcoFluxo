// Testes unitarios de sketch/tempo.h (estrutura Espera), compilados e executados no PC.
// Cobrem a virada do millis() (uint32_t, ~49,7 dias) e o limite de 2^31 ms (~24,86 dias),
// onde uma comparacao com sinal (int32_t)(agora - prazo) erraria.
// Como rodar: ver testes/rodar_testes.sh.

#include <stdint.h>

#include "tempo.h"
#include "unity.h"

static const uint32_t INTERVALO = 1000;  // ms; mesmo valor de ESPERA_ERRO_SD_MS e TESTE_LAMPADAS_MS
static const uint32_t MEIO = 0x80000000u;      // 2^31
static const uint32_t MAXIMO = 0xFFFFFFFFu;    // 2^32 - 1

void setUp(void) {}
void tearDown(void) {}

// Sem nenhuma espera iniciada, nada e bloqueado.
static void test_sem_espera_sempre_liberada(void) {
  Espera e;
  TEST_ASSERT_FALSE(e.ativa);
  TEST_ASSERT_TRUE(e.liberada(0, INTERVALO));
  TEST_ASSERT_TRUE(e.liberada(MEIO, INTERVALO));
  TEST_ASSERT_TRUE(e.liberada(MAXIMO, INTERVALO));
}

// Bloqueia ate o ultimo milissegundo do intervalo e libera exatamente no fim.
static void test_bloqueia_ate_vencer(void) {
  Espera e;
  e.inicia(5000);
  TEST_ASSERT_TRUE(e.ativa);
  TEST_ASSERT_FALSE(e.liberada(5000, INTERVALO));
  TEST_ASSERT_FALSE(e.liberada(5999, INTERVALO));
  TEST_ASSERT_TRUE(e.liberada(6000, INTERVALO));
}

// Ao vencer, a espera e encerrada e nao volta a bloquear sozinha.
static void test_vencida_encerra_a_espera(void) {
  Espera e;
  e.inicia(5000);
  TEST_ASSERT_TRUE(e.liberada(6000, INTERVALO));
  TEST_ASSERT_FALSE(e.ativa);
  TEST_ASSERT_TRUE(e.liberada(6001, INTERVALO));
}

// Reiniciar a espera ainda ativa conta o intervalo a partir do novo instante.
static void test_reinicio_conta_do_novo_instante(void) {
  Espera e;
  e.inicia(1000);
  TEST_ASSERT_FALSE(e.liberada(1500, INTERVALO));
  e.inicia(1500);
  TEST_ASSERT_FALSE(e.liberada(2000, INTERVALO));
  TEST_ASSERT_FALSE(e.liberada(2499, INTERVALO));
  TEST_ASSERT_TRUE(e.liberada(2500, INTERVALO));
}

// Envio pelo cartao (envio.cpp): 2^31 ms depois do prazo, uma comparacao com sinal
// (int32_t)(agora - prazo) voltaria a bloquear. A Espera vencida continua liberada.
static void test_nao_volta_a_bloquear_depois_de_2_31_ms(void) {
  Espera e;
  e.inicia(0);
  TEST_ASSERT_TRUE(e.liberada(INTERVALO, INTERVALO));
  TEST_ASSERT_TRUE(e.liberada(INTERVALO + MEIO - 1, INTERVALO));
  TEST_ASSERT_TRUE(e.liberada(INTERVALO + MEIO, INTERVALO));
  TEST_ASSERT_TRUE(e.liberada(MAXIMO, INTERVALO));
}

// Espera iniciada em 2^31 - 1 e em 2^31: mesma conta dos dois lados do limite do int32_t.
static void test_inicio_em_2_31_menos_1(void) {
  Espera e;
  e.inicia(MEIO - 1);
  TEST_ASSERT_FALSE(e.liberada(MEIO, INTERVALO));
  TEST_ASSERT_FALSE(e.liberada(MEIO - 1 + INTERVALO - 1, INTERVALO));
  TEST_ASSERT_TRUE(e.liberada(MEIO - 1 + INTERVALO, INTERVALO));
}

static void test_inicio_em_2_31(void) {
  Espera e;
  e.inicia(MEIO);
  TEST_ASSERT_FALSE(e.liberada(MEIO + INTERVALO - 1, INTERVALO));
  TEST_ASSERT_TRUE(e.liberada(MEIO + INTERVALO, INTERVALO));
}

// Espera iniciada em 2^32 - 1: o intervalo atravessa a virada do millis() para 0.
static void test_inicio_em_2_32_menos_1_atravessa_a_virada(void) {
  Espera e;
  e.inicia(MAXIMO);
  TEST_ASSERT_FALSE(e.liberada(MAXIMO, INTERVALO));
  TEST_ASSERT_FALSE(e.liberada(0, INTERVALO));                 // 1 ms decorrido
  TEST_ASSERT_FALSE(e.liberada(INTERVALO - 2, INTERVALO));     // 999 ms decorridos
  TEST_ASSERT_TRUE(e.liberada(INTERVALO - 1, INTERVALO));      // 1000 ms decorridos
}

// Espera iniciada pouco antes da virada e liberada logo depois dela.
static void test_virada_para_0_no_meio_do_intervalo(void) {
  Espera e;
  e.inicia(MAXIMO - 499);                                       // 500 ms antes da virada
  TEST_ASSERT_FALSE(e.liberada(MAXIMO, INTERVALO));
  TEST_ASSERT_FALSE(e.liberada(0, INTERVALO));
  TEST_ASSERT_FALSE(e.liberada(499, INTERVALO));
  TEST_ASSERT_TRUE(e.liberada(500, INTERVALO));
}

// Teste de lampadas (saidas.cpp): iniciado no setup(), em millis() perto de 0, e consultado a
// cada volta do loop(). Na virada do millis() (~49,7 dias), nao pode acender os LEDs de novo.
static void test_lampadas_nao_reacendem_na_virada(void) {
  Espera lampadas;
  lampadas.inicia(200);                                         // setup() termina perto de 200 ms
  TEST_ASSERT_FALSE(lampadas.liberada(700, INTERVALO));         // LEDs acesos
  TEST_ASSERT_TRUE(lampadas.liberada(1200, INTERVALO));         // fim do teste de lampadas
  TEST_ASSERT_TRUE(lampadas.liberada(MAXIMO, INTERVALO));
  TEST_ASSERT_TRUE(lampadas.liberada(0, INTERVALO));            // depois da virada
  TEST_ASSERT_TRUE(lampadas.liberada(700, INTERVALO));          // agora < fim reacenderia aqui
}

int main(void) {
  UNITY_BEGIN();
  RUN_TEST(test_sem_espera_sempre_liberada);
  RUN_TEST(test_bloqueia_ate_vencer);
  RUN_TEST(test_vencida_encerra_a_espera);
  RUN_TEST(test_reinicio_conta_do_novo_instante);
  RUN_TEST(test_nao_volta_a_bloquear_depois_de_2_31_ms);
  RUN_TEST(test_inicio_em_2_31_menos_1);
  RUN_TEST(test_inicio_em_2_31);
  RUN_TEST(test_inicio_em_2_32_menos_1_atravessa_a_virada);
  RUN_TEST(test_virada_para_0_no_meio_do_intervalo);
  RUN_TEST(test_lampadas_nao_reacendem_na_virada);
  return UNITY_END();
}
