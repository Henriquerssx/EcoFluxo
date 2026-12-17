#pragma once

// Comandos recebidos em {base}/comando (LED) e {base}/comando/buzzer (buzzer) (RF08, RNF06).
// Formatos aceitos, em JSON:
//   {"comando":"led_alerta","acao":"ligar"}   ou   {"comando":"led_alerta","acao":"desligar"}
//   {"comando":"buzzer","acao":"on","alerta_id":"...","ts":1797465600}   ou   {"comando":"buzzer","acao":"off"}
//     (alerta_id e ts sao opcionais; tambem aceita "ON"/"OFF" e "ligar"/"desligar" para o buzzer)
//   {"comando":"buzzer","acao":"bipe","vezes":2,"alerta_id":"...","ts":1797465600}   (sem retain:
//     aviso de 5 s em grupos de "vezes" bipes curtos, 1 a 5, padrao 2; ver bipaAviso em saidas.h)
// Validacoes de seguranca: isolamento estrito por topico, descarte de comandos fragmentados ou
// acima de MAX_PAYLOAD_COMANDO, descarte de retidos transitorios na reconexao, janela temporal
// TTL_COMANDO_TRANSITORIO_S quando NTP valido, deduplicacao em anel de IDs recentes e auditoria
// em {base}/evento/comando. Qualquer erro e ignorado sem alterar nenhum LED nem o buzzer.

// Chamar no loop(): trata as mensagens que chegaram desde a ultima chamada, sem bloquear.
void tratarMensagemRecebida();
