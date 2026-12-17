# Testes Comportamentais de Segurança do Firmware (`RNF06` / Card `#275`)

Suíte local em C++17 que compila os cinco módulos reais do firmware (`rede.cpp`, `portal.cpp`, `comandos.cpp`, `saidas.cpp`, `envio.cpp`) contra *stubs* mínimos das APIs do ESP32/Arduino (`stubs/`) e o arquivo de modelo `../sketch/segredos.example.h`.

## Como executar

```sh
cd src/firmware/prototipo-fisico/tests
c++ -std=c++17 -Wall -Wextra -Werror -Wno-cpp \
  -I../sketch -I./stubs \
  ../sketch/rede.cpp \
  ../sketch/portal.cpp \
  ../sketch/comandos.cpp \
  ../sketch/saidas.cpp \
  ../sketch/envio.cpp \
  test_seguranca_firmware.cpp \
  -o /tmp/test_seguranca_firmware && /tmp/test_seguranca_firmware
```

A suíte também roda pelo `../testes/rodar_testes.sh`, junto com os testes unitários, e no job `firmware_tests` do CI (`.gitlab-ci.yml`).

> O parâmetro `-Wno-cpp` silencia apenas o `#warning` proposital de `rede.cpp` quando compilado sem `segredos.h` local (usando `segredos.example.h`).

## Cobertura
- Configuração TLS CA (`MQTT_CA_CERT`), fluxo `SUBACK` (`online` após 3/3, `sem_comando` em `0x80` ou timeout `PRAZO_SUBACK_MS` via `esp_mqtt_client_enqueue` não bloqueante e distinção `FALHA_BROKER` vs. `FALHA_ASSINATURA` no portal).
- Isolamento estrito por tópico (`ORIGEM_LED` vs. `ORIGEM_BUZZER`), bloqueio de comandos retidos transitórios, janela temporal `TTL_COMANDO_TRANSITORIO_S` (`ts`), deduplicação em buffer circular de `bipe` e `alerta_id` Crítico (sem interromper bipe legítimo em curso) e desligamento automático do buzzer em 5 s mesmo offline (`wifi=OFF, mqtt=OFF`).
- Rejeição de payloads `> 128 B` e fragmentados antes da fila de 4 posições (sem expulsar comandos válidos nem duplicar contagem), auditoria em `{base}/evento/comando` e validação de `{base}/sync/resposta` (rejeição de retidas, nonce `pedido` e janela).
- Hardening HTTP do portal Wi-Fi (`AP-only`, `Host` obrigatório em `GET` e `POST` contra DNS rebinding, `Origin`/`Referer`, token de 128 bits em tempo constante rotacionado após salvar, `HTTP 405` em `GET` de rotas mutáveis, cabeçalhos defensivos e gravação atômica NVS v2).
