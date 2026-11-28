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
  volume_periodo: { nome: 'Volume no ciclo', grupo: 'agua' },
  volume_acumulado: { nome: 'Volume acumulado', grupo: 'agua' },
  sinal_vazamento: { nome: 'Sinal de vazamento', grupo: 'agua' },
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

const UNIDADE: Record<string, string> = { C: '°C', un: '' };

/** Valor com unidade, como no painel: "24,6 °C", "Não", "3". */
export function valorLeitura(l: Pick<Leitura, 'valor' | 'unidade'>) {
  if (l.unidade === 'bool') return l.valor ? 'Sim' : 'Não';
  const u = UNIDADE[l.unidade] ?? l.unidade;
  return fAuto(l.valor) + (u ? ' ' + u : '');
}
