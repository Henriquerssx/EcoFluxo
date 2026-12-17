#include <stdio.h>
#include "calculo_agua.h"

void CalculoAgua::captura(uint32_t contador, uint32_t decorridoMs, bool janelaAtrasada) {
  deltaPeriodo = contador - pulsosAnterior;   // seguro contra estouro do contador
  pulsosAnterior = contador;

  float seg = decorridoMs / 1000.0f;
  vazaoPeriodo = deltaPeriodo / (PULSOS_POR_SEG_POR_LMIN * seg);   // L/min

  // Falha: vazao acima da faixa fisica do sensor ou janela muito atrasada (amostra perdida).
  falhaVazao = vazaoPeriodo > VAZAO_MAX_LMIN;
  falhaPeriodo = janelaAtrasada || falhaVazao;
  if (!falhaPeriodo) pulsosValidosBoot += deltaPeriodo;   // RN08, RP14: leitura com falha fora do total
}

void CalculoAgua::fecha(Leitura& r) const {
  uint32_t totalPulsos = pulsosValidosBase + pulsosValidosBoot;
  float volPeriodo = deltaPeriodo / PULSOS_POR_LITRO;
  float volTotal = totalPulsos / PULSOS_POR_LITRO;

  r.falha = falhaPeriodo;
  r.n = 3;
  r.med[0] = {"vazao_instantanea", "L/min", vazaoPeriodo, 2, deltaPeriodo};
  r.med[1] = {"volume_periodo", "L", volPeriodo, 3, deltaPeriodo};
  r.med[2] = {"volume_acumulado", "L", volTotal, 3, totalPulsos};

  // Telas (padrao em sensor.h), as mesmas do medidor ultrassonico:
  //   1 "Agua total   1/2" / "12.345 L"   (acumulado; em falha continua o ultimo total)
  //   2 "Vazao        2/2" / "1.25 L/min"
  // O volume do ciclo continua indo para a plataforma; sai so do display.
  r.nTelas = 2;
  textoComContador(r.tela[0][0], "Agua total", LARGURA_CONTADOR_L1, 1, 2);
  snprintf(r.tela[0][1], TAM_TEXTO_LCD, "%.3f L", volTotal);
  textoComContador(r.tela[1][0], "Vazao", LARGURA_CONTADOR_L1, 2, 2);
  if (falhaPeriodo) snprintf(r.tela[1][1], TAM_TEXTO_LCD, "SEM LEITURA");
  else snprintf(r.tela[1][1], TAM_TEXTO_LCD, "%.2f L/min", vazaoPeriodo);
}
