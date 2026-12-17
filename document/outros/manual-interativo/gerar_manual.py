"""Gera manual-interativo.html, o manual interativo num arquivo só.

Junta tudo num HTML que abre direto do disco, sem servidor e sem internet, e
pode ser mandado por e-mail ou mensagem:

* as placas de circuito impresso, lidas dos arquivos .kicad_pcb (contorno,
  componentes, pads e trilhas de cobre);
* o texto do manual de instruções (document/manual-de-instrucoes.md): cuidados e
  passos do guia de montagem, as Tabelas 3, 6 e 7 e a Seção 7;
* as fotos das placas citadas nos passos, reduzidas e em WebP;
* a página, o estilo e a cena 3D (pasta fonte), o Three.js e as fontes.

Os links do manual apontam para o repositório no GitLab, porque o arquivo
sai da pasta. Grava também a cópia servida pelo painel web
(src/frontend/public/manual-interativo.html). Sempre que o manual, as placas ou a pasta fonte mudarem, rode
da raiz do repositório:

    python3 document/outros/manual-interativo/gerar_manual.py

Precisa do Pillow (pip install pillow) para as fotos.
"""
import base64
import gzip
import html
import io
import json
import math
import os
import re

from PIL import Image, ImageOps

AQUI = os.path.dirname(os.path.abspath(__file__))
RAIZ = os.path.abspath(os.path.join(AQUI, "..", "..", ".."))
MANUAL = os.path.join(RAIZ, "document", "manual-de-instrucoes.md")
FONTE = os.path.join(AQUI, "fonte")
SAIDA = os.path.join(AQUI, "manual-interativo.html")
# Cópia servida pelo painel web (menu do usuário → Manual de instruções, em /manual-interativo.html).
SAIDA_PAINEL = os.path.join(RAIZ, "src", "frontend", "public", "manual-interativo.html")
GITLAB = "https://git.inteli.edu.br/graduacao/2026-2b/t26/g01/-/{tipo}/main/{caminho}"
FOTO_LADO = 1100  # maior lado das fotos, em pixels
FOTO_QUALIDADE = 68
PLACAS = {
    "base": "src/hardware/pcb/placa-base/placa-base.kicad_pcb",
    "interface": "src/hardware/pcb/modulos/interface/modulo-interface.kicad_pcb",
    "energia": "src/hardware/pcb/modulos/energia/modulo-energia.kicad_pcb",
    "ambiente": "src/hardware/pcb/modulos/ambiente/modulo-ambiente.kicad_pcb",
    "agua": "src/hardware/pcb/modulos/agua/modulo-agua.kicad_pcb",
}

# ---------------------------------------------------------------- placas (KiCad)

TOKEN = re.compile(r'\(|\)|"(?:\\.|[^"\\])*"|[^\s()"]+')


def ler_sexpr(texto):
    pilha = [[]]
    for t in TOKEN.findall(texto):
        if t == "(":
            pilha.append([])
        elif t == ")":
            no = pilha.pop()
            pilha[-1].append(no)
        elif t.startswith('"'):
            pilha[-1].append(t[1:-1])
        else:
            pilha[-1].append(t)
    return pilha[0][0]


def filhos(no, nome):
    return [f for f in no[1:] if isinstance(f, list) and f and f[0] == nome]


def filho(no, nome):
    achados = filhos(no, nome)
    return achados[0] if achados else None


def num(v):
    return round(float(v), 3)


def girar(x, y, graus):
    # No KiCad o eixo Y aponta para baixo e o ângulo positivo gira no sentido anti-horário.
    r = math.radians(-graus)
    return x * math.cos(r) - y * math.sin(r), x * math.sin(r) + y * math.cos(r)


def contorno(raiz):
    xs, ys = [], []
    for tipo in ("gr_line", "gr_rect", "gr_arc"):
        for g in filhos(raiz, tipo):
            camada = filho(g, "layer")
            if not camada or camada[1] != "Edge.Cuts":
                continue
            for ponta in ("start", "end", "mid"):
                p = filho(g, ponta)
                if p:
                    xs.append(float(p[1]))
                    ys.append(float(p[2]))
    return [num(min(xs)), num(min(ys)), num(max(xs)), num(max(ys))]


def propriedade(fp, nome):
    for p in filhos(fp, "property"):
        if p[1] == nome:
            return p[2]
    return ""


def furo(pad):
    d = filho(pad, "drill")
    if not d or len(d) < 2:
        return 0
    return num(d[2]) if d[1] == "oval" else num(d[1])


def componente(fp):
    at = filho(fp, "at")
    fx, fy = float(at[1]), float(at[2])
    frot = float(at[3]) if len(at) > 3 else 0.0
    pads = []
    for p in filhos(fp, "pad"):
        pat = filho(p, "at")
        dx, dy = girar(float(pat[1]), float(pat[2]), frot)
        tam = filho(p, "size")
        rede = filho(p, "net")
        pads.append({
            "n": p[1],
            "x": num(fx + dx),
            "y": num(fy + dy),
            "w": num(tam[1]),
            "h": num(tam[2]),
            "rot": num(float(pat[3]) if len(pat) > 3 else frot),
            "forma": p[3],
            "furo": furo(p),
            "rede": rede[-1] if rede else "",
        })
    return {
        "ref": propriedade(fp, "Reference"),
        "valor": propriedade(fp, "Value"),
        "pegada": fp[1].split(":")[-1],
        "x": num(fx),
        "y": num(fy),
        "rot": num(frot),
        "pads": pads,
    }


def trilhas(raiz):
    saida = []
    for s in filhos(raiz, "segment"):
        a, b = filho(s, "start"), filho(s, "end")
        rede = filho(s, "net")
        saida.append({
            "a": [num(a[1]), num(a[2])],
            "b": [num(b[1]), num(b[2])],
            "w": num(filho(s, "width")[1]),
            "camada": filho(s, "layer")[1],
            "rede": rede[-1] if rede else "",
        })
    return saida


def ler_placas():
    dados = {}
    for chave, caminho in PLACAS.items():
        with open(os.path.join(RAIZ, caminho), encoding="utf-8") as f:
            raiz = ler_sexpr(f.read())
        dados[chave] = {
            "fonte": caminho,
            "contorno": contorno(raiz),
            "componentes": [componente(fp) for fp in filhos(raiz, "footprint")],
            "trilhas": trilhas(raiz),
        }
    return dados

# ---------------------------------------------------------------- manual (Markdown)

DIR_MANUAL = os.path.dirname(MANUAL)

# Referências a figuras do manual que não existem nesta página.
SEM_FIGURA = [
    (re.compile(r"\s*Na Figura \d+,[^.]*\."), ""),
    (re.compile(r"\s*A Figura \d+ mostra[^.]*\."), ""),
    (re.compile(r",? como na Figura \d+"), ""),
    (re.compile(r" \(marcações [^)]*Figura \d+\)"), ""),
    (re.compile(r" \(Figuras? [^)]*\)"), ""),
    (re.compile(r" e a Figura \d+"), ""),
]


def gitlab(alvo, ancora=""):
    """Endereço no GitLab de um arquivo ou pasta do repositório."""
    caminho = os.path.relpath(alvo, RAIZ).replace(os.sep, "/")
    tipo = "tree" if os.path.isdir(alvo) else "blob"
    return GITLAB.format(tipo=tipo, caminho=caminho) + ("#" + ancora if ancora else "")


def link(url):
    if re.match(r"^[a-z]+:", url) or url.startswith("#"):
        return url
    caminho, _, ancora = url.partition("#")
    return gitlab(os.path.normpath(os.path.join(DIR_MANUAL, caminho)), ancora)


def foto_embutida(url):
    """Foto reduzida, em WebP, dentro do próprio HTML."""
    alvo = os.path.normpath(os.path.join(DIR_MANUAL, url))
    im = ImageOps.exif_transpose(Image.open(alvo)).convert("RGB")
    im.thumbnail((FOTO_LADO, FOTO_LADO), Image.LANCZOS)
    saida = io.BytesIO()
    im.save(saida, "WEBP", quality=FOTO_QUALIDADE, method=6)
    return "data:image/webp;base64," + base64.b64encode(saida.getvalue()).decode()


def inline(md):
    codigos = []

    def guardar(m):
        codigos.append("<code>" + html.escape(m.group(1), quote=False) + "</code>")
        return "\x00%d\x00" % (len(codigos) - 1)

    for padrao, troca in SEM_FIGURA:
        md = padrao.sub(troca, md)
    t = re.sub(r"`([^`]+)`", guardar, md)
    t = html.escape(t, quote=False)
    t = re.sub(r"\[([^\]]+)\]\(([^)]+)\)",
               lambda m: '<a href="%s">%s</a>' % (html.escape(link(m.group(2))), m.group(1)), t)
    t = re.sub(r"\*\*(.+?)\*\*", r"<strong>\1</strong>", t)
    t = re.sub(r"(?<![\w*])\*(?!\s)(.+?)(?<!\s)\*(?![\w*])", r"<em>\1</em>", t)
    t = re.sub(r"\x00(\d+)\x00", lambda m: codigos[int(m.group(1))], t)
    return t.strip()


def trecho(linhas, inicio, fim=None):
    """Linhas entre o título que começa com `inicio` e o próximo título de nível igual ou maior."""
    for i, l in enumerate(linhas):
        if l.startswith(inicio):
            nivel = len(l) - len(l.lstrip("#"))
            saida = []
            for l2 in linhas[i + 1:]:
                n2 = len(l2) - len(l2.lstrip("#"))
                if l2.startswith("#") and n2 <= nivel:
                    break
                if fim and l2.startswith(fim):
                    break
                saida.append(l2)
            return saida
    raise ValueError("título não encontrado: " + inicio)


def celulas(linha):
    partes = linha.strip().strip("|").split("|")
    return [p.strip() for p in partes]


def tabela(linhas, titulo=None):
    """Primeira tabela depois do título em negrito `titulo` (ou a primeira do trecho)."""
    i = 0
    if titulo:
        i = next(k for k, l in enumerate(linhas) if l.startswith(titulo)) + 1
    while not linhas[i].startswith("|"):
        i += 1
    cab = celulas(linhas[i])
    corpo = []
    for l in linhas[i + 2:]:
        if not l.startswith("|"):
            break
        corpo.append([inline(c) for c in celulas(l)])
    return {"titulo": inline(titulo.strip("*")) if titulo else "", "cab": cab, "linhas": corpo}


def figura(bloco):
    legenda = next((re.sub(r"^\*|\*$", "", l.strip()) for l in bloco if l.strip().startswith("*Figura")), "")
    img = next((re.search(r"\]\(([^)]+)\)", l).group(1) for l in bloco if l.strip().startswith("![")), "")
    legenda = re.sub(r"^Figura \d+:\s*", "", legenda)
    return {"src": foto_embutida(img), "legenda": inline(legenda)}


def passos(linhas):
    saida = []
    atual = None
    i = 0
    while i < len(linhas):
        l = linhas[i].rstrip()
        m = re.match(r"#### Passo (\d+): (.+)", l)
        if m:
            atual = {"n": int(m.group(1)), "titulo": inline(m.group(2)), "blocos": [], "foto": None}
            saida.append(atual)
        elif atual is None or not l.strip() or l.strip() == "---":
            pass
        elif l.startswith("<div"):
            bloco = []
            i += 1
            while not linhas[i].startswith("</div>"):
                bloco.append(linhas[i])
                i += 1
            atual["foto"] = figura(bloco)
        elif re.match(r"\d+\. ", l):
            texto = inline(re.sub(r"^\d+\. ", "", l))
            if atual["blocos"] and atual["blocos"][-1]["tipo"] == "ol":
                atual["blocos"][-1]["itens"].append(texto)
            else:
                atual["blocos"].append({"tipo": "ol", "itens": [texto]})
        elif l.startswith("**Confira antes de seguir:**"):
            atual["blocos"].append({"tipo": "confira", "texto": inline(l.split(":**", 1)[1])})
        elif l.startswith(">"):
            texto = l.lstrip("> ").strip()
            m2 = re.match(r"\*\*(.+?):\*\*\s*(.*)", texto)
            if m2:
                atual["blocos"].append({"tipo": "aviso", "titulo": inline(m2.group(1)), "texto": inline(m2.group(2))})
            else:
                atual["blocos"].append({"tipo": "nota", "texto": inline(texto)})
        else:
            atual["blocos"].append({"tipo": "p", "texto": inline(l)})
        i += 1
    return saida


def cuidados(linhas):
    return [inline(l[4:]) for l in linhas if l.startswith("> * ")]


def problemas(linhas):
    secoes = []
    for l in linhas:
        m = re.match(r"### (7\.[1-4])\. (.+)", l)
        if m:
            t = tabela(trecho(linhas, l))
            secoes.append({"secao": m.group(1), "titulo": inline(m.group(2)), "cab": t["cab"], "linhas": t["linhas"]})
    return secoes


def versao(linhas):
    versoes = []
    for l in trecho(linhas, "## Controle do documento"):
        m = re.match(r"\|\s*(\d{2}/\d{2}/\d{4})\s*\|\s*(\d+\.\d+)\s*\|", l)
        if m:
            versoes.append((tuple(int(x) for x in m.group(2).split(".")), m.group(2), m.group(1)))
    if not versoes:
        return {}
    _, v, data = max(versoes)
    return {"versao": v, "data": data}


def ler_manual():
    with open(MANUAL, encoding="utf-8") as f:
        linhas = f.read().splitlines()
    montagem = trecho(linhas, "## 2. Guia de montagem")
    instalacao = trecho(linhas, "### 3.6. ")
    return {
        "fonte": "document/manual-de-instrucoes.md",
        "url": gitlab(MANUAL),
        "documento": versao(linhas),
        "cuidados": cuidados(montagem),
        "passos": passos(trecho(linhas, "### 2.4. Passo a passo")),
        "tabela3": tabela(montagem, "**Tabela 3:"),
        "tabela6": tabela(instalacao, "**Tabela 6:"),
        "tabela7": tabela(instalacao, "**Tabela 7:"),
        "problemas": problemas(trecho(linhas, "## 7. Troubleshooting")),
    }


def ler(nome, modo="r"):
    with open(os.path.join(FONTE, nome), modo, **({} if "b" in modo else {"encoding": "utf-8"})) as f:
        return f.read()


def empacotar(dados):
    """Monta o HTML único a partir da pasta fonte."""
    estilo = ler("estilo.css")
    for fonte in ("sora", "instrument-sans"):
        b64 = base64.b64encode(ler(fonte + ".woff2", "rb")).decode()
        estilo = estilo.replace('url("%s.woff2")' % fonte, 'url("data:font/woff2;base64,%s")' % b64)
    # Three.js, dados e cena vão juntos, comprimidos; o navegador descomprime ao abrir.
    js = (gzip.decompress(ler("three.min.js.gz", "rb")).decode("utf-8") + "\n"
          + "window.ECOFLUXO=" + json.dumps(dados, ensure_ascii=False, separators=(",", ":")) + ";\n"
          + ler("app.js"))
    pacote = base64.b64encode(gzip.compress(js.encode("utf-8"), 9, mtime=0)).decode()
    carregar = (
        "<script>\n(function () {\n"
        "  var p = '" + pacote + "';\n"
        "  function aviso() {\n"
        "    document.getElementById('sem-suporte').hidden = false;\n"
        "  }\n"
        "  if (!window.DecompressionStream) return aviso();\n"
        "  var bytes = Uint8Array.from(atob(p), function (c) { return c.charCodeAt(0); });\n"
        "  new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).text().then(function (js) {\n"
        "    var s = document.createElement('script');\n"
        "    s.textContent = js;\n"
        "    document.body.appendChild(s);\n"
        "  }, aviso);\n"
        "})();\n</script>"
    )
    pagina = ler("pagina.html")
    for marca, valor in (
        ("{{ESTILO}}", estilo),
        ("{{SCRIPTS}}", carregar),
        ("{{MANUAL}}", gitlab(MANUAL)),
        ("{{PCB}}", gitlab(os.path.join(RAIZ, "src", "hardware", "pcb"))),
    ):
        assert marca in pagina, marca
        pagina = pagina.replace(marca, valor)
    for destino in (SAIDA, SAIDA_PAINEL):
        with open(destino, "w", encoding="utf-8") as f:
            f.write(pagina)
    return len(pagina.encode("utf-8"))


def main():
    dados = {"placas": ler_placas(), "manual": ler_manual()}
    tamanho = empacotar(dados)
    print(os.path.relpath(SAIDA, RAIZ), "e", os.path.relpath(SAIDA_PAINEL, RAIZ), "%.0f KB" % (tamanho / 1024))
    for chave, d in dados["placas"].items():
        print(chave, d["contorno"], len(d["componentes"]), "componentes,", len(d["trilhas"]), "trilhas")
    m = dados["manual"]
    print("manual", m["documento"], len(m["cuidados"]), "cuidados,", len(m["passos"]), "passos,",
          len(m["tabela3"]["linhas"]), len(m["tabela6"]["linhas"]), len(m["tabela7"]["linhas"]), "linhas nas tabelas 3/6/7,",
          [len(s["linhas"]) for s in m["problemas"]], "problemas")


if __name__ == "__main__":
    main()
