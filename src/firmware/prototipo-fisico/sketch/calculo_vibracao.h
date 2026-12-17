#pragma once
#include <stdint.h>
#include "sensor.h"

// Contas e regras de falha do sensor de vibracao MPU-6050, sem Arduino.h
// (testes/testes_sensores.cpp): soma das amostras da FIFO, RMS por eixo e resultante, causas de
// falha e telas do LCD. O acesso aos registradores e a tarefa ficam em sensor_vibracao.cpp.
//
// A tarefa so acumula, por eixo, a soma e a soma dos quadrados (inteiros exatos). No fim da
// janela, CalculoVibracao calcula a variancia sem a parte constante (gravidade e offset do chip):
//   RMS do eixo    = raiz da variancia (g)
//   RMS resultante = raiz da soma das variancias dos tres eixos (g)
// Velocidade em mm/s exigiria integrar o sinal e nao e calculada no dispositivo.

// Causas de falha (bits). A ordem e a de CalculoVibracao::nomeCausa.
const uint16_t CAUSA_SEM_RESPOSTA = 1 << 0;   // erro de comunicacao no I2C
const uint16_t CAUSA_CHIP         = 1 << 1;   // WHO_AM_I diferente do esperado
const uint16_t CAUSA_REINICIOU    = 1 << 2;   // configuracao perdida (chip reiniciou)
const uint16_t CAUSA_FIFO         = 1 << 3;   // FIFO estourou ou desalinhou
const uint16_t CAUSA_POUCAS       = 1 << 4;   // poucas amostras na janela
const uint16_t CAUSA_SATURACAO    = 1 << 5;   // amostra no limite da escala
const uint16_t CAUSA_CONGELADO    = 1 << 6;   // eixo sem nenhuma variacao
const uint16_t CAUSA_GRAVIDADE    = 1 << 7;   // vetor medio fora da faixa da gravidade
const uint16_t CAUSA_TEMPERATURA  = 1 << 8;   // temperatura interna fora da faixa

// Amostras de um trecho da FIFO (X, Y e Z de 16 bits, byte alto primeiro).
struct AmostrasVibracao {
  uint32_t n = 0;
  uint32_t saturadas = 0;              // leituras de eixo no limite da escala
  int64_t soma[3] = {0, 0, 0};         // LSB
  int64_t somaQuad[3] = {0, 0, 0};     // LSB^2

  // Soma um bloco lido da FIFO com tam bytes (multiplo de BYTES_AMOSTRA).
  void somaBloco(const uint8_t* bloco, uint8_t tam);
};

// Acumulado da janela: a tarefa soma cada volta, captura() le e zera.
struct JanelaVibracao {
  uint32_t amostras = 0;
  int64_t soma[3] = {0, 0, 0};
  int64_t somaQuad[3] = {0, 0, 0};
  uint16_t causas = 0;                 // causas vistas pela tarefa na janela
  uint32_t saturadas = 0;              // amostras no limite da escala na janela

  // Acrescenta uma volta da tarefa. As amostras so entram ate MAX_AMOSTRAS_JANELA.
  void acrescenta(const AmostrasVibracao& v, uint16_t causasVolta);
};

class CalculoVibracao {
 public:
  static constexpr uint8_t BYTES_AMOSTRA = 6;     // X, Y e Z, 16 bits cada
  static constexpr uint32_t AMOSTRAS_POR_S = 500;
  static constexpr float LSB_POR_G = 2048.0f;     // escala de +/- 16 g

  // Verificacoes de falha. VALORES PROVISORIOS: conferir na bancada com o sensor fixado.
  // Modulo do vetor medio (gravidade + offset do chip): fora disto, sensor solto ou defeituoso.
  static constexpr float GRAVIDADE_MIN_G = 0.8f;
  static constexpr float GRAVIDADE_MAX_G = 1.2f;
  // Amostras recebidas abaixo desta fracao do esperado na janela: amostras perdidas.
  static constexpr float FRACAO_MIN_AMOSTRAS = 0.8f;
  // Faixa de operacao do chip. Temperatura interna fora dela: leitura corrompida.
  static constexpr float TEMP_MIN_C = -40.0f;
  static constexpr float TEMP_MAX_C = 85.0f;
  // Amostras no limite da escala, na janela, a partir das quais a falha de saturacao e acusada.
  // Uma batida isolada no sensor (poucas amostras) nao gera alerta.
  static constexpr uint32_t MIN_AMOSTRAS_SATURADAS = 5;
  // Limite da janela que mantem exatas as contas em inteiros de 64 bits (2 min a 500 amostras/s).
  static constexpr uint32_t MAX_AMOSTRAS_JANELA = 60000;

  // Cada grupo de causas e uma falha da lista do sensor (LEDs em sensor_vibracao.cpp).
  static constexpr uint16_t GRUPO_COMUNICACAO = CAUSA_SEM_RESPOSTA | CAUSA_CHIP | CAUSA_REINICIOU |
                                                CAUSA_FIFO | CAUSA_POUCAS;
  static constexpr uint16_t GRUPO_SATURACAO = CAUSA_SATURACAO;
  static constexpr uint16_t GRUPO_IMPLAUSIVEL = CAUSA_CONGELADO | CAUSA_GRAVIDADE | CAUSA_TEMPERATURA;

  static constexpr uint8_t NUM_CAUSAS = 9;
  // Texto da causa de bit i (0 a NUM_CAUSAS - 1), para a serial.
  static const char* nomeCausa(uint8_t i);

  // Temperatura interna (formula do fabricante) a partir de TEMP_OUT_H e TEMP_OUT_L.
  static float temperaturaDoChip(uint8_t alto, uint8_t baixo);
  static bool temperaturaValida(float c) { return c >= TEMP_MIN_C && c <= TEMP_MAX_C; }

  // Fecha a janela. conectado false: motivoConexao (CAUSA_SEM_RESPOSTA ou CAUSA_CHIP) diz por que.
  void captura(const JanelaVibracao& j, bool conectado, uint16_t motivoConexao,
               uint32_t decorridoMs, bool janelaAtrasada);
  void fecha(Leitura& r) const;
  // Falha 0: comunicacao; falha 1: saturacao; falha 2: sinal implausivel.
  bool falhaAtiva(uint8_t i) const;
  uint16_t causasAtivas() const { return causas; }

 private:
  // Capturado no fim de cada janela e usado em fecha(). Sem amostras, ficam os ultimos valores.
  float rmsEixo[3] = {0.0f, 0.0f, 0.0f};      // g
  float rmsResultante = 0.0f;                 // g
  float gravidadeG = 0.0f;                    // modulo do vetor medio (diagnostico)
  uint16_t causas = 0;
  bool falhaPeriodo = false;
};
