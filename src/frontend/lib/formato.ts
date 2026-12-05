// Formatação em pt-BR, igual à do painel original.

const NF0 = new Intl.NumberFormat('pt-BR');
export const fInt = (n: number) => NF0.format(Math.round(n));
export const fDec = (n: number, d = 1) => Number(n).toLocaleString('pt-BR', { minimumFractionDigits: d, maximumFractionDigits: d });
/** Casas decimais pelo tamanho do número: 0 a partir de 100, 1 a partir de 10, senão 2. */
export const casas = (v: number) => (Math.abs(v) >= 100 ? 0 : Math.abs(v) >= 10 ? 1 : 2);
export const fAuto = (v: number) => (casas(v) ? fDec(v, casas(v)) : fInt(v));
export const pad2 = (n: number) => String(n).padStart(2, '0');

/** Fuso da plataforma (RF10): os horários aparecem em BRT, qualquer que seja o relógio do computador. */
export const FUSO = 'America/Sao_Paulo';
const PARTES = new Intl.DateTimeFormat('pt-BR', { timeZone: FUSO, day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
/** Dia, mês, ano, hora e minuto em BRT. */
export function partesBrt(d: Date | string | number) {
  const o = Object.fromEntries(PARTES.formatToParts(new Date(d)).map((p) => [p.type, p.value]));
  return { dia: o.day, mes: o.month, ano: o.year, hora: o.hour, minuto: o.minute };
}
/** "25/11/2026 15:44" em BRT. */
export const dataHoraBrt = (d: Date | string | number) => {
  const p = partesBrt(d);
  return p.dia + '/' + p.mes + '/' + p.ano + ' ' + p.hora + ':' + p.minuto;
};
/** "2026-11-25" em BRT (nome de arquivo). */
export const dataArquivo = (d: Date | string | number = Date.now()) => {
  const p = partesBrt(d);
  return p.ano + '-' + p.mes + '-' + p.dia;
};

/** Duração em minutos: "12 min", "1 h 05", "2 d 3 h". */
export const dur = (m: number) =>
  m >= 1440 ? Math.floor(m / 1440) + ' d ' + Math.floor((m % 1440) / 60) + ' h' : m >= 60 ? Math.floor(m / 60) + ' h ' + pad2(m % 60) : m + ' min';

/** "há 12 s", "há 3 min" ou "sem comunicação". */
export const haQuanto = (iso: string | null | undefined) => {
  if (!iso) return 'sem comunicação';
  const s = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 1000));
  return s < 60 ? 'há ' + s + ' s' : 'há ' + dur(Math.round(s / 60));
};

export const horaMin = (iso: string) => {
  const p = partesBrt(iso);
  return 'às ' + p.hora + ':' + p.minuto;
};

/** Remove acentos e passa para minúsculas (para comparar perguntas). */
export const normalizar = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
