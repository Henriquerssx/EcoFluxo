// Dados das telas de indicadores e comparação (consultor(a) ESG e gestor(a) de facilities) e da fila do
// técnico(a) de manutenção (RF01, Quadro 3). Cada rota devolve só o que a tela dela mostra.
import { montarVisaoGeral } from '../services/visaoGeralService.js';
import { montarAtivos } from '../services/ativosService.js';
import { montarAlertas } from '../services/alertasService.js';
import { montarComparacao } from '../services/comparacaoService.js';

/**
 * GET /api/indicadores (consultor e gestor): consumo de energia e água das últimas 24 h, hora a hora.
 * Sem dados operacionais (alertas, lista de dispositivos): da conexão, só o resumo que o aviso
 * "Bancada sem conexão" precisa.
 */
export async function obterIndicadores(req, res, next) {
  try {
    const d = await montarVisaoGeral('all');
    res.json(indicadoresDe(d));
  } catch (err) {
    next(err);
  }
}

/** Projeção da Visão geral para a tela de indicadores (exportada para os testes). */
export function indicadoresDe(d) {
  const dispositivos = d.dispositivos ?? [];
  return {
    atualizadoEm: d.atualizadoEm,
    sites: d.sites.map(s => ({ nome: s.nome })),
    energia: d.energia,
    agua: d.agua,
    diagnostico: d.diagnostico,
    leituras24h: d.leituras24h,
    conexao: {
      total: dispositivos.length,
      conectados: dispositivos.filter(x => x.estado === 'conectado').length,
      ultimoContato: dispositivos.map(x => x.ultimoContato).filter(Boolean).sort().at(-1) ?? null,
    },
  };
}

/** GET /api/campo (técnico): fila de alertas não resolvidos e estado de cada ativo. */
export async function obterCampo(req, res, next) {
  try {
    const [al, at] = await Promise.all([montarAlertas(), montarAtivos()]);
    res.json({
      atualizadoEm: new Date().toISOString(),
      ciclosSemLeitura: at.ciclosSemLeitura,
      alertas: al.alertas.filter(a => a.situacao !== 'RESOLVIDO'),
      ativos: at.ativos.map(a => ({
        id: a.id, codigo: a.codigo, nome: a.nome, tipo: a.tipo, grupo: a.grupo, site: a.site, local: a.local, andar: a.andar,
        estado: a.estado, ultimaComunicacao: a.ultimaComunicacao, principal: a.principal, alertasAbertos: a.alertasAbertos,
      })),
    });
  } catch (err) {
    next(err);
  }
}

/** GET /api/comparacao?dias=7|30 (consultor e gestor): consumo de energia e água de cada edifício no período. */
export async function obterComparacao(req, res, next) {
  try {
    res.json(await montarComparacao(Number(req.query.dias) || 30));
  } catch (err) {
    next(err);
  }
}
