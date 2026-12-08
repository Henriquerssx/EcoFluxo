"""Imagens de conferencia de uma placa (Python com matplotlib; o Python do KiCad nao tem matplotlib).

Uso:
    python previa.py <arquivo-posicoes.json> <pasta-fabricacao> <prefixo-de-saida>
Grava <prefixo>-trilhas.png (vista por cima: trilhas da face de baixo, area de GND e jumpers) e
<prefixo>-cnc-espelhada.png (o que vai para a CNC, ja espelhado, cobre para cima).
"""
import json
import os
import re
import sys

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt  # noqa: E402
from matplotlib.patches import Circle, Polygon, Rectangle  # noqa: E402

COR_REDE = {"+3V3": "#d62728", "+5V": "#ff7f0e", "GND": "#555"}


def trilhas(d, saida):
    largura, altura = d["placa"]
    fig, ax = plt.subplots(figsize=(10, 10 * altura / largura + 1), dpi=110)
    ax.add_patch(Rectangle((0, 0), largura, altura, fc="#e8d9b5", ec="k", lw=1.5))
    for contorno in d.get("area_gnd", []):
        ax.add_patch(Polygon(contorno, closed=True, fc="#f4c2b0", ec="#888", lw=0.4, alpha=0.7, zorder=1.5))
    paleta, cores = plt.cm.tab20.colors, {}
    for x1, y1, x2, y2, w, rede, _ in d.get("trilhas", []):
        cor = COR_REDE.get(rede) or cores.setdefault(rede, paleta[len(cores) % 20])
        ax.plot([x1, x2], [y1, y2], color=cor, lw=w * 3.2, solid_capstyle="round", zorder=2)
    for c in d["componentes"]:
        cx, cy, cw, ch = c["caixa"]
        if not c["ref"].startswith("JP"):
            ax.add_patch(Rectangle((cx, cy), cw, ch, fill=False, ec="#7a5", lw=0.8, zorder=2.5))
            ax.text(cx, cy - 0.6, "%s %s" % (c["ref"], c["descr"]), fontsize=6.5, fontweight="bold", zorder=4)
        for _, px, py, rede in c["pads"]:
            ax.add_patch(Circle((px, py), 0.85, fc="#b87333" if rede else "#aaa", ec="k", lw=0.4, zorder=3))
            if rede:
                ax.text(px + 1.0, py - 0.9, rede, fontsize=5, rotation=30, zorder=4)
        if c["ref"].startswith("JP"):
            (_, x1, y1, _), (_, x2, y2, _) = c["pads"]
            ax.plot([x1, x2], [y1, y2], color="#7b2cbf", lw=1.6, ls="--", zorder=3.5)
            ax.text((x1 + x2) / 2, (y1 + y2) / 2 - 0.8, c["ref"], fontsize=8, color="#7b2cbf",
                    fontweight="bold", ha="center", zorder=4)
    ax.set_xlim(-3, largura + 3)
    ax.set_ylim(altura + 3, -3)
    ax.set_aspect("equal")
    falt = len(d.get("faltando", []))
    ax.set_title("Vista por cima (%.0f x %.0f mm): trilhas na face de baixo, rosa = area de GND, "
                 "tracejado = jumper. Ligacoes faltando: %d" % (largura, altura, falt), fontsize=9)
    ax.grid(True, lw=0.3, alpha=0.4)
    plt.tight_layout()
    plt.savefig(saida)
    plt.close(fig)


def cnc(pasta_fab, saida):
    fig, ax = plt.subplots(figsize=(9, 8), dpi=110)
    for nome in os.listdir(pasta_fab):
        caminho = os.path.join(pasta_fab, nome)
        if nome.endswith(".gbl") or nome.endswith(".gm1"):
            cor, lw = ("#b87333", 0.8) if nome.endswith(".gbl") else ("k", 1.5)
            x = y = 0
            with open(caminho, encoding="utf-8") as f:
                for linha in f:
                    m = re.match(r"^(?:X(-?\d+))?(?:Y(-?\d+))?(?:I-?\d+)?(?:J-?\d+)?D0([123])\*", linha)
                    if not m:
                        continue
                    nx = int(m.group(1)) / 1e6 if m.group(1) else x
                    ny = int(m.group(2)) / 1e6 if m.group(2) else y
                    if m.group(3) == "1":
                        ax.plot([x, nx], [y, ny], color=cor, lw=lw)
                    elif m.group(3) == "3":
                        ax.plot(nx, ny, "o", color=cor, ms=5)
                    x, y = nx, ny
        elif nome.endswith(".drl"):
            with open(caminho, encoding="utf-8") as f:
                for a, b in re.findall(r"^X(-?[\d.]+)Y(-?[\d.]+)", f.read(), re.M):
                    ax.plot(float(a), float(b), "o", mfc="none", mec="red", ms=4, mew=0.8)
    ax.set_aspect("equal")
    ax.set_title("O que vai para a CNC: cobre para cima (ja espelhado). Circulos vermelhos = furos", fontsize=9)
    ax.grid(True, lw=0.3, alpha=0.4)
    plt.tight_layout()
    plt.savefig(saida)
    plt.close(fig)


if __name__ == "__main__":
    arq_json, pasta_fab, prefixo = sys.argv[1:4]
    with open(arq_json, encoding="utf-8") as f:
        dados = json.load(f)
    trilhas(dados, prefixo + "-trilhas.png")
    if os.path.isdir(pasta_fab):
        cnc(pasta_fab, prefixo + "-cnc-espelhada.png")
