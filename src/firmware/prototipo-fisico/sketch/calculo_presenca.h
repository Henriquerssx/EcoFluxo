#pragma once
#include <stdint.h>
#include "sensor.h"

// Regras do sensor de distancia VL53L0X, sem Arduino.h (testes/testes_sensores.cpp): deteccao de
// passagens pelo feixe, falhas da janela e tela do LCD. O acesso ao I2C e a tarefa ficam em
// sensor_presenca.cpp.

// Detecta as passagens a cada distancia lida (usado pela tarefa do sensor). Uma passagem e
// contada quando algo fica mais perto que LIMIAR_MM por AMOSTRAS_CONFIRMA leituras seguidas. A
// proxima so e contada depois que o feixe fica livre (acima de LIMIAR_MM + HISTERESE_MM, ou nada
// no alcance) por AMOSTRAS_CONFIRMA leituras. Uma pessoa parada no feixe conta uma vez; pessoas
// muito juntas podem contar como uma.
class DetectorPassagem {
 public:
  // VALORES PROVISORIOS: ajustar na bancada conforme a largura da passagem (distancia ate a
  // parede ou o batente oposto). O LCD mostra a distancia lida para ajudar na calibracao.
  static constexpr uint16_t LIMIAR_MM = 1000;      // mais perto que isso: algo no feixe
  static constexpr uint16_t HISTERESE_MM = 100;    // evita contar duas vezes perto do limiar
  static constexpr uint8_t AMOSTRAS_CONFIRMA = 2;  // leituras seguidas para confirmar ocupado ou livre
  // O chip devolve cerca de 8190 mm quando nao ha nada no alcance.
  static constexpr uint16_t SEM_ALVO_MM = 8000;

  // Distancia valida lida; true se uma passagem foi contada (na chegada ao feixe).
  bool distancia(uint16_t mm);
  // Sensor reconectado: volta ao feixe livre.
  void reinicia() {
    ocupado = false;
    seguidas = 0;
  }

 private:
  bool ocupado = false;
  uint8_t seguidas = 0;   // leituras seguidas que contrariam o estado atual
};

// Acumulado de uma janela pela tarefa (sensor_presenca.cpp le e zera em captura()).
struct JanelaPresenca {
  uint16_t passagens = 0;
  uint16_t leituras = 0;   // leituras validas na janela
  bool erro = false;       // algum erro de leitura na janela
};

class CalculoPresenca {
 public:
  // conectado: sensor iniciado e respondendo; ultimaMm: ultima distancia valida (diagnostico).
  void captura(const JanelaPresenca& j, bool conectado, uint16_t ultimaMm, bool janelaAtrasada);
  void fecha(Leitura& r) const;
  // Falha 0: sem resposta, erro de leitura ou nenhuma leitura na janela.
  bool falhaAtiva(uint8_t i) const { return i == 0 && falhaSensor; }
  bool falhaDoSensor() const { return falhaSensor; }

 private:
  // Capturado no fim de cada janela e usado em fecha().
  uint16_t passagens = 0;
  uint16_t distanciaMm = 0;
  bool falhaSensor = false;
  bool falhaPeriodo = false;
};
