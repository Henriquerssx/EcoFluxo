#pragma once
#include <stdint.h>

// Perfil do dispositivo, escolhido em tempo de compilacao: so o codigo dos sensores do
// perfil entra no binario. Trocar o perfil exige recompilar e gravar de novo.
#define PERFIL_AGUA            1
#define PERFIL_ENERGIA         2   // so a energia: corrente SCT-013 e tensao ZMPT101B
#define PERFIL_DEV             3   // bancada completa: energia, vazamento, ambiente, presenca, vibracao e ultrassom (o TUF-2000M substitui o YF-S201)
#define PERFIL_VAZAMENTO       4   // so o sensor de vazamento
#define PERFIL_AGUA_VAZAMENTO  5   // agua e vazamento no mesmo ESP32
#define PERFIL_AMBIENTE        6   // so o sensor ambiental AHT10
#define PERFIL_PRESENCA        7   // so o sensor de distancia VL53L0X (passagens)
#define PERFIL_VIBRACAO        8   // so o sensor de vibracao MPU-6050
#define PERFIL_ULTRASSOM       9   // so o medidor de vazao ultrassonico TUF-2000M (Modbus RTU, RS485)

#define PERFIL PERFIL_DEV

#if PERFIL == PERFIL_AGUA
  #define USA_AGUA       1
  #define USA_ENERGIA    0
  #define USA_VAZAMENTO  0
  #define USA_AMBIENTE   0
  #define USA_PRESENCA   0
  #define USA_VIBRACAO   0
  #define USA_ULTRASSOM  0
  #define TITULO_LCD     "Medidor de agua "   // 16 colunas
#elif PERFIL == PERFIL_ENERGIA
  #define USA_AGUA       0
  #define USA_ENERGIA    1
  #define USA_VAZAMENTO  0
  #define USA_AMBIENTE   0
  #define USA_PRESENCA   0
  #define USA_VIBRACAO   0
  #define USA_ULTRASSOM  0
  #define TITULO_LCD     "Medidor energia "
#elif PERFIL == PERFIL_DEV
  #define USA_AGUA       0
  #define USA_ENERGIA    1
  #define USA_VAZAMENTO  1
  #define USA_AMBIENTE   1
  #define USA_PRESENCA   1
  #define USA_VIBRACAO   1
  #define USA_ULTRASSOM  1
  #define TITULO_LCD     "Todos sensores  "
#elif PERFIL == PERFIL_VAZAMENTO
  #define USA_AGUA       0
  #define USA_ENERGIA    0
  #define USA_VAZAMENTO  1
  #define USA_AMBIENTE   0
  #define USA_PRESENCA   0
  #define USA_VIBRACAO   0
  #define USA_ULTRASSOM  0
  #define TITULO_LCD     "Sensor vazamento"
#elif PERFIL == PERFIL_AGUA_VAZAMENTO
  #define USA_AGUA       1
  #define USA_ENERGIA    0
  #define USA_VAZAMENTO  1
  #define USA_AMBIENTE   0
  #define USA_PRESENCA   0
  #define USA_VIBRACAO   0
  #define USA_ULTRASSOM  0
  #define TITULO_LCD     "Agua + vazamento"
#elif PERFIL == PERFIL_AMBIENTE
  #define USA_AGUA       0
  #define USA_ENERGIA    0
  #define USA_VAZAMENTO  0
  #define USA_AMBIENTE   1
  #define USA_PRESENCA   0
  #define USA_VIBRACAO   0
  #define USA_ULTRASSOM  0
  #define TITULO_LCD     "Temp. e umidade "
#elif PERFIL == PERFIL_PRESENCA
  #define USA_AGUA       0
  #define USA_ENERGIA    0
  #define USA_VAZAMENTO  0
  #define USA_AMBIENTE   0
  #define USA_PRESENCA   1
  #define USA_VIBRACAO   0
  #define USA_ULTRASSOM  0
  #define TITULO_LCD     "Passagens       "
#elif PERFIL == PERFIL_VIBRACAO
  #define USA_AGUA       0
  #define USA_ENERGIA    0
  #define USA_VAZAMENTO  0
  #define USA_AMBIENTE   0
  #define USA_PRESENCA   0
  #define USA_VIBRACAO   1
  #define USA_ULTRASSOM  0
  #define TITULO_LCD     "Vibracao        "
#elif PERFIL == PERFIL_ULTRASSOM
  #define USA_AGUA       0
  #define USA_ENERGIA    0
  #define USA_VAZAMENTO  0
  #define USA_AMBIENTE   0
  #define USA_PRESENCA   0
  #define USA_VIBRACAO   0
  #define USA_ULTRASSOM  1
  #define TITULO_LCD     "Vazao ultrassom "
#else
  #error "PERFIL invalido em config.h."
#endif

#define NUM_SENSORES (USA_AGUA + USA_ENERGIA + USA_VAZAMENTO + USA_AMBIENTE + USA_PRESENCA + USA_VIBRACAO + USA_ULTRASSOM)

// Barramento I2C do LCD (Wire).
const uint8_t PINO_SDA = 21;
const uint8_t PINO_SCL = 22;

// Segundo barramento I2C (Wire1), so em 3,3 V, para os sensores I2C (ver barramento.h).
// GPIO 16 e 17: livres no ESP32-WROOM-32U (sem PSRAM). Num modulo WROVER, eles sao da PSRAM.
#define USA_WIRE1 (USA_AMBIENTE || USA_PRESENCA || USA_VIBRACAO)
const uint8_t PINO_SDA_WIRE1 = 16;
const uint8_t PINO_SCL_WIRE1 = 17;

// O medidor ultrassonico TUF-2000M usa a UART2 (Serial2) nos GPIO 14 (RX) e 15 (TX), por um
// modulo TTL-RS485 (pinos em sensor_ultrassom.cpp).

// Buzzer ativo: GPIO 13, livre e fora dos pinos de strapping (0, 2, 5, 12, 15).
// Acionamento em {base}/comando/buzzer (saidas.h, comandos.cpp): ON transitorio (retain: false + ts)
// toca continuamente por DURACAO_BUZZER_MS e desliga sozinho; OFF retido (retain: true) encerra antes.
const uint8_t PINO_BUZZER = 13;
const uint32_t DURACAO_BUZZER_MS = 5000;
// Avisos (cartao microSD, falha de sensor, aviso da gestao): sem retain, tocam por DURACAO_AVISO_MS
// em grupos de bipes curtos separados por uma pausa, para distinguir pelo som do toque continuo do
// alerta Critico de medicao. Bipes por grupo = campo "vezes" do comando: 2 = aviso de Atencao,
// 3 = aviso Critico.
//   Atencao: ##_##_______     (100/100/100/700 ms, ciclo de 1 s, 5 grupos em 5 s)
//   Critico: ##_##_##_______  (100 ms x5 + 700 ms, ciclo de 1,2 s, cerca de 4 grupos em 5 s)
const uint32_t DURACAO_AVISO_MS = 5000;
const uint32_t BIPE_MS = 100;          // cada bipe e cada intervalo entre os bipes do grupo
const uint32_t PAUSA_GRUPO_MS = 700;   // silencio depois do ultimo bipe do grupo
// Validade maxima de comandos transitorios (bipe / buzzer on) quando o relogio NTP esta valido:
// evita que um comando atrasado em fila QoS 1 ou reenviado apos queda volte a tocar.
const uint32_t TTL_COMANDO_TRANSITORIO_S = 60;
// Prazo maximo para o broker confirmar as assinaturas MQTT (SUBACK) antes de sinalizar sem_comando.
const uint32_t PRAZO_SUBACK_MS = 10000;

// Periodo de registro (RP10, RP13): 10 s, como no prototipo do Wokwi.
const uint32_t INTERVALO_MS = 10000;
// Cartao em falha: espera maxima entre as tentativas de montar de novo (comeca em INTERVALO_MS e dobra).
const uint32_t SD_ESPERA_MAX_MS = 300000;   // 5 min
// Janela mais longa que isso indica loop travado ou amostra perdida (valor provisorio).
const uint32_t TOLERANCIA_JANELA_MS = 15000;

const uint32_t WDT_TIMEOUT_S = 20;             // valor provisorio

// Identificacao nos topicos MQTT: jll/{propriedade}/{ativo}/{subtopico} (RF05).
// PENDENTE: valores provisorios ate a equipe definir o cadastro dos ativos (RF02).
#define MQTT_PROPRIEDADE  "predio-01"
#define MQTT_ATIVO        "bancada-01"
// Identificador do dispositivo: vai no CSV (device_id, RF05) e e o client ID no broker.
const char DEVICE_ID[] = "esp32-bancada-01";

// Reconexao (CT54: voltar em ate 30 s, sem reiniciar).
const int MQTT_RECONEXAO_MS = 5000;     // intervalo entre tentativas de conexao ao broker
const int MQTT_TIMEOUT_MS = 10000;      // limite de cada tentativa (TCP + TLS)
const int MQTT_KEEPALIVE_S = 10;        // queda do broker detectada em ate ~1,5 x esse valor
const uint32_t WIFI_REFORCO_MS = 10000; // sem Wi-Fi por mais que isso: pede nova tentativa
// Teto do outbox do esp_mqtt (mensagens a espera do PUBACK, no heap; so ocupa o que estiver em voo).
// Cada telemetria ocupa cerca de 330 B (payload, topico e cabecalho) e cada lote cerca de 2,3 KB.
// Com o cartao, o envio mantem no maximo ENVIO_JANELA mensagens em voo, das quais ate
// ENVIO_JANELA_LOTE lotes (~9,2 KB), mais as copias de uma janela descartada por prazo, que o
// esp_mqtt ainda retransmite ate expirar (~30 s): cerca de 18,4 KB no pior caso. Sem o cartao,
// cobre ~3 ciclos do PERFIL_DEV publicados da RAM (cerca de 16 mensagens por ciclo).
// Cheio, a publicacao falha e o envio tenta de novo depois. Valor a confirmar com
// ESP.getFreeHeap() na bancada, com o backlog esvaziando.
const uint32_t MQTT_OUTBOX_MAX_BYTES = 20480;

// Envio a partir do cartao (envio.h). Valores provisorios, a medir na bancada.
const uint8_t ENVIO_JANELA = 8;                 // mensagens aguardando PUBACK ao mesmo tempo
const uint8_t ENVIO_LINHAS_POR_LOOP = 4;        // linhas lidas do cartao por chamada no loop()
const uint32_t ENVIO_PRAZO_PUBACK_MS = 15000;   // sem PUBACK nesse prazo: reenvia a partir do cursor confirmado
const uint32_t SYNC_REPETE_MS = 30000;          // sem resposta da sincronizacao: repete o pedido
const uint32_t ESPERA_ERRO_SD_MS = 1000;        // apos erro de leitura do cartao: nova leitura so depois disso
// Em dia com a plataforma: confere de novo a cada SYNC_PERIODICO_MS. Recupera o que o backend perdeu
// depois do PUBACK (fila em memoria descartada ou backend reiniciado), sem esperar uma nova conexao.
const uint32_t SYNC_PERIODICO_MS = 600000;      // 10 min
// Envio em lote do backlog ({base}/telemetria/lote): com mais de ENVIO_LOTE_MIN linhas pendentes num
// sensor, as linhas saem juntas num buffer estatico de ENVIO_LOTE_BYTES (cerca de 16 linhas).
// Cada lote ocupa uma posicao da janela, com no maximo ENVIO_JANELA_LOTE lotes em voo (ate ~8 KB
// no outbox). Com o backlog em dia, volta a mensagem individual.
const uint16_t ENVIO_LOTE_MIN = 32;
const uint16_t ENVIO_LOTE_BYTES = 2048;
const uint8_t ENVIO_JANELA_LOTE = 4;
// Buffer de saida do esp_mqtt (heap): precisa caber um lote inteiro com topico e cabecalho MQTT.
const int MQTT_BUFFER_SAIDA = ENVIO_LOTE_BYTES + 256;

// Portal de configuracao do Wi-Fi (portal.h): segurar o botao abre uma rede propria do ESP32
// com uma pagina para escolher a rede e digitar a senha. A senha da rede do portal fica no
// segredos.h (SENHA_AP_PORTAL).
const uint32_t TEMPO_SEGURAR_PORTAL_MS = 10000;   // botao pressionado por esse tempo abre ou fecha o portal
const uint32_t TEMPO_MAXIMO_PORTAL_MS = 300000;   // 5 min sem salvar: o portal fecha e volta para a rede salva
// Teste da rede antes de salvar (SP05, RF03): o portal so grava a rede depois de passar pelas tres
// etapas (Wi-Fi associado -> IP obtido -> broker conectado). Cada etapa tem um prazo proprio, e a
// pagina mostra em qual delas a falha aconteceu. Nada disso bloqueia o loop().
const uint32_t TESTE_WIFI_MS = 20000;     // associar na rede (senha errada costuma falhar em ~5 s)
const uint32_t TESTE_IP_MS = 15000;       // receber o IP do DHCP depois de associado
const uint32_t TESTE_BROKER_MS = 30000;   // TLS + login no broker + assinaturas (ate 2 tentativas do esp_mqtt)
const uint32_t ESPERA_APOS_SALVAR_MS = 8000;      // pagina de sucesso no celular antes de a rede do portal sair do ar
#define NOME_AP_PORTAL "EcoFluxo"
// IP da rede do portal. Fora das faixas privadas (e nao o 192.168.4.1 padrao) porque o
// Android 12+ ignora o teste de internet quando o DNS responde um IP privado e nao mostra o
// aviso "entrar na rede". O endereco so existe dentro da rede do portal.
const uint8_t IP_AP_PORTAL[4] = {4, 3, 2, 1};

// Hora (timestamp_coleta, RF05): fuso BRT (UTC-3, RF10) e servidores NTP do NIC.br.
#define FUSO_BRT        "<-03>3"
#define NTP_SERVIDOR_1  "pool.ntp.br"
#define NTP_SERVIDOR_2  "a.st1.ntp.br"

// Alerta local de bancada: temperatura do ambiente igual ou acima deste valor acende o
// LED de alerta. Na operacao, os limiares por ativo ficam na plataforma (RF08) e chegam ao
// dispositivo pelo comando MQTT. Valor provisorio, escolhido para o teste com o secador.
const float LIMIAR_TEMPERATURA_ALERTA_C = 35.0f;
