#include <math.h>
#include <stdio.h>
#include "calculo_ultrassom.h"

void JanelaUltrassom::acrescenta(ResultadoModbus r, const AmostraUltrassom& a) {
  resultado = r;
  if (r != MB_OK) return;
  lidas++;
  somaQualidade += a.qualidade;
  erro |= a.erro;
  velocidadeErro = a.velocidade;
  if (a.valida) {
    validas++;
    somaVazao += a.vazao;
    somaVelocidade += a.velocidade;
    volumeM3 += a.volumeM3;
  }
}

void JanelaUltrassom::zera() {
  volumeM3 = 0.0;
  somaVazao = 0.0;
  somaVelocidade = 0.0;
  somaQualidade = 0;
  validas = 0;
  lidas = 0;
  erro = 0;
}

uint32_t CalculoUltrassom::intervaloMs(int64_t agoraUs, int64_t anteriorUs) {
  uint32_t dtMs = anteriorUs ? (uint32_t)((agoraUs - anteriorUs) / 1000) : PERIODO_AMOSTRA_MS;
  return dtMs > INTERVALO_MAX_MS ? PERIODO_AMOSTRA_MS : dtMs;
}

AmostraUltrassom CalculoUltrassom::avaliaAmostra(const uint16_t med[QTD_MEDICOES],
                                                 const uint16_t est[QTD_ESTADO], uint32_t dtMs) {
  AmostraUltrassom a;
  a.vazao = regsParaFloat(med[0], med[1]) * SENTIDO_VAZAO;
  a.velocidade = regsParaFloat(med[4], med[5]) * SENTIDO_VAZAO;
  a.erro = est[0];
  a.qualidade = est[20] & 0xFF;
  a.valida = isfinite(a.vazao) && isfinite(a.velocidade) && fabsf(a.velocidade) <= VELOCIDADE_MAX_MS &&
             (a.erro & MASCARA_ERRO_GRAVE) == 0;
  if (a.valida && a.qualidade >= QUALIDADE_MIN_VOLUME && a.vazao > CORTE_VAZAO_M3H) {
    a.volumeM3 = (double)a.vazao / 3600.0 * (double)dtMs / 1000.0;   // m3/h x s -> m3
  }
  return a;
}

void CalculoUltrassom::captura(const JanelaUltrassom& j, bool janelaAtrasada) {
  // Sem nenhuma resposta Modbus na janela: falha de comunicacao. Com resposta, mas nenhuma amostra
  // valida (erro grave do medidor ou valor fora da escala): falha do medidor (RN08).
  falhaComunicacao = j.lidas == 0;
  falhaMedidor = !falhaComunicacao && j.validas == 0;
  falhaPeriodo = janelaAtrasada || falhaComunicacao || falhaMedidor;
  if (!falhaComunicacao) {
    codigoErro = j.erro;
    qualidade = (uint8_t)((j.somaQualidade + j.lidas / 2) / j.lidas);
  }
  if (j.validas) {
    vazaoM3h = (float)(j.somaVazao / j.validas);
    velocidadeMs = (float)(j.somaVelocidade / j.validas);
  }
  // So amostras validas somam volume; o acumulado recebe tudo o que foi medido, mesmo numa janela
  // atrasada (o volume_periodo dela vai com STATUS_SENSOR_FAULT e fica fora dos totais da plataforma).
  volumePeriodoM3 = j.volumeM3;
  volumeDesdeBootM3 += j.volumeM3;
}

void CalculoUltrassom::fecha(Leitura& r) const {
  r.falha = falhaPeriodo;
  double totalM3 = volumeBaseM3 + volumeDesdeBootM3;
  // Acumulado em mL na coluna pulsos (restauracao apos reinicio): ate 4.294 m3 cabe em 32 bits.
  double totalMl = totalM3 * 1e6;
  uint32_t totalPulsos = totalMl >= 4294967295.0 ? 4294967295u : (uint32_t)llround(totalMl);
  // O volume_acumulado e sempre a ultima medicao do periodo (tipoRestauro).
  r.n = 5;
  r.med[0] = {"vazao_instantanea", "m3/h", vazaoM3h, 4, 0};
  r.med[1] = {"velocidade_fluxo", "m/s", velocidadeMs, 3, 0};
  r.med[2] = {"qualidade_sinal", "0-99", (float)qualidade, 0, 0};
  // Volumes com 6 casas em m3 (resolucao de 1 mL), para testes pequenos como o de 500 mL.
  r.med[3] = {"volume_periodo", "m3", (float)volumePeriodoM3, 6, 0};
  r.med[4] = {"volume_acumulado", "m3", (float)totalM3, 6, totalPulsos};

  // Telas (padrao em sensor.h):
  //   1 "Agua total   1/3" / "345.678 L"     (acumulado; em falha continua o ultimo total)
  //   2 "Vazao        2/3" / "20.57 L/min"   (em L/min, mais familiar que m3/h)
  //   3 "Sinal 85     3/3" / "Erro 0000"     (ajuste: qualidade 0 a 99, bom a partir de 60)
  // O volume do ciclo e a velocidade continuam indo para a plataforma; saem so do display.
  r.nTelas = 3;
  char tmp[TAM_TEXTO_LCD];
  textoComContador(r.tela[0][0], "Agua total", LARGURA_CONTADOR_L1, 1, 3);
  if (totalM3 < 1.0) snprintf(r.tela[0][1], TAM_TEXTO_LCD, "%.3f L", totalM3 * 1000.0);
  else snprintf(r.tela[0][1], TAM_TEXTO_LCD, "%.1f L", totalM3 * 1000.0);
  textoComContador(r.tela[1][0], "Vazao", LARGURA_CONTADOR_L1, 2, 3);
  if (falhaPeriodo) snprintf(r.tela[1][1], TAM_TEXTO_LCD, "SEM LEITURA");
  else snprintf(r.tela[1][1], TAM_TEXTO_LCD, "%.2f L/min", vazaoM3h * 1000.0 / 60.0);
  if (falhaPeriodo) snprintf(tmp, sizeof(tmp), "Sinal --");
  else snprintf(tmp, sizeof(tmp), "Sinal %u", qualidade);
  textoComContador(r.tela[2][0], tmp, LARGURA_CONTADOR_L1, 3, 3);
  if (falhaComunicacao) snprintf(r.tela[2][1], TAM_TEXTO_LCD, "Sem Modbus");
  else snprintf(r.tela[2][1], TAM_TEXTO_LCD, "Erro %04X", codigoErro);
}

bool CalculoUltrassom::falhaAtiva(uint8_t i) const {
  if (i == 0) return falhaComunicacao;
  if (i == 1) return falhaMedidor;
  return false;
}
