// Leitura objetiva de um alerta para a ficha (gestor e técnico): o valor no disparo, o valor agora
// (a mesma medição, na leitura mais recente), a faixa configurada com a referência normativa e, quando
// o nível veio do escalonamento e não do valor, o motivo. As demais leituras do ativo ficam à parte.
import type { FichaAlerta } from './tipos';
import { fAuto } from './formato';
import { valorLeitura } from './medicoes';

const UN: Record<string, string> = { C: '°C', bool: '', un: '' };

export function leituraDoAlerta(f: FichaAlerta) {
  const a = f.alerta, l = f.limiar;
  const un = a.leitura ? UN[a.leitura.unidade] ?? a.leitura.unidade : '';
  const comFaixa = !!l && a.categoria !== 'aviso' && a.categoria !== 'comunicacao' && a.medicao !== 'vazamento_detectado';
  const sinal = l?.sentido === 'abaixo' ? '<' : '≥';
  const comUn = (v: number) => fAuto(v) + (un ? ' ' + un : '');
  const faixa = comFaixa && l ? [l.atencao !== null ? 'Atenção ' + sinal + ' ' + comUn(l.atencao) : null, l.critico !== null ? 'Crítico ' + sinal + ' ' + comUn(l.critico) : null].filter(Boolean).join(' · ') : null;
  const primeiro = l ? l.atencao ?? l.critico : null;
  const passa = (v: number, lim: number | null) => (lim === null ? false : l?.sentido === 'abaixo' ? v < lim : v >= lim);

  // Agora: a leitura mais recente da mesma medição (falha de sensor não diz se voltou ao normal).
  const atual = f.leituras.find((x) => x.medicao === a.medicao) ?? null;
  const agora = atual ? {
    texto: valorLeitura(atual), em: atual.em, falha: atual.status === 'STATUS_SENSOR_FAULT',
    dentro: atual.status === 'STATUS_SENSOR_FAULT' || !comFaixa ? null : !passa(atual.valor, primeiro),
  } : null;

  // Crítico pelo tempo sem atendimento (RF08), e não pelo valor.
  const criticoPorTempo = a.escalonado && a.nivel === 'critico' && comFaixa && !!a.leitura && !passa(a.leitura.valor, l?.critico ?? null);

  return {
    disparo: a.leitura && a.categoria !== 'aviso' && a.categoria !== 'comunicacao' ? valorLeitura(a.leitura) : null,
    limite: comFaixa && primeiro !== null ? comUn(primeiro) : null,
    faixa,
    fonte: l?.fonte ?? null,
    agora,
    criticoPorTempo,
    outras: f.leituras.filter((x) => x !== atual),
  };
}
