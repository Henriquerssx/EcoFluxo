// Dados das visões do Consultor(a) ESG e do Técnico(a) de manutenção (RF01).
// Cada perfil recebe só o que a tela dele mostra.
import { montarVisaoGeral } from '../services/visaoGeralService.js';
import { fichaDoAlerta, iniciarAtendimento, montarCampo, resolver } from '../services/campoService.js';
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

/** GET /api/campo (técnico): fila de alertas abertos dos prédios dele e estado de cada ativo. */
export async function obterCampo(req, res, next) {
  try {
    res.json(await montarCampo(req.usuario));
  } catch (err) {
    next(err);
  }
}

/** GET /api/campo/alertas/:id: ficha técnica do ativo e histórico do alerta. */
export async function obterFicha(req, res, next) {
  try {
    res.json(await fichaDoAlerta(req.params.id, req.usuario));
  } catch (err) {
    next(err);
  }
}

/** POST /api/campo/alertas/:id/atendimento: aberto -> em atendimento. */
export async function iniciar(req, res, next) {
  try {
    res.json(await iniciarAtendimento(req.params.id, req.usuario, req));
  } catch (err) {
    next(err);
  }
}

/** POST /api/campo/alertas/:id/resolver: em atendimento -> resolvido, com a correção e a OS. */
export async function resolverAlerta(req, res, next) {
  try {
    res.json(await resolver(req.params.id, req.usuario, req.body, req));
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
