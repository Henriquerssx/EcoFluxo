#pragma once
#include <stdint.h>
#include "sensor.h"

// Regras do sensor de vazamento (modulo de nivel de agua e chuva, saida analogica), sem
// Arduino.h (testes/testes_sensores.cpp): seco ou molhado com histerese, falhas do sinal e tela
// do LCD. A leitura do ADC fica em sensor_vazamento.cpp.
class CalculoVazamento {
 public:
  // Limiar de "gota consideravel": uma gota que liga duas trilhas da placa faz o sinal subir.
  // Fonte dos valores: teste na bancada pela equipe (placa seca x uma gota sobre as trilhas).
  // A histerese evita alternar entre SECO e MOLHADO com o sinal perto do limiar.
  static constexpr uint16_t LIMIAR_MOLHADO_MV = 500;   // a partir daqui: molhado
  static constexpr uint16_t LIMIAR_SECO_MV = 300;      // abaixo daqui: volta a seco

  // Falhas do proprio sensor. VALORES PROVISORIOS: medir na bancada o sinal com o sensor solto
  // (pino flutuando: GPIO 34 nao tem pull interno), em curto e com a placa toda molhada.
  // Diferenca entre a maior e a menor leitura do periodo acima disto: sinal instavel, tipico de
  // pino flutuando (sensor ou fio solto). Placa seca ou molhada da um sinal estavel.
  static constexpr uint16_t VARIACAO_MAX_MV = 300;
  // Sinal acima disto: acima do que o modulo entrega em 3,3 V (sinal em curto com a alimentacao).
  // Deve ficar acima do maior sinal medido com a placa toda molhada.
  static constexpr uint16_t SINAL_MAX_MV = 3000;

  // Leituras do periodo: media, menor e maior (mV). adcOk false: o ADC nao ficou livre no prazo,
  // e os valores sao ignorados.
  void captura(bool adcOk, uint16_t mediaMv, uint16_t minMv, uint16_t maxMv, bool janelaAtrasada);
  void fecha(Leitura& r) const;
  // Falha 0: ADC indisponivel, sinal instavel ou acima do maximo.
  bool falhaAtiva(uint8_t i) const { return i == 0 && falhaSensor; }
  bool falhaDoSensor() const { return falhaSensor; }
  bool molhado() const { return molhado_; }
  uint16_t sinalMv() const { return sinal; }

 private:
  // Capturado no fim de cada janela e usado em fecha().
  uint16_t sinal = 0;
  bool molhado_ = false;
  bool falhaSensor = false;
  bool falhaPeriodo = false;
};
