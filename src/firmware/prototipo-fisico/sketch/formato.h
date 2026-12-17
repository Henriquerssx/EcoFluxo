#pragma once
#include <stddef.h>
#include <stdint.h>
#include "ciclo.h"
#include "sensor.h"

// Formato da linha do CSV (RF04, RF13) e do JSON de telemetria (RF05), num so lugar e sem
// dependencia de Arduino.h, cartao ou MQTT, para entrar nos testes unitarios (testes/testes_formato.cpp).
// A mesma medicao sai pela RAM (cartao em falha) e pelo cartao com o mesmo JSON: os dois caminhos
// passam pelas funcoes daqui. Quem decide o que gravar e quando publicar continua sendo
// armazenamento.cpp, telemetria.cpp e envio.cpp.

extern const char STATUS_NORMAL[];
extern const char STATUS_FALHA[];

// Maior linha do CSV, com o '\n' (o buffer de leitura precisa de TAM_LINHA_CSV + 1).
const size_t TAM_LINHA_CSV = 160;
// Colunas do CSV: amostra, boot_id, uptime_s, timestamp_coleta, hora_valida, device_id,
// sensor_id, tipo_medicao, valor, unidade, status, pulsos.
const uint8_t NUM_CAMPOS_CSV = 12;
// Texto do valor: no CSV (escreveLinha) e na publicacao pela RAM. Um valor maior que o buffer
// e cortado pelo snprintf; com os sensores atuais, nenhum passa de 12 caracteres.
const size_t TAM_VALOR_CSV = 16;
const size_t TAM_VALOR_RAM = 24;

// Campos de uma linha do CSV. Os textos apontam para dentro do buffer lido.
struct LinhaCsv {
  uint32_t amostra;
  uint32_t boot;
  uint32_t uptimeS;
  uint32_t pulsos;
  bool horaValida;
  const char* timestamp;   // vazio sem hora
  const char* tipo;
  const char* valor;       // texto como gravado (ex.: "24.30", "nan")
  const char* unidade;
  const char* status;
};

// ---------- CSV ----------

// Escreve a linha (com o '\n') no formato do cabecalho. Devolve os bytes escritos, ou 0 se nao couber.
int escreveLinhaCsv(char* destino, size_t tamanho, const char* sensorId, const LinhaCsv& l);

// Linha do CSV de uma medicao do ciclo (valor com m.casas casas, num buffer de TAM_VALOR_CSV).
int linhaCsvDaMedicao(char* destino, size_t tamanho, const Ciclo& c, uint32_t boot,
                      const char* sensorId, bool falha, const Medicao& m);

// Separa a linha (sem o '\n') em campos e confere se ela e uma linha valida deste dispositivo e
// deste sensor, para que uma linha corrompida no cartao nao vire um total absurdo na restauracao
// nem uma mensagem invalida no envio. Escreve na linha (troca as virgulas por zero): os textos de
// l apontam para dentro dela.
bool interpretaLinha(char* linha, const char* sensorId, LinhaCsv& l);

// Bytes lidos do fim do CSV de um sensor para restaurar a contagem. Precisa caber a ultima linha
// tipoRestauro mesmo com o periodo seguinte cortado no meio por uma queda de energia: no pior
// caso (ultrassom, 5 linhas de ate ~125 bytes com a hora), ela fica a cerca de 875 bytes do fim.
// Fica na pilha so durante a restauracao (uma vez por boot).
const size_t TAM_CAUDA_CSV = 1200;

// Restauracao apos reinicio: procura, de tras para frente, nos n ultimos bytes do CSV (cauda), a
// ultima linha completa e valida do sensor com o tipo pedido (Sensor::tipoRestauro). O trecho
// final sem '\n' e uma linha cortada (ex.: queda de energia durante a escrita) e e descartado;
// linha invalida, de outro tipo ou com TAM_LINHA_CSV caracteres ou mais e pulada. Sem
// inicioDoArquivo (a cauda comeca no meio do arquivo), a primeira linha da cauda tambem e
// descartada: ela pode estar cortada no inicio e ainda parecer valida (ex.: "125,..." lido como
// "25,..."). linha (com TAM_LINHA_CSV bytes) recebe a copia da linha encontrada, e os textos de l
// apontam para ela.
bool ultimaLinhaDoTipo(const char* cauda, size_t n, bool inicioDoArquivo, const char* sensorId,
                       const char* tipo, char* linha, LinhaCsv& l);

// ---------- JSON ({base}/telemetria e {base}/telemetria/lote, telemetria.h) ----------

// Publicacao pela RAM: o JSON da medicao m do ciclo c. Valor NaN ou infinito vai como 0 com
// STATUS_SENSOR_FAULT. false se o payload nao couber (truncado seria JSON invalido).
bool jsonDaMedicao(char* destino, size_t tamanho, const Ciclo& c, uint32_t boot,
                   const char* sensorId, bool falha, const Medicao& m);

// Envio pelo cartao: o JSON de uma linha do CSV. horaRecalculada substitui o timestamp vazio
// (com hora_valida true) de uma linha deste boot gravada sem hora; nullptr mantem a linha como
// esta. false se o valor gravado nao for numero nem NaN/infinito ou se o payload nao couber.
bool jsonDaLinha(char* destino, size_t tamanho, const char* sensorId, const LinhaCsv& l,
                 const char* horaRecalculada);

// Item de "linhas" do lote, com as mesmas regras de jsonDaLinha. Devolve os bytes escritos,
// 0 se nao couber e -1 se a linha estiver corrompida.
int itemLoteDaLinha(char* destino, size_t tamanho, const LinhaCsv& l, const char* horaRecalculada);

// Inicio do lote, ate o '[' de "linhas". Devolve os bytes escritos, ou 0 se nao couber.
int cabecalhoLote(char* destino, size_t tamanho, const char* sensorId);
