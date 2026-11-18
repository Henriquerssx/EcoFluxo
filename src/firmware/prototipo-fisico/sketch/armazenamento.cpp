#include <Arduino.h>
#include <SPI.h>
#include <SD.h>
#include <string.h>
#include "armazenamento.h"

// Pinos do modulo microSD (SPI padrao VSPI do ESP32)
const uint8_t SD_CS   = 5;
const uint8_t SD_SCK  = 18;
const uint8_t SD_MISO = 19;
const uint8_t SD_MOSI = 23;

// Cada sensor grava no seu proprio arquivo (Sensor::arquivo), todos com o mesmo cabecalho.
// O /dados.csv antigo tem outro esquema de colunas e nao e alterado.
const char CSV_CABECALHO[] =
  "amostra,boot_id,uptime_s,timestamp_coleta,hora_valida,device_id,sensor_id,"
  "tipo_medicao,valor,unidade,status,pulsos";

// PENDENTE: identificador ainda nao definido pela equipe.
const char DEVICE_ID[] = "DEVICE_PENDENTE";

const char STATUS_NORMAL[] = "STATUS_NORMAL";
const char STATUS_FALHA[]  = "STATUS_SENSOR_FAULT";

// Bytes lidos do fim do CSV de um sensor para restaurar a contagem: o ciclo dele deve caber.
const size_t TAM_CAUDA = 200 + 400;
const uint8_t NUM_CAMPOS = 12;

bool sdOk = false;
bool gravacaoIncompleta = false;
uint32_t amostraBase = 0;

static bool restaurado = false;
static uint32_t bootId = 0;

// true se o campo e um numero inteiro sem sinal (so digitos, ao menos um, cabe em 32 bits).
static bool soDigitos(const char* s) {
  uint8_t n = 0;
  for (; *s; s++, n++) {
    if (*s < '0' || *s > '9' || n >= 10) return false;
  }
  return n > 0;
}

// Separa a linha em campos (sem strtok, para preservar campos vazios) e confere se ela e uma
// linha valida deste dispositivo e deste sensor, para que uma linha corrompida no cartao nao
// vire um total absurdo na restauracao.
// Devolve a amostra, o boot_id, o tipo_medicao (aponta para dentro de linha) e os pulsos.
static bool interpretaLinha(char* linha, const char* sensorId, uint32_t* amostra, uint32_t* boot,
                            const char** tipo, uint32_t* pulsosLinha) {
  char* campo[NUM_CAMPOS];
  uint8_t n = 0;
  campo[n++] = linha;
  for (char* c = linha; *c; c++) {
    if (*c == ',') {
      *c = 0;
      if (n >= NUM_CAMPOS) return false;
      campo[n++] = c + 1;
    }
  }
  if (n != NUM_CAMPOS) return false;
  // amostra, boot_id, uptime_s e pulsos: inteiros; hora_valida: 0 ou 1.
  if (!soDigitos(campo[0]) || !soDigitos(campo[1]) || !soDigitos(campo[2]) ||
      !soDigitos(campo[11])) return false;
  if (strcmp(campo[4], "0") != 0 && strcmp(campo[4], "1") != 0) return false;
  if (strcmp(campo[5], DEVICE_ID) != 0 || strcmp(campo[6], sensorId) != 0) return false;
  if (strcmp(campo[10], STATUS_NORMAL) != 0 && strcmp(campo[10], STATUS_FALHA) != 0) return false;
  *amostra = strtoul(campo[0], nullptr, 10);
  *boot = strtoul(campo[1], nullptr, 10);
  *tipo = campo[7];
  *pulsosLinha = strtoul(campo[11], nullptr, 10);
  return true;
}

// Le o fim do CSV do sensor e procura, de tras para frente, a ultima linha completa do seu
// tipoRestauro. Assim a contagem sobrevive a reinicios sem gravar nada na flash do ESP32.
// Devolve a amostra e o boot_id dessa linha; o sensor recebe o seu estado (Sensor::restaura).
static bool restauraSensor(const Sensor* sensor, uint32_t* amostra, uint32_t* boot) {
  File f = SD.open(sensor->arquivo, FILE_READ);
  if (!f) return false;
  size_t tam = f.size();
  size_t lerN = tam > TAM_CAUDA ? TAM_CAUDA : tam;
  char buf[TAM_CAUDA + 1];
  f.seek(tam - lerN);
  size_t n = f.read((uint8_t*)buf, lerN);
  f.close();

  // Descarta o trecho final sem '\n': e uma linha cortada (ex.: queda de energia durante a escrita).
  size_t fim = n;
  while (fim > 0 && buf[fim - 1] != '\n') fim--;

  while (fim > 0) {
    while (fim > 0 && (buf[fim - 1] == '\n' || buf[fim - 1] == '\r')) fim--;
    if (fim == 0) break;
    size_t ini = fim;
    while (ini > 0 && buf[ini - 1] != '\n') ini--;

    char linha[160];
    size_t len = fim - ini;
    if (len < sizeof(linha)) {
      memcpy(linha, buf + ini, len);
      linha[len] = 0;
      uint32_t a, b, p;
      const char* tipo;
      // Linha invalida e ignorada: a busca continua na linha anterior.
      if (interpretaLinha(linha, sensor->id, &a, &b, &tipo, &p) &&
          strcmp(tipo, sensor->tipoRestauro) == 0) {
        *amostra = a;
        *boot = b;
        sensor->restaura(p);
        return true;
      }
    }
    fim = ini;
  }
  return false;
}

// Restaura cada sensor a partir do seu arquivo. A amostra e o boot_id continuam unicos para
// o dispositivo: valem a maior amostra e o maior boot_id encontrados nos arquivos.
static void restauraDoCartao() {
  for (uint8_t i = 0; i < NUM_SENSORES; i++) {
    uint32_t a, b;
    if (!restauraSensor(SENSORES[i], &a, &b)) continue;
    if (a > amostraBase) amostraBase = a;
    if (b + 1 > bootId) bootId = b + 1;
  }
}

// Monta o cartao, cria os CSVs que faltam e restaura a contagem uma unica vez.
bool iniciaSD() {
  // Libera o estado anterior antes de cada nova tentativa (sem efeito se nada estiver montado),
  // para que repetir a cada ciclo nao acumule recursos do driver nem do heap.
  SD.end();
  SPI.begin(SD_SCK, SD_MISO, SD_MOSI, SD_CS);
  if (!SD.begin(SD_CS, SPI) || SD.cardType() == CARD_NONE) {
    SD.end();
    return false;
  }

  for (uint8_t i = 0; i < NUM_SENSORES; i++) {
    if (SD.exists(SENSORES[i]->arquivo)) continue;
    File f = SD.open(SENSORES[i]->arquivo, FILE_WRITE);
    if (!f) return false;
    f.println(CSV_CABECALHO);
    f.close();
  }

  // Restaura a contagem uma unica vez. Se o cartao entrou depois do boot, o que foi
  // contado na RAM nesse intervalo e somado a base restaurada (cada sensor soma a sua).
  if (!restaurado) {
    bootId = 1;
    restauraDoCartao();
    restaurado = true;
  }
  return true;
}

// Retorna false se o cartao nao aceitou a linha inteira (ex.: cartao cheio).
static bool escreveLinha(File& f, const Ciclo& c, const char* sensorId, bool falha,
                         const Medicao& m) {
  char valor[16];
  snprintf(valor, sizeof(valor), "%.*f", m.casas, m.valor);
  char linha[160];
  int n = snprintf(linha, sizeof(linha), "%lu,%lu,%lu,%s,%d,%s,%s,%s,%s,%s,%s,%lu\n",
                   (unsigned long)c.amostra, (unsigned long)bootId, (unsigned long)c.uptimeS,
                   c.timestamp, c.horaValida ? 1 : 0, DEVICE_ID, sensorId, m.tipo, valor, m.unidade,
                   falha ? STATUS_FALHA : STATUS_NORMAL, (unsigned long)m.pulsos);
  if (n <= 0) return false;
  return f.write((const uint8_t*)linha, n) == (size_t)n;
}

// Cada sensor grava no seu arquivo, com uma abertura por arquivo. A ultima medicao de cada
// sensor e o tipoRestauro (usada na restauracao apos reinicio).
void gravaCiclo(const Ciclo& c, const Leitura* leituras) {
  gravacaoIncompleta = false;
  // A nova tentativa de montar o cartao fica so em fechaPeriodo(), antes de montar as medicoes.
  // Repeti-la aqui gravaria o ciclo com amostra e total anteriores a restauracao.
  if (!sdOk) return;

  bool ok = true;
  for (uint8_t i = 0; i < NUM_SENSORES; i++) {
    File f = SD.open(SENSORES[i]->arquivo, FILE_APPEND);
    if (!f) {
      Serial.println("!!! Erro ao abrir arquivo no SD");
      sdOk = false;
      return;
    }
    for (uint8_t j = 0; j < leituras[i].n; j++) {
      ok = escreveLinha(f, c, SENSORES[i]->id, leituras[i].falha, leituras[i].med[j]) && ok;
    }
    f.close();
  }
  gravacaoIncompleta = !ok;
}
