"""Junta as placas dos modulos ja roteadas num unico painel, para a CNC fresar tudo de uma vez.

Uso (Python do KiCad): python gerar_painel.py
Le src/hardware/pcb/modulos/<nome>/modulo-<nome>.kicad_pcb, copia cada placa deslocada para a sua posicao
no painel, sem mudar trilhas, e gera os arquivos da CNC espelhados em fabricacao/. As redes ganham o nome
do modulo como prefixo (ex.: agua/GND), para a area de GND de uma placa nao se ligar a de outra.
Cada placa mantem o proprio contorno: a CNC recorta as placas separadas.
"""
import os
import sys

import pcbnew

AQUI = os.path.dirname(os.path.abspath(__file__))
PCB = os.path.dirname(AQUI)
sys.path.insert(0, os.path.join(PCB, "comum"))
import pcb_comum  # noqa: E402

NOME = "painel-modulos"
MARGEM = 2.0   # mm do canto do painel ate a primeira placa
FOLGA = 3.0    # mm entre placas (passagem da fresa de recorte)

# (modulo, coluna, linha): linha 0 = interface + energia; linha 1 = ambiente + agua
ARRANJO = [
    ("interface", 0, 0),
    ("energia", 1, 0),
    ("ambiente", 0, 1),
    ("agua", 1, 1),
]


def mm(v):
    return pcbnew.FromMM(v)


def copia(item):
    """Duplicate() muda de assinatura entre classes no KiCad 10: tenta as duas."""
    try:
        novo = item.Duplicate(False)
    except TypeError:
        novo = item.Duplicate()
    return novo.Cast()


def tamanho(placa):
    r = placa.GetBoardEdgesBoundingBox()
    return pcbnew.ToMM(r.GetWidth()), pcbnew.ToMM(r.GetHeight())


def main():
    placas = {}
    for nome, _, _ in ARRANJO:
        caminho = os.path.join(PCB, "modulos", nome, "modulo-%s.kicad_pcb" % nome)
        placas[nome] = pcbnew.LoadBoard(caminho)

    # largura de cada coluna e altura de cada linha
    larg_col, alt_lin, caixas = {}, {}, {}
    for nome, c, l in ARRANJO:
        r = placas[nome].GetBoardEdgesBoundingBox()  # lido antes de copiar qualquer item
        caixas[nome] = (r.GetX(), r.GetY(), pcbnew.ToMM(r.GetWidth()), pcbnew.ToMM(r.GetHeight()))
        w, h = caixas[nome][2:]
        larg_col[c] = max(larg_col.get(c, 0), w)
        alt_lin[l] = max(alt_lin.get(l, 0), h)

    painel = pcbnew.CreateEmptyBoard()
    ds = painel.GetDesignSettings()
    ds.SetCopperLayerCount(2)

    for nome, c, l in ARRANJO:
        origem = placas[nome]
        x = MARGEM + sum(larg_col[i] + FOLGA for i in range(c))
        y = MARGEM + sum(alt_lin[i] + FOLGA for i in range(l))
        cx, cy = caixas[nome][:2]
        desloc = pcbnew.VECTOR2I(mm(x) - cx, mm(y) - cy)

        redes = {}

        def rede(item_net):
            nome_rede = item_net.GetNetname()
            if not nome_rede:
                return None
            if nome_rede not in redes:
                ni = pcbnew.NETINFO_ITEM(painel, "%s/%s" % (nome, nome_rede))
                painel.Add(ni)
                redes[nome_rede] = ni
            return redes[nome_rede]

        for fp in origem.GetFootprints():
            novo = pcbnew.Cast_to_FOOTPRINT(fp.Duplicate(False)) if hasattr(pcbnew, "Cast_to_FOOTPRINT") else fp.Duplicate(False)
            for pad in novo.Pads():
                r = rede(pad.GetNet())
                if r is not None:
                    pad.SetNet(r)
            novo.Move(desloc)
            painel.Add(novo)
        for t in origem.GetTracks():
            novo = copia(t)
            r = rede(t.GetNet())
            if r is not None:
                novo.SetNet(r)
            novo.Move(desloc)
            painel.Add(novo)
        for z in origem.Zones():
            novo = copia(z)
            r = rede(z.GetNet())
            if r is not None:
                novo.SetNet(r)
            novo.Move(desloc)
            painel.Add(novo)
        for d in origem.GetDrawings():
            novo = copia(d)
            novo.Move(desloc)
            painel.Add(novo)
        print("%-10s em (%.1f, %.1f) mm, %.0f x %.0f mm" % ((nome, x, y) + caixas[nome][2:]))

    pasta = AQUI
    arq = os.path.join(pasta, NOME + ".kicad_pcb")
    painel.Save(arq)
    total_w = MARGEM + sum(larg_col.values()) + FOLGA * (len(larg_col) - 1)
    total_h = MARGEM + sum(alt_lin.values()) + FOLGA * (len(alt_lin) - 1)
    print("painel: %.0f x %.0f mm (do canto 0,0 ate a borda da ultima placa)" % (total_w, total_h))

    furos = pcb_comum.gera_fabricacao(pasta, NOME)
    print("arquivos da CNC gerados (espelhados), %d furos" % furos)


if __name__ == "__main__":
    main()
