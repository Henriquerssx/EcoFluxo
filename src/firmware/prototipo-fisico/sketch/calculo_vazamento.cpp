#include <stdio.h>
#include "calculo_vazamento.h"

void CalculoVazamento::captura(bool adcOk, uint16_t mediaMv, uint16_t minMv, uint16_t maxMv,
                               bool janelaAtrasada) {
  if (adcOk) sinal = mediaMv;

  // Falha: ADC ocupado alem do prazo, sinal instavel (sensor solto), sinal acima do maximo
  // (sinal em curto com a alimentacao) ou janela muito atrasada (amostra perdida).
  falhaSensor = !adcOk || (uint16_t)(maxMv - minMv) > VARIACAO_MAX_MV || sinal > SINAL_MAX_MV;
  falhaPeriodo = janelaAtrasada || falhaSensor;
  if (falhaPeriodo) return;   // mantem o estado anterior

  if (sinal >= LIMIAR_MOLHADO_MV) molhado_ = true;
  else if (sinal < LIMIAR_SECO_MV) molhado_ = false;
}

void CalculoVazamento::fecha(Leitura& r) const {
  r.falha = falhaPeriodo;
  r.n = 2;
  r.med[0] = {"sinal_vazamento", "mV", (float)sinal, 0, 0};
  // Ultima medicao do periodo: e o tipoRestauro (so recupera amostra e boot_id).
  r.med[1] = {"vazamento_detectado", "bool", molhado_ ? 1.0f : 0.0f, 0, 0};

  // Uma tela: o nome na linha 1 (em maiusculas com "!" quando detecta agua) e o estado com o
  // sinal na linha 2. Pior caso: "MOLHADO 3300 mV" (15 colunas).
  r.nTelas = 1;
  snprintf(r.tela[0][0], TAM_TEXTO_LCD, "%s", !falhaPeriodo && molhado_ ? "VAZAMENTO!" : "Vazamento");
  if (falhaPeriodo) snprintf(r.tela[0][1], TAM_TEXTO_LCD, falhaSensor ? "FALHA SENSOR" : "SEM LEITURA");
  else snprintf(r.tela[0][1], TAM_TEXTO_LCD, "%s %u mV", molhado_ ? "MOLHADO" : "Seco", sinal);
}
