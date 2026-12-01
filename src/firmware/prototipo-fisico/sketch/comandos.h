#pragma once

// Comandos recebidos em {base}/comando (LED) e {base}/comando/buzzer (buzzer, retido) (RF08).
// Formatos aceitos, em JSON:
//   {"comando":"led_alerta","acao":"ligar"}   ou   {"comando":"led_alerta","acao":"desligar"}
//   {"comando":"buzzer","acao":"on","alerta_id":"..."}   ou   {"comando":"buzzer","acao":"off"}
//     (alerta_id e opcional; tambem aceita "ON"/"OFF" e "ligar"/"desligar" para o buzzer)
// Qualquer outro payload (texto que nao e JSON, JSON incompleto, campo ausente, comando ou acao
// desconhecidos, mensagem vazia ou maior que MAX_PAYLOAD_COMANDO) e ignorado, com uma linha na
// serial, sem alterar nenhum LED nem o buzzer.

// Chamar no loop(): trata as mensagens que chegaram desde a ultima chamada, sem bloquear.
void tratarMensagemRecebida();
