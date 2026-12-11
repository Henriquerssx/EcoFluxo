"""Desenha a imagem de conferencia do posicionamento da placa-base.

Uso (Python com matplotlib, depois de rodar o gerar_layout.py):
    python gerar_previa.py
Le contexto/pcb/placa-base-posicoes.json e grava contexto/pcb/placa-base-posicionamento.png.

As linhas retas sao so indicadores de ligacao (linhas de ratos), nao as trilhas. O GND nao e
desenhado: ele vira uma area de cobre continua na placa.
"""
import json
import math
import os

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt  # noqa: E402
from matplotlib.patches import Circle, Rectangle  # noqa: E402

PASTA = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "..", "..", "contexto", "pcb")
ENTRADA = os.path.join(PASTA, "placa-base-posicoes.json")
SAIDA = os.path.join(PASTA, "placa-base-posicionamento.png")
SAIDA_TRILHAS = os.path.join(PASTA, "placa-base-trilhas.png")

COR_REDE = {"+3V3": "#d62728", "+5V": "#ff7f0e"}


def desenha_trilhas(ax, d):
    """Trilhas com a largura real, coloridas por rede, e jumpers tracejados entre os pads."""
    from matplotlib.patches import Polygon
    for k, contorno in enumerate(d.get("area_gnd", [])):
        ax.add_patch(Polygon(contorno, closed=True, fc=plt.cm.Pastel1.colors[k % 9], ec="#888", lw=0.4,
                             alpha=0.7, zorder=1.5))
    paleta = plt.cm.tab20.colors
    cores = {}
    for x1, y1, x2, y2, w, rede, _ in d["trilhas"]:
        cor = COR_REDE.get(rede, "#555" if rede == "GND" else None)
        if cor is None:
            cor = cores.setdefault(rede, paleta[len(cores) % 20])
        ax.plot([x1, x2], [y1, y2], color=cor, lw=w * 3.2, solid_capstyle="round", alpha=0.9)
    for c in d["componentes"]:  # jumpers de fio com furo proprio (JPx): fio por cima da placa
        if c["ref"].startswith("JP"):
            (_, x1, y1, _), (_, x2, y2, _) = c["pads"]
            ax.plot([x1, x2], [y1, y2], color="#7b2cbf", lw=1.6, ls="--", zorder=3)
            ax.text((x1 + x2) / 2, (y1 + y2) / 2 - 1, c["ref"], fontsize=8, color="#7b2cbf", fontweight="bold",
                    ha="center", zorder=3)
    for j in d.get("jumpers", []):
        x1, y1, x2, y2 = j["xy"]
        if not (j["de"].startswith("Zon") or j["para"].startswith("Zon")):
            ax.plot([x1, x2], [y1, y2], color="#7b2cbf", lw=1.6, ls="--")
        else:
            continue
        ax.text((x1 + x2) / 2, (y1 + y2) / 2, "jumper " + j["rede"], fontsize=7, color="#7b2cbf",
                fontweight="bold", ha="center")


def main():
    d = json.load(open(ENTRADA, encoding="utf-8"))
    largura, altura = d["placa"]
    fig, ax = plt.subplots(figsize=(12, 10), dpi=110)
    ax.add_patch(Rectangle((0, 0), largura, altura, fc="#e8d9b5", ec="k", lw=1.5))
    x, y, w, h = d["esp"]
    ax.add_patch(Rectangle((x, y), w, h, fc="#2b2b2b", alpha=0.15, ec="#333", lw=1, ls="--"))
    ax.text(x + w / 2, y + h / 2, "ESP32-DevKitC\n(USB para baixo)", ha="center", va="center",
            fontsize=10, color="#333")

    paleta = plt.cm.tab10.colors
    pads_por_rede = {}
    for c in d["componentes"]:
        cx, cy, cw, ch = c["caixa"]
        ax.add_patch(Rectangle((cx, cy), cw, ch, fill=False, ec="#7a5", lw=0.8))
        nome = c["descr"].split("(")[0].replace("Modulo ", "").replace("ESP32-DevKitC ", "ESP ")
        ax.text(cx, cy - 0.8, c["ref"] + " " + nome.strip(), fontsize=7.5, fontweight="bold")
        for _, px, py, rede in c["pads"]:
            ax.add_patch(Circle((px, py), 0.85, fc="#b87333" if rede else "#aaa", ec="k", lw=0.4))
            if rede and c["ref"] not in ("J1", "J2"):
                ax.text(px + 1.1, py - 1.0, rede, fontsize=5, rotation=30)
            if rede:
                pads_por_rede.setdefault(rede, []).append((px, py))
        if c["ref"] in ("J1", "J2"):
            for _, px, py, rede in c["pads"]:
                if rede:
                    lado = -1 if c["ref"] == "J1" else 1
                    ax.text(px + 1.2 * lado, py, rede, fontsize=5, va="center",
                            ha="right" if lado < 0 else "left")

    if "trilhas" in d:
        desenha_trilhas(ax, d)
        ax.set_xlim(-3, largura + 3)
        ax.set_ylim(altura + 3, -3)
        ax.set_aspect("equal")
        ax.set_title("Placa-base: trilhas na face de baixo, vistas por cima (%.0f x %.0f mm). Tracejado = jumper "
                     "(fio por cima)" % (largura, altura), fontsize=10)
        ax.grid(True, lw=0.3, alpha=0.4)
        plt.tight_layout()
        plt.savefig(SAIDA_TRILHAS)
        return

    i = 0
    for rede, pts in sorted(pads_por_rede.items()):
        if rede == "GND":
            continue
        cor = COR_REDE.get(rede, paleta[i % 10])
        i += 1
        largura_linha = 1.4 if rede in COR_REDE else 0.8
        dentro, fora = [pts[0]], pts[1:]
        while fora:  # arvore geradora minima: liga cada pad ao mais proximo ja ligado
            a, b = min(((p, q) for p in dentro for q in fora), key=lambda pq: math.dist(*pq))
            ax.plot([a[0], b[0]], [a[1], b[1]], color=cor, lw=largura_linha, alpha=0.85)
            dentro.append(b)
            fora.remove(b)

    ax.plot([], [], color=COR_REDE["+3V3"], lw=1.4, label="+3V3")
    ax.plot([], [], color=COR_REDE["+5V"], lw=1.4, label="+5V")
    ax.plot([], [], color="#1f77b4", lw=0.8, label="sinais")
    ax.legend(loc="lower right", fontsize=8)
    ax.set_xlim(-3, largura + 3)
    ax.set_ylim(altura + 3, -3)
    ax.set_aspect("equal")
    ax.set_title("Placa-base: posicionamento (%.0f x %.0f mm). Linhas retas = so indicam a ligacao; "
                 "GND = area de cobre" % (largura, altura), fontsize=10)
    ax.grid(True, lw=0.3, alpha=0.4)
    plt.tight_layout()
    plt.savefig(SAIDA)


if __name__ == "__main__":
    main()
