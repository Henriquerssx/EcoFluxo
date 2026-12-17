#!/bin/sh
# Gera a referencia do JSON de telemetria a partir do telemetria.cpp e do formato.cpp atuais
# (plano de correcao, E5). A versionada, testes/referencia/referencia_json.h, foi capturada antes
# da E5 e e a referencia do teste de host: nao sobrescrever sem decisao do grupo.
# Para conferir uma mudanca, gere num arquivo temporario e compare com a versionada (a unica
# diferenca aceita e a linha "Capturado com", se o g++ ou a glibc forem outros):
#   sh src/firmware/prototipo-fisico/testes/captura/capturar_json.sh /tmp/ref.h
#   diff src/firmware/prototipo-fisico/testes/referencia/referencia_json.h /tmp/ref.h
# Sem argumento, grava na versionada. Nao faz parte do rodar_testes.sh nem do CI.
# Requer g++ no PATH (ou a imagem gcc:14, a mesma do job firmware_tests).
set -eu

DIR=$(cd "$(dirname "$0")" && pwd)
SKETCH="$DIR/../../sketch"
DESTINO="${1:-$DIR/../referencia/referencia_json.h}"
SAIDA=$(mktemp -d)
trap 'rm -rf "$SAIDA"' EXIT

# O diretorio da captura vem antes do sketch: o Arduino.h de la e o substituto minimo.
g++ -std=c++17 -O1 -Wall -Wextra -Werror \
  -I"$DIR" -I"$SKETCH" \
  "$DIR/captura_json.cpp" -o "$SAIDA/captura_json"

mkdir -p "$(dirname "$DESTINO")"
"$SAIDA/captura_json" > "$SAIDA/referencia_json.h"

# A referencia precisa compilar com as mesmas opcoes dos testes.
printf '#include "referencia_json.h"\nint main() { return 0; }\n' > "$SAIDA/confere.cpp"
g++ -std=c++17 -Wall -Wextra -Werror -I"$SAIDA" "$SAIDA/confere.cpp" -o "$SAIDA/confere"

cp "$SAIDA/referencia_json.h" "$DESTINO"
echo "Referencia gravada em $DESTINO"
