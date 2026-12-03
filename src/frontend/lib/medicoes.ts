// Nome e formato de cada medição publicada pelo firmware (tipo_medicao da tabela telemetry).
import type { Leitura } from './tipos';
import { fAuto } from './formato';

type Grupo = 'energia' | 'agua' | 'ambiente' | 'presenca' | 'vibracao' | 'comunicacao';

export const MEDICOES: Record<string, { nome: string; grupo: Grupo }> = {
  corrente_rms: { nome: 'Corrente', grupo: 'energia' },
  tensao_rms: { nome: 'Tensão', grupo: 'energia' },
  potencia_ativa: { nome: 'Potência ativa', grupo: 'energia' },
  energia_acumulada: { nome: 'Energia acumulada', grupo: 'energia' },
  vazao_instantanea: { nome: 'Vazão', grupo: 'agua' },
  velocidade_fluxo: { nome: 'Velocidade do fluxo', grupo: 'agua' },   // TUF-2000M (ultrassônico)
  qualidade_sinal: { nome: 'Qualidade do sinal', grupo: 'agua' },     // TUF-2000M, 0 a 99
  volume_periodo: { nome: 'Volume no ciclo', grupo: 'agua' },
  volume_acumulado: { nome: 'Volume acumulado', grupo: 'agua' },
  sinal_vazamento: { nome: 'Sinal de vazamento', grupo: 'agua' },
  horas_sem_fluxo: { nome: 'Hidrômetro sem registrar consumo', grupo: 'agua' },   // CT36: calculada pela plataforma
  vazamento_detectado: { nome: 'Vazamento detectado', grupo: 'agua' },
  temperatura_ambiente: { nome: 'Temperatura', grupo: 'ambiente' },
  umidade_relativa: { nome: 'Umidade relativa', grupo: 'ambiente' },
  passagens: { nome: 'Passagens', grupo: 'presenca' },
  vibracao_rms: { nome: 'Vibração RMS', grupo: 'vibracao' },
  vibracao_rms_x: { nome: 'Vibração RMS · eixo X', grupo: 'vibracao' },
  vibracao_rms_y: { nome: 'Vibração RMS · eixo Y', grupo: 'vibracao' },
  vibracao_rms_z: { nome: 'Vibração RMS · eixo Z', grupo: 'vibracao' },
  // Alerta de comunicação (sem leitura do dispositivo): o valor é o tempo sem leitura.
  comunicacao: { nome: 'Tempo sem leitura', grupo: 'comunicacao' },
};

/** Nome legível da medição; as não mapeadas aparecem com o próprio código, sem sublinhado. */
export const nomeMedicao = (m: string) => MEDICOES[m]?.nome ?? m.replace(/_/g, ' ');
export const grupoMedicao = (m: string): Grupo | null => MEDICOES[m]?.grupo ?? null;

// Unidades como o firmware publica -> como aparecem na tela (m3/h do TUF-2000M vira m³/h).
export const UNIDADE: Record<string, string> = { C: '°C', un: '', m3: 'm³', 'm3/h': 'm³/h', '0-99': '/ 99' };
/** Unidade para exibir. */
export const unidadeTela = (u: string) => UNIDADE[u] ?? u;

const EIXOS: Record<string, string> = { vibracao_rms_x: 'X', vibracao_rms_y: 'Y', vibracao_rms_z: 'Z' };

/**
 * Junta os eixos X, Y e Z da vibração na linha da vibração RMS do mesmo dispositivo (uma linha em vez
 * de quatro, sem perder valor). Sem a linha principal, os eixos continuam separados.
 */
export function agruparEixos<T extends { medicao: string; valor: number; unidade: string; status?: string; dispositivo?: string }>(lista: T[]): (T & { eixos?: string })[] {
  const chave = (x: T) => (x.dispositivo ?? '') + '|';
  const principais = new Set(lista.filter((x) => x.medicao === 'vibracao_rms').map(chave));
  const eixos = new Map<string, string[]>();
  for (const x of lista) {
    const e = EIXOS[x.medicao];
    if (!e || !principais.has(chave(x))) continue;
    const txt = e + ' ' + (x.status === 'STATUS_SENSOR_FAULT' ? 'falha' : fAuto(x.valor));
    eixos.set(chave(x), [...(eixos.get(chave(x)) ?? []), txt]);
  }
  return lista
    .filter((x) => !(EIXOS[x.medicao] && principais.has(chave(x))))
    .map((x) => (x.medicao === 'vibracao_rms' && eixos.has(chave(x)) ? { ...x, eixos: eixos.get(chave(x))!.sort().join(' · ') } : x));
}

/** Valor com unidade, como no painel: "24,6 °C", "Não", "3". */
export function valorLeitura(l: Pick<Leitura, 'valor' | 'unidade'>) {
  if (l.unidade === 'bool') return l.valor ? 'Sim' : 'Não';
  const u = UNIDADE[l.unidade] ?? l.unidade;
  return fAuto(l.valor) + (u ? ' ' + u : '');
}
