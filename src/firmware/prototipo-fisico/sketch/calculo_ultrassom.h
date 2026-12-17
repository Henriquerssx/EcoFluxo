#pragma once
#include <stdint.h>
#include "sensor.h"
#include "modbus.h"

// Contas e regras de falha do medidor de vazao ultrassonico TUF-2000M, sem Arduino.h
// (testes/testes_sensores.cpp): validade de cada amostra, volume pela vazao, falhas da janela e
// telas do LCD. A comunicacao Modbus e a tarefa ficam em sensor_ultrassom.cpp.
//
// Falha (STATUS_SENSOR_FAULT, RN08):
//   - sem resposta Modbus (prazo, CRC, excecao ou quadro invalido) em toda a janela;
//   - nenhuma amostra valida na janela: codigo de erro grave do medidor (MASCARA_ERRO_GRAVE) ou
//     valores fora da escala do medidor.
//   Sinal baixo ou ruim e ajuste de ganho geram aviso no Monitor Serial; abaixo de
//   QUALIDADE_MIN_VOLUME a amostra continua valida para vazao e velocidade, mas nao soma volume.

// Uma amostra da tarefa (vazao, velocidade, erro e sinal), ja avaliada.
struct AmostraUltrassom {
  bool valida = false;      // sem erro grave e dentro da escala do medidor
  float vazao = 0.0f;       // m3/h
  float velocidade = 0.0f;  // m/s
  uint8_t qualidade = 0;    // 0 a 99
  uint16_t erro = 0;        // codigo de erro do medidor (registrador 0072)
  double volumeM3 = 0.0;    // volume que a amostra soma (vazao x tempo)
};

// Acumulado da janela: a tarefa soma cada amostra, captura() le e zera.
struct JanelaUltrassom {
  double volumeM3 = 0.0;           // soma de vazao x tempo das amostras que somam volume
  double somaVazao = 0.0;          // vazao media da janela (amostras validas)
  double somaVelocidade = 0.0;
  uint32_t somaQualidade = 0;      // qualidade media (amostras com resposta)
  uint16_t validas = 0;            // com resposta e sem erro grave
  uint16_t lidas = 0;              // com resposta Modbus
  uint16_t erro = 0;               // OR dos codigos de erro da janela
  // Estes dois passam de uma janela para a outra (zera() nao os apaga).
  ResultadoModbus resultado = MB_OK;   // resultado da ultima leitura
  float velocidadeErro = 0.0f;         // velocidade da ultima amostra lida (mensagem de erro)

  // Uma leitura da tarefa: r e o resultado Modbus; a, a amostra (vale so com r == MB_OK).
  void acrescenta(ResultadoModbus r, const AmostraUltrassom& a);
  void zera();
};

class CalculoUltrassom {
 public:
  // Blocos lidos a cada amostra: registradores 0001 a 0012 e 0072 a 0092.
  static constexpr uint8_t QTD_MEDICOES = 12;
  static constexpr uint8_t QTD_ESTADO = 21;

  // Bits do codigo de erro (registrador 0072) tratados como falha: 0 sem sinal recebido,
  // 3 tubo vazio, 4 falha de hardware, 8 RAM, 9 relogio, 10 parametros, 11 ROM.
  static constexpr uint16_t MASCARA_ERRO_GRAVE = (1u << 0) | (1u << 3) | (1u << 4) | (1u << 8) |
                                                 (1u << 9) | (1u << 10) | (1u << 11);
  // Bits que so geram aviso: 1 sinal baixo, 2 sinal ruim, 5 ajuste de ganho do receptor.
  static constexpr uint16_t MASCARA_ERRO_AVISO = (1u << 1) | (1u << 2) | (1u << 5);

  // Velocidade maxima de fluxo do medidor (+-32 m/s). Acima disso a leitura e tratada como falha.
  static constexpr float VELOCIDADE_MAX_MS = 32.0f;

  // Volume pela vazao. Valores provisorios, ajustar na bancada.
  static constexpr uint32_t PERIODO_AMOSTRA_MS = 1000;   // leitura da vazao a cada 1 s
  // Corte de vazao minima: abaixo disso a amostra nao soma volume (ruido do zero). 0,03 m3/h = 0,5 L/min.
  static constexpr float CORTE_VAZAO_M3H = 0.03f;
  // 1 com os transdutores no sentido da seta do fluxo; -1 se estiverem invertidos (montante e jusante
  // trocados), para a vazao a favor do fluxo sair positiva.
  static constexpr float SENTIDO_VAZAO = 1.0f;
  // Qualidade minima do sinal (0 a 99) para somar volume (manual: a partir de 60 a medicao e confiavel).
  static constexpr uint8_t QUALIDADE_MIN_VOLUME = 60;
  // Amostra com intervalo maior que isso (leitura atrasada) soma so um periodo, nunca o buraco inteiro.
  static constexpr uint32_t INTERVALO_MAX_MS = 2500;

  // Tempo que a amostra representa: desde a anterior com resposta (anteriorUs 0: a primeira).
  static uint32_t intervaloMs(int64_t agoraUs, int64_t anteriorUs);
  // Avalia uma amostra lida com sucesso (med: registradores 0001 a 0012; est: 0072 a 0092).
  static AmostraUltrassom avaliaAmostra(const uint16_t med[QTD_MEDICOES],
                                        const uint16_t est[QTD_ESTADO], uint32_t dtMs);

  // Fecha a janela e verifica as falhas.
  void captura(const JanelaUltrassom& j, bool janelaAtrasada);
  void fecha(Leitura& r) const;
  // Volume acumulado gravado antes do reinicio (coluna pulsos, em mL).
  void restaura(uint32_t pulsos) { volumeBaseM3 = (double)pulsos / 1e6; }
  // Falha 0: sem resposta Modbus. Falha 1: erro grave, configuracao nao aceita ou valor fora da escala.
  bool falhaAtiva(uint8_t i) const;
  bool falhaDeComunicacao() const { return falhaComunicacao; }
  bool falhaDoMedidor() const { return falhaMedidor; }
  uint8_t qualidadeSinal() const { return qualidade; }

 private:
  // Resultado do periodo (captura() -> fecha()). Em falha, vazao e velocidade ficam as ultimas validas.
  float vazaoM3h = 0.0f;
  float velocidadeMs = 0.0f;
  uint8_t qualidade = 0;
  uint16_t codigoErro = 0;
  double volumePeriodoM3 = 0.0;
  double volumeDesdeBootM3 = 0.0;   // somado neste boot
  double volumeBaseM3 = 0.0;        // restaurado do cartao (coluna pulsos do volume_acumulado, em mL)

  bool falhaComunicacao = false;
  bool falhaMedidor = false;
  bool falhaPeriodo = false;
};
