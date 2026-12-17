# Manual interativo do EcoFluxo

Versão interativa do guia de montagem do [manual de instruções](../../manual-de-instrucoes.md). Conforme a página rola, a cena 3D monta o dispositivo passo a passo: a placa-base, os quatro módulos, o ESP32, os sensores e os cabos, pino 1 com pino 1. Depois da montagem, a página tem um simulador das telas do display (Tabela 6), um simulador dos LEDs (Tabela 7) e uma busca nos problemas da Seção 7.

## Como abrir

O manual é um arquivo só: `manual-interativo.html`. Dê dois cliques nele para abrir no navegador (Chrome, Edge, Firefox ou Safari). Não precisa de servidor nem de internet, porque o 3D, as fotos e as fontes estão dentro do arquivo. Dá para mandar o arquivo por e-mail ou mensagem.

No GitLab, o arquivo aparece como código. Para ver a página, baixe o arquivo e abra no computador. Os links da página (manual completo, documentação) apontam para o repositório no GitLab.

No painel web, o manual abre pelo menu do usuário (avatar no canto superior direito) → **Manual de instruções**. O painel serve a cópia `src/frontend/public/manual-interativo.html`.

## Como atualizar

O `manual-interativo.html` é gerado, assim como a cópia do painel em `src/frontend/public`; não edite nenhum dos dois à mão. Sempre que o manual, as placas ou os arquivos da pasta `fonte` mudarem, gere de novo a partir da raiz do repositório:

```bash
python3 document/outros/manual-interativo/gerar_manual.py
```

O script precisa do Pillow (`pip install pillow`), usado para reduzir as fotos.

| Arquivo | O que tem |
| :--- | :--- |
| `gerar_manual.py` | Lê as placas e o manual e junta tudo no `manual-interativo.html` |
| `fonte/pagina.html`, `fonte/estilo.css` | Estrutura e visual da página, com as cores e fontes da plataforma (`src/frontend/app/hydrovolt.css`) |
| `fonte/app.js` | Cena 3D, linha do tempo da rolagem e simuladores |
| `fonte/three.min.js.gz`, `fonte/*.woff2` | Three.js e fontes, embutidos no HTML |

O `gerar_manual.py` lê:

* os arquivos `.kicad_pcb` da placa-base e dos módulos (`src/hardware/pcb`): contorno, componentes, ilhas e trilhas de cobre de cada placa;
* o `document/manual-de-instrucoes.md`: cuidados e passos do guia de montagem, fotos das placas, Tabelas 3, 6 e 7 e Seção 7.

As placas de circuito impresso vêm dos arquivos de fabricação. O ESP32, os sensores, o display e o medidor `TUF-2000M` são modelos simplificados. O ritmo dos LEDs segue o firmware (`src/firmware/prototipo-fisico/sketch/saidas.cpp`).

## Licenças de terceiros

* Three.js r169 (`fonte/three.min.js.gz`), licença MIT. É o arquivo `build/three.module.min.js` convertido em script comum e comprimido.
* Fontes Sora e Instrument Sans (`fonte/*.woff2`), licença SIL Open Font License 1.1.
