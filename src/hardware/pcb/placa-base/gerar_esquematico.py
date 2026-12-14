"""Gera o esquematico da placa-base (KiCad) a partir da pinagem do firmware.

Uso (Python do proprio KiCad ou qualquer Python 3):
    python gerar_esquematico.py
Saida: placa-base.kicad_sch e placa-base.kicad_pro nesta pasta.

A ligacao eletrica e feita por rotulos (labels) na ponta de cada pino: dois pinos com o mesmo
rotulo estao na mesma rede. A pinagem vem de src/firmware/prototipo-fisico/sketch (config.h,
saidas.cpp, botao.cpp, armazenamento.cpp e sensor_*.cpp).
"""
import json
import os
import re
import uuid

PASTA = os.path.dirname(os.path.abspath(__file__))
NOME = "placa-base"
KICAD = os.path.join(os.environ.get("LOCALAPPDATA", ""), "Programs", "KiCad", "10.0", "share", "kicad")
LIB_CONN = os.path.join(KICAD, "symbols", "Connector_Generic.kicad_sym")

NC = None  # pino sem ligacao (recebe marcador de nao conectado)

FP_SOQUETE = "Connector_PinSocket_2.54mm:PinSocket_1x{n:02d}_P2.54mm_Vertical"
# Conectores dos modulos: barra de pinos femea de 2,54 mm na placa-base; o modulo tem barra macho e a
# ligacao e feita com jumpers macho-femea (decisao da equipe, 2026-12-08).
# Jumper de fio: dois pads com furo, um em cada ponta do fio, que passa por cima da placa. Nao vem da
# biblioteca do KiCad: o gerar_layout.py cria os dois pads nas posicoes definidas la.
FP_JUMPER = "placa-base:Jumper_fio"

# Cada conector: referencia, descricao, footprint, posicao no esquematico (mm, grade de 2,54) e
# redes por pino (1..N).
# Cada modulo recebe so a tensao que usa (decisao da equipe), conforme os comentarios do firmware:
# interface e energia usam 3,3 V e 5 V; ultrassom, ambiente e vazamento so 3,3 V; agua so 5 V
# (YF-S201, a confirmar). Os sinais chegam ao conector ja em nivel de 3,3 V (divisores na placa do
# modulo). A ordem dos pinos segue a ordem dos pinos no ESP32, para as trilhas nao se cruzarem.
# Protecao contra cabo trocado: os conectores de 3,3 V com o mesmo numero de pinos (J7, J8, J9)
# tem GND no pino 1 e 3,3 V no pino 2, entao a troca nao poe 5 V em nenhum sinal. Os demais tem
# numero de pinos unico.
CONECTORES = [
    ("J1", "ESP32-DevKitC lado esquerdo", FP_SOQUETE, (55.88, 60.96), [
        "+3V3", NC, "V_AC", "I_AC", "VAZAMENTO", "BOTAO", "LED_AZUL", "LED_VERDE",
        "LED_AMARELO", "LED_VERMELHO", "PULSO_AGUA", "RS485_RX", NC, "GND", "BUZZER",
        NC, NC, NC, "+5V"]),
    ("J2", "ESP32-DevKitC lado direito", FP_SOQUETE, (121.92, 60.96), [
        "GND", "SD_MOSI", "LCD_SCL", NC, NC, "LCD_SDA", "GND", "SD_MISO", "SD_SCK", "SD_CS",
        "I2C1_SCL", "I2C1_SDA", "LED_BRANCO", NC, NC, "RS485_TX", NC, NC, NC]),
    ("J3", "Modulo microSD", FP_SOQUETE, (187.96, 45.72), [
        "SD_CS", "SD_SCK", "SD_MOSI_SD", "SD_MISO", "+5V", "GND"]),
    ("J4", "Buzzer", FP_SOQUETE, (187.96, 76.2), [
        "BUZZER", "GND"]),
    ("J5", "Modulo interface (LEDs, botao, LCD)", FP_SOQUETE, (55.88, 144.78), [
        "+3V3", "BOTAO", "LED_AZUL", "LED_VERDE", "LED_AMARELO", "LED_VERMELHO", "+5V",
        "LED_BRANCO", "LCD_SDA", "LCD_SCL", "GND"]),
    ("J6", "Modulo energia (SCT-013, ZMPT101B)", FP_SOQUETE, (121.92, 139.7), [
        "+5V", "+3V3", "V_AC", "GND", "I_AC"]),
    # J7 e J9 recebem jumpers direto do sensor (sem placa de modulo). O J9 segue a ordem do sensor (- + S).
    # O J7 nao segue a ordem do XY-K485 (VCC TXD RXD GND) porque nessa ordem uma ligacao nao cabe sem
    # jumper de fio: ligar TXD do XY-K485 no RX (pino 4) e RXD no TX (pino 3).
    ("J7", "XY-K485 por jumpers (GND VCC RXD TXD)", FP_SOQUETE, (187.96, 139.7), [
        "GND", "+3V3_DIR", "RS485_TX", "RS485_RX"]),
    ("J8", "Modulo ambiente I2C (Wire1)", FP_SOQUETE, (254.0, 45.72), [
        "GND", "+3V3_DIR", "I2C1_SCL", "I2C1_SDA"]),
    ("J9", "Sensor de vazamento por jumpers (- + S)", FP_SOQUETE, (254.0, 76.2), [
        "GND", "+3V3_VAZ", "VAZAMENTO"]),
    ("J10", "Modulo agua por pulso (YF-S201)", FP_SOQUETE, (254.0, 139.7), [
        "GND", "+5V", "PULSO_AGUA_J10"]),
    # O 5 V do microSD (J3) vai por trilha, sem jumper. Essa trilha divide a area de GND em duas partes:
    # uma com J2.1, J2.7 e J5.11, outra com J1.14 e o resto. As duas encostam em pinos GND do ESP32, e o
    # DevKitC liga todos os GND na propria placa: com o ESP32 encaixado o GND fica continuo (o DRC aponta
    # essa ligacao como faltando; e esperado).
    # Jumpers de fio (face unica): ligam pontos da mesma ligacao que nao cabem sem cruzar trilhas.
    # As redes com sufixo (_DIR, _VAZ, _SD, _J10) sao o mesmo sinal, so do outro lado do fio.
    ("JP1", "Jumper 3V3 para o lado direito (J7, J8)", FP_JUMPER, (55.88, 180.34), ["+3V3", "+3V3_DIR"]),
    ("JP2", "Jumper MOSI do microSD", FP_JUMPER, (121.92, 180.34), ["SD_MOSI", "SD_MOSI_SD"]),
    ("JP3", "Jumper 3V3 do vazamento (J9)", FP_JUMPER, (187.96, 180.34), ["+3V3", "+3V3_VAZ"]),
    ("JP5", "Jumper pulso da agua (J10)", FP_JUMPER, (254.0, 106.68), ["PULSO_AGUA", "PULSO_AGUA_J10"]),
]


def novo_uuid():
    return str(uuid.uuid4())


def extrai_simbolo(texto, nome):
    """Devolve o bloco (symbol "nome" ...) completo da biblioteca, por contagem de parenteses."""
    inicio = texto.index('(symbol "%s"' % nome)
    nivel = 0
    for i in range(inicio, len(texto)):
        c = texto[i]
        if c == '"':
            continue
        if c == "(":
            nivel += 1
        elif c == ")":
            nivel -= 1
            if nivel == 0:
                return texto[inicio:i + 1]
    raise ValueError("simbolo incompleto: " + nome)


def pinos_do_simbolo(bloco):
    """Mapa numero do pino -> (x, y) do ponto de ligacao, em coordenadas do simbolo."""
    pinos = {}
    for m in re.finditer(r'\(pin \w+ \w+\s*\(at ([-\d.]+) ([-\d.]+) [-\d.]+\).*?\(number "(\d+)"', bloco, re.S):
        pinos[int(m.group(3))] = (float(m.group(1)), float(m.group(2)))
    return pinos


def fonte():
    return "(effects (font (size 1.27 1.27)))"


def main():
    with open(LIB_CONN, encoding="utf-8") as f:
        lib = f.read()

    raiz = novo_uuid()
    lib_symbols = []
    geometria = {}
    corpo = []

    for ref, descr, fp, (x, y), redes in CONECTORES:
        n = len(redes)
        nome = "Conn_01x%02d" % n
        lib_id = "Connector_Generic:" + nome
        if lib_id not in geometria:
            bloco = extrai_simbolo(lib, nome)
            geometria[lib_id] = pinos_do_simbolo(bloco)
            lib_symbols.append(bloco.replace('(symbol "%s"' % nome, '(symbol "%s"' % lib_id, 1))
        pinos = geometria[lib_id]
        topo = max(py for _, py in pinos.values())
        footprint = fp.format(n=n)

        props = [
            '(property "Reference" "%s" (at %.2f %.2f 0) %s)' % (ref, x, y - topo - 5.08, fonte()),
            '(property "Value" "%s" (at %.2f %.2f 0) %s)' % (descr, x, y + topo + 5.08, fonte()),
            '(property "Footprint" "%s" (at %.2f %.2f 0) (hide yes) %s)' % (footprint, x, y, fonte()),
            '(property "Datasheet" "" (at %.2f %.2f 0) (hide yes) %s)' % (x, y, fonte()),
            '(property "Description" "" (at %.2f %.2f 0) (hide yes) %s)' % (x, y, fonte()),
        ]
        pinos_sexpr = " ".join('(pin "%d" (uuid "%s"))' % (p, novo_uuid()) for p in range(1, n + 1))
        corpo.append(
            '(symbol (lib_id "%s") (at %.2f %.2f 0) (unit 1) (exclude_from_sim no) (in_bom yes) '
            '(on_board yes) (dnp no) (uuid "%s") %s %s (instances (project "%s" (path "/%s" '
            '(reference "%s") (unit 1)))))' % (lib_id, x, y, novo_uuid(), " ".join(props), pinos_sexpr,
                                               NOME, raiz, ref))

        for numero, rede in enumerate(redes, start=1):
            px, py = pinos[numero]
            ax, ay = x + px, y - py  # eixo Y do esquematico aponta para baixo
            if rede is NC:
                corpo.append('(no_connect (at %.2f %.2f) (uuid "%s"))' % (ax, ay, novo_uuid()))
            else:
                corpo.append('(label "%s" (at %.2f %.2f 180) (effects (font (size 1.27 1.27)) '
                             '(justify right bottom)) (uuid "%s"))' % (rede, ax, ay, novo_uuid()))

    titulo = ('(title_block (title "EcoFluxo - Placa-base") (date "2026-12-07") (rev "0.1") '
              '(comment 1 "ESP32-DevKitC (WROOM-32U, 38 pinos) em soquetes, microSD e conectores dos modulos") '
              '(comment 2 "Pinagem gerada a partir de src/firmware/prototipo-fisico/sketch"))')

    sch = ('(kicad_sch (version 20250610) (generator "eeschema") (generator_version "10.0") '
           '(uuid "%s") (paper "A4") %s (lib_symbols %s) %s '
           '(sheet_instances (path "/" (page "1"))) (embedded_fonts no))\n'
           % (raiz, titulo, "\n".join(lib_symbols), "\n".join(corpo)))

    with open(os.path.join(PASTA, NOME + ".kicad_sch"), "w", encoding="utf-8", newline="\n") as f:
        f.write(sch)

    # Projeto minimo: o KiCad completa as configuracoes ao abrir. (O kicad.kicad_pro do template
    # do KiCad 10 trava o kicad-cli, por isso nao e copiado.)
    pro = os.path.join(PASTA, NOME + ".kicad_pro")
    if not os.path.exists(pro):
        with open(pro, "w", encoding="utf-8", newline="\n") as f:
            json.dump({"meta": {"filename": NOME + ".kicad_pro", "version": 3}}, f, indent=2)


if __name__ == "__main__":
    main()
