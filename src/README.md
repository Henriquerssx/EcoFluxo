# Código-fonte

Código do projeto EcoFluxo, organizado por camada e, dentro de cada camada, por versão do protótipo. Cada versão corresponde a uma seção da [documentação](../document/documentacao.md).

```
src/
└── firmware/
    ├── prototipo-wokwi/     # Sprint 1 · seção 3.4.1 · simulação no Wokwi
    │   ├── sketch.ino
    │   ├── diagram.json
    │   └── libraries.txt
    └── prototipo-fisico/    # Sprint 2 em diante · seções 3.4.2 a 3.4.5 · ESP32 em bancada
```

## firmware/prototipo-wokwi

Protótipo inicial no simulador Wokwi: um ESP32 DevKit monitora um equipamento de ar-condicionado (HVAC-01) e um hidrômetro (AGUA-01), com botões no lugar dos sensores, LEDs de estado e um display LCD 16x2.

| Arquivo | Conteúdo |
|---|---|
| `sketch.ino` | Firmware do ESP32 (classes `Botao`, `Led`, `MonitorHVAC` e `MedidorAgua`) |
| `diagram.json` | Circuito montado no Wokwi (componentes e ligações) |
| `libraries.txt` | Bibliotecas que o Wokwi instala ao abrir o projeto (`LiquidCrystal I2C`) |

Para executar, abra o projeto em https://wokwi.com/projects/478420812394755073 ou crie um projeto ESP32 no Wokwi e substitua os três arquivos pelos desta pasta.

## firmware/prototipo-fisico

Firmware do protótipo de bancada com os sensores reais do BOM (seção 3.1.7). Será preenchido a partir da sprint 2.

## Próximas camadas

Quando o projeto tiver backend e frontend (sprints 3 a 5), cada um ganha a sua pasta ao lado de `firmware/`, por exemplo `src/backend/` e `src/frontend/`.
