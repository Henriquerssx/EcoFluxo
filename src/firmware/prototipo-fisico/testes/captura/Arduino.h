#pragma once
// Substituto minimo do Arduino.h, so para a captura da referencia do JSON (capturar_json.sh).
// Cobre o que telemetria.cpp e os cabecalhos que ele inclui usam: tipos de tamanho fixo e funcoes
// da biblioteca C. Nao e usado no firmware nem nos testes_*.cpp.
#include <ctype.h>
#include <math.h>
#include <stddef.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <strings.h>
