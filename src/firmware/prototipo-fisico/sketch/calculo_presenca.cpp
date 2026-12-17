#include <stdio.h>
#include "calculo_presenca.h"

bool DetectorPassagem::distancia(uint16_t mm) {
  bool perto = mm < LIMIAR_MM;
  bool longe = mm >= SEM_ALVO_MM || mm > LIMIAR_MM + HISTERESE_MM;
  if ((!ocupado && perto) || (ocupado && longe)) {
    if (++seguidas >= AMOSTRAS_CONFIRMA) {
      ocupado = !ocupado;
      seguidas = 0;
      return ocupado;   // conta na chegada ao feixe
    }
  } else {
    seguidas = 0;
  }
  return false;
}

void CalculoPresenca::captura(const JanelaPresenca& j, bool conectado, uint16_t ultimaMm,
                              bool janelaAtrasada) {
  passagens = j.passagens;
  distanciaMm = ultimaMm;
  // Falha (STATUS_SENSOR_FAULT): sensor sem resposta, erro de leitura ou nenhuma leitura na
  // janela (passagens podem ter sido perdidas), ou janela atrasada.
  falhaSensor = !conectado || j.erro || j.leituras == 0;
  falhaPeriodo = janelaAtrasada || falhaSensor;
}

void CalculoPresenca::fecha(Leitura& r) const {
  r.falha = falhaPeriodo;
  r.n = 1;
  // Unica medicao do periodo: e tambem o tipoRestauro (so recupera amostra e boot_id).
  // Em falha, grava as passagens contadas ate o erro, com STATUS_SENSOR_FAULT (RN08).
  r.med[0] = {"passagens", "un", (float)passagens, 0, 0};

  // Uma tela: passagens do periodo na linha 1 (contagem, sem unidade) e a ultima distancia na
  // linha 2 (calibracao). Pior caso: "Passagens 65535" e "Distancia 7999mm" (16 colunas; de SEM_ALVO_MM para cima vira "Distancia --").
  r.nTelas = 1;
  if (falhaPeriodo) snprintf(r.tela[0][0], TAM_TEXTO_LCD, "Passagens --");
  else snprintf(r.tela[0][0], TAM_TEXTO_LCD, "Passagens %u", passagens);
  if (falhaSensor || distanciaMm >= DetectorPassagem::SEM_ALVO_MM) {
    snprintf(r.tela[0][1], TAM_TEXTO_LCD, "Distancia --");
  } else {
    snprintf(r.tela[0][1], TAM_TEXTO_LCD, "Distancia %umm", distanciaMm);
  }
}
