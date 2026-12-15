#pragma once
#include <stdint.h>
#include "config.h"

// Envio da telemetria a partir do cartao microSD (RF03, RF05, RN07).
//
// Com o cartao funcionando, toda telemetria publicada em {base}/telemetria sai do CSV de cada
// sensor, inclusive a do ciclo que acabou de ser gravado. Uma linha so conta como enviada depois
// do PUBACK do broker: assim, uma queda do Wi-Fi ou do broker nao perde nada, e o envio retoma
// de onde parou. Repeticoes sao descartadas no banco (chave unica device_id + sensor_id +
// amostra + boot_id + tipo_medicao).
//
// - Cursor confirmado por sensor: offset (bytes) da primeira linha ainda sem PUBACK. Fica na RAM,
//   com copia na memoria RTC (RTC_NOINIT_ATTR) para sobreviver a reinicio por watchdog, panic ou
//   software. Nada do controle de envio e gravado na NVS nem no cartao.
// - Janela: ate ENVIO_JANELA mensagens aguardando PUBACK. O cursor confirmado so avanca no trecho
//   continuo ja confirmado. Queda da sessao ou PUBACK fora do prazo (ENVIO_PRAZO_PUBACK_MS):
//   a janela e descartada e o envio volta ao cursor confirmado.
// - Ordem: a cada passo, sai a linha de menor amostra entre os arquivos (FIFO, RF03).
// - Linha sem '\n' no fim do arquivo: aguarda (ainda em escrita). Linha invalida no meio do
//   arquivo: uma linha na serial, e o envio pula para a seguinte.
// - O cartao so e acessado no loop() (sem tarefa nova), sem concorrer com gravaCiclo no SPI.
// - Backlog grande num sensor (mais de ENVIO_LOTE_MIN linhas): as linhas saem em lote, em
//   {base}/telemetria/lote (telemetria.h), uma posicao da janela por lote e no maximo
//   ENVIO_JANELA_LOTE lotes em voo. Com o backlog em dia, volta a {base}/telemetria.
//
// Com o cartao em falha, nada sai daqui: o ciclo e publicado direto da RAM (publicarSensores).
//
// Sincronizacao com a plataforma (estados AGUARDANDO_SYNC, BUSCANDO, ENVIANDO e EM_DIA):
// - A cada sessao com o broker e a cada montagem do cartao, publica {base}/sync/pedido
//   {"device_id":"...","boot_id":N,"pedido":P,"apos":{"AHT10":160}} e repete a cada SYNC_REPETE_MS ate a
//   resposta. "apos" (opcional) leva, por sensor, o fim do maior intervalo ja tentado nesta sessao:
//   a plataforma nao devolve de novo os intervalos que terminam ate ali.
// - Sem resposta e com cursor valido (RAM ou RTC), envia pelo cursor local enquanto espera. Sem
//   cursor valido (ex.: apos corte de energia), nao envia o backlog as cegas.
// - Com a resposta: para cada sensor, reenvia as linhas dos intervalos "faltam" (busca binaria no
//   CSV; intervalo sem linhas no cartao e pulado) e depois segue a partir de "ultima" + 1. Sensor
//   ausente da resposta: o arquivo inteiro.
// - No fim de todos os arquivos, publica o pedido de novo (conferencia). Intervalo novo, ou
//   "ultima" menor que o ja confirmado, volta a BUSCANDO (no maximo uma vez por sensor e sessao
//   pelo motivo "ultima", para nao repetir sem fim uma leitura que o backend recusa). Sem nada a
//   reenviar, EM_DIA: segue publicando as linhas novas, sem novas conferencias ate a proxima
//   sessao.
// - "pedido" e um numero aleatorio novo a cada publicacao. A plataforma o devolve na resposta, e so a
//   resposta com o numero do pedido em curso, recebida enquanto ele espera, e aceita: uma resposta
//   antiga, repetida ou publicada por outro cliente e descartada.
// - A resposta tambem define a numeracao quando o cartao nao foi lido ou estava vazio
//   (aplicaNumeracao, armazenamento.h).

const uint8_t SYNC_MAX_FALTAM = 5;   // intervalos "faltam" por sensor na resposta

// Resposta de {base}/sync/resposta ja interpretada (comandos.cpp). s[i] pertence a SENSORES[i].
struct RespostaSync {
  uint32_t pedido;                 // identificador devolvido pela plataforma (o do pedido em curso)
  uint32_t bootId;
  struct {
    bool presente;                 // sensor_id na resposta
    uint32_t ultima;
    uint8_t nFaltam;
    uint32_t de[SYNC_MAX_FALTAM];
    uint32_t ate[SYNC_MAX_FALTAM];
  } s[NUM_SENSORES];
};

// Chamada por comandos.cpp quando chega uma resposta valida.
void aoReceberSync(const RespostaSync& r);

// No setup(), depois de iniciaSD(): le a copia do cursor na memoria RTC.
void iniciaEnvio();

// No loop(), depois de atualizaRede(): trata os PUBACK, o prazo e publica ate
// ENVIO_LINHAS_POR_LOOP linhas.
void atualizaEnvio(uint32_t agora);

// Linhas gravadas e ainda sem PUBACK (estimativa pelos bytes restantes), para a serial.
// LINHAS_DESCONHECIDAS enquanto nao ha cursor valido (aguardando a sincronizacao).
const uint32_t LINHAS_DESCONHECIDAS = 0xFFFFFFFF;
uint32_t linhasPendentes();
