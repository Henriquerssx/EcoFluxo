"""Funcoes comuns para gerar as placas dos modulos: esquematico, posicionamento, trilhas e arquivos da CNC.

Mesmo processo da placa-base (src/hardware/pcb/placa-base), generalizado para qualquer placa descrita
por uma especificacao (ver src/hardware/pcb/modulos/especificacoes.py). Precisa do Python do KiCad
(modulo pcbnew) para as etapas de placa; o esquematico e os arquivos da CNC so usam Python puro.

Decisoes de fabricacao, iguais as da placa-base:
- face unica: trilhas so na face de baixo (B.Cu); o resto vira area de cobre do GND;
- trilha de 0,6 mm e folga de 0,4 mm (provisorio, ate termos os dados da fresa);
- ligacao que nao cabe sem cruzar vira jumper de fio com furos proprios (JPx);
- arquivos da CNC ja espelhados (a placa e fresada com o cobre para cima).
"""
import json
import os
import re
import shutil
import subprocess
import uuid

PROGRAMAS = os.path.join(os.environ.get("LOCALAPPDATA", ""), "Programs")
KICAD = os.path.join(PROGRAMAS, "KiCad", "10.0")
KICAD_SHARE = os.path.join(KICAD, "share", "kicad")
KICAD_CLI = os.path.join(KICAD, "bin", "kicad-cli.exe")
FREEROUTING = os.path.join(PROGRAMAS, "freerouting", "cli", "freerouting-cli.exe")
RAIZ_REPO = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "..", ".."))
PASTA_PREVIA = os.path.join(RAIZ_REPO, "contexto", "pcb")

LARGURA_TRILHA_UM = 600
FOLGA_UM = 400
PASSADAS = 60
SEMENTES = 10
PAD_JUMPER, FURO_JUMPER = 1.8, 0.8

NC = None


# ---------------------------------------------------------------- esquematico

def _extrai_simbolo(texto, nome):
    inicio = texto.index('(symbol "%s"' % nome)
    nivel = 0
    for i in range(inicio, len(texto)):
        c = texto[i]
        if c == "(":
            nivel += 1
        elif c == ")":
            nivel -= 1
            if nivel == 0:
                return texto[inicio:i + 1]
    raise ValueError("simbolo incompleto: " + nome)


def _pinos_do_simbolo(bloco):
    pinos = {}
    for m in re.finditer(r'\(pin \w+ \w+\s*\(at ([-\d.]+) ([-\d.]+) [-\d.]+\).*?\(number "(\d+)"', bloco, re.S):
        pinos[int(m.group(3))] = (float(m.group(1)), float(m.group(2)))
    return pinos


def gera_esquematico(pasta, nome, titulo, comentario, componentes):
    """componentes: dicts com ref, valor, simbolo ("Biblioteca:Nome"), footprint, sch (x, y) e redes."""
    novo = lambda: str(uuid.uuid4())  # noqa: E731
    fonte = "(effects (font (size 1.27 1.27)))"
    raiz = novo()
    libs, geometria, corpo = [], {}, []
    for c in componentes:
        lib_id = c["simbolo"]
        if lib_id not in geometria:
            biblioteca, simbolo = lib_id.split(":")
            with open(os.path.join(KICAD_SHARE, "symbols", biblioteca + ".kicad_sym"), encoding="utf-8") as f:
                bloco = _extrai_simbolo(f.read(), simbolo)
            geometria[lib_id] = _pinos_do_simbolo(bloco)
            libs.append(bloco.replace('(symbol "%s"' % simbolo, '(symbol "%s"' % lib_id, 1))
        pinos = geometria[lib_id]
        x, y = c["sch"]
        alto = max(abs(py) for _, py in pinos.values()) + 5.08
        props = [
            '(property "Reference" "%s" (at %.2f %.2f 0) %s)' % (c["ref"], x, y - alto, fonte),
            '(property "Value" "%s" (at %.2f %.2f 0) %s)' % (c["valor"], x, y + alto, fonte),
            '(property "Footprint" "%s" (at %.2f %.2f 0) (hide yes) %s)' % (c["footprint"], x, y, fonte),
            '(property "Datasheet" "" (at %.2f %.2f 0) (hide yes) %s)' % (x, y, fonte),
            '(property "Description" "" (at %.2f %.2f 0) (hide yes) %s)' % (x, y, fonte),
        ]
        pinos_sexpr = " ".join('(pin "%d" (uuid "%s"))' % (p, novo()) for p in sorted(pinos))
        corpo.append('(symbol (lib_id "%s") (at %.2f %.2f 0) (unit 1) (exclude_from_sim no) (in_bom yes) '
                     '(on_board yes) (dnp no) (uuid "%s") %s %s (instances (project "%s" (path "/%s" '
                     '(reference "%s") (unit 1)))))' % (lib_id, x, y, novo(), " ".join(props), pinos_sexpr,
                                                        nome, raiz, c["ref"]))
        for numero, rede in enumerate(c["redes"], start=1):
            px, py = pinos[numero]
            ax, ay = x + px, y - py
            if rede is NC:
                corpo.append('(no_connect (at %.2f %.2f) (uuid "%s"))' % (ax, ay, novo()))
            else:
                corpo.append('(label "%s" (at %.2f %.2f 0) (effects (font (size 1.27 1.27)) '
                             '(justify left bottom)) (uuid "%s"))' % (rede, ax, ay, novo()))
    titulo_bloco = ('(title_block (title "%s") (rev "0.1") (comment 1 "%s"))' % (titulo, comentario))
    sch = ('(kicad_sch (version 20250610) (generator "eeschema") (generator_version "10.0") (uuid "%s") '
           '(paper "A4") %s (lib_symbols %s) %s (sheet_instances (path "/" (page "1"))) (embedded_fonts no))\n'
           % (raiz, titulo_bloco, "\n".join(libs), "\n".join(corpo)))
    os.makedirs(pasta, exist_ok=True)
    with open(os.path.join(pasta, nome + ".kicad_sch"), "w", encoding="utf-8", newline="\n") as f:
        f.write(sch)
    pro = os.path.join(pasta, nome + ".kicad_pro")
    if not os.path.exists(pro):  # projeto minimo (o template do KiCad 10 trava o kicad-cli)
        with open(pro, "w", encoding="utf-8", newline="\n") as f:
            json.dump({"meta": {"filename": nome + ".kicad_pro", "version": 3}}, f, indent=2)


def roda_erc(pasta, nome):
    rel = os.path.join(pasta, "roteamento", "erc.json")
    os.makedirs(os.path.dirname(rel), exist_ok=True)
    subprocess.run([KICAD_CLI, "sch", "erc", "--format", "json", "-o", rel,
                    os.path.join(pasta, nome + ".kicad_sch")], check=True, timeout=300, capture_output=True)
    with open(rel, encoding="utf-8") as f:
        d = json.load(f)
    viol = [v for s in d.get("sheets", []) for v in s.get("violations", [])]
    erros = [v for v in viol if v.get("severity") == "error"]
    return len(erros), len(viol) - len(erros), viol


# ---------------------------------------------------------------- placa

def gera_layout(pasta, nome, largura, altura, componentes, jumpers, furos_fixacao=()):
    """Posiciona os footprints (pos: x, y, rotacao) e cria jumpers (JPx: dois pontos) e o contorno."""
    import pcbnew
    mm = pcbnew.FromMM
    placa = pcbnew.BOARD()
    redes = {}
    for c in componentes:
        for rede in c["redes"]:
            if rede and rede not in redes:
                net = pcbnew.NETINFO_ITEM(placa, rede)
                placa.Add(net)
                redes[rede] = net

    cantos = [(0, 0), (largura, 0), (largura, altura), (0, altura)]
    for i in range(4):
        seg = pcbnew.PCB_SHAPE(placa)
        seg.SetShape(pcbnew.SHAPE_T_SEGMENT)
        seg.SetLayer(pcbnew.Edge_Cuts)
        seg.SetWidth(mm(0.1))
        (x1, y1), (x2, y2) = cantos[i], cantos[(i + 1) % 4]
        seg.SetStart(pcbnew.VECTOR2I(mm(x1), mm(y1)))
        seg.SetEnd(pcbnew.VECTOR2I(mm(x2), mm(y2)))
        placa.Add(seg)

    saida = {"placa": [largura, altura], "componentes": []}
    for c in componentes:
        if c["ref"] in jumpers:
            fp = _cria_jumper(placa, jumpers[c["ref"]])
        else:
            lib, fpnome = c["footprint"].split(":")
            fp = pcbnew.FootprintLoad(os.path.join(KICAD_SHARE, "footprints", lib + ".pretty"), fpnome)
            if fp is None:
                raise RuntimeError("footprint nao encontrado: " + c["footprint"])
            x, y, rot = c["pos"]
            fp.SetPosition(pcbnew.VECTOR2I(mm(x), mm(y)))
            fp.SetOrientationDegrees(rot)
        fp.SetReference(c["ref"])
        fp.SetValue(c["valor"])
        placa.Add(fp)
        pads = []
        for pad in fp.Pads():
            rede = c["redes"][int(pad.GetNumber()) - 1]
            if rede:
                pad.SetNet(redes[rede])
            p = pad.GetPosition()
            pads.append([int(pad.GetNumber()), pcbnew.ToMM(p.x), pcbnew.ToMM(p.y), rede])
        cy = fp.GetCourtyard(pcbnew.F_CrtYd)
        caixa = cy.BBox() if cy.OutlineCount() else fp.GetBoundingBox()
        saida["componentes"].append({
            "ref": c["ref"], "descr": c["valor"], "pads": pads,
            "caixa": [pcbnew.ToMM(caixa.GetX()), pcbnew.ToMM(caixa.GetY()),
                      pcbnew.ToMM(caixa.GetWidth()), pcbnew.ToMM(caixa.GetHeight())]})

    for (x, y) in furos_fixacao:  # furo de fixacao (M3) sem cobre
        fp = pcbnew.FootprintLoad(os.path.join(KICAD_SHARE, "footprints", "MountingHole.pretty"),
                                  "MountingHole_3.2mm_M3")
        fp.SetPosition(pcbnew.VECTOR2I(mm(x), mm(y)))
        placa.Add(fp)

    placa.Save(os.path.join(pasta, nome + ".kicad_pcb"))
    return saida


def _cria_jumper(placa, pontos):
    import pcbnew
    mm = pcbnew.FromMM
    (xa, ya), (xb, yb) = pontos
    fp = pcbnew.FOOTPRINT(placa)
    fp.SetFPID(pcbnew.LIB_ID("modulos", "Jumper_fio"))
    fp.SetPosition(pcbnew.VECTOR2I(mm(xa), mm(ya)))
    for numero, (x, y) in enumerate(((xa, ya), (xb, yb)), start=1):
        pad = pcbnew.PAD(fp)
        pad.SetNumber(str(numero))
        pad.SetAttribute(pcbnew.PAD_ATTRIB_PTH)
        pad.SetShape(pcbnew.PAD_SHAPE_CIRCLE)
        pad.SetSize(pcbnew.VECTOR2I(mm(PAD_JUMPER), mm(PAD_JUMPER)))
        pad.SetDrillSize(pcbnew.VECTOR2I(mm(FURO_JUMPER), mm(FURO_JUMPER)))
        pad.SetLayerSet(pcbnew.PAD.PTHMask())
        pad.SetPosition(pcbnew.VECTOR2I(mm(x), mm(y)))
        fp.Add(pad)
    linha = pcbnew.PCB_SHAPE(fp)
    linha.SetShape(pcbnew.SHAPE_T_SEGMENT)
    linha.SetLayer(pcbnew.F_SilkS)
    linha.SetWidth(mm(0.15))
    linha.SetStart(pcbnew.VECTOR2I(mm(xa), mm(ya)))
    linha.SetEnd(pcbnew.VECTOR2I(mm(xb), mm(yb)))
    fp.Add(linha)
    return fp


# ---------------------------------------------------------------- trilhas

def roteia(pasta, nome, largura, altura, saida_layout):
    """Freerouting com varias sementes (fica com a melhor), area de GND e DRC. Devolve o resumo."""
    import pcbnew
    rot = os.path.join(pasta, "roteamento")
    os.makedirs(rot, exist_ok=True)
    arq = os.path.join(pasta, nome + ".kicad_pcb")
    dsn, ses = os.path.join(rot, nome + ".dsn"), os.path.join(rot, nome + ".ses")
    placa = pcbnew.LoadBoard(arq)
    if not pcbnew.ExportSpecctraDSN(placa, dsn):
        raise RuntimeError("falha ao exportar o .dsn")
    with open(dsn, encoding="utf-8") as f:
        texto = f.read()
    texto = re.sub(r"\(width \d+\)", "(width %d)" % LARGURA_TRILHA_UM, texto)
    texto = re.sub(r"\(clearance \d+\)", "(clearance %d)" % FOLGA_UM, texto)
    x0, y0, x1, y1 = -1000, 1000, (largura + 1) * 1000, -(altura + 1) * 1000
    proibida = "    (keepout (polygon F.Cu 0  %d %d  %d %d  %d %d  %d %d  %d %d))\n" % (
        x0, y0, x1, y0, x1, y1, x0, y1, x0, y0)
    i = texto.index("    (via ")
    with open(dsn, "w", encoding="utf-8") as f:
        f.write(texto[:i] + proibida + texto[i:])

    melhor = None
    for semente in range(1, SEMENTES + 1):
        if os.path.exists(ses):
            os.remove(ses)
        r = subprocess.run(
            [FREEROUTING, "-de", dsn, "-do", ses, "-l", "en",
             "--usage_and_diagnostic_data.disable_analytics=true",  # nao envia estatisticas de uso
             "--router.autorouter.max_passes=%d" % PASSADAS,
             "--router.autorouter.item_order_seed=%d" % semente,
             "--router.automatic_neckdown=false",
             "--router.neck_width_um=%d" % LARGURA_TRILHA_UM],  # nunca afinar a trilha
            check=True, timeout=900, capture_output=True, text=True, errors="replace")
        log = r.stdout + r.stderr
        if "Unknown settings property" in log:
            raise RuntimeError("opcao do Freerouting nao reconhecida:\n" + log)
        achados = re.findall(r"Auto-routing stage completed.*?\((\d+) unrouted", log, re.S)
        faltam = int(achados[-1]) if achados else 999
        if melhor is None or faltam < melhor[0]:
            with open(ses, encoding="utf-8") as f:
                melhor = (faltam, f.read())
        if faltam == 0:
            break
    with open(ses, "w", encoding="utf-8") as f:
        f.write(melhor[1])
    if not pcbnew.ImportSpecctraSES(placa, ses):
        raise RuntimeError("falha ao importar o .ses")

    gnd = placa.FindNet("GND")
    if gnd is not None:
        margem = 0.5
        zona = pcbnew.ZONE(placa)
        zona.SetLayer(pcbnew.B_Cu)
        zona.SetNetCode(gnd.GetNetCode())
        zona.SetLocalClearance(pcbnew.FromMM(FOLGA_UM / 1000))
        zona.SetMinThickness(pcbnew.FromMM(0.5))
        zona.SetPadConnection(pcbnew.ZONE_CONNECTION_FULL)
        zona.SetIslandRemovalMode(pcbnew.ISLAND_REMOVAL_MODE_ALWAYS)
        contorno = zona.Outline()
        contorno.NewOutline()
        for x, y in ((margem, margem), (largura - margem, margem), (largura - margem, altura - margem),
                     (margem, altura - margem)):
            contorno.Append(pcbnew.FromMM(x), pcbnew.FromMM(y))
        placa.Add(zona)
        pcbnew.ZONE_FILLER(placa).Fill(placa.Zones())
    placa.Save(arq)

    rel = os.path.join(rot, "drc.json")
    subprocess.run([KICAD_CLI, "pcb", "drc", "--format", "json", "--severity-error", "-o", rel, arq],
                   check=True, timeout=300, capture_output=True)
    with open(rel, encoding="utf-8") as f:
        drc = json.load(f)
    faltando = [" <-> ".join("%s @(%.1f, %.1f)" % (i["description"], i["pos"]["x"], i["pos"]["y"])
                             for i in v["items"]) for v in drc["unconnected_items"]]

    saida_layout["trilhas"] = []
    for t in placa.GetTracks():
        if t.GetClass() == "PCB_TRACK":
            saida_layout["trilhas"].append([
                pcbnew.ToMM(t.GetStart().x), pcbnew.ToMM(t.GetStart().y),
                pcbnew.ToMM(t.GetEnd().x), pcbnew.ToMM(t.GetEnd().y),
                pcbnew.ToMM(t.GetWidth()), t.GetNetname(), placa.GetLayerName(t.GetLayer())])
    saida_layout["area_gnd"] = []
    for z in placa.Zones():
        cobre = z.GetFilledPolysList(pcbnew.B_Cu)
        for k in range(cobre.OutlineCount()):
            ext = cobre.Outline(k)
            saida_layout["area_gnd"].append([[pcbnew.ToMM(ext.CPoint(j).x), pcbnew.ToMM(ext.CPoint(j).y)]
                                             for j in range(ext.PointCount())])
    saida_layout["faltando"] = faltando
    return {"faltando": faltando, "violacoes": [v["description"] for v in drc["violations"]]}


# ---------------------------------------------------------------- arquivos da CNC

def gera_fabricacao(pasta, nome):
    """Gerber do cobre, contorno e furos, ja espelhados em x. Confere furos x pads depois de espelhar."""
    fab = os.path.join(pasta, "fabricacao")
    orig = os.path.join(fab, "kicad")
    if os.path.isdir(fab):
        shutil.rmtree(fab)
    os.makedirs(orig)
    pcb = os.path.join(pasta, nome + ".kicad_pcb")
    subprocess.run([KICAD_CLI, "pcb", "export", "gerbers", "--layers", "B.Cu,Edge.Cuts", "--check-zones",
                    "--no-x2", "--disable-aperture-macros", "-o", orig + os.sep, pcb],
                   check=True, timeout=300, capture_output=True)
    subprocess.run([KICAD_CLI, "pcb", "export", "drill", "--format", "excellon", "--excellon-units", "mm",
                    "--generate-map", "--map-format", "pdf", "-o", orig + os.sep, pcb],
                   check=True, timeout=300, capture_output=True)

    def le(n):
        with open(os.path.join(orig, n), encoding="utf-8") as f:
            return f.read()

    contorno = le(nome + "-Edge_Cuts.gm1")
    # So as linhas de coordenada: o cabecalho "%FSLAX46Y46*%" tem um "X46" que nao e coordenada.
    corpo = "\n".join(l for l in contorno.split("\n") if not l.startswith(("%", "G04")))
    xs = [int(x) for x in re.findall(r"X(-?\d+)", corpo)]
    soma = min(xs) + max(xs)
    cobre_o, furos_o = le(nome + "-B_Cu.gbl"), le(nome + ".drl")
    arquivos = {
        nome + "-cobre-espelhado.gbl": _espelha_gerber(cobre_o, soma),
        nome + "-contorno-espelhado.gm1": _espelha_gerber(contorno, soma),
        nome + "-furos-espelhado.drl": _espelha_drill(furos_o, soma / 1e6),
    }
    for n, t in arquivos.items():
        with open(os.path.join(fab, n), "w", encoding="utf-8", newline="\n") as f:
            f.write(t)

    fl_o, fu_o = _pads_e_furos(cobre_o, furos_o)
    fl_e, fu_e = _pads_e_furos(arquivos[nome + "-cobre-espelhado.gbl"], arquivos[nome + "-furos-espelhado.drl"])
    s = round(soma / 1000)
    if {(s - x, y) for x, y in fl_o} != fl_e or {(s - x, y) for x, y in fu_o} != fu_e:
        raise RuntimeError("o espelhamento do cobre e dos furos nao bate")
    return len(fu_e)


def _espelha_gerber(texto, soma_x):
    def coord(m):
        letra, valor = m.group(1), int(m.group(2))
        if letra == "X":
            return "X%d" % (soma_x - valor)
        if letra == "I":
            return "I%d" % -valor
        return m.group(0)

    saida = []
    for linha in texto.split("\n"):
        if not linha.startswith(("%", "G04")):
            linha = re.sub(r"([XYIJ])(-?\d+)", coord, linha)
            linha = re.sub(r"G0([23])", lambda m: "G0" + ("3" if m.group(1) == "2" else "2"), linha)
        saida.append(linha)
    return "\n".join(saida)


def _espelha_drill(texto, soma_x_mm):
    def fmt(v):
        # Sempre com ponto decimal e 3 casas (ex.: X94.000): sem o ponto, muitos programas de CNC leem o
        # numero no formato implicito (X94 vira 0,094 mm) e o furo some ou cai no lugar errado.
        return "%.3f" % (v + 0.0)

    saida = []
    for linha in texto.split("\n"):
        if re.match(r"^X-?[\d.]+", linha):
            linha = re.sub(r"X(-?[\d.]+)", lambda m: "X" + fmt(soma_x_mm - float(m.group(1))), linha)
        saida.append(linha)
    return "\n".join(saida)


def _pads_e_furos(cobre, furos):
    flashes = set()
    x = y = 0
    for m in re.finditer(r"^(?:X(-?\d+))?(?:Y(-?\d+))?D03\*", cobre, re.M):
        x = int(m.group(1)) if m.group(1) else x
        y = int(m.group(2)) if m.group(2) else y
        flashes.add((round(x / 1000), round(y / 1000)))
    buracos = {(round(float(a) * 1000), round(float(b) * 1000))
               for a, b in re.findall(r"^X(-?[\d.]+)Y(-?[\d.]+)", furos, re.M)}
    return flashes, buracos
