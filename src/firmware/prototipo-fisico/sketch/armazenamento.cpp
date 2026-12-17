#include <Arduino.h>
#include <SPI.h>
#include <SD.h>
#include <string.h>
#include <esp_attr.h>
#include <esp_system.h>
#include <esp_task_wdt.h>
#include "armazenamento.h"
#include "reinicio.h"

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

const char STATUS_NORMAL[] = "STATUS_NORMAL";
const char STATUS_FALHA[]  = "STATUS_SENSOR_FAULT";

// Bytes lidos do fim do CSV de um sensor para restaurar a contagem: o ciclo dele deve caber.
const size_t TAM_CAUDA = 200 + 400;
const uint8_t NUM_CAMPOS = 12;

bool sdOk = false;
bool gravacaoIncompleta = false;
static EstadoSd ultimaFalha = SD_AUSENTE;   // por que o cartao nao esta montado
uint32_t amostraBase = 0;

static bool restaurado = false;
static uint32_t bootId = 0;
static Numeracao modoNumeracao = NUM_PENDENTE;

extern uint32_t amostraBoot;   // periodos fechados desde este boot (sketch.ino)

Numeracao numeracao() { return modoNumeracao; }

// Ultima numeracao usada (amostra e boot_id) na memoria RTC: sobrevive a watchdog, panic e reinicio
// por software, mas nao a falta de energia (e nao e flash). Cobre o cartao que cai no meio do boot:
// as amostras seguintes saem pela RAM e nao ficam no CSV, e o boot seguinte, lendo so o cartao,
// repetiria esses numeros. Repetidos em boots diferentes, eles escondem da sincronizacao (que
// procura buracos pela amostra) as linhas que so estao no cartao.
static const uint32_t MAGICO_NUM = 0x4E554D31;
static RTC_NOINIT_ATTR uint32_t rtcNumMagico;
static RTC_NOINIT_ATTR uint32_t rtcNumAmostra;
static RTC_NOINIT_ATTR uint32_t rtcNumBoot;
static RTC_NOINIT_ATTR uint32_t rtcNumConfere;

// Numeracao do boot anterior, lida uma unica vez (antes de este boot gravar a sua na RTC).
static bool rtcLido = false;
static bool rtcValido = false;
static uint32_t rtcAmostraAnterior = 0;
static uint32_t rtcBootAnterior = 0;

static void leNumeracaoRtc() {
  if (rtcLido) return;
  rtcLido = true;
  rtcValido = esp_reset_reason() != ESP_RST_POWERON && rtcNumMagico == MAGICO_NUM &&
              rtcNumConfere == (rtcNumAmostra ^ rtcNumBoot ^ MAGICO_NUM) && rtcNumBoot > 0;
  if (!rtcValido) return;
  rtcAmostraAnterior = rtcNumAmostra;
  rtcBootAnterior = rtcNumBoot;
}

static bool numeracaoAnterior(uint32_t* amostra, uint32_t* boot) {
  leNumeracaoRtc();
  if (!rtcValido) return false;
  *amostra = rtcAmostraAnterior;
  *boot = rtcBootAnterior;
  return true;
}

void guardaNumeracao(uint32_t amostra) {
  leNumeracaoRtc();   // le a do boot anterior antes de sobrescrever
  if (!numeracaoDefinida() || bootId == 0) return;
  rtcNumMagico = 0;   // reinicio no meio da escrita invalida, em vez de misturar valores
  rtcNumAmostra = amostra;
  rtcNumBoot = bootId;
  rtcNumConfere = amostra ^ bootId ^ MAGICO_NUM;
  rtcNumMagico = MAGICO_NUM;
}
bool numeracaoDefinida() { return modoNumeracao == NUM_CARTAO || modoNumeracao == NUM_PLATAFORMA; }

// Arquivo provisorio do sensor (cartao vazio): /prov_{nome}.csv.
// Marca de copia concluida: gravada antes de apagar os provisorios e apagada no fim. Se a energia
// cair enquanto os provisorios sao apagados, o boot seguinte so termina de apaga-los, sem refazer
// a copia (que recomecaria o CSV definitivo a partir de um provisorio ja apagado).
static const char MARCA_COPIA[] = "/copia_ok";

static void caminhoProvisorio(uint8_t sensor, char* destino, size_t tam) {
  snprintf(destino, tam, "/prov_%s.csv", SENSORES[sensor]->nome);
}

uint32_t bootAtual() { return bootId; }

// true se o campo e um numero inteiro sem sinal (so digitos, ao menos um, cabe em 32 bits).
static bool soDigitos(const char* s) {
  uint8_t n = 0;
  for (; *s; s++, n++) {
    if (*s < '0' || *s > '9' || n >= 10) return false;
  }
  return n > 0;
}

// true se o texto pode ir entre aspas no JSON sem escape (sem aspas, barra invertida nem
// caractere de controle) e tem no maximo max caracteres.
static bool textoSeguro(const char* s, size_t max) {
  size_t n = 0;
  for (; *s; s++, n++) {
    if (n >= max || *s == '"' || *s == '\\' || (uint8_t)*s < 0x20) return false;
  }
  return true;
}

// Separa a linha em campos (sem strtok, para preservar campos vazios) e confere se ela e uma
// linha valida deste dispositivo e deste sensor, para que uma linha corrompida no cartao nao
// vire um total absurdo na restauracao nem uma mensagem invalida no envio.
// Os textos de l apontam para dentro de linha.
static bool interpretaLinha(char* linha, const char* sensorId, LinhaCsv& l) {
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

// Le o fim do CSV do sensor e procura, de tras para frente, a ultima linha completa do seu
// tipoRestauro. Assim a contagem sobrevive a reinicios sem gravar nada na flash do ESP32.
// Devolve a amostra e o boot_id dessa linha; o sensor recebe o seu estado (Sensor::restaura).
static bool restauraSensor(const Sensor* sensor, const char* caminho, uint32_t* amostra,
                           uint32_t* boot) {
  File f = SD.open(caminho, FILE_READ);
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

    char linha[TAM_LINHA_CSV];
    size_t len = fim - ini;
    if (len < sizeof(linha)) {
      memcpy(linha, buf + ini, len);
      linha[len] = 0;
      LinhaCsv l;
      // Linha invalida e ignorada: a busca continua na linha anterior.
      if (interpretaLinha(linha, sensor->id, l) && strcmp(l.tipo, sensor->tipoRestauro) == 0) {
        *amostra = l.amostra;
        *boot = l.boot;
        sensor->restaura(l.pulsos);
        return true;
      }
    }
    fim = ini;
  }
  return false;
}

// Restaura cada sensor a partir do seu arquivo (definitivo ou provisorio). A amostra e o boot_id
// continuam unicos para o dispositivo: valem a maior amostra e o maior boot_id encontrados nos
// arquivos (e a numeracao ja recebida da plataforma, se for maior). Retorna true se achou alguma
// linha valida.
static bool restauraDoCartao(bool provisorio) {
  bool achou = false;
  for (uint8_t i = 0; i < NUM_SENSORES; i++) {
    char prov[32];
    caminhoProvisorio(i, prov, sizeof(prov));
    uint32_t a, b;
    if (!restauraSensor(SENSORES[i], provisorio ? prov : SENSORES[i]->arquivo, &a, &b)) continue;
    achou = true;
    if (a > amostraBase) amostraBase = a;
    if (b + 1 > bootId) bootId = b + 1;
    esp_task_wdt_reset();   // cartao com mau contato: cada leitura pode demorar ate o timeout
  }
  // Numeracao definitiva: o boot anterior pode ter seguido pela RAM depois de o cartao cair. Em
  // NUM_PLATAFORMA a base recebida ja levou a RTC em conta (aplicaNumeracao).
  uint32_t aRtc, bRtc;
  if (achou && !provisorio && modoNumeracao != NUM_PLATAFORMA && numeracaoAnterior(&aRtc, &bRtc)) {
    if (aRtc > amostraBase) amostraBase = aRtc;
    if (bRtc + 1 > bootId) bootId = bRtc + 1;
  }
  return achou;
}

// ---------- Leitura para o envio ----------

// Tamanho de cada provisorio (cartao vazio, decisao 15 do plano de envio).
static uint32_t tamanhoProv[NUM_SENSORES];
static void provisorioCresceu(uint8_t sensor);   // a copia precisa voltar a esse sensor

// Cria o CSV que falta (FILE_APPEND cria) e grava o cabecalho se estiver vazio. Devolve o tamanho.
static bool garanteArquivo(const char* caminho, uint32_t* tam) {
  File f = SD.open(caminho, FILE_APPEND);
  if (!f) return false;
  uint32_t t = f.size();
  if (t == 0) t += f.println(CSV_CABECALHO);
  *tam = t;
  f.close();
  return true;
}

// Tamanho de cada CSV, mantido na RAM: medido ao montar o cartao e somado a cada gravacao.
// Assim o envio sabe se ha linha nova sem abrir o arquivo.
static uint32_t tamanho[NUM_SENSORES];
static uint32_t montagens = 0;

// Um unico arquivo aberto para leitura (o do ultimo sensor lido), fechado antes de cada
// gravacao para que o tamanho visto pela leitura nunca fique desatualizado.
static File leitor;
static int8_t sensorLeitor = -1;

void fechaLeitura() {
  if (sensorLeitor >= 0) leitor.close();
  sensorLeitor = -1;
}

static bool abreLeitura(uint8_t sensor) {
  if (sensorLeitor == (int8_t)sensor) return true;
  fechaLeitura();
  leitor = SD.open(SENSORES[sensor]->arquivo, FILE_READ);
  if (!leitor) return false;
  sensorLeitor = sensor;
  return true;
}

uint32_t tamanhoArquivoSensor(uint8_t sensor) { return tamanho[sensor]; }
uint32_t montagensSD() { return montagens; }

bool inicioDeLinha(uint8_t sensor, uint32_t offset) {
  if (!sdOk || offset > tamanho[sensor]) return false;
  if (offset == 0) return true;
  if (!abreLeitura(sensor) || !leitor.seek(offset - 1)) return false;
  return leitor.read() == '\n';
}

// Le a linha que comeca em offset num arquivo aberto de tamanho tam, sem interpretar os campos.
// LINHA_OK: buf termina em zero (sem '\n' nem '\r') e *prox aponta a linha seguinte.
static ResultadoLinha leLinhaBruta(File& f, uint32_t tam, uint32_t offset, char* buf,
                                   uint32_t* prox) {
  if (offset >= tam) return LINHA_FIM;
  if (!f.seek(offset)) return LINHA_ERRO;
  uint32_t resta = tam - offset;
  size_t pedir = resta < TAM_LINHA_CSV ? resta : TAM_LINHA_CSV;
  size_t n = f.read((uint8_t*)buf, pedir);
  if (n == 0) return LINHA_ERRO;
  size_t fim = 0;
  while (fim < n && buf[fim] != '\n') fim++;
  if (fim == n) {
    if (n < TAM_LINHA_CSV) return LINHA_FIM;   // ultima linha ainda sem '\n' (em escrita ou cortada)
    // Linha maior que o buffer: e corrompida. Pula ate o proximo '\n'.
    uint32_t pos = offset + n;
    while (pos < tam) {
      int c = f.read();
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

ResultadoLinha leLinhaSensor(uint8_t sensor, uint32_t offset, char* buf, LinhaCsv& l,
                             uint32_t* prox) {
  if (!sdOk) return LINHA_ERRO;
  if (offset >= tamanho[sensor]) return LINHA_FIM;
  if (!abreLeitura(sensor)) return LINHA_ERRO;
  ResultadoLinha r = leLinhaBruta(leitor, tamanho[sensor], offset, buf, prox);
  if (r == LINHA_ERRO) fechaLeitura();
  if (r != LINHA_OK) return r;
  return interpretaLinha(buf, SENSORES[sensor]->id, l) ? LINHA_OK : LINHA_INVALIDA;
}

// Primeira linha valida a partir de *offset (pula ate 8 invalidas). true se achou.
static bool proximaValida(uint8_t sensor, uint32_t* offset, char* buf, LinhaCsv& l,
                          uint32_t* prox) {
  for (uint8_t i = 0; i < 8; i++) {
    ResultadoLinha r = leLinhaSensor(sensor, *offset, buf, l, prox);
    if (r == LINHA_OK) return true;
    if (r != LINHA_INVALIDA) return false;
    *offset = *prox;
  }
  return false;
}

uint32_t buscaAmostra(uint8_t sensor, uint32_t alvo) {
  char buf[TAM_LINHA_CSV + 1];
  LinhaCsv l;
  uint32_t prox;
  uint32_t lo = 0, hi = tamanho[sensor];   // lo e sempre inicio de linha; a resposta fica em [lo, hi]
  // Cartao com mau contato: cada leitura pode esperar o timeout do driver, e a busca inteira passaria
  // do prazo do watchdog. Os dois lacos alimentam o watchdog uma vez por volta; isso so e seguro
  // porque ambos sempre avancam (a busca binaria reduz hi - lo; a linear sempre leva o >= prox > o).
  while (hi - lo > 2 * TAM_LINHA_CSV) {
    esp_task_wdt_reset();
    uint32_t meio = lo + (hi - lo) / 2;
    // Inicio da linha seguinte ao meio.
    if (!abreLeitura(sensor) || !leitor.seek(meio)) return lo;
    uint32_t s = meio;
    int c;
    do {
      c = leitor.read();
      s++;
    } while (c >= 0 && c != '\n' && s < hi);
    if (c != '\n' || s >= hi) {
      hi = meio;
      continue;
    }
    uint32_t o = s;
    if (!proximaValida(sensor, &o, buf, l, &prox) || o >= hi) {
      hi = meio;
      continue;
    }
    if (l.amostra < alvo) lo = o;
    else hi = o;
  }
  // Trecho curto: busca linear a partir de lo.
  uint32_t o = lo;
  while (o < tamanho[sensor]) {
    esp_task_wdt_reset();
    ResultadoLinha r = leLinhaSensor(sensor, o, buf, l, &prox);
    if (r == LINHA_OK && l.amostra >= alvo) return o;
    if (r != LINHA_OK && r != LINHA_INVALIDA) return o;   // fim (linha em escrita) ou erro
    o = prox;
  }
  return o;
}

// ---------- Montagem e gravacao ----------

// Monta o cartao, cria os CSVs que faltam e restaura a contagem uma unica vez.
bool iniciaSD() {
  fechaLeitura();
  // Libera o estado anterior antes de cada nova tentativa (sem efeito se nada estiver montado),
  // para que repetir a cada ciclo nao acumule recursos do driver nem do heap.
  SD.end();
  SPI.begin(SD_SCK, SD_MISO, SD_MOSI, SD_CS);
  // Montar um cartao com mau contato pode levar segundos: o watchdog e alimentado entre as etapas
  // (cada uma tem o seu timeout no driver), para a tentativa nao reiniciar o ESP32.
  esp_task_wdt_reset();
  bool montou = SD.begin(SD_CS, SPI) && SD.cardType() != CARD_NONE;
  esp_task_wdt_reset();
  if (!montou) {
    SD.end();
    ultimaFalha = SD_AUSENTE;
    return false;
  }
  ultimaFalha = SD_ABRIR;   // vale para os retornos com erro abaixo (criar ou abrir arquivo)

  if (SD.exists(MARCA_COPIA)) {   // copia concluida, interrompida ao apagar os provisorios
    for (uint8_t i = 0; i < NUM_SENSORES; i++) {
      char prov[32];
      caminhoProvisorio(i, prov, sizeof(prov));
      SD.remove(prov);
    }
    SD.remove(MARCA_COPIA);
    Serial.println("Copia do provisorio: termino concluido apos reinicio");
  }

  bool temProvisorio = false;
  for (uint8_t i = 0; i < NUM_SENSORES; i++) {
    esp_task_wdt_reset();
    if (!garanteArquivo(SENSORES[i]->arquivo, &tamanho[i])) return false;
    char prov[32];
    caminhoProvisorio(i, prov, sizeof(prov));
    if (SD.exists(prov)) temProvisorio = true;
  }

  // Restaura a contagem uma unica vez. Se o cartao entrou depois do boot, o que foi
  // contado na RAM nesse intervalo e somado a base restaurada (cada sensor soma a sua).
  // Provisorio no cartao: um boot anterior comecou num cartao vazio e a sincronizacao ainda nao
  // respondeu; continua nele. Cartao sem nenhuma linha valida e sem numeracao da plataforma:
  // comeca o provisorio (numeracao local, nada e enviado ate a sincronizacao responder).
  if (!restaurado) {
    if (temProvisorio) {
      bootId = 1;
      amostraBase = 0;
      restauraDoCartao(true);
      modoNumeracao = NUM_PROVISORIA;
    } else {
      if (modoNumeracao != NUM_PLATAFORMA) bootId = 1;
      if (restauraDoCartao(false)) {
        modoNumeracao = NUM_CARTAO;
      } else if (modoNumeracao != NUM_PLATAFORMA) {
        // A copia do provisorio recria o CSV definitivo. Conteudo que nao e deste dispositivo
        // (cartao de outro ESP32 ou corrompido) e preservado em /antigo_{nome}.csv, e nao apagado.
        for (uint8_t i = 0; i < NUM_SENSORES; i++) {
          if (tamanho[i] <= sizeof(CSV_CABECALHO) + 1) continue;   // so o cabecalho (com \r\n)
          char antigo[32];
          snprintf(antigo, sizeof(antigo), "/antigo_%s.csv", SENSORES[i]->nome);
          if (SD.exists(antigo) || !SD.rename(SENSORES[i]->arquivo, antigo) ||
              !garanteArquivo(SENSORES[i]->arquivo, &tamanho[i])) {
            Serial.print("!!! Cartao com dados de outro dispositivo; nao foi possivel preservar ");
            Serial.println(SENSORES[i]->arquivo);
            SD.end();
            return false;
          }
          Serial.print("Cartao com dados de outro dispositivo: preservados em ");
          Serial.println(antigo);
        }
        modoNumeracao = NUM_PROVISORIA;
      }
    }
    restaurado = true;
  }
  if (modoNumeracao == NUM_PROVISORIA) {
    for (uint8_t i = 0; i < NUM_SENSORES; i++) {
      char prov[32];
      caminhoProvisorio(i, prov, sizeof(prov));
      if (!garanteArquivo(prov, &tamanhoProv[i])) return false;
    }
  }
  montagens++;
  return true;
}

// Retorna quantos bytes o cartao aceitou; menos que n significa linha incompleta (ex.: cartao cheio).
static size_t escreveLinha(File& f, const Ciclo& c, const char* sensorId, bool falha,
                           const Medicao& m, bool* ok) {
  char valor[16];
  snprintf(valor, sizeof(valor), "%.*f", m.casas, m.valor);
  char linha[TAM_LINHA_CSV];
  int n = snprintf(linha, sizeof(linha), "%lu,%lu,%lu,%s,%d,%s,%s,%s,%s,%s,%s,%lu\n",
                   (unsigned long)c.amostra, (unsigned long)bootId, (unsigned long)c.uptimeS,
                   c.timestamp, c.horaValida ? 1 : 0, DEVICE_ID, sensorId, m.tipo, valor, m.unidade,
                   falha ? STATUS_FALHA : STATUS_NORMAL, (unsigned long)m.pulsos);
  if (n <= 0 || (size_t)n >= sizeof(linha)) {
    *ok = false;
    return 0;
  }
  size_t escritos = f.write((const uint8_t*)linha, n);
  if (escritos != (size_t)n) *ok = false;
  return escritos;
}

// Cada sensor grava no seu arquivo, com uma abertura por arquivo. A ultima medicao de cada
// sensor e o tipoRestauro (usada na restauracao apos reinicio).
void gravaCiclo(const Ciclo& c, const Leitura* leituras) {
  gravacaoIncompleta = false;
  // A nova tentativa de montar o cartao fica so em fechaPeriodo(), antes de montar as medicoes.
  // Repeti-la aqui gravaria o ciclo com amostra e total anteriores a restauracao.
  if (!sdOk) return;
  fechaLeitura();

  bool ok = true;
  bool prov = modoNumeracao == NUM_PROVISORIA;   // cartao vazio: grava no provisorio
  for (uint8_t i = 0; i < NUM_SENSORES; i++) {
    esp_task_wdt_reset();   // cartao instavel: cada abertura e escrita pode esperar o timeout do driver
    char caminho[32];
    caminhoProvisorio(i, caminho, sizeof(caminho));
    File f = SD.open(prov ? caminho : SENSORES[i]->arquivo, FILE_APPEND);
    if (!f) {
      Serial.println("!!! Erro ao abrir arquivo no SD");
      sdOk = false;
      ultimaFalha = SD_ABRIR;
      return;
    }
    // Primeira gravacao deste boot no arquivo: antes das medicoes, uma linha motivo_reinicio com o
    // codigo do motivo do reinicio (reinicio.h), com a mesma amostra do ciclo. A plataforma a usa
    // para reconstruir a hora das linhas sem hora e nao a grava como medicao.
    static bool motivoGravado[NUM_SENSORES] = {};
    const Medicao motivo = {"motivo_reinicio", "cod", (float)codigoReinicio(), 0, 0};
    uint8_t extra = motivoGravado[i] ? 0 : 1;
    for (uint8_t j = 0; j < leituras[i].n + extra; j++) {
      bool marca = j < extra;
      const Medicao& m = marca ? motivo : leituras[i].med[j - extra];
      uint32_t n = escreveLinha(f, c, SENSORES[i]->id, marca ? false : leituras[i].falha, m, &ok);
      if (prov) {
        tamanhoProv[i] += n;
        provisorioCresceu(i);
      } else {
        tamanho[i] += n;
      }
    }
    motivoGravado[i] = true;
    f.close();
  }
  gravacaoIncompleta = !ok;
}

// ---------- Numeracao pela plataforma e copia do provisorio ----------

static bool copiando = false;
static uint32_t copiaBase = 0;      // somada a amostra local
static uint32_t copiaBoot = 0;      // somado ao boot_id local
static uint8_t copiaSensor = 0;
static uint32_t copiaOffset[NUM_SENSORES];
static bool copiaIniciada[NUM_SENSORES];
static bool copiaNoFim[NUM_SENSORES];

bool copiaProvisoriaAtiva() { return copiando; }

static void provisorioCresceu(uint8_t sensor) { copiaNoFim[sensor] = false; }

void aplicaNumeracao(uint32_t base, uint32_t bootPlataforma) {
  // O boot anterior pode ter publicado pela RAM amostras que ainda nao chegaram ao banco.
  uint32_t aRtc, bRtc;
  if (numeracaoAnterior(&aRtc, &bRtc)) {
    if (aRtc > base) base = aRtc;
    if (bRtc > bootPlataforma) bootPlataforma = bRtc;
  }
  if (modoNumeracao == NUM_PENDENTE) {
    // Cartao nao lido: a proxima amostra e base + 1 e o boot_id e o seguinte ao da plataforma.
    bootId = bootPlataforma + 1;
    amostraBase = base >= amostraBoot ? base - amostraBoot : 0;
    modoNumeracao = NUM_PLATAFORMA;
    Serial.print("Numeracao pela plataforma: boot_id=");
    Serial.print(bootId);
    Serial.print(", proxima amostra ");
    Serial.println(amostraBase + amostraBoot + 1);
    return;
  }
  if (numeracaoDefinida()) {
    // A plataforma tem amostra maior que a deste boot (publicada pela RAM por um boot anterior e
    // ausente do cartao): as proximas seguem dela, sem repetir numero. O boot_id nao muda no meio
    // do boot (a hora das linhas sem NTP e reconstruida pelo par boot_id + uptime_s).
    if (base > amostraBase + amostraBoot) {
      amostraBase = base - amostraBoot;
      Serial.print("Numeracao ajustada pela plataforma: proxima amostra ");
      Serial.println(amostraBase + amostraBoot + 1);
    }
    return;
  }
  if (modoNumeracao != NUM_PROVISORIA || copiando) return;
  // amostra definitiva = base + amostra local; boot_id definitivo = boot da plataforma + 1 +
  // (boot local - 1) = boot da plataforma + boot local.
  copiaBase = base;
  copiaBoot = bootPlataforma;
  copiaSensor = 0;
  for (uint8_t i = 0; i < NUM_SENSORES; i++) {
    copiaOffset[i] = 0;
    copiaIniciada[i] = false;
    copiaNoFim[i] = false;
  }
  copiando = true;
  Serial.println("Cartao vazio: copiando o provisorio para o CSV definitivo, renumerado");
}

// Termina a copia: apaga os provisorios e passa a gravar no definitivo com a numeracao nova.
static void terminaCopia() {
  File marca = SD.open(MARCA_COPIA, FILE_WRITE);   // os definitivos ja estao completos
  if (marca) marca.close();
  for (uint8_t i = 0; i < NUM_SENSORES; i++) {
    char prov[32];
    caminhoProvisorio(i, prov, sizeof(prov));
    SD.remove(prov);
  }
  SD.remove(MARCA_COPIA);
  amostraBase += copiaBase;
  bootId += copiaBoot;
  modoNumeracao = NUM_CARTAO;
  copiando = false;
  montagens++;   // o envio reposiciona os cursores (novo pedido de sincronizacao)
  Serial.println("Copia do provisorio concluida");
}

// Copia ate maxLinhas linhas do provisorio do sensor para o definitivo. Devolve as linhas lidas,
// ou -1 em erro do cartao.
static int copiaLinhas(uint8_t i, uint8_t maxLinhas) {
  char prov[32];
  caminhoProvisorio(i, prov, sizeof(prov));
  if (!copiaIniciada[i]) {
    // Recomeca o definitivo do zero: pode ter ficado incompleto num reinicio durante a copia.
    // A conta e deterministica, entao o resultado e identico.
    SD.remove(SENSORES[i]->arquivo);
    if (!garanteArquivo(SENSORES[i]->arquivo, &tamanho[i])) return -1;
    copiaIniciada[i] = true;
  }
  File origem = SD.open(prov, FILE_READ);
  if (!origem) return -1;
  File destino = SD.open(SENSORES[i]->arquivo, FILE_APPEND);
  if (!destino) {
    origem.close();
    return -1;
  }
  char buf[TAM_LINHA_CSV + 1];
  char saida[TAM_LINHA_CSV];
  int lidas = 0;
  copiaNoFim[i] = false;
  while (lidas < maxLinhas) {
    uint32_t prox = 0;
    ResultadoLinha r = leLinhaBruta(origem, tamanhoProv[i], copiaOffset[i], buf, &prox);
    if (r == LINHA_FIM) {
      copiaNoFim[i] = true;
      break;
    }
    if (r == LINHA_ERRO) {
      lidas = -1;
      break;
    }
    lidas++;
    LinhaCsv l;
    if (r == LINHA_OK && interpretaLinha(buf, SENSORES[i]->id, l)) {
      int n = snprintf(saida, sizeof(saida), "%lu,%lu,%lu,%s,%d,%s,%s,%s,%s,%s,%s,%lu\n",
                       (unsigned long)(l.amostra + copiaBase), (unsigned long)(l.boot + copiaBoot),
                       (unsigned long)l.uptimeS, l.timestamp, l.horaValida ? 1 : 0, DEVICE_ID,
                       SENSORES[i]->id, l.tipo, l.valor, l.unidade, l.status,
                       (unsigned long)l.pulsos);
      if (n > 0 && (size_t)n < sizeof(saida)) {
        size_t escritos = destino.write((const uint8_t*)saida, n);
        tamanho[i] += escritos;
        if (escritos != (size_t)n) {
          lidas = -1;   // cartao cheio: a copia para e recomeca no proximo boot
          break;
        }
      }
    }
    copiaOffset[i] = prox;   // linha invalida (ou o cabecalho) e pulada
  }
  destino.close();
  origem.close();
  return lidas;
}

void atualizaCopiaProvisoria(uint8_t maxLinhas) {
  if (!copiando || !sdOk) return;
  fechaLeitura();
  // Cada sensor e copiado ate o fim; depois, todos sao conferidos de novo (o ciclo pode ter gravado
  // mais linhas no provisorio). A troca so acontece com todos no fim na mesma passada do loop().
  for (uint8_t volta = 0; volta < NUM_SENSORES; volta++) {
    int n = copiaLinhas(copiaSensor, maxLinhas);
    if (n < 0) {
      Serial.println("!!! Erro ao copiar o provisorio; nova tentativa no proximo boot");
      copiando = false;
      sdOk = false;
      ultimaFalha = SD_ABRIR;
      return;
    }
    if (!copiaNoFim[copiaSensor]) return;   // ainda ha linhas deste sensor: continua na proxima chamada
    // Sensor no fim: passa ao seguinte. O fim de cada um so vale se nada foi gravado desde entao,
    // o que e garantido dentro desta chamada (gravaCiclo roda no mesmo loop()).
    copiaSensor = (copiaSensor + 1) % NUM_SENSORES;
    bool todos = true;
    for (uint8_t i = 0; i < NUM_SENSORES; i++) todos = todos && copiaNoFim[i];
    if (todos) {
      terminaCopia();
      return;
    }
    if (n > 0) return;   // limita o trabalho por chamada
  }
}

EstadoSd estadoCartao() {
  if (modoDegradado()) return SD_DEGRADADO;
  if (!sdOk) return ultimaFalha;
  return gravacaoIncompleta ? SD_INCOMPLETO : SD_ESTADO_OK;
}
