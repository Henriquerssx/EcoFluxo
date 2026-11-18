#pragma once
#include <Arduino.h>
#include "ciclo.h"
#include "sensores.h"

extern const char STATUS_NORMAL[];
extern const char STATUS_FALHA[];

extern bool sdOk;                   // cartao pronto para gravar
extern bool gravacaoIncompleta;     // o cartao aceitou a escrita so em parte
extern uint32_t amostraBase;        // ultimo numero de amostra restaurado do cartao

// Tenta iniciar o cartao SD e restaura a contagem uma unica vez, entregando a cada sensor
// o seu estado (Sensor::restaura). Retorna true se funcionou.
bool iniciaSD();

// Grava o ciclo com uma unica abertura do arquivo. leituras[i] pertence a SENSORES[i].
void gravaCiclo(const Ciclo& c, const Leitura* leituras);

// boot_id do CSV (0 enquanto o cartao nao foi lido), repetido na telemetria MQTT.
uint32_t bootAtual();
