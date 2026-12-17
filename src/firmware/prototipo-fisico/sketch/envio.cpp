#include <Arduino.h>
#include <esp_attr.h>
#include <esp_system.h>
#include <esp_random.h>
#include "config.h"
#include "armazenamento.h"
#include "rede.h"
#include "telemetria.h"
#include "envio.h"
#include "tempo.h"
#include "prazos_envio.h"

// Posicao de envio de um sensor no seu CSV.
struct CursorSensor {
  uint32_t confirmado;    // offset da primeira linha ainda sem PUBACK
  uint32_t lido;          // offset da proxima linha a publicar
  uint32_t proxAmostra;   // amostra da linha em 'lido' (vale se temProx)
  uint32_t tamFim;        // tamanho do arquivo quando o fim foi visto
  bool temProx;           // a linha em 'lido' ja foi lida e e valida
  bool fim;               // sem linha completa em 'lido': espera o arquivo crescer
};

// Mensagem publicada aguardando PUBACK.
struct EmVoo {
  int msgId;
  uint32_t fim;           // offset logo depois da linha (novo cursor confirmado do sensor)
  uint32_t amostra;
  uint32_t enviadoEm;     // millis() da publicacao
  uint8_t sensor;
  bool confirmado;
  bool lote;              // {base}/telemetria/lote: o PUBACK confirma todas as linhas ate 'fim'
};

// O que a sincronizacao mandou reenviar em cada sensor: intervalos "faltam" (k e o atual) e,
// depois deles, tudo a partir de ultima + 1 (ou o arquivo inteiro, se o sensor nao veio).
struct Segmentos {
  uint32_t de[SYNC_MAX_FALTAM];
  uint32_t ate[SYNC_MAX_FALTAM];
  uint32_t ultima;
  uint32_t apos;              // fim do maior intervalo ja tentado nesta sessao (vai no pedido)
  uint32_t maiorConfirmada;   // maior amostra com PUBACK nesta sessao
  uint32_t fotoPedido;        // maiorConfirmada no momento do pedido de conferencia
  uint8_t n;
  uint8_t k;
  bool presente;
  bool reposicionar;          // a ultima resposta pede para mudar a posicao deste sensor
  bool refezUltima;           // ja voltou nesta sessao porque a plataforma estava atras
};

enum EstadoEnvio : uint8_t { AGUARDANDO_SYNC, BUSCANDO, ENVIANDO, EM_DIA };

static CursorSensor cur[NUM_SENSORES];
static Segmentos seg[NUM_SENSORES];
static EmVoo janela[ENVIO_JANELA];
static uint8_t iniJanela = 0;
static uint8_t nJanela = 0;

static EstadoEnvio estado = AGUARDANDO_SYNC;
static bool cursorValido = false;      // os cursores apontam para linhas do cartao montado
static bool precisaPedido = false;     // publicar o pedido de sincronizacao na proxima chance
static bool aguardandoResposta = false;
static bool conferindo = false;        // o pedido em curso e a conferencia do fim do backlog
static uint32_t pedidoEm = 0;
static uint32_t pedidoAtual = 0;   // identificador do pedido em curso (aleatorio, nunca 0)
static uint32_t conferidoEm = 0;     // ultimo pedido de sincronizacao (conferencia periodica em EM_DIA)
static uint32_t montagemVista = 0;
static uint32_t sessaoVista = 0;
static Espera esperaCartao;            // apos erro de leitura do cartao: nova tentativa so depois de ESPERA_ERRO_SD_MS
static uint32_t tamMedioLinha = 100;   // bytes por linha, para estimar as linhas pendentes

// Ultima linha lida (um unico buffer): quase sempre e a proxima a sair, o que evita ler duas vezes.
static char linha[TAM_LINHA_CSV + 1];
static LinhaCsv cache;
static int8_t cacheSensor = -1;
static uint32_t cacheOffset = 0;
static uint32_t cacheProx = 0;

// ---------- Copia do cursor confirmado na memoria RTC ----------
// Sobrevive a reinicio por watchdog, panic e software (nao e flash). Ao ligar a energia o
// conteudo e lixo: vale so com o numero magico, a soma e um motivo de reinicio sem falta de energia.

static const uint32_t MAGICO_ENVIO = 0x454E5649;   // "ENVI"

struct CopiaRtc {
  uint32_t magico;
  uint32_t offset[NUM_SENSORES];
  uint32_t soma;
};
static RTC_NOINIT_ATTR CopiaRtc rtc;
static bool rtcValida = false;

static uint32_t somaRtc() {
  uint32_t h = 2166136261u ^ rtc.magico;   // FNV-1a sobre as palavras
  for (uint8_t i = 0; i < NUM_SENSORES; i++) h = (h ^ rtc.offset[i]) * 16777619u;
  return h;
}

static void salvaRtc() {
  if (!cursorValido) return;
  rtc.magico = MAGICO_ENVIO;
  for (uint8_t i = 0; i < NUM_SENSORES; i++) rtc.offset[i] = cur[i].confirmado;
  rtc.soma = somaRtc();
}

void iniciaEnvio() {
  esp_reset_reason_t m = esp_reset_reason();
  bool faltaEnergia = m == ESP_RST_POWERON || m == ESP_RST_BROWNOUT;
  rtcValida = !faltaEnergia && rtc.magico == MAGICO_ENVIO && rtc.soma == somaRtc();
  if (!rtcValida) rtc.magico = 0;
}

// ---------- Cursores e janela ----------

// Descarta a janela e volta cada sensor ao cursor confirmado.
static void rebobina() {
  nJanela = 0;
  iniJanela = 0;
  for (uint8_t i = 0; i < NUM_SENSORES; i++) {
    cur[i].lido = cur[i].confirmado;
    cur[i].temProx = false;
    cur[i].fim = false;
  }
  cacheSensor = -1;
}

static void zeraSegmentos() {
  for (uint8_t i = 0; i < NUM_SENSORES; i++) {
    seg[i].n = 0;
    seg[i].k = 0;
  }
}

// Cartao montado (no boot, de volta depois de uma falha ou ao fim da copia do provisorio).
// Vale o cursor da RAM (cartao que voltou) ou a copia RTC (reinicio), se cada offset ainda for
// inicio de linha no arquivo. Sem cursor valido, nada e enviado ate a sincronizacao responder.
static void aoMontar() {
  zeraSegmentos();
  if (numeracao() == NUM_PROVISORIA) {   // cartao vazio: nada sai do provisorio
    cursorValido = false;
    rtcValida = false;
    rebobina();
    return;
  }
  uint32_t base[NUM_SENSORES];
  bool valido = cursorValido || rtcValida;
  for (uint8_t i = 0; i < NUM_SENSORES && valido; i++) {
    base[i] = cursorValido ? cur[i].confirmado : rtc.offset[i];
    if (!inicioDeLinha(i, base[i])) valido = false;
  }
  rtcValida = false;   // a copia RTC so serve uma vez
  if (valido) {
    for (uint8_t i = 0; i < NUM_SENSORES; i++) cur[i].confirmado = base[i];
  }
  cursorValido = valido;
  if (!valido) rtc.magico = 0;   // copia antiga nao vale mais
  rebobina();
  salvaRtc();
  Serial.println(valido ? "Envio: retomando do cursor guardado"
                        : "Envio: sem cursor guardado, aguardando a sincronizacao");
}

static uint8_t emVooDoSensor(uint8_t i) {
  uint8_t n = 0;
  for (uint8_t k = 0; k < nJanela; k++) {
    if (janela[(iniJanela + k) % ENVIO_JANELA].sensor == i) n++;
  }
  return n;
}

// Trata os PUBACK recebidos e avanca os cursores confirmados no trecho continuo da janela.
static void trataConfirmacoes() {
  int id;
  bool chegou = false;
  while (recebeConfirmacao(id)) {
    for (uint8_t k = 0; k < nJanela; k++) {
      EmVoo& e = janela[(iniJanela + k) % ENVIO_JANELA];
      if (e.msgId == id && !e.confirmado) {
        e.confirmado = true;
        chegou = true;
        break;
      }
    }
  }
  if (!chegou) return;
  bool mudou = false;
  while (nJanela > 0 && janela[iniJanela].confirmado) {
    const EmVoo& e = janela[iniJanela];
    cur[e.sensor].confirmado = e.fim;
    if (e.amostra > seg[e.sensor].maiorConfirmada) seg[e.sensor].maiorConfirmada = e.amostra;
    iniJanela = (iniJanela + 1) % ENVIO_JANELA;
    nJanela--;
    mudou = true;
  }
  if (mudou) salvaRtc();
}

// Pula a linha em cur[i].lido (invalida). Com a janela vazia, tudo o que foi lido esta
// confirmado, entao o cursor confirmado acompanha.
static void pulaLinha(uint8_t i, uint32_t prox) {
  if (cur[i].lido != 0) {   // offset 0 e o cabecalho: pulado sem aviso
    Serial.print("!!! Envio: linha invalida em ");
    Serial.print(SENSORES[i]->arquivo);
    Serial.print(" (offset ");
    Serial.print(cur[i].lido);
    Serial.println("), pulada");
  }
  cur[i].lido = prox;
  cur[i].temProx = false;
  if (nJanela == 0) {
    cur[i].confirmado = prox;
    salvaRtc();
  }
}

// Offset de inicio do segmento atual do sensor: o intervalo k, ou ultima + 1 depois deles.
static uint32_t inicioDoSegmento(uint8_t i) {
  const Segmentos& g = seg[i];
  if (g.k < g.n) return buscaAmostra(i, g.de[g.k]);
  return g.presente ? buscaAmostra(i, g.ultima + 1) : 0;
}

// Fim do intervalo atual: passa ao seguinte (ou a ultima + 1). So com nada deste sensor em voo,
// para o cursor confirmado nao voltar para tras quando o PUBACK de uma linha antiga chegar.
// false se ainda ha mensagens do sensor em voo.
static bool proximoSegmento(uint8_t i) {
  if (emVooDoSensor(i) > 0) return false;
  Segmentos& g = seg[i];
  if (g.ate[g.k] > g.apos) g.apos = g.ate[g.k];
  g.k++;
  uint32_t pos = inicioDoSegmento(i);
  cur[i].confirmado = pos;
  cur[i].lido = pos;
  cur[i].temProx = false;
  cur[i].fim = false;
  cacheSensor = -1;
  salvaRtc();
  return true;
}

// Le a proxima linha do sensor, se ainda nao lida. true se ha linha valida para publicar.
static bool espia(uint8_t i, uint32_t agora) {
  CursorSensor& c = cur[i];
  if (c.temProx) return true;
  if (c.fim) {
    if (tamanhoArquivoSensor(i) == c.tamFim) return false;
    c.fim = false;
  }
  for (uint8_t tentativa = 0; tentativa < 4; tentativa++) {   // limita o trabalho por chamada
    uint32_t prox = 0;
    cacheSensor = -1;
    ResultadoLinha r = leLinhaSensor(i, c.lido, linha, cache, &prox);
    bool noIntervalo = seg[i].k < seg[i].n;
    if (r == LINHA_OK) {
      if (noIntervalo && cache.amostra > seg[i].ate[seg[i].k]) {   // intervalo concluido
        if (!proximoSegmento(i)) return false;
        continue;
      }
      c.temProx = true;
      c.proxAmostra = cache.amostra;
      cacheSensor = i;
      cacheOffset = c.lido;
      cacheProx = prox;
      return true;
    }
    if (r == LINHA_FIM) {
      if (noIntervalo) {   // o resto do intervalo nao esta no cartao
        if (!proximoSegmento(i)) return false;
        continue;
      }
      c.fim = true;
      c.tamFim = tamanhoArquivoSensor(i);
      return false;
    }
    if (r == LINHA_ERRO) {
      esperaCartao.inicia(agora);
      return false;
    }
    pulaLinha(i, prox);
  }
  return false;
}

// Sensor com a linha de menor amostra (empate: o primeiro da lista), ou -1 se nao ha linha.
static int8_t escolhe(uint32_t agora) {
  int8_t m = -1;
  for (uint8_t i = 0; i < NUM_SENSORES; i++) {
    if (!espia(i, agora)) continue;
    if (m < 0 || cur[i].proxAmostra < cur[m].proxAmostra) m = i;
  }
  return m;
}

// ---------- Lote do backlog ----------

static char bufLote[ENVIO_LOTE_BYTES];   // payload do lote (estatico: fora da pilha do loop)

static uint8_t lotesEmVoo() {
  uint8_t n = 0;
  for (uint8_t k = 0; k < nJanela; k++) {
    if (janela[(iniJanela + k) % ENVIO_JANELA].lote) n++;
  }
  return n;
}

// Linhas ainda nao lidas do sensor (estimativa pelos bytes).
static uint32_t pendentesDoSensor(uint8_t i) {
  uint32_t t = tamanhoArquivoSensor(i);
  return t > cur[i].lido && tamMedioLinha ? (t - cur[i].lido) / tamMedioLinha : 0;
}

static void registraNaJanela(int id, uint8_t i, uint32_t fim, uint32_t amostra, uint32_t agora,
                             bool lote) {
  EmVoo& e = janela[(iniJanela + nJanela) % ENVIO_JANELA];
  e.msgId = id;
  e.fim = fim;
  e.amostra = amostra;
  e.enviadoEm = agora;
  e.sensor = i;
  e.confirmado = false;
  e.lote = lote;
  nJanela++;
}

// Publica as proximas linhas do sensor num lote (um sensor por lote, ate o fim do intervalo
// atual). false se nao montou nenhuma linha ou nao publicou (o envio individual tenta).
static bool enviaLote(uint8_t i, uint32_t agora) {
  int pos = montaCabecalhoLote(bufLote, sizeof(bufLote), SENSORES[i]->id);
  if (pos <= 0) return false;
  const size_t RESERVA = 3;   // "]}" e o zero final
  uint32_t inicio = cur[i].lido;
  uint32_t o = inicio;
  uint32_t ultima = 0;
  uint16_t n = 0;
  char item[TAM_LINHA_CSV + 48];
  for (uint8_t passo = 0; passo < 64; passo++) {
    uint32_t prox = 0;
    if (cacheSensor != (int8_t)i || cacheOffset != o) {
      cacheSensor = -1;
      ResultadoLinha r = leLinhaSensor(i, o, linha, cache, &prox);
      if (r == LINHA_INVALIDA) {   // pulada: o lote confirmado cobre a linha
        o = prox;
        continue;
      }
      if (r != LINHA_OK) break;
      cacheSensor = i;
      cacheOffset = o;
      cacheProx = prox;
    }
    prox = cacheProx;
    if (seg[i].k < seg[i].n && cache.amostra > seg[i].ate[seg[i].k]) break;   // fim do intervalo
    int w = montaLinhaLote(item, sizeof(item), cache);
    if (w < 0) {   // valor corrompido: pulada
      o = prox;
      cacheSensor = -1;
      continue;
    }
    size_t precisa = (size_t)w + (n ? 1 : 0);
    if (w == 0 || pos + precisa + RESERVA > sizeof(bufLote)) break;   // lote cheio
    if (n) bufLote[pos++] = ',';
    memcpy(bufLote + pos, item, w);
    pos += w;
    n++;
    ultima = cache.amostra;
    o = prox;
    cacheSensor = -1;
  }
  if (n == 0) return false;
  bufLote[pos++] = ']';
  bufLote[pos++] = '}';
  bufLote[pos] = 0;
  int id = publicaMqtt("telemetria/lote", bufLote);
  if (id <= 0) return false;
  registraNaJanela(id, i, o, ultima, agora, true);
  tamMedioLinha = (tamMedioLinha * 7 + (o - inicio) / n) / 8;
  cur[i].lido = o;
  cur[i].temProx = false;
  return true;
}

// Publica a proxima linha do sensor. false se nao foi possivel agora (tentar depois).
static bool envia(uint8_t i, uint32_t agora) {
  CursorSensor& c = cur[i];
  if (cacheSensor != (int8_t)i || cacheOffset != c.lido) {
    uint32_t prox = 0;
    cacheSensor = -1;
    ResultadoLinha r = leLinhaSensor(i, c.lido, linha, cache, &prox);
    if (r != LINHA_OK) {
      c.temProx = false;
      if (r == LINHA_INVALIDA) pulaLinha(i, prox);
      return r == LINHA_INVALIDA;
    }
    cacheSensor = i;
    cacheOffset = c.lido;
    cacheProx = prox;
  }
  char payload[TAM_PAYLOAD_TELEMETRIA];
  if (!montaTelemetriaCsv(payload, sizeof(payload), SENSORES[i]->id, cache)) {
    pulaLinha(i, cacheProx);
    cacheSensor = -1;
    return true;
  }
  int id = publicaMqtt("telemetria", payload);
  if (id <= 0) return false;   // sem sessao ou outbox cheio: a linha fica para a proxima tentativa

  registraNaJanela(id, i, cacheProx, cache.amostra, agora, false);
  tamMedioLinha = (tamMedioLinha * 7 + (cacheProx - c.lido)) / 8;
  c.lido = cacheProx;
  c.temProx = false;
  cacheSensor = -1;
  return true;
}

// ---------- Sincronizacao ----------

static void publicaPedido(uint32_t agora) {
  char p[256];
  pedidoAtual = (esp_random() & 0x7FFFFFFFu) | 1u;   // novo a cada pedido: so a resposta dele vale
  int n = snprintf(p, sizeof(p), "{\"device_id\":\"%s\",\"boot_id\":%lu,\"pedido\":%lu", DEVICE_ID,
                   (unsigned long)bootAtual(), (unsigned long)pedidoAtual);
  bool primeiro = true;
  for (uint8_t i = 0; i < NUM_SENSORES && n > 0 && (size_t)n < sizeof(p); i++) {
    if (seg[i].apos == 0) continue;
    n += snprintf(p + n, sizeof(p) - n, "%s\"%s\":%lu", primeiro ? ",\"apos\":{" : ",",
                  SENSORES[i]->id, (unsigned long)seg[i].apos);
    primeiro = false;
  }
  if (n > 0 && (size_t)n < sizeof(p)) n += snprintf(p + n, sizeof(p) - n, primeiro ? "}" : "}}");
  if (n <= 0 || (size_t)n >= sizeof(p)) return;
  // Sem sessao ou outbox cheio: repete em SYNC_REPETE_MS, como sem resposta.
  publicaMqtt("sync/pedido", p);
  precisaPedido = false;
  aguardandoResposta = true;
  pedidoEm = agora;
  conferidoEm = agora;
}

void aoReceberSync(const RespostaSync& r) {
  if (!aguardandoResposta || pedidoAtual == 0) {
    Serial.println("Resposta de sincronizacao ignorada: fora da janela de espera");
    return;
  }
  if (r.pedido != pedidoAtual) {     // de outro pedido (antigo) ou publicada por outro cliente
    Serial.println("Resposta de sincronizacao ignorada: nao corresponde ao pedido em curso");
    return;
  }
  aguardandoResposta = false;
  pedidoAtual = 0;

  // Numeracao: cartao nao lido (NUM_PENDENTE) ou vazio (NUM_PROVISORIA).
  uint32_t base = 0;
  for (uint8_t i = 0; i < NUM_SENSORES; i++) {
    if (r.s[i].presente && r.s[i].ultima > base) base = r.s[i].ultima;
  }
  aplicaNumeracao(base, r.bootId);

  bool conferencia = conferindo;
  conferindo = false;
  bool algum = false;
  for (uint8_t i = 0; i < NUM_SENSORES; i++) {
    Segmentos& g = seg[i];
    g.presente = r.s[i].presente;
    g.ultima = r.s[i].ultima;
    g.n = 0;
    g.k = 0;
    for (uint8_t j = 0; j < r.s[i].nFaltam; j++) {
      if (r.s[i].ate[j] <= g.apos) continue;   // ja tentado nesta sessao
      g.de[g.n] = r.s[i].de[j] > g.apos ? r.s[i].de[j] : g.apos + 1;
      g.ate[g.n] = r.s[i].ate[j];
      g.n++;
    }
    g.reposicionar = true;
    if (conferencia) {
      // Na conferencia, so volta quem tem intervalo novo ou ficou atras do que ja foi confirmado.
      bool atras = g.fotoPedido > 0 && (!g.presente || g.ultima < g.fotoPedido);
      if (g.n == 0 && atras && !g.refezUltima) g.refezUltima = true;
      else if (g.n == 0) g.reposicionar = false;
    }
    algum = algum || g.reposicionar;
  }
  if (conferencia && !algum) {
    estado = EM_DIA;
    Serial.println("Envio: em dia com a plataforma");
    return;
  }
  estado = BUSCANDO;
}

// Reposiciona os sensores pela resposta (BUSCANDO). As mensagens em voo terminam sozinhas, mas
// a janela e esquecida: o que for repetido e descartado pelo banco.
static void reposiciona() {
  nJanela = 0;
  iniJanela = 0;
  cacheSensor = -1;
  for (uint8_t i = 0; i < NUM_SENSORES; i++) {
    if (seg[i].reposicionar) {
      seg[i].k = 0;
      cur[i].confirmado = inicioDoSegmento(i);
    }
    cur[i].lido = cur[i].confirmado;
    cur[i].temProx = false;
    cur[i].fim = false;
  }
  cursorValido = true;
  salvaRtc();
}

static void novaSessao() {
  rebobina();
  zeraSegmentos();
  for (uint8_t i = 0; i < NUM_SENSORES; i++) {
    seg[i].apos = 0;
    seg[i].maiorConfirmada = 0;
    seg[i].refezUltima = false;
  }
  conferindo = false;
  aguardandoResposta = false;
  pedidoAtual = 0;
  precisaPedido = true;
  estado = AGUARDANDO_SYNC;
}

// ---------- Loop ----------

void atualizaEnvio(uint32_t agora) {
  trataConfirmacoes();
  uint32_t s = sessoesMqtt();
  if (s != sessaoVista) {   // nova sessao com o broker: o que estava em voo pode nao ter chegado
    sessaoVista = s;
    novaSessao();
  }
  if (!mqttConectado()) {
    if (nJanela > 0) rebobina();
    return;
  }
  if (sdOk && montagensSD() != montagemVista) {
    montagemVista = montagensSD();
    aoMontar();
    precisaPedido = true;
    conferindo = false;
    estado = AGUARDANDO_SYNC;
  }
  if (publicarPedidoSync(precisaPedido, aguardandoResposta, agora, pedidoEm)) {
    publicaPedido(agora);
  }

  if (!sdOk) return;   // cartao em falha: a telemetria sai da RAM (publicarSensores)
  if (copiaProvisoriaAtiva()) {
    atualizaCopiaProvisoria(ENVIO_LINHAS_POR_LOOP);
    return;
  }
  if (numeracao() == NUM_PROVISORIA) return;   // aguardando a sincronizacao para renumerar
  if (estado == BUSCANDO) {
    reposiciona();
    estado = ENVIANDO;
  }
  if (!cursorValido) return;   // sem cursor: espera a resposta

  if (nJanela > 0 && !janela[iniJanela].confirmado &&
      pubackVencido(agora, janela[iniJanela].enviadoEm)) {
    Serial.println("!!! Envio: PUBACK fora do prazo, reenviando a partir do cursor confirmado");
    rebobina();
  }
  if (!esperaCartao.liberada(agora, ESPERA_ERRO_SD_MS)) return;

  bool nadaAEnviar = false;
  for (uint8_t k = 0; k < ENVIO_LINHAS_POR_LOOP && nJanela < ENVIO_JANELA; k++) {
    int8_t m = escolhe(agora);
    if (m < 0) {
      nadaAEnviar = k == 0;
      break;
    }
    // Backlog grande no sensor: lote; senao (ou se o lote nao sair), mensagem individual.
    bool lote = pendentesDoSensor(m) > ENVIO_LOTE_MIN && lotesEmVoo() < ENVIO_JANELA_LOTE &&
                enviaLote(m, agora);
    if (!lote && !envia(m, agora)) break;
  }

  // Fim do backlog: conferencia com a plataforma (tudo confirmado e nada mais a ler).
  if (estado == ENVIANDO && nadaAEnviar && nJanela == 0 && !aguardandoResposta &&
      !esperaCartao.ativa) {
    for (uint8_t i = 0; i < NUM_SENSORES; i++) seg[i].fotoPedido = seg[i].maiorConfirmada;
    conferindo = true;
    publicaPedido(agora);
  }

  // Em dia: confere de tempos em tempos. Se o backend perdeu linhas depois do PUBACK (fila cheia
  // ou reinicio), a resposta traz o intervalo que falta e o envio volta a buscar no cartao.
  if (estado == EM_DIA && nJanela == 0 && !aguardandoResposta &&
      conferenciaPeriodicaVencida(agora, conferidoEm)) {
    for (uint8_t i = 0; i < NUM_SENSORES; i++) seg[i].fotoPedido = seg[i].maiorConfirmada;
    conferindo = true;
    publicaPedido(agora);
  }
}

uint32_t linhasPendentes() {
  if (!sdOk) return 0;
  if (!cursorValido || numeracao() == NUM_PROVISORIA) return LINHAS_DESCONHECIDAS;
  uint32_t bytes = 0;
  for (uint8_t i = 0; i < NUM_SENSORES; i++) {
    uint32_t t = tamanhoArquivoSensor(i);
    if (t > cur[i].confirmado) bytes += t - cur[i].confirmado;
  }
  return tamMedioLinha ? (bytes + tamMedioLinha - 1) / tamMedioLinha : 0;
}
