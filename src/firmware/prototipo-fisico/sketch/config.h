#pragma once
#include <stdint.h>

// Perfil do dispositivo, escolhido em tempo de compilacao: so o codigo dos sensores do
// perfil entra no binario. Trocar o perfil exige recompilar e gravar de novo.
#define PERFIL_AGUA            1
#define PERFIL_ENERGIA         2
#define PERFIL_DEV             3   // agua e energia no mesmo ESP32
#define PERFIL_VAZAMENTO       4   // so o sensor de vazamento
#define PERFIL_AGUA_VAZAMENTO  5   // agua e vazamento no mesmo ESP32

#define PERFIL PERFIL_VAZAMENTO

#if PERFIL == PERFIL_AGUA
  #define USA_AGUA       1
  #define USA_ENERGIA    0
  #define USA_VAZAMENTO  0
  #define TITULO_LCD     "Medidor de agua "   // 16 colunas
#elif PERFIL == PERFIL_VAZAMENTO
  #define USA_AGUA       0
  #define USA_ENERGIA    0
  #define USA_VAZAMENTO  1
  #define TITULO_LCD     "Sensor vazamento"
#elif PERFIL == PERFIL_AGUA_VAZAMENTO
  #define USA_AGUA       1
  #define USA_ENERGIA    0
  #define USA_VAZAMENTO  1
  #define TITULO_LCD     "Agua + vazamento"
#elif PERFIL == PERFIL_ENERGIA || PERFIL == PERFIL_DEV
  #error "Sensor de energia ainda nao implementado (previsto para a proxima sprint)."
#else
  #error "PERFIL invalido em config.h."
#endif

#define NUM_SENSORES (USA_AGUA + USA_ENERGIA + USA_VAZAMENTO)

// Periodo de registro (RP10, RP13): 10 s, como no prototipo do Wokwi.
const uint32_t INTERVALO_MS = 10000;
// Janela mais longa que isso indica loop travado ou amostra perdida (valor provisorio).
const uint32_t TOLERANCIA_JANELA_MS = 15000;

const uint32_t WDT_TIMEOUT_S = 20;             // valor provisorio
