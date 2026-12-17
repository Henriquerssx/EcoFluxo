#pragma once
#include <stdint.h>
#include "config.h"

// Prazos do envio pelo cartao e da sincronizacao (envio.cpp), sem Arduino.h, para entrarem nos
// testes unitarios (testes/testes_prazos.cpp). Todos comparam o tempo decorrido em uint32_t (regra
// do tempo.h): continuam certos na virada do millis() (~49,7 dias) e a partir de 2^31 ms do marco.

// A mensagem mais antiga da janela de envio ficou sem PUBACK por ENVIO_PRAZO_PUBACK_MS: a janela
// e descartada e o envio volta ao cursor confirmado.
inline bool pubackVencido(uint32_t agora, uint32_t enviadoEm) {
  return agora - enviadoEm >= ENVIO_PRAZO_PUBACK_MS;
}

// Publicar o pedido de sincronizacao agora: ha um pedido novo a fazer, ou o pedido em curso ficou
// sem resposta por SYNC_REPETE_MS.
inline bool publicarPedidoSync(bool precisaPedido, bool aguardandoResposta, uint32_t agora,
                               uint32_t pedidoEm) {
  return precisaPedido || (aguardandoResposta && agora - pedidoEm >= SYNC_REPETE_MS);
}

// Em dia com a plataforma: nova conferencia SYNC_PERIODICO_MS depois do ultimo pedido.
inline bool conferenciaPeriodicaVencida(uint32_t agora, uint32_t conferidoEm) {
  return agora - conferidoEm >= SYNC_PERIODICO_MS;
}
