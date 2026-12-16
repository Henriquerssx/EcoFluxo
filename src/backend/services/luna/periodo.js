// Luna: período de referência dos dados de cada resposta (SP05).
import { montarAtivos } from '../ativosService.js';
import * as telemetriaRepo from '../../repositories/telemetriaRepository.js';
import { brt } from './formato.js';
import { doEscopo } from './ferramentas.js';

/**
 * Horário da última leitura recebida. O técnico vê só a dos prédios dele: a última comunicação dos ativos
 * do escopo (a mesma da tela de Ativos). Os outros perfis: a leitura mais recente da plataforma. Sem banco: null.
 */
export async function ultimaLeituraDe(usuario) {
  try {
    if (usuario?.perfil === 'tecnico') {
      const horarios = (await montarAtivos()).ativos.filter(a => doEscopo(usuario, a.site)).map(a => a.ultimaComunicacao).filter(Boolean);
      return horarios.length ? horarios.reduce((m, x) => (Date.parse(x) > Date.parse(m) ? x : m)) : null;
    }
    return (await telemetriaRepo.ultimaLeitura?.()) ?? null;
  } catch {
    return null;
  }
}

/**
 * Período dos dados usados na resposta, nos dois formatos definidos pelo grupo (SP05):
 *   - tempo real, com o horário da última leitura: "Tempo real · última leitura 09/12 às 14:30". Os
 *     indicadores ESG são calculados das leituras até agora, então também são tempo real, com a janela:
 *     "Tempo real · últimos 30 dias · última leitura 09/12 às 14:30";
 *   - consolidado D-1, com a data: "Consolidado D-1 · 08/12/2026".
 * Uma resposta que usou os dois (ex.: ontem e agora) mostra os dois selos.
 * @returns {{ tipo: 'tempo_real'|'consolidado', rotulo: string }[]}
 */
export function periodoDe(usadas, resultados, ultimaIso) {
  const periodos = [];
  const esg = resultados.indicadores_esg;
  if (usadas.some(n => n !== 'fechamento_d1') || !usadas.length) {
    const janela = esg?.periodo_dias ? ' · últimos ' + esg.periodo_dias + ' dias' : '';
    periodos.push({ tipo: 'tempo_real', rotulo: 'Tempo real' + janela + (ultimaIso ? ' · última leitura ' + brt(ultimaIso) : ' · nenhuma leitura recebida ainda') });
  }
  const fd = resultados.fechamento_d1;
  if (fd?.dia) periodos.push({ tipo: 'consolidado', rotulo: 'Consolidado D-1 · ' + fd.dia });
  return periodos;
}
