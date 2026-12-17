#pragma once
#include <stddef.h>
#include <stdint.h>
#include "formato.h"

// Leitura das linhas do CSV de um sensor e busca por amostra, sem Arduino.h nem cartao
// (testes/testes_busca.cpp). armazenamento.cpp liga estas funcoes ao arquivo do cartao microSD.

enum ResultadoLinha : uint8_t {
  LINHA_OK,         // linha completa e valida
  LINHA_INVALIDA,   // linha completa, mas corrompida ou de outro sensor: pular
  LINHA_FIM,        // nao ha linha completa a partir do offset (fim do arquivo ou linha em escrita)
  LINHA_ERRO        // cartao indisponivel ou erro de leitura: tentar depois
};

// Arquivo aberto para leitura (no firmware, o File do cartao; nos testes, um texto na memoria).
class ArquivoCsv {
 public:
  virtual bool posiciona(uint32_t offset) = 0;
  virtual size_t le(uint8_t* destino, size_t n) = 0;   // bytes lidos (0 em erro)
  virtual int leByte() = 0;                            // -1 em erro ou fim

 protected:
  ~ArquivoCsv() = default;
};

// Le a linha que comeca em offset num arquivo de tamanho tam, sem interpretar os campos.
// LINHA_OK: buf (TAM_LINHA_CSV + 1 bytes) termina em zero (sem '\n' nem '\r') e *prox aponta a
// linha seguinte. Linha maior que o buffer: LINHA_INVALIDA, com *prox depois do proximo '\n'.
ResultadoLinha leLinhaBruta(ArquivoCsv& f, uint32_t tam, uint32_t offset, char* buf,
                            uint32_t* prox);

// leLinhaBruta e interpretaLinha (formato.h): LINHA_INVALIDA se a linha completa nao for uma
// linha valida deste dispositivo e deste sensor.
ResultadoLinha leLinhaCsv(ArquivoCsv& f, uint32_t tam, uint32_t offset, const char* sensorId,
                          char* buf, LinhaCsv& l, uint32_t* prox);

// O CSV de um sensor, visto pela busca.
class FonteCsv {
 public:
  virtual uint32_t tamanho() const = 0;
  // Posiciona a leitura byte a byte em offset (abre o arquivo se preciso). false: indisponivel.
  virtual bool posiciona(uint32_t offset) = 0;
  virtual int leByte() = 0;   // -1 em erro ou fim
  // A linha que comeca em offset (leLinhaCsv, mais a verificacao do cartao).
  virtual ResultadoLinha linha(uint32_t offset, char* buf, LinhaCsv& l, uint32_t* prox) = 0;

 protected:
  ~FonteCsv() = default;
};

// Offset da primeira linha com amostra >= alvo (busca binaria e, no trecho curto, linear; linhas
// invalidas sao puladas e o cabecalho e ignorado). Sem essa linha, devolve o fim do arquivo. Em
// erro de leitura, devolve o inicio de linha onde a busca parou (as linhas antes dele tem amostra
// menor que o alvo).
// aCadaVolta (pode ser nullptr) e chamada uma vez por volta dos dois lacos: o firmware alimenta o
// watchdog nela. Os dois lacos sempre avancam (a busca binaria reduz o trecho; a linear passa para
// a linha seguinte), e por isso terminam mesmo com o cartao respondendo devagar.
uint32_t buscaAmostraCsv(FonteCsv& f, uint32_t alvo, void (*aCadaVolta)());
