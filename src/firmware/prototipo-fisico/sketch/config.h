#pragma once
#include <stdint.h>

// Perfil do dispositivo, escolhido em tempo de compilacao: so o codigo dos sensores do
// perfil entra no binario. Trocar o perfil exige recompilar e gravar de novo.
#define PERFIL_AGUA            1
#define PERFIL_ENERGIA         2   // so a energia: corrente SCT-013 e tensao ZMPT101B
#define PERFIL_DEV             3   // todos os sensores implementados (agua, energia, vazamento, ambiente e presenca)
#define PERFIL_VAZAMENTO       4   // so o sensor de vazamento
#define PERFIL_AGUA_VAZAMENTO  5   // agua e vazamento no mesmo ESP32
#define PERFIL_AMBIENTE        6   // so o sensor ambiental BME280/BMP280 (detectado pelo ID do chip)
#define PERFIL_PRESENCA        7   // so o sensor de distancia VL53L0X (passagens)

#define PERFIL PERFIL_DEV

#if PERFIL == PERFIL_AGUA
  #define USA_AGUA       1
  #define USA_ENERGIA    0
  #define USA_VAZAMENTO  0
  #define USA_AMBIENTE   0
  #define USA_PRESENCA   0
  #define TITULO_LCD     "Medidor de agua "   // 16 colunas
#elif PERFIL == PERFIL_ENERGIA
  #define USA_AGUA       0
  #define USA_ENERGIA    1
  #define USA_VAZAMENTO  0
  #define USA_AMBIENTE   0
  #define USA_PRESENCA   0
  #define TITULO_LCD     "Medidor energia "
#elif PERFIL == PERFIL_DEV
  #define USA_AGUA       1
  #define USA_ENERGIA    1
  #define USA_VAZAMENTO  1
  #define USA_AMBIENTE   1
  #define USA_PRESENCA   1
  #define TITULO_LCD     "Todos sensores  "
#elif PERFIL == PERFIL_VAZAMENTO
  #define USA_AGUA       0
  #define USA_ENERGIA    0
  #define USA_VAZAMENTO  1
  #define USA_AMBIENTE   0
  #define USA_PRESENCA   0
  #define TITULO_LCD     "Sensor vazamento"
#elif PERFIL == PERFIL_AGUA_VAZAMENTO
  #define USA_AGUA       1
  #define USA_ENERGIA    0
  #define USA_VAZAMENTO  1
  #define USA_AMBIENTE   0
  #define USA_PRESENCA   0
  #define TITULO_LCD     "Agua + vazamento"
#elif PERFIL == PERFIL_AMBIENTE
  #define USA_AGUA       0
  #define USA_ENERGIA    0
  #define USA_VAZAMENTO  0
  #define USA_AMBIENTE   1
  #define USA_PRESENCA   0
  #define TITULO_LCD     "Temp. e umidade "
#elif PERFIL == PERFIL_PRESENCA
  #define USA_AGUA       0
  #define USA_ENERGIA    0
  #define USA_VAZAMENTO  0
  #define USA_AMBIENTE   0
  #define USA_PRESENCA   1
  #define TITULO_LCD     "Passagens       "
#else
  #error "PERFIL invalido em config.h."
#endif

#define NUM_SENSORES (USA_AGUA + USA_ENERGIA + USA_VAZAMENTO + USA_AMBIENTE + USA_PRESENCA)

// Barramento I2C do LCD (Wire).
const uint8_t PINO_SDA = 21;
const uint8_t PINO_SCL = 22;

// Segundo barramento I2C (Wire1), so em 3,3 V, para os sensores I2C (ver barramento.h).
// GPIO 16 e 17: livres no ESP32-WROOM-32U (sem PSRAM). Num modulo WROVER, eles sao da PSRAM.
#define USA_WIRE1 (USA_AMBIENTE || USA_PRESENCA)
const uint8_t PINO_SDA_WIRE1 = 16;
const uint8_t PINO_SCL_WIRE1 = 17;

// Periodo de registro (RP10, RP13): 10 s, como no prototipo do Wokwi.
const uint32_t INTERVALO_MS = 10000;
// Janela mais longa que isso indica loop travado ou amostra perdida (valor provisorio).
const uint32_t TOLERANCIA_JANELA_MS = 15000;

const uint32_t WDT_TIMEOUT_S = 20;             // valor provisorio
