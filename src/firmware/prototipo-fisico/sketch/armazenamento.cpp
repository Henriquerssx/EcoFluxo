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

// Arquivo novo: o /dados.csv antigo tem outro esquema de colunas e nao e alterado.
const char ARQUIVO_LOG[] = "/telemetria.csv";
const char CSV_CABECALHO[] =
  "amostra,boot_id,uptime_s,timestamp_coleta,hora_valida,device_id,sensor_id,"
  "tipo_medicao,valor,unidade,status,pulsos";

// PENDENTE: identificador ainda nao definido pela equipe.
const char DEVICE_ID[] = "DEVICE_PENDENTE";

const char STATUS_NORMAL[] = "STATUS_NORMAL";
const char STATUS_FALHA[]  = "STATUS_SENSOR_FAULT";

// Bytes lidos do fim do CSV para restaurar a contagem: o ciclo de cada sensor deve caber.
const size_t TAM_CAUDA = 200 + 400 * NUM_SENSORES;
const uint8_t NUM_CAMPOS = 12;

bool sdOk = false;
bool gravacaoIncompleta = false;
uint32_t amostraBase = 0;

static bool restaurado = false;
static uint32_t bootId = 0;

// Separa a linha em campos (sem strtok, para preservar campos vazios).
// Devolve a amostra, o boot_id, o tipo_medicao (aponta para dentro de linha) e os pulsos.
static bool interpretaLinha(char* linha, uint32_t* amostra, uint32_t* boot, const char** tipo,
                            uint32_t* pulsosLinha) {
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
  *amostra = strtoul(campo[0], nullptr, 10);
  *boot = strtoul(campo[1], nullptr, 10);
  *tipo = campo[7];
  *pulsosLinha = strtoul(campo[11], nullptr, 10);
  return true;
}

// Le o fim do CSV e procura, de tras para frente, a ultima linha completa de tipoRestauro
// de cada sensor. Assim a contagem sobrevive a reinicios sem gravar nada na flash do ESP32.
static void restauraDoCartao() {
  File f = SD.open(ARQUIVO_LOG, FILE_READ);
  if (!f) return;
  size_t tam = f.size();
  size_t lerN = tam > TAM_CAUDA ? TAM_CAUDA : tam;
  char buf[TAM_CAUDA + 1];
  f.seek(tam - lerN);
  size_t n = f.read((uint8_t*)buf, lerN);
  f.close();

  bool feito[NUM_SENSORES] = {};
  uint8_t faltam = NUM_SENSORES;
  bool primeira = true;

  size_t fim = n;
  while (fim > 0 && faltam > 0) {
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
      if (interpretaLinha(linha, &a, &b, &tipo, &p)) {
        for (uint8_t i = 0; i < NUM_SENSORES; i++) {
          if (feito[i] || strcmp(tipo, SENSORES[i]->tipoRestauro) != 0) continue;
          if (primeira) {   // a linha mais recente define a amostra e o boot_id
            amostraBase = a;
            bootId = b + 1;
            primeira = false;
          }
          SENSORES[i]->restaura(p);
          feito[i] = true;
          faltam--;
          break;
        }
      }
    }
    fim = ini;
  }
}

bool iniciaSD() {
  SPI.begin(SD_SCK, SD_MISO, SD_MOSI, SD_CS);
  if (!SD.begin(SD_CS, SPI)) return false;
  if (SD.cardType() == CARD_NONE) return false;

  if (!SD.exists(ARQUIVO_LOG)) {
    File f = SD.open(ARQUIVO_LOG, FILE_WRITE);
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

// A ultima medicao de cada sensor e o tipoRestauro (usada na restauracao apos reinicio).
void gravaCiclo(const Ciclo& c, const Leitura* leituras) {
  gravacaoIncompleta = false;
  if (!sdOk) {
    sdOk = iniciaSD();
    if (!sdOk) return;
  }

  File f = SD.open(ARQUIVO_LOG, FILE_APPEND);
  if (!f) {
    Serial.println("!!! Erro ao abrir arquivo no SD");
    sdOk = false;
    return;
  }

  bool ok = true;
  for (uint8_t i = 0; i < NUM_SENSORES; i++) {
    for (uint8_t j = 0; j < leituras[i].n; j++) {
      ok = escreveLinha(f, c, SENSORES[i]->id, leituras[i].falha, leituras[i].med[j]) && ok;
    }
  }
  f.close();
  gravacaoIncompleta = !ok;
}
