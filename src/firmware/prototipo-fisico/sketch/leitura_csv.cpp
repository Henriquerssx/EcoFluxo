#include "leitura_csv.h"

ResultadoLinha leLinhaBruta(ArquivoCsv& f, uint32_t tam, uint32_t offset, char* buf,
                            uint32_t* prox) {
  if (offset >= tam) return LINHA_FIM;
  if (!f.posiciona(offset)) return LINHA_ERRO;
  uint32_t resta = tam - offset;
  size_t pedir = resta < TAM_LINHA_CSV ? resta : TAM_LINHA_CSV;
  size_t n = f.le((uint8_t*)buf, pedir);
  if (n == 0) return LINHA_ERRO;
  size_t fim = 0;
  while (fim < n && buf[fim] != '\n') fim++;
  if (fim == n) {
    if (n < TAM_LINHA_CSV) return LINHA_FIM;   // ultima linha ainda sem '\n' (em escrita ou cortada)
    // Linha maior que o buffer: e corrompida. Pula ate o proximo '\n'.
    uint32_t pos = offset + n;
    while (pos < tam) {
      int c = f.leByte();
      if (c < 0) return LINHA_ERRO;
      pos++;
      if (c == '\n') {
        *prox = pos;
        return LINHA_INVALIDA;
      }
    }
    return LINHA_FIM;   // sem '\n' ate o fim: espera o resto da linha
  }
  *prox = offset + fim + 1;
  buf[fim] = 0;
  if (fim > 0 && buf[fim - 1] == '\r') buf[fim - 1] = 0;   // cabecalho gravado com println
  return LINHA_OK;
}

ResultadoLinha leLinhaCsv(ArquivoCsv& f, uint32_t tam, uint32_t offset, const char* sensorId,
                          char* buf, LinhaCsv& l, uint32_t* prox) {
  ResultadoLinha r = leLinhaBruta(f, tam, offset, buf, prox);
  if (r != LINHA_OK) return r;
  return interpretaLinha(buf, sensorId, l) ? LINHA_OK : LINHA_INVALIDA;
}

// Primeira linha valida a partir de *offset (pula ate 8 invalidas). true se achou.
static bool proximaValida(FonteCsv& f, uint32_t* offset, char* buf, LinhaCsv& l, uint32_t* prox) {
  for (uint8_t i = 0; i < 8; i++) {
    ResultadoLinha r = f.linha(*offset, buf, l, prox);
    if (r == LINHA_OK) return true;
    if (r != LINHA_INVALIDA) return false;
    *offset = *prox;
  }
  return false;
}

uint32_t buscaAmostraCsv(FonteCsv& f, uint32_t alvo, void (*aCadaVolta)()) {
  char buf[TAM_LINHA_CSV + 1];
  LinhaCsv l;
  uint32_t prox;
  uint32_t lo = 0, hi = f.tamanho();   // lo e sempre inicio de linha; a resposta fica em [lo, hi]
  while (hi - lo > 2 * TAM_LINHA_CSV) {
    if (aCadaVolta) aCadaVolta();
    uint32_t meio = lo + (hi - lo) / 2;
    // Inicio da linha seguinte ao meio.
    if (!f.posiciona(meio)) return lo;
    uint32_t s = meio;
    int c;
    do {
      c = f.leByte();
      s++;
    } while (c >= 0 && c != '\n' && s < hi);
    if (c != '\n' || s >= hi) {
      hi = meio;
      continue;
    }
    uint32_t o = s;
    if (!proximaValida(f, &o, buf, l, &prox) || o >= hi) {
      hi = meio;
      continue;
    }
    if (l.amostra < alvo) lo = o;
    else hi = o;
  }
  // Trecho curto: busca linear a partir de lo.
  uint32_t o = lo;
  while (o < f.tamanho()) {
    if (aCadaVolta) aCadaVolta();
    ResultadoLinha r = f.linha(o, buf, l, &prox);
    if (r == LINHA_OK && l.amostra >= alvo) return o;
    if (r != LINHA_OK && r != LINHA_INVALIDA) return o;   // fim (linha em escrita) ou erro
    o = prox;
  }
  return o;
}
