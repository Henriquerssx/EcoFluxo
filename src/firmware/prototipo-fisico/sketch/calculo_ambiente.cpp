#include <math.h>
#include <stdio.h>
#include "calculo_ambiente.h"

void CalculoAmbiente::captura(bool lida, float t, float u, bool janelaAtrasada) {
  bool ok = lida && !isnan(t) && !isnan(u) && t >= TEMP_MIN_C && t <= TEMP_MAX_C &&
            u >= UMID_MIN && u <= UMID_MAX;
  if (ok) {
    temp = t;
    umidade = u;
  }
  falhaSensor = !ok;
  falhaPeriodo = janelaAtrasada || falhaSensor;
}

void CalculoAmbiente::fecha(Leitura& r) const {
  r.falha = falhaPeriodo;
  // Em falha, grava os ultimos valores validos com STATUS_SENSOR_FAULT (RN08). A temperatura
  // e sempre a ultima medicao do periodo: e o tipoRestauro (so recupera amostra e boot_id).
  r.n = 0;
  r.med[r.n++] = {"umidade_relativa", "%", umidade, 1, 0};
  r.med[r.n++] = {"temperatura_ambiente", "C", temp, 1, 0};

  // Uma tela: "Temp. e umidade" / "24.3 C  55%" (com o simbolo de grau). Pior caso: "-40.0 C  100%".
  r.nTelas = 1;
  snprintf(r.tela[0][0], TAM_TEXTO_LCD, "Temp. e umidade");
  if (falhaPeriodo) snprintf(r.tela[0][1], TAM_TEXTO_LCD, "SEM LEITURA");
  else snprintf(r.tela[0][1], TAM_TEXTO_LCD, "%.1f" GRAU_LCD "C  %.0f%%", temp, umidade);
}
