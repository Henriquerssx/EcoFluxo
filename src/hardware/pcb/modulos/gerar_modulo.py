"""Gera uma placa de modulo completa: esquematico, posicionamento, trilhas, arquivos da CNC e imagens.

Uso (Python do KiCad, que traz o modulo pcbnew):
    & "$env:LOCALAPPDATA\\Programs\\KiCad\\10.0\\bin\\python.exe" gerar_modulo.py interface
Os modulos disponiveis estao em especificacoes.py. Saida em modulos/<nome>/ (arquivos do KiCad,
roteamento/ e fabricacao/, com os arquivos da CNC ja espelhados) e imagens de conferencia em
contexto/pcb/modulo-<nome>-*.png.
"""
import json
import os
import subprocess
import sys

AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(AQUI, "..", "comum"))

import pcb_comum as pc  # noqa: E402
from especificacoes import MODULOS  # noqa: E402


def python_do_sistema():
    """Python com matplotlib para as imagens. Dentro do Python do KiCad, "python" acha o do KiCad,
    entao o PATH e percorrido pulando a pasta do KiCad."""
    for pasta in os.environ.get("PATH", "").split(os.pathsep):
        exe = os.path.join(pasta, "python.exe")
        if os.path.isfile(exe) and "kicad" not in exe.lower() and "windowsapps" not in exe.lower():
            return exe
    raise RuntimeError("Python do sistema nao encontrado no PATH")


def main(nome_modulo):
    m = MODULOS[nome_modulo]
    pasta = os.path.join(AQUI, nome_modulo)
    nome = "modulo-" + nome_modulo
    largura, altura = m["tamanho"]

    pc.gera_esquematico(pasta, nome, m["titulo"], m["comentario"], m["componentes"])
    erros, avisos, viol = pc.roda_erc(pasta, nome)
    print("ERC: %d erros, %d avisos" % (erros, avisos))
    for v in viol:
        if v.get("severity") == "error":
            print("  ", v["description"])

    saida = pc.gera_layout(pasta, nome, largura, altura, m["componentes"], m["jumpers"])
    resumo = pc.roteia(pasta, nome, largura, altura, saida)
    print("trilhas: %d, ligacoes faltando: %d, violacoes DRC: %d"
          % (len(saida["trilhas"]), len(resumo["faltando"]), len(resumo["violacoes"])))
    for f in resumo["faltando"]:
        print("  faltando:", f)
    for v in resumo["violacoes"]:
        print("  violacao:", v)

    furos = pc.gera_fabricacao(pasta, nome)
    print("arquivos da CNC gerados (espelhados), %d furos" % furos)

    os.makedirs(pc.PASTA_PREVIA, exist_ok=True)
    arq_json = os.path.join(pasta, "roteamento", nome + "-posicoes.json")
    with open(arq_json, "w", encoding="utf-8") as f:
        json.dump(saida, f, indent=1)
    subprocess.run([python_do_sistema(), os.path.join(AQUI, "..", "comum", "previa.py"), arq_json,
                    os.path.join(pasta, "fabricacao"), os.path.join(pc.PASTA_PREVIA, nome)], check=True)


if __name__ == "__main__":
    main(sys.argv[1])
