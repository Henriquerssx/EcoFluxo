#include <Arduino.h>
#include <WiFi.h>
#include <Preferences.h>
#include <esp_log.h>
#include <esp_random.h>
#include <stddef.h>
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

// Topicos: buffers fixos, com o tamanho conferido na compilacao. Um MQTT_PROPRIEDADE ou MQTT_ATIVO
// longo demais nao compila, em vez de gerar um topico truncado (dois ativos com o mesmo prefixo
// cairiam no mesmo topico).
static char topicoBase[64];
static char topicoStatus[80];
static char topicoComando[80];
static char topicoComandoBuzzer[96];
static char topicoSync[80];
static_assert(sizeof("jll/" MQTT_PROPRIEDADE "/" MQTT_ATIVO) <= sizeof(topicoBase),
              "MQTT_PROPRIEDADE + MQTT_ATIVO longos demais para o topico base (64 bytes)");
static_assert(sizeof("jll/" MQTT_PROPRIEDADE "/" MQTT_ATIVO "/status") <= sizeof(topicoStatus),
              "topico de status truncado: encurte MQTT_PROPRIEDADE ou MQTT_ATIVO");
static_assert(sizeof("jll/" MQTT_PROPRIEDADE "/" MQTT_ATIVO "/comando") <= sizeof(topicoComando),
              "topico de comando truncado: encurte MQTT_PROPRIEDADE ou MQTT_ATIVO");
static_assert(sizeof("jll/" MQTT_PROPRIEDADE "/" MQTT_ATIVO "/comando/buzzer") <= sizeof(topicoComandoBuzzer),
              "topico de comando do buzzer truncado: encurte MQTT_PROPRIEDADE ou MQTT_ATIVO");
static_assert(sizeof("jll/" MQTT_PROPRIEDADE "/" MQTT_ATIVO "/sync/resposta") <= sizeof(topicoSync),
              "topico da sincronizacao truncado: encurte MQTT_PROPRIEDADE ou MQTT_ATIVO");

static uint32_t desconectadoDesde = 0;   // millis() da ultima perda do Wi-Fi
static uint32_t ultimaTentativaWifi = 0;
static bool ntpIniciado = false;

// Rede em uso. Gravada na NVS so quando o teste do portal passa: namespace NVS_REDE, chave "rede",
// um registro unico (versao, SSID, senha e verificacao) gravado numa operacao so. Uma falha no meio
// da gravacao nunca deixa o SSID novo com a senha antiga: ou o registro novo inteiro vale, ou o
// anterior continua. A senha fica em texto aberto na flash (decisao da equipe; sem criptografia da
// flash, documentado em document/documentacao.md).
static const char NVS_REDE[] = "rede_wifi";
static const char CHAVE_REDE[] = "rede";
static const uint8_t VERSAO_NVS_REDE = 2;   // 1: chaves separadas (lida so para migrar)
struct RegistroRede {
  uint8_t versao;
  char ssid[33];
  char senha[64];
  uint32_t verificacao;   // FNV-1a dos bytes anteriores
};
static char ssidRede[33];
static char senhaRede[64];

// Portal: a rede do ESP32 (AP) fica no ar junto com a estacao (WIFI_AP_STA).
static volatile bool portalAtivo = false;   // lido pela tarefa de eventos do Wi-Fi
static uint32_t aberturaPortal = 0;         // ultima atividade do portal (abertura ou teste)
static bool trocaPendente = false;          // rede salva: fecha o portal em instanteTroca
static uint32_t instanteTroca = 0;
static char token[33];                      // autorizacao da sessao do portal (128 bits, 32 hex)

// Teste da rede pelo portal (SP05). A tarefa de eventos do Wi-Fi so marca os fatos (associou,
// caiu e por que); o loop() decide a etapa e o resultado.
static SituacaoTeste teste = {};
static char senhaTeste[64];
static uint32_t inicioEtapa = 0;
static volatile bool associado = false;
static volatile uint8_t ultimoMotivo = 0;
static volatile uint8_t quedasNoTeste = 0;
// Sessao com o broker no inicio do teste. Ao abrir o portal, a sessao antiga ainda parece ativa ate o
// keepalive vencer (~10 s): o teste so aprova o broker com uma sessao nova, aberta pela rede testada.
static uint32_t sessoesNoInicioTeste = 0;

// Canal de comando: as tres assinaturas da sessao e as confirmacoes (SUBACK) do broker.
// Protegido por muxMqtt contra condicoes de corrida entre a tarefa do esp_mqtt e o loop().
static const uint8_t NUM_ASSINATURAS = 3;
static portMUX_TYPE muxMqtt = portMUX_INITIALIZER_UNLOCKED;
static int idsAssinatura[NUM_ASSINATURAS];
static uint8_t assinaturasPendentes = 0;
static bool assinaturaRecusada = false;
static bool assinaturaExpirada = false;
static bool canalPronto = false;
static uint32_t inicioAssinaturasMs = 0;
static bool statusSubPublicado = false;

// SSID de 1 a 32 caracteres; senha vazia (rede aberta) ou de 8 a 63 (WPA/WPA2).
static bool redeValida(const char* ssid, const char* senha) {
  size_t ns = strnlen(ssid, 33), nh = strnlen(senha, 64);
  return ns >= 1 && ns <= 32 && (nh == 0 || (nh >= 8 && nh <= 63));
}

static uint32_t fnv1a(const uint8_t* d, size_t n) {
  uint32_t h = 2166136261u;
  while (n--) h = (h ^ *d++) * 16777619u;
  return h;
}
static uint32_t verificacaoDe(const RegistroRede& r) {
  return fnv1a((const uint8_t*)&r, offsetof(RegistroRede, verificacao));
}

// Le a rede salva pelo portal: o registro unico (versao 2) ou, de um firmware anterior, as chaves
// separadas (versao 1). Sem rede salva valida, usa a reserva do segredos.h. So leitura.
static void carregaRede() {
  ssidRede[0] = 0;
  senhaRede[0] = 0;
  bool daNvs = false;
  Preferences p;
  if (p.begin(NVS_REDE, true)) {   // falha se o portal nunca salvou nada
    RegistroRede r;
    if (p.isKey(CHAVE_REDE) && p.getBytesLength(CHAVE_REDE) == sizeof(r) && p.getBytes(CHAVE_REDE, &r, sizeof(r)) == sizeof(r) &&
        r.versao == VERSAO_NVS_REDE && r.verificacao == verificacaoDe(r) &&
        memchr(r.ssid, 0, sizeof(r.ssid)) && memchr(r.senha, 0, sizeof(r.senha)) && redeValida(r.ssid, r.senha)) {
      memcpy(ssidRede, r.ssid, sizeof(ssidRede));
      memcpy(senhaRede, r.senha, sizeof(senhaRede));
      daNvs = true;
    } else if (p.getUChar("ver", 0) == 1 && p.isKey("ssid")) {
      p.getString("ssid", ssidRede, sizeof(ssidRede));
      if (p.isKey("senha")) p.getString("senha", senhaRede, sizeof(senhaRede));
      daNvs = redeValida(ssidRede, senhaRede);
    }
    memset(&r, 0, sizeof(r));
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

// Grava a rede num registro unico (putBytes e atomico por chave na NVS). Depois apaga as chaves do
// formato antigo, se existirem (falha ao apagar nao importa: o registro novo tem prioridade).
static bool gravaRede(const char* ssid, const char* senha) {
  if (strcmp(ssid, ssidRede) == 0 && strcmp(senha, senhaRede) == 0) return true;   // nada mudou
  RegistroRede r;
  memset(&r, 0, sizeof(r));
  r.versao = VERSAO_NVS_REDE;
  snprintf(r.ssid, sizeof(r.ssid), "%s", ssid);
  snprintf(r.senha, sizeof(r.senha), "%s", senha);
  r.verificacao = verificacaoDe(r);
  Preferences p;
  bool ok = p.begin(NVS_REDE, false) && p.putBytes(CHAVE_REDE, &r, sizeof(r)) == sizeof(r);
  if (ok) {
    if (p.isKey("ver")) p.remove("ver");
    if (p.isKey("ssid")) p.remove("ssid");
    if (p.isKey("senha")) p.remove("senha");
  }
  p.end();
  memset(&r, 0, sizeof(r));
  if (!ok) {
    Serial.println("!!! Portal: falha ao gravar a rede na NVS");
    return false;
  }
  snprintf(ssidRede, sizeof(ssidRede), "%s", ssid);
  snprintf(senhaRede, sizeof(senhaRede), "%s", senha);
  return true;
}

// Mensagens recebidas no topico de comando: a tarefa do esp_mqtt so copia mensagens inteiras e
// dentro do limite para esta fila, e o loop() trata (comandos.cpp). Assim, o LED e a serial nunca
// sao usados de duas tarefas, e rajadas de payloads malformados nao expulsam comandos validos.
static const UBaseType_t TAM_FILA_COMANDOS = 4;
static QueueHandle_t filaComandos = nullptr;
static uint32_t descFilaCheia = 0;
static uint32_t descPayloadGrande = 0;
static uint32_t descFragmentada = 0;
static int8_t ultimaOrigemDescarteRede = -1;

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

// Monta jll/{propriedade}/{ativo}/{subtopico}. false se o topico nao coube (nao publica truncado).
static bool montaTopico(char* destino, size_t tamanho, const char* subtopico) {
  int n = snprintf(destino, tamanho, "%s/%s", topicoBase, subtopico);
  return n > 0 && (size_t)n < tamanho;
}

static bool topicoIgual(esp_mqtt_event_handle_t ev, const char* topico) {
  return ev->topic_len == (int)strlen(topico) && strncmp(ev->topic, topico, ev->topic_len) == 0;
}

// Tempo decorrido desde um marco. O loop() le millis() no inicio e chama atualizaRede() depois; um
// marco gravado no meio (pela pagina do portal ou pela tarefa de eventos do Wi-Fi) pode ser alguns ms
// mais novo que "agora", e a subtracao sem sinal daria um valor enorme (prazo vencido na hora). Por isso,
// um marco ate MARCO_FUTURO_MAX_MS a frente conta como 0. So essa janela curta: um marco antigo, mesmo de
// semanas (Wi-Fi fora por mais de 24,8 dias), continua contando normalmente pela subtracao sem sinal,
// em vez de parecer "no futuro" e travar a reconexao.
static const uint32_t MARCO_FUTURO_MAX_MS = 60000;
static uint32_t desde(uint32_t agora, uint32_t marco) {
  uint32_t d = agora - marco;
  return d > UINT32_MAX - MARCO_FUTURO_MAX_MS ? 0 : d;
}

// Motivos de queda que indicam senha recusada (WPA2-PSK).
static bool motivoSenha(uint8_t m) {
  return m == WIFI_REASON_AUTH_FAIL || m == WIFI_REASON_4WAY_HANDSHAKE_TIMEOUT ||
         m == WIFI_REASON_HANDSHAKE_TIMEOUT || m == WIFI_REASON_MIC_FAILURE || m == WIFI_REASON_AUTH_EXPIRE;
}

// Eventos do Wi-Fi (tarefa de eventos do ESP32).
static void aoEventoWifi(WiFiEvent_t evento, WiFiEventInfo_t info) {
  switch (evento) {
    case ARDUINO_EVENT_WIFI_STA_CONNECTED:
      associado = true;
      break;
    case ARDUINO_EVENT_WIFI_STA_GOT_IP:
      comIp = true;
      Serial.print("Wi-Fi conectado: rede ");
      Serial.print(WiFi.SSID());
      Serial.print(", IP ");
      Serial.println(WiFi.localIP());
      break;
    case ARDUINO_EVENT_WIFI_STA_DISCONNECTED:
      associado = false;
      if (portalAtivo) {
        // Com o portal aberto, a estacao so conecta durante o teste da rede: guarda o motivo. A
        // saida voluntaria (WiFi.disconnect() do inicio do teste) nao conta como falha.
        if (info.wifi_sta_disconnected.reason != WIFI_REASON_ASSOC_LEAVE) {
          ultimoMotivo = info.wifi_sta_disconnected.reason;
          if (quedasNoTeste < 255) quedasNoTeste = quedasNoTeste + 1;
        }
      } else if (comIp || desconectadoDesde == 0) {   // aviso so na mudanca de estado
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

// Copia uma mensagem de {base}/comando ou {base}/comando/buzzer para a fila, com o topico de
// origem e a marca de retida. So o texto de uma mensagem inteira e copiado: maior que o limite
// ou fragmentada (o esp_mqtt entrega em varios MQTT_EVENT_DATA) vai marcada e e descartada no
// loop() sem tocar em GPIO. Com a fila cheia, sai a mensagem mais antiga: a ultima ordem e a que
// vale (um "desligar" novo nao se perde atras de ordens velhas).
static void recebeDados(esp_mqtt_event_handle_t ev) {
  if (!ev) return;
  if (ev->current_data_offset == 0) {
    // Resposta de sincronizacao retida nao e aceita: deve vir apenas de um pedido em curso.
    if (topicoIgual(ev, topicoSync) && ev->retain) {
      montandoSync = false;
      Serial.println("Resposta de sincronizacao ignorada: mensagem retida nao permitida");
      return;
    }
    // Primeiro pedaco (o unico com o topico): resposta da sincronizacao?
    montandoSync = topicoIgual(ev, topicoSync) && !syncPronto && ev->total_data_len > 0 &&
                   ev->total_data_len <= MAX_PAYLOAD_SYNC;
  }
  if (montandoSync) {
    int ini = ev->current_data_offset;
    if (ini < 0 || ev->data_len < 0 || !ev->data || ini + ev->data_len > ev->total_data_len) {
      montandoSync = false;
      return;
    }
    memcpy(bufSync + ini, ev->data, (size_t)ev->data_len);
    if (ini + ev->data_len == ev->total_data_len) {
      bufSync[ev->total_data_len] = 0;
      tamSync = (uint16_t)ev->total_data_len;
      montandoSync = false;
      __sync_synchronize();   // o texto fica completo antes de o loop() ver a flag
      syncPronto = true;
    }
    return;
  }
  if (ev->current_data_offset > 0) return;   // continuacao de comando: ja tratada no primeiro pedaco
  OrigemComando origem;
  if (topicoIgual(ev, topicoComando)) origem = ORIGEM_LED;
  else if (topicoIgual(ev, topicoComandoBuzzer)) origem = ORIGEM_BUZZER;
  else return;

  bool grande = ev->total_data_len > MAX_PAYLOAD_COMANDO;
  bool incompleta = !grande && (ev->total_data_len < 0 || ev->data_len < 0 || ev->data_len != ev->total_data_len ||
                                (ev->data_len > 0 && !ev->data));
  if (grande || incompleta) {
    // Descarta na entrada sem ocupar a fila de 4 posicoes (evita expulsar comandos validos ou
    // duplicar contagem); o loop() le os contadores e publica a auditoria em evento/comando.
    portENTER_CRITICAL(&muxMqtt);
    if (grande) descPayloadGrande++;
    else descFragmentada++;
    ultimaOrigemDescarteRede = (int8_t)origem;
    portEXIT_CRITICAL(&muxMqtt);
    return;
  }

  MensagemComando m = {};
  m.tamanho = ev->total_data_len > 0 ? (uint32_t)ev->total_data_len : 0;
  m.origem = origem;
  m.retida = ev->retain;
  m.grande = false;
  m.incompleta = false;
  if (ev->data_len > 0) {
    memcpy(m.texto, ev->data, (size_t)ev->data_len);
    m.texto[ev->data_len] = 0;
  } else {
    m.texto[0] = 0;
  }
  if (xQueueSend(filaComandos, &m, 0) != pdTRUE) {
    MensagemComando velha;
    xQueueReceive(filaComandos, &velha, 0);   // descarta a mais antiga
    uint32_t perdas = 1;
    if (xQueueSend(filaComandos, &m, 0) != pdTRUE) perdas++;
    portENTER_CRITICAL(&muxMqtt);
    descFilaCheia += perdas;
    ultimaOrigemDescarteRede = (int8_t)origem;
    portEXIT_CRITICAL(&muxMqtt);
  }
}

// Confirmacao (SUBACK) de uma das assinaturas da sessao. Com as tres respondidas, publica o status:
// "online" se todas foram aceitas, "sem_comando" se o broker recusou alguma (a ACL nao libera o
// topico): o painel nao mostra o dispositivo pronto para comandos que nao chegariam.
static void aoAssinar(esp_mqtt_event_handle_t ev) {
  bool publicarStatus = false;
  bool recusadaFinal = false;
  portENTER_CRITICAL(&muxMqtt);
  if (!statusSubPublicado) {
    int8_t i = -1;
    for (uint8_t k = 0; k < NUM_ASSINATURAS; k++) {
      if (idsAssinatura[k] > 0 && idsAssinatura[k] == ev->msg_id) i = k;
    }
    if (i >= 0) {
      idsAssinatura[i] = 0;
      bool recusada = (ev->error_handle && ev->error_handle->error_type == MQTT_ERROR_TYPE_SUBSCRIBE_FAILED) ||
                      (ev->data && ev->data_len > 0 && (uint8_t)ev->data[0] == 0x80);
      if (recusada) assinaturaRecusada = true;
      if (assinaturasPendentes > 0) assinaturasPendentes = assinaturasPendentes - 1;
      if (assinaturasPendentes == 0) {
        statusSubPublicado = true;
        recusadaFinal = assinaturaRecusada;
        canalPronto = !recusadaFinal;
        publicarStatus = true;
      }
    }
  }
  portEXIT_CRITICAL(&muxMqtt);
  if (!publicarStatus) return;
  if (recusadaFinal) {
    esp_mqtt_client_enqueue(cliente, topicoStatus, "sem_comando", 0, 1, 1, true);
    Serial.println("!!! MQTT: o broker recusou a assinatura dos comandos (confira a ACL): status sem_comando");
  } else {
    esp_mqtt_client_enqueue(cliente, topicoStatus, "online", 0, 1, 1, true);
    Serial.print("MQTT: assinaturas confirmadas, online em ");
    Serial.println(topicoStatus);
  }
}

// Eventos do MQTT. Ao conectar: assina {base}/comando (LED), {base}/comando/buzzer (buzzer) e
// {base}/sync/resposta (sync). O "online" so sai quando o broker confirma as tres (aoAssinar).
static void aoEventoMqtt(void*, esp_event_base_t, int32_t id, void* dados) {
  esp_mqtt_event_handle_t ev = (esp_mqtt_event_handle_t)dados;
  switch ((esp_mqtt_event_id_t)id) {
    case MQTT_EVENT_CONNECTED: {
      const char* topicos[NUM_ASSINATURAS] = {topicoComando, topicoComandoBuzzer, topicoSync};
      int novosIds[NUM_ASSINATURAS] = {0, 0, 0};
      uint8_t pendentes = 0;
      bool recusada = false;
      for (uint8_t k = 0; k < NUM_ASSINATURAS; k++) {
        int mid = esp_mqtt_client_subscribe(cliente, topicos[k], 1);
        novosIds[k] = mid > 0 ? mid : 0;
        if (mid > 0) pendentes++;
        else recusada = true;
      }
      uint32_t agoraMs = millis();
      portENTER_CRITICAL(&muxMqtt);
      sessoes = sessoes + 1;
      sessaoAtiva = true;
      canalPronto = false;
      assinaturaRecusada = recusada;
      assinaturaExpirada = false;
      inicioAssinaturasMs = agoraMs;
      for (uint8_t k = 0; k < NUM_ASSINATURAS; k++) idsAssinatura[k] = novosIds[k];
      assinaturasPendentes = pendentes;
      statusSubPublicado = (pendentes == 0);
      portEXIT_CRITICAL(&muxMqtt);
      Serial.print("MQTT conectado ao broker: assinando ");
      Serial.print(topicoComando);
      Serial.print(", ");
      Serial.print(topicoComandoBuzzer);
      Serial.print(" e ");
      Serial.println(topicoSync);
      if (pendentes == 0) {
        esp_mqtt_client_enqueue(cliente, topicoStatus, "sem_comando", 0, 1, 1, true);
        Serial.println("!!! MQTT: nao foi possivel pedir as assinaturas: status sem_comando");
      }
      break;
    }
    case MQTT_EVENT_SUBSCRIBED:
      if (ev) aoAssinar(ev);
      break;
    case MQTT_EVENT_DISCONNECTED: {
      bool estavaAtiva = false;
      portENTER_CRITICAL(&muxMqtt);
      estavaAtiva = sessaoAtiva;
      sessaoAtiva = false;
      canalPronto = false;
      assinaturasPendentes = 0;
      assinaturaRecusada = false;
      assinaturaExpirada = false;
      statusSubPublicado = false;
      portEXIT_CRITICAL(&muxMqtt);
      if (estavaAtiva) Serial.println(" MQTT desconectado do broker, tentando reconectar");
      break;
    }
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
  int nBase = snprintf(topicoBase, sizeof(topicoBase), "jll/%s/%s", MQTT_PROPRIEDADE, MQTT_ATIVO);
  bool topicosOk = nBase > 0 && (size_t)nBase < sizeof(topicoBase) &&
                   montaTopico(topicoStatus, sizeof(topicoStatus), "status") &&
                   montaTopico(topicoComando, sizeof(topicoComando), "comando") &&
                   montaTopico(topicoComandoBuzzer, sizeof(topicoComandoBuzzer), "comando/buzzer") &&
                   montaTopico(topicoSync, sizeof(topicoSync), "sync/resposta");
  if (!topicosOk) {
    Serial.println("!!! Rede: topico MQTT truncado na inicializacao, cliente MQTT nao iniciado");
    return;
  }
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
  // TLS na porta 8883 (RNF06): o certificado do broker precisa ser assinado por esta CA e o nome
  // precisa bater com o endereco (o esp-tls confere os dois); sem isso a conexao e recusada.
  cfg.broker.verification.certificate = MQTT_CA_CERT;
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

static void novoToken() {
  uint8_t bytes[16];
  esp_fill_random(bytes, sizeof(bytes));
  // HEX e uma macro definida por Print.h no core Arduino-ESP32.
  static const char DIGITOS_HEXADECIMAIS[] = "0123456789abcdef";
  for (uint8_t i = 0; i < 16; i++) {
    token[i * 2] = DIGITOS_HEXADECIMAIS[bytes[i] >> 4];
    token[i * 2 + 1] = DIGITOS_HEXADECIMAIS[bytes[i] & 0x0F];
  }
  token[32] = '\0';
  memset(bytes, 0, sizeof(bytes));
}

const char* tokenPortal() { return token; }

bool tokenPortalValido(const char* t) {
  if (!portalAtivo || trocaPendente || !t || strlen(t) != 32) return false;
  uint8_t dif = 0;
  for (uint8_t i = 0; i < 32; i++) dif |= (uint8_t)(t[i] ^ token[i]);   // tempo constante
  return dif == 0;
}

// Liga a rede do portal junto com a estacao. A estacao para de tentar a rede salva: tentar
// conectar faz o radio trocar de canal e derruba o celular ligado ao portal. Ela so volta a
// conectar no teste de uma rede (iniciaTesteRede).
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
  novoToken();
  memset(&teste, 0, sizeof(teste));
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

// Desliga a rede do portal. Depois de um teste bem-sucedido a estacao ja esta conectada na rede
// nova e continua assim; nos outros casos volta para a rede salva.
static void fechaPortal(uint32_t agora) {
  bool manter = teste.resultado == TESTE_OK && comIp;
  paraPaginaPortal();
  WiFi.softAPdisconnect(true);
  WiFi.mode(WIFI_STA);
  WiFi.setAutoReconnect(true);
  if (!manter) {
    WiFi.disconnect();
    WiFi.begin(ssidRede, senhaRede);
    desconectadoDesde = agora;
  }
  ultimaTentativaWifi = agora;
  trocaPendente = false;
  memset(senhaTeste, 0, sizeof(senhaTeste));
  memset(&teste, 0, sizeof(teste));
  memset(token, 0, sizeof(token));
  portalAtivo = false;
  Serial.print("Portal fechado, ");
  Serial.print(manter ? "conectado em " : "conectando em ");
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

// ---------- Teste da rede (SP05) ----------

bool iniciaTesteRede(const char* ssid, const char* senha) {
  if (!portalAtivo || trocaPendente || teste.resultado == TESTE_ANDAMENTO) return false;
  if (!redeValida(ssid, senha)) return false;
  memset(&teste, 0, sizeof(teste));
  snprintf(teste.ssid, sizeof(teste.ssid), "%s", ssid);
  snprintf(senhaTeste, sizeof(senhaTeste), "%s", senha);
  teste.resultado = TESTE_ANDAMENTO;
  teste.etapa = ETAPA_WIFI;
  associado = false;
  ultimoMotivo = 0;
  quedasNoTeste = 0;
  sessoesNoInicioTeste = sessoes;
  comIp = false;
  WiFi.disconnect();
  WiFi.begin(teste.ssid, senhaTeste[0] ? senhaTeste : nullptr);
  inicioEtapa = millis();
  aberturaPortal = inicioEtapa;   // o tempo maximo do portal conta da ultima atividade
  Serial.print("Portal: testando a rede ");   // a senha nunca vai para a serial
  Serial.println(teste.ssid);
  return true;
}

SituacaoTeste situacaoTeste() { return teste; }

// Fim do teste com falha: a estacao para (a rede do portal continua no ar) e a rede salva segue
// a mesma. A pagina mostra a etapa e o motivo e permite tentar de novo.
static void falhaTeste(MotivoFalha motivo) {
  teste.resultado = TESTE_FALHOU;
  teste.motivo = motivo;
  teste.motivoWifi = ultimoMotivo;
  // Wi-Fi funcionou (falha no broker): a estacao continua, para "usar assim mesmo" sem novo teste.
  if (motivo != FALHA_BROKER && motivo != FALHA_ASSINATURA) {
    WiFi.disconnect();
    comIp = false;
    memset(senhaTeste, 0, sizeof(senhaTeste));
  }
  Serial.print("Portal: teste da rede falhou na etapa ");
  Serial.print((int)teste.etapa + 1);
  Serial.print(" (motivo ");
  Serial.print((int)motivo);
  Serial.print(", Wi-Fi ");
  Serial.print((int)teste.motivoWifi);
  Serial.println(")");
}

static void concluiTeste(uint32_t agora) {
  if (!gravaRede(teste.ssid, senhaTeste)) {
    falhaTeste(FALHA_GRAVACAO);
    return;
  }
  memset(senhaTeste, 0, sizeof(senhaTeste));
  novoToken();   // rotaciona o token apos salvar (e trocaPendente bloqueia novos POSTs)
  teste.resultado = TESTE_OK;
  teste.etapa = ETAPA_CONCLUIDA;
  trocaPendente = true;
  instanteTroca = agora + ESPERA_APOS_SALVAR_MS;
  Serial.print("Portal: rede ");
  Serial.print(ssidRede);
  Serial.println(" testada e salva");
}

bool usaRedeTestada() {
  if (!portalAtivo || teste.resultado != TESTE_FALHOU ||
      (teste.motivo != FALHA_BROKER && teste.motivo != FALHA_ASSINATURA) || !comIp) return false;
  concluiTeste(millis());
  return teste.resultado == TESTE_OK;
}

void encerraTesteRede() {
  if (!portalAtivo || trocaPendente) return;
  if (teste.resultado == TESTE_ANDAMENTO || comIp) WiFi.disconnect();
  comIp = false;
  memset(senhaTeste, 0, sizeof(senhaTeste));
  memset(&teste, 0, sizeof(teste));
  aberturaPortal = millis();
}

// Avanca o teste no loop(), sem bloquear: cada etapa tem prazo proprio. O driver do Wi-Fi ja
// repete sozinho a primeira tentativa; a falha so e decidida na segunda queda ou no prazo.
static void atualizaTeste(uint32_t agora) {
  if (teste.resultado != TESTE_ANDAMENTO) return;
  uint32_t passou = desde(agora, inicioEtapa);
  uint8_t motivo = ultimoMotivo;
  switch (teste.etapa) {
    case ETAPA_WIFI:
      if (associado || comIp) {
        teste.etapa = ETAPA_IP;
        inicioEtapa = agora;
        break;
      }
      if (quedasNoTeste >= 2 || passou >= TESTE_WIFI_MS) {
        if (motivoSenha(motivo)) falhaTeste(FALHA_SENHA);
        else if (motivo == WIFI_REASON_NO_AP_FOUND) falhaTeste(FALHA_NAO_ENCONTRADA);
        else if (motivo == WIFI_REASON_NO_AP_FOUND_W_COMPATIBLE_SECURITY ||
                 motivo == WIFI_REASON_NO_AP_FOUND_IN_AUTHMODE_THRESHOLD ||
                 motivo == WIFI_REASON_802_1X_AUTH_FAILED) falhaTeste(FALHA_SEGURANCA);
        else if (passou >= TESTE_WIFI_MS) falhaTeste(FALHA_WIFI_PRAZO);
      }
      break;
    case ETAPA_IP:
      if (comIp) {
        teste.etapa = ETAPA_BROKER;
        inicioEtapa = agora;
        if (cliente && !sessaoAtiva) esp_mqtt_client_reconnect(cliente);   // nao espera o intervalo
        // (com a sessao antiga ainda "ativa", o esp_mqtt percebe a queda no proximo keepalive e reconecta)
        break;
      }
      if (!associado && quedasNoTeste > 0 && passou > 1000) falhaTeste(motivoSenha(motivo) ? FALHA_SENHA : FALHA_WIFI_CAIU);
      else if (passou >= TESTE_IP_MS) falhaTeste(FALHA_SEM_IP);
      break;
    case ETAPA_BROKER: {
      bool ativa, pronto, recusada, expirada;
      uint8_t pend;
      portENTER_CRITICAL(&muxMqtt);
      ativa = sessaoAtiva;
      pronto = canalPronto;
      recusada = assinaturaRecusada;
      expirada = assinaturaExpirada;
      pend = assinaturasPendentes;
      portEXIT_CRITICAL(&muxMqtt);
      if (!comIp) {
        falhaTeste(FALHA_WIFI_CAIU);
      } else if (sessoes == sessoesNoInicioTeste) {
        // ainda a sessao de antes do teste (ou nenhuma): espera a nova, pela rede testada
        if (passou >= TESTE_BROKER_MS) falhaTeste(FALHA_BROKER);
      } else if (ativa && pronto) {
        concluiTeste(agora);
      } else if (ativa && recusada && pend == 0) {
        falhaTeste(FALHA_ASSINATURA);
      } else if (ativa && expirada && pend == 0) {
        falhaTeste(FALHA_BROKER);
      } else if (passou >= TESTE_BROKER_MS) {
        falhaTeste(FALHA_BROKER);
      }
      break;
    }
    default:
      break;
  }
}

// ---------- Atualizacao no loop ----------

// Se o broker nao responder todos os SUBACK dentro de PRAZO_SUBACK_MS, enfileira "sem_comando"
// sem bloquear o loop() (evita atrasar o desligamento do buzzer ou acionar o WDT).
static void verificaPrazoAssinaturas(uint32_t agora) {
  bool expirou = false;
  portENTER_CRITICAL(&muxMqtt);
  if (sessaoAtiva && !statusSubPublicado && assinaturasPendentes > 0 &&
      desde(agora, inicioAssinaturasMs) >= PRAZO_SUBACK_MS) {
    assinaturaExpirada = true;
    assinaturasPendentes = 0;
    statusSubPublicado = true;
    canalPronto = false;
    expirou = true;
  }
  portEXIT_CRITICAL(&muxMqtt);
  if (!expirou) return;
  if (cliente) esp_mqtt_client_enqueue(cliente, topicoStatus, "sem_comando", 0, 1, 1, true);
  Serial.println("!!! MQTT: prazo de confirmacao (SUBACK) esgotado: status sem_comando");
}

// Com o portal aberto: atende a pagina, avanca o teste da rede e fecha o portal depois de salvar
// ou no tempo maximo sem atividade. Sem portal: a reconexao automatica do Wi-Fi as vezes desiste
// quando o roteador demora a voltar. Com o primeiro IP, inicia a sincronizacao da hora (NTP).
void atualizaRede(uint32_t agora) {
  verificaPrazoAssinaturas(agora);
  if (portalAtivo) {
    atendePaginaPortal();
    // A pagina pode ter comecado um teste ou voltado ao formulario agora (inicioEtapa e aberturaPortal
    // com millis() desse instante): os prazos abaixo contam a partir de um "agora" atualizado.
    agora = millis();
    verificaPrazoAssinaturas(agora);
    atualizaTeste(agora);
    if (trocaPendente) {
      if ((int32_t)(agora - instanteTroca) >= 0) fechaPortal(agora);
    } else if (teste.resultado != TESTE_ANDAMENTO && desde(agora, aberturaPortal) >= TEMPO_MAXIMO_PORTAL_MS) {
      Serial.println("Portal fechado: tempo maximo sem salvar uma rede");
      fechaPortal(agora);
    }
    if (comIp && !ntpIniciado) {
      configTzTime(FUSO_BRT, NTP_SERVIDOR_1, NTP_SERVIDOR_2);
      ntpIniciado = true;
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
  if (desde(agora, desconectadoDesde) < WIFI_REFORCO_MS) return;   // gravado pela tarefa de eventos
  if (agora - ultimaTentativaWifi < WIFI_REFORCO_MS) return;   // gravado pelo proprio loop(): nunca no futuro
  ultimaTentativaWifi = agora;
  WiFi.reconnect();
}

bool wifiConectado() { return comIp; }

bool mqttConectado() {
  portENTER_CRITICAL(&muxMqtt);
  bool ok = comIp && sessaoAtiva;
  portEXIT_CRITICAL(&muxMqtt);
  return ok;
}

bool canalComandoPronto() {
  portENTER_CRITICAL(&muxMqtt);
  bool ok = comIp && sessaoAtiva && canalPronto;
  portEXIT_CRITICAL(&muxMqtt);
  return ok;
}

int publicaMqtt(const char* subtopico, const char* payload, bool retido) {
  if (!cliente || !mqttConectado()) return -1;
  char topico[128];
  if (!montaTopico(topico, sizeof(topico), subtopico)) {
    Serial.print("!!! Topico longo demais, nao publicado: ");
    Serial.println(subtopico);
    return -1;
  }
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

DescarteRede descartesRede() {
  DescarteRede d;
  portENTER_CRITICAL(&muxMqtt);
  d.filaCheia = descFilaCheia;
  d.payloadGrande = descPayloadGrande;
  d.fragmentada = descFragmentada;
  d.ultimaOrigem = ultimaOrigemDescarteRede;
  portEXIT_CRITICAL(&muxMqtt);
  return d;
}

uint32_t comandosPerdidos() {
  DescarteRede d = descartesRede();
  return d.filaCheia + d.payloadGrande + d.fragmentada;
}
