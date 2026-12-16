// Regras do cartão de vibração (components/CartaoVibracao.tsx): faixa da leitura frente aos limites
// que valem para o ativo (mesma regra do motor de alertas do backend: "acima" a partir do limite),
// situação do cartão e os textos por perfil. Funções puras, testadas em lib/vibracao.test.ts.
import type { LeituraVibracao, VibracaoAtivo } from './tipos';
import { fDec, partesBrt } from './formato';

export type FaixaVibracao = 'normal' | 'atencao' | 'critico';
export type PerfilVibracao = 'gestor' | 'tecnico';
type Limiares = VibracaoAtivo['limiares'];

/** Faixa de um valor em g: Crítico a partir do limite crítico, Atenção a partir do de atenção. */
export function faixaVibracao(valor: number, l: Limiares): FaixaVibracao {
  if (l.critico !== null && valor >= l.critico) return 'critico';
  if (l.atencao !== null && valor >= l.atencao) return 'atencao';
  return 'normal';
}

export type SituacaoVibracao =
  | { tipo: 'vazio' }
  | { tipo: 'falha'; em: string; semSinal: boolean }
  | { tipo: 'leitura'; faixa: FaixaVibracao; valor: number; em: string; semSinal: boolean };

/** O que o cartão mostra: sem leituras, falha do sensor ou a leitura com a faixa. */
export function situacaoVibracao(a: Pick<VibracaoAtivo, 'atual' | 'limiares'>): SituacaoVibracao {
  const l = a.atual;
  if (!l) return { tipo: 'vazio' };
  if (l.status === 'STATUS_SENSOR_FAULT' || l.valor === null || !Number.isFinite(l.valor)) return { tipo: 'falha', em: l.em, semSinal: l.semSinal };
  return { tipo: 'leitura', faixa: faixaVibracao(l.valor, a.limiares), valor: l.valor, em: l.em, semSinal: l.semSinal };
}

/** Precisa de atenção (para mostrar o cartão na tela inicial do técnico): Atenção, Crítico ou falha. */
export const vibracaoForaDoNormal = (s: SituacaoVibracao) => s.tipo === 'falha' || (s.tipo === 'leitura' && s.faixa !== 'normal');

/** Valor em g com 3 casas ("0,512"); sem valor, "—". */
export const fG = (v: number | null | undefined) => (v === null || v === undefined || !Number.isFinite(v) ? '—' : fDec(v, 3));

/** Eixos lidos no mesmo ciclo: "X 0,100 · Y 0,200 · Z 0,580 g"; sem nenhum eixo, null. */
export function textoEixos(e: LeituraVibracao['eixos']): string | null {
  if (e.x === null && e.y === null && e.z === null) return null;
  return 'X ' + fG(e.x) + ' · Y ' + fG(e.y) + ' · Z ' + fG(e.z) + ' g';
}

/** Partes da faixa configurada, cada uma traduzida à parte: ["Atenção a partir de 0,500 g", "Crítico a partir de 1,000 g"]. */
export function partesFaixa(l: Limiares): string[] {
  return [
    l.atencao !== null ? 'Atenção a partir de ' + fG(l.atencao) + ' g' : null,
    l.critico !== null ? 'Crítico a partir de ' + fG(l.critico) + ' g' : null,
  ].filter((x): x is string => !!x);
}

/** Linha curta do que fazer, por perfil: técnico com a ação; gestão com o status e a prioridade. */
export function mensagemVibracao(s: SituacaoVibracao, perfil: PerfilVibracao): string {
  const tec = perfil === 'tecnico';
  if (s.tipo === 'vazio') return tec ? 'Confira se o MPU-6050 está ligado ao ESP32.' : 'Confira se o sensor MPU-6050 está ligado ao aparelho.';
  if (s.tipo === 'falha') return tec ? 'Confira o cabo do MPU-6050 no ESP32.' : 'Leitura fora dos totais. Peça ao técnico para conferir o sensor.';
  if (s.faixa === 'critico') return tec ? 'Inspecione o motor e o ventilador agora.' : 'Prioridade alta: acione a manutenção.';
  if (s.faixa === 'atencao') return tec ? 'Confira a fixação e os parafusos da carcaça.' : 'Acompanhe: o técnico recebe o alerta.';
  return tec ? 'Sem ação necessária.' : 'Dentro da faixa normal.';
}

/** Limite superior do eixo Y: cobre a série e o limite crítico, com folga de 10 %. */
export function topoEscala(serie: { valor: number }[], l: Limiares): number {
  const maior = Math.max(0, ...serie.map((p) => p.valor), l.critico ?? 0, l.atencao ?? 0);
  return Math.max(0.1, maior * 1.1);
}

/** Rótulo da janela no gráfico e na tabela: "14:20" (BRT). */
export const horaJanela = (iso: string) => { const p = partesBrt(iso); return p.hora + ':' + p.minuto; };
