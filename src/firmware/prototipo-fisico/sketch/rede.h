#pragma once
#include <Arduino.h>
#include "config.h"

// Conexao Wi-Fi e MQTT (RF03, RF05, RNF06). A rede roda fora do loop(): o Wi-Fi e o cliente
// MQTT do ESP-IDF (esp_mqtt) tem tarefas proprias, entao uma queda de rede ou do broker nao
// atrasa a medicao, a gravacao no cartao, o LCD nem o botao, e nao aciona o watchdog.
//
// Topicos (convencao documentada no guia do codigo): jll/{propriedade}/{ativo}/{subtopico},
// com MQTT_PROPRIEDADE e MQTT_ATIVO em config.h. Os dados de acesso ficam em segredos.h, fora
// do repositorio. O que e publicado esta em telemetria.h, e o tratamento dos comandos, em
// comandos.h.

// Maior payload aceito no topico de comando. Acima disso, a mensagem e ignorada sem ser lida.
const uint16_t MAX_PAYLOAD_COMANDO = 128;

// Maior resposta aceita em {base}/sync/resposta: cerca de 200 bytes por sensor (sensor_id,
// "ultima" e ate 5 intervalos "faltam"). Acima disso, a resposta e ignorada.
const uint16_t MAX_PAYLOAD_SYNC = 64 + NUM_SENSORES * 200;

// Topico em que o comando chegou. Cada topico so aceita o comando dele (comandos.cpp): uma ACL
// que libere so um dos topicos isola de fato o LED do buzzer.
enum OrigemComando : uint8_t { ORIGEM_LED = 0, ORIGEM_BUZZER };

// Mensagem recebida em {base}/comando ou {base}/comando/buzzer, copiada pela tarefa do esp_mqtt
// para o loop(). So entra na fila inteira: mensagem maior que o limite ou que chegou em pedacos e
// marcada como invalida e descartada antes de qualquer GPIO.
struct MensagemComando {
  uint32_t tamanho;                     // tamanho total do payload, em bytes
  bool grande;                          // maior que MAX_PAYLOAD_COMANDO: texto nao copiado
  bool incompleta;                      // chegou fragmentada: texto nao copiado
  bool retida;                          // entregue pelo broker como mensagem retida (ao assinar)
  OrigemComando origem;
  char texto[MAX_PAYLOAD_COMANDO + 1];  // payload terminado em zero
};

// Rede Wi-Fi: a escolhida no portal (portal.h) fica na NVS (Preferences, namespace NVS_REDE em
// rede.cpp). Sem rede salva na NVS, vale a reserva WIFI_SSID / WIFI_SENHA do segredos.h.

void iniciaRede();                 // no setup(): inicia o Wi-Fi e o cliente MQTT (nao bloqueia)
// No loop(): reforca a reconexao do Wi-Fi, inicia o NTP e, com o portal aberto, atende a pagina
// e fecha o portal (rede salva ou TEMPO_MAXIMO_PORTAL_MS sem salvar).
void atualizaRede(uint32_t agora);

bool wifiConectado();              // Wi-Fi com endereco IP
bool mqttConectado();              // sessao ativa com o broker

// Abre o portal do Wi-Fi ou, se ja estiver aberto, fecha e volta para a rede salva. Chamar do
// loop() quando o botao completar TEMPO_SEGURAR_PORTAL_MS (lerPedidoPortal, botao.h).
void alternaPortal(uint32_t agora);
bool portalAberto();               // rede do portal no ar (inclui a espera apos salvar)

// ---------- Teste da rede pelo portal (SP05, RF03) ----------
// O portal nao grava a rede as cegas: testa antes, com a rede do portal ainda no ar, e mostra o
// progresso Wi-Fi -> IP obtido -> broker conectado. So depois das tres etapas a rede vai para a
// NVS (numa gravacao unica) e o portal fecha, sem reiniciar. Em qualquer falha, a rede salva
// continua a mesma e a pagina permite tentar de novo.
enum EtapaConexao : uint8_t { ETAPA_WIFI = 0, ETAPA_IP, ETAPA_BROKER, ETAPA_CONCLUIDA };
enum ResultadoTeste : uint8_t { TESTE_PARADO = 0, TESTE_ANDAMENTO, TESTE_OK, TESTE_FALHOU };
enum MotivoFalha : uint8_t {
  FALHA_NENHUMA = 0,
  FALHA_SENHA,              // a rede recusou a senha
  FALHA_NAO_ENCONTRADA,     // rede fora de alcance, oculta ou so em 5 GHz
  FALHA_SEGURANCA,          // modo de seguranca que o ESP32 nao aceita
  FALHA_WIFI_PRAZO,         // nao associou dentro de TESTE_WIFI_MS
  FALHA_SEM_IP,             // associou, mas o DHCP nao entregou IP
  FALHA_WIFI_CAIU,          // perdeu a rede durante o teste
  FALHA_BROKER,             // com IP, mas sem sessao com o broker (porta 8883 bloqueada, por ex.)
  FALHA_ASSINATURA,         // o broker conectou, mas recusou os topicos de comando
  FALHA_GRAVACAO,           // a NVS nao gravou
};
struct SituacaoTeste {
  ResultadoTeste resultado;
  EtapaConexao etapa;       // etapa em curso, ou a etapa em que falhou
  MotivoFalha motivo;
  uint8_t motivoWifi;       // codigo do driver (wifi_err_reason_t), so para diagnostico
  char ssid[33];
};

// Chamada pela pagina do portal (portal.cpp) ao enviar o formulario: valida e comeca o teste.
// ssid com 1 a 32 caracteres; senha vazia (rede aberta) ou 8 a 63. false se invalidos ou se ja
// ha um teste em andamento.
// Nao chamar com uma busca de redes em andamento (portal.cpp espera a busca terminar).
bool iniciaTesteRede(const char* ssid, const char* senha);
SituacaoTeste situacaoTeste();
// Depois de FALHA_BROKER ou FALHA_ASSINATURA (o Wi-Fi funcionou): grava a rede assim mesmo. As
// medicoes ficam no cartao e sobem quando o broker voltar. false se nao ha rede testada a usar.
bool usaRedeTestada();
// Volta ao formulario: encerra o teste em curso ou o resultado de falha, sem mexer na rede salva.
void encerraTesteRede();
// Codigo de autorizacao da sessao do portal (128 bits, 32 hex; muda a cada abertura pelo botao
// e e rotacionado apos salvar): a pagina o envia em cada pedido POST que altera estado.
// Comparacao em tempo constante.
const char* tokenPortal();
bool tokenPortalValido(const char* token);

// Publica em jll/{propriedade}/{ativo}/{subtopico} com QoS 1 (o broker confirma com PUBACK).
// Retorna o msg_id (> 0) da mensagem entregue ao cliente MQTT, ou negativo se nao houver sessao
// com o broker ou se o outbox estiver cheio (a mensagem nao e guardada para depois). Entregue ao
// cliente nao significa recebida: a confirmacao chega depois por recebeConfirmacao().
int publicaMqtt(const char* subtopico, const char* payload, bool retido = false);

// Confirmacao (PUBACK) de uma mensagem publicada, copiada pela tarefa do esp_mqtt para o loop().
// MQTT_EVENT_DELETED (mensagem expirada no outbox) nao chega: o pacote ESP32 do Arduino e
// compilado sem MQTT_REPORT_DELETED_MESSAGES. Mensagem sem confirmacao e tratada por prazo
// (ENVIO_PRAZO_PUBACK_MS, envio.cpp).
bool recebeConfirmacao(int& msgId);

// Conta as sessoes com o broker (muda a cada MQTT_EVENT_CONNECTED). O envio usa para saber que
// houve reconexao.
uint32_t sessoesMqtt();

// Proxima mensagem recebida no topico de comando, sem esperar. false se a fila estiver vazia.
bool recebeComando(MensagemComando& m);

// Resposta da sincronizacao recebida em {base}/sync/resposta (montada pela tarefa do esp_mqtt num
// buffer estatico unico). true e o texto (terminado em zero) se ha uma resposta a tratar; depois de
// tratar, chamar liberaRespostaSync(). Enquanto a anterior nao for liberada, as novas sao ignoradas
// (o dispositivo repete o pedido).
bool recebeRespostaSync(const char** texto, uint16_t* tamanho);
void liberaRespostaSync();

// Canal de comando pronto: o broker confirmou (SUBACK) as tres assinaturas desta sessao. So entao
// o dispositivo publica "online"; com alguma recusada, publica "sem_comando" e o LED mostra a
// falta de broker.
bool canalComandoPronto();

// Contadores de descarte na recepcao/fila (rede.cpp), lidos pelo loop() para auditoria.
// Mensagens maiores que MAX_PAYLOAD_COMANDO ou fragmentadas sao descartadas antes de entrar na
// fila de 4 posicoes, evitando expulsar comandos validos ou duplicar contagem.
struct DescarteRede {
  uint32_t filaCheia;
  uint32_t payloadGrande;
  uint32_t fragmentada;
  int8_t ultimaOrigem;   // -1 indefinido, ORIGEM_LED ou ORIGEM_BUZZER
};
DescarteRede descartesRede();

// Total de comandos descartados na recepcao/fila (filaCheia + payloadGrande + fragmentada).
uint32_t comandosPerdidos();
