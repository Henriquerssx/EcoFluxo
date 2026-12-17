// Captura da referencia do JSON de telemetria (plano de correcao, E5, passo 1).
//
// Compila o telemetria.cpp do firmware, sem nenhuma alteracao, dentro deste arquivo (#include),
// para chamar as funcoes static de la (montaTelemetria) junto com as publicas
// (montaTelemetriaCsv, montaLinhaLote, montaCabecalhoLote). Desde a E5, o formato fica em
// formato.cpp, incluido junto. As dependencias de hardware (cartao, relogio, MQTT) sao trocadas
// por substitutos fixos, no fim deste arquivo.
//
// A saida e um cabecalho C++ com a entrada e o payload de cada caso: testes/referencia/referencia_json.h.
// O teste de host da E5 alimenta a formatacao nova com as mesmas entradas e compara byte a byte.
// A referencia versionada foi capturada antes da E5. Para conferir uma mudanca, rode
// capturar_json.sh com um destino temporario e compare com a versionada (ver o script).
// Os casos com nome "empate_" tem o valor exatamente no meio de duas casas (ex.: 0.125 com 2 casas).

#include "formato.cpp"
#include "telemetria.cpp"

namespace {

// ---------- Substitutos das dependencias de hardware ----------

uint32_t gBoot = 7;               // bootAtual()
bool gRelogioValido = false;      // horaDoUptime() devolve true e a hora abaixo
const char HORA_RECALCULADA[] = "2026-11-18T09:59:50-03:00";

// Sensor so com o sensor_id: montaTelemetria le s->id (Sensor e uma classe abstrata, sensor.h).
class SensorFalso : public Sensor {
 public:
  explicit SensorFalso(const char* id) : Sensor(id, id, "", "", 0, nullptr) {}
  void inicia() override {}
  void captura(uint32_t, bool) override {}
  void fecha(Leitura&) const override {}
  bool falhaAtiva(uint8_t) const override { return false; }
};

// ---------- Casos ----------

struct CicloRef {
  uint32_t amostra;
  uint32_t uptimeS;
  const char* timestamp;
  bool horaValida;
};

const CicloRef CICLOS[] = {
  {125, 40, "2026-11-18T10:00:00-03:00", true},                    // 0: com hora
  {1, 30, "", false},                                               // 1: sem hora (antes do NTP)
  {4294967295u, 4294967295u, "2026-12-31T23:59:59-03:00", true},    // 2: limites do uint32
};

// Uma medicao publicada pela RAM (montaTelemetria) e a mesma medicao gravada no CSV e lida de
// volta. Tipos, unidades e casas sao os dos sensor_*.cpp.
struct CasoRam {
  const char* nome;
  uint8_t ciclo;   // indice em CICLOS
  const char* sensorId;
  Medicao m;       // tipo, unidade, valor, casas, pulsos
  bool falha;
};

const CasoRam CASOS_RAM[] = {
  {"temperatura_aht10", 0, "AHT10", {"temperatura_ambiente", "C", 24.3f, 1, 0}, false},
  {"umidade_aht10", 0, "AHT10", {"umidade_relativa", "%", 61.7f, 1, 0}, false},
  {"corrente_zero", 0, "SCT-013+ZMPT101B", {"corrente_rms", "A", 0.0f, 2, 0}, false},
  {"tensao", 0, "SCT-013+ZMPT101B", {"tensao_rms", "V", 127.4f, 1, 0}, false},
  {"potencia_negativa", 0, "SCT-013+ZMPT101B", {"potencia_ativa", "W", -3.2f, 1, 0}, false},
  {"energia_acumulada", 0, "SCT-013+ZMPT101B", {"energia_acumulada", "Wh", 12345.6f, 1, 123456}, false},
  {"sinal_vazamento", 0, "NIVEL-AGUA", {"sinal_vazamento", "mV", 1834.0f, 0, 0}, false},
  {"vazamento_detectado", 0, "NIVEL-AGUA", {"vazamento_detectado", "bool", 1.0f, 0, 0}, false},
  {"passagens", 0, "VL53L0X", {"passagens", "un", 7.0f, 0, 0}, false},
  {"vibracao_rms", 0, "MPU-6050", {"vibracao_rms", "g", 0.012f, 3, 0}, false},
  {"vazao_tuf", 0, "TUF-2000M", {"vazao_instantanea", "m3/h", 1.2345f, 4, 0}, false},
  {"volume_periodo_tuf", 0, "TUF-2000M", {"volume_periodo", "m3", 0.0005f, 6, 0}, false},
  {"volume_acumulado_tuf", 0, "TUF-2000M", {"volume_acumulado", "m3", 4294.967295f, 6, 4294967295u}, false},
  {"vazao_yf_sem_hora", 1, "YF-S201", {"vazao_instantanea", "L/min", 4.5f, 2, 338}, false},
  {"motivo_reinicio", 1, "AHT10", {"motivo_reinicio", "cod", 3.0f, 0, 0}, false},
  {"falha_marcada", 0, "MPU-6050", {"vibracao_rms", "g", 0.0f, 3, 0}, true},
  {"nan", 0, "AHT10", {"temperatura_ambiente", "C", NAN, 1, 0}, false},
  {"infinito", 0, "SCT-013+ZMPT101B", {"potencia_ativa", "W", INFINITY, 1, 0}, false},
  {"menos_infinito", 0, "SCT-013+ZMPT101B", {"potencia_ativa", "W", -INFINITY, 1, 0}, false},
  {"zero_negativo", 0, "SCT-013+ZMPT101B", {"corrente_rms", "A", -0.0f, 2, 0}, false},
  {"negativo_arredonda_zero", 0, "SCT-013+ZMPT101B", {"corrente_rms", "A", -0.001f, 2, 0}, false},
  {"empate_0_125", 0, "SCT-013+ZMPT101B", {"corrente_rms", "A", 0.125f, 2, 0}, false},
  {"empate_2_5", 0, "VL53L0X", {"passagens", "un", 2.5f, 0, 0}, false},
  {"empate_0_5", 0, "VL53L0X", {"passagens", "un", 0.5f, 0, 0}, false},
  {"grande", 0, "SCT-013+ZMPT101B", {"energia_acumulada", "Wh", 123456789.0f, 2, 0}, false},
  // Mais de 15 caracteres: cabe no buffer do valor na RAM (24 bytes) e e cortado no do CSV (16).
  {"enorme_corta_no_csv", 0, "SCT-013+ZMPT101B", {"energia_acumulada", "Wh", 1e15f, 2, 0}, false},
  {"limites_uint32", 2, "TUF-2000M", {"volume_acumulado", "m3", 1.0f, 6, 4294967295u}, false},
};

// Linhas do CSV que so o caminho pelo cartao recebe (texto gravado, corrompido ou de outro boot).
// A hora recalculada pelo uptime so entra com boot == bootAtual(), sem hora e com o relogio valido.
struct CasoCsv {
  const char* nome;
  bool relogioValido;
  const char* sensorId;
  uint32_t amostra, boot, uptimeS, pulsos;
  bool horaValida;
  const char* timestamp;
  const char* tipo;
  const char* valor;
  const char* unidade;
  const char* status;
};

#define TS "2026-11-18T10:00:00-03:00"
const CasoCsv CASOS_CSV[] = {
  {"csv_nan", false, "AHT10", 10, 5, 100, 0, true, TS, "temperatura_ambiente", "nan", "C", "STATUS_NORMAL"},
  {"csv_menos_nan", false, "AHT10", 10, 5, 100, 0, true, TS, "temperatura_ambiente", "-nan", "C", "STATUS_NORMAL"},
  {"csv_maiusculo_nan", false, "AHT10", 10, 5, 100, 0, true, TS, "temperatura_ambiente", "NaN", "C", "STATUS_NORMAL"},
  {"csv_inf", false, "SCT-013+ZMPT101B", 10, 5, 100, 0, true, TS, "potencia_ativa", "inf", "W", "STATUS_NORMAL"},
  {"csv_menos_inf", false, "SCT-013+ZMPT101B", 10, 5, 100, 0, true, TS, "potencia_ativa", "-inf", "W", "STATUS_NORMAL"},
  {"csv_mais_inf", false, "SCT-013+ZMPT101B", 10, 5, 100, 0, true, TS, "potencia_ativa", "+inf", "W", "STATUS_NORMAL"},
  {"csv_letras", false, "AHT10", 10, 5, 100, 0, true, TS, "temperatura_ambiente", "abc", "C", "STATUS_NORMAL"},
  {"csv_expoente", false, "AHT10", 10, 5, 100, 0, true, TS, "temperatura_ambiente", "1e5", "C", "STATUS_NORMAL"},
  {"csv_ponto_no_fim", false, "AHT10", 10, 5, 100, 0, true, TS, "temperatura_ambiente", "1.", "C", "STATUS_NORMAL"},
  {"csv_ponto_no_inicio", false, "AHT10", 10, 5, 100, 0, true, TS, "temperatura_ambiente", ".5", "C", "STATUS_NORMAL"},
  {"csv_sinal_mais", false, "AHT10", 10, 5, 100, 0, true, TS, "temperatura_ambiente", "+1", "C", "STATUS_NORMAL"},
  {"csv_valor_vazio", false, "AHT10", 10, 5, 100, 0, true, TS, "temperatura_ambiente", "", "C", "STATUS_NORMAL"},
  {"csv_zero_negativo", false, "SCT-013+ZMPT101B", 10, 5, 100, 0, true, TS, "corrente_rms", "-0.00", "A", "STATUS_NORMAL"},
  {"csv_status_falha", false, "AHT10", 10, 5, 100, 0, true, TS, "temperatura_ambiente", "24.30", "C", "STATUS_SENSOR_FAULT"},
  {"csv_status_desconhecido", false, "AHT10", 10, 5, 100, 0, true, TS, "temperatura_ambiente", "24.30", "C", "OUTRO"},
  {"csv_sem_hora_outro_boot", true, "YF-S201", 1, 5, 30, 338, false, "", "vazao_instantanea", "4.50", "L/min", "STATUS_NORMAL"},
  {"csv_sem_hora_mesmo_boot_relogio_invalido", false, "YF-S201", 1, 7, 30, 338, false, "", "vazao_instantanea", "4.50", "L/min", "STATUS_NORMAL"},
  {"csv_sem_hora_mesmo_boot_relogio_valido", true, "YF-S201", 1, 7, 30, 338, false, "", "vazao_instantanea", "4.50", "L/min", "STATUS_NORMAL"},
  {"csv_com_hora_mesmo_boot_relogio_valido", true, "YF-S201", 1, 7, 30, 338, true, TS, "vazao_instantanea", "4.50", "L/min", "STATUS_NORMAL"},
  {"csv_limites_uint32", false, "TUF-2000M", 4294967295u, 4294967295u, 4294967295u, 4294967295u, true, "2026-12-31T23:59:59-03:00", "volume_acumulado", "1.000000", "m3", "STATUS_NORMAL"},
};
#undef TS

const char* const SENSORES_CABECALHO[] = {"AHT10", "SCT-013+ZMPT101B"};

// ---------- Impressao no formato de codigo C++ ----------

void texto(const char* s) {
  if (!s) {
    fputs("nullptr", stdout);
    return;
  }
  putchar('"');
  for (; *s; s++) {
    if (*s == '"' || *s == '\\') putchar('\\');
    putchar(*s);
  }
  putchar('"');
}

void booleano(bool b) { fputs(b ? "true" : "false", stdout); }

void inteiro(uint32_t v) { printf("%luu", (unsigned long)v); }

// Literal float que reconstroi exatamente o mesmo valor.
void numeroFloat(float v) {
  if (isnan(v)) fputs(signbit(v) ? "-NAN" : "NAN", stdout);
  else if (isinf(v)) fputs(v < 0 ? "-INFINITY" : "INFINITY", stdout);
  else printf("%.9ef", (double)v);
}

void sep() { fputs(", ", stdout); }

void cicloDe(const CicloRef& cr, Ciclo& c) {
  c = Ciclo{};
  c.amostra = cr.amostra;
  c.uptimeS = cr.uptimeS;
  snprintf(c.timestamp, sizeof(c.timestamp), "%s", cr.timestamp);
  c.horaValida = cr.horaValida;
}

// Linha que escreveLinha (armazenamento.cpp) grava para a medicao: mesma expressao do valor
// (snprintf "%.*f" num buffer de 16 bytes).
void linhaGravada(const Ciclo& c, const CasoRam& k, char* valorCsv, size_t tam, LinhaCsv& l) {
  snprintf(valorCsv, tam, "%.*f", k.m.casas, k.m.valor);
  l = LinhaCsv{};
  l.amostra = c.amostra;
  l.boot = bootAtual();
  l.uptimeS = c.uptimeS;
  l.pulsos = k.m.pulsos;
  l.horaValida = c.horaValida;
  l.timestamp = c.timestamp;
  l.tipo = k.m.tipo;
  l.valor = valorCsv;
  l.unidade = k.m.unidade;
  l.status = k.falha ? STATUS_FALHA : STATUS_NORMAL;
}

// Caminho pelo CSV de uma linha ja lida: JSON individual e item do lote.
void caminhoCsv(const char* sensorId, const LinhaCsv& l) {
  char json[TAM_PAYLOAD];
  bool ok = montaTelemetriaCsv(json, sizeof(json), sensorId, l);
  booleano(ok); sep();
  texto(ok ? json : nullptr); sep();
  char lote[TAM_PAYLOAD];
  int n = montaLinhaLote(lote, sizeof(lote), l);
  printf("%d", n); sep();
  texto(n > 0 ? lote : nullptr);
}

void limite(const char* funcao, size_t tamanho, int resultado) {
  fputs("  {", stdout);
  texto(funcao);
  printf(", %zu, %d},\n", tamanho, resultado);
}

const char CABECALHO[] = R"(// Referencia do JSON de telemetria gerada pelo telemetria.cpp anterior a E5 do plano de correcao.
// Gerado por testes/captura/capturar_json.sh: nao editar a mao.
#pragma once
#include <math.h>
#include <stddef.h>
#include <stdint.h>

// Substitutos usados na captura: bootAtual() devolve REF_BOOT_ATUAL; com relogioValido,
// horaDoUptime() devolve REF_HORA_RECALCULADA; sem ele, devolve false.

// Publicacao pela RAM (montaTelemetria) e a mesma medicao pelo cartao: valorCsv e o texto que
// escreveLinha grava (snprintf "%.*f" num buffer de 16 bytes); jsonCsv e lote sao
// montaTelemetriaCsv e montaLinhaLote sobre a linha com esse valor, boot = REF_BOOT_ATUAL e
// status STATUS_SENSOR_FAULT se falha, com o relogio invalido. Payload nullptr: a funcao recusou
// (false, 0 ou -1). O comentario antes de cada caso diz se os dois caminhos deram o mesmo JSON.
struct RefRam {
  const char* nome;
  uint32_t amostra, uptimeS;
  const char* timestamp;
  bool horaValida;
  const char* sensorId;
  const char* tipo;
  const char* unidade;
  float valor;
  uint8_t casas;
  uint32_t pulsos;
  bool falha;
  bool okRam;
  const char* jsonRam;
  const char* valorCsv;
  bool okCsv;
  const char* jsonCsv;
  int nLote;
  const char* lote;
};

// Linha do CSV entregue direto a montaTelemetriaCsv e montaLinhaLote.
struct RefCsv {
  const char* nome;
  bool relogioValido;
  const char* sensorId;
  uint32_t amostra, boot, uptimeS, pulsos;
  bool horaValida;
  const char* timestamp;
  const char* tipo;
  const char* valor;
  const char* unidade;
  const char* status;
  bool okCsv;
  const char* jsonCsv;
  int nLote;
  const char* lote;
};

// montaCabecalhoLote: bytes escritos e texto.
struct RefCabecalhoLote {
  const char* sensorId;
  int n;
  const char* texto;
};

// Limite do buffer, sobre o primeiro caso de REF_RAM: com tamanho = bytes + 1 o payload cabe;
// com um byte a menos, a funcao recusa. resultado e o retorno (bool como 0/1; bytes ou 0 no lote).
struct RefLimite {
  const char* funcao;
  size_t tamanho;
  int resultado;
};
)";

}  // namespace

int main() {
  char json[TAM_PAYLOAD];
  char json2[TAM_PAYLOAD];

  fputs(CABECALHO, stdout);
#if defined(__GLIBC__)
  printf("\n// Capturado com g++ %s e glibc %d.%d.\n", __VERSION__, __GLIBC__, __GLIBC_MINOR__);
#else
  printf("\n// Capturado com g++ %s.\n", __VERSION__);
#endif
  fputs("const char REF_DEVICE_ID[] = ", stdout);
  texto(DEVICE_ID);
  fputs(";\nconst char REF_STATUS_NORMAL[] = ", stdout);
  texto(STATUS_NORMAL);
  fputs(";\nconst char REF_STATUS_FALHA[] = ", stdout);
  texto(STATUS_FALHA);
  fputs(";\nconst uint32_t REF_BOOT_ATUAL = ", stdout);
  inteiro(gBoot);
  fputs(";\nconst char REF_HORA_RECALCULADA[] = ", stdout);
  texto(HORA_RECALCULADA);
  printf(";\nconst size_t REF_TAM_PAYLOAD = %zu;\n\nconst RefRam REF_RAM[] = {\n", TAM_PAYLOAD);

  gRelogioValido = false;
  for (const CasoRam& k : CASOS_RAM) {
    Ciclo c;
    cicloDe(CICLOS[k.ciclo], c);
    SensorFalso s(k.sensorId);
    bool okRam = montaTelemetria(json, sizeof(json), c, &s, k.falha, k.m);
    char valorCsv[16];
    LinhaCsv l;
    linhaGravada(c, k, valorCsv, sizeof(valorCsv), l);
    bool okCsv = montaTelemetriaCsv(json2, sizeof(json2), k.sensorId, l);

    printf("  // RAM %s CSV\n", okRam && okCsv && strcmp(json, json2) == 0 ? "==" : "!=");
    fputs("  {", stdout);
    texto(k.nome); sep();
    inteiro(c.amostra); sep();
    inteiro(c.uptimeS); sep();
    texto(c.timestamp); sep();
    booleano(c.horaValida); sep();
    texto(k.sensorId); sep();
    texto(k.m.tipo); sep();
    texto(k.m.unidade); sep();
    numeroFloat(k.m.valor); sep();
    printf("%u", k.m.casas); sep();
    inteiro(k.m.pulsos); sep();
    booleano(k.falha); sep();
    booleano(okRam); sep();
    texto(okRam ? json : nullptr); sep();
    texto(valorCsv); sep();
    caminhoCsv(k.sensorId, l);
    fputs("},\n", stdout);
  }
  fputs("};\n\nconst RefCsv REF_CSV[] = {\n", stdout);

  for (const CasoCsv& k : CASOS_CSV) {
    gRelogioValido = k.relogioValido;
    LinhaCsv l = {};
    l.amostra = k.amostra;
    l.boot = k.boot;
    l.uptimeS = k.uptimeS;
    l.pulsos = k.pulsos;
    l.horaValida = k.horaValida;
    l.timestamp = k.timestamp;
    l.tipo = k.tipo;
    l.valor = k.valor;
    l.unidade = k.unidade;
    l.status = k.status;
    fputs("  {", stdout);
    texto(k.nome); sep();
    booleano(k.relogioValido); sep();
    texto(k.sensorId); sep();
    inteiro(k.amostra); sep();
    inteiro(k.boot); sep();
    inteiro(k.uptimeS); sep();
    inteiro(k.pulsos); sep();
    booleano(k.horaValida); sep();
    texto(k.timestamp); sep();
    texto(k.tipo); sep();
    texto(k.valor); sep();
    texto(k.unidade); sep();
    texto(k.status); sep();
    caminhoCsv(k.sensorId, l);
    fputs("},\n", stdout);
  }
  gRelogioValido = false;
  fputs("};\n\nconst RefCabecalhoLote REF_CABECALHO_LOTE[] = {\n", stdout);

  for (const char* id : SENSORES_CABECALHO) {
    int n = montaCabecalhoLote(json, sizeof(json), id);
    fputs("  {", stdout);
    texto(id);
    printf(", %d, ", n);
    texto(n > 0 ? json : nullptr);
    fputs("},\n", stdout);
  }
  fputs("};\n\nconst RefLimite REF_LIMITE[] = {\n", stdout);

  {
    const CasoRam& k = CASOS_RAM[0];
    Ciclo c;
    cicloDe(CICLOS[k.ciclo], c);
    SensorFalso s(k.sensorId);
    montaTelemetria(json, sizeof(json), c, &s, k.falha, k.m);
    size_t n = strlen(json);
    limite("montaTelemetria", n, montaTelemetria(json2, n, c, &s, k.falha, k.m));
    limite("montaTelemetria", n + 1, montaTelemetria(json2, n + 1, c, &s, k.falha, k.m));

    char valorCsv[16];
    LinhaCsv l;
    linhaGravada(c, k, valorCsv, sizeof(valorCsv), l);
    montaTelemetriaCsv(json, sizeof(json), k.sensorId, l);
    n = strlen(json);
    limite("montaTelemetriaCsv", n, montaTelemetriaCsv(json2, n, k.sensorId, l));
    limite("montaTelemetriaCsv", n + 1, montaTelemetriaCsv(json2, n + 1, k.sensorId, l));

    n = (size_t)montaLinhaLote(json, sizeof(json), l);
    limite("montaLinhaLote", n, montaLinhaLote(json2, n, l));
    limite("montaLinhaLote", n + 1, montaLinhaLote(json2, n + 1, l));

    n = (size_t)montaCabecalhoLote(json, sizeof(json), k.sensorId);
    limite("montaCabecalhoLote", n, montaCabecalhoLote(json2, n, k.sensorId));
    limite("montaCabecalhoLote", n + 1, montaCabecalhoLote(json2, n + 1, k.sensorId));
  }
  fputs("};\n", stdout);
  return 0;
}

// ---------- Definicoes que telemetria.cpp usa e que, no firmware, vem de outros modulos ----------

uint32_t bootAtual() { return gBoot; }

bool horaDoUptime(uint32_t, char* destino, size_t tamanho) {
  if (!gRelogioValido) return false;
  snprintf(destino, tamanho, "%s", HORA_RECALCULADA);
  return true;
}

// Nao usados nos casos capturados; existem so para o programa ligar.
uint32_t uptimeSegundos() { return 0; }
void montaTimestamp(Ciclo& c) {
  c.horaValida = false;
  c.timestamp[0] = 0;
}
bool mqttConectado() { return false; }
int publicaMqtt(const char*, const char*, bool) { return 0; }
uint8_t codigoReinicio() { return 0; }
Sensor* const SENSORES[NUM_SENSORES] = {};
