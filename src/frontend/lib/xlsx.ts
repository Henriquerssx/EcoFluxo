// Planilha do Excel (.xlsx) gerada no navegador, sem biblioteca: um .xlsx é um ZIP com arquivos XML
// (Office Open XML). Cada aba tem o cabeçalho em negrito e congelado; números vão como número (o Excel
// soma e faz gráfico sem conversão) e textos como texto, nunca como fórmula.

export type Valor = string | number | null | undefined;
export interface Aba { nome: string; colunas: string[]; linhas: Valor[][] }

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

function planilha(a: Aba): string {
  const todas = [a.colunas as Valor[], ...a.linhas];
  const largura = a.colunas.map((_, j) => Math.min(60, Math.max(10, ...todas.map((l) => String(l[j] ?? '').length + 2))));
  const linhas = todas.map((l, i) => '<row r="' + (i + 1) + '">' + l.map((v, j) => celula(v, coluna(j) + (i + 1), i === 0 ? 1 : 0)).join('') + '</row>').join('');
  return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
    '<sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>' +
    '<cols>' + largura.map((w, j) => '<col min="' + (j + 1) + '" max="' + (j + 1) + '" width="' + w + '" customWidth="1"/>').join('') + '</cols>' +
    '<sheetData>' + linhas + '</sheetData></worksheet>';
}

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

/** Monta o .xlsx com uma aba por conjunto de dados. */
export function montarXlsx(abas: Aba[]): Uint8Array {
  const nomes = nomesDeAba(abas);
  const ct = 'application/vnd.openxmlformats-officedocument.spreadsheetml';
  return zip([
    ['[Content_Types].xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
      '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>' +
      '<Override PartName="/xl/workbook.xml" ContentType="' + ct + '.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="' + ct + '.styles+xml"/>' +
      abas.map((_, i) => '<Override PartName="/xl/worksheets/sheet' + (i + 1) + '.xml" ContentType="' + ct + '.worksheet+xml"/>').join('') + '</Types>'],
    ['_rels/.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
      '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>'],
    ['xl/workbook.xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>' +
      nomes.map((n, i) => '<sheet name="' + xml(n) + '" sheetId="' + (i + 1) + '" r:id="rId' + (i + 1) + '"/>').join('') + '</sheets></workbook>'],
    ['xl/_rels/workbook.xml.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
      abas.map((_, i) => '<Relationship Id="rId' + (i + 1) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet' + (i + 1) + '.xml"/>').join('') +
      '<Relationship Id="rId' + (abas.length + 1) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>'],
    ['xl/styles.xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
      '<fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts>' +
      '<fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills>' +
      '<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>' +
      '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>' +
      '<cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/></cellXfs>' +
      '<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>'],
    ...abas.map((a, i) => ['xl/worksheets/sheet' + (i + 1) + '.xml', planilha(a)] as [string, string]),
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
