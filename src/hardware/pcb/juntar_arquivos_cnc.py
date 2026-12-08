"""Junta em src/hardware/cnc/ so os arquivos que vao para a CNC: um Gerber e um .drl por placa.

Uso (qualquer Python 3, depois de gerar as placas):
    python juntar_arquivos_cnc.py
Copia de cada pasta fabricacao/ o cobre (.gbl) e os furos (.drl), ja espelhados. Rodar de novo
sempre que alguma placa for refeita, para a pasta cnc/ nao ficar com arquivo antigo.
"""
import os
import shutil

AQUI = os.path.dirname(os.path.abspath(__file__))
DESTINO = os.path.join(AQUI, "..", "cnc")
PLACAS = {"placa-base": os.path.join(AQUI, "placa-base", "fabricacao")}
for m in ("interface", "energia", "agua", "ultrassom", "ambiente", "vazamento"):
    PLACAS["modulo-" + m] = os.path.join(AQUI, "modulos", m, "fabricacao")


def main():
    if os.path.isdir(DESTINO):
        shutil.rmtree(DESTINO)
    for placa, origem in PLACAS.items():
        pasta = os.path.join(DESTINO, placa)
        os.makedirs(pasta)
        for sufixo in ("-cobre-espelhado.gbl", "-furos-espelhado.drl"):
            shutil.copy2(os.path.join(origem, placa + sufixo), pasta)
        print(placa, sorted(os.listdir(pasta)))


if __name__ == "__main__":
    main()
