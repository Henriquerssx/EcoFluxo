#!/bin/sh
# Compila e roda os testes unitarios do firmware no PC (Unity + g++), sem o ESP32.
# Uso, a partir de qualquer pasta:  sh src/firmware/prototipo-fisico/testes/rodar_testes.sh
# Requer gcc e g++ no PATH. Termina com codigo diferente de zero se algum teste falhar.
# Os executaveis vao para uma pasta temporaria, fora do repositorio.
set -eu

DIR=$(cd "$(dirname "$0")" && pwd)
SAIDA=$(mktemp -d)
trap 'rm -rf "$SAIDA"' EXIT

# Unity e C: compilada uma vez com gcc e ligada a cada teste.
gcc -std=c99 -O1 -c "$DIR/unity/unity.c" -I"$DIR/unity" -o "$SAIDA/unity.o"

FALHAS=0
TOTAL=0
for TESTE in "$DIR"/testes_*.cpp; do
  NOME=$(basename "$TESTE" .cpp)
  TOTAL=$((TOTAL + 1))
  echo "== $NOME"
  # So tipos de tamanho fixo no codigo testado: uint32_t se comporta igual no PC e no ESP32.
  g++ -std=c++17 -O1 -Wall -Wextra -Werror \
    -I"$DIR/../sketch" -I"$DIR/unity" \
    "$TESTE" "$SAIDA/unity.o" -o "$SAIDA/$NOME"
  if ! "$SAIDA/$NOME"; then
    FALHAS=$((FALHAS + 1))
  fi
done

if [ "$TOTAL" -eq 0 ]; then
  echo "Nenhum testes_*.cpp encontrado em $DIR"
  exit 1
fi
if [ "$FALHAS" -ne 0 ]; then
  echo "$FALHAS de $TOTAL arquivo(s) de teste com falha"
  exit 1
fi
echo "$TOTAL arquivo(s) de teste aprovados"
