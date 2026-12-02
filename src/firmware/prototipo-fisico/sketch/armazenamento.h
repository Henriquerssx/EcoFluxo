#pragma once
#include <Arduino.h>
#include "ciclo.h"
#include "sensores.h"

extern const char STATUS_NORMAL[];
extern const char STATUS_FALHA[];

extern bool sdOk;                   // cartao pronto para gravar
extern bool gravacaoIncompleta;     // o cartao aceitou a escrita so em parte
extern uint32_t amostraBase;        // ultimo numero de amostra restaurado do cartao

// Tenta iniciar o cartao SD e restaura a contagem uma unica vez, entregando a cada sensor
// o seu estado (Sensor::restaura). Retorna true se funcionou.
bool iniciaSD();

// Grava o ciclo com uma unica abertura do arquivo. leituras[i] pertence a SENSORES[i].
void gravaCiclo(const Ciclo& c, const Leitura* leituras);

// boot_id do CSV (0 enquanto o cartao nao foi lido), repetido na telemetria MQTT.
uint32_t bootAtual();

// ---------- Leitura das linhas para o envio (envio.cpp) ----------

// Maior linha do CSV, com o '\n' (o buffer de leitura precisa de TAM_LINHA_CSV + 1).
const size_t TAM_LINHA_CSV = 160;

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

enum ResultadoLinha : uint8_t {
  LINHA_OK,         // linha completa e valida
  LINHA_INVALIDA,   // linha completa, mas corrompida ou de outro sensor: pular
  LINHA_FIM,        // nao ha linha completa a partir do offset (fim do arquivo ou linha em escrita)
  LINHA_ERRO        // cartao indisponivel ou erro de leitura: tentar depois
};

// Le a linha do arquivo do sensor que comeca em offset. buf deve ter TAM_LINHA_CSV + 1 bytes.
// Em LINHA_OK e LINHA_INVALIDA, *prox recebe o offset da linha seguinte. O arquivo fica aberto
// para a proxima leitura (fechaLeitura() o fecha).
ResultadoLinha leLinhaSensor(uint8_t sensor, uint32_t offset, char* buf, LinhaCsv& l,
                             uint32_t* prox);

// Fecha o arquivo aberto por leLinhaSensor. gravaCiclo() chama antes de gravar.
void fechaLeitura();

// Tamanho atual do CSV do sensor, em bytes (mantido na RAM, sem abrir o arquivo).
uint32_t tamanhoArquivoSensor(uint8_t sensor);

// true se o offset e inicio de linha no CSV do sensor (0, ou o byte anterior e '\n') e nao
// passa do fim do arquivo. Usado para conferir um cursor guardado antes de reaproveita-lo.
bool inicioDeLinha(uint8_t sensor, uint32_t offset);

// Estado do cartao para o aviso da plataforma ({base}/evento/sd, telemetria.h). Os motivos de
// falha sao, nesta ordem de prioridade: modo degradado, cartao nao montado (ausente ou erro ao
// abrir/criar arquivo) e gravacao incompleta.
enum EstadoSd : uint8_t { SD_ESTADO_OK, SD_AUSENTE, SD_ABRIR, SD_INCOMPLETO, SD_DEGRADADO };
EstadoSd estadoCartao();

// Conta as montagens do cartao (muda quando o cartao volta depois de uma falha).
uint32_t montagensSD();

// Offset da primeira linha do CSV do sensor com amostra >= alvo (busca binaria; linhas invalidas
// sao puladas e o cabecalho e ignorado). Sem essa linha, devolve o fim do arquivo.
uint32_t buscaAmostra(uint8_t sensor, uint32_t alvo);

// ---------- Numeracao (amostra e boot_id) ----------
// NUM_CARTAO      restaurada do fim dos CSVs (caso normal).
// NUM_PENDENTE    cartao nao lido desde o boot e sem resposta da sincronizacao: nada e publicado
//                 pela RAM, porque o boot_id 0 colidiria no banco com o de outro boot sem cartao.
// NUM_PLATAFORMA  cartao nao lido: boot_id = maior boot_id da plataforma + 1 e amostra a partir da
//                 maior amostra da plataforma. Se o cartao entrar depois, vale a maior das duas.
// NUM_PROVISORIA  cartao sem nenhuma linha valida (vazio ou trocado): grava em /prov_{nome}.csv
//                 com numeracao local e nada e enviado. Com a resposta da sincronizacao, o
//                 provisorio e copiado para o CSV definitivo ja renumerado e apagado.
enum Numeracao : uint8_t { NUM_PENDENTE, NUM_CARTAO, NUM_PLATAFORMA, NUM_PROVISORIA };
Numeracao numeracao();
bool numeracaoDefinida();   // NUM_CARTAO ou NUM_PLATAFORMA

// Guarda na memoria RTC a amostra do ciclo e o boot_id atual (com numeracao definida). O boot
// seguinte a um watchdog ou panic continua acima dela, mesmo que o cartao nao tenha as ultimas linhas.
void guardaNumeracao(uint32_t amostra);

// Resposta da sincronizacao: base = maior "ultima" entre os sensores, bootPlataforma = boot_id
// da resposta. Em NUM_PENDENTE define a numeracao; em NUM_PROVISORIA inicia a copia.
void aplicaNumeracao(uint32_t base, uint32_t bootPlataforma);

bool copiaProvisoriaAtiva();
// No loop() (envio.cpp): copia ate maxLinhas linhas do provisorio por chamada. Ao terminar, apaga
// os provisorios, passa a gravar no definitivo e conta uma nova montagem (montagensSD()).
void atualizaCopiaProvisoria(uint8_t maxLinhas);
