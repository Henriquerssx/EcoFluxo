#include <math.h>
#include <stdio.h>
#include "calculo_vibracao.h"

void AmostrasVibracao::somaBloco(const uint8_t* bloco, uint8_t tam) {
  for (uint8_t i = 0; i + CalculoVibracao::BYTES_AMOSTRA <= tam; i += CalculoVibracao::BYTES_AMOSTRA) {
    for (uint8_t e = 0; e < 3; e++) {
      int16_t v = (int16_t)((bloco[i + 2 * e] << 8) | bloco[i + 2 * e + 1]);
      if (v == INT16_MAX || v == INT16_MIN) saturadas++;
      soma[e] += v;
      somaQuad[e] += (int32_t)v * v;
    }
    n++;
  }
}

void JanelaVibracao::acrescenta(const AmostrasVibracao& v, uint16_t causasVolta) {
  causas |= causasVolta;
  saturadas += v.saturadas;
  if (v.n > 0 && amostras + v.n <= CalculoVibracao::MAX_AMOSTRAS_JANELA) {
    amostras += v.n;
    for (uint8_t e = 0; e < 3; e++) {
      soma[e] += v.soma[e];
      somaQuad[e] += v.somaQuad[e];
    }
  }
}

static const char* const NOMES_CAUSA[CalculoVibracao::NUM_CAUSAS] = {
  "sem resposta no I2C", "chip nao reconhecido", "configuracao perdida (chip reiniciou)",
  "FIFO estourou", "poucas amostras", "saturado (acima de 16 g)", "valor congelado",
  "gravidade fora da faixa", "temperatura interna fora da faixa",
};

const char* CalculoVibracao::nomeCausa(uint8_t i) {
  return i < NUM_CAUSAS ? NOMES_CAUSA[i] : "";
}

float CalculoVibracao::temperaturaDoChip(uint8_t alto, uint8_t baixo) {
  return (int16_t)((alto << 8) | baixo) / 340.0f + 36.53f;
}

void CalculoVibracao::captura(const JanelaVibracao& j, bool conectado, uint16_t motivoConexao,
                              uint32_t decorridoMs, bool janelaAtrasada) {
  uint32_t n = j.amostras;
  uint16_t c = j.causas;
  if (j.saturadas >= MIN_AMOSTRAS_SATURADAS) c |= CAUSA_SATURACAO;

  if (!conectado) {
    c |= motivoConexao;
  } else if (n < (uint32_t)(FRACAO_MIN_AMOSTRAS * AMOSTRAS_POR_S * decorridoMs / 1000.0f)) {
    c |= CAUSA_POUCAS;
  }

  // Com amostras, os valores sao calculados mesmo em falha: vao gravados com a flag, como
  // registro bruto (RF06). Sem amostras, ficam os ultimos valores.
  if (n >= 2) {
    double somaVar = 0, somaMedia2 = 0;
    for (uint8_t e = 0; e < 3; e++) {
      // n*somaQuad - soma^2 = n^2 x variancia, exato em 64 bits ate MAX_AMOSTRAS_JANELA.
      int64_t num = (int64_t)n * j.somaQuad[e] - j.soma[e] * j.soma[e];
      if (num <= 0) {
        c |= CAUSA_CONGELADO;   // um acelerometro real sempre tem ruido
        num = 0;
      }
      double var = (double)num / ((double)n * n);
      rmsEixo[e] = (float)(sqrt(var) / LSB_POR_G);
      somaVar += var;
      double media = (double)j.soma[e] / n;
      somaMedia2 += media * media;
    }
    rmsResultante = (float)(sqrt(somaVar) / LSB_POR_G);
    gravidadeG = (float)(sqrt(somaMedia2) / LSB_POR_G);
    if (gravidadeG < GRAVIDADE_MIN_G || gravidadeG > GRAVIDADE_MAX_G) c |= CAUSA_GRAVIDADE;
  }

  causas = c;
  falhaPeriodo = janelaAtrasada || causas != 0;
}

// Valor de um eixo em 4 colunas, para os tres eixos caberem numa linha com a unidade: abaixo de 1 g sem
// o zero ("0.010" vira ".010"), de 1 a 10 g com duas casas ("1.23"), acima com uma ("12.3").
static void eixo4(char* destino, float v) {
  if (v < 0.9995f) snprintf(destino, 6, ".%03d", (int)lroundf(v * 1000.0f));
  else if (v < 9.995f) snprintf(destino, 6, "%.2f", v);
  else snprintf(destino, 6, "%.1f", v > 99.9f ? 99.9f : v);
}

void CalculoVibracao::fecha(Leitura& r) const {
  r.falha = falhaPeriodo;
  r.n = 4;
  r.med[0] = {"vibracao_rms_x", "g", rmsEixo[0], 3, 0};
  r.med[1] = {"vibracao_rms_y", "g", rmsEixo[1], 3, 0};
  r.med[2] = {"vibracao_rms_z", "g", rmsEixo[2], 3, 0};
  // Ultima medicao do periodo: e o tipoRestauro (so recupera amostra e boot_id).
  r.med[3] = {"vibracao_rms", "g", rmsResultante, 3, 0};

  // Telas (padrao em sensor.h):
  //   1 "Vibracao     1/3" / "0.012 g"            (vibracao total, RMS)
  //   2 "Vibracao XYZ 2/3" / ".010 .008 .005 g"   (por eixo, X Y Z nessa ordem; ".010" = 0,010 g)
  //   3 "Gravidade 1.00 g" / "NORMAL       3/3"   (ajuste: com o equipamento parado, perto de 1,00)
  // Na tela 2 cada eixo ocupa 4 colunas (eixo4); na 3, de 10 g para cima, uma casa a menos.
  r.nTelas = 3;
  textoComContador(r.tela[0][0], "Vibracao", LARGURA_CONTADOR_L1, 1, 3);
  if (falhaPeriodo) snprintf(r.tela[0][1], TAM_TEXTO_LCD, "SEM LEITURA");
  else snprintf(r.tela[0][1], TAM_TEXTO_LCD, "%.3f g", rmsResultante);

  textoComContador(r.tela[1][0], "Vibracao XYZ", LARGURA_CONTADOR_L1, 2, 3);
  char ex[6], ey[6], ez[6];
  eixo4(ex, rmsEixo[0]);
  eixo4(ey, rmsEixo[1]);
  eixo4(ez, rmsEixo[2]);
  snprintf(r.tela[1][1], TAM_TEXTO_LCD, "%s %s %s g", ex, ey, ez);

  snprintf(r.tela[2][0], TAM_TEXTO_LCD, gravidadeG < 9.995f ? "Gravidade %.2f g" : "Gravidade %.1f g", gravidadeG);
  const char* estado = (causas & GRUPO_COMUNICACAO) ? "FALHA I2C"
                     : (causas & GRUPO_SATURACAO)   ? "SATURADO"
                     : (causas & GRUPO_IMPLAUSIVEL) ? "IMPLAUSIVEL"
                     : falhaPeriodo                 ? "FALHA JANELA" : "NORMAL";
  textoComContador(r.tela[2][1], estado, LARGURA_CONTADOR_L2, 3, 3);
}

bool CalculoVibracao::falhaAtiva(uint8_t i) const {
  if (i == 0) return causas & GRUPO_COMUNICACAO;
  if (i == 1) return causas & GRUPO_SATURACAO;
  if (i == 2) return causas & GRUPO_IMPLAUSIVEL;
  return false;
}
