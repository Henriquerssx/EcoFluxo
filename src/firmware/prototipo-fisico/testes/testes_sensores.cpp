// Testes unitarios das falhas de leitura de cada sensor (sketch/calculo_*.cpp e sketch/modbus.cpp),
// sem o ESP32 (RF06, RN08, RNF05). Para cada sensor: os limites de plausibilidade, a leitura
// marcada com STATUS_SENSOR_FAULT (Leitura::falha), o valor com falha fora do total acumulado e a
// volta ao normal quando a leitura volta a faixa. As janelas sao montadas como as tarefas e as
// interrupcoes dos sensores as montam no firmware.
// Como rodar: ver testes/rodar_testes.sh.

#include <math.h>
#include <stdint.h>
#include <stdio.h>
#include <string.h>

// Os calculos dos sensores nao dependem de Arduino.h: entram inteiros neste executavel.
#include "calculo_agua.cpp"
#include "calculo_ambiente.cpp"
#include "calculo_energia.cpp"
#include "calculo_presenca.cpp"
#include "calculo_ultrassom.cpp"
#include "calculo_vazamento.cpp"
#include "calculo_vibracao.cpp"
#include "modbus.cpp"
#include "unity.h"

void setUp(void) {}
void tearDown(void) {}

static const uint32_t JANELA_MS = 10000;   // periodo de registro (RP10)

static Leitura fecha(const CalculoAgua& c) {
  Leitura r = {};
  c.fecha(r);
  return r;
}

// ---------- Agua (YF-S201) ----------

// Pulsos de uma janela de 10 s com a vazao pedida (F = 7,5 x Q).
static uint32_t pulsosDaVazao(float lmin) {
  return (uint32_t)lroundf(lmin * CalculoAgua::PULSOS_POR_SEG_POR_LMIN * (JANELA_MS / 1000.0f));
}

static void test_agua_acima_da_faixa_fica_fora_do_total_e_volta_ao_normal(void) {
  CalculoAgua c;
  uint32_t contador = 0;

  contador += pulsosDaVazao(10.0f);   // 750 pulsos
  c.captura(contador, JANELA_MS, false);
  Leitura r = fecha(c);
  TEST_ASSERT_FALSE(r.falha);
  TEST_ASSERT_FALSE(c.falhaAtiva(0));
  TEST_ASSERT_EQUAL_UINT32(750, r.med[2].pulsos);

  contador += pulsosDaVazao(31.0f);   // acima de 30 L/min: fisicamente impossivel
  c.captura(contador, JANELA_MS, false);
  r = fecha(c);
  TEST_ASSERT_TRUE(r.falha);
  TEST_ASSERT_TRUE(c.falhaAtiva(0));
  TEST_ASSERT_EQUAL_UINT32(750, r.med[2].pulsos);   // total sem os pulsos da falha
  TEST_ASSERT_EQUAL_STRING("SEM LEITURA", r.tela[1][1]);

  contador += pulsosDaVazao(10.0f);
  c.captura(contador, JANELA_MS, false);
  r = fecha(c);
  TEST_ASSERT_FALSE(r.falha);
  TEST_ASSERT_FALSE(c.falhaAtiva(0));
  TEST_ASSERT_EQUAL_UINT32(1500, r.med[2].pulsos);
  TEST_ASSERT_FLOAT_WITHIN(0.001f, 10.0f, r.med[0].valor);
}

static void test_agua_limite_de_30_lmin_ainda_e_valido(void) {
  CalculoAgua c;
  c.captura(pulsosDaVazao(30.0f), JANELA_MS, false);
  TEST_ASSERT_FALSE(fecha(c).falha);
}

static void test_agua_janela_atrasada_marca_falha_sem_acender_a_falha_do_sensor(void) {
  CalculoAgua c;
  c.captura(pulsosDaVazao(5.0f), JANELA_MS, true);
  Leitura r = fecha(c);
  TEST_ASSERT_TRUE(r.falha);
  TEST_ASSERT_FALSE(c.falhaAtiva(0));   // a janela atrasada tem LEDs proprios (saidas.cpp)
  TEST_ASSERT_EQUAL_UINT32(0, r.med[2].pulsos);
}

static void test_agua_abaixo_de_1_lmin_so_avisa_e_soma_no_total(void) {
  CalculoAgua c;
  c.captura(5, JANELA_MS, false);   // 0,07 L/min: vazamento pequeno
  Leitura r = fecha(c);
  TEST_ASSERT_TRUE(c.abaixoFaixa());
  TEST_ASSERT_FALSE(r.falha);
  TEST_ASSERT_EQUAL_UINT32(5, r.med[2].pulsos);
  c.captura(5, JANELA_MS, false);   // sem pulsos: sem aviso
  TEST_ASSERT_FALSE(c.abaixoFaixa());
}

static void test_agua_estouro_do_contador_de_pulsos(void) {
  CalculoAgua c;
  c.captura(0xFFFFFF00u, JANELA_MS, false);   // primeira janela: salto enorme, falha
  TEST_ASSERT_TRUE(fecha(c).falha);
  c.captura(0x00000100u, JANELA_MS, false);   // 0x200 pulsos atravessando o zero
  Leitura r = fecha(c);
  TEST_ASSERT_FALSE(r.falha);
  TEST_ASSERT_EQUAL_UINT32(0x200, r.med[0].pulsos);
  TEST_ASSERT_EQUAL_UINT32(0x200, r.med[2].pulsos);
}

static void test_agua_restauracao_soma_a_base_do_cartao(void) {
  CalculoAgua c;
  c.restaura(10000);
  c.captura(450, JANELA_MS, false);
  Leitura r = fecha(c);
  TEST_ASSERT_EQUAL_UINT32(10450, r.med[2].pulsos);
  TEST_ASSERT_FLOAT_WITHIN(0.0005f, 10450 / 450.0f, r.med[2].valor);
  TEST_ASSERT_EQUAL_STRING("volume_acumulado", r.med[r.n - 1].tipo);   // ultima: tipoRestauro
}

// ---------- Vazamento ----------

static Leitura fechaVazamento(const CalculoVazamento& c) {
  Leitura r = {};
  c.fecha(r);
  return r;
}

static void test_vazamento_histerese_entre_seco_e_molhado(void) {
  CalculoVazamento c;
  c.captura(true, 100, 95, 105, false);
  TEST_ASSERT_FALSE(c.molhado());
  c.captura(true, 600, 590, 610, false);
  TEST_ASSERT_TRUE(c.molhado());
  c.captura(true, 400, 390, 410, false);   // entre os limiares: continua molhado
  TEST_ASSERT_TRUE(c.molhado());
  c.captura(true, 250, 240, 260, false);
  TEST_ASSERT_FALSE(c.molhado());
  TEST_ASSERT_FALSE(fechaVazamento(c).falha);
}

static void test_vazamento_sinal_instavel_e_falha_e_mantem_o_estado(void) {
  CalculoVazamento c;
  c.captura(true, 600, 590, 610, false);
  TEST_ASSERT_TRUE(c.molhado());
  // Pino flutuando: variacao de 400 mV entre as leituras, media abaixo do limiar de seco.
  c.captura(true, 200, 50, 450, false);
  Leitura r = fechaVazamento(c);
  TEST_ASSERT_TRUE(r.falha);
  TEST_ASSERT_TRUE(c.falhaAtiva(0));
  TEST_ASSERT_TRUE(c.molhado());   // o estado nao muda com a leitura em falha
  TEST_ASSERT_EQUAL_STRING("FALHA SENSOR", r.tela[0][1]);
  // Volta ao normal: sinal estavel.
  c.captura(true, 200, 190, 210, false);
  r = fechaVazamento(c);
  TEST_ASSERT_FALSE(r.falha);
  TEST_ASSERT_FALSE(c.falhaAtiva(0));
  TEST_ASSERT_FALSE(c.molhado());
}

static void test_vazamento_limites_do_sinal_e_do_adc(void) {
  CalculoVazamento c;
  c.captura(true, 3000, 2990, 3000, false);   // no maximo: valido
  TEST_ASSERT_FALSE(c.falhaAtiva(0));
  c.captura(true, 3001, 2995, 3005, false);   // acima: curto com a alimentacao
  TEST_ASSERT_TRUE(c.falhaAtiva(0));
  c.captura(true, 1000, 900, 1200, false);    // variacao de 300 mV: no limite, valido
  TEST_ASSERT_FALSE(c.falhaAtiva(0));
  c.captura(false, 0, 0xFFFF, 0, false);      // ADC ocupado alem do prazo
  Leitura r = fechaVazamento(c);
  TEST_ASSERT_TRUE(r.falha);
  TEST_ASSERT_TRUE(c.falhaAtiva(0));
  TEST_ASSERT_EQUAL_UINT16(1000, c.sinalMv());   // fica o ultimo sinal lido
}

static void test_vazamento_janela_atrasada_so_marca_o_periodo(void) {
  CalculoVazamento c;
  c.captura(true, 600, 590, 610, true);
  Leitura r = fechaVazamento(c);
  TEST_ASSERT_TRUE(r.falha);
  TEST_ASSERT_FALSE(c.falhaAtiva(0));
  TEST_ASSERT_FALSE(c.molhado());   // periodo em falha nao muda o estado
  TEST_ASSERT_EQUAL_STRING("SEM LEITURA", r.tela[0][1]);
}

// ---------- Ambiente (AHT10) ----------

static Leitura fechaAmbiente(const CalculoAmbiente& c) {
  Leitura r = {};
  c.fecha(r);
  return r;
}

static void test_ambiente_fora_da_faixa_grava_o_ultimo_valor_valido_com_falha(void) {
  CalculoAmbiente c;
  c.captura(true, 24.3f, 55.0f, false);
  Leitura r = fechaAmbiente(c);
  TEST_ASSERT_FALSE(r.falha);
  TEST_ASSERT_FLOAT_WITHIN(0.001f, 24.3f, r.med[1].valor);

  c.captura(true, 90.0f, 55.0f, false);   // acima de 85 C
  r = fechaAmbiente(c);
  TEST_ASSERT_TRUE(r.falha);
  TEST_ASSERT_TRUE(c.falhaAtiva(0));
  TEST_ASSERT_FLOAT_WITHIN(0.001f, 24.3f, r.med[1].valor);   // ultimo valor valido (RN08)
  TEST_ASSERT_EQUAL_STRING("SEM LEITURA", r.tela[0][1]);

  c.captura(true, 25.0f, 50.0f, false);
  r = fechaAmbiente(c);
  TEST_ASSERT_FALSE(r.falha);
  TEST_ASSERT_FALSE(c.falhaAtiva(0));
  TEST_ASSERT_FLOAT_WITHIN(0.001f, 25.0f, r.med[1].valor);
}

static void test_ambiente_limites_da_faixa_e_leituras_invalidas(void) {
  CalculoAmbiente c;
  c.captura(true, -40.0f, 0.0f, false);
  TEST_ASSERT_FALSE(c.falhaAtiva(0));
  c.captura(true, 85.0f, 100.0f, false);
  TEST_ASSERT_FALSE(c.falhaAtiva(0));
  c.captura(true, -40.1f, 50.0f, false);
  TEST_ASSERT_TRUE(c.falhaAtiva(0));
  c.captura(true, 20.0f, 100.5f, false);
  TEST_ASSERT_TRUE(c.falhaAtiva(0));
  c.captura(true, NAN, 50.0f, false);
  TEST_ASSERT_TRUE(c.falhaAtiva(0));
  c.captura(false, 20.0f, 50.0f, false);   // sem resposta no I2C
  TEST_ASSERT_TRUE(c.falhaAtiva(0));
  TEST_ASSERT_TRUE(fechaAmbiente(c).falha);
}

// ---------- Presenca (VL53L0X) ----------

static void test_presenca_detector_conta_na_chegada_com_confirmacao_e_histerese(void) {
  DetectorPassagem d;
  uint16_t contagem = 0;
  const uint16_t seq[] = {2000, 2000, 500, 2000, 500, 500, 500, 1050, 1050, 500, 2000, 8190, 500, 500};
  // 500 isolado nao conta; 500,500 conta (1); 1050 fica na histerese (nao libera o feixe);
  // 2000 e 8190 (sem alvo) liberam; 500,500 conta de novo (2).
  for (uint16_t mm : seq) contagem += d.distancia(mm) ? 1 : 0;
  TEST_ASSERT_EQUAL_UINT16(2, contagem);
  d.reinicia();
  TEST_ASSERT_FALSE(d.distancia(500));
  TEST_ASSERT_TRUE(d.distancia(500));
}

static void test_presenca_falhas_da_janela_e_volta_ao_normal(void) {
  CalculoPresenca c;
  JanelaPresenca j;
  j.passagens = 3;
  j.leituras = 200;
  c.captura(j, true, 1500, false);
  Leitura r = {};
  c.fecha(r);
  TEST_ASSERT_FALSE(r.falha);
  TEST_ASSERT_EQUAL_FLOAT(3.0f, r.med[0].valor);
  TEST_ASSERT_EQUAL_STRING("Distancia 1500mm", r.tela[0][1]);

  JanelaPresenca semLeitura;   // nenhuma leitura na janela: passagens podem ter sido perdidas
  c.captura(semLeitura, true, 1500, false);
  TEST_ASSERT_TRUE(c.falhaAtiva(0));

  JanelaPresenca comErro = j;
  comErro.erro = true;
  c.captura(comErro, true, 1500, false);
  r = {};
  c.fecha(r);
  TEST_ASSERT_TRUE(r.falha);
  TEST_ASSERT_EQUAL_FLOAT(3.0f, r.med[0].valor);   // passagens ate o erro, com a flag
  TEST_ASSERT_EQUAL_STRING("Passagens --", r.tela[0][0]);
  TEST_ASSERT_EQUAL_STRING("Distancia --", r.tela[0][1]);

  c.captura(j, false, 1500, false);   // sensor desconectado
  TEST_ASSERT_TRUE(c.falhaAtiva(0));

  c.captura(j, true, 8190, false);    // de volta, sem alvo no alcance
  r = {};
  c.fecha(r);
  TEST_ASSERT_FALSE(r.falha);
  TEST_ASSERT_FALSE(c.falhaAtiva(0));
  TEST_ASSERT_EQUAL_STRING("Distancia --", r.tela[0][1]);
}

// ---------- Energia (SCT-013 e ZMPT101B) ----------

// Rajada com corrente e tensao alternando em fase em torno do bias (variancia = amplitude^2).
static RajadaEnergia rajada(uint16_t biasI, uint16_t ampI, uint16_t biasV, uint16_t ampV) {
  RajadaEnergia r;
  for (int k = 0; k < 100; k++) {
    bool alto = k % 2 == 0;
    r.soma(alto ? biasI + ampI : biasI - ampI, alto ? biasV + ampV : biasV - ampV);
  }
  return r;
}

static JanelaEnergia janelaEnergia(uint16_t biasI, uint16_t ampI, uint16_t biasV, uint16_t ampV) {
  JanelaEnergia j;
  for (int k = 0; k < 10; k++) {
    j.acrescenta(CalculoEnergia::resumeRajada(rajada(biasI, ampI, biasV, ampV)));
  }
  return j;
}

static Leitura fechaEnergia(const CalculoEnergia& c) {
  Leitura r = {};
  c.fecha(r);
  return r;
}

static void test_energia_resumo_da_rajada_e_faixas_do_adc(void) {
  ResumoRajada s = CalculoEnergia::resumeRajada(rajada(1340, 100, 1000, 100));
  TEST_ASSERT_FLOAT_WITHIN(0.01, 1340.0, s.mediaI);
  TEST_ASSERT_FLOAT_WITHIN(0.01, 10000.0, s.varI);
  TEST_ASSERT_FLOAT_WITHIN(0.01, 10000.0, s.cov);
  TEST_ASSERT_FALSE(s.foraI);
  TEST_ASSERT_FALSE(s.foraV);
  TEST_ASSERT_TRUE(CalculoEnergia::resumeRajada(rajada(900, 100, 1000, 100)).foraI);    // bias fora
  TEST_ASSERT_TRUE(CalculoEnergia::resumeRajada(rajada(1340, 1200, 1000, 100)).foraI);  // acima de 2450 mV
  TEST_ASSERT_TRUE(CalculoEnergia::resumeRajada(rajada(1340, 100, 650, 100)).foraV);    // DC da tensao fora
  TEST_ASSERT_TRUE(CalculoEnergia::resumeRajada(rajada(1340, 100, 1000, 900)).foraV);   // abaixo de 150 mV
}

static void test_energia_sinal_fora_da_faixa_fica_fora_do_total_e_volta_ao_normal(void) {
  // Janela longa (500 s): 72 W somam 10 Wh por janela. O total em decimos de Wh e truncado, por
  // isso a comparacao admite 1 decimo de diferenca.
  const uint32_t LONGA_MS = 500000;
  CalculoEnergia c;
  c.captura(janelaEnergia(1340, 100, 1000, 100), LONGA_MS, false);
  Leitura r = fechaEnergia(c);
  TEST_ASSERT_FALSE(r.falha);
  TEST_ASSERT_FLOAT_WITHIN(0.001f, 3.0f, r.med[0].valor);    // 100 mV RMS x 30 A/V
  TEST_ASSERT_FLOAT_WITHIN(0.01f, 24.0f, r.med[1].valor);    // 100 mV RMS x 240 V/V
  TEST_ASSERT_FLOAT_WITHIN(0.01f, 72.0f, r.med[2].valor);    // 3 A x 24 V em fase
  uint32_t antes = r.med[3].pulsos;
  TEST_ASSERT_UINT32_WITHIN(1, 100, antes);                  // 10,0 Wh

  c.captura(janelaEnergia(900, 100, 1000, 100), LONGA_MS, false);   // bias da corrente fora
  r = fechaEnergia(c);
  TEST_ASSERT_TRUE(r.falha);
  TEST_ASSERT_TRUE(c.falhaAtiva(1));
  TEST_ASSERT_FALSE(c.falhaAtiva(0));
  TEST_ASSERT_EQUAL_UINT32(antes, r.med[3].pulsos);          // energia da falha fora do total
  TEST_ASSERT_EQUAL_STRING("FALHA CORRENTE", r.tela[1][1]);

  c.captura(janelaEnergia(1340, 100, 1000, 100), LONGA_MS, false);
  r = fechaEnergia(c);
  TEST_ASSERT_FALSE(r.falha);
  TEST_ASSERT_FALSE(c.falhaAtiva(1));
  TEST_ASSERT_UINT32_WITHIN(1, 200, r.med[3].pulsos);        // so as duas janelas validas
}

static void test_energia_acima_da_capacidade_e_sem_rajada(void) {
  CalculoEnergia c;
  // 1001 mV RMS x 30 A/V = 30,03 A: acima dos 30 A do SCT-013, com o sinal dentro do ADC.
  c.captura(janelaEnergia(1340, 1001, 1000, 100), JANELA_MS, false);
  Leitura r = fechaEnergia(c);
  TEST_ASSERT_TRUE(r.falha);
  TEST_ASSERT_TRUE(c.falhaAtiva(0));
  TEST_ASSERT_FALSE(c.falhaAtiva(1));
  TEST_ASSERT_EQUAL_UINT32(0, r.med[3].pulsos);

  JanelaEnergia vazia;   // ADC ocupado a janela inteira: nenhuma rajada
  c.captura(vazia, JANELA_MS, false);
  r = fechaEnergia(c);
  TEST_ASSERT_TRUE(r.falha);
  TEST_ASSERT_TRUE(c.falhaAtiva(1));
  TEST_ASSERT_EQUAL_STRING("FALHA TENS+CORR", r.tela[1][1]);
  TEST_ASSERT_EQUAL_STRING("Pico --", r.tela[3][1]);
}

static void test_energia_restauracao_e_potencia_negativa(void) {
  CalculoEnergia c;
  c.restaura(1000);   // 100,0 Wh antes do reinicio
  // Tensao em oposicao de fase: potencia negativa nao desconta energia.
  JanelaEnergia j;
  for (int k = 0; k < 10; k++) {
    RajadaEnergia ra;
    for (int n = 0; n < 100; n++) {
      bool alto = n % 2 == 0;
      ra.soma(alto ? 1440 : 1240, alto ? 900 : 1100);
    }
    j.acrescenta(CalculoEnergia::resumeRajada(ra));
  }
  c.captura(j, JANELA_MS, false);
  Leitura r = fechaEnergia(c);
  TEST_ASSERT_FALSE(r.falha);
  TEST_ASSERT_TRUE(r.med[2].valor < 0.0f);
  TEST_ASSERT_EQUAL_UINT32(1000, r.med[3].pulsos);
  TEST_ASSERT_EQUAL_STRING("energia_acumulada", r.med[r.n - 1].tipo);
}

// ---------- Vibracao (MPU-6050) ----------

// Janela de 10 s a 500 amostras/s: cada eixo alterna +amp e -amp em torno do valor medio (LSB).
static JanelaVibracao janelaVibracao(int16_t mediaZ, int16_t amp, uint32_t amostras = 5000,
                                     uint32_t saturadasX = 0) {
  JanelaVibracao j;
  uint8_t bloco[126];
  uint32_t feitas = 0;
  while (feitas < amostras) {
    AmostrasVibracao v;
    uint8_t tam = 0;
    for (; tam + 6u <= sizeof(bloco) && feitas < amostras; tam += 6, feitas++) {
      int16_t d = (feitas % 2) ? amp : (int16_t)-amp;
      int16_t eixo[3] = {d, d, (int16_t)(mediaZ + d)};
      if (feitas < saturadasX) eixo[0] = INT16_MAX;
      for (int e = 0; e < 3; e++) {
        bloco[tam + 2 * e] = (uint8_t)((uint16_t)eixo[e] >> 8);
        bloco[tam + 2 * e + 1] = (uint8_t)eixo[e];
      }
    }
    v.somaBloco(bloco, tam);
    j.acrescenta(v, 0);
  }
  return j;
}

static Leitura fechaVibracao(const CalculoVibracao& c) {
  Leitura r = {};
  c.fecha(r);
  return r;
}

static void test_vibracao_soma_do_bloco_da_fifo(void) {
  const uint8_t bloco[12] = {0x7F, 0xFF, 0x00, 0x01, 0x08, 0x00,    // X saturado, Y 1, Z 2048
                             0x80, 0x00, 0xFF, 0xFF, 0x08, 0x00};   // X saturado, Y -1, Z 2048
  AmostrasVibracao v;
  v.somaBloco(bloco, sizeof(bloco));
  TEST_ASSERT_EQUAL_UINT32(2, v.n);
  TEST_ASSERT_EQUAL_UINT32(2, v.saturadas);
  TEST_ASSERT_EQUAL_INT64(-1, v.soma[0]);
  TEST_ASSERT_EQUAL_INT64(0, v.soma[1]);
  TEST_ASSERT_EQUAL_INT64(4096, v.soma[2]);
  TEST_ASSERT_EQUAL_INT64(2, v.somaQuad[1]);
}

static void test_vibracao_normal_e_gravidade_fora_da_faixa(void) {
  CalculoVibracao c;
  c.captura(janelaVibracao(2048, 20), true, 0, JANELA_MS, false);   // parado: 1 g no eixo Z
  Leitura r = fechaVibracao(c);
  TEST_ASSERT_FALSE(r.falha);
  TEST_ASSERT_EQUAL_UINT16(0, c.causasAtivas());
  TEST_ASSERT_FLOAT_WITHIN(0.0001f, 20.0f / 2048.0f, r.med[0].valor);
  TEST_ASSERT_EQUAL_STRING("NORMAL       3/3", r.tela[2][1]);

  // Placa girando na agitacao: vetor medio de 0,73 g, abaixo de 0,8 g.
  c.captura(janelaVibracao(1500, 20), true, 0, JANELA_MS, false);
  r = fechaVibracao(c);
  TEST_ASSERT_TRUE(r.falha);
  TEST_ASSERT_TRUE(c.causasAtivas() & CAUSA_GRAVIDADE);
  TEST_ASSERT_TRUE(c.falhaAtiva(2));
  TEST_ASSERT_FALSE(c.falhaAtiva(0));
  TEST_ASSERT_EQUAL_STRING("IMPLAUSIVEL  3/3", r.tela[2][1]);
  TEST_ASSERT_EQUAL_STRING("SEM LEITURA", r.tela[0][1]);

  c.captura(janelaVibracao(2048, 20), true, 0, JANELA_MS, false);
  r = fechaVibracao(c);
  TEST_ASSERT_FALSE(r.falha);
  TEST_ASSERT_FALSE(c.falhaAtiva(2));
}

static void test_vibracao_saturacao_a_partir_de_5_amostras(void) {
  CalculoVibracao c;
  c.captura(janelaVibracao(2048, 20, 5000, 4), true, 0, JANELA_MS, false);   // batida isolada
  TEST_ASSERT_FALSE(c.falhaAtiva(1));
  c.captura(janelaVibracao(2048, 20, 5000, 5), true, 0, JANELA_MS, false);
  TEST_ASSERT_TRUE(c.falhaAtiva(1));
  Leitura r = fechaVibracao(c);
  TEST_ASSERT_TRUE(r.falha);
  TEST_ASSERT_EQUAL_STRING("SATURADO     3/3", r.tela[2][1]);
}

static void test_vibracao_poucas_amostras_congelado_e_sem_conexao(void) {
  CalculoVibracao c;
  c.captura(janelaVibracao(2048, 20, 3999), true, 0, JANELA_MS, false);   // < 80% de 5000
  TEST_ASSERT_TRUE(c.causasAtivas() & CAUSA_POUCAS);
  TEST_ASSERT_TRUE(c.falhaAtiva(0));
  c.captura(janelaVibracao(2048, 20, 4000), true, 0, JANELA_MS, false);
  TEST_ASSERT_FALSE(c.falhaAtiva(0));

  c.captura(janelaVibracao(2048, 0), true, 0, JANELA_MS, false);   // sem ruido nenhum
  TEST_ASSERT_TRUE(c.causasAtivas() & CAUSA_CONGELADO);
  TEST_ASSERT_TRUE(c.falhaAtiva(2));

  JanelaVibracao vazia;
  c.captura(vazia, false, CAUSA_CHIP, JANELA_MS, false);
  TEST_ASSERT_EQUAL_UINT16(CAUSA_CHIP, c.causasAtivas());
  TEST_ASSERT_TRUE(c.falhaAtiva(0));
  Leitura r = fechaVibracao(c);
  TEST_ASSERT_TRUE(r.falha);
  TEST_ASSERT_EQUAL_STRING("FALHA I2C    3/3", r.tela[2][1]);
}

static void test_vibracao_causas_da_tarefa_e_janela_atrasada(void) {
  CalculoVibracao c;
  JanelaVibracao j = janelaVibracao(2048, 20);
  AmostrasVibracao nada;
  j.acrescenta(nada, CAUSA_TEMPERATURA);
  c.captura(j, true, 0, JANELA_MS, false);
  TEST_ASSERT_TRUE(c.falhaAtiva(2));

  c.captura(janelaVibracao(2048, 20), true, 0, JANELA_MS, true);
  Leitura r = fechaVibracao(c);
  TEST_ASSERT_TRUE(r.falha);
  TEST_ASSERT_FALSE(c.falhaAtiva(0) || c.falhaAtiva(1) || c.falhaAtiva(2));
  TEST_ASSERT_EQUAL_STRING("FALHA JANELA 3/3", r.tela[2][1]);

  TEST_ASSERT_FLOAT_WITHIN(0.001f, 36.53f, CalculoVibracao::temperaturaDoChip(0, 0));
  TEST_ASSERT_FALSE(CalculoVibracao::temperaturaValida(-40.5f));
  TEST_ASSERT_TRUE(CalculoVibracao::temperaturaValida(85.0f));
  TEST_ASSERT_EQUAL_STRING("gravidade fora da faixa", CalculoVibracao::nomeCausa(7));
}

static void test_vibracao_janela_nao_passa_do_limite_de_amostras(void) {
  JanelaVibracao j = janelaVibracao(2048, 20, CalculoVibracao::MAX_AMOSTRAS_JANELA);
  AmostrasVibracao mais;
  const uint8_t bloco[6] = {0x7F, 0xFF, 0, 0, 0x08, 0};
  mais.somaBloco(bloco, sizeof(bloco));
  j.acrescenta(mais, 0);
  TEST_ASSERT_EQUAL_UINT32(CalculoVibracao::MAX_AMOSTRAS_JANELA, j.amostras);
  TEST_ASSERT_EQUAL_UINT32(1, j.saturadas);   // a saturacao conta mesmo sem somar a amostra
}

// ---------- Ultrassom (TUF-2000M) ----------

static void regsDoFloat(float f, uint16_t* regs) {   // palavra baixa primeiro (CDAB)
  uint32_t b;
  memcpy(&b, &f, sizeof(b));
  regs[0] = (uint16_t)(b & 0xFFFF);
  regs[1] = (uint16_t)(b >> 16);
}

static void registradores(float vazao, float velocidade, uint16_t erro, uint8_t q,
                          uint16_t* med, uint16_t* est) {
  memset(med, 0, CalculoUltrassom::QTD_MEDICOES * sizeof(uint16_t));
  memset(est, 0, CalculoUltrassom::QTD_ESTADO * sizeof(uint16_t));
  regsDoFloat(vazao, med);
  regsDoFloat(velocidade, med + 4);
  est[0] = erro;
  est[20] = q;
}

static void test_modbus_pedido_e_resposta(void) {
  uint8_t pedido[TAM_PEDIDO_MODBUS];
  montaPedidoModbus(1, 0, 10, pedido);
  const uint8_t esperado[TAM_PEDIDO_MODBUS] = {0x01, 0x03, 0x00, 0x00, 0x00, 0x0A, 0xC5, 0xCD};
  TEST_ASSERT_EQUAL_UINT8_ARRAY(esperado, pedido, TAM_PEDIDO_MODBUS);

  uint8_t q[9] = {0x01, 0x03, 0x04, 0x12, 0x34, 0xAB, 0xCD, 0, 0};
  uint16_t crc = crc16Modbus(q, 7);
  q[7] = crc & 0xFF;
  q[8] = crc >> 8;
  uint16_t regs[2] = {0, 0};
  TEST_ASSERT_EQUAL(MB_OK, interpretaRespostaModbus(q, 9, 1, 2, regs));
  TEST_ASSERT_EQUAL_HEX16(0x1234, regs[0]);
  TEST_ASSERT_EQUAL_HEX16(0xABCD, regs[1]);

  TEST_ASSERT_EQUAL(MB_SEM_RESPOSTA, interpretaRespostaModbus(q, 0, 1, 2, regs));
  TEST_ASSERT_EQUAL(MB_INCOMPLETA, interpretaRespostaModbus(q, 6, 1, 2, regs));
  TEST_ASSERT_EQUAL(MB_QUADRO, interpretaRespostaModbus(q, 9, 2, 2, regs));
  q[4] ^= 0x01;   // ruido
  TEST_ASSERT_EQUAL(MB_CRC, interpretaRespostaModbus(q, 9, 1, 2, regs));

  uint8_t ex[5] = {0x01, 0x83, 0x02, 0, 0};
  crc = crc16Modbus(ex, 3);
  ex[3] = crc & 0xFF;
  ex[4] = crc >> 8;
  TEST_ASSERT_EQUAL(MB_EXCECAO, interpretaRespostaModbus(ex, 5, 1, 2, regs));
}

static void test_ultrassom_validade_da_amostra_e_volume(void) {
  uint16_t med[CalculoUltrassom::QTD_MEDICOES], est[CalculoUltrassom::QTD_ESTADO];
  registradores(1.2f, 0.5f, 0, 80, med, est);
  AmostraUltrassom a = CalculoUltrassom::avaliaAmostra(med, est, 1000);
  TEST_ASSERT_TRUE(a.valida);
  TEST_ASSERT_FLOAT_WITHIN(1e-9, 1.2 / 3600.0, a.volumeM3);

  registradores(1.2f, 0.5f, 1u << 3, 80, med, est);   // tubo vazio: erro grave
  a = CalculoUltrassom::avaliaAmostra(med, est, 1000);
  TEST_ASSERT_FALSE(a.valida);
  TEST_ASSERT_EQUAL_FLOAT(0.0f, (float)a.volumeM3);

  registradores(1.2f, 0.5f, 1u << 1, 80, med, est);   // sinal baixo: so aviso
  TEST_ASSERT_TRUE(CalculoUltrassom::avaliaAmostra(med, est, 1000).valida);

  registradores(1.2f, 33.0f, 0, 80, med, est);        // acima de 32 m/s
  TEST_ASSERT_FALSE(CalculoUltrassom::avaliaAmostra(med, est, 1000).valida);
  registradores(NAN, 0.5f, 0, 80, med, est);
  TEST_ASSERT_FALSE(CalculoUltrassom::avaliaAmostra(med, est, 1000).valida);

  registradores(1.2f, 0.5f, 0, 59, med, est);         // sinal abaixo de 60: valida, sem volume
  a = CalculoUltrassom::avaliaAmostra(med, est, 1000);
  TEST_ASSERT_TRUE(a.valida);
  TEST_ASSERT_EQUAL_FLOAT(0.0f, (float)a.volumeM3);
  registradores(0.02f, 0.01f, 0, 80, med, est);       // abaixo do corte de vazao
  TEST_ASSERT_EQUAL_FLOAT(0.0f, (float)CalculoUltrassom::avaliaAmostra(med, est, 1000).volumeM3);

  TEST_ASSERT_EQUAL_UINT32(1000, CalculoUltrassom::intervaloMs(5000000, 0));
  TEST_ASSERT_EQUAL_UINT32(1500, CalculoUltrassom::intervaloMs(6500000, 5000000));
  TEST_ASSERT_EQUAL_UINT32(1000, CalculoUltrassom::intervaloMs(8000000, 5000000));   // buraco
}

static JanelaUltrassom janelaUltrassom(int amostras, uint16_t erro, ResultadoModbus r = MB_OK) {
  JanelaUltrassom j;
  uint16_t med[CalculoUltrassom::QTD_MEDICOES], est[CalculoUltrassom::QTD_ESTADO];
  registradores(1.8f, 0.6f, erro, 80, med, est);
  for (int k = 0; k < amostras; k++) {
    AmostraUltrassom a;
    if (r == MB_OK) a = CalculoUltrassom::avaliaAmostra(med, est, 1000);
    j.acrescenta(r, a);
  }
  return j;
}

static void test_ultrassom_falhas_da_janela_e_volume_acumulado(void) {
  CalculoUltrassom c;
  c.restaura(500000);   // 0,5 m3 antes do reinicio
  c.captura(janelaUltrassom(10, 0), false);
  Leitura r = {};
  c.fecha(r);
  TEST_ASSERT_FALSE(r.falha);
  // 10 amostras de 1,8 m3/h por 1 s = 5 L.
  TEST_ASSERT_EQUAL_UINT32(505000, r.med[4].pulsos);
  TEST_ASSERT_FLOAT_WITHIN(0.0001f, 1.8f, r.med[0].valor);

  c.captura(janelaUltrassom(10, 0, MB_SEM_RESPOSTA), false);   // medidor sem resposta
  r = {};
  c.fecha(r);
  TEST_ASSERT_TRUE(r.falha);
  TEST_ASSERT_TRUE(c.falhaAtiva(0));
  TEST_ASSERT_EQUAL_UINT32(505000, r.med[4].pulsos);
  TEST_ASSERT_FLOAT_WITHIN(0.0001f, 1.8f, r.med[0].valor);   // ultima vazao valida
  TEST_ASSERT_EQUAL_STRING("Sem Modbus", r.tela[2][1]);

  c.captura(janelaUltrassom(10, 1u << 3), false);   // responde, mas com tubo vazio
  r = {};
  c.fecha(r);
  TEST_ASSERT_TRUE(r.falha);
  TEST_ASSERT_TRUE(c.falhaAtiva(1));
  TEST_ASSERT_FALSE(c.falhaAtiva(0));
  TEST_ASSERT_EQUAL_UINT32(505000, r.med[4].pulsos);   // amostras invalidas nao somam volume

  c.captura(janelaUltrassom(10, 0), false);
  r = {};
  c.fecha(r);
  TEST_ASSERT_FALSE(r.falha);
  TEST_ASSERT_FALSE(c.falhaAtiva(0) || c.falhaAtiva(1));
  TEST_ASSERT_EQUAL_UINT32(510000, r.med[4].pulsos);
  TEST_ASSERT_EQUAL_STRING("volume_acumulado", r.med[r.n - 1].tipo);
}

static void test_ultrassom_zera_mantem_o_ultimo_resultado(void) {
  JanelaUltrassom j = janelaUltrassom(3, 0, MB_CRC);
  j.zera();
  TEST_ASSERT_EQUAL(MB_CRC, j.resultado);
  TEST_ASSERT_EQUAL_UINT16(0, j.lidas);
}

int main(void) {
  UNITY_BEGIN();
  RUN_TEST(test_agua_acima_da_faixa_fica_fora_do_total_e_volta_ao_normal);
  RUN_TEST(test_agua_limite_de_30_lmin_ainda_e_valido);
  RUN_TEST(test_agua_janela_atrasada_marca_falha_sem_acender_a_falha_do_sensor);
  RUN_TEST(test_agua_abaixo_de_1_lmin_so_avisa_e_soma_no_total);
  RUN_TEST(test_agua_estouro_do_contador_de_pulsos);
  RUN_TEST(test_agua_restauracao_soma_a_base_do_cartao);
  RUN_TEST(test_vazamento_histerese_entre_seco_e_molhado);
  RUN_TEST(test_vazamento_sinal_instavel_e_falha_e_mantem_o_estado);
  RUN_TEST(test_vazamento_limites_do_sinal_e_do_adc);
  RUN_TEST(test_vazamento_janela_atrasada_so_marca_o_periodo);
  RUN_TEST(test_ambiente_fora_da_faixa_grava_o_ultimo_valor_valido_com_falha);
  RUN_TEST(test_ambiente_limites_da_faixa_e_leituras_invalidas);
  RUN_TEST(test_presenca_detector_conta_na_chegada_com_confirmacao_e_histerese);
  RUN_TEST(test_presenca_falhas_da_janela_e_volta_ao_normal);
  RUN_TEST(test_energia_resumo_da_rajada_e_faixas_do_adc);
  RUN_TEST(test_energia_sinal_fora_da_faixa_fica_fora_do_total_e_volta_ao_normal);
  RUN_TEST(test_energia_acima_da_capacidade_e_sem_rajada);
  RUN_TEST(test_energia_restauracao_e_potencia_negativa);
  RUN_TEST(test_vibracao_soma_do_bloco_da_fifo);
  RUN_TEST(test_vibracao_normal_e_gravidade_fora_da_faixa);
  RUN_TEST(test_vibracao_saturacao_a_partir_de_5_amostras);
  RUN_TEST(test_vibracao_poucas_amostras_congelado_e_sem_conexao);
  RUN_TEST(test_vibracao_causas_da_tarefa_e_janela_atrasada);
  RUN_TEST(test_vibracao_janela_nao_passa_do_limite_de_amostras);
  RUN_TEST(test_modbus_pedido_e_resposta);
  RUN_TEST(test_ultrassom_validade_da_amostra_e_volume);
  RUN_TEST(test_ultrassom_falhas_da_janela_e_volume_acumulado);
  RUN_TEST(test_ultrassom_zera_mantem_o_ultimo_resultado);
  return UNITY_END();
}
