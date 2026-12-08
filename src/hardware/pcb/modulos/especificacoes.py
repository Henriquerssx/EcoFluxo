"""Especificacao das placas dos modulos: componentes, ligacoes (redes por pino) e posicoes.

Cada modulo liga na placa-base por jumpers macho-femea, pino 1 com pino 1: a base tem barra de pinos
femea e o modulo, barra de pinos macho (decisao da equipe, 2026-12-08).
O conector J1 de cada modulo tem a MESMA ordem de pinos do conector correspondente da placa-base
(src/hardware/pcb/placa-base/gerar_esquematico.py). Os valores dos componentes vem do BOM
(document/documentacao.md, secao 3.1.7) e dos comentarios do firmware (src/firmware/prototipo-fisico).

Posicoes em mm (origem no canto de cima a esquerda, y para baixo) e rotacao em graus. Convencoes dos
footprints com rotacao 0: JST-XH e LED com pinos para a direita; resistor e capacitor com o pino 2 a
direita; com rotacao 270 o pino 2 fica abaixo do pino 1. Soquetes/barras de pinos descem a partir do
pino 1.
"""
NC = None

FP_JST = "Connector_JST:JST_XH_B{n}B-XH-A_1x{n:02d}_P2.50mm_Vertical"
FP_BARRA = "Connector_PinHeader_2.54mm:PinHeader_1x{n:02d}_P2.54mm_Vertical"
FP_R = "Resistor_THT:R_Axial_DIN0207_L6.3mm_D2.5mm_P7.62mm_Horizontal"
FP_LED = "LED_THT:LED_D5.0mm"
FP_C_DISCO = "Capacitor_THT:C_Disc_D5.0mm_W2.5mm_P5.00mm"
FP_BOTAO = "Button_Switch_THT:SW_PUSH_6mm"
FP_JUMPER = "modulos:Jumper_fio"


def conector(ref, valor, fp, redes, sch, pos):
    simbolo = "Connector_Generic:Conn_01x%02d" % len(redes)
    return {"ref": ref, "valor": valor, "simbolo": simbolo, "footprint": fp.format(n=len(redes)),
            "redes": redes, "sch": sch, "pos": pos}


def peca(ref, valor, simbolo, fp, redes, sch, pos):
    return {"ref": ref, "valor": valor, "simbolo": simbolo, "footprint": fp, "redes": redes, "sch": sch,
            "pos": pos}


# ------------------------------------------------------------------ interface
# LEDs ligados como no firmware (saidas.cpp, nivel alto acende): GPIO -> resistor -> anodo do LED,
# catodo no GND. Resistores do BOM: 100 R no azul e 220 R nos demais.
# Botao (botao.cpp): 3V3 -[R 10k]- no -[R 10k]- GPIO 35, botao do no ao GND, 100 nF do GPIO ao GND.
# LCD 16x2 com adaptador I2C (PCF8574): ligado por cabo na barra de 4 pinos J2 (GND, VCC 5 V, SDA, SCL),
# a mesma ordem dos pinos do adaptador.
_LEDS = [  # (ref LED, cor, rede do GPIO, ref resistor, valor, x do LED)
    ("D1", "azul", "LED_AZUL", "R1", "100", 9.0),
    ("D2", "verde", "LED_VERDE", "R2", "220", 20.0),
    ("D3", "amarelo", "LED_AMARELO", "R3", "220", 31.0),
    ("D4", "vermelho", "LED_VERMELHO", "R4", "220", 42.0),
    ("D5", "branco", "LED_BRANCO", "R5", "220", 53.0),
]

_interface = [
    conector("J1", "Placa-base (J5)", FP_BARRA,
             ["+3V3", "BOTAO", "LED_AZUL", "LED_VERDE", "LED_AMARELO", "LED_VERMELHO", "+5V",
              "LED_BRANCO", "LCD_SDA", "LCD_SCL", "GND"], (50.8, 101.6), (22.0, 39.0, 90)),
    conector("J2", "LCD I2C (GND VCC SDA SCL)", FP_BARRA, ["GND", "+5V", "LCD_SDA", "LCD_SCL"],
             (101.6, 101.6), (65.0, 24.0, 0)),
    peca("SW1", "Botao troca de tela", "Switch:SW_Push", FP_BOTAO, ["BTN_NO", "GND"],
         (25.4, 152.4), (3.5, 24.0, 0)),
    peca("R6", "10k", "Device:R", FP_R, ["+3V3", "BTN_NO"], (50.8, 152.4), (3.5, 34.5, 0)),
    peca("R7", "10k", "Device:R", FP_R, ["BTN_NO", "BOTAO"], (76.2, 152.4), (3.5, 40.0, 0)),
    peca("C1", "100nF", "Device:C", FP_C_DISCO, ["BOTAO", "GND"], (101.6, 152.4), (14.0, 32.0, 0)),
]
for i, (d, cor, rede, r, valor, x) in enumerate(_LEDS):
    anodo = d + "_A"
    _interface.append(peca(d, "LED " + cor, "Device:LED", FP_LED, ["GND", anodo],
                           (25.4 + 25.4 * i, 25.4), (x, 7.0, 0)))
    _interface.append(peca(r, valor, "Device:R", FP_R, [anodo, rede],
                           (25.4 + 25.4 * i, 63.5), (x + 2.54, 12.0, 270)))

# ------------------------------------------------------------------ placas prontas e cabos externos
# As placas prontas dos sensores encaixam em soquetes (barra de pinos femea), e os cabos que saem da
# caixa (YF-S201 e sensor de vazamento) entram em bornes de parafuso (decisao da equipe, 2026-12-08).
# A ordem dos pinos de cada placa pronta foi lida pela equipe nas pecas usadas. O pino 1 do soquete
# (pad quadrado) recebe o primeiro pino da lista.
FP_SOQUETE = "Connector_PinSocket_2.54mm:PinSocket_1x{n:02d}_P2.54mm_Vertical"
FP_BORNE3 = "TerminalBlock_Phoenix:TerminalBlock_Phoenix_MKDS-1,5-3-5.08_1x03_P5.08mm_Horizontal"


def soquete(ref, valor, redes, sch, pos):
    return conector(ref, valor, FP_SOQUETE, redes, sch, pos)


# ------------------------------------------------------------------ energia
# Tensao (sensor_energia.cpp): ZMPT101B com VCC em 5 V; OUT -[10k]- no -[10k]- GND, no -> GPIO 36.
# Corrente (sensor_energia.cpp): o jack P2 do SCT-013 fica fora da placa e e soldado por fio nos dois
# furos do J2 (decisao da equipe): ponta -> GPIO 39 (I_AC); manga -> bias de ~1,34 V
# (3V3 -[10k]- manga -[6k8]- GND, com 10 uF em paralelo com o 6k8). O anel do jack nao e usado.
FP_FIO2 = "Connector_Wire:SolderWire-0.5sqmm_1x02_P4.6mm_D0.9mm_OD2.1mm"
FP_C_ELETRO = "Capacitor_THT:CP_Radial_D5.0mm_P2.00mm"
_energia = [
    conector("J1", "Placa-base (J6)", FP_BARRA, ["+5V", "+3V3", "V_AC", "GND", "I_AC"], (50.8, 50.8),
             (6.0, 27.0, 90)),
    soquete("U1", "ZMPT101B (VCC OUT GND)", ["+5V", "ZMPT_OUT", "GND"], (101.6, 50.8), (45.0, 5.0, 0)),
    peca("R1", "10k", "Device:R", FP_R, ["ZMPT_OUT", "V_AC"], (50.8, 101.6), (6.0, 5.0, 0)),
    peca("R2", "10k", "Device:R", FP_R, ["V_AC", "GND"], (101.6, 101.6), (6.0, 11.0, 0)),
    conector("J2", "Fios do jack SCT-013 (ponta, manga)", FP_FIO2, ["I_AC", "SCT_BIAS"], (152.4, 50.8),
             (33.0, 21.0, 0)),
    peca("R3", "10k", "Device:R", FP_R, ["+3V3", "SCT_BIAS"], (152.4, 101.6), (22.0, 5.0, 0)),
    peca("R4", "6k8", "Device:R", FP_R, ["SCT_BIAS", "GND"], (203.2, 101.6), (22.0, 11.0, 0)),
    peca("C2", "10uF 16V", "Device:C_Polarized", FP_C_ELETRO, ["SCT_BIAS", "GND"], (203.2, 50.8),
         (22.0, 17.0, 0)),
]

# ------------------------------------------------------------------ agua por pulso
# YF-S201 em 5 V; sinal -[10k]- GPIO 27 -[10k]- GND (divisor confirmado pela equipe, ~2,5 V).
# Borne: GND (fio preto), 5 V (vermelho) e sinal (amarelo).
_agua = [
    conector("J1", "Placa-base (J10)", FP_BARRA, ["GND", "+5V", "PULSO_AGUA"], (50.8, 50.8), (10.0, 24.0, 90)),
    conector("J2", "YF-S201 (GND 5V sinal)", FP_BORNE3, ["GND", "+5V", "YF_SINAL"], (101.6, 50.8),
             (6.0, 8.0, 0)),
    peca("R1", "10k", "Device:R", FP_R, ["YF_SINAL", "PULSO_AGUA"], (50.8, 101.6), (25.0, 6.0, 0)),
    peca("R2", "10k", "Device:R", FP_R, ["PULSO_AGUA", "GND"], (101.6, 101.6), (25.0, 14.0, 0)),
]

# ------------------------------------------------------------------ ultrassom (TUF-2000M via XY-K485)
# sensor_ultrassom.cpp: TXD do modulo -> GPIO 14 (RS485_RX) | RXD do modulo -> GPIO 15 (RS485_TX).
# O A/B vai do borne do proprio XY-K485 ao medidor.
_ultrassom = [
    conector("J1", "Placa-base (J7)", FP_BARRA, ["GND", "+3V3", "RS485_TX", "RS485_RX"], (50.8, 50.8),
             (6.0, 20.0, 90)),
    soquete("U1", "XY-K485 (VCC TXD RXD GND)", ["+3V3", "RS485_RX", "RS485_TX", "GND"], (101.6, 50.8),
            (24.0, 5.0, 0)),
]

# ------------------------------------------------------------------ ambiente I2C (Wire1)
# AHT10, VL53L0X e MPU-6050 (GY-521) na mesma placa, no barramento Wire1 em 3,3 V.
# VL53L0X: XSHUT e GPIO1 soltos. GY-521: AD0 no GND (endereco 0x68); INT, XCL e XDA soltos.
_ambiente = [
    conector("J1", "Placa-base (J8)", FP_BARRA, ["GND", "+3V3", "I2C1_SCL", "I2C1_SDA"], (50.8, 50.8),
             (6.0, 31.0, 90)),
    soquete("U1", "AHT10 (SDA SCL GND VIN)", ["I2C1_SDA", "I2C1_SCL", "GND", "+3V3"], (101.6, 50.8),
            (6.0, 5.0, 0)),
    soquete("U2", "VL53L0X (XSHUT GPIO1 SDA SCL GND VIN)", [NC, NC, "I2C1_SDA", "I2C1_SCL", "GND", "+3V3"],
            (152.4, 50.8), (26.0, 5.0, 0)),
    soquete("U3", "GY-521 (INT AD0 XCL XDA SDA SCL GND VCC)",
            [NC, "GND", NC, NC, "I2C1_SDA", "I2C1_SCL", "GND", "+3V3"], (203.2, 50.8), (46.0, 5.0, 0)),
]

# ------------------------------------------------------------------ vazamento
# Sensor de agua (pinos - + S) em 3,3 V, sinal direto no GPIO 34 (sensor_vazamento.cpp), por borne.
_vazamento = [
    conector("J1", "Placa-base (J9)", FP_BARRA, ["GND", "+3V3", "VAZAMENTO", "GND"], (50.8, 50.8),
             (6.0, 20.0, 90)),
    conector("J2", "Sensor de vazamento (- + S)", FP_BORNE3, ["GND", "+3V3", "VAZAMENTO"], (101.6, 50.8),
             (6.0, 7.0, 0)),
]

MODULOS = {
    "interface": {
        "titulo": "EcoFluxo - Modulo interface (LEDs, botao, LCD)",
        "comentario": "Liga no J5 da placa-base",
        "tamanho": (70.0, 45.0),
        "componentes": _interface,
        "jumpers": {},
    },
    "energia": {
        "titulo": "EcoFluxo - Modulo energia (ZMPT101B e SCT-013)",
        "comentario": "Liga no J6 da placa-base; o jack do SCT-013 e soldado por fio no J2",
        "tamanho": (50.0, 32.0),
        "componentes": _energia,
        "jumpers": {},
    },
    "agua": {
        "titulo": "EcoFluxo - Modulo agua por pulso (YF-S201)",
        "comentario": "Liga no J10 da placa-base",
        "tamanho": (40.0, 30.0),
        "componentes": _agua,
        "jumpers": {},
    },
    "ultrassom": {
        "titulo": "EcoFluxo - Modulo ultrassom (XY-K485 para TUF-2000M)",
        "comentario": "Liga no J7 da placa-base",
        "tamanho": (30.0, 26.0),
        "componentes": _ultrassom,
        "jumpers": {},
    },
    "ambiente": {
        "titulo": "EcoFluxo - Modulo ambiente I2C (AHT10, VL53L0X, MPU-6050)",
        "comentario": "Liga no J8 da placa-base",
        "tamanho": (60.0, 36.0),
        "componentes": _ambiente,
        "jumpers": {},
    },
    "vazamento": {
        "titulo": "EcoFluxo - Modulo vazamento",
        "comentario": "Liga no J9 da placa-base",
        "tamanho": (30.0, 26.0),
        "componentes": _vazamento,
        "jumpers": {},
    },
}
