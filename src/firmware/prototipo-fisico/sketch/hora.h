#pragma once
#include "ciclo.h"

// A referencia de hora ainda nao existe: sera implementada junto da conexao.
// Ate la, o relogio nao e sincronizado e toda leitura sai com hora_valida = 0.

// Fuso horario BRT (UTC-3), RF10.
void iniciaHora();

// Preenche timestamp e horaValida. Sem hora valida, timestamp fica vazio.
void montaTimestamp(Ciclo& c);
