"""Gera o posicionamento da placa-base (placa-base.kicad_pcb), sem trilhas.

Uso (precisa do Python do KiCad, que traz o modulo pcbnew):
    & "$env:LOCALAPPDATA\\Programs\\KiCad\\10.0\\bin\\python.exe" gerar_layout.py

Usa a mesma lista de conectores e redes do gerar_esquematico.py, entao placa e esquematico
ficam sempre coerentes. Tambem grava contexto/pcb/placa-base-posicoes.json (pads e redes), usado
pelo gerar_previa.py para a imagem de conferencia.

Medidas do ESP32-DevKitC (WROOM-32U) informadas pela equipe: 38 pinos, passo de 2,54 mm,
25,40 mm entre as fileiras (centro a centro), 27,94 mm de largura total.
"""
import json
import os

import pcbnew

from gerar_esquematico import CONECTORES, KICAD, NOME, PASTA

FP_DIR = os.path.join(KICAD, "footprints")
PASTA_PREVIA = os.path.join(PASTA, "..", "..", "..", "..", "contexto", "pcb")
MM = pcbnew.FromMM

# Contorno da placa (mm). Maximo informado pela equipe: 120 x 80 mm; a meta e a menor possivel.
LARGURA, ALTURA = 100.0, 80.0

# ESP32: as fileiras ficam na vertical, pino 1 (3V3 / GND) em cima e o USB para a borda de baixo.
ESP_X_ESQ = 37.30
ESP_X_DIR = ESP_X_ESQ + 25.40
ESP_Y_PINO1 = 22.0


def y_esp(pino):
    return ESP_Y_PINO1 + (pino - 1) * 2.54


# Posicao do pino 1 de cada conector (mm) e rotacao em graus.
# Soquetes 1xN: pinos descem a partir do pino 1 com rotacao 0; com 180, sobem.
# Com rotacao 90, os pinos do soquete seguem para a direita.
# Ideia do posicionamento (face unica, as trilhas nao podem se cruzar):
# - Os sinais do lado esquerdo do ESP32 (energia, vazamento, agua) saem para a esquerda, para
#   conectores na borda esquerda, na mesma ordem dos pinos do ESP32.
# - Os sinais da interface (botao e LEDs do lado esquerdo, LCD e LED branco do lado direito) entram
#   no espaco embaixo do ESP32, entre as fileiras, sobem e saem por cima para o J5, na borda de cima.
# - Os sinais do lado direito (microSD, ambiente, ultrassom) saem para a direita, na mesma ordem.
# - O RX do ultrassom (lado esquerdo) contorna o ESP32 por baixo ate o J7, na borda direita.
POSICOES = {
    "J1": (ESP_X_ESQ, ESP_Y_PINO1, 0),
    "J2": (ESP_X_DIR, ESP_Y_PINO1, 0),
    "J5": (37.5, 9.0, 90),            # interface, borda de cima, acima do ESP32
    "J6": (6.0, 15.0, 0),            # energia, borda esquerda em cima
    "J9": (6.0, 32.0, 0),            # vazamento, borda esquerda
    "J10": (6.0, 46.0, 0),           # agua por pulso, borda esquerda
    "J4": (12.0, 74.0, 90),           # buzzer, canto de baixo a esquerda
    "J3": (94.0, y_esp(10) - 2.0, 180),  # microSD, borda direita (GND em cima, CS embaixo)
    "J8": (94.0, y_esp(11) + 2.0, 0),  # ambiente I2C, borda direita
    "J7": (94.0, y_esp(16) + 3.0, 0),  # ultrassom, borda direita embaixo
}

# Jumpers de fio: posicao (mm) de cada um dos dois furos. O fio passa por cima da placa, do lado dos
# componentes; cada furo fica em area livre perto da trilha que ele completa.
JUMPERS = {
    "JP1": ((30.0, 13.0), (86.0, 60.0)),   # 3V3 do topo esquerdo ate J8/J7 (lado direito)
    "JP2": ((67.0, 27.0), (88.0, 37.8)),   # MOSI: do ESP32 ate o pino 3 do microSD
    "JP3": ((11.0, 17.5), (11.0, 34.5)),   # 3V3: do J6 ate o J9
    "JP4": ((60.0, 4.5), (88.0, 27.0)),    # 5V: do topo ate o microSD
    "JP5": ((25.0, 47.5), (6.0, 56.0)),    # pulso da agua: do ESP32 ate o J10
}
PAD_JUMPER, FURO_JUMPER = 1.8, 0.8


def cria_jumper(placa, ref, descr):
    """Footprint de jumper de fio: dois pads redondos com furo e uma linha na serigrafia."""
    (xa, ya), (xb, yb) = JUMPERS[ref]
    fp = pcbnew.FOOTPRINT(placa)
    fp.SetFPID(pcbnew.LIB_ID("placa-base", "Jumper_fio"))
    fp.SetPosition(pcbnew.VECTOR2I(MM(xa), MM(ya)))
    for numero, (x, y) in enumerate(((xa, ya), (xb, yb)), start=1):
        pad = pcbnew.PAD(fp)
        pad.SetNumber(str(numero))
        pad.SetAttribute(pcbnew.PAD_ATTRIB_PTH)
        pad.SetShape(pcbnew.PAD_SHAPE_CIRCLE)
        pad.SetSize(pcbnew.VECTOR2I(MM(PAD_JUMPER), MM(PAD_JUMPER)))
        pad.SetDrillSize(pcbnew.VECTOR2I(MM(FURO_JUMPER), MM(FURO_JUMPER)))
        pad.SetLayerSet(pcbnew.PAD.PTHMask())
        pad.SetPosition(pcbnew.VECTOR2I(MM(x), MM(y)))
        fp.Add(pad)
    linha = pcbnew.PCB_SHAPE(fp)
    linha.SetShape(pcbnew.SHAPE_T_SEGMENT)
    linha.SetLayer(pcbnew.F_SilkS)
    linha.SetWidth(MM(0.15))
    linha.SetStart(pcbnew.VECTOR2I(MM(xa), MM(ya)))
    linha.SetEnd(pcbnew.VECTOR2I(MM(xb), MM(yb)))
    fp.Add(linha)
    return fp


def carrega_footprint(nome_completo):
    lib, nome = nome_completo.split(":")
    fp = pcbnew.FootprintLoad(os.path.join(FP_DIR, lib + ".pretty"), nome)
    if fp is None:
        raise RuntimeError("footprint nao encontrado: " + nome_completo)
    return fp


def main():
    placa = pcbnew.BOARD()

    redes = {}
    for _, _, _, _, lista in CONECTORES:
        for rede in lista:
            if rede and rede not in redes:
                net = pcbnew.NETINFO_ITEM(placa, rede)
                placa.Add(net)
                redes[rede] = net

    # Contorno
    cantos = [(0, 0), (LARGURA, 0), (LARGURA, ALTURA), (0, ALTURA)]
    for i in range(4):
        seg = pcbnew.PCB_SHAPE(placa)
        seg.SetShape(pcbnew.SHAPE_T_SEGMENT)
        seg.SetLayer(pcbnew.Edge_Cuts)
        seg.SetWidth(MM(0.1))
        (x1, y1), (x2, y2) = cantos[i], cantos[(i + 1) % 4]
        seg.SetStart(pcbnew.VECTOR2I(MM(x1), MM(y1)))
        seg.SetEnd(pcbnew.VECTOR2I(MM(x2), MM(y2)))
        placa.Add(seg)

    saida = {"placa": [LARGURA, ALTURA], "componentes": []}
    for ref, descr, fp_modelo, _, lista in CONECTORES:
        n = len(lista)
        if ref in JUMPERS:
            fp = cria_jumper(placa, ref, descr)
        else:
            fp = carrega_footprint(fp_modelo.format(n=n))
            x, y, rot = POSICOES[ref]
            fp.SetPosition(pcbnew.VECTOR2I(MM(x), MM(y)))
            fp.SetOrientationDegrees(rot)
        fp.SetReference(ref)
        fp.SetValue(descr)
        placa.Add(fp)
        pads = []
        for pad in fp.Pads():
            numero = int(pad.GetNumber())
            rede = lista[numero - 1]
            if rede:
                pad.SetNet(redes[rede])
            pos = pad.GetPosition()
            pads.append([numero, pcbnew.ToMM(pos.x), pcbnew.ToMM(pos.y), rede])
        caixa = fp.GetCourtyard(pcbnew.F_CrtYd).BBox() if fp.GetCourtyard(pcbnew.F_CrtYd).OutlineCount() else fp.GetBoundingBox()
        saida["componentes"].append({
            "ref": ref, "descr": descr, "pads": pads,
            "caixa": [pcbnew.ToMM(caixa.GetX()), pcbnew.ToMM(caixa.GetY()),
                      pcbnew.ToMM(caixa.GetWidth()), pcbnew.ToMM(caixa.GetHeight())],
        })

    # Contorno do DevKitC na serigrafia: 27,94 mm de largura, centrado nas fileiras.
    # O comprimento total nao foi medido: o retangulo cobre so a regiao dos pinos (+2 mm).
    meio = (ESP_X_ESQ + ESP_X_DIR) / 2
    x0, x1 = meio - 27.94 / 2, meio + 27.94 / 2
    y0, y1 = ESP_Y_PINO1 - 2.0, ESP_Y_PINO1 + 18 * 2.54 + 2.0
    saida["esp"] = [x0, y0, x1 - x0, y1 - y0]
    ret = pcbnew.PCB_SHAPE(placa)
    ret.SetShape(pcbnew.SHAPE_T_RECT)
    ret.SetLayer(pcbnew.F_SilkS)
    ret.SetWidth(MM(0.15))
    ret.SetStart(pcbnew.VECTOR2I(MM(x0), MM(y0)))
    ret.SetEnd(pcbnew.VECTOR2I(MM(x1), MM(y1)))
    placa.Add(ret)

    placa.Save(os.path.join(PASTA, NOME + ".kicad_pcb"))
    # Dados para a imagem de conferencia (gerar_previa.py), guardada em contexto/pcb.
    os.makedirs(PASTA_PREVIA, exist_ok=True)
    with open(os.path.join(PASTA_PREVIA, "placa-base-posicoes.json"), "w", encoding="utf-8") as f:
        json.dump(saida, f, indent=1)


if __name__ == "__main__":
    main()
