#include "sensores.h"

#if USA_AGUA
#include "sensor_agua.h"
#endif
#if USA_ENERGIA
#include "sensor_energia.h"
#endif
#if USA_VAZAMENTO
#include "sensor_vazamento.h"
#endif
#if USA_AMBIENTE
#include "sensor_ambiente.h"
#endif
#if USA_PRESENCA
#include "sensor_presenca.h"
#endif
#if USA_VIBRACAO
#include "sensor_vibracao.h"
#endif
#if USA_ULTRASSOM
#include "sensor_ultrassom.h"
#endif

// Uma instancia por sensor do perfil, com os pinos e enderecos padrao de cada classe. Cada
// instancia guarda o proprio estado: um segundo medidor do mesmo tipo seria outra instancia,
// com os seus pinos.
#if USA_AGUA
static SensorAgua agua;
#endif
#if USA_ENERGIA
static SensorEnergia energia;
#endif
#if USA_VAZAMENTO
static SensorVazamento vazamento;
#endif
#if USA_AMBIENTE
static SensorAmbiente ambiente;
#endif
#if USA_PRESENCA
static SensorPresenca presenca;
#endif
#if USA_VIBRACAO
static SensorVibracao vibracao;
#endif
#if USA_ULTRASSOM
static SensorUltrassom ultrassom;
#endif

// A ordem desta lista e a ordem das telas do LCD.
Sensor* const SENSORES[NUM_SENSORES] = {
#if USA_AGUA
  &agua,
#endif
#if USA_ENERGIA
  &energia,
#endif
#if USA_VAZAMENTO
  &vazamento,
#endif
#if USA_AMBIENTE
  &ambiente,
#endif
#if USA_PRESENCA
  &presenca,
#endif
#if USA_VIBRACAO
  &vibracao,
#endif
// Por ultimo: as leituras Modbus ocupam o loop() por ate ~0,4 s, e assim nao atrasam a captura
// dos sensores que medem a janela (agua, por exemplo).
#if USA_ULTRASSOM
  &ultrassom,
#endif
};

// Ao implementar um destes sensores, apagar aqui as linhas das medicoes que ele passa a
// mostrar nas proprias telas (Leitura::tela). Ate 16 caracteres por nome.
// O nullptr no fim marca o fim da lista e nao e uma tela: assim a lista pode ficar vazia
// (C++ nao aceita vetor de tamanho zero). Hoje nenhum sensor tem tela reservada.
const char* const TELAS_PENDENTES[] = {
  nullptr,
};
const uint8_t NUM_TELAS_PENDENTES = sizeof(TELAS_PENDENTES) / sizeof(TELAS_PENDENTES[0]) - 1;
