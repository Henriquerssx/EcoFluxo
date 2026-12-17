// Testes unitarios dos prazos do envio pelo cartao e da sincronizacao (sketch/prazos_envio.h),
// usados por envio.cpp (RF03, RF05, RN07): prazo do PUBACK da janela de envio, repeticao do pedido
// de sincronizacao e conferencia periodica em dia. Cada prazo e testado em marcos comuns, no
// limite de 2^31 ms (~24,86 dias) e atravessando a virada do millis() (2^32 ms, ~49,7 dias).
// Como rodar: ver testes/rodar_testes.sh.

#include <stdint.h>

#include "prazos_envio.h"
#include "unity.h"

void setUp(void) {}
void tearDown(void) {}

// Marcos (millis() no instante do evento) que pegam o inicio, o limite do sinal e a virada.
static const uint32_t MARCOS[] = {
  0u, 1000u, 0x7FFFFFFFu, 0x80000000u, 0xFFFFFFFFu, 0xFFFFFFFFu - 5000u,
};

// O prazo vence exatamente em marco + prazo (com a soma em uint32_t, que da a volta), nao antes,
// e continua vencido ate 2^31 ms depois (onde uma comparacao com sinal erraria).
typedef bool (*Vencido)(uint32_t agora, uint32_t marco);

static void confereVencimento(Vencido vencido, uint32_t prazo) {
  for (uint32_t marco : MARCOS) {
    TEST_ASSERT_FALSE(vencido(marco, marco));
    TEST_ASSERT_FALSE(vencido(marco + prazo - 1u, marco));
    TEST_ASSERT_TRUE(vencido(marco + prazo, marco));
    TEST_ASSERT_TRUE(vencido(marco + prazo + 1u, marco));
    TEST_ASSERT_TRUE(vencido(marco + 0x80000000u, marco));
    TEST_ASSERT_TRUE(vencido(marco + 0xFFFFFFFFu, marco));
  }
}

static bool puback(uint32_t agora, uint32_t marco) { return pubackVencido(agora, marco); }
static bool repete(uint32_t agora, uint32_t marco) {
  return publicarPedidoSync(false, true, agora, marco);
}
static bool confere(uint32_t agora, uint32_t marco) {
  return conferenciaPeriodicaVencida(agora, marco);
}

static void test_prazo_do_puback_na_virada(void) {
  confereVencimento(puback, ENVIO_PRAZO_PUBACK_MS);
}

static void test_repeticao_do_pedido_de_sincronizacao_na_virada(void) {
  confereVencimento(repete, SYNC_REPETE_MS);
}

static void test_conferencia_periodica_na_virada(void) {
  confereVencimento(confere, SYNC_PERIODICO_MS);
}

static void test_pedido_novo_sai_na_hora_e_sem_espera_nao_repete(void) {
  for (uint32_t marco : MARCOS) {
    // Pedido novo (sessao nova ou cartao montado): sai sem esperar prazo nenhum.
    TEST_ASSERT_TRUE(publicarPedidoSync(true, false, marco, marco));
    TEST_ASSERT_TRUE(publicarPedidoSync(true, true, marco, marco));
    // Sem pedido em curso, o tempo passado nao dispara repeticao.
    TEST_ASSERT_FALSE(publicarPedidoSync(false, false, marco + SYNC_REPETE_MS, marco));
    TEST_ASSERT_FALSE(publicarPedidoSync(false, false, marco + 0x80000000u, marco));
  }
}

static void test_publicacao_logo_antes_da_virada_vence_depois_dela(void) {
  // Mensagem publicada 5 s antes da virada: vence 10 s depois dela, com o millis() ja pequeno.
  uint32_t enviadoEm = 0xFFFFFFFFu - 4999u;
  uint32_t vence = ENVIO_PRAZO_PUBACK_MS - 5000u;
  TEST_ASSERT_FALSE(pubackVencido(vence - 1u, enviadoEm));
  TEST_ASSERT_TRUE(pubackVencido(vence, enviadoEm));
}

int main(void) {
  UNITY_BEGIN();
  RUN_TEST(test_prazo_do_puback_na_virada);
  RUN_TEST(test_repeticao_do_pedido_de_sincronizacao_na_virada);
  RUN_TEST(test_conferencia_periodica_na_virada);
  RUN_TEST(test_pedido_novo_sai_na_hora_e_sem_espera_nao_repete);
  RUN_TEST(test_publicacao_logo_antes_da_virada_vence_depois_dela);
  return UNITY_END();
}
