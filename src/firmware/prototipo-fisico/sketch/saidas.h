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
// O alerta (comando MQTT ou limiar local, alerta.h) usa os LEDs existentes: verde aceso e
// amarelo piscando, como mais uma combinacao (saidas.cpp). O portal do Wi-Fi aberto (portal.h)
// e verde aceso e azul piscando.

// Janela de medicao atrasada: definida no sketch (quem controla o ciclo).
extern bool falhaJanela;

extern bool lcdOk;   // false quando o LCD nao responde no I2C

void iniciaLeds();
void iniciaBuzzer();
// Liga (ON continuo por DURACAO_BUZZER_MS) ou desliga (OFF imediato) o buzzer ativo no GPIO 13.
// alertaId identifica o alerta Critico que acionou o buzzer (opcional): o firmware memoriza os
// ultimos alertas concluidos em anel para que uma reentrega retida ou repetida no MQTT nao religue
// o buzzer para um alerta ja concluido, enquanto um novo alerta Critico volta a tocar.
// Retorna true quando altera a saida.
bool acionaBuzzer(bool ligar, const char* alertaId = nullptr);
// Chamar no loop(): desliga o buzzer automaticamente apos DURACAO_BUZZER_MS (5 s), sem bloquear.
void atualizaBuzzer(uint32_t agora);
bool buzzerLigado();            // toque continuo do alerta Critico em curso
bool buzzerConcluidoAlerta();
// O que o buzzer esta tocando agora, para a plataforma ({base}/evento/buzzer, telemetria.h).
enum ModoBuzzer : uint8_t { BUZZER_DESLIGADO = 0, BUZZER_CONTINUO, BUZZER_AVISO };
ModoBuzzer modoBuzzer();
// Aviso sonoro de DURACAO_AVISO_MS: grupos de "vezes" bipes curtos (1 a 5, BIPE_MS ligado e
// BIPE_MS desligado) separados por PAUSA_GRUPO_MS, repetidos ate o fim, sem bloquear o loop.
// Um novo aviso durante outro recomeca a contagem. O toque continuo de alerta Critico tem
// prioridade: com ele ligado, o aviso e ignorado. Retorna true se comecou a tocar.
bool bipaAviso(uint8_t vezes);
void iniciaLcd();
void mostraInicio(bool sd);                    // tela de abertura do LCD
void iniciaTesteLampadas(uint32_t agora);      // todos os LEDs acesos por um instante

// Se o LCD voltou depois de ficar sem resposta, reinicia o display.
void verificaLcd();

// Telas do LCD: cada sensor entrega as suas a cada periodo (Leitura::tela), na ordem de
// SENSORES, seguidas das telas reservadas aos sensores ainda sem codigo (TELAS_PENDENTES,
// sensores.cpp). O botao escolhe qual delas aparece. guardaTelas() copia as telas do periodo
// e redesenha a escolhida; proximaTela() passa para a seguinte (volta para a primeira no fim).
// Com o cartao sem gravar, a segunda linha alterna com "Cartao SD: ERRO" (atualizaAvisoLcd).
// Chamar do loop(), nunca de uma ISR nem da tarefa do botao: a escrita no LCD usa o I2C.
void guardaTelas(const Leitura* leituras);
void proximaTela();
// Redesenha a tela atual (ex.: ao abrir ou fechar o portal do Wi-Fi, que tem tela propria).
void redesenhaLcd();
// Chamar no loop(): com o cartao sem gravar, alterna a linha 2 entre o valor e "Cartao SD: ERRO".
void atualizaAvisoLcd(uint32_t agora);
uint8_t telaLcd();         // tela exibida, a partir de 1 (0 antes do primeiro periodo)
uint8_t totalTelasLcd();

// Escolhe a combinacao de LEDs conforme as falhas ativas (dos sensores e do sistema),
// sem bloquear o loop.
void atualizaLeds(uint32_t agora);
