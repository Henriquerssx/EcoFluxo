#pragma once
#include <stdint.h>
#include <stdio.h>

// Contrato entre o esqueleto (sketch, armazenamento, saidas) e cada sensor: a classe abstrata
// Sensor. O esqueleto nao conhece nenhum sensor: so percorre a lista SENSORES (sensores.h).
// Cada sensor e uma classe derivada (sensor_xxx.h/.cpp) com o seu estado na propria instancia,
// e as instancias sao criadas em sensores.cpp. Para incluir um sensor novo, basta criar a classe
// e acrescentar uma instancia em sensores.cpp.
//
// Cada sensor fica em duas partes:
//   - sensor_xxx.*: o acesso ao hardware (pinos, interrupcao, I2C, ADC, Modbus, tarefa do
//     FreeRTOS) e os avisos na serial;
//   - calculo_xxx.*: as contas e as regras de falha, sem Arduino.h, testadas no PC
//     (testes/testes_sensores.cpp).
// As telas do LCD (Leitura::tela) e as combinacoes de LEDs das falhas (mascaraFalha) continuam
// declaradas por cada sensor, com os rotulos padronizados abaixo: o sensor so declara os textos
// e as mascaras, e quem escreve no LCD e acende os LEDs e saidas.cpp.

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

class Sensor {
 public:
  const char* const id;               // sensor_id no CSV
  const char* const nome;             // nome curto do sensor na serial (ex.: "ambiente")
  const char* const arquivo;          // CSV do sensor no cartao (ex.: "/telemetria_agua.csv")
  // Tipo da medicao usada para restaurar o estado apos reinicio. Deve ser a ultima
  // medicao do sensor em cada periodo, e a sua coluna "pulsos" carrega o estado.
  const char* const tipoRestauro;

  const uint8_t nFalhas;              // tipos de falha de medicao (ate MAX_FALHAS_SENSOR)
  const uint8_t* const mascaraFalha;  // combinacao de LEDs de cada falha (bits LED_* de saidas.h, sem LED_B)

  // Pinos, interrupcoes, perifericos e tarefa do sensor (no setup()).
  virtual void inicia() = 0;
  // Fim da janela: le e zera o que o sensor acumulou. Roda antes do cartao ser consultado,
  // para que o tempo gasto no cartao nao altere a contagem deste periodo.
  virtual void captura(uint32_t decorridoMs, bool janelaAtrasada) = 0;
  // Monta as medicoes e as telas do LCD a partir do que foi capturado.
  virtual void fecha(Leitura& r) const = 0;
  // Recebe a coluna "pulsos" da ultima linha tipoRestauro. O padrao nao faz nada: serve ao
  // sensor sem total acumulado (a medicao e refeita a cada periodo); a linha tipoRestauro
  // continua restaurando a amostra e o boot_id.
  virtual void restaura(uint32_t pulsos) { (void)pulsos; }
  virtual bool falhaAtiva(uint8_t i) const = 0;   // a falha i (0 a nFalhas-1) esta ativa?

 protected:
  constexpr Sensor(const char* id_, const char* nome_, const char* arquivo_,
                   const char* tipoRestauro_, uint8_t nFalhas_, const uint8_t* mascaraFalha_)
      : id(id_), nome(nome_), arquivo(arquivo_), tipoRestauro(tipoRestauro_),
        nFalhas(nFalhas_), mascaraFalha(mascaraFalha_) {}
  // As instancias sao globais (sensores.cpp) e nunca apagadas: sem destrutor virtual.
  ~Sensor() = default;
};
