#pragma once
#include <Arduino.h>
#include "sensor.h"

// LEDs de estado: o bit i da mascara corresponde ao pino PINOS_LED[i] (saidas.cpp).
// Cada sensor usa estas constantes para declarar a combinacao de LEDs das suas falhas.
const uint8_t LED_V = 1;   // verde    (GPIO 33)
const uint8_t LED_A = 2;   // amarelo  (GPIO 25)
const uint8_t LED_R = 4;   // vermelho (GPIO 26)
const uint8_t LED_Z = 8;   // azul     (GPIO 32)
// O branco (GPIO 4) e reservado ao perfil do dispositivo (saidas.cpp): nao entra nas
// combinacoes de falha dos sensores.
const uint8_t LED_B = 16;  // branco   (GPIO 4)

// Janela de medicao atrasada: definida no sketch (quem controla o ciclo).
extern bool falhaJanela;

extern bool lcdOk;   // false quando o LCD nao responde no I2C

void iniciaLeds();
void iniciaLcd();
void mostraInicio(bool sd);                    // tela de abertura do LCD
void iniciaTesteLampadas(uint32_t agora);      // todos os LEDs acesos por um instante

// Se o LCD voltou depois de ficar sem resposta, reinicia o display.
void verificaLcd();

// Telas do LCD: uma por sensor do perfil, na ordem de SENSORES (sensores.cpp).
// Guarda os textos do periodo (leituras[i] pertence a SENSORES[i]) e redesenha a tela atual.
// A segunda linha recebe o aviso "SD!" quando o cartao nao esta gravando.
void guardaTelas(const Leitura* leituras);

// Avanca para a tela do proximo sensor e redesenha na hora com os textos guardados.
// Sera chamada pelo botao (ainda nao implementado). Chamar do loop(), nunca de uma ISR:
// a escrita no LCD usa o I2C.
void proximaTela();

// Escolhe a combinacao de LEDs conforme as falhas ativas (dos sensores e do sistema),
// sem bloquear o loop.
void atualizaLeds(uint32_t agora);
