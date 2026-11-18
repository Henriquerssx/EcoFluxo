#pragma once
#include "sensor.h"

// Alerta no dispositivo (RF08): verde aceso e amarelo piscando (S02), como mais uma combinacao
// dos LEDs (saidas.cpp). Duas origens ligam o alerta, e basta uma delas:
//   - comando MQTT em {base}/comando (comandos.cpp), enviado pela plataforma ou pelo MQTTX Web;
//   - limiar local de temperatura do ambiente (LIMIAR_TEMPERATURA_ALERTA_C, config.h).

// Liga ou desliga o alerta pedido pelo comando MQTT.
void alertaPorComando(bool ligado);

// A cada ciclo: acende se a temperatura do ambiente, sem falha, estiver no limiar ou acima.
// Leitura com falha (RN08) ou perfil sem o sensor ambiente nao acendem o alerta.
void avaliaLimiarTemperatura(const Leitura* leituras);

// true se alguma origem pediu o alerta.
bool alertaLigado();
