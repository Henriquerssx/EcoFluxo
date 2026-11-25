#include <Arduino.h>
#include <WiFi.h>
#include <WebServer.h>   // ja vem com o pacote ESP32
#include <DNSServer.h>   // ja vem com o pacote ESP32 (usa o AsyncUDP, tambem do pacote)
#include "config.h"
#include "rede.h"
#include "portal.h"

static const uint16_t PORTA_DNS = 53;
static const uint8_t MAX_REDES_LISTA = 20;   // limita o tamanho da pagina em locais com muitas redes

static WebServer servidor(80);
static DNSServer dns;
static bool rotasRegistradas = false;

// ---------- Envio da pagina em pedacos ----------

// Junta o texto num buffer na pilha e manda um pedaco (chunk) a cada TAM_PEDACO bytes.
// A pilha do loop() comporta o buffer; nada fica no heap alem do proprio servidor.
class Pagina {
 public:
  static const size_t TAM_PEDACO = 512;

  // Comeca a resposta com tamanho desconhecido: o servidor usa chunked e fecha no fim.
  explicit Pagina(int codigoHttp) {
    servidor.setContentLength(CONTENT_LENGTH_UNKNOWN);
    servidor.send(codigoHttp, "text/html; charset=utf-8", "");
  }
  ~Pagina() { descarrega(); }   // o servidor manda o pedaco final ao terminar o tratamento

  void add(const char* t, size_t len) {
    while (len) {
      size_t k = TAM_PEDACO - n;
      if (k > len) k = len;
      memcpy(buf + n, t, k);
      n += k;
      t += k;
      len -= k;
      if (n == TAM_PEDACO) descarrega();
    }
  }
  void add(const char* t) { add(t, strlen(t)); }
  void addNum(long v) {
    char b[12];
    int k = snprintf(b, sizeof(b), "%ld", v);
    if (k > 0) add(b, (size_t)k);
  }
  // Nome de rede vem de fora (qualquer vizinho): escapa antes de por no HTML.
  void addEscapado(const char* t) {
    for (; *t; t++) {
      switch (*t) {
        case '&':  add("&amp;");  break;
        case '<':  add("&lt;");   break;
        case '>':  add("&gt;");   break;
        case '"':  add("&quot;"); break;
        case '\'': add("&#39;");  break;
        default:   add(t, 1);
      }
    }
  }

 private:
  void descarrega() {
    if (n) servidor.sendContent(buf, n);   // nunca um pedaco vazio: ele encerraria a resposta
    n = 0;
  }
  char buf[TAM_PEDACO];
  size_t n = 0;
};

static void abreHtml(Pagina& p, bool atualizaSozinha) {
  p.add("<!DOCTYPE html><html><head><meta charset='utf-8'>"
        "<meta name='viewport' content='width=device-width,initial-scale=1'>");
  if (atualizaSozinha) p.add("<meta http-equiv='refresh' content='3'>");
  p.add("<title>EcoFluxo - Wi-Fi</title><style>"
        "body{font-family:sans-serif;max-width:420px;margin:24px auto;padding:0 16px;color:#222}"
        "label{display:block;margin-top:14px}"
        "select,input{width:100%;padding:10px;font-size:16px;box-sizing:border-box;margin-top:4px}"
        "button{margin-top:18px;width:100%;padding:12px;font-size:16px}"
        "small{color:#666}</style></head><body><h2>EcoFluxo &middot; Rede Wi-Fi</h2><p>Medidor <b>");
  p.add(DEVICE_ID);
  p.add("</b></p>");
}

// Pagina curta de resposta (erro ou confirmacao).
static void enviaMensagem(int codigoHttp, const char* titulo, const char* texto, const char* ssid,
                          bool comVoltar) {
  Pagina p(codigoHttp);
  abreHtml(p, false);
  p.add("<h3>");
  p.add(titulo);
  p.add("</h3><p>");
  p.add(texto);
  if (ssid) {
    p.add(" <b>");
    p.addEscapado(ssid);
    p.add("</b>.");
  }
  p.add("</p>");
  if (comVoltar) p.add("<p><a href='/'>Voltar</a></p>");
  p.add("</body></html>");
}

// ---------- Rotas ----------

// Comeca uma busca de redes em segundo plano (nao bloqueia o loop).
static void procuraRedes() {
  WiFi.scanDelete();
  WiFi.scanNetworks(true);
}

static void redirecionaParaPagina() {
  char url[32];
  IPAddress ip = WiFi.softAPIP();
  snprintf(url, sizeof(url), "http://%u.%u.%u.%u/", ip[0], ip[1], ip[2], ip[3]);
  servidor.sendHeader("Location", url, true);
  servidor.send(302, "text/plain", "");
}

// Pagina inicial: lista das redes encontradas, campo para rede oculta e senha.
static void trataInicio() {
  int16_t qtd = WiFi.scanComplete();
  if (qtd == WIFI_SCAN_FAILED) procuraRedes();   // busca nao iniciada ou com erro: comeca outra
  bool procurando = qtd < 0;

  Pagina p(200);
  abreHtml(p, procurando);
  if (procurando) {
    p.add("<p>Procurando redes... a p&aacute;gina atualiza sozinha.</p></body></html>");
    return;
  }
  p.add("<form method='POST' action='/salvar'><label>Rede encontrada<select name='ssid'>");
  uint8_t listadas = 0;
  for (int16_t i = 0; i < qtd && listadas < MAX_REDES_LISTA; i++) {
    const wifi_ap_record_t* r = (const wifi_ap_record_t*)WiFi.getScanInfoByIndex(i);
    if (!r || r->ssid[0] == 0) continue;   // rede oculta: vai pelo campo de texto
    const char* nome = (const char*)r->ssid;
    bool repetida = false;   // a mesma rede com mais de um roteador aparece varias vezes
    for (int16_t j = 0; j < i && !repetida; j++) {
      const wifi_ap_record_t* o = (const wifi_ap_record_t*)WiFi.getScanInfoByIndex(j);
      repetida = o && strcmp((const char*)o->ssid, nome) == 0;
    }
    if (repetida) continue;
    p.add("<option value='");
    p.addEscapado(nome);
    p.add("'>");
    p.addEscapado(nome);
    p.add(" (");
    p.addNum(r->rssi);
    p.add(" dBm");
    if (r->authmode == WIFI_AUTH_OPEN) p.add(", aberta");
    p.add(")</option>");
    listadas++;
  }
  if (listadas == 0) p.add("<option value=''>Nenhuma rede encontrada</option>");
  p.add("</select></label>"
        "<label>Ou digite o nome da rede <small>(rede oculta)</small>"
        "<input name='ssid_manual' maxlength='32' autocomplete='off' autocapitalize='none'></label>"
        "<label>Senha <small>(vazia para rede aberta)</small>"
        "<input name='senha' type='password' maxlength='63'></label>"
        "<button type='submit'>Salvar e conectar</button></form>"
        "<p><a href='/procurar'>Procurar redes de novo</a></p>"
        "<p><small>S&oacute; redes de 2,4 GHz. Ao salvar, a rede EcoFluxo sai do ar e o medidor "
        "conecta na rede escolhida, sem reiniciar; a medi&ccedil;&atilde;o continua normalmente.</small></p>"
        "</body></html>");
}

// Recebe a rede e a senha. Os valores passam por String (API do WebServer) so durante o pedido
// e sao copiados para buffers fixos.
static void trataSalvar() {
  char ssid[33];
  char senha[64];
  String v = servidor.arg("ssid_manual");
  v.trim();
  if (v.length() == 0) v = servidor.arg("ssid");
  if (v.length() < 1 || v.length() > 32) {
    enviaMensagem(400, "Rede inv&aacute;lida",
                  "Escolha uma rede da lista ou digite o nome (at&eacute; 32 caracteres).", nullptr, true);
    return;
  }
  snprintf(ssid, sizeof(ssid), "%s", v.c_str());
  v = servidor.arg("senha");
  if ((v.length() > 0 && v.length() < 8) || v.length() > 63) {
    enviaMensagem(400, "Senha inv&aacute;lida",
                  "A senha de rede WPA/WPA2 tem de 8 a 63 caracteres (deixe vazia s&oacute; para rede aberta).",
                  nullptr, true);
    return;
  }
  snprintf(senha, sizeof(senha), "%s", v.c_str());
  v = String();   // libera a copia da senha

  bool ok = salvaRedeWifi(ssid, senha);
  memset(senha, 0, sizeof(senha));
  if (!ok) {
    enviaMensagem(500, "Erro ao salvar", "N&atilde;o foi poss&iacute;vel gravar a rede. Tente de novo.",
                  nullptr, true);
    return;
  }
  enviaMensagem(200, "Rede salva",
                "A rede EcoFluxo vai sair do ar e pode fechar esta p&aacute;gina. O medidor vai se conectar em",
                ssid, false);
}

static void registraRotas() {
  if (rotasRegistradas) return;
  rotasRegistradas = true;
  servidor.on("/", HTTP_GET, trataInicio);
  servidor.on("/procurar", HTTP_GET, []() {
    procuraRedes();
    redirecionaParaPagina();
  });
  servidor.on("/salvar", HTTP_POST, trataSalvar);
  // Portal cativo: qualquer outro endereco (testes de conexao do Android/iOS) vai para a pagina.
  servidor.onNotFound(redirecionaParaPagina);
}

// ---------- Interface ----------

void iniciaPaginaPortal() {
  dns.setErrorReplyCode(DNSReplyCode::NoError);
  if (!dns.start(PORTA_DNS, "*", WiFi.softAPIP())) {
    Serial.println("!!! Portal: DNS nao iniciou (a pagina abre so digitando o endereco)");
  }
  registraRotas();
  servidor.begin();
  procuraRedes();
}

void paraPaginaPortal() {
  servidor.stop();
  dns.stop();
  WiFi.scanDelete();
}

void atendePaginaPortal() {
  servidor.handleClient();   // o DNS responde sozinho, na tarefa do AsyncUDP
}
