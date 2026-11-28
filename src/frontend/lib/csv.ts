// Arquivos CSV exportados pelo painel: separador ponto e vírgula (Excel em pt-BR), linhas em CRLF e
// campos com aspas quando preciso (RFC 4180). Texto que começa com =, +, -, @, tabulação ou retorno
// ganha um apóstrofo na frente, para a planilha não executar como fórmula (CSV/Formula Injection,
// OWASP). Números (como -1,5) ficam como estão.
const NUMERO = /^[-+]?\d+([.,]\d+)?$/;

export function celula(valor: unknown): string {
  let s = valor === null || valor === undefined ? '' : String(valor);
  if (/^[=+\-@\t\r]/.test(s) && !NUMERO.test(s)) s = "'" + s;
  return /[";\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}

export const montarCsv = (linhas: unknown[][]) => linhas.map((l) => l.map(celula).join(';')).join('\r\n');

/** Baixa o CSV (com BOM, para o Excel reconhecer UTF-8). Devolve false se o navegador não permitir. */
export function baixarCsv(csv: string, nome: string): boolean {
  try {
    const u = URL.createObjectURL(new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = u; a.download = nome; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(u), 2000);
    return true;
  } catch {
    return false;
  }
}
