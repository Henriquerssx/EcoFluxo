#pragma once
#include <stdint.h>
#include "sensor.h"

// Contas e regras de falha do medidor de energia (SCT-013 30A/1V e ZMPT101B), sem Arduino.h
// (testes/testes_sensores.cpp). A amostragem do ADC (tarefa do FreeRTOS) fica em
// sensor_energia.cpp; aqui ficam o resumo de cada rajada, a janela e as medicoes.
//
// Por cobrir ciclos inteiros da rede, a media de cada canal na rajada e o seu bias e:
//   variancia     = quadrado do valor RMS do sinal (mV^2)
//   covariancia   = media do produto instantaneo v x i sem o DC (mV^2) = potencia ativa
// No fim da janela, CalculoEnergia junta as rajadas e converte para A, V e W. A energia do
// periodo e a potencia media x duracao da janela.

// Somas brutas de uma rajada (leituras alternadas de corrente e tensao, em mV).
struct RajadaEnergia {
  uint32_t n = 0;
  uint32_t somaI = 0, somaV = 0;
  uint64_t somaI2 = 0, somaV2 = 0, somaIV = 0;
  uint16_t minI = 0xFFFF, maxI = 0, minV = 0xFFFF, maxV = 0;

  void soma(uint16_t i, uint16_t v) {
    somaI += i;
    somaV += v;
    somaI2 += (uint32_t)i * i;
    somaV2 += (uint32_t)v * v;
    somaIV += (uint32_t)i * v;
    if (i < minI) minI = i;
    if (i > maxI) maxI = i;
    if (v < minV) minV = v;
    if (v > maxV) maxV = v;
    n++;
  }
};

// Resumo de uma rajada com pelo menos uma leitura (resumeRajada).
struct ResumoRajada {
  double varI, varV, cov;   // mV^2
  double mediaI, mediaV;    // mV (bias)
  bool foraI, foraV;        // alguma amostra fora da faixa confiavel do ADC ou bias fora do esperado
  uint16_t minV, maxV;      // menor e maior amostra da tensao (ajuste do trimpot)
};

// Acumulado da janela: a tarefa soma cada rajada, captura() le e zera.
struct JanelaEnergia {
  double somaVarI = 0;       // soma das variancias da corrente (mV^2)
  double somaVarV = 0;       // soma das variancias da tensao (mV^2)
  double somaCov = 0;        // soma das covariancias tensao x corrente (mV^2)
  uint32_t somaBiasI = 0;    // soma das medias da corrente (mV)
  uint32_t somaBiasV = 0;    // soma das medias da tensao (mV)
  uint16_t rajadas = 0;
  bool foraI = false;
  bool foraV = false;
  uint16_t minV = 0xFFFF;
  uint16_t maxV = 0;

  void acrescenta(const ResumoRajada& r);
};

class CalculoEnergia {
 public:
  static constexpr float AMPERES_POR_VOLT = 30.0f;   // SCT-013 30A/1V: 30 A -> 1 V RMS
  static constexpr float FATOR_CALIBRACAO = 1.0f;    // PROVISORIO: ajustar com carga conhecida ou alicate amperimetro
  static constexpr float RUIDO_RMS_A = 0.0f;         // PROVISORIO: corrente lida sem carga, com o sensor no jack
  static constexpr float CORRENTE_MAX_A = 30.0f;     // capacidade nominal do sensor (RF06)

  // Volts da rede por volt RMS no GPIO 36. Depende do trimpot e do divisor: PROVISORIO, calibrar
  // com multimetro na tomada (novo = atual x tensao do multimetro / tensao exibida) e recalibrar
  // sempre que o trimpot for mexido.
  static constexpr float VOLTS_REDE_POR_VOLT_PINO = 240.0f;
  static constexpr float RUIDO_RMS_V = 0.0f;         // PROVISORIO: tensao lida com o primario desligado
  static constexpr float TENSAO_MAX_V = 250.0f;      // PROVISORIO: acima disso o periodo e marcado como falha
  // Inverte o sinal da potencia se o SCT-013 estiver abracando o condutor no sentido contrario
  // (potencia ativa negativa com carga resistiva). PROVISORIO: conferir na bancada.
  static constexpr float SENTIDO_CORRENTE = 1.0f;

  // Faixa em que a leitura calibrada do ADC do ESP32 e confiavel com atenuacao maxima
  // (documentacao da Espressif, a confirmar para a placa usada). Amostra fora dela invalida
  // o periodo, em vez de gravar um valor subestimado. Com o bias da corrente em ~1,34 V, o
  // limite de cima e atingido a partir de cerca de 24 A RMS.
  static constexpr uint16_t ADC_MIN_MV = 150;
  static constexpr uint16_t ADC_MAX_MV = 2450;
  // Bias da corrente esperado em ~1340 mV (divisor 10k/6k8 no 3V3: 3,3 x 6,8 / 16,8). Fora disto:
  // divisor, capacitor ou jack com problema (VALORES PROVISORIOS).
  static constexpr uint16_t BIAS_I_MIN_MV = 1040;
  static constexpr uint16_t BIAS_I_MAX_MV = 1640;
  // DC da tensao no GPIO 36: medido em ~1 V na bancada. Fora disto: modulo sem alimentacao,
  // divisor ou fio com problema (VALORES PROVISORIOS, recentrar pelo DC da tela 3 do LCD).
  static constexpr uint16_t BIAS_V_MIN_MV = 700;
  static constexpr uint16_t BIAS_V_MAX_MV = 1600;

  // Variancias, covariancia, medias e faixas de uma rajada com r.n > 0. Fica fora da trava da
  // tarefa: so o resultado entra na janela, com a trava.
  static ResumoRajada resumeRajada(const RajadaEnergia& r);

  // Junta as rajadas da janela, calcula corrente, tensao, potencia e energia e verifica as falhas.
  void captura(const JanelaEnergia& j, uint32_t decorridoMs, bool janelaAtrasada);
  void fecha(Leitura& r) const;
  // Energia acumulada (decimos de Wh) gravada antes do reinicio.
  void restaura(uint32_t decWh) { energiaBaseDecWh = decWh; }
  // Falha 0: acima da capacidade; falha 1: sinal fora da faixa.
  bool falhaAtiva(uint8_t i) const;
  bool falhaSinalCorrente() const { return falhaSinalI; }
  bool falhaSinalTensao() const { return falhaSinalV; }

 private:
  // Capturado no fim de cada janela e usado em fecha().
  float correnteRms = 0.0f;
  float tensaoRms = 0.0f;
  float potenciaW = 0.0f;
  uint16_t biasIMv = 0;
  uint16_t biasVMv = 0;
  uint16_t minVMv = 0;
  uint16_t maxVMv = 0;
  bool semRajada = false;
  bool falhaSinalI = false;        // corrente: sinal fora da faixa do ADC ou bias fora
  bool falhaSinalV = false;        // tensao: sinal fora da faixa do ADC ou bias fora
  bool falhaAcimaI = false;        // corrente acima da capacidade do sensor
  bool falhaAcimaV = false;        // tensao acima de TENSAO_MAX_V
  bool falhaPeriodo = false;

  // Energia ativa: so periodos sem falha entram no total (RN08, RP14).
  double energiaBootWh = 0;        // energia valida desde este boot
  uint32_t energiaBaseDecWh = 0;   // energia restaurada do cartao (decimos de Wh)
};
