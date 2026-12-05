#pragma once
#include <stdint.h>
#include <Wire.h>

// Segundo barramento I2C do ESP32 (Wire1, PINO_SDA_WIRE1 e PINO_SCL_WIRE1 em config.h), so em
// 3,3 V, compartilhado pelos sensores I2C do perfil (ambiente, presenca e vibracao). Fica
// separado do barramento do LCD (Wire), cujo adaptador tem pull-ups para 5 V.
//
// Os sensores de presenca e de vibracao leem o barramento em tarefas proprias e o sensor
// ambiente le no loop().
// A trava interna da biblioteca Wire protege so cada transacao: o byte recebido fica num buffer
// que outra tarefa pode sobrescrever antes do read(). Por isso todo acesso ao Wire1 (incluindo
// as chamadas das bibliotecas dos sensores) fica entre travaWire1() e liberaWire1().

void iniciaWire1();                    // no setup(), antes dos sensores
bool travaWire1(uint32_t esperaMs);    // false: o barramento nao ficou livre no prazo
void liberaWire1();

// Cada sensor do Wire1 chama ao concluir uma transacao com sucesso.
void wire1Respondeu();
// Chamar do loop() a cada periodo, depois das capturas. Se nenhum sensor do Wire1 respondeu
// por PERIODOS_RECUPERA_I2C periodos seguidos, tenta liberar o barramento (recuperaI2C).
void verificaWire1();

// Recuperacao de barramento I2C preso: um escravo interrompido no meio de uma leitura pode
// segurar o SDA em nivel baixo, e nenhuma transacao passa. A funcao encerra o driver, gera ate
// 9 pulsos de clock no SCL ate o escravo soltar o SDA, gera um STOP e inicia o driver de novo.
// Nao reinicia o ESP32: o escravo nao e desligado no reinicio, entao reiniciar nao solta o SDA,
// e com os sensores apenas desconectados o reinicio entraria em ciclo.
enum ResultadoI2C : uint8_t {
  I2C_LIVRE,        // o SDA ja estava livre (sensores sem resposta por outro motivo)
  I2C_LIBERADO,     // o SDA estava preso e foi liberado
  I2C_PRESO,        // o SDA continua preso (problema de hardware: fio, sensor ou curto)
};
ResultadoI2C recuperaI2C(TwoWire& w, uint8_t sda, uint8_t scl);
const char* textoResultadoI2C(ResultadoI2C r);

// Periodos seguidos sem resposta antes de tentar recuperar (Wire1 e LCD). VALOR PROVISORIO.
const uint8_t PERIODOS_RECUPERA_I2C = 3;
