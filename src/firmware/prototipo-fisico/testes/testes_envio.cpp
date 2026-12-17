// Testes unitarios do envio da telemetria pelo cartao microSD e da sincronizacao (sketch/envio.cpp),
// RF03, RF05 e RN07. O envio.cpp real entra inteiro neste executavel; o cartao e o broker sao
// falsos, na memoria:
// - cartao: um CSV por sensor, montado com as mesmas funcoes que gravam no cartao (formato.cpp) e
//   lido pela leitura e pela busca reais (leitura_csv.cpp). Da para tirar o cartao, devolve-lo,
//   trocar o conteudo e provocar erro de leitura;
// - broker: guarda cada publicacao, e o PUBACK so chega quando o teste manda.
// As APIs do ESP32 e do Arduino vem dos stubs de tests/stubs (os mesmos da suite de seguranca).
// Verifica: nada sai sem cursor valido, ordem por amostra entre os sensores, cursor que so avanca
// com PUBACK, janela limitada, reenvio por prazo do PUBACK, queda da sessao, cartao retirado e
// devolvido, espera depois de erro de leitura (inclusive na virada do millis()), linha em escrita,
// linha invalida, sincronizacao (pedido errado, intervalos que faltam, conferencia e em dia), envio
// em lote do backlog e retomada pela copia do cursor na memoria RTC.
// Como rodar: ver testes/rodar_testes.sh.

#include <stdint.h>
#include <stdio.h>
#include <string.h>
#include <deque>
#include <string>
#include <vector>

#include <Arduino.h>
#include <esp_system.h>

// formato.cpp e leitura_csv.cpp nao dependem de Arduino.h. envio.cpp usa os stubs de tests/stubs.
#include "formato.cpp"
#include "leitura_csv.cpp"
#include "envio.cpp"
#include "unity.h"

// Variaveis exigidas pelos stubs (tests/stubs/Arduino.h e esp_random.h).
MockSerial Serial;
uint32_t g_mockMillis = 0;
std::map<uint8_t, uint8_t> g_pinState;
uint32_t g_mockRandState = 0x12345678u;

// ---------- Sensores falsos (so a identificacao) ----------

class SensorFalso : public Sensor {
 public:
  explicit SensorFalso(const char* id_) : Sensor(id_, id_, id_, "", 0, nullptr) {}
  void inicia() override {}
  void captura(uint32_t, bool) override {}
  void fecha(Leitura&) const override {}
  bool falhaAtiva(uint8_t) const override { return false; }
};

#if NUM_SENSORES > 9
#error "testes_envio.cpp: aumente a lista de sensores falsos"
#endif
static SensorFalso f0("S0"), f1("S1"), f2("S2"), f3("S3"), f4("S4"), f5("S5"), f6("S6"),
    f7("S7"), f8("S8");
Sensor* const SENSORES[NUM_SENSORES] = {
  &f0
#if NUM_SENSORES > 1
  , &f1
#endif
#if NUM_SENSORES > 2
  , &f2
#endif
#if NUM_SENSORES > 3
  , &f3
#endif
#if NUM_SENSORES > 4
  , &f4
#endif
#if NUM_SENSORES > 5
  , &f5
#endif
#if NUM_SENSORES > 6
  , &f6
#endif
#if NUM_SENSORES > 7
  , &f7
#endif
#if NUM_SENSORES > 8
  , &f8
#endif
};

// ---------- Cartao falso ----------

static const char CABECALHO_CSV[] =
  "amostra,boot_id,uptime_s,timestamp_coleta,hora_valida,device_id,sensor_id,"
  "tipo_medicao,valor,unidade,status,pulsos\r\n";
static const uint32_t BOOT = 3;

bool sdOk = true;
static std::string cartao[NUM_SENSORES];
static uint32_t montagens = 1;
static Numeracao numeracaoAtual = NUM_CARTAO;
static uint32_t errosDeLeitura = 0;   // proximas leituras que devolvem LINHA_ERRO
static uint32_t leiturasDoCartao = 0;

class CsvDoCartao : public ArquivoCsv, public FonteCsv {
 public:
  explicit CsvDoCartao(uint8_t s) : sensor(s) {}
  bool posiciona(uint32_t offset) override {
    if (offset > cartao[sensor].size()) return false;
    pos = offset;
    return true;
  }
  int leByte() override {
    if (pos >= cartao[sensor].size()) return -1;
    return (uint8_t)cartao[sensor][pos++];
  }
  size_t le(uint8_t* destino, size_t n) override {
    size_t k = 0;
    while (k < n && pos < cartao[sensor].size()) destino[k++] = (uint8_t)cartao[sensor][pos++];
    return k;
  }
  uint32_t tamanho() const override { return (uint32_t)cartao[sensor].size(); }
  ResultadoLinha linha(uint32_t offset, char* buf, LinhaCsv& l, uint32_t* prox) override {
    return leLinhaSensor(sensor, offset, buf, l, prox);
  }

 private:
  const uint8_t sensor;
  uint32_t pos = 0;
};

ResultadoLinha leLinhaSensor(uint8_t sensor, uint32_t offset, char* buf, LinhaCsv& l,
                             uint32_t* prox) {
  leiturasDoCartao++;
  if (!sdOk) return LINHA_ERRO;
  if (errosDeLeitura > 0) {
    errosDeLeitura--;
    return LINHA_ERRO;
  }
  if (offset >= cartao[sensor].size()) return LINHA_FIM;
  CsvDoCartao a(sensor);
  return leLinhaCsv(a, (uint32_t)cartao[sensor].size(), offset, SENSORES[sensor]->id, buf, l,
                    prox);
}

uint32_t tamanhoArquivoSensor(uint8_t sensor) { return (uint32_t)cartao[sensor].size(); }

bool inicioDeLinha(uint8_t sensor, uint32_t offset) {
  if (!sdOk || offset > cartao[sensor].size()) return false;
  return offset == 0 || cartao[sensor][offset - 1] == '\n';
}

uint32_t buscaAmostra(uint8_t sensor, uint32_t alvo) {
  CsvDoCartao f(sensor);
  return buscaAmostraCsv(f, alvo, nullptr);
}

uint32_t montagensSD() { return montagens; }
uint32_t bootAtual() { return BOOT; }
Numeracao numeracao() { return numeracaoAtual; }
void aplicaNumeracao(uint32_t, uint32_t) {}
bool copiaProvisoriaAtiva() { return false; }
void atualizaCopiaProvisoria(uint8_t) {}

// Linha do CSV (com '\n') da amostra, gravada como o firmware grava.
static std::string linhaDaAmostra(uint8_t sensor, uint32_t amostra) {
  Ciclo c = {};
  c.amostra = amostra;
  c.uptimeS = amostra * 10;
  Medicao m = {"temperatura_ambiente", "C", 24.5f, 1, 0};
  char buf[TAM_LINHA_CSV + 1];
  int n = linhaCsvDaMedicao(buf, sizeof(buf), c, BOOT, SENSORES[sensor]->id, false, m);
  TEST_ASSERT_TRUE(n > 0);
  return std::string(buf, (size_t)n);
}

static void gravaAmostras(uint8_t sensor, uint32_t de, uint32_t ate, uint32_t passo = 1) {
  for (uint32_t a = de; a <= ate; a += passo) cartao[sensor] += linhaDaAmostra(sensor, a);
}

// ---------- Broker falso ----------

struct Publicacao {
  std::string topico;
  std::string payload;
  int id;
};
static std::vector<Publicacao> publicadas;
static std::deque<int> pubacks;   // PUBACKs que o broker entrega no proximo atualizaEnvio
static std::vector<bool> jaConfirmada;
static bool conectado = true;
static uint32_t sessoes = 1;
static int proximoId = 1;

int publicaMqtt(const char* subtopico, const char* payload, bool) {
  if (!conectado) return -1;
  int id = proximoId++;
  publicadas.push_back({subtopico, payload, id});
  return id;
}

bool recebeConfirmacao(int& msgId) {
  if (pubacks.empty()) return false;
  msgId = pubacks.front();
  pubacks.pop_front();
  return true;
}

uint32_t sessoesMqtt() { return sessoes; }
bool mqttConectado() { return conectado; }

// Payloads falsos: o formato do JSON e testado em testes_formato.cpp. Aqui so importa a amostra.
// O item do lote tem ~120 bytes, perto do real, para o lote ter o tamanho de um lote de verdade.
bool montaTelemetriaCsv(char* destino, size_t tamanho, const char* sensorId, const LinhaCsv& l) {
  int n = snprintf(destino, tamanho, "{\"s\":\"%s\",\"a\":%lu}", sensorId, (unsigned long)l.amostra);
  return n > 0 && (size_t)n < tamanho;
}
int montaCabecalhoLote(char* destino, size_t tamanho, const char* sensorId) {
  int n = snprintf(destino, tamanho, "{\"s\":\"%s\",\"linhas\":[", sensorId);
  return n > 0 && (size_t)n < tamanho ? n : 0;
}
int montaLinhaLote(char* destino, size_t tamanho, const LinhaCsv& l) {
  int n = snprintf(destino, tamanho, "{\"a\":%lu,\"p\":\"%0100d\"}", (unsigned long)l.amostra, 0);
  return n > 0 && (size_t)n < tamanho ? n : 0;
}

// ---------- Leitura do que foi publicado ----------

struct Enviada {
  std::string sensor;
  uint32_t amostra;
};

// Amostras de uma publicacao de telemetria (individual ou lote), na ordem do payload.
static void amostrasDe(const Publicacao& p, std::vector<Enviada>& saida) {
  const char* s = strstr(p.payload.c_str(), "\"s\":\"");
  TEST_ASSERT_NOT_NULL(s);
  std::string sensor(s + 5, strchr(s + 5, '"'));
  for (const char* a = strstr(p.payload.c_str(), "\"a\":"); a; a = strstr(a + 1, "\"a\":")) {
    saida.push_back({sensor, (uint32_t)strtoul(a + 4, nullptr, 10)});
  }
}

static bool ehTelemetria(const Publicacao& p) {
  return p.topico == "telemetria" || p.topico == "telemetria/lote";
}

// Amostras publicadas a partir da publicacao 'desde', na ordem de envio.
static std::vector<Enviada> enviadas(size_t desde = 0) {
  std::vector<Enviada> v;
  for (size_t i = desde; i < publicadas.size(); i++) {
    if (ehTelemetria(publicadas[i])) amostrasDe(publicadas[i], v);
  }
  return v;
}

static size_t contaTopico(const char* topico, size_t desde = 0) {
  size_t n = 0;
  for (size_t i = desde; i < publicadas.size(); i++) n += publicadas[i].topico == topico;
  return n;
}

static void confereEnviadas(const std::vector<Enviada>& v, const char* sensor,
                            const std::vector<uint32_t>& esperado) {
  TEST_ASSERT_EQUAL_UINT32(esperado.size(), v.size());
  for (size_t i = 0; i < v.size(); i++) {
    TEST_ASSERT_EQUAL_STRING(sensor, v[i].sensor.c_str());
    TEST_ASSERT_EQUAL_UINT32(esperado[i], v[i].amostra);
  }
}

// PUBACK de toda telemetria publicada e ainda nao confirmada.
static void confirmaTudo() {
  jaConfirmada.resize(publicadas.size(), false);
  for (size_t i = 0; i < publicadas.size(); i++) {
    if (ehTelemetria(publicadas[i]) && !jaConfirmada[i]) {
      pubacks.push_back(publicadas[i].id);
      jaConfirmada[i] = true;
    }
  }
}

// PUBACK da n-esima telemetria publicada (0 = a primeira).
static void confirma(size_t n) {
  jaConfirmada.resize(publicadas.size(), false);
  size_t k = 0;
  for (size_t i = 0; i < publicadas.size(); i++) {
    if (!ehTelemetria(publicadas[i])) continue;
    if (k++ == n) {
      pubacks.push_back(publicadas[i].id);
      jaConfirmada[i] = true;
      return;
    }
  }
  TEST_FAIL_MESSAGE("telemetria nao publicada");
}

// ---------- Tempo e sincronizacao ----------

static uint32_t agora = 1000;

static void passo(uint32_t ms = 100) {
  agora += ms;
  atualizaEnvio(agora);
}

// Numero do ultimo pedido de sincronizacao publicado.
static uint32_t ultimoPedido() {
  for (size_t i = publicadas.size(); i-- > 0;) {
    if (publicadas[i].topico != "sync/pedido") continue;
    const char* p = strstr(publicadas[i].payload.c_str(), "\"pedido\":");
    TEST_ASSERT_NOT_NULL(p);
    return (uint32_t)strtoul(p + 9, nullptr, 10);
  }
  TEST_FAIL_MESSAGE("nenhum pedido de sincronizacao publicado");
  return 0;
}

// Resposta vazia (nenhum sensor na plataforma: reenvia os arquivos inteiros) ao ultimo pedido.
static RespostaSync respostaVazia() {
  RespostaSync r;
  memset(&r, 0, sizeof(r));
  r.pedido = ultimoPedido();
  r.bootId = BOOT;
  return r;
}

// Liga o envio como no boot com o cartao montado e a sessao com o broker ativa.
static void liga(esp_reset_reason_t motivo = ESP_RST_POWERON) {
  g_mockResetReason = motivo;
  iniciaEnvio();
  passo();
}

// Estado do envio como depois de um reinicio. manterRtc: a memoria RTC sobrevive (sem falta de energia).
static void zeraEnvio(bool manterRtc) {
  memset(cur, 0, sizeof(cur));
  memset(seg, 0, sizeof(seg));
  memset(janela, 0, sizeof(janela));
  iniJanela = 0;
  nJanela = 0;
  estado = AGUARDANDO_SYNC;
  cursorValido = false;
  precisaPedido = false;
  aguardandoResposta = false;
  conferindo = false;
  pedidoEm = 0;
  pedidoAtual = 0;
  conferidoEm = 0;
  montagemVista = 0;
  sessaoVista = 0;
  esperaCartao = Espera();
  tamMedioLinha = 100;
  cacheSensor = -1;
  cacheOffset = 0;
  cacheProx = 0;
  rtcValida = false;
  if (!manterRtc) memset(&rtc, 0, sizeof(rtc));
}

void setUp(void) {
  zeraEnvio(false);
  for (uint8_t i = 0; i < NUM_SENSORES; i++) cartao[i] = CABECALHO_CSV;
  sdOk = true;
  montagens = 1;
  numeracaoAtual = NUM_CARTAO;
  errosDeLeitura = 0;
  leiturasDoCartao = 0;
  publicadas.clear();
  pubacks.clear();
  jaConfirmada.clear();
  conectado = true;
  sessoes = 1;
  proximoId = 1;
  agora = 1000;
  Serial.clear();
}
void tearDown(void) {}

// Liga, responde a sincronizacao com a resposta vazia e envia o primeiro passo.
static void ligaESincroniza() {
  liga();
  aoReceberSync(respostaVazia());
  passo();
}

// ---------- Testes ----------

static void test_sem_cursor_nada_sai_ate_a_resposta_da_sincronizacao(void) {
  gravaAmostras(0, 1, 3);
  liga();
  for (int i = 0; i < 5; i++) passo();
  TEST_ASSERT_EQUAL_UINT32(1, contaTopico("sync/pedido"));
  TEST_ASSERT_EQUAL_UINT32(0, enviadas().size());
  TEST_ASSERT_EQUAL_UINT32(LINHAS_DESCONHECIDAS, linhasPendentes());
  TEST_ASSERT_NOT_NULL(strstr(Serial.log.c_str(), "sem cursor guardado"));

  aoReceberSync(respostaVazia());
  passo();
  confereEnviadas(enviadas(), "S0", {1, 2, 3});
}

static void test_envia_pela_ordem_da_amostra_entre_os_sensores(void) {
  if (NUM_SENSORES < 2) TEST_IGNORE_MESSAGE("perfil com um sensor");
  gravaAmostras(0, 1, 5, 2);   // 1, 3, 5
  gravaAmostras(1, 2, 6, 2);   // 2, 4, 6
  ligaESincroniza();
  passo();
  std::vector<Enviada> v = enviadas();
  TEST_ASSERT_EQUAL_UINT32(6, v.size());
  for (size_t i = 0; i < v.size(); i++) {
    TEST_ASSERT_EQUAL_UINT32(i + 1, v[i].amostra);
    TEST_ASSERT_EQUAL_STRING(i % 2 ? "S1" : "S0", v[i].sensor.c_str());
  }
}

static void test_cursor_so_avanca_no_trecho_continuo_confirmado(void) {
  gravaAmostras(0, 1, 3);
  ligaESincroniza();
  confereEnviadas(enviadas(), "S0", {1, 2, 3});
  uint32_t semPuback = linhasPendentes();
  TEST_ASSERT_TRUE(semPuback > 0);

  confirma(2);   // PUBACK fora de ordem: a 3 e a 2 antes da 1
  confirma(1);
  passo();
  TEST_ASSERT_EQUAL_UINT32(semPuback, linhasPendentes());

  confirma(0);
  passo();
  TEST_ASSERT_EQUAL_UINT32(0, linhasPendentes());
  TEST_ASSERT_EQUAL_UINT32(3, enviadas().size());   // nada repetido
}

static void test_janela_limita_as_mensagens_sem_puback(void) {
  gravaAmostras(0, 1, 20);
  ligaESincroniza();
  for (int i = 0; i < 10; i++) passo();
  std::vector<uint32_t> primeiras;
  for (uint32_t a = 1; a <= ENVIO_JANELA; a++) primeiras.push_back(a);
  confereEnviadas(enviadas(), "S0", primeiras);

  confirmaTudo();
  for (int i = 0; i < 3; i++) passo();
  TEST_ASSERT_EQUAL_UINT32(2u * ENVIO_JANELA, enviadas().size());
}

static void test_puback_fora_do_prazo_reenvia_a_partir_do_cursor_confirmado(void) {
  gravaAmostras(0, 1, 3);
  ligaESincroniza();
  confirma(0);
  passo(ENVIO_PRAZO_PUBACK_MS - 1);   // 1 ms antes do prazo das amostras 2 e 3
  TEST_ASSERT_EQUAL_UINT32(3, enviadas().size());

  passo(1);
  confereEnviadas(enviadas(), "S0", {1, 2, 3, 2, 3});
  TEST_ASSERT_NOT_NULL(strstr(Serial.log.c_str(), "PUBACK fora do prazo"));
}

static void test_queda_da_sessao_retoma_do_cursor_e_pede_sincronizacao(void) {
  gravaAmostras(0, 1, 4);
  ligaESincroniza();
  confirma(0);
  confirma(1);
  conectado = false;   // os PUBACKs da 1 e da 2 chegaram antes da queda
  passo();
  passo();
  size_t antes = publicadas.size();

  conectado = true;
  sessoes++;
  passo();
  TEST_ASSERT_EQUAL_UINT32(1, contaTopico("sync/pedido", antes));
  // Com cursor valido, o envio nao espera a resposta: segue do cursor confirmado.
  confereEnviadas(enviadas(antes), "S0", {3, 4});
}

static void test_cartao_retirado_no_envio_e_devolvido_retoma_sem_perder_linhas(void) {
  gravaAmostras(0, 1, 4);
  ligaESincroniza();
  confirma(0);
  confirma(1);
  passo();
  size_t antes = publicadas.size();

  sdOk = false;   // cartao retirado com a 3 e a 4 sem PUBACK
  uint32_t leituras = leiturasDoCartao;
  for (int i = 0; i < 20; i++) passo(1000);
  TEST_ASSERT_EQUAL_UINT32(0, enviadas(antes).size());
  TEST_ASSERT_EQUAL_UINT32(leituras, leiturasDoCartao);   // nada lido sem o cartao
  TEST_ASSERT_EQUAL_UINT32(0, linhasPendentes());

  sdOk = true;   // devolvido: nova montagem, com as linhas gravadas enquanto isso
  montagens++;
  gravaAmostras(0, 5, 5);
  passo();
  TEST_ASSERT_NOT_NULL(strstr(Serial.log.c_str(), "retomando do cursor guardado"));
  TEST_ASSERT_EQUAL_UINT32(1, contaTopico("sync/pedido", antes));
  confereEnviadas(enviadas(antes), "S0", {3, 4, 5});
}

static void test_cartao_trocado_espera_a_sincronizacao(void) {
  gravaAmostras(0, 1, 4);
  ligaESincroniza();
  confirmaTudo();
  passo();
  size_t antes = publicadas.size();

  Serial.clear();
  sdOk = false;
  passo();
  cartao[0] = CABECALHO_CSV;   // outro cartao, menor que o cursor guardado
  gravaAmostras(0, 1, 1);
  sdOk = true;
  montagens++;
  for (int i = 0; i < 5; i++) passo();
  TEST_ASSERT_NOT_NULL(strstr(Serial.log.c_str(), "sem cursor guardado"));
  TEST_ASSERT_EQUAL_UINT32(0, enviadas(antes).size());

  aoReceberSync(respostaVazia());
  passo();
  confereEnviadas(enviadas(antes), "S0", {1});
}

// Erro de leitura do cartao: nova leitura so depois de ESPERA_ERRO_SD_MS, sem tocar no cartao antes.
static void confereEsperaDepoisDoErro(uint32_t inicio) {
  agora = inicio;
  gravaAmostras(0, 1, 3);
  liga();
  aoReceberSync(respostaVazia());
  errosDeLeitura = 1;
  passo();   // erro na primeira leitura
  TEST_ASSERT_EQUAL_UINT32(0, enviadas().size());

  uint32_t leituras = leiturasDoCartao;
  passo(1);   // logo depois do erro (antes da virada, no caso da virada)
  passo(ESPERA_ERRO_SD_MS - 2);
  TEST_ASSERT_EQUAL_UINT32(leituras, leiturasDoCartao);
  TEST_ASSERT_EQUAL_UINT32(0, enviadas().size());

  passo(1);
  confereEnviadas(enviadas(), "S0", {1, 2, 3});
}

static void test_erro_de_leitura_do_cartao_espera_antes_de_tentar_de_novo(void) {
  confereEsperaDepoisDoErro(1000);
}

static void test_espera_do_cartao_atravessa_a_virada_do_millis(void) {
  // O erro acontece 300 ms antes da virada (2^32 ms); a espera termina 700 ms depois dela.
  confereEsperaDepoisDoErro(0xFFFFFFFFu - 500u);
}

static void test_linha_em_escrita_espera_o_fim_da_linha(void) {
  gravaAmostras(0, 1, 2);
  std::string terceira = linhaDaAmostra(0, 3);
  cartao[0] += terceira.substr(0, terceira.size() - 1);   // sem o '\n'
  ligaESincroniza();
  passo();
  confereEnviadas(enviadas(), "S0", {1, 2});
  uint32_t leituras = leiturasDoCartao;
  passo();   // arquivo do mesmo tamanho: o cartao nao e lido de novo
  TEST_ASSERT_EQUAL_UINT32(leituras, leiturasDoCartao);

  cartao[0] += "\n";
  passo();
  confereEnviadas(enviadas(), "S0", {1, 2, 3});
}

static void test_linha_invalida_no_meio_do_arquivo_e_pulada(void) {
  gravaAmostras(0, 1, 1);
  cartao[0] += "linha corrompida pelo cartao\n";
  gravaAmostras(0, 2, 2);
  ligaESincroniza();
  passo();
  confereEnviadas(enviadas(), "S0", {1, 2});
  TEST_ASSERT_NOT_NULL(strstr(Serial.log.c_str(), "linha invalida"));
}

static void test_resposta_de_outro_pedido_e_ignorada(void) {
  gravaAmostras(0, 1, 2);
  liga();
  RespostaSync errada = respostaVazia();
  errada.pedido ^= 0x40000000u;   // outro numero, nunca 0 (o pedido sempre tem o bit 0)
  aoReceberSync(errada);
  for (int i = 0; i < 3; i++) passo();
  TEST_ASSERT_EQUAL_UINT32(0, enviadas().size());
  TEST_ASSERT_NOT_NULL(strstr(Serial.log.c_str(), "nao corresponde ao pedido em curso"));

  aoReceberSync(respostaVazia());
  passo();
  confereEnviadas(enviadas(), "S0", {1, 2});

  Serial.clear();
  aoReceberSync(respostaVazia());   // repetida: nao ha pedido esperando resposta
  TEST_ASSERT_NOT_NULL(strstr(Serial.log.c_str(), "fora da janela de espera"));
}

static void test_sincronizacao_reenvia_so_o_que_falta_e_fica_em_dia(void) {
  gravaAmostras(0, 1, 10);
  liga();
  RespostaSync r = respostaVazia();
  r.s[0].presente = true;
  r.s[0].ultima = 10;
  r.s[0].nFaltam = 2;
  r.s[0].de[0] = 3;
  r.s[0].ate[0] = 4;
  r.s[0].de[1] = 7;
  r.s[0].ate[1] = 7;
  aoReceberSync(r);
  for (int i = 0; i < 6; i++) {
    passo();
    confirmaTudo();
  }
  confereEnviadas(enviadas(), "S0", {3, 4, 7});

  // Fim do backlog: conferencia com a plataforma, que ja tem tudo.
  TEST_ASSERT_EQUAL_UINT32(2, contaTopico("sync/pedido"));
  RespostaSync conferencia = respostaVazia();
  conferencia.s[0].presente = true;
  conferencia.s[0].ultima = 10;
  aoReceberSync(conferencia);
  passo();
  TEST_ASSERT_NOT_NULL(strstr(Serial.log.c_str(), "em dia com a plataforma"));

  // Em dia: as linhas novas continuam saindo, sem outra conferencia.
  gravaAmostras(0, 11, 11);
  passo();
  confereEnviadas(enviadas(), "S0", {3, 4, 7, 11});
  TEST_ASSERT_EQUAL_UINT32(2, contaTopico("sync/pedido"));
}

static void test_backlog_grande_sai_em_lote_sem_perder_nem_repetir_linhas(void) {
  const uint32_t N = 120;
  gravaAmostras(0, 1, N);
  ligaESincroniza();
  for (int i = 0; i < 40 && linhasPendentes() > 0; i++) {
    uint8_t lotesSemPuback = 0;
    for (size_t k = 0; k < publicadas.size(); k++) {
      if (publicadas[k].topico == "telemetria/lote" &&
          (k >= jaConfirmada.size() || !jaConfirmada[k])) {
        lotesSemPuback++;
      }
    }
    TEST_ASSERT_TRUE(lotesSemPuback <= ENVIO_JANELA_LOTE);
    confirmaTudo();
    passo();
  }
  confirmaTudo();
  passo();
  TEST_ASSERT_EQUAL_UINT32(0, linhasPendentes());
  TEST_ASSERT_TRUE(contaTopico("telemetria/lote") >= 2);   // o comeco do backlog sai em lote
  TEST_ASSERT_TRUE(contaTopico("telemetria") >= 1);        // e o fim, linha a linha
  std::vector<uint32_t> todas;
  for (uint32_t a = 1; a <= N; a++) todas.push_back(a);
  confereEnviadas(enviadas(), "S0", todas);
}

static void test_reinicio_pelo_watchdog_retoma_pela_copia_rtc(void) {
  gravaAmostras(0, 1, 4);
  ligaESincroniza();
  confirma(0);
  confirma(1);
  passo();

  zeraEnvio(true);   // reinicio pelo watchdog: a memoria RTC continua
  publicadas.clear();
  jaConfirmada.clear();
  Serial.clear();
  liga(ESP_RST_TASK_WDT);
  TEST_ASSERT_NOT_NULL(strstr(Serial.log.c_str(), "retomando do cursor guardado"));
  confereEnviadas(enviadas(), "S0", {3, 4});   // sem esperar a resposta da sincronizacao
}

static void test_falta_de_energia_ou_copia_rtc_corrompida_espera_a_sincronizacao(void) {
  gravaAmostras(0, 1, 4);
  ligaESincroniza();
  confirma(0);
  confirma(1);
  passo();
  CopiaRtc guardada = rtc;

  for (int caso = 0; caso < 2; caso++) {
    zeraEnvio(true);
    rtc = guardada;
    if (caso == 1) rtc.offset[0]++;   // um bit trocado na memoria RTC
    publicadas.clear();
    jaConfirmada.clear();
    Serial.clear();
    liga(caso == 0 ? ESP_RST_POWERON : ESP_RST_SW);
    for (int i = 0; i < 3; i++) passo();
    TEST_ASSERT_NOT_NULL(strstr(Serial.log.c_str(), "sem cursor guardado"));
    TEST_ASSERT_EQUAL_UINT32(0, enviadas().size());
  }
}

int main(void) {
  UNITY_BEGIN();
  RUN_TEST(test_sem_cursor_nada_sai_ate_a_resposta_da_sincronizacao);
  RUN_TEST(test_envia_pela_ordem_da_amostra_entre_os_sensores);
  RUN_TEST(test_cursor_so_avanca_no_trecho_continuo_confirmado);
  RUN_TEST(test_janela_limita_as_mensagens_sem_puback);
  RUN_TEST(test_puback_fora_do_prazo_reenvia_a_partir_do_cursor_confirmado);
  RUN_TEST(test_queda_da_sessao_retoma_do_cursor_e_pede_sincronizacao);
  RUN_TEST(test_cartao_retirado_no_envio_e_devolvido_retoma_sem_perder_linhas);
  RUN_TEST(test_cartao_trocado_espera_a_sincronizacao);
  RUN_TEST(test_erro_de_leitura_do_cartao_espera_antes_de_tentar_de_novo);
  RUN_TEST(test_espera_do_cartao_atravessa_a_virada_do_millis);
  RUN_TEST(test_linha_em_escrita_espera_o_fim_da_linha);
  RUN_TEST(test_linha_invalida_no_meio_do_arquivo_e_pulada);
  RUN_TEST(test_resposta_de_outro_pedido_e_ignorada);
  RUN_TEST(test_sincronizacao_reenvia_so_o_que_falta_e_fica_em_dia);
  RUN_TEST(test_backlog_grande_sai_em_lote_sem_perder_nem_repetir_linhas);
  RUN_TEST(test_reinicio_pelo_watchdog_retoma_pela_copia_rtc);
  RUN_TEST(test_falta_de_energia_ou_copia_rtc_corrompida_espera_a_sincronizacao);
  return UNITY_END();
}
