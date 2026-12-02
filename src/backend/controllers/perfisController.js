// Dados das telas de indicadores e comparação (consultor(a) ESG e gestor(a) de facilities) e da fila do
// técnico(a) de manutenção (RF01, Quadro 3). Cada rota devolve só o que a tela dela mostra.
import { montarVisaoGeral } from '../services/visaoGeralService.js';
import { fichaDoAlerta, iniciarAtendimento, montarCampo, resolver } from '../services/campoService.js';
import { montarComparacao } from '../services/comparacaoService.js';
import { validarFatura } from '../services/faturaService.js';
import { chaveDoPedido, conferirAutor, umaVez } from '../services/idempotenciaService.js';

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
    conferirAutor(req);   // ação offline reenviada: só pela conta que a criou
    const { resultado, repetido } = await umaVez(chaveDoPedido(req), req.usuario.id + '|atendimento|' + req.params.id, () => iniciarAtendimento(req.params.id, req.usuario, req));
    res.json(repetido ? { ...resultado, repetido: true } : resultado);
  } catch (err) {
    next(err);
  }
}

/** POST /api/campo/alertas/:id/resolver: em atendimento -> resolvido, com a correção e a OS. */
export async function resolverAlerta(req, res, next) {
  try {
    conferirAutor(req);
    const { resultado, repetido } = await umaVez(chaveDoPedido(req), req.usuario.id + '|resolver|' + req.params.id, () => resolver(req.params.id, req.usuario, req.body, req));
    res.json(repetido ? { ...resultado, repetido: true } : resultado);
  } catch (err) {
    next(err);
  }
}

/** POST /api/faturas/validar (consultor): confere a fatura contra a medição e a tarifa contratada. */
export async function conferirFatura(req, res, next) {
  try {
    res.json(await validarFatura(req.body));
  } catch (err) {
    next(err);
  }
}

/** GET /api/comparacao?dias=7|30|90 (consultor): indicadores ESG de cada edifício no período (RF12, RN05, RN08). */
export async function obterComparacao(req, res, next) {
  try {
    res.json(await montarComparacao(Number(req.query.dias) || 30));
  } catch (err) {
    next(err);
  }
}
