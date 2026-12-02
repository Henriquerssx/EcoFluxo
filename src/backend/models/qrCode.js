// Gerador de QR Code SVG padrão ISO/IEC 18004 (Byte Mode, correção de erro nível M, versões 1 a 12).
// Zero dependências externas e 100% local no servidor: o segredo TOTP nunca sai para serviços terceiros.

// Tabela de capacidade e blocos Reed-Solomon para ECC nível M (versões 1 a 12):
// [versao, totalCodewords, ecPorBloco, grupos: [[numBlocos, dataCodewordsPorBloco], ...], alinhamento]
const VERSOES_M = [
  null,
  [1, 26, 10, [[1, 16]], []],
  [2, 44, 16, [[1, 28]], [6, 18]],
  [3, 70, 26, [[1, 44]], [6, 22]],
  [4, 100, 18, [[2, 32]], [6, 26]],
  [5, 134, 24, [[2, 43]], [6, 30]],
  [6, 172, 16, [[4, 27]], [6, 34]],
  [7, 196, 18, [[4, 31]], [6, 22, 38]],
  [8, 242, 22, [[2, 38], [2, 39]], [6, 24, 42]],
  [9, 292, 22, [[3, 36], [2, 37]], [6, 26, 46]],
  [10, 346, 26, [[4, 43], [1, 44]], [6, 28, 50]],
  [11, 404, 30, [[1, 50], [4, 51]], [6, 30, 54]],
  [12, 466, 22, [[6, 36], [2, 37]], [6, 32, 58]],
];

// Aritmética de corpo finito GF(256) com polinômio primitivo x^8 + x^4 + x^3 + x^2 + 1 (0x11d)
const GF_EXP = new Uint8Array(512);
const GF_LOG = new Uint8Array(256);
{
  let x = 1;
  for (let i = 0; i < 255; i++) {
    GF_EXP[i] = x;
    GF_LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) GF_EXP[i] = GF_EXP[i - 255];
}
const gfMul = (a, b) => (a === 0 || b === 0 ? 0 : GF_EXP[GF_LOG[a] + GF_LOG[b]]);

function polinomioGeradorRs(grau) {
  let poli = [1];
  for (let i = 0; i < grau; i++) {
    const prox = new Array(poli.length + 1).fill(0);
    const fator = GF_EXP[i];
    for (let j = 0; j < poli.length; j++) {
      prox[j] ^= poli[j];
      prox[j + 1] ^= gfMul(poli[j], fator);
    }
    poli = prox;
  }
  return poli;
}

export function calcularEcReedSolomon(dados, numEc) {
  const gen = polinomioGeradorRs(numEc);
  const msg = new Uint8Array(dados.length + numEc);
  msg.set(dados);
  for (let i = 0; i < dados.length; i++) {
    const coef = msg[i];
    if (coef !== 0) {
      for (let j = 1; j < gen.length; j++) msg[i + j] ^= gfMul(gen[j], coef);
    }
  }
  return msg.slice(dados.length);
}

function escolherVersao(numBytes) {
  for (let v = 1; v < VERSOES_M.length; v++) {
    const [, , , grupos] = VERSOES_M[v];
    const capDados = grupos.reduce((s, [n, k]) => s + n * k, 0);
    const bitsCabecalho = 4 + (v <= 9 ? 8 : 16);
    if (bitsCabecalho + numBytes * 8 <= capDados * 8) return v;
  }
  throw new Error('Conteúdo longo demais para QR Code (máx. ~287 bytes).');
}

function montarCodewords(bytes, versao) {
  const [, , ecPorBloco, grupos] = VERSOES_M[versao];
  const capDados = grupos.reduce((s, [n, k]) => s + n * k, 0);
  const bits = [];
  const pushBits = (val, n) => { for (let i = n - 1; i >= 0; i--) bits.push((val >>> i) & 1); };

  // Modo Byte (0100) + tamanho (8 bits em V1-V9, 16 bits em V10+) + bytes
  pushBits(0b0100, 4);
  pushBits(bytes.length, versao <= 9 ? 8 : 16);
  for (const b of bytes) pushBits(b, 8);

  // Terminador (até 4 zeros) e alinhamento em byte
  const maxBits = capDados * 8;
  for (let i = 0; i < 4 && bits.length < maxBits; i++) bits.push(0);
  while (bits.length % 8 !== 0) bits.push(0);

  const dataCw = [];
  for (let i = 0; i < bits.length; i += 8) {
    let b = 0;
    for (let j = 0; j < 8; j++) b = (b << 1) | bits[i + j];
    dataCw.push(b);
  }
  // Bytes de preenchimento alternados (0xEC, 0x11)
  for (let i = 0; dataCw.length < capDados; i++) dataCw.push(i % 2 === 0 ? 0xec : 0x11);

  // Divisão em blocos RS + cálculo de paridade + intercalação
  const blocosDados = [];
  const blocosEc = [];
  let pos = 0;
  for (const [numBlocos, tam] of grupos) {
    for (let b = 0; b < numBlocos; b++) {
      const fatia = Uint8Array.from(dataCw.slice(pos, pos + tam));
      pos += tam;
      blocosDados.push(fatia);
      blocosEc.push(calcularEcReedSolomon(fatia, ecPorBloco));
    }
  }

  const resultado = [];
  const maxDataLen = Math.max(...blocosDados.map(b => b.length));
  for (let i = 0; i < maxDataLen; i++) {
    for (const bloco of blocosDados) if (i < bloco.length) resultado.push(bloco[i]);
  }
  for (let i = 0; i < ecPorBloco; i++) {
    for (const ec of blocosEc) resultado.push(ec[i]);
  }
  return { codewords: resultado, blocosDados, blocosEc };
}

function bitsFormatoM(mascara) {
  // Nível M = 00; 5 bits = (00 << 3) | mascara
  const dados = (0b00 << 3) | mascara;
  let rem = dados << 10;
  const poly = 0b10100110111;
  for (let i = 14; i >= 10; i--) if ((rem >>> i) & 1) rem ^= poly << (i - 10);
  return ((dados << 10) | rem) ^ 0b101010000010010;
}

function bitsVersao(versao) {
  let rem = versao << 12;
  const poly = 0b1111100100101;
  for (let i = 17; i >= 12; i--) if ((rem >>> i) & 1) rem ^= poly << (i - 12);
  return (versao << 12) | rem;
}

const MASCARAS = [
  (r, c) => (r + c) % 2 === 0,
  (r) => r % 2 === 0,
  (_, c) => c % 3 === 0,
  (r, c) => (r + c) % 3 === 0,
  (r, c) => (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0,
  (r, c) => ((r * c) % 2) + ((r * c) % 3) === 0,
  (r, c) => (((r * c) % 2) + ((r * c) % 3)) % 2 === 0,
  (r, c) => (((r + c) % 2) + ((r * c) % 3)) % 2 === 0,
];

function colocarPadraoFixo(tam, versao, alinhamento) {
  const mod = Array.from({ length: tam }, () => new Uint8Array(tam));
  const fixo = Array.from({ length: tam }, () => new Uint8Array(tam));
  const set = (r, c, v) => { if (r >= 0 && c >= 0 && r < tam && c < tam) { mod[r][c] = v ? 1 : 0; fixo[r][c] = 1; } };

  // Padrões localizadores (finder) + separadores
  const finder = (r0, c0) => {
    for (let dr = -1; dr <= 7; dr++) {
      for (let dc = -1; dc <= 7; dc++) {
        const fora = dr === -1 || dr === 7 || dc === -1 || dc === 7;
        const escuro = !fora && (dr === 0 || dr === 6 || dc === 0 || dc === 6 || (dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4));
        set(r0 + dr, c0 + dc, escuro);
      }
    }
  };
  finder(0, 0);
  finder(0, tam - 7);
  finder(tam - 7, 0);

  // Padrões de alinhamento
  for (const r of alinhamento) {
    for (const c of alinhamento) {
      if (fixo[r][c]) continue;
      for (let dr = -2; dr <= 2; dr++) {
        for (let dc = -2; dc <= 2; dc++) {
          const escuro = Math.max(Math.abs(dr), Math.abs(dc)) !== 1;
          set(r + dr, c + dc, escuro);
        }
      }
    }
  }

  // Padrões de temporização (timing)
  for (let i = 8; i < tam - 8; i++) {
    set(6, i, i % 2 === 0);
    set(i, 6, i % 2 === 0);
  }

  // Módulo escuro fixo + reserva das áreas de formato
  set(4 * versao + 9, 8, 1);
  for (let i = 0; i < 9; i++) {
    if (!fixo[8][i]) fixo[8][i] = 1;
    if (!fixo[i][8]) fixo[i][8] = 1;
  }
  for (let i = tam - 8; i < tam; i++) {
    fixo[8][i] = 1;
    fixo[i][8] = 1;
  }

  // Informação de versão (V >= 7)
  if (versao >= 7) {
    const bv = bitsVersao(versao);
    for (let i = 0; i < 18; i++) {
      const bit = (bv >>> i) & 1;
      const a = Math.floor(i / 3);
      const b = tam - 11 + (i % 3);
      set(a, b, bit);
      set(b, a, bit);
    }
  }
  return { mod, fixo };
}

function aplicarFormato(mod, tam, mascara) {
  const fmt = bitsFormatoM(mascara);
  const bit = i => (fmt >>> i) & 1;
  // Cópia 1 (em torno do finder superior esquerdo)
  const coords1 = [
    [8, 0], [8, 1], [8, 2], [8, 3], [8, 4], [8, 5], [8, 7], [8, 8],
    [7, 8], [5, 8], [4, 8], [3, 8], [2, 8], [1, 8], [0, 8],
  ];
  for (let i = 0; i < 15; i++) mod[coords1[i][0]][coords1[i][1]] = bit(14 - i);
  // Cópia 2 (ISO/IEC 18004 Fig. 25: inferior esquerdo bits 0..6 de baixo p/ cima; superior direito bits 7..14 da esq. p/ dir.)
  for (let i = 0; i < 7; i++) mod[tam - 1 - i][8] = bit(i);
  for (let i = 0; i < 8; i++) mod[8][tam - 8 + i] = bit(7 + i);
}

function penalidade(mod, tam) {
  let pontos = 0;
  // Regra 1: sequências >= 5 da mesma cor em linha/coluna
  for (let r = 0; r < tam; r++) {
    let runH = 1, runV = 1;
    for (let c = 1; c < tam; c++) {
      if (mod[r][c] === mod[r][c - 1]) { runH++; if (runH === 5) pontos += 3; else if (runH > 5) pontos++; } else runH = 1;
      if (mod[c][r] === mod[c - 1][r]) { runV++; if (runV === 5) pontos += 3; else if (runV > 5) pontos++; } else runV = 1;
    }
  }
  // Regra 2: blocos 2x2 da mesma cor
  for (let r = 0; r < tam - 1; r++) {
    for (let c = 0; c < tam - 1; c++) {
      const v = mod[r][c];
      if (v === mod[r][c + 1] && v === mod[r + 1][c] && v === mod[r + 1][c + 1]) pontos += 3;
    }
  }
  // Regra 4: proporção de módulos escuros
  let escuros = 0;
  for (let r = 0; r < tam; r++) for (let c = 0; c < tam; c++) escuros += mod[r][c];
  const pct = (escuros * 100) / (tam * tam);
  pontos += Math.floor(Math.abs(pct - 50) / 5) * 10;
  return pontos;
}

/** Gera matriz booleana/numérica do QR Code (ISO/IEC 18004, ECC M). */
export function gerarMatrizQr(texto) {
  const bytes = Buffer.from(String(texto ?? ''), 'utf8');
  const versao = escolherVersao(bytes.length);
  const tam = versao * 4 + 17;
  const alinhamento = VERSOES_M[versao][4];
  const { codewords, blocosDados, blocosEc } = montarCodewords(bytes, versao);
  const { mod: base, fixo } = colocarPadraoFixo(tam, versao, alinhamento);

  // Coloca os bits dos codewords em zigue-zague da direita para a esquerda
  let bitIdx = 0;
  const totalBits = codewords.length * 8;
  let subindo = true;
  for (let col = tam - 1; col > 0; col -= 2) {
    if (col === 6) col--;
    for (let i = 0; i < tam; i++) {
      const r = subindo ? tam - 1 - i : i;
      for (let dc = 0; dc < 2; dc++) {
        const c = col - dc;
        if (fixo[r][c]) continue;
        const b = bitIdx < totalBits ? (codewords[bitIdx >>> 3] >>> (7 - (bitIdx & 7))) & 1 : 0;
        base[r][c] = b;
        bitIdx++;
      }
    }
    subindo = !subindo;
  }

  let melhor = null;
  let melhorMascara = 0;
  let menorPenalidade = Infinity;
  for (let m = 0; m < 8; m++) {
    const copia = base.map(linha => Uint8Array.from(linha));
    const fn = MASCARAS[m];
    for (let r = 0; r < tam; r++) {
      for (let c = 0; c < tam; c++) {
        if (!fixo[r][c] && fn(r, c)) copia[r][c] ^= 1;
      }
    }
    aplicarFormato(copia, tam, m);
    const p = penalidade(copia, tam);
    if (p < menorPenalidade) {
      menorPenalidade = p;
      melhor = copia;
      melhorMascara = m;
    }
  }
  return { versao, tamanho: tam, mascara: melhorMascara, matriz: melhor, fixo, blocosDados, blocosEc };
}

/** Gera SVG nítido (e data URL `data:image/svg+xml;base64,...`) compatível com CSP `img-src 'self' data:`. */
export function gerarQrSvgDataUrl(texto, margem = 4) {
  const { tamanho, matriz } = gerarMatrizQr(texto);
  const dim = tamanho + margem * 2;
  const caminhos = [];
  for (let r = 0; r < tamanho; r++) {
    for (let c = 0; c < tamanho; c++) {
      if (matriz[r][c]) caminhos.push(`M${c + margem},${r + margem}h1v1h-1z`);
    }
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${dim} ${dim}" shape-rendering="crispEdges" role="img" aria-label="QR Code 2FA">`
    + `<rect width="${dim}" height="${dim}" fill="#ffffff"/>`
    + `<path d="${caminhos.join('')}" fill="#000000"/>`
    + `</svg>`;
  return 'data:image/svg+xml;base64,' + Buffer.from(svg, 'utf8').toString('base64');
}