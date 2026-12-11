"""Imagem de conferencia do que vai para a CNC (arquivos ja espelhados), vista com o cobre para cima.

Uso (Python com matplotlib, depois do gerar_fabricacao.py):
    python gerar_previa_cnc.py
Grava contexto/pcb/placa-base-cnc-espelhada.png. Desenho simplificado: trilhas e contornos do
Gerber como linhas, pads redondos como pontos e furos como circulos vermelhos.
"""
import os
import re

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt  # noqa: E402

PASTA = os.path.dirname(os.path.abspath(__file__))
FAB = os.path.join(PASTA, "fabricacao")
SAIDA = os.path.join(PASTA, "..", "..", "..", "..", "contexto", "pcb", "placa-base-cnc-espelhada.png")


def desenha_gerber(ax, caminho, cor, lw):
    x = y = 0
    with open(caminho, encoding="utf-8") as f:
        for linha in f:
            m = re.match(r"^(?:X(-?\d+))?(?:Y(-?\d+))?(?:I-?\d+)?(?:J-?\d+)?D0([123])\*", linha)
            if not m:
                continue
            nx = int(m.group(1)) / 1e6 if m.group(1) else x
            ny = int(m.group(2)) / 1e6 if m.group(2) else y
            if m.group(3) == "1":
                ax.plot([x, nx], [y, ny], color=cor, lw=lw, solid_capstyle="round")
            elif m.group(3) == "3":
                ax.plot(nx, ny, "o", color=cor, ms=5)
            x, y = nx, ny


def main():
    fig, ax = plt.subplots(figsize=(11, 9), dpi=110)
    desenha_gerber(ax, os.path.join(FAB, "placa-base-cobre-espelhado.gbl"), "#b87333", 0.8)
    desenha_gerber(ax, os.path.join(FAB, "placa-base-contorno-espelhado.gm1"), "k", 1.5)
    with open(os.path.join(FAB, "placa-base-furos-espelhado.drl"), encoding="utf-8") as f:
        for a, b in re.findall(r"^X(-?[\d.]+)Y(-?[\d.]+)", f.read(), re.M):
            ax.plot(float(a), float(b), "o", mfc="none", mec="red", ms=4, mew=0.8)
    ax.set_aspect("equal")
    ax.set_title("O que vai para a CNC: cobre para cima (ja espelhado). Circulos vermelhos = furos", fontsize=10)
    ax.grid(True, lw=0.3, alpha=0.4)
    plt.tight_layout()
    plt.savefig(SAIDA)


if __name__ == "__main__":
    main()
