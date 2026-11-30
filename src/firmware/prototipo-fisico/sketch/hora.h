#pragma once
#include <stddef.h>
#include "ciclo.h"

// A hora vem do NTP (rede.cpp), iniciado quando o Wi-Fi recebe o primeiro IP. Antes disso, ou
// sem rede desde o boot, toda leitura sai com hora_valida = 0 e timestamp vazio.

// Fuso horario BRT (UTC-3), RF10.
void iniciaHora();

// Preenche timestamp e horaValida. Sem hora valida, timestamp fica vazio.
void montaTimestamp(Ciclo& c);

// Hora de uma leitura deste boot gravada sem hora valida (decisao 10 do plano de envio):
// hora = agora - uptime atual + uptimeS. Retorna false se o relogio ainda nao for valido ou se
// uptimeS for maior que o uptime atual. destino recebe o mesmo formato de montaTimestamp
// (precisa de 26 bytes).
bool horaDoUptime(uint32_t uptimeS, char* destino, size_t tamanho);
