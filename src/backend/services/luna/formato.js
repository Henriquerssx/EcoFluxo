// Luna: formatação dos valores que vão para o modelo e para a tela (horário de Brasília, arredondamento).
import { config } from '../../config/index.js';

// Horário de Brasília legível para o modelo (o banco guarda em UTC).
// Formato curto e sem ambiguidade para o modelo repetir: "18/11 às 16:54".
export function brt(iso) {
  if (!iso) return null;
  const p = Object.fromEntries(new Intl.DateTimeFormat('pt-BR', { timeZone: config.fusoHorario, day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date(iso)).map(x => [x.type, x.value]));
  return p.day + '/' + p.month + ' às ' + p.hour + ':' + p.minute;
}
export const r2 = v => (v === null || v === undefined ? null : Math.round(Number(v) * 100) / 100);
// Algarismos significativos: os valores da bancada são muito pequenos em kWh e m³ (ex.: 0,000067).
export const sig = v => (v === null || v === undefined || !Number.isFinite(Number(v)) ? null : Number(Number(v).toPrecision(4)));
// Dia civil AAAA-MM-DD como "08/12/2026" (data do fechamento D-1).
export const dataBr = dia => (typeof dia === 'string' && /^\d{4}-\d{2}-\d{2}/.test(dia) ? dia.slice(8, 10) + '/' + dia.slice(5, 7) + '/' + dia.slice(0, 4) : null);
