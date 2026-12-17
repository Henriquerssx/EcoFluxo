#pragma once
#include <stdint.h>
#include <stdio.h>

// Contrato entre o esqueleto (sketch, armazenamento, saidas) e cada sensor.
// O esqueleto nao conhece nenhum sensor: so percorre a lista SENSORES (sensores.h).
// Para incluir um sensor novo, basta criar sensor_xxx.* com uma constante Sensor
// e acrescentar uma linha em sensores.cpp.

const uint8_t MAX_MEDICOES = 5;        // medicoes (linhas do CSV) por sensor e periodo
const uint8_t MAX_FALHAS_SENSOR = 4;   // tipos de falha de medicao por sensor
const uint8_t TAM_TEXTO_LCD = 24;
const uint8_t MAX_TELAS_SENSOR = 4;    // telas do LCD por sensor (o botao alterna entre elas)

// Padrao das telas (SP05, ocorrencia de usabilidade da tarefa de trocar a tela):
//   - linha 1: o nome da grandeza por extenso ou com abreviacao clara (Potencia, Temp., Vazao),
//     sem codigo de uma letra ("P:", "T:", "V:"); o display nao tem acentos;
//   - linha 2: o valor com a unidade separada por espaco (156.2 W, 24.3 C, 1.25 L/min) ou o
//     estado por extenso (SEM LEITURA, FALHA TENSAO). Com o cartao falhando, a linha 2 alterna
//     com "Cartao SD: ERRO" (saidas.cpp), no lugar do antigo aviso "SD!" no fim da linha;
//   - nenhuma linha passa de COLUNAS_LCD: guardaTelas avisa na serial se alguma passar.
// As abreviacoes que continuam (DC, Pico, Sinal, X/Y/Z, g) estao na legenda da etiqueta da bancada
// (assets/manual/etiqueta-legenda-display.svg).
const uint8_t COLUNAS_LCD = 16;
// Simbolo de grau na tabela de caracteres do controlador do display (HD44780, ROM A00).
#define GRAU_LCD "\xDF"

// Contador "n/N" das telas de sensores com mais de uma tela. O texto ocupa as colunas
// anteriores ao contador (completado com espacos ou cortado), e o contador fica sempre visivel
// nas colunas 13 a 16 (na linha 1 ou na linha 2, conforme a tela).
const uint8_t LARGURA_CONTADOR_L1 = 12;   // 16 colunas - " n/N"
const uint8_t LARGURA_CONTADOR_L2 = 12;   // a linha 2 nao reserva mais espaco para o "SD!"

// destino e texto devem ser buffers diferentes.
inline void textoComContador(char* destino, const char* texto, uint8_t largura,
                             uint8_t n, uint8_t total) {
  snprintf(destino, TAM_TEXTO_LCD, "%-*.*s %u/%u", largura, largura, texto, n, total);
}

// Uma linha do CSV: tipo_medicao, valor, unidade e a coluna "pulsos".
struct Medicao {
  const char* tipo;
  const char* unidade;
  float valor;
  uint8_t casas;        // casas decimais ao gravar
  uint32_t pulsos;      // contagem que origina o valor (0 se o sensor nao usa)
};

// Resultado de um periodo de um sensor.
struct Leitura {
  Medicao med[MAX_MEDICOES];
  uint8_t n;                          // quantas medicoes foram preenchidas
  bool falha;                         // STATUS_SENSOR_FAULT (gravada, fora do total, RN08)
  uint8_t nTelas;                     // quantas telas do LCD foram preenchidas (1 a MAX_TELAS_SENSOR)
  char tela[MAX_TELAS_SENSOR][2][TAM_TEXTO_LCD];   // linhas 1 e 2 de cada tela (ate COLUNAS_LCD cada)
};

struct Sensor {
  const char* id;                     // sensor_id no CSV
  const char* nome;                   // nome curto do sensor na serial (ex.: "ambiente")
  const char* arquivo;                // CSV do sensor no cartao (ex.: "/telemetria_agua.csv")
  // Tipo da medicao usada para restaurar o estado apos reinicio. Deve ser a ultima
  // medicao do sensor em cada periodo, e a sua coluna "pulsos" carrega o estado.
  const char* tipoRestauro;

  uint8_t nFalhas;                    // tipos de falha de medicao (ate MAX_FALHAS_SENSOR)
  const uint8_t* mascaraFalha;        // combinacao de LEDs de cada falha (bits LED_* de saidas.h, sem LED_B)

  void (*inicia)();                   // pinos, interrupcoes, perifericos do sensor
  // Fim da janela: le e zera o que o sensor acumulou. Roda antes do cartao ser consultado,
  // para que o tempo gasto no cartao nao altere a contagem deste periodo.
  void (*captura)(uint32_t decorridoMs, bool janelaAtrasada);
  // Monta as medicoes e as telas do LCD a partir do que foi capturado.
  void (*fecha)(Leitura& r);
  // Recebe a coluna "pulsos" da ultima linha tipoRestauro. nullptr: o sensor nao tem total
  // acumulado (a medicao e refeita a cada periodo); a linha tipoRestauro continua restaurando
  // a amostra e o boot_id.
  void (*restaura)(uint32_t pulsos);
  bool (*falhaAtiva)(uint8_t i);      // a falha i (0 a nFalhas-1) esta ativa?
};
