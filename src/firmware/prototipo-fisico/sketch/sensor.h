#pragma once
#include <stdint.h>

// Contrato entre o esqueleto (sketch, armazenamento, saidas) e cada sensor.
// O esqueleto nao conhece nenhum sensor: so percorre a lista SENSORES (sensores.h).
// Para incluir um sensor novo, basta criar sensor_xxx.* com uma constante Sensor
// e acrescentar uma linha em sensores.cpp.

const uint8_t MAX_MEDICOES = 4;        // medicoes (linhas do CSV) por sensor e periodo
const uint8_t MAX_FALHAS_SENSOR = 4;   // tipos de falha de medicao por sensor
const uint8_t TAM_TEXTO_LCD = 24;
const uint8_t MAX_TELAS_SENSOR = 2;    // telas do LCD por sensor (o botao alterna entre elas)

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
  char tela[MAX_TELAS_SENSOR][2][TAM_TEXTO_LCD];   // linhas 1 e 2 de cada tela (sem o aviso "SD!")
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
  void (*restaura)(uint32_t pulsos);  // recebe a coluna "pulsos" da ultima linha tipoRestauro
  bool (*falhaAtiva)(uint8_t i);      // a falha i (0 a nFalhas-1) esta ativa?
};
