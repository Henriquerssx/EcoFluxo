#pragma once
#include "ciclo.h"

// A hora vem do NTP (rede.cpp), iniciado quando o Wi-Fi recebe o primeiro IP. Antes disso, ou
// sem rede desde o boot, toda leitura sai com hora_valida = 0 e timestamp vazio.

// Fuso horario BRT (UTC-3), RF10.
void iniciaHora();

// Preenche timestamp e horaValida. Sem hora valida, timestamp fica vazio.
void montaTimestamp(Ciclo& c);
