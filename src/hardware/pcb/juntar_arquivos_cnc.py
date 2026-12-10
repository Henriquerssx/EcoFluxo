"""Junta em src/hardware/cnc/ so os arquivos que vao para a CNC: um Gerber e um .drl por placa
(e o contorno de cada uma, para a CNC recortar).

Uso (qualquer Python 3, depois de gerar as placas):
    python juntar_arquivos_cnc.py
Copia de cada pasta fabricacao/ o cobre (.gbl) e os furos (.drl), ja espelhados. Rodar de novo
sempre que alguma placa for refeita, para a pasta cnc/ nao ficar com arquivo antigo.
"""
import os
import shutil

AQUI = os.path.dirname(os.path.abspath(__file__))
DESTINO = os.path.join(AQUI, "..", "cnc")
# Os 4 modulos (interface, energia, agua, ambiente) vao juntos num painel unico (painel-modulos/).
PLACAS = {
    "placa-base": os.path.join(AQUI, "placa-base", "fabricacao"),
    "painel-modulos": os.path.join(AQUI, "painel-modulos", "fabricacao"),
}
# As duas levam o contorno (.gm1): sem ele a CNC nao sabe onde recortar a placa.
COM_CONTORNO = {"placa-base", "painel-modulos"}


def main():
    if os.path.isdir(DESTINO):
        shutil.rmtree(DESTINO)
    for placa, origem in PLACAS.items():
        pasta = os.path.join(DESTINO, placa)
        os.makedirs(pasta)
        sufixos = ["-cobre-espelhado.gbl", "-furos-espelhado.drl"]
        if placa in COM_CONTORNO:
            sufixos.append("-contorno-espelhado.gm1")
        for sufixo in sufixos:
            shutil.copy2(os.path.join(origem, placa + sufixo), pasta)
        print(placa, sorted(os.listdir(pasta)))


if __name__ == "__main__":
    main()
