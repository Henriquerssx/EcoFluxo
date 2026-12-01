#pragma once
#include <stdint.h>

// Perfil do dispositivo, escolhido em tempo de compilacao: so o codigo dos sensores do
// perfil entra no binario. Trocar o perfil exige recompilar e gravar de novo.
#define PERFIL_AGUA            1
#define PERFIL_ENERGIA         2   // so a energia: corrente SCT-013 e tensao ZMPT101B
#define PERFIL_DEV             3   // todos os sensores implementados (agua, energia, vazamento, ambiente, presenca e vibracao)
#define PERFIL_VAZAMENTO       4   // so o sensor de vazamento
#define PERFIL_AGUA_VAZAMENTO  5   // agua e vazamento no mesmo ESP32
#define PERFIL_AMBIENTE        6   // so o sensor ambiental AHT10
#define PERFIL_PRESENCA        7   // so o sensor de distancia VL53L0X (passagens)
#define PERFIL_VIBRACAO        8   // so o sensor de vibracao MPU-6050

#define PERFIL PERFIL_DEV

#if PERFIL == PERFIL_AGUA
  #define USA_AGUA       1
  #define USA_ENERGIA    0
  #define USA_VAZAMENTO  0
  #define USA_AMBIENTE   0
  #define USA_PRESENCA   0
  #define USA_VIBRACAO   0
  #define TITULO_LCD     "Medidor de agua "   // 16 colunas
#elif PERFIL == PERFIL_ENERGIA
  #define USA_AGUA       0
  #define USA_ENERGIA    1
  #define USA_VAZAMENTO  0
  #define USA_AMBIENTE   0
  #define USA_PRESENCA   0
  #define USA_VIBRACAO   0
  #define TITULO_LCD     "Medidor energia "
#elif PERFIL == PERFIL_DEV
  #define USA_AGUA       1
  #define USA_ENERGIA    1
  #define USA_VAZAMENTO  1
  #define USA_AMBIENTE   1
  #define USA_PRESENCA   1
  #define USA_VIBRACAO   1
  #define TITULO_LCD     "Todos sensores  "
#elif PERFIL == PERFIL_VAZAMENTO
  #define USA_AGUA       0
  #define USA_ENERGIA    0
  #define USA_VAZAMENTO  1
  #define USA_AMBIENTE   0
  #define USA_PRESENCA   0
  #define USA_VIBRACAO   0
  #define TITULO_LCD     "Sensor vazamento"
#elif PERFIL == PERFIL_AGUA_VAZAMENTO
  #define USA_AGUA       1
  #define USA_ENERGIA    0
  #define USA_VAZAMENTO  1
  #define USA_AMBIENTE   0
  #define USA_PRESENCA   0
  #define USA_VIBRACAO   0
  #define TITULO_LCD     "Agua + vazamento"
#elif PERFIL == PERFIL_AMBIENTE
  #define USA_AGUA       0
  #define USA_ENERGIA    0
  #define USA_VAZAMENTO  0
  #define USA_AMBIENTE   1
  #define USA_PRESENCA   0
  #define USA_VIBRACAO   0
  #define TITULO_LCD     "Temp. e umidade "
#elif PERFIL == PERFIL_PRESENCA
  #define USA_AGUA       0
  #define USA_ENERGIA    0
  #define USA_VAZAMENTO  0
  #define USA_AMBIENTE   0
  #define USA_PRESENCA   1
  #define USA_VIBRACAO   0
  #define TITULO_LCD     "Passagens       "
#elif PERFIL == PERFIL_VIBRACAO
  #define USA_AGUA       0
  #define USA_ENERGIA    0
  #define USA_VAZAMENTO  0
  #define USA_AMBIENTE   0
  #define USA_PRESENCA   0
  #define USA_VIBRACAO   1
  #define TITULO_LCD     "Vibracao        "
#else
  #error "PERFIL invalido em config.h."
#endif

#define NUM_SENSORES (USA_AGUA + USA_ENERGIA + USA_VAZAMENTO + USA_AMBIENTE + USA_PRESENCA + USA_VIBRACAO)

// Barramento I2C do LCD (Wire).
const uint8_t PINO_SDA = 21;
const uint8_t PINO_SCL = 22;

// Segundo barramento I2C (Wire1), so em 3,3 V, para os sensores I2C (ver barramento.h).
// GPIO 16 e 17: livres no ESP32-WROOM-32U (sem PSRAM). Num modulo WROVER, eles sao da PSRAM.
#define USA_WIRE1 (USA_AMBIENTE || USA_PRESENCA || USA_VIBRACAO)
const uint8_t PINO_SDA_WIRE1 = 16;
const uint8_t PINO_SCL_WIRE1 = 17;

// Buzzer ativo: GPIO 13, livre e fora dos pinos de strapping (0, 2, 5, 12, 15).
// Acionamento ON/OFF continuo por comando MQTT retido em {base}/comando/buzzer (saidas.h, comandos.cpp),
// com silenciamento local no toque curto do botao fisico.
const uint8_t PINO_BUZZER = 13;

// Periodo de registro (RP10, RP13): 10 s, como no prototipo do Wokwi.
const uint32_t INTERVALO_MS = 10000;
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
// Mensagens a espera do PUBACK: ~3 ciclos de telemetria do PERFIL_DEV (16 mensagens, cerca de 4,8 KB cada).
const uint32_t MQTT_OUTBOX_MAX_BYTES = 16384;

// Portal de configuracao do Wi-Fi (portal.h): segurar o botao abre uma rede propria do ESP32
// com uma pagina para escolher a rede e digitar a senha. A senha da rede do portal fica no
// segredos.h (SENHA_AP_PORTAL).
const uint32_t TEMPO_SEGURAR_PORTAL_MS = 10000;   // botao pressionado por esse tempo abre ou fecha o portal
const uint32_t TEMPO_MAXIMO_PORTAL_MS = 300000;   // 5 min sem salvar: o portal fecha e volta para a rede salva
const uint32_t ESPERA_APOS_SALVAR_MS = 2000;      // tempo para a pagina de confirmacao chegar ao celular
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
