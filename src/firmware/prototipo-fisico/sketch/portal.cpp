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

// Cabecalhos defensivos aplicados em todas as respostas do portal (RNF06).
static void enviaCabecalhosSeguranca() {
  servidor.sendHeader("Cache-Control", "no-store, no-cache, must-revalidate, max-age=0", true);
  servidor.sendHeader("Pragma", "no-cache", true);
  servidor.sendHeader("X-Frame-Options", "DENY", true);
  servidor.sendHeader("X-Content-Type-Options", "nosniff", true);
  servidor.sendHeader("Referrer-Policy", "no-referrer", true);
  servidor.sendHeader("Content-Security-Policy",
                      "default-src 'none'; style-src 'unsafe-inline'; img-src 'self' data:; "
                      "form-action 'self'; frame-ancestors 'none'",
                      true);
}

// ---------- Envio da pagina em pedacos ----------

// Junta o texto num buffer na pilha e manda um pedaco (chunk) a cada TAM_PEDACO bytes.
// A pilha do loop() comporta o buffer; nada fica no heap alem do proprio servidor.
class Pagina {
 public:
  static const size_t TAM_PEDACO = 512;

  // Comeca a resposta com tamanho desconhecido: o servidor usa chunked e fecha no fim.
  explicit Pagina(int codigoHttp) {
    enviaCabecalhosSeguranca();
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
  p.add("<!DOCTYPE html><html lang='pt-BR'><head><meta charset='utf-8'>"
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
        "a{color:#0E8F85;font-weight:600;text-decoration:none}"
        ".n{margin:20px 0 24px;color:#44575E;font-size:13px}.n p{margin:0 0 10px;color:#44575E}"
        ".av{margin:0 0 18px;padding:12px 14px;border-radius:12px;background:#FFF6E0;color:#5C4300;font-size:14px}"
        "option:disabled{color:#8A979C}"
        ".et{list-style:none;padding:0;margin:14px 0}.et li{display:flex;gap:10px;align-items:center;padding:10px 12px;"
        "margin-bottom:8px;border-radius:12px;background:#F5F7F7;font-weight:600}"
        ".et span{width:26px;height:26px;border-radius:50%;display:grid;place-items:center;flex:none;"
        "background:#D3DBDE;color:#0C1C22}.et i{font-weight:400;color:#44575E}"
        ".et .ok span{background:#13774A;color:#fff}.et .er{background:#FDECEE}.et .er span{background:#D5001C;color:#fff}"
        ".et .an span{background:#0E8F85;color:#fff}.et .pe{color:#6B7B80}"
        ".msg{padding:12px 14px;border-radius:12px;background:#FDECEE;color:#5A0010}"
        ".b3{background:#fff;color:#0B4A5A;border:1.5px solid #0B4A5A;margin-top:8px}"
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

// ---------- Seguranca do portal ----------

// So a rede do portal (AP) atende. Durante o teste a estacao entra numa rede do predio, e o servidor
// web nao pode ficar acessivel por ela: o pedido que chega por outra interface e recusado.
static bool pelaRedeDoPortal() {
  if (servidor.client().localIP() == WiFi.softAPIP()) return true;
  Serial.println("!!! Portal: requisicao recusada fora da interface AP");
  enviaCabecalhosSeguranca();
  servidor.send(403, "text/plain", "");
  return false;
}

// Confere se o cabecalho Host corresponde exatamente ao IP do SoftAP (com ou sem :80).
// Impede DNS rebinding em GET (evita exposicao do token de 128 bits) e exige Host presente em POST.
static bool hostDoPortal() {
  IPAddress ip = WiFi.softAPIP();
  char hostSemPorta[20];
  char hostComPorta[24];
  snprintf(hostSemPorta, sizeof(hostSemPorta), "%u.%u.%u.%u", ip[0], ip[1], ip[2], ip[3]);
  snprintf(hostComPorta, sizeof(hostComPorta), "%s:80", hostSemPorta);
  String host = servidor.header("Host");
  return host.length() > 0 &&
         (strcmp(host.c_str(), hostSemPorta) == 0 || strcmp(host.c_str(), hostComPorta) == 0);
}

// Valida Host (obrigatorio, contra DNS rebinding) e Origin/Referer (contra CSRF / requisicao
// forjada de outra origem) em todas as rotas POST que alteram estado do dispositivo.
static bool origemDoPortal() {
  if (!hostDoPortal()) {
    Serial.println("!!! Portal: requisicao recusada (cabecalho Host ausente ou invalido)");
    enviaMensagem(403, "Origem n&atilde;o autorizada",
                  "Acesse o portal diretamente pelo endere&ccedil;o exibido no display.", nullptr, true);
    return false;
  }

  IPAddress ip = WiFi.softAPIP();
  char origemSemPorta[28];
  char origemComPorta[32];
  snprintf(origemSemPorta, sizeof(origemSemPorta), "http://%u.%u.%u.%u", ip[0], ip[1], ip[2], ip[3]);
  snprintf(origemComPorta, sizeof(origemComPorta), "%s:80", origemSemPorta);

  String origin = servidor.header("Origin");
  if (origin.length() > 0) {
    if (strcmp(origin.c_str(), origemSemPorta) != 0 && strcmp(origin.c_str(), origemComPorta) != 0) {
      Serial.println("!!! Portal: requisicao recusada (cabecalho Origin de outra origem)");
      enviaMensagem(403, "Origem n&atilde;o autorizada",
                    "Requisi&ccedil;&atilde;o bloqueada por origem inv&aacute;lida.", nullptr, true);
      return false;
    }
    return true;
  }

  String referer = servidor.header("Referer");
  if (referer.length() > 0) {
    size_t lenSem = strlen(origemSemPorta);
    size_t lenCom = strlen(origemComPorta);
    const char* ref = referer.c_str();
    bool okSem = strncmp(ref, origemSemPorta, lenSem) == 0 && (ref[lenSem] == '\0' || ref[lenSem] == '/');
    bool okCom = strncmp(ref, origemComPorta, lenCom) == 0 && (ref[lenCom] == '\0' || ref[lenCom] == '/');
    if (!okSem && !okCom) {
      Serial.println("!!! Portal: requisicao recusada (cabecalho Referer de outra origem)");
      enviaMensagem(403, "Origem n&atilde;o autorizada",
                    "Requisi&ccedil;&atilde;o bloqueada por refer&ecirc;ncia inv&aacute;lida.", nullptr, true);
      return false;
    }
  }
  return true;
}

// Pedido que altera algo precisa do codigo da sessao do portal (128 bits, muda a cada abertura
// pelo botao e apos salvar): outra pagina aberta no celular nao consegue trocar a rede.
static bool comToken() {
  String t = servidor.arg("t");
  if (tokenPortalValido(t.c_str())) return true;
  Serial.println("!!! Portal: requisicao recusada (token de sessao ausente ou invalido)");
  enviaMensagem(403, "Sess&atilde;o expirada",
                "Abra a p&aacute;gina de novo pelo endere&ccedil;o do display e repita a opera&ccedil;&atilde;o.",
                nullptr, true);
  return false;
}

static void campoToken(Pagina& p) {
  p.add("<input type='hidden' name='t' value='");
  p.add(tokenPortal());
  p.add("'>");
}

// ---------- Compatibilidade da rede ----------

// O que o EcoFluxo aceita: 2,4 GHz (o radio do ESP32 nem enxerga 5 GHz) com senha simples
// (WPA2/WPA3 Pessoal) ou aberta. Redes corporativas (WPA2-Enterprise, com usuario e certificado) e
// de seguranca antiga (WEP, WPA) sao marcadas antes de pedir a senha.
enum TipoRede : uint8_t { REDE_OK = 0, REDE_CORPORATIVA, REDE_ANTIGA };

static TipoRede tipoDaRede(wifi_auth_mode_t m) {
  switch (m) {
    case WIFI_AUTH_OPEN:
    case WIFI_AUTH_WPA2_PSK:
    case WIFI_AUTH_WPA_WPA2_PSK:
    case WIFI_AUTH_WPA3_PSK:
    case WIFI_AUTH_WPA2_WPA3_PSK:
    case WIFI_AUTH_WPA3_EXT_PSK:
    case WIFI_AUTH_WPA3_EXT_PSK_MIXED_MODE:
      return REDE_OK;
    case WIFI_AUTH_ENTERPRISE:
    case WIFI_AUTH_WPA3_ENT_192:
    case WIFI_AUTH_WPA3_ENTERPRISE:
    case WIFI_AUTH_WPA2_WPA3_ENTERPRISE:
    case WIFI_AUTH_WPA_ENTERPRISE:
      return REDE_CORPORATIVA;
    default:
      return REDE_ANTIGA;   // WEP, WPA, WAPI, OWE, DPP
  }
}

// Procura o nome na ultima busca. Retorna o melhor caso (uma rede compativel com o mesmo nome
// basta) e se ela e aberta; false se a rede nao apareceu na busca (digitada, oculta ou 5 GHz).
static bool redeDaBusca(const char* ssid, TipoRede* tipo, bool* aberta) {
  int16_t qtd = WiFi.scanComplete();
  bool achou = false;
  *tipo = REDE_ANTIGA;
  *aberta = false;
  for (int16_t i = 0; i < qtd; i++) {
    const wifi_ap_record_t* r = (const wifi_ap_record_t*)WiFi.getScanInfoByIndex(i);
    if (!r || strcmp((const char*)r->ssid, ssid) != 0) continue;
    TipoRede t = tipoDaRede(r->authmode);
    if (!achou || t < *tipo) {
      *tipo = t;
      *aberta = r->authmode == WIFI_AUTH_OPEN;
    }
    achou = true;
  }
  return achou;
}

// ---------- Rotas ----------

// Comeca uma busca de redes em segundo plano (nao bloqueia o loop).
static void procuraRedes() {
  WiFi.scanDelete();
  WiFi.scanNetworks(true);
}

static void redireciona(const char* caminho, int codigo = 302) {
  char url[48];
  IPAddress ip = WiFi.softAPIP();
  snprintf(url, sizeof(url), "http://%u.%u.%u.%u%s", ip[0], ip[1], ip[2], ip[3], caminho);
  enviaCabecalhosSeguranca();
  servidor.sendHeader("Location", url, true);
  servidor.send(codigo, "text/plain", "");
}

static void redirecionaParaPagina() {
  if (!pelaRedeDoPortal()) return;
  redireciona("/");
}

static bool dnsAtivo = false;
static void ligaDns() {
  if (dnsAtivo) return;
  dns.setErrorReplyCode(DNSReplyCode::NoError);
  dnsAtivo = dns.start(PORTA_DNS, "*", WiFi.softAPIP());
  if (!dnsAtivo) Serial.println("!!! Portal: DNS nao iniciou (a pagina abre so digitando o endereco)");
}
// Durante o teste a estacao esta numa rede do predio: o DNS cativo (que responde para qualquer
// interface) fica desligado. A pagina de progresso usa o IP direto e nao precisa dele.
static void desligaDns() {
  if (!dnsAtivo) return;
  dns.stop();
  dnsAtivo = false;
}

// Texto da falha para quem esta no celular: o que aconteceu e o que fazer.
static const char* textoFalha(MotivoFalha m) {
  switch (m) {
    case FALHA_SENHA:
      return "A rede recusou a senha. Confira mai&uacute;sculas, min&uacute;sculas e n&uacute;meros e tente de novo.";
    case FALHA_NAO_ENCONTRADA:
      return "O medidor n&atilde;o encontrou a rede. Ela pode estar longe, desligada ou ser s&oacute; de 5 GHz: o "
             "EcoFluxo s&oacute; funciona em redes de 2,4 GHz. Aproxime o medidor do roteador ou pe&ccedil;a &agrave; TI "
             "uma rede de 2,4 GHz.";
    case FALHA_SEGURANCA:
      return "Esta rede usa um tipo de seguran&ccedil;a que o EcoFluxo n&atilde;o aceita (corporativa, com usu&aacute;rio "
             "e certificado, ou WEP/WPA antigos). Use uma rede de 2,4 GHz com senha simples (WPA2 Pessoal).";
    case FALHA_WIFI_PRAZO:
      return "O medidor n&atilde;o conseguiu entrar na rede em 20 s. Confira se ela &eacute; de 2,4 GHz e se o sinal "
             "chega at&eacute; aqui.";
    case FALHA_SEM_IP:
      return "O medidor entrou na rede, mas o roteador n&atilde;o entregou um endere&ccedil;o (DHCP). A rede pode estar "
             "cheia ou bloquear aparelhos novos: fale com a TI do pr&eacute;dio.";
    case FALHA_WIFI_CAIU:
      return "A conex&atilde;o com a rede caiu durante o teste. Aproxime o medidor do roteador e tente de novo.";
    case FALHA_BROKER:
      return "A rede funciona, mas o medidor n&atilde;o alcan&ccedil;ou a plataforma. O firewall do pr&eacute;dio pode "
             "estar bloqueando a porta 8883: pe&ccedil;a &agrave; TI para liber&aacute;-la. Voc&ecirc; pode usar a rede "
             "assim mesmo: as medi&ccedil;&otilde;es ficam no cart&atilde;o e sobem quando a conex&atilde;o voltar.";
    case FALHA_ASSINATURA:
      return "O medidor conectou na plataforma, mas ela recusou os comandos deste medidor (permiss&atilde;o no broker). "
             "Avise o respons&aacute;vel pela plataforma. Voc&ecirc; pode usar a rede assim mesmo: as medi&ccedil;&otilde;es "
             "continuam chegando.";
    case FALHA_GRAVACAO:
      return "A rede funcionou, mas o medidor n&atilde;o conseguiu salv&aacute;-la na mem&oacute;ria. Tente de novo.";
    default:
      return "N&atilde;o foi poss&iacute;vel conectar. Tente de novo.";
  }
}

// Uma linha do progresso: feito, em andamento, falhou ou ainda nao chegou.
static void linhaEtapa(Pagina& p, uint8_t n, const char* nome, const SituacaoTeste& s) {
  EtapaConexao e = (EtapaConexao)(n - 1);
  const char* classe;
  const char* marca;
  if (s.resultado == TESTE_OK || s.etapa > e) { classe = "ok"; marca = "&#10003;"; }
  else if (s.etapa < e) { classe = "pe"; marca = "&#9675;"; }
  else if (s.resultado == TESTE_FALHOU) { classe = "er"; marca = "&#10007;"; }
  else { classe = "an"; marca = "&#8230;"; }
  p.add("<li class='");
  p.add(classe);
  p.add("'><span>");
  p.add(marca);
  p.add("</span>");
  p.addNum(n);
  p.add(". ");
  p.add(nome);
  if (s.resultado == TESTE_ANDAMENTO && s.etapa == e) p.add(" <i>(testando)</i>");
  p.add("</li>");
}

// Progresso do teste: Wi-Fi -> IP obtido -> plataforma conectada. Atualiza sozinha enquanto testa.
static void trataStatus() {
  if (!pelaRedeDoPortal()) return;
  if (!hostDoPortal()) return redireciona("/");
  SituacaoTeste s = situacaoTeste();
  if (s.resultado == TESTE_PARADO) return redireciona("/");
  Pagina p(200);
  abreHtml(p, s.resultado == TESTE_ANDAMENTO);
  p.add(s.resultado == TESTE_FALHOU ? "<main class='c e'>" : s.resultado == TESTE_OK ? "<main class='c o'>" : "<main class='c'>");
  p.add(s.resultado == TESTE_OK ? "<h2>Conectado e salvo</h2>" : s.resultado == TESTE_FALHOU ? "<h2>N&atilde;o conectou</h2>"
                                                                                           : "<h2>Testando a rede</h2>");
  p.add("<p>Rede <b>");
  p.addEscapado(s.ssid);
  p.add("</b></p><ol class='et'>");
  linhaEtapa(p, 1, "Rede Wi-Fi (senha aceita)", s);
  linhaEtapa(p, 2, "Endere&ccedil;o IP obtido", s);
  linhaEtapa(p, 3, "Plataforma EcoFluxo conectada", s);
  p.add("</ol>");
  if (s.resultado == TESTE_ANDAMENTO) {
    p.add("<p class='n'>Leva at&eacute; 1 minuto. Se o celular sair da rede EcoFluxo durante o teste, conecte de novo "
          "e abra <b>");
    char ip[20];
    snprintf(ip, sizeof(ip), "%u.%u.%u.%u", IP_AP_PORTAL[0], IP_AP_PORTAL[1], IP_AP_PORTAL[2], IP_AP_PORTAL[3]);
    p.add(ip);
    p.add("</b>.</p>");
  } else if (s.resultado == TESTE_OK) {
    p.add("<p>A rede foi salva. A rede EcoFluxo sai do ar em instantes e o medidor continua medindo normalmente, "
          "j&aacute; conectado. Pode fechar esta p&aacute;gina.</p>");
  } else {
    p.add("<p class='msg'>");
    p.add(textoFalha(s.motivo));
    p.add("</p><p class='n'>A rede que j&aacute; estava salva n&atilde;o mudou.</p>");
    if (s.motivo == FALHA_BROKER || s.motivo == FALHA_ASSINATURA) {
      p.add("<form method='POST' action='/usar'>");
      campoToken(p);
      p.add("<button type='submit' class='b3'>Usar esta rede assim mesmo</button></form>");
    }
    p.add("<form method='POST' action='/novo'>");
    campoToken(p);
    p.add("<button type='submit' class='b3'>Tentar de novo</button></form>");
  }
  p.add("</main></body></html>");
}

// Pagina inicial: lista das redes encontradas (com o que e compativel), campo para digitar o nome
// de uma rede que nao aparece e a senha.
static void trataInicio() {
  if (!pelaRedeDoPortal()) return;
  if (!hostDoPortal()) return redireciona("/");
  SituacaoTeste s = situacaoTeste();
  if (s.resultado == TESTE_ANDAMENTO || s.resultado == TESTE_OK || s.resultado == TESTE_FALHOU) {
    return redireciona("/status");
  }
  ligaDns();
  int16_t qtd = WiFi.scanComplete();
  if (qtd == WIFI_SCAN_FAILED) procuraRedes();   // busca nao iniciada ou com erro: comeca outra
  bool procurando = qtd < 0;

  Pagina p(200);
  abreHtml(p, procurando);
  if (procurando) {
    p.add("<main class='c'><p>Procurando redes... a p&aacute;gina atualiza sozinha.</p></main></body></html>");
    return;
  }
  p.add("<main class='c'><div class='av'><b>S&oacute; redes de 2,4 GHz com senha simples.</b> Redes de 5 GHz n&atilde;o "
        "aparecem na lista, e redes corporativas (com usu&aacute;rio e certificado) n&atilde;o funcionam.</div>"
        "<form method='POST' action='/salvar'>");
  campoToken(p);
  p.add("<label>Rede<select name='ssid'><option value=''>Escolha a rede</option>");
  uint8_t listadas = 0;
  for (int16_t i = 0; i < qtd && listadas < MAX_REDES_LISTA; i++) {
    const wifi_ap_record_t* r = (const wifi_ap_record_t*)WiFi.getScanInfoByIndex(i);
    if (!r || r->ssid[0] == 0) continue;   // rede oculta (sem nome): digitar o nome abaixo
    const char* nome = (const char*)r->ssid;
    bool repetida = false;   // a mesma rede com mais de um roteador aparece varias vezes
    for (int16_t j = 0; j < i && !repetida; j++) {
      const wifi_ap_record_t* o = (const wifi_ap_record_t*)WiFi.getScanInfoByIndex(j);
      repetida = o && strcmp((const char*)o->ssid, nome) == 0;
    }
    if (repetida) continue;
    TipoRede tipo;
    bool aberta;
    redeDaBusca(nome, &tipo, &aberta);   // o melhor caso entre os roteadores com o mesmo nome
    p.add(tipo == REDE_OK ? "<option value='" : "<option disabled value='");
    p.addEscapado(nome);
    p.add("'>");
    p.addEscapado(nome);
    p.add(" (2,4 GHz, ");
    p.addNum(r->rssi);
    p.add(" dBm");
    if (tipo == REDE_CORPORATIVA) p.add(") - corporativa, n&atilde;o suportada");
    else if (tipo == REDE_ANTIGA) p.add(") - seguran&ccedil;a antiga, n&atilde;o suportada");
    else p.add(aberta ? ", aberta)" : ")");
    p.add("</option>");
    listadas++;
  }
  if (listadas == 0) p.add("<option value='' disabled>Nenhuma rede de 2,4 GHz encontrada</option>");
  p.add("</select></label>"
        "<label>Ou digite o nome da rede<input name='ssid_digitado' maxlength='32' autocapitalize='none' "
        "autocomplete='off' placeholder='Rede oculta ou que n&atilde;o aparece'></label>"
        "<label>Senha<input name='senha' type='password' maxlength='63' placeholder='Vazia para rede aberta'>"
        "</label><button type='submit'>Testar e salvar</button></form>"
        "<form method='POST' action='/procurar'>");
  campoToken(p);
  p.add("<button type='submit' class='b3'>Procurar redes de novo</button></form>"
        "<div class='n'><p>Antes de salvar, o medidor testa a rede: senha, endere&ccedil;o IP e conex&atilde;o com a "
        "plataforma. Se algo falhar, a p&aacute;gina mostra onde e a rede atual continua valendo. Sem reiniciar o "
        "medidor; a medi&ccedil;&atilde;o continua normalmente.</p></div>"
        "</main></body></html>");
}

// Recebe a rede e a senha, confere a compatibilidade e comeca o teste (rede.cpp). Os valores
// passam por String (API do WebServer) so durante o pedido e sao copiados para buffers fixos.
static void trataSalvar() {
  if (!pelaRedeDoPortal() || !origemDoPortal() || !comToken()) return;
  SituacaoTeste s = situacaoTeste();
  if (s.resultado == TESTE_ANDAMENTO || s.resultado == TESTE_OK) return redireciona("/status", 303);
  if (WiFi.scanComplete() == WIFI_SCAN_RUNNING) {
    // A busca usa o radio: conectar agora falharia. Ela termina em poucos segundos.
    enviaMensagem(409, "Aguarde a busca de redes",
                  "O medidor ainda est&aacute; procurando redes. Volte, espere alguns segundos e toque em Testar e salvar de novo.",
                  nullptr, true);
    return;
  }
  char ssid[33];
  char senha[64];
  String v = servidor.arg("ssid_digitado");
  v.trim();
  if (v.length() == 0) v = servidor.arg("ssid");
  if (v.length() < 1 || v.length() > 32) {
    enviaMensagem(400, "Escolha a rede", "Escolha uma rede da lista ou digite o nome dela.", nullptr, true);
    return;
  }
  snprintf(ssid, sizeof(ssid), "%s", v.c_str());
  v = servidor.arg("senha");
  if (v.length() > 63) {
    enviaMensagem(400, "Senha inv&aacute;lida", "A senha de rede tem no m&aacute;ximo 63 caracteres.", nullptr, true);
    return;
  }
  snprintf(senha, sizeof(senha), "%s", v.c_str());
  v = String();   // libera a copia da senha

  TipoRede tipo;
  bool aberta;
  if (redeDaBusca(ssid, &tipo, &aberta)) {
    // Sinalizada antes de usar a senha: o medidor nem tenta.
    if (tipo == REDE_CORPORATIVA) {
      memset(senha, 0, sizeof(senha));
      enviaMensagem(400, "Rede corporativa n&atilde;o suportada",
                    "Esta rede pede usu&aacute;rio e certificado (WPA2-Enterprise). O EcoFluxo s&oacute; aceita redes de "
                    "2,4 GHz com senha simples (WPA2 Pessoal). Pe&ccedil;a &agrave; TI uma rede para dispositivos, como",
                    ssid, true);
      return;
    }
    if (tipo == REDE_ANTIGA) {
      memset(senha, 0, sizeof(senha));
      enviaMensagem(400, "Seguran&ccedil;a n&atilde;o suportada",
                    "Esta rede usa WEP ou WPA antigos. O EcoFluxo s&oacute; aceita WPA2 ou WPA3 Pessoal. Rede:",
                    ssid, true);
      return;
    }
    if (aberta) senha[0] = 0;   // rede aberta: a senha digitada nao e usada
    else if (senha[0] == 0) {
      enviaMensagem(400, "Falta a senha", "Esta rede pede senha. Digite a senha da rede", ssid, true);
      return;
    }
  }
  size_t n = strlen(senha);
  if (n > 0 && n < 8) {
    memset(senha, 0, sizeof(senha));
    enviaMensagem(400, "Senha inv&aacute;lida",
                  "A senha de rede WPA2 tem de 8 a 63 caracteres (deixe vazia s&oacute; para rede aberta).", nullptr, true);
    return;
  }
  bool ok = iniciaTesteRede(ssid, senha);
  memset(senha, 0, sizeof(senha));
  if (!ok) {
    enviaMensagem(400, "N&atilde;o foi poss&iacute;vel testar", "Confira o nome e a senha da rede e tente de novo.",
                  nullptr, true);
    return;
  }
  desligaDns();
  redireciona("/status", 303);
}

// Depois de uma falha so na plataforma (o Wi-Fi funcionou): grava a rede assim mesmo.
static void trataUsar() {
  if (!pelaRedeDoPortal() || !origemDoPortal() || !comToken()) return;
  usaRedeTestada();
  redireciona("/status", 303);
}

// Reinicia a busca de redes por POST autenticado (evita DoS de scan via GET de outra origem).
static void trataProcurar() {
  if (!pelaRedeDoPortal() || !origemDoPortal() || !comToken()) return;
  if (situacaoTeste().resultado != TESTE_ANDAMENTO) procuraRedes();
  redireciona("/", 303);
}

// Descarta o resultado de um teste que falhou por POST autenticado e volta ao formulario.
static void trataNovo() {
  if (!pelaRedeDoPortal() || !origemDoPortal() || !comToken()) return;
  if (situacaoTeste().resultado == TESTE_FALHOU) encerraTesteRede();
  redireciona("/", 303);
}

static void trataMetodoNaoPermitido() {
  if (!pelaRedeDoPortal()) return;
  Serial.println("!!! Portal: metodo HTTP nao permitido em rota de alteracao");
  enviaCabecalhosSeguranca();
  servidor.sendHeader("Allow", "POST", true);
  servidor.send(405, "text/plain", "Method Not Allowed");
}

static void registraRotas() {
  if (rotasRegistradas) return;
  rotasRegistradas = true;
  static const char* CABECALHOS_PORTAL[] = {"Origin", "Referer", "Host"};
  servidor.collectHeaders(CABECALHOS_PORTAL, 3);
  servidor.on("/", HTTP_GET, trataInicio);
  servidor.on("/status", HTTP_GET, trataStatus);
  servidor.on("/procurar", HTTP_POST, trataProcurar);
  servidor.on("/procurar", HTTP_GET, trataMetodoNaoPermitido);
  servidor.on("/novo", HTTP_POST, trataNovo);
  servidor.on("/novo", HTTP_GET, trataMetodoNaoPermitido);
  servidor.on("/salvar", HTTP_POST, trataSalvar);
  servidor.on("/salvar", HTTP_GET, trataMetodoNaoPermitido);
  servidor.on("/usar", HTTP_POST, trataUsar);
  servidor.on("/usar", HTTP_GET, trataMetodoNaoPermitido);
  // Portal cativo: qualquer outro endereco (testes de conexao do Android/iOS) vai para a pagina.
  servidor.onNotFound(redirecionaParaPagina);
}

// ---------- Interface ----------

void iniciaPaginaPortal() {
  ligaDns();
  registraRotas();
  servidor.begin();
  procuraRedes();
}

void paraPaginaPortal() {
  servidor.stop();
  desligaDns();
  WiFi.scanDelete();
}

void atendePaginaPortal() {
  servidor.handleClient();   // o DNS responde sozinho, na tarefa do AsyncUDP
}
