// Dados das visões do Consultor(a) ESG e do Técnico(a) de manutenção (RF01).
// Cada perfil recebe só o que a tela dele mostra.
import { montarVisaoGeral } from '../services/visaoGeralService.js';
import { montarAtivos } from '../services/ativosService.js';
import { montarAlertas } from '../services/alertasService.js';
import { montarComparacao } from '../services/comparacaoService.js';

/** GET /api/indicadores (consultor): consumo de energia e água das últimas 24 h, hora a hora. */
export async function obterIndicadores(req, res, next) {
  try {
    const d = await montarVisaoGeral('all');
    res.json({ atualizadoEm: d.atualizadoEm, sites: d.sites, totais: d.totais, energia: d.energia, agua: d.agua, diagnostico: d.diagnostico, leituras24h: d.leituras24h, dispositivos: d.dispositivos });
  } catch (err) {
    next(err);
  }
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

/** GET /api/comparacao?dias=7|30 (consultor): consumo e intensidade por área ou por colaborador de cada edifício. */
export async function obterComparacao(req, res, next) {
  try {
    res.json(await montarComparacao(Number(req.query.dias) || 30));
  } catch (err) {
    next(err);
  }
}
