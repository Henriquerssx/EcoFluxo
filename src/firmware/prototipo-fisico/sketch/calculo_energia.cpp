#include <math.h>
#include <stdio.h>
#include "calculo_energia.h"

ResumoRajada CalculoEnergia::resumeRajada(const RajadaEnergia& r) {
  ResumoRajada s;
  s.mediaI = (double)r.somaI / r.n;
  s.mediaV = (double)r.somaV / r.n;
  s.varI = (double)r.somaI2 / r.n - s.mediaI * s.mediaI;
  s.varV = (double)r.somaV2 / r.n - s.mediaV * s.mediaV;
  s.cov = (double)r.somaIV / r.n - s.mediaI * s.mediaV;
  if (s.varI < 0) s.varI = 0;
  if (s.varV < 0) s.varV = 0;
  s.foraI = r.minI < ADC_MIN_MV || r.maxI > ADC_MAX_MV ||
            s.mediaI < BIAS_I_MIN_MV || s.mediaI > BIAS_I_MAX_MV;
  s.foraV = r.minV < ADC_MIN_MV || r.maxV > ADC_MAX_MV ||
            s.mediaV < BIAS_V_MIN_MV || s.mediaV > BIAS_V_MAX_MV;
  s.minV = r.minV;
  s.maxV = r.maxV;
  return s;
}

void JanelaEnergia::acrescenta(const ResumoRajada& r) {
  somaVarI += r.varI;
  somaVarV += r.varV;
  somaCov += r.cov;
  somaBiasI += (uint32_t)(r.mediaI + 0.5);
  somaBiasV += (uint32_t)(r.mediaV + 0.5);
  rajadas++;
  if (r.foraI) foraI = true;
  if (r.foraV) foraV = true;
  if (r.minV < minV) minV = r.minV;
  if (r.maxV > maxV) maxV = r.maxV;
}

// Valor RMS a partir da media das variancias (mV^2), com o ruido subtraido em quadratura.
static float rmsSemRuido(double mediaVar, float escala, float ruido) {
  float x = (float)sqrt(mediaVar) / 1000.0f * escala;
  float x2 = x * x - ruido * ruido;
  return x2 > 0.0f ? sqrtf(x2) : 0.0f;
}

void CalculoEnergia::captura(const JanelaEnergia& j, uint32_t decorridoMs, bool janelaAtrasada) {
  uint16_t n = j.rajadas;
  semRajada = (n == 0);
  if (semRajada) {
    correnteRms = 0.0f;
    tensaoRms = 0.0f;
    potenciaW = 0.0f;
    biasIMv = 0;
    biasVMv = 0;
    minVMv = 0;
    maxVMv = 0;
  } else {
    const float escalaI = AMPERES_POR_VOLT * FATOR_CALIBRACAO;
    correnteRms = rmsSemRuido(j.somaVarI / n, escalaI, RUIDO_RMS_A);
    tensaoRms = rmsSemRuido(j.somaVarV / n, VOLTS_REDE_POR_VOLT_PINO, RUIDO_RMS_V);
    // Covariancia em mV^2 -> V^2 no pino -> W na rede.
    potenciaW = (float)(j.somaCov / n) / 1.0e6f * escalaI * VOLTS_REDE_POR_VOLT_PINO * SENTIDO_CORRENTE;
    biasIMv = j.somaBiasI / n;
    biasVMv = j.somaBiasV / n;
    minVMv = j.minV;
    maxVMv = j.maxV;
  }

  // Falha (STATUS_SENSOR_FAULT): sinal de algum canal fora da faixa confiavel do ADC ou bias
  // fora do esperado, nenhuma rajada na janela, corrente ou tensao acima do limite ou janela
  // atrasada. Uma falha de qualquer canal invalida as quatro medicoes do periodo.
  falhaSinalI = j.foraI || semRajada;
  falhaSinalV = j.foraV || semRajada;
  falhaAcimaI = correnteRms > CORRENTE_MAX_A;
  falhaAcimaV = tensaoRms > TENSAO_MAX_V;
  falhaPeriodo = janelaAtrasada || falhaSinalI || falhaSinalV || falhaAcimaI || falhaAcimaV;

  // Energia do periodo: potencia media x duracao da janela. Potencia negativa (SCT-013 no
  // sentido contrario) nao desconta energia.
  if (!falhaPeriodo && potenciaW > 0.0f) {
    energiaBootWh += (double)potenciaW * decorridoMs / 3600000.0;
  }
}

void CalculoEnergia::fecha(Leitura& r) const {
  uint32_t totalDecWh = energiaBaseDecWh + (uint32_t)(energiaBootWh * 10.0);
  float energiaWh = totalDecWh / 10.0f;

  r.falha = falhaPeriodo;
  r.n = 4;
  r.med[0] = {"corrente_rms", "A", correnteRms, 2, 0};
  r.med[1] = {"tensao_rms", "V", tensaoRms, 1, 0};
  r.med[2] = {"potencia_ativa", "W", potenciaW, 1, 0};
  // Ultima medicao e tipoRestauro: a coluna "pulsos" carrega a energia em decimos de Wh.
  r.med[3] = {"energia_acumulada", "Wh", energiaWh, 1, totalDecWh};

  // Telas (padrao em sensor.h; pior caso de cada linha nos comentarios, sempre <= 16 colunas):
  //   1 "Potencia     1/4" / "7500.0 W"          3 "Energia      3/4" / "999999.9 Wh"
  //   2 "Tensao/Corr  2/4" / "250.0 V 30.00 A"   4 "DC 4095/4095 4/4" / "Pico 4095-4095mV"
  // A tela 4 e de ajuste (DC dos dois canais e excursao da tensao, para o trimpot): abreviacoes
  // na legenda da bancada. A energia ganhou tela propria porque cresce sem limite.
  r.nTelas = 4;
  char tmp[TAM_TEXTO_LCD];
  bool fI = falhaSinalI || falhaAcimaI;
  bool fV = falhaSinalV || falhaAcimaV;
  textoComContador(r.tela[0][0], "Potencia", LARGURA_CONTADOR_L1, 1, 4);
  if (falhaPeriodo) snprintf(r.tela[0][1], TAM_TEXTO_LCD, "SEM LEITURA");
  else snprintf(r.tela[0][1], TAM_TEXTO_LCD, "%.1f W", potenciaW);

  textoComContador(r.tela[1][0], "Tensao/Corr", LARGURA_CONTADOR_L1, 2, 4);
  // A falha de cada canal vem antes de "SEM LEITURA": falhaPeriodo tambem inclui fI e fV, entao
  // testa-la primeiro esconderia qual canal falhou. "SEM LEITURA" fica para a janela atrasada.
  if (fI && fV) snprintf(r.tela[1][1], TAM_TEXTO_LCD, "FALHA TENS+CORR");
  else if (fV) snprintf(r.tela[1][1], TAM_TEXTO_LCD, "FALHA TENSAO");
  else if (fI) snprintf(r.tela[1][1], TAM_TEXTO_LCD, "FALHA CORRENTE");
  else if (falhaPeriodo) snprintf(r.tela[1][1], TAM_TEXTO_LCD, "SEM LEITURA");
  else snprintf(r.tela[1][1], TAM_TEXTO_LCD, correnteRms < 9.995f ? "%.1f V %.2f A" : "%.1f V %.1f A", tensaoRms, correnteRms);

  textoComContador(r.tela[2][0], "Energia", LARGURA_CONTADOR_L1, 3, 4);
  snprintf(r.tela[2][1], TAM_TEXTO_LCD, "%.1f Wh", energiaWh);

  if (semRajada) {
    textoComContador(r.tela[3][0], "DC --/--", LARGURA_CONTADOR_L1, 4, 4);
    snprintf(r.tela[3][1], TAM_TEXTO_LCD, "Pico --");
  } else {
    snprintf(tmp, sizeof(tmp), "DC %u/%u", biasIMv, biasVMv);
    textoComContador(r.tela[3][0], tmp, LARGURA_CONTADOR_L1, 4, 4);
    // Menor e maior amostra da tensao, em mV (ADC de no maximo 4 digitos).
    snprintf(r.tela[3][1], TAM_TEXTO_LCD, "Pico %u-%umV", minVMv, maxVMv);
  }
}

bool CalculoEnergia::falhaAtiva(uint8_t i) const {
  if (i == 0) return falhaAcimaI || falhaAcimaV;
  if (i == 1) return falhaSinalI || falhaSinalV;
  return false;
}
