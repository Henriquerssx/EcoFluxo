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
  // Visual da plataforma EcoFluxo (cores de src/frontend/app/hydrovolt.css). Tudo embutido: o celular
  // ligado na rede do portal nao tem internet para baixar fontes ou imagens. A logo e o SVG da plataforma.
  p.add("<title>EcoFluxo - Wi-Fi</title><style>"
        "*{box-sizing:border-box}"
        "body{margin:0;font:16px/1.45 system-ui,-apple-system,'Segoe UI',sans-serif;background:#fff;color:#0C1C22}"
        ".c{max-width:440px;margin:0 auto;padding:0 16px}"
        "header{background:linear-gradient(140deg,#072F3A,#0B4A5A 60%,#0E8F85);color:#fff;padding:22px 0 26px}"
        ".lg{display:flex;align-items:center;gap:10px;font-weight:800;font-size:20px;letter-spacing:-.04em}"
        ".lg svg{width:34px;height:34px;border-radius:9px;box-shadow:0 0 0 1px rgba(255,255,255,.35)}"
        "h1{font-size:24px;margin:18px 0 4px;letter-spacing:-.02em}"
        "header p{margin:0;color:#DCEEEE;font-size:14px}"
        "main.c{padding-top:72px}"
        "h2{font-size:19px;margin:0 0 8px}.e h2{color:#D5001C}.o h2{color:#13774A}"
        "main p{margin:0 0 8px;color:#2B3D44}"
        "label{display:block;font-size:13px;font-weight:600;color:#2B3D44;margin-top:16px}"
        "label:first-child{margin-top:0}"
        "select,input{width:100%;margin-top:6px;padding:12px 14px;font:inherit;border:1px solid #D3DBDE;"
        "border-radius:12px;background:#F5F7F7;color:#0C1C22}"
        "select:focus,input:focus{outline:2px solid #0E8F85;border-color:#0E8F85;background:#fff}"
        "button{margin-top:22px;width:100%;padding:14px;font:600 16px system-ui,sans-serif;color:#fff;"
        "background:#0B4A5A;border:0;border-radius:999px}"
        "button:active{background:#083B48}"
        ".b2{display:block;margin-top:12px;padding:12.5px;text-align:center;border:1.5px solid #0B4A5A;"
        "border-radius:999px;color:#0B4A5A}.b2:active{background:#E9EEEF}"
        "a{color:#0E8F85;font-weight:600;text-decoration:none}"
        ".n{margin:20px 0 24px;color:#44575E;font-size:13px}.n p{margin:0 0 10px;color:#44575E}"
        "</style></head><body><header><div class='c'><div class='lg'>"
        "<svg viewBox='0 0 48 48'><rect width='48' height='48' rx='12' fill='#0B4A5A'/>"
        "<path d='M14.5 22.5a11 11 0 0 1 11 11M14.5 13.5a20 20 0 0 1 20 20' fill='none' stroke='#fff' "
        "stroke-width='4.4' stroke-linecap='round'/><circle cx='15.5' cy='32.5' r='4.4' fill='#E30613'/></svg>"
        "EcoFluxo</div><h1>Configurar Wi-Fi</h1><p>Medidor <b>");
  p.add(DEVICE_ID);
  p.add("</b></p></div></header>");
}

// Pagina curta de resposta (erro ou confirmacao): titulo vermelho no erro, verde na confirmacao.
static void enviaMensagem(int codigoHttp, const char* titulo, const char* texto, const char* ssid,
                          bool comVoltar) {
  Pagina p(codigoHttp);
  abreHtml(p, false);
  p.add(codigoHttp >= 400 ? "<main class='c e'><h2>" : "<main class='c o'><h2>");
  p.add(titulo);
  p.add("</h2><p>");
  p.add(texto);
  if (ssid) {
    p.add(" <b>");
    p.addEscapado(ssid);
    p.add("</b>.");
  }
  p.add("</p>");
  if (comVoltar) p.add("<p><a href='/'>Voltar</a></p>");
  p.add("</main></body></html>");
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

// Pagina inicial: lista das redes encontradas e senha.
static void trataInicio() {
  int16_t qtd = WiFi.scanComplete();
  if (qtd == WIFI_SCAN_FAILED) procuraRedes();   // busca nao iniciada ou com erro: comeca outra
  bool procurando = qtd < 0;

  Pagina p(200);
  abreHtml(p, procurando);
  if (procurando) {
    p.add("<main class='c'><p>Procurando redes... a p&aacute;gina atualiza sozinha.</p></main></body></html>");
    return;
  }
  p.add("<main class='c'><form method='POST' action='/salvar'><label>Rede<select name='ssid'>");
  uint8_t listadas = 0;
  for (int16_t i = 0; i < qtd && listadas < MAX_REDES_LISTA; i++) {
    const wifi_ap_record_t* r = (const wifi_ap_record_t*)WiFi.getScanInfoByIndex(i);
    if (!r || r->ssid[0] == 0) continue;   // rede oculta (sem nome): nao aparece na lista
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
        "<label>Senha<input name='senha' type='password' maxlength='63' placeholder='Vazia para rede aberta'>"
        "</label><button type='submit'>Salvar e conectar</button></form>"
        "<a class='b2' href='/procurar'>Procurar redes</a>"
        "<div class='n'><p>S&oacute; redes de 2,4 GHz. Ao salvar, a rede EcoFluxo sai do ar e o medidor "
        "conecta na rede escolhida, sem reiniciar; a medi&ccedil;&atilde;o continua normalmente.</p></div>"
        "</main></body></html>");
}

// Recebe a rede e a senha. Os valores passam por String (API do WebServer) so durante o pedido
// e sao copiados para buffers fixos.
static void trataSalvar() {
  char ssid[33];
  char senha[64];
  String v = servidor.arg("ssid");
  if (v.length() < 1 || v.length() > 32) {
    enviaMensagem(400, "Rede inv&aacute;lida", "Escolha uma rede da lista.", nullptr, true);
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
