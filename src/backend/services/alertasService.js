// Central de alertas e avisos (gestor): o que está na tabela alerts nos últimos 30 dias, separado em
// alertas (falhas e anomalias) e avisos (comunicação e avisos da gestão), com severidade, ativo,
// prédio e horário. A geração fica com o motor de alertas (motorAlertasService.js); o atendimento,
// com o técnico (campoService.js).
import * as ativosRepo from '../repositories/ativoRepository.js';
import * as alertasRepo from '../repositories/alertaRepository.js';
import { siteDoAtivo } from '../models/ativo.js';
import { leituraDoAlerta, nivelDoAlerta, prioridade, tipoDoAlerta } from '../models/alerta.js';
import { grupoDoAtivo } from '../models/consolidacao.js';
import { CATEGORIAS, categoriaDa, escalonaEm, prazoConfirmacaoMin } from '../models/regrasAlerta.js';

const DIAS = 30;

export async function montarAlertas() {
  const agoraMs = Date.now();
  const [ativos, alertas, cadastrados] = await Promise.all([
    ativosRepo.listarComLocal(), alertasRepo.listarRecentes(new Date(agoraMs - DIAS * 86400000).toISOString()),
    // Prazo de confirmação de cada limite (contador do escalonamento). Sem os limites, vale o padrão de 30 min.
    alertasRepo.listarLimiares().catch(() => []),
  ]);
  const ativoPorId = new Map(ativos.map(a => [a.id, a]));
  const lista = alertas.map(a => {
    const at = ativoPorId.get(a.asset_id);
    return {
      id: a.id,
      titulo: a.title,
      mensagem: a.message,
      ativo: at?.name ?? 'Ativo',
      codigo: at?.asset_code ?? '',
      tier1: !!at?.is_tier_1,
      hvac: !!at && grupoDoAtivo(at) === 'climatizacao',
      tipo: tipoDoAlerta(a.tipo_medicao),
      predio: at ? siteDoAtivo(at) : '',
      local: [...new Set([at ? siteDoAtivo(at) : '', at?.locations?.name, at?.locations?.floor_sector].filter(Boolean))].join(' · '),
      medicao: a.tipo_medicao,
      categoria: categoriaDa(a.tipo_medicao),
      nomeCategoria: CATEGORIAS[categoriaDa(a.tipo_medicao)],
      leitura: leituraDoAlerta(a),
      nivel: nivelDoAlerta(a),
      situacao: a.status,
      escalonado: !!a.escalated_to_critical,
      criadoEm: a.created_at,
      reconhecidoEm: a.acknowledged_at,
      resolvidoEm: a.resolved_at,
      haMin: Math.max(0, Math.floor((agoraMs - new Date(a.created_at).getTime()) / 60000)),
      // Contador do escalonamento (SP05): instante em que sobe para Crítico se ninguém confirmar.
      escalonaEm: escalonaEm(a, prazoConfirmacaoMin(at, a.tipo_medicao, cadastrados)),
    };
  });
  // Abertos antes dos resolvidos; depois a ordem de atendimento (Crítico, HVAC, Tier 1) e o mais recente.
  lista.sort((x, y) => (x.situacao === 'RESOLVIDO' ? 1 : 0) - (y.situacao === 'RESOLVIDO' ? 1 : 0) || prioridade(x, y) || x.haMin - y.haMin);
  return { atualizadoEm: new Date(agoraMs).toISOString(), dias: DIAS, alertas: lista };
}
