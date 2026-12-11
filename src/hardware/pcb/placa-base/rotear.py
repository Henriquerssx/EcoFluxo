"""Traca as trilhas da placa-base com o Freerouting (roteador automatico).

Uso (Python do KiCad, depois do gerar_layout.py):
    & "$env:LOCALAPPDATA\\Programs\\KiCad\\10.0\\bin\\python.exe" rotear.py

Passos: exporta a placa para o formato Specctra (.dsn), ajusta as regras, roda o Freerouting com
varias sementes de ordem e fica com o melhor resultado, importa (.ses) de volta no
placa-base.kicad_pcb, cria a area de cobre do GND, confere com o DRC do KiCad e grava trilhas e
ligacoes faltantes em contexto/pcb/placa-base-posicoes.json (imagem: gerar_previa.py).

Face unica: a camada de cima (F.Cu) recebe uma area proibida, entao so ha trilhas na de baixo
(B.Cu). A ligacao que nao cabe sem cruzar fica faltando e vira jumper (fio soldado por cima).
O envio de estatisticas de uso do Freerouting para a internet e desligado.
"""
import json
import os
import re
import subprocess

import pcbnew

from gerar_esquematico import NOME, PASTA
from gerar_layout import ALTURA, LARGURA

PROGRAMAS = os.path.join(os.environ.get("LOCALAPPDATA", ""), "Programs")
KICAD_CLI = os.path.join(PROGRAMAS, "KiCad", "10.0", "bin", "kicad-cli.exe")
FREEROUTING = os.path.join(PROGRAMAS, "freerouting", "cli", "freerouting-cli.exe")
PASTA_ROT = os.path.join(PASTA, "roteamento")
PASTA_PREVIA = os.path.join(PASTA, "..", "..", "..", "..", "contexto", "pcb")

# Regras provisorias, conservadoras para fresa em V (os dados da CNC ainda nao foram informados).
LARGURA_TRILHA_UM = 600
FOLGA_UM = 400
PASSADAS = 60
SEMENTES = range(1, int(os.environ.get("SEMENTES", "10")) + 1)


def main():
    os.makedirs(PASTA_ROT, exist_ok=True)
    arq_pcb = os.path.join(PASTA, NOME + ".kicad_pcb")
    dsn = os.path.join(PASTA_ROT, NOME + ".dsn")
    ses = os.path.join(PASTA_ROT, NOME + ".ses")

    placa = pcbnew.LoadBoard(arq_pcb)
    for t in list(placa.GetTracks()):  # comeca do zero a cada execucao
        placa.Remove(t)
    for z in list(placa.Zones()):
        placa.Remove(z)
    if not pcbnew.ExportSpecctraDSN(placa, dsn):
        raise RuntimeError("falha ao exportar o .dsn")
    with open(dsn, encoding="utf-8") as f:
        texto = ajusta_dsn(f.read())
    with open(dsn, "w", encoding="utf-8") as f:
        f.write(texto)

    melhor = None
    for semente in SEMENTES:
        faltam = roteia(dsn, ses, semente)
        print("semente %2d: %d ligacoes sem trilha" % (semente, faltam))
        if melhor is None or faltam < melhor[0]:
            with open(ses, encoding="utf-8") as f:
                melhor = (faltam, semente, f.read())
    with open(ses, "w", encoding="utf-8") as f:
        f.write(melhor[2])
    print("escolhida a semente %d" % melhor[1])

    if not pcbnew.ImportSpecctraSES(placa, ses):
        raise RuntimeError("falha ao importar o .ses")
    cria_area_gnd(placa)
    placa.Save(arq_pcb)
    faltando, violacoes = confere_drc(placa, arq_pcb)

    previa = os.path.join(PASTA_PREVIA, NOME + "-posicoes.json")
    with open(previa, encoding="utf-8") as f:
        dados = json.load(f)
    dados["trilhas"] = []
    for t in placa.GetTracks():
        if t.GetClass() == "PCB_TRACK":
            dados["trilhas"].append([
                pcbnew.ToMM(t.GetStart().x), pcbnew.ToMM(t.GetStart().y),
                pcbnew.ToMM(t.GetEnd().x), pcbnew.ToMM(t.GetEnd().y),
                pcbnew.ToMM(t.GetWidth()), t.GetNetname(), placa.GetLayerName(t.GetLayer())])
    dados["jumpers"] = faltando
    dados["area_gnd"] = []
    for z in placa.Zones():
        cobre = z.GetFilledPolysList(pcbnew.B_Cu)
        for i in range(cobre.OutlineCount()):
            ext = cobre.Outline(i)
            dados["area_gnd"].append([[pcbnew.ToMM(ext.CPoint(k).x), pcbnew.ToMM(ext.CPoint(k).y)]
                                      for k in range(ext.PointCount())])
    with open(previa, "w", encoding="utf-8") as f:
        json.dump(dados, f, indent=1)

    print("trilhas: %d, jumpers: %d, violacoes DRC: %d" % (len(dados["trilhas"]), len(faltando), violacoes))
    for j in faltando:
        print("  jumper %-12s %s -> %s (%.1f mm)" % (j["rede"], j["de"], j["para"], j["comprimento"]))


def ajusta_dsn(texto):
    # Largura e folga em todas as regras (regra geral e classe de redes).
    texto = re.sub(r"\(width \d+\)", "(width %d)" % LARGURA_TRILHA_UM, texto)
    texto = re.sub(r"\(clearance \d+\)", "(clearance %d)" % FOLGA_UM, texto)
    # Face unica: area proibida cobrindo toda a camada de cima.
    x0, y0, x1, y1 = -1000, 1000, (LARGURA + 1) * 1000, -(ALTURA + 1) * 1000
    proibida = "    (keepout (polygon F.Cu 0  %d %d  %d %d  %d %d  %d %d  %d %d))\n" % (
        x0, y0, x1, y0, x1, y1, x0, y1, x0, y0)
    i = texto.index("    (via ")
    return texto[:i] + proibida + texto[i:]


def roteia(dsn, ses, semente):
    """Roda o Freerouting com uma semente de ordem; devolve quantas ligacoes ficaram sem trilha."""
    if os.path.exists(ses):
        os.remove(ses)
    saida = subprocess.run(
        [FREEROUTING, "-de", dsn, "-do", ses, "-l", "en",
         "--usage_and_diagnostic_data.disable_analytics=true",
         "--router.autorouter.max_passes=%d" % PASSADAS,
         "--router.autorouter.item_order_seed=%d" % semente,
         "--router.automatic_neckdown=false",
         "--router.neck_width_um=%d" % LARGURA_TRILHA_UM],  # nunca afinar a trilha
        check=True, timeout=900, capture_output=True, text=True, errors="replace")
    log = saida.stdout + saida.stderr
    if "Unknown settings property" in log:
        raise RuntimeError("opcao do Freerouting nao reconhecida:\n" + log)
    resumo = re.findall(r"Auto-routing stage completed.*?\((\d+) unrouted", log, re.S)
    return int(resumo[-1]) if resumo else 999


def cria_area_gnd(placa):
    """Area de cobre do GND na face de baixo, cobrindo a placa toda (menos a margem da borda)."""
    margem = 0.5
    zona = pcbnew.ZONE(placa)
    zona.SetLayer(pcbnew.B_Cu)
    zona.SetNetCode(placa.FindNet("GND").GetNetCode())
    zona.SetLocalClearance(pcbnew.FromMM(FOLGA_UM / 1000))
    zona.SetMinThickness(pcbnew.FromMM(0.5))
    zona.SetPadConnection(pcbnew.ZONE_CONNECTION_FULL)  # ligacao cheia, sem alivio termico
    zona.SetIslandRemovalMode(pcbnew.ISLAND_REMOVAL_MODE_ALWAYS)  # tira ilhas sem nenhum pad de GND
    contorno = zona.Outline()
    contorno.NewOutline()
    for x, y in ((margem, margem), (LARGURA - margem, margem), (LARGURA - margem, ALTURA - margem),
                 (margem, ALTURA - margem)):
        contorno.Append(pcbnew.FromMM(x), pcbnew.FromMM(y))
    placa.Add(zona)
    pcbnew.ZONE_FILLER(placa).Fill(placa.Zones())


def confere_drc(placa, arq_pcb):
    """Roda o DRC do KiCad. Cada ligacao faltando (entre pads, trilhas ou a area de GND) vira um jumper."""
    rel = os.path.join(PASTA_ROT, "drc.json")
    subprocess.run([KICAD_CLI, "pcb", "drc", "--format", "json", "--severity-error", "-o", rel, arq_pcb],
                   check=True, timeout=300, capture_output=True)
    with open(rel, encoding="utf-8") as f:
        drc = json.load(f)
    pads = [p for fp in placa.GetFootprints() for p in fp.Pads()]

    def nome(item):
        alvo = pcbnew.VECTOR2I(pcbnew.FromMM(item["pos"]["x"]), pcbnew.FromMM(item["pos"]["y"]))
        pad = min(pads, key=lambda p: (p.GetPosition() - alvo).EuclideanNorm())
        if (pad.GetPosition() - alvo).EuclideanNorm() < pcbnew.FromMM(0.1):
            return "%s.%s" % (pad.GetParentFootprint().GetReference(), pad.GetNumber()), pad.GetNetname()
        return item["description"], None

    jumpers = []
    for v in drc["unconnected_items"]:
        (de, rede_a), (para, rede_b) = (nome(i) for i in v["items"])
        a, b = v["items"][0]["pos"], v["items"][1]["pos"]
        jumpers.append({"rede": rede_a or rede_b or "GND", "de": de, "para": para,
                        "comprimento": ((a["x"] - b["x"]) ** 2 + (a["y"] - b["y"]) ** 2) ** 0.5,
                        "xy": [a["x"], a["y"], b["x"], b["y"]]})
    return jumpers, len(drc["violations"])


if __name__ == "__main__":
    main()
