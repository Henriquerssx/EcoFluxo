// Planilha do Excel (.xlsx) gerada no navegador, sem biblioteca: um .xlsx é um ZIP com arquivos XML
// (Office Open XML). Números vão como número (o Excel soma e faz gráfico sem conversão) e textos como
// texto, nunca como fórmula.
// Layout EcoFluxo em cada aba: faixa de título na cor da marca (#072F3A) com "EcoFluxo · <aba>",
// subtítulo com o período e a origem dos dados, cabeçalho azul-petróleo (#0B4A5A) com filtro e
// congelado, linhas alternadas (#F5F7F7) com divisória clara, sem as linhas de grade e com a aba
// colorida. As propriedades do arquivo trazem EcoFluxo como autor.
// Cabeçalho e dados de cada aba formam uma Tabela do Excel (sem estilo próprio, o layout é o de cima):
// o Power BI e o Power Query listam a tabela pelo nome (ex.: Tabela_Agua_por_sensor) com o cabeçalho certo,
// sem precisar remover as linhas do título. O filtro do cabeçalho é o da própria tabela.
import { dataHoraBrt } from './formato';

export type Valor = string | number | null | undefined;
export interface Aba { nome: string; colunas: string[]; linhas: Valor[][]; subtitulo?: string }

// Índices de estilo (cellXfs em styles.xml).
const E = { titulo: 1, subtitulo: 2, cabecalho: 3, dado: 4, dadoZebra: 5, texto: 6, textoZebra: 7 } as const;
const LINHA_CABECALHO = 3;

const enc = new TextEncoder();
const xml = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c] as string)
  // Caracteres de controle não são válidos em XML.
  // eslint-disable-next-line no-control-regex
  .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, '');

/** Letra da coluna: 0 -> A, 26 -> AA. */
const coluna = (i: number): string => (i < 26 ? String.fromCharCode(65 + i) : coluna(Math.floor(i / 26) - 1) + String.fromCharCode(65 + (i % 26)));

function celula(v: Valor, ref: string, estilo: number): string {
  if (v === null || v === undefined || v === '') return '';
  const s = estilo ? ' s="' + estilo + '"' : '';
  if (typeof v === 'number') return Number.isFinite(v) ? '<c r="' + ref + '"' + s + '><v>' + v + '</v></c>' : '';
  return '<c r="' + ref + '"' + s + ' t="inlineStr"><is><t xml:space="preserve">' + xml(v) + '</t></is></c>';
}

const MAX_LARGURA = 60;

/** Nomes de coluna únicos (a Tabela do Excel não aceita repetidos nem vazios). */
function colunasUnicas(colunas: string[]): string[] {
  const usados = new Set<string>();
  return colunas.map((c, j) => {
    const base = c.trim() || 'Coluna ' + (j + 1);
    let n = base, k = 2;
    while (usados.has(n.toLowerCase())) n = base + ' ' + k++;
    usados.add(n.toLowerCase());
    return n;
  });
}

/**
 * Nome da Tabela do Excel a partir da aba: "Tabela_" + o nome sem acento nem espaço, único no arquivo
 * (ex.: Tabela_Agua_por_sensor). O prefixo evita o mesmo nome da aba (o Power Query renomearia para
 * Metodologia1) e nomes que pareçam referência de célula (A1, R1C1).
 */
function nomesDeTabela(nomes: string[]): string[] {
  const usados = new Set<string>();
  return nomes.map((nome) => {
    let base = nome.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9_]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 200) || 'Dados';
    base = 'Tabela_' + base;
    let n = base, k = 2;
    while (usados.has(n.toLowerCase())) n = base + '_' + k++;
    usados.add(n.toLowerCase());
    return n;
  });
}

function tabela(a: Aba, id: number, nome: string, colunas: string[]): string {
  const ref = faixaDados(a);
  return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<table xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" id="' + id + '" name="' + nome + '" displayName="' + nome + '" ref="' + ref + '" headerRowCount="1" totalsRowShown="0">' +
    '<autoFilter ref="' + ref + '"/>' +
    '<tableColumns count="' + colunas.length + '">' + colunas.map((c, j) => '<tableColumn id="' + (j + 1) + '" name="' + xml(c) + '"/>').join('') + '</tableColumns>' +
    '<tableStyleInfo showFirstColumn="0" showLastColumn="0" showRowStripes="0" showColumnStripes="0"/>' +
    '</table>';
}
/** Faixa do cabeçalho e dos dados: A3:Xn (a Tabela do Excel e o filtro dela). */
const faixaDados = (a: Aba) => 'A' + LINHA_CABECALHO + ':' + coluna(Math.max(0, a.colunas.length - 1)) + (LINHA_CABECALHO + Math.max(1, a.linhas.length));

function planilha(a: Aba, nome: string, colunas: string[]): string {
  const n = Math.max(1, a.colunas.length), ultima = coluna(n - 1);
  // Largura pelo conteúdo; o cabeçalho quebra em até duas linhas (negrito + botão do filtro ocupam ~4).
  const largura = a.colunas.map((c, j) => Math.min(MAX_LARGURA, Math.max(12, Math.max(...c.split(' ').map((p) => p.length)) + 4,
    Math.ceil(c.length / 2) + 5, ...a.linhas.map((l) => String(l[j] ?? '').length + 2))));
  // Altura do cabeçalho pela coluna que mais quebra (texto em negrito ~10% mais largo).
  const linhasCab = Math.min(4, Math.max(2, ...a.colunas.map((c, j) => Math.ceil((c.length * 1.1) / Math.max(1, largura[j] - 4)))));
  const vazias = (r: number, estilo: number) => Array.from({ length: n - 1 }, (_, j) => '<c r="' + coluna(j + 1) + r + '" s="' + estilo + '"/>').join('');
  const titulo = '<row r="1" ht="30" customHeight="1">' + celula('EcoFluxo · ' + nome, 'A1', E.titulo) + vazias(1, E.titulo) + '</row>';
  const sub = '<row r="2" ht="20" customHeight="1">' + celula(a.subtitulo ?? 'Plataforma EcoFluxo · HydroVolt (JLL)', 'A2', E.subtitulo)
    + vazias(2, E.subtitulo) + '</row>';
  // O texto do cabeçalho é o nome da coluna na Tabela (únicos).
  const cab = '<row r="3" ht="' + (linhasCab * 15 + 6) + '" customHeight="1">' + colunas.map((v, j) => celula(v, coluna(j) + 3, E.cabecalho)).join('') + '</row>';
  const dados = a.linhas.map((l, i) => {
    const r = LINHA_CABECALHO + 1 + i, zebra = i % 2 === 1;
    // Texto longo (metodologia) quebra linha; o resto fica numa linha só.
    return '<row r="' + r + '">' + l.map((v, j) => {
      const longo = typeof v === 'string' && v.length > MAX_LARGURA;
      const estilo = longo ? (zebra ? E.textoZebra : E.texto) : zebra ? E.dadoZebra : E.dado;
      return v === null || v === undefined || v === '' ? '<c r="' + coluna(j) + r + '" s="' + estilo + '"/>' : celula(v, coluna(j) + r, estilo);
    }).join('') + '</row>';
  }).join('');
  return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">' +
    '<sheetPr><tabColor rgb="FF0B4A5A"/></sheetPr>' +
    '<sheetViews><sheetView workbookViewId="0" showGridLines="0"><pane ySplit="' + LINHA_CABECALHO + '" topLeftCell="A' + (LINHA_CABECALHO + 1) + '" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>' +
    '<sheetFormatPr defaultRowHeight="18" customHeight="1"/>' +
    '<cols>' + largura.map((w, j) => '<col min="' + (j + 1) + '" max="' + (j + 1) + '" width="' + w + '" customWidth="1"/>').join('') + '</cols>' +
    '<sheetData>' + titulo + sub + cab + dados + '</sheetData>' +
    (n > 1 ? '<mergeCells count="2"><mergeCell ref="A1:' + ultima + '1"/><mergeCell ref="A2:' + ultima + '2"/></mergeCells>' : '') +
    '<pageMargins left="0.5" right="0.5" top="0.6" bottom="0.6" header="0.3" footer="0.3"/>' +
    '<pageSetup orientation="landscape" fitToWidth="1" fitToHeight="0"/>' +
    (a.colunas.length ? '<tableParts count="1"><tablePart r:id="rId1"/></tableParts>' : '') +
    '</worksheet>';
}

// Cores da marca (hydrovolt.css): deep #072F3A, base #0B4A5A, aqua #0E8F85, mist #DCEEEE, panel #F5F7F7,
// line #D3DBDE, ink #0C1C22, muted #44575E.
const ESTILOS = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
  '<fonts count="4">' +
  '<font><sz val="10.5"/><color rgb="FF0C1C22"/><name val="Calibri"/><family val="2"/></font>' +
  '<font><b/><sz val="15"/><color rgb="FFFFFFFF"/><name val="Calibri"/><family val="2"/></font>' +
  '<font><i/><sz val="10"/><color rgb="FF0B4A5A"/><name val="Calibri"/><family val="2"/></font>' +
  '<font><b/><sz val="10.5"/><color rgb="FFFFFFFF"/><name val="Calibri"/><family val="2"/></font>' +
  '</fonts>' +
  '<fills count="6"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>' +
  '<fill><patternFill patternType="solid"><fgColor rgb="FF072F3A"/><bgColor indexed="64"/></patternFill></fill>' +
  '<fill><patternFill patternType="solid"><fgColor rgb="FFDCEEEE"/><bgColor indexed="64"/></patternFill></fill>' +
  '<fill><patternFill patternType="solid"><fgColor rgb="FF0B4A5A"/><bgColor indexed="64"/></patternFill></fill>' +
  '<fill><patternFill patternType="solid"><fgColor rgb="FFF5F7F7"/><bgColor indexed="64"/></patternFill></fill>' +
  '</fills>' +
  '<borders count="3"><border><left/><right/><top/><bottom/><diagonal/></border>' +
  '<border><left/><right/><top/><bottom style="thin"><color rgb="FFD3DBDE"/></bottom><diagonal/></border>' +
  '<border><left/><right/><top/><bottom style="medium"><color rgb="FF0E8F85"/></bottom><diagonal/></border></borders>' +
  '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>' +
  '<cellXfs count="8">' +
  '<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>' +
  '<xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment vertical="center" indent="1"/></xf>' +
  '<xf numFmtId="0" fontId="2" fillId="3" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment vertical="center" indent="1"/></xf>' +
  '<xf numFmtId="0" fontId="3" fillId="4" borderId="2" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf>' +
  '<xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1" applyAlignment="1"><alignment vertical="center"/></xf>' +
  '<xf numFmtId="0" fontId="0" fillId="5" borderId="1" xfId="0" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="center"/></xf>' +
  '<xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf>' +
  '<xf numFmtId="0" fontId="0" fillId="5" borderId="1" xfId="0" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf>' +
  '</cellXfs>' +
  '<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>';

/** Nome de aba válido no Excel: até 31 caracteres, sem []:*?/\ e sem repetir. */
function nomesDeAba(abas: Aba[]): string[] {
  const usados = new Set<string>();
  return abas.map((a) => {
    const base = a.nome.replace(/[[\]:*?/\\]/g, ' ').trim().slice(0, 31) || 'Planilha';
    let n = base, k = 2;
    while (usados.has(n.toLowerCase())) n = base.slice(0, 28) + ' ' + k++;
    usados.add(n.toLowerCase());
    return n;
  });
}

/* ZIP sem compressão (método "stored"): suficiente para o Excel, Google Sheets e LibreOffice. */
const TABELA_CRC = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; }
  return t;
})();
function crc32(b: Uint8Array) {
  let c = 0xffffffff;
  for (let i = 0; i < b.length; i++) c = TABELA_CRC[(c ^ b[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function zip(arquivos: [string, string][]): Uint8Array {
  const partes: Uint8Array[] = [], central: Uint8Array[] = [];
  let pos = 0;
  for (const [nome, texto] of arquivos) {
    const n = enc.encode(nome), d = enc.encode(texto), crc = crc32(d);
    const local = new DataView(new ArrayBuffer(30));
    local.setUint32(0, 0x04034b50, true); local.setUint16(4, 20, true); local.setUint16(6, 0x0800, true); // UTF-8
    local.setUint16(12, 0x21, true); // data 1980-01-01
    local.setUint32(14, crc, true); local.setUint32(18, d.length, true); local.setUint32(22, d.length, true);
    local.setUint16(26, n.length, true);
    const cab = new DataView(new ArrayBuffer(46));
    cab.setUint32(0, 0x02014b50, true); cab.setUint16(4, 20, true); cab.setUint16(6, 20, true); cab.setUint16(8, 0x0800, true);
    cab.setUint16(14, 0x21, true);
    cab.setUint32(16, crc, true); cab.setUint32(20, d.length, true); cab.setUint32(24, d.length, true);
    cab.setUint16(28, n.length, true); cab.setUint32(42, pos, true);
    partes.push(new Uint8Array(local.buffer), n, d);
    central.push(new Uint8Array(cab.buffer), n);
    pos += 30 + n.length + d.length;
  }
  const tamCentral = central.reduce((a, b) => a + b.length, 0);
  const fim = new DataView(new ArrayBuffer(22));
  fim.setUint32(0, 0x06054b50, true); fim.setUint16(8, arquivos.length, true); fim.setUint16(10, arquivos.length, true);
  fim.setUint32(12, tamCentral, true); fim.setUint32(16, pos, true);
  const tudo = [...partes, ...central, new Uint8Array(fim.buffer)];
  const r = new Uint8Array(tudo.reduce((a, b) => a + b.length, 0));
  let o = 0;
  for (const p of tudo) { r.set(p, o); o += p.length; }
  return r;
}

/** Monta o .xlsx com uma aba por conjunto de dados, no layout EcoFluxo. */
export function montarXlsx(abas: Aba[], agora: Date = new Date()): Uint8Array {
  const nomes = nomesDeAba(abas);
  const ct = 'application/vnd.openxmlformats-officedocument.spreadsheetml';
  const iso = agora.toISOString().replace(/\.\d{3}Z$/, 'Z');
  const colunas = abas.map((a) => colunasUnicas(a.colunas));
  const tabelas = nomesDeTabela(nomes);
  const comTabela = abas.map((a) => a.colunas.length > 0);
  return zip([
    ['[Content_Types].xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
      '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>' +
      '<Override PartName="/xl/workbook.xml" ContentType="' + ct + '.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="' + ct + '.styles+xml"/>' +
      '<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/>' +
      '<Override PartName="/docProps/app.xml" ContentType="application/vnd.openxmlformats-officedocument.extended-properties+xml"/>' +
      abas.map((_, i) => '<Override PartName="/xl/worksheets/sheet' + (i + 1) + '.xml" ContentType="' + ct + '.worksheet+xml"/>'
        + (comTabela[i] ? '<Override PartName="/xl/tables/table' + (i + 1) + '.xml" ContentType="' + ct + '.table+xml"/>' : '')).join('') + '</Types>'],
    ['_rels/.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
      '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>' +
      '<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/>' +
      '<Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/extended-properties" Target="docProps/app.xml"/></Relationships>'],
    ['docProps/core.xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">' +
      '<dc:title>EcoFluxo · dados exportados</dc:title><dc:subject>Consumo, indicadores ESG e medidores da plataforma EcoFluxo</dc:subject><dc:creator>EcoFluxo</dc:creator>' +
      '<dc:description>Gerado em ' + xml(dataHoraBrt(agora)) + ' (BRT) pela plataforma EcoFluxo · HydroVolt (JLL)</dc:description>' +
      '<dcterms:created xsi:type="dcterms:W3CDTF">' + iso + '</dcterms:created><dcterms:modified xsi:type="dcterms:W3CDTF">' + iso + '</dcterms:modified></cp:coreProperties>'],
    ['docProps/app.xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties"><Application>EcoFluxo</Application><Company>EcoFluxo · HydroVolt</Company></Properties>'],
    ['xl/workbook.xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>' +
      nomes.map((n, i) => '<sheet name="' + xml(n) + '" sheetId="' + (i + 1) + '" r:id="rId' + (i + 1) + '"/>').join('') + '</sheets></workbook>'],
    ['xl/_rels/workbook.xml.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
      abas.map((_, i) => '<Relationship Id="rId' + (i + 1) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet' + (i + 1) + '.xml"/>').join('') +
      '<Relationship Id="rId' + (abas.length + 1) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>'],
    ['xl/styles.xml', ESTILOS],
    ...abas.map((a, i) => ['xl/worksheets/sheet' + (i + 1) + '.xml', planilha(a, nomes[i], colunas[i])] as [string, string]),
    ...abas.flatMap((a, i) => (comTabela[i] ? [
      ['xl/worksheets/_rels/sheet' + (i + 1) + '.xml.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
        '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/table" Target="../tables/table' + (i + 1) + '.xml"/></Relationships>'],
      ['xl/tables/table' + (i + 1) + '.xml', tabela(a, i + 1, tabelas[i], colunas[i])],
    ] as [string, string][] : [])),
  ]);
}

/** Baixa um arquivo gerado no navegador. Devolve false se o navegador não permitir. */
export function baixarArquivo(conteudo: BlobPart, tipo: string, nome: string): boolean {
  try {
    const u = URL.createObjectURL(new Blob([conteudo], { type: tipo }));
    const a = document.createElement('a');
    a.href = u; a.download = nome; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(u), 2000);
    return true;
  } catch {
    return false;
  }
}
export const TIPO_XLSX = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
