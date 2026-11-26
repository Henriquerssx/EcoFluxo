// Central de alertas: lista os alertas gravados na tabela alerts. A geração fica com o motor de
// alertas (motorAlertasService.js); o atendimento, com o técnico (campoService.js).
import * as ativosRepo from '../repositories/ativoRepository.js';
import * as alertasRepo from '../repositories/alertaRepository.js';
import { siteDoAtivo } from '../models/ativo.js';
import { nivelDoAlerta } from '../models/alerta.js';
import { CATEGORIAS, categoriaDa } from '../models/regrasAlerta.js';

const DIAS = 30;

export async function montarAlertas() {
  const agoraMs = Date.now();
  const [ativos, alertas] = await Promise.all([ativosRepo.listarComLocal(), alertasRepo.listarRecentes(new Date(agoraMs - DIAS * 86400000).toISOString())]);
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
      local: [...new Set([at ? siteDoAtivo(at) : '', at?.locations?.name, at?.locations?.floor_sector].filter(Boolean))].join(' · '),
      medicao: a.tipo_medicao,
      categoria: categoriaDa(a.tipo_medicao),
      nomeCategoria: CATEGORIAS[categoriaDa(a.tipo_medicao)],
      leitura: a.measured_value === null || a.measured_value === undefined ? null : { valor: Number(a.measured_value), unidade: a.unidade },
      nivel: nivelDoAlerta(a),
      situacao: a.status,
      escalonado: !!a.escalated_to_critical,
      criadoEm: a.created_at,
      reconhecidoEm: a.acknowledged_at,
      haMin: Math.max(0, Math.floor((agoraMs - new Date(a.created_at).getTime()) / 60000)),
    };
  });
  // Mais grave primeiro; na mesma severidade, Tier 1 primeiro (RN03); depois o mais recente.
  lista.sort((x, y) => (x.nivel === 'critico' ? 0 : 1) - (y.nivel === 'critico' ? 0 : 1) || (y.tier1 ? 1 : 0) - (x.tier1 ? 1 : 0) || x.haMin - y.haMin);
  return { atualizadoEm: new Date(agoraMs).toISOString(), dias: DIAS, alertas: lista };
}
