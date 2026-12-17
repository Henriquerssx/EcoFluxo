#include <ctype.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <strings.h>
#include "config.h"
#include "formato.h"

const char STATUS_NORMAL[] = "STATUS_NORMAL";
const char STATUS_FALHA[]  = "STATUS_SENSOR_FAULT";

namespace {

// Campos de uma medicao ja prontos para o JSON (individual ou item do lote).
struct Campos {
  uint32_t amostra;
  uint32_t boot;
  uint32_t uptimeS;
  uint32_t pulsos;
  bool horaValida;
  bool falha;
  const char* timestamp;
  const char* tipo;
  const char* valor;
  const char* unidade;
};

// true se o texto ja e um numero JSON valido (ex.: "-12.30", "0").
bool numeroJson(const char* s) {
  if (*s == '-') s++;
  if (!isdigit((unsigned char)*s)) return false;
  while (isdigit((unsigned char)*s)) s++;
  if (*s == '.') {
    s++;
    if (!isdigit((unsigned char)*s)) return false;
    while (isdigit((unsigned char)*s)) s++;
  }
  return *s == 0;
}

// true se o texto e NaN ou infinito como o printf grava ("nan", "-nan", "inf", "-inf").
bool naoFinito(const char* s) {
  if (*s == '-' || *s == '+') s++;
  return strcasecmp(s, "nan") == 0 || strcasecmp(s, "inf") == 0;
}

// NaN e infinito nao existem em JSON: viram 0, com STATUS_SENSOR_FAULT (o CSV continua com "nan").
// false se o valor nao for numero nem NaN/infinito (linha corrompida).
bool valorParaJson(Campos& c) {
  if (numeroJson(c.valor)) return true;
  if (!naoFinito(c.valor)) return false;
  c.valor = "0";
  c.falha = true;
  return true;
}

// Linha deste boot gravada sem hora: recebe a hora recalculada pelo uptime, se houver.
bool camposDaLinha(const LinhaCsv& l, const char* horaRecalculada, Campos& c) {
  c.amostra = l.amostra;
  c.boot = l.boot;
  c.uptimeS = l.uptimeS;
  c.pulsos = l.pulsos;
  c.horaValida = l.horaValida;
  c.falha = strcmp(l.status, STATUS_FALHA) == 0;
  c.timestamp = l.timestamp;
  c.tipo = l.tipo;
  c.valor = l.valor;
  c.unidade = l.unidade;
  if (!valorParaJson(c)) return false;
  if (!c.horaValida && horaRecalculada) {
    c.timestamp = horaRecalculada;
    c.horaValida = true;
  }
  return true;
}

// Os textos (ids, tipos, unidades e timestamp) sao constantes do firmware ou passaram pela
// conferencia de interpretaLinha, sem aspas nem barras: nao precisam de escape.
bool escreveJson(char* destino, size_t tamanho, const char* sensorId, const Campos& c) {
  int n = snprintf(destino, tamanho,
                   "{\"device_id\":\"%s\",\"sensor_id\":\"%s\",\"timestamp_coleta\":\"%s\","
                   "\"tipo_medicao\":\"%s\",\"valor\":%s,\"unidade\":\"%s\",\"status\":\"%s\","
                   "\"pulsos\":%lu,\"amostra\":%lu,\"boot_id\":%lu,\"uptime_s\":%lu,"
                   "\"hora_valida\":%s}",
                   DEVICE_ID, sensorId, c.timestamp, c.tipo, c.valor, c.unidade,
                   c.falha ? STATUS_FALHA : STATUS_NORMAL, (unsigned long)c.pulsos,
                   (unsigned long)c.amostra, (unsigned long)c.boot, (unsigned long)c.uptimeS,
                   c.horaValida ? "true" : "false");
  return n > 0 && (size_t)n < tamanho;   // truncado seria JSON invalido: nao publica
}

// true se o campo e um numero inteiro sem sinal (so digitos, ao menos um, cabe em 32 bits).
bool soDigitos(const char* s) {
  uint8_t n = 0;
  for (; *s; s++, n++) {
    if (*s < '0' || *s > '9' || n >= 10) return false;
  }
  return n > 0;
}

// true se o texto pode ir entre aspas no JSON sem escape (sem aspas, barra invertida nem
// caractere de controle) e tem no maximo max caracteres.
bool textoSeguro(const char* s, size_t max) {
  size_t n = 0;
  for (; *s; s++, n++) {
    if (n >= max || *s == '"' || *s == '\\' || (uint8_t)*s < 0x20) return false;
  }
  return true;
}

}  // namespace

// ---------- CSV ----------

int escreveLinhaCsv(char* destino, size_t tamanho, const char* sensorId, const LinhaCsv& l) {
  int n = snprintf(destino, tamanho, "%lu,%lu,%lu,%s,%d,%s,%s,%s,%s,%s,%s,%lu\n",
                   (unsigned long)l.amostra, (unsigned long)l.boot, (unsigned long)l.uptimeS,
                   l.timestamp, l.horaValida ? 1 : 0, DEVICE_ID, sensorId, l.tipo, l.valor,
                   l.unidade, l.status, (unsigned long)l.pulsos);
  return n > 0 && (size_t)n < tamanho ? n : 0;
}

int linhaCsvDaMedicao(char* destino, size_t tamanho, const Ciclo& c, uint32_t boot,
                      const char* sensorId, bool falha, const Medicao& m) {
  char valor[TAM_VALOR_CSV];
  snprintf(valor, sizeof(valor), "%.*f", m.casas, m.valor);
  LinhaCsv l;
  l.amostra = c.amostra;
  l.boot = boot;
  l.uptimeS = c.uptimeS;
  l.pulsos = m.pulsos;
  l.horaValida = c.horaValida;
  l.timestamp = c.timestamp;
  l.tipo = m.tipo;
  l.valor = valor;
  l.unidade = m.unidade;
  l.status = falha ? STATUS_FALHA : STATUS_NORMAL;
  return escreveLinhaCsv(destino, tamanho, sensorId, l);
}

// Separa os campos sem strtok, para preservar campos vazios.
bool interpretaLinha(char* linha, const char* sensorId, LinhaCsv& l) {
  char* campo[NUM_CAMPOS_CSV];
  uint8_t n = 0;
  campo[n++] = linha;
  for (char* c = linha; *c; c++) {
    if (*c == ',') {
      *c = 0;
      if (n >= NUM_CAMPOS_CSV) return false;
      campo[n++] = c + 1;
    }
  }
  if (n != NUM_CAMPOS_CSV) return false;
  // amostra, boot_id, uptime_s e pulsos: inteiros; hora_valida: 0 ou 1.
  if (!soDigitos(campo[0]) || !soDigitos(campo[1]) || !soDigitos(campo[2]) ||
      !soDigitos(campo[11])) return false;
  if (strcmp(campo[4], "0") != 0 && strcmp(campo[4], "1") != 0) return false;
  if (strcmp(campo[5], DEVICE_ID) != 0 || strcmp(campo[6], sensorId) != 0) return false;
  if (strcmp(campo[10], STATUS_NORMAL) != 0 && strcmp(campo[10], STATUS_FALHA) != 0) return false;
  // Textos que vao para o JSON: timestamp (cabe em Ciclo::timestamp), tipo, valor e unidade.
  if (!textoSeguro(campo[3], 25) || !textoSeguro(campo[7], 50) || !textoSeguro(campo[8], 23) ||
      !textoSeguro(campo[9], 20) || !campo[7][0] || !campo[8][0] || !campo[9][0]) return false;
  l.amostra = strtoul(campo[0], nullptr, 10);
  l.boot = strtoul(campo[1], nullptr, 10);
  l.uptimeS = strtoul(campo[2], nullptr, 10);
  l.horaValida = campo[4][0] == '1';
  l.timestamp = campo[3];
  l.tipo = campo[7];
  l.valor = campo[8];
  l.unidade = campo[9];
  l.status = campo[10];
  l.pulsos = strtoul(campo[11], nullptr, 10);
  return true;
}

bool ultimaLinhaDoTipo(const char* cauda, size_t n, bool inicioDoArquivo, const char* sensorId,
                       const char* tipo, char* linha, LinhaCsv& l) {
  // Descarta o trecho final sem '\n': e uma linha cortada (ex.: queda de energia durante a escrita).
  size_t fim = n;
  while (fim > 0 && cauda[fim - 1] != '\n') fim--;

  while (fim > 0) {
    while (fim > 0 && (cauda[fim - 1] == '\n' || cauda[fim - 1] == '\r')) fim--;
    if (fim == 0) break;
    size_t ini = fim;
    while (ini > 0 && cauda[ini - 1] != '\n') ini--;
    // Primeira linha de uma cauda que comeca no meio do arquivo: pode estar cortada no inicio.
    if (ini == 0 && !inicioDoArquivo) break;

    size_t len = fim - ini;
    if (len < TAM_LINHA_CSV) {
      memcpy(linha, cauda + ini, len);
      linha[len] = 0;
      // Linha invalida e ignorada: a busca continua na linha anterior.
      if (interpretaLinha(linha, sensorId, l) && strcmp(l.tipo, tipo) == 0) return true;
    }
    fim = ini;
  }
  return false;
}

// ---------- JSON ----------

bool jsonDaMedicao(char* destino, size_t tamanho, const Ciclo& c, uint32_t boot,
                   const char* sensorId, bool falha, const Medicao& m) {
  char valor[TAM_VALOR_RAM];
  snprintf(valor, sizeof(valor), "%.*f", m.casas, m.valor);
  Campos k;
  k.amostra = c.amostra;
  k.boot = boot;
  k.uptimeS = c.uptimeS;
  k.pulsos = m.pulsos;
  k.horaValida = c.horaValida;
  k.falha = falha;
  k.timestamp = c.timestamp;
  k.tipo = m.tipo;
  k.valor = valor;
  k.unidade = m.unidade;
  if (!valorParaJson(k)) return false;
  return escreveJson(destino, tamanho, sensorId, k);
}

bool jsonDaLinha(char* destino, size_t tamanho, const char* sensorId, const LinhaCsv& l,
                 const char* horaRecalculada) {
  Campos k;
  if (!camposDaLinha(l, horaRecalculada, k)) return false;
  return escreveJson(destino, tamanho, sensorId, k);
}

int itemLoteDaLinha(char* destino, size_t tamanho, const LinhaCsv& l, const char* horaRecalculada) {
  Campos k;
  if (!camposDaLinha(l, horaRecalculada, k)) return -1;
  int n = snprintf(destino, tamanho, "[%lu,%lu,%lu,\"%s\",%d,\"%s\",%s,\"%s\",\"%s\",%lu]",
                   (unsigned long)k.amostra, (unsigned long)k.boot, (unsigned long)k.uptimeS,
                   k.timestamp, k.horaValida ? 1 : 0, k.tipo, k.valor, k.unidade,
                   k.falha ? STATUS_FALHA : STATUS_NORMAL, (unsigned long)k.pulsos);
  return n > 0 && (size_t)n < tamanho ? n : 0;
}

int cabecalhoLote(char* destino, size_t tamanho, const char* sensorId) {
  int n = snprintf(destino, tamanho,
                   "{\"device_id\":\"%s\",\"sensor_id\":\"%s\",\"colunas\":[\"amostra\",\"boot_id\","
                   "\"uptime_s\",\"timestamp_coleta\",\"hora_valida\",\"tipo_medicao\",\"valor\","
                   "\"unidade\",\"status\",\"pulsos\"],\"linhas\":[",
                   DEVICE_ID, sensorId);
  return n > 0 && (size_t)n < tamanho ? n : 0;
}
