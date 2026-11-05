#pragma once
#include "ciclo.h"

// Fuso horario BRT (UTC-3), RF10.
void iniciaHora();

// Preenche timestamp e horaValida. Sem hora valida, timestamp fica vazio.
void montaTimestamp(Ciclo& c);
