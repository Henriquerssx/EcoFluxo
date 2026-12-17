#pragma once
#include <stddef.h>
#include <stdint.h>

// Quadros Modbus RTU da funcao 03 (leitura de registradores), sem Arduino.h
// (testes/testes_sensores.cpp). O envio e a recepcao pela UART ficam em sensor_ultrassom.cpp.

enum ResultadoModbus : uint8_t {
  MB_OK,
  MB_SEM_RESPOSTA,   // nenhum byte no prazo: fiacao, A/B invertidos, TX/RX trocados, endereco ou baud
  MB_INCOMPLETA,     // resposta cortada: ruido ou prazo curto
  MB_CRC,            // CRC invalido: ruido, baud/paridade diferentes ou falta de GND comum
  MB_EXCECAO,        // o medidor recusou o pedido (ex.: endereco de registrador nao suportado)
  MB_QUADRO,         // resposta de outro endereco ou fora do formato
};

const uint8_t TAM_PEDIDO_MODBUS = 8;

// CRC16 do Modbus (polinomio 0xA001, inicio 0xFFFF).
uint16_t crc16Modbus(const uint8_t* dados, uint8_t n);

// Pedido de qtd registradores a partir de endereco (numero do registrador - 1), com o CRC.
void montaPedidoModbus(uint8_t escravo, uint16_t endereco, uint8_t qtd,
                       uint8_t pedido[TAM_PEDIDO_MODBUS]);

// Confere os n bytes recebidos em resposta a um pedido de qtd registradores e, em MB_OK, copia
// os registradores para destino. O quadro esperado tem 5 + 2 x qtd bytes.
ResultadoModbus interpretaRespostaModbus(const uint8_t* quadro, size_t n, uint8_t escravo,
                                         uint8_t qtd, uint16_t* destino);

// Texto do resultado para a serial.
const char* textoResultadoModbus(ResultadoModbus r);

// Valor REAL de 32 bits do TUF-2000M: palavra baixa primeiro (CDAB).
float regsParaFloat(uint16_t primeiro, uint16_t segundo);
