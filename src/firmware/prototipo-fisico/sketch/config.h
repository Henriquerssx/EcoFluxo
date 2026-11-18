#pragma once
#include <stdint.h>

// Perfil do dispositivo, escolhido em tempo de compilacao: so o codigo dos sensores do
// perfil entra no binario. Trocar o perfil exige recompilar e gravar de novo.
#define PERFIL_AGUA     1
#define PERFIL_ENERGIA  2
#define PERFIL_DEV      3   // os dois sensores no mesmo ESP32

#define PERFIL PERFIL_AGUA

#if PERFIL == PERFIL_AGUA
  #define USA_AGUA     1
  #define USA_ENERGIA  0
  #define TITULO_LCD   "Medidor de agua "   // 16 colunas
#elif PERFIL == PERFIL_ENERGIA || PERFIL == PERFIL_DEV
  #error "Sensor de energia ainda nao implementado (previsto para a proxima sprint)."
#else
  #error "PERFIL invalido em config.h."
#endif

#define NUM_SENSORES (USA_AGUA + USA_ENERGIA)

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

// Reconexao (CT54, CT55: voltar em ate 30 s, sem reiniciar).
const int MQTT_RECONEXAO_MS = 5000;     // intervalo entre tentativas de conexao ao broker
const int MQTT_TIMEOUT_MS = 10000;      // limite de cada tentativa (TCP + TLS)
const int MQTT_KEEPALIVE_S = 10;        // queda do broker detectada em ate ~1,5 x esse valor
const uint32_t WIFI_REFORCO_MS = 10000; // sem Wi-Fi por mais que isso: pede nova tentativa
