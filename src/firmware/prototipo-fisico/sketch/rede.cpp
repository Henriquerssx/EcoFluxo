#include <Arduino.h>
#include <WiFi.h>
#include <Preferences.h>
#include <esp_log.h>
#include <time.h>
#include "mqtt_client.h"   // cliente MQTT do ESP-IDF (esp_mqtt), ja incluido no pacote ESP32
#include "config.h"
#include "rede.h"
#include "portal.h"

#if __has_include("segredos.h")
  #include "segredos.h"
#else
  #warning "segredos.h ausente: compilando com segredos.example.h (placeholders). Copie segredos.example.h para segredos.h antes de gravar no hardware."
  #include "segredos.example.h"
#endif
#ifndef SENHA_AP_PORTAL
  #error "Defina SENHA_AP_PORTAL no segredos.h (modelo em segredos.example.h)."
#endif
static_assert(sizeof(SENHA_AP_PORTAL) - 1 >= 8 && sizeof(SENHA_AP_PORTAL) - 1 <= 63,
              "SENHA_AP_PORTAL precisa ter de 8 a 63 caracteres (WPA2).");

// Biblioteca: o esp_mqtt foi escolhido porque publica com QoS 1
// (PUBACK), exigido para a fila do cartao so avancar depois da confirmacao (RF03, RF05), faz TLS,
// envia a mensagem de "offline" (Last Will) e reconecta sozinho numa tarefa propria.

static esp_mqtt_client_handle_t cliente = nullptr;
static volatile bool sessaoAtiva = false;
static volatile bool comIp = false;

static char topicoBase[64];
static char topicoStatus[80];
static char topicoComando[80];
static char topicoComandoBuzzer[96];
static char topicoSync[80];

static uint32_t desconectadoDesde = 0;   // millis() da ultima perda do Wi-Fi
static uint32_t ultimaTentativaWifi = 0;
static bool ntpIniciado = false;

// Rede em uso. Gravada na NVS so quando a pagina do portal salva uma rede diferente da atual:
// namespace NVS_REDE, chaves "ver" (1 B), "ssid" (ate 33 B) e "senha" (ate 64 B), ~100 B.
// A senha fica em texto aberto na flash (decisao da equipe; sem criptografia da flash).
static const char NVS_REDE[] = "rede_wifi";
static const uint8_t VERSAO_NVS_REDE = 1;   // muda se o formato mudar; outra versao e ignorada
static char ssidRede[33];
static char senhaRede[64];

// Portal: a rede do ESP32 (AP) fica no ar junto com a estacao (WIFI_AP_STA).
static volatile bool portalAtivo = false;   // lido pela tarefa de eventos do Wi-Fi
static uint32_t aberturaPortal = 0;
static bool trocaPendente = false;          // rede salva: fecha o portal em instanteTroca
static uint32_t instanteTroca = 0;

// SSID de 1 a 32 caracteres; senha vazia (rede aberta) ou de 8 a 63 (WPA/WPA2).
static bool redeValida(const char* ssid, const char* senha) {
  size_t ns = strlen(ssid), nh = strlen(senha);
  return ns >= 1 && ns <= 32 && (nh == 0 || (nh >= 8 && nh <= 63));
}

// Le a rede salva pelo portal. Sem rede salva (ou gravada em outra versao), usa a reserva do
// segredos.h. So leitura: nada e gravado aqui.
static void carregaRede() {
  ssidRede[0] = 0;
  senhaRede[0] = 0;
  bool daNvs = false;
  Preferences p;
  if (p.begin(NVS_REDE, true)) {   // falha se o portal nunca salvou nada
    if (p.getUChar("ver", 0) == VERSAO_NVS_REDE && p.isKey("ssid")) {
      p.getString("ssid", ssidRede, sizeof(ssidRede));
      if (p.isKey("senha")) p.getString("senha", senhaRede, sizeof(senhaRede));
      daNvs = redeValida(ssidRede, senhaRede);
    }
    p.end();
  }
  if (!daNvs) {
    snprintf(ssidRede, sizeof(ssidRede), "%s", WIFI_SSID);
    snprintf(senhaRede, sizeof(senhaRede), "%s", WIFI_SENHA);
  }
  Serial.print("Wi-Fi: rede ");
  Serial.print(ssidRede);
  Serial.println(daNvs ? " (salva pelo portal)" : " (reserva do segredos.h)");
}

// Mensagens recebidas no topico de comando: a tarefa do esp_mqtt so copia para esta fila, e o
// loop() trata (comandos.cpp). Assim, o LED e a serial nunca sao usados de duas tarefas.
static const UBaseType_t TAM_FILA_COMANDOS = 4;
static QueueHandle_t filaComandos = nullptr;
static volatile uint32_t comandosDescartados = 0;   // fila cheia

// Confirmacoes (PUBACK) das publicacoes: so o msg_id (4 bytes por item). Cabe a janela do envio
// (ENVIO_JANELA) com folga para os eventos e o pedido de sincronizacao. Fila cheia: a
// confirmacao se perde e o envio reenvia por prazo (o banco descarta a copia).
static const UBaseType_t TAM_FILA_CONFIRMACOES = 16;
static QueueHandle_t filaConfirmacoes = nullptr;
static volatile uint32_t sessoes = 0;

// Resposta da sincronizacao: buffer estatico unico, escrito so pela tarefa do esp_mqtt enquanto
// syncPronto e false e lido so pelo loop() enquanto e true. Respostas maiores que o buffer
// interno do esp_mqtt chegam em varios pedacos (MQTT_EVENT_DATA repetido) e sao juntadas aqui.
static char bufSync[MAX_PAYLOAD_SYNC + 1];
static uint16_t tamSync = 0;
static volatile bool syncPronto = false;
static bool montandoSync = false;   // so a tarefa do esp_mqtt usa

// Monta jll/{propriedade}/{ativo}/{subtopico}.
static void montaTopico(char* destino, size_t tamanho, const char* subtopico) {
  snprintf(destino, tamanho, "%s/%s", topicoBase, subtopico);
}

// Eventos do Wi-Fi (tarefa de eventos do ESP32).
static void aoEventoWifi(WiFiEvent_t evento, WiFiEventInfo_t info) {
  switch (evento) {
    case ARDUINO_EVENT_WIFI_STA_GOT_IP:
      comIp = true;
      Serial.print("Wi-Fi conectado: rede ");
      Serial.print(WiFi.SSID());
      Serial.print(", IP ");
      Serial.println(WiFi.localIP());
      break;
    case ARDUINO_EVENT_WIFI_STA_DISCONNECTED:
      // Com o portal aberto a estacao fica parada de proposito: sem aviso.
      if (!portalAtivo && (comIp || desconectadoDesde == 0)) {   // aviso so na mudanca de estado
        Serial.print("Wi-Fi desconectado (motivo ");
        Serial.print(info.wifi_sta_disconnected.reason);
        Serial.println("), tentando reconectar");
        desconectadoDesde = millis();
      }
      comIp = false;
      break;
    default:
      break;
  }
}

// Copia uma mensagem de {base}/comando ou {base}/comando/buzzer para a fila. Mensagens maiores
// que o limite vem em varios pedacos (MQTT_EVENT_DATA repetido): so o primeiro entra na fila,
// marcado como grande.
static void recebeDados(esp_mqtt_event_handle_t ev) {
  if (ev->current_data_offset == 0) {
    // Primeiro pedaco (o unico com o topico): resposta da sincronizacao?
    montandoSync = ev->topic_len == (int)strlen(topicoSync) &&
                   strncmp(ev->topic, topicoSync, ev->topic_len) == 0 &&
                   !syncPronto && ev->total_data_len > 0 && ev->total_data_len <= MAX_PAYLOAD_SYNC;
  }
  if (montandoSync) {
    int ini = ev->current_data_offset;
    if (ini + ev->data_len > ev->total_data_len) {
      montandoSync = false;
      return;
    }
    memcpy(bufSync + ini, ev->data, ev->data_len);
    if (ini + ev->data_len == ev->total_data_len) {
      bufSync[ev->total_data_len] = 0;
      tamSync = ev->total_data_len;
      montandoSync = false;
      __sync_synchronize();   // o texto fica completo antes de o loop() ver a flag
      syncPronto = true;
    }
    return;
  }
  if (ev->current_data_offset > 0) return;   // continuacao de comando: ja tratada no primeiro pedaco
  bool doComando = (ev->topic_len == (int)strlen(topicoComando) &&
                    strncmp(ev->topic, topicoComando, ev->topic_len) == 0) ||
                   (ev->topic_len == (int)strlen(topicoComandoBuzzer) &&
                    strncmp(ev->topic, topicoComandoBuzzer, ev->topic_len) == 0);
  if (!doComando) return;

  MensagemComando m = {};
  m.tamanho = ev->total_data_len;
  m.grande = ev->total_data_len > MAX_PAYLOAD_COMANDO;
  if (!m.grande) {
    memcpy(m.texto, ev->data, ev->data_len);
    m.texto[ev->data_len] = 0;
  }
  if (xQueueSend(filaComandos, &m, 0) != pdTRUE) comandosDescartados++;
}

// Eventos do MQTT. Ao conectar: publica "online" retido em {base}/status e assina
// {base}/comando (LED), {base}/comando/buzzer (buzzer, retido) e {base}/sync/resposta (sync).
static void aoEventoMqtt(void*, esp_event_base_t, int32_t id, void* dados) {
  esp_mqtt_event_handle_t ev = (esp_mqtt_event_handle_t)dados;
  switch ((esp_mqtt_event_id_t)id) {
    case MQTT_EVENT_CONNECTED:
      sessoes = sessoes + 1;
      sessaoAtiva = true;
      esp_mqtt_client_publish(cliente, topicoStatus, "online", 0, 1, 1);
      esp_mqtt_client_subscribe(cliente, topicoComando, 1);
      esp_mqtt_client_subscribe(cliente, topicoComandoBuzzer, 1);
      esp_mqtt_client_subscribe(cliente, topicoSync, 1);   // antes do pedido, que sai do loop()
      Serial.print("MQTT conectado ao broker: online em ");
      Serial.print(topicoStatus);
      Serial.print(", assinando ");
      Serial.print(topicoComando);
      Serial.print(", ");
      Serial.print(topicoComandoBuzzer);
      Serial.print(" e ");
      Serial.println(topicoSync);
      break;
    case MQTT_EVENT_DISCONNECTED:
      if (sessaoAtiva) Serial.println(" MQTT desconectado do broker, tentando reconectar");
      sessaoAtiva = false;
      break;
    case MQTT_EVENT_DATA:
      recebeDados(ev);
      break;
    case MQTT_EVENT_PUBLISHED:
      if (filaConfirmacoes && ev) xQueueSend(filaConfirmacoes, &ev->msg_id, 0);
      break;
    case MQTT_EVENT_ERROR:
      // So o tipo do erro: o endereco do broker e as credenciais nao aparecem na serial.
      if (ev && ev->error_handle) {
        Serial.print(" MQTT sem conexao com o broker (erro ");
        Serial.print((int)ev->error_handle->error_type);
        Serial.print(", codigo ");
        Serial.print((int)ev->error_handle->connect_return_code);
        Serial.println(")");
      }
      break;
    default:
      break;
  }
}

void iniciaRede() {
  snprintf(topicoBase, sizeof(topicoBase), "jll/%s/%s", MQTT_PROPRIEDADE, MQTT_ATIVO);
  montaTopico(topicoStatus, sizeof(topicoStatus), "status");
  montaTopico(topicoComando, sizeof(topicoComando), "comando");
  montaTopico(topicoComandoBuzzer, sizeof(topicoComandoBuzzer), "comando/buzzer");
  montaTopico(topicoSync, sizeof(topicoSync), "sync/resposta");
  filaComandos = xQueueCreate(TAM_FILA_COMANDOS, sizeof(MensagemComando));
  filaConfirmacoes = xQueueCreate(TAM_FILA_CONFIRMACOES, sizeof(int));

  // Os logs internos do esp_mqtt e do TLS repetiriam cada tentativa; as mensagens acima bastam.
  esp_log_level_set("mqtt_client", ESP_LOG_NONE);
  esp_log_level_set("transport_base", ESP_LOG_NONE);
  esp_log_level_set("esp-tls", ESP_LOG_NONE);

  carregaRede();
  WiFi.persistent(false);       // o driver do Wi-Fi nao grava a rede: ela fica so no NVS_REDE
  WiFi.mode(WIFI_STA);
  WiFi.setAutoReconnect(true);
  WiFi.onEvent(aoEventoWifi);
  WiFi.begin(ssidRede, senhaRede);
  desconectadoDesde = millis();

  esp_mqtt_client_config_t cfg = {};
  cfg.broker.address.uri = MQTT_URI;
  cfg.broker.verification.certificate = MQTT_CA_CERT;   // TLS na porta 8883 (RNF06)
  cfg.credentials.client_id = DEVICE_ID;
  cfg.credentials.username = MQTT_USUARIO;
  cfg.credentials.authentication.password = MQTT_SENHA;
  cfg.session.keepalive = MQTT_KEEPALIVE_S;
  cfg.session.last_will.topic = topicoStatus;   // o broker publica "offline" se cair a conexao
  cfg.session.last_will.msg = "offline";
  cfg.session.last_will.qos = 1;
  cfg.session.last_will.retain = 1;
  cfg.network.reconnect_timeout_ms = MQTT_RECONEXAO_MS;
  cfg.network.timeout_ms = MQTT_TIMEOUT_MS;
  // Teto das mensagens a espera do PUBACK: protege a memoria (verificaHeap, reinicio.h) se o
  // broker demorar a confirmar. Cheio, a publicacao falha: com o cartao, a linha fica para a
  // proxima tentativa do envio; sem o cartao, a medicao se perde.
  cfg.outbox.limit = MQTT_OUTBOX_MAX_BYTES;
  // Saida maior que o padrao (1024 B) para o lote do backlog sair numa mensagem so. A entrada
  // continua no padrao: a resposta da sincronizacao maior que ele chega em pedacos (recebeDados).
  cfg.buffer.out_size = MQTT_BUFFER_SAIDA;

  cliente = esp_mqtt_client_init(&cfg);
  if (!cliente) {
    Serial.println("!!! Falha ao criar o cliente MQTT");
    return;
  }
  esp_mqtt_client_register_event(cliente, MQTT_EVENT_ANY, aoEventoMqtt, nullptr);
  esp_mqtt_client_start(cliente);   // tenta conectar e reconecta sozinho a cada MQTT_RECONEXAO_MS
  Serial.print("Rede iniciada: dispositivo ");
  Serial.print(DEVICE_ID);
  Serial.print(", topicos em ");
  Serial.println(topicoBase);
}

// ---------- Portal ----------

// Liga a rede do portal junto com a estacao. A estacao para de tentar a rede salva: tentar
// conectar faz o radio trocar de canal e derruba o celular ligado ao portal.
// O cliente MQTT nao e parado: sem IP ele so falha e tenta de novo na propria tarefa, e o
// broker publica "offline" (Last Will) quando o keepalive vence. Parar o cliente mandaria um
// DISCONNECT normal, e o status retido ficaria "online".
static void abrePortal(uint32_t agora) {
  portalAtivo = true;           // antes do disconnect: o evento de queda nao gera aviso
  comIp = false;
  WiFi.setAutoReconnect(false);
  WiFi.disconnect();
  WiFi.mode(WIFI_AP_STA);
  IPAddress ip(IP_AP_PORTAL[0], IP_AP_PORTAL[1], IP_AP_PORTAL[2], IP_AP_PORTAL[3]);
  if (!WiFi.softAPConfig(ip, ip, IPAddress(255, 255, 255, 0))) {
    Serial.println("!!! Portal: IP proprio recusado, fica o padrao (o celular pode nao abrir a pagina sozinho)");
  }
  if (!WiFi.softAP(NOME_AP_PORTAL, SENHA_AP_PORTAL)) {
    Serial.println("!!! Portal: nao foi possivel criar a rede, voltando para a rede salva");
    portalAtivo = false;
    WiFi.mode(WIFI_STA);
    WiFi.setAutoReconnect(true);
    WiFi.begin(ssidRede, senhaRede);
    desconectadoDesde = agora;
    return;
  }
  iniciaPaginaPortal();
  aberturaPortal = agora;
  trocaPendente = false;
  Serial.print("Portal aberto: rede ");
  Serial.print(NOME_AP_PORTAL);
  Serial.print(", pagina http://");
  Serial.print(WiFi.softAPIP());
  Serial.print(", fecha em ");
  Serial.print(TEMPO_MAXIMO_PORTAL_MS / 60000);
  Serial.println(" min sem salvar");
}

// Desliga a rede do portal e conecta na rede salva (a nova, se acabou de ser salva).
static void fechaPortal(uint32_t agora) {
  paraPaginaPortal();
  WiFi.softAPdisconnect(true);
  WiFi.mode(WIFI_STA);
  WiFi.setAutoReconnect(true);
  WiFi.begin(ssidRede, senhaRede);
  desconectadoDesde = agora;
  ultimaTentativaWifi = agora;
  trocaPendente = false;
  portalAtivo = false;
  Serial.print("Portal fechado, conectando em ");
  Serial.println(ssidRede);
}

void alternaPortal(uint32_t agora) {
  if (trocaPendente) return;    // rede ja salva: o portal fecha sozinho em instantes
  if (portalAtivo) {
    Serial.println("Portal fechado pelo botao");
    fechaPortal(agora);
  } else {
    abrePortal(agora);
  }
}

bool portalAberto() { return portalAtivo; }

bool salvaRedeWifi(const char* ssid, const char* senha) {
  if (trocaPendente) return true;   // pagina enviada duas vezes: a rede ja foi salva
  if (!redeValida(ssid, senha)) return false;
  // Grava so se mudou (protege a flash). Mesmo sem mudanca, reconecta: pode ser a mesma rede
  // com o roteador de volta.
  if (strcmp(ssid, ssidRede) != 0 || strcmp(senha, senhaRede) != 0) {
    Preferences p;
    if (!p.begin(NVS_REDE, false)) return false;
    bool ok = p.putUChar("ver", VERSAO_NVS_REDE) == 1 && p.putString("ssid", ssid) == strlen(ssid);
    if (ok) {
      if (senha[0]) ok = p.putString("senha", senha) == strlen(senha);
      else if (p.isKey("senha")) ok = p.remove("senha");   // rede aberta
    }
    p.end();
    if (!ok) {
      Serial.println("!!! Portal: falha ao gravar a rede na NVS");
      return false;
    }
    snprintf(ssidRede, sizeof(ssidRede), "%s", ssid);
    snprintf(senhaRede, sizeof(senhaRede), "%s", senha);
  }
  Serial.print("Portal: rede ");   // a senha nunca vai para a serial
  Serial.print(ssidRede);
  Serial.println(" salva, trocando de rede");
  trocaPendente = true;
  instanteTroca = millis() + ESPERA_APOS_SALVAR_MS;
  return true;
}

// ---------- Atualizacao no loop ----------

// Com o portal aberto: atende a pagina e fecha o portal depois de salvar ou no tempo maximo.
// Sem portal: a reconexao automatica do Wi-Fi as vezes desiste quando o roteador demora a
// voltar. Com o primeiro IP, inicia a sincronizacao da hora (NTP), que o ESP32 repete sozinho.
void atualizaRede(uint32_t agora) {
  if (portalAtivo) {
    atendePaginaPortal();
    if (trocaPendente) {
      if ((int32_t)(agora - instanteTroca) >= 0) fechaPortal(agora);
    } else if (agora - aberturaPortal >= TEMPO_MAXIMO_PORTAL_MS) {
      Serial.println("Portal fechado: tempo maximo sem salvar uma rede");
      fechaPortal(agora);
    }
    return;
  }
  if (comIp) {
    if (!ntpIniciado) {
      configTzTime(FUSO_BRT, NTP_SERVIDOR_1, NTP_SERVIDOR_2);   // timestamp_coleta (RF05, RN07)
      ntpIniciado = true;
    }
    return;
  }
  if (agora - desconectadoDesde < WIFI_REFORCO_MS) return;
  if (agora - ultimaTentativaWifi < WIFI_REFORCO_MS) return;
  ultimaTentativaWifi = agora;
  WiFi.reconnect();
}

bool wifiConectado() { return comIp; }

bool mqttConectado() { return comIp && sessaoAtiva; }

int publicaMqtt(const char* subtopico, const char* payload, bool retido) {
  if (!cliente || !mqttConectado()) return -1;
  char topico[128];
  montaTopico(topico, sizeof(topico), subtopico);
  // esp_mqtt_client_enqueue nao espera a rede: a tarefa do esp_mqtt envia e aguarda o PUBACK.
  // Com QoS 1 devolve o msg_id (> 0); -1 em erro, -2 com o outbox cheio.
  int id = esp_mqtt_client_enqueue(cliente, topico, payload, 0, 1, retido ? 1 : 0, true);
  return id > 0 ? id : -1;
}

bool recebeConfirmacao(int& msgId) {
  return filaConfirmacoes && xQueueReceive(filaConfirmacoes, &msgId, 0) == pdTRUE;
}

uint32_t sessoesMqtt() { return sessoes; }

bool recebeRespostaSync(const char** texto, uint16_t* tamanho) {
  if (!syncPronto) return false;
  __sync_synchronize();
  *texto = bufSync;
  *tamanho = tamSync;
  return true;
}

void liberaRespostaSync() { syncPronto = false; }

bool recebeComando(MensagemComando& m) {
  return filaComandos && xQueueReceive(filaComandos, &m, 0) == pdTRUE;
}

uint32_t comandosPerdidos() { return comandosDescartados; }
