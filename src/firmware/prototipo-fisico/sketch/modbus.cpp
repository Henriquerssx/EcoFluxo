#include <string.h>
#include "modbus.h"

uint16_t crc16Modbus(const uint8_t* dados, uint8_t n) {
  uint16_t crc = 0xFFFF;
  for (uint8_t i = 0; i < n; i++) {
    crc ^= dados[i];
    for (uint8_t b = 0; b < 8; b++) crc = (crc & 1) ? (crc >> 1) ^ 0xA001 : crc >> 1;
  }
  return crc;
}

void montaPedidoModbus(uint8_t escravo, uint16_t endereco, uint8_t qtd,
                       uint8_t pedido[TAM_PEDIDO_MODBUS]) {
  pedido[0] = escravo;
  pedido[1] = 0x03;
  pedido[2] = (uint8_t)(endereco >> 8);
  pedido[3] = (uint8_t)endereco;
  pedido[4] = 0;
  pedido[5] = qtd;
  uint16_t crc = crc16Modbus(pedido, 6);
  pedido[6] = crc & 0xFF;   // CRC: byte baixo primeiro
  pedido[7] = crc >> 8;
}

ResultadoModbus interpretaRespostaModbus(const uint8_t* quadro, size_t n, uint8_t escravo,
                                         uint8_t qtd, uint16_t* destino) {
  const size_t esperado = 5 + 2 * (size_t)qtd;
  if (n == 0) return MB_SEM_RESPOSTA;
  if (quadro[0] != escravo) return MB_QUADRO;

  // Resposta de excecao: endereco, 0x83, codigo, CRC (5 bytes).
  if (n >= 5 && quadro[1] == 0x83) {
    return crc16Modbus(quadro, 3) == (uint16_t)(quadro[3] | (quadro[4] << 8)) ? MB_EXCECAO : MB_CRC;
  }
  if (n < esperado) return MB_INCOMPLETA;
  if (crc16Modbus(quadro, (uint8_t)(esperado - 2)) !=
      (uint16_t)(quadro[esperado - 2] | (quadro[esperado - 1] << 8))) {
    return MB_CRC;
  }
  if (quadro[1] != 0x03 || quadro[2] != 2 * qtd) return MB_QUADRO;

  for (uint8_t i = 0; i < qtd; i++) destino[i] = (quadro[3 + 2 * i] << 8) | quadro[4 + 2 * i];
  return MB_OK;
}

const char* textoResultadoModbus(ResultadoModbus r) {
  switch (r) {
    case MB_SEM_RESPOSTA: return "sem resposta (fiacao, A/B invertidos, TX/RX trocados, endereco M46 ou baud M62)";
    case MB_INCOMPLETA:   return "resposta incompleta (ruido ou prazo curto)";
    case MB_CRC:          return "CRC invalido (ruido, baud/paridade diferentes ou falta de GND comum)";
    case MB_EXCECAO:      return "excecao do medidor (registrador nao suportado)";
    case MB_QUADRO:       return "resposta de outro endereco ou fora do formato";
    default:              return "ok";
  }
}

float regsParaFloat(uint16_t primeiro, uint16_t segundo) {
  uint32_t bruto = ((uint32_t)segundo << 16) | primeiro;
  float f;
  memcpy(&f, &bruto, sizeof(f));
  return f;
}
