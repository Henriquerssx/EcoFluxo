"""Gera os arquivos para a CNC, ja espelhados: Gerber do cobre, furacao (.drl) e contorno.

Uso (qualquer Python 3, depois do rotear.py):
    python gerar_fabricacao.py

Saida em fabricacao/ (estes vao para a CNC):
    placa-base-cobre-espelhado.gbl     cobre da face de baixo (trilhas e area de GND), a unica face fresada
    placa-base-furos-espelhado.drl     furos (Excellon, em mm)
    placa-base-contorno-espelhado.gm1  contorno da placa (para o recorte; opcional se cortada a mao)
Em fabricacao/kicad/ ficam os arquivos originais do KiCad (sem espelhar) e o mapa de furos em PDF,
so para conferencia.

Por que espelhar: o KiCad desenha a face de baixo como vista por cima da placa. Na CNC a placa e
fresada com o cobre para cima, ou seja, vista por baixo. Por isso todos os arquivos sao espelhados
na horizontal (x vira largura - x), pelo mesmo eixo, e os furos continuam caindo sobre os pads.
Nao espelhar de novo no programa da CNC.
"""
import os
import re
import shutil
import subprocess

PASTA = os.path.dirname(os.path.abspath(__file__))
NOME = "placa-base"
KICAD_CLI = os.path.join(os.environ.get("LOCALAPPDATA", ""), "Programs", "KiCad", "10.0", "bin", "kicad-cli.exe")
SAIDA = os.path.join(PASTA, "fabricacao")
ORIGINAIS = os.path.join(SAIDA, "kicad")


def espelha_gerber(texto, soma_x):
    """Espelha um Gerber (formato 4.6, mm) em x: x -> soma_x - x; arcos trocam de sentido."""
    def coord(m):
        letra, valor = m.group(1), int(m.group(2))
        if letra == "X":
            return "X%d" % (soma_x - valor)
        if letra == "I":
            return "I%d" % -valor
        return m.group(0)

    saida = []
    for linha in texto.split("\n"):
        if linha.startswith(("%", "G04")):  # cabecalho, aberturas e comentarios: nao mexe
            saida.append(linha)
            continue
        linha = re.sub(r"([XYIJ])(-?\d+)", coord, linha)
        linha = re.sub(r"G0([23])", lambda m: "G0" + ("3" if m.group(1) == "2" else "2"), linha)
        saida.append(linha)
    return "\n".join(saida)


def espelha_drill(texto, soma_x_mm):
    """Espelha um Excellon decimal em mm: x -> soma_x - x nas linhas de coordenada."""
    def coord(m):
        return "X%s" % formata(soma_x_mm - float(m.group(1)))

    saida = []
    for linha in texto.split("\n"):
        if re.match(r"^X-?[\d.]+", linha):
            linha = re.sub(r"X(-?[\d.]+)", coord, linha)
        saida.append(linha)
    return "\n".join(saida)


def formata(v):
    # Sempre com ponto decimal e 3 casas (ex.: X94.000): sem o ponto, muitos programas de CNC leem o
    # numero no formato implicito (X94 vira 0,094 mm) e o furo some ou cai no lugar errado.
    return "%.3f" % (v + 0.0)


def extremos_x(contorno):
    # So as linhas de coordenada: o cabecalho "%FSLAX46Y46*%" tem um "X46" que nao e coordenada.
    corpo = "\n".join(l for l in contorno.split("\n") if not l.startswith(("%", "G04")))
    xs = [int(x) for x in re.findall(r"X(-?\d+)", corpo)]
    return min(xs), max(xs)


def main():
    if os.path.isdir(SAIDA):
        shutil.rmtree(SAIDA)
    os.makedirs(ORIGINAIS)
    pcb = os.path.join(PASTA, NOME + ".kicad_pcb")
    # Sem macros de abertura: as formas dos pads ficam simetricas e podem ser espelhadas so pelas coordenadas.
    subprocess.run([KICAD_CLI, "pcb", "export", "gerbers", "--layers", "B.Cu,Edge.Cuts", "--check-zones",
                    "--no-x2", "--disable-aperture-macros", "-o", ORIGINAIS + os.sep, pcb],
                   check=True, timeout=300, capture_output=True)
    subprocess.run([KICAD_CLI, "pcb", "export", "drill", "--format", "excellon", "--excellon-units", "mm",
                    "--generate-map", "--map-format", "pdf", "-o", ORIGINAIS + os.sep, pcb],
                   check=True, timeout=300, capture_output=True)

    def le(nome):
        with open(os.path.join(ORIGINAIS, nome), encoding="utf-8") as f:
            return f.read()

    contorno = le(NOME + "-Edge_Cuts.gm1")
    xmin, xmax = extremos_x(contorno)
    soma = xmin + xmax  # eixo de espelhamento: o meio da placa
    arquivos = {
        NOME + "-cobre-espelhado.gbl": espelha_gerber(le(NOME + "-B_Cu.gbl"), soma),
        NOME + "-contorno-espelhado.gm1": espelha_gerber(contorno, soma),
        NOME + "-furos-espelhado.drl": espelha_drill(le(NOME + ".drl"), soma / 1e6),
    }
    for nome, texto in arquivos.items():
        with open(os.path.join(SAIDA, nome), "w", encoding="utf-8", newline="\n") as f:
            f.write(texto)
    confere(arquivos, le(NOME + "-B_Cu.gbl"), le(NOME + ".drl"), round(soma / 1000))
    for nome in sorted(os.listdir(SAIDA)):
        caminho = os.path.join(SAIDA, nome)
        if os.path.isfile(caminho):
            print(" ", nome, os.path.getsize(caminho), "bytes")


def pads_e_furos(cobre, furos):
    """Centros dos pads redondos/ovais (flashes) do Gerber e dos furos do .drl, em micrometros."""
    flashes = set()
    x = y = 0
    for m in re.finditer(r"^(?:X(-?\d+))?(?:Y(-?\d+))?D03\*", cobre, re.M):
        x = int(m.group(1)) if m.group(1) else x
        y = int(m.group(2)) if m.group(2) else y
        flashes.add((round(x / 1000), round(y / 1000)))
    buracos = {(round(float(a) * 1000), round(float(b) * 1000))
               for a, b in re.findall(r"^X(-?[\d.]+)Y(-?[\d.]+)", furos, re.M)}
    return flashes, buracos


def confere(arquivos, cobre_orig, furos_orig, soma_um):
    """Os furos precisam continuar sobre os mesmos pads depois de espelhar cobre e furos juntos."""
    cobre = next(t for n, t in arquivos.items() if n.endswith(".gbl"))
    furos = next(t for n, t in arquivos.items() if n.endswith(".drl"))
    fl_o, fu_o = pads_e_furos(cobre_orig, furos_orig)
    fl_e, fu_e = pads_e_furos(cobre, furos)

    def esp(pontos):
        return {(soma_um - x, y) for x, y in pontos}

    if esp(fl_o) != fl_e or esp(fu_o) != fu_e:
        raise RuntimeError("o espelhamento do cobre e dos furos nao bate")
    # Furo sem pad redondo embaixo: pads de pino 1 quadrados arredondados (desenhados como poligono).
    print("furos: %d, sobre pad redondo ou quadrado: %d, sobre pad desenhado como poligono: %d"
          % (len(fu_e), len(fu_e & fl_e), len(fu_e - fl_e)))


if __name__ == "__main__":
    main()
