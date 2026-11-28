// Limites de alerta (RF08, Quadro 3: cadastro de limiares é do gestor(a) de facilities).
// Para cada ativo e cada medição monitorada, a gestão define até onde a leitura é normal (limite de
// atenção), a partir de quando o alerta é crítico, o prazo de escalonamento e a janela sem repetição.
// Os valores vão para asset_thresholds, no local do ativo, e o motor de alertas passa a usá-los na
// próxima leitura. Sem cadastro, valem os padrões das normas (models/regrasAlerta.js).
import * as alertasRepo from '../repositories/alertaRepository.js';
import * as ativosRepo from '../repositories/ativoRepository.js';
import { auditar } from './auditoriaService.js';
import { recarregarLimiares } from './motorAlertasService.js';
import { grupoDoAtivo } from '../models/consolidacao.js';
import { siteDoAtivo } from '../models/ativo.js';
import { CONFIGURAVEIS, LIMIARES_PADRAO, REARME_MIN, limiteFisicoPara, UNIDADE_DA_MEDICAO, cadastroDo, categoriaDa, erroDaFaixa, limiaresPara } from '../models/regrasAlerta.js';
import { esquemaIdAlerta, esquemaLimite } from '../models/sessao.js';

const falha = (mensagem, status) => Object.assign(new Error(mensagem), { status });
const ORDEM_GRUPO = { climatizacao: 0, energia: 1, agua: 2, presenca: 3 };

/** GET /api/limites: limites que valem agora, por ativo e medição, com a origem de cada um. */
export async function montarLimites() {
  const [ativos, cadastrados] = await Promise.all([ativosRepo.listarComLocal(), alertasRepo.listarLimiares()]);
  const nomes = await alertasRepo.nomesDosUsuarios([...new Set(cadastrados.map(l => l.updated_by).filter(Boolean))]);
  const lista = ativos
    .map(ativo => ({ ativo, grupo: grupoDoAtivo(ativo) }))
    .filter(x => CONFIGURAVEIS[x.grupo])
    .sort((a, b) => (ORDEM_GRUPO[a.grupo] ?? 9) - (ORDEM_GRUPO[b.grupo] ?? 9) || a.ativo.name.localeCompare(b.ativo.name, 'pt-BR'));
  return {
    atualizadoEm: new Date().toISOString(),
    ativos: lista.map(({ ativo, grupo }) => ({
      id: ativo.id, codigo: ativo.asset_code, nome: ativo.name, grupo,
      local: [...new Set([siteDoAtivo(ativo), ativo.locations?.name].filter(Boolean))].join(' · '),
      medicoes: CONFIGURAVEIS[grupo].map(tipo => {
        const cad = cadastroDo(ativo, tipo, cadastrados);
        const faixas = limiaresPara(ativo, tipo, cadastrados);
        return {
          medicao: tipo, categoria: categoriaDa(tipo), unidade: UNIDADE_DA_MEDICAO[tipo],
          faixas: faixas.map(f => ({ sentido: f.sentido, atencao: f.atencao, critico: f.critico, origem: f.origem, fonte: f.fonte })),
          ackMin: faixas[0]?.ackMin ?? 30, supressaoMin: faixas[0]?.supressaoMin ?? REARME_MIN,
          cadastrado: !!cad, atualizadoEm: cad?.updated_at ?? null, atualizadoPor: cad?.updated_by ? nomes.get(cad.updated_by) ?? 'Gestão' : null,
          padrao: LIMIARES_PADRAO.filter(l => l.grupo === grupo && l.tipo === tipo).map(l => ({ sentido: l.sentido, atencao: l.atencao, critico: l.critico, fonte: l.fonte })),
        };
      }),
    })),
  };
}

async function ativoEMedicao(ativoId, tipo) {
  if (!esquemaIdAlerta.safeParse(ativoId).success) throw falha('Ativo não encontrado.', 404);
  const ativo = (await ativosRepo.listarComLocal()).find(a => a.id === ativoId);
  if (!ativo) throw falha('Ativo não encontrado.', 404);
  if (!ativo.location_id) throw falha('Este ativo não tem local cadastrado.', 409);
  if (!(CONFIGURAVEIS[grupoDoAtivo(ativo)] ?? []).includes(tipo)) throw falha('Esta medição não é monitorada neste ativo.', 400);
  return ativo;
}

const resumo = l => (l ? { atencao: l.attention_threshold === null ? null : Number(l.attention_threshold), critico: l.critical_threshold === null ? null : Number(l.critical_threshold), ackMin: l.ack_timeout_minutes, supressaoMin: l.hysteresis_minutes } : null);

/** PUT /api/limites/:ativoId/:medicao: grava o limite do ativo (no local dele) e audita antes/depois. */
export async function salvarLimite(usuario, ativoId, tipo, corpo, req) {
  const r = esquemaLimite.safeParse(corpo ?? {});
  if (!r.success) throw falha(r.error.issues[0]?.message ?? 'Dados inválidos.', 400);
  const ativo = await ativoEMedicao(ativoId, tipo);
  const v = tipo === 'vazamento_detectado' ? { ...r.data, sentido: 'acima', atencao: null, critico: 1 } : r.data;
  const erro = erroDaFaixa(v, tipo);
  if (erro) throw falha(erro, 400);
  // Um limite fora da faixa física do sensor nunca dispararia (a leitura vira falha de sensor, RN08).
  const [min, max] = limiteFisicoPara(ativo, tipo, await alertasRepo.listarLimiares());
  const fora = [v.atencao, v.critico].find(x => x !== null && x !== undefined && ((min !== null && x < min) || (max !== null && x > max)));
  if (fora !== undefined && tipo !== 'vazamento_detectado') {
    throw falha('O limite ' + fora + ' está fora da faixa que o sensor mede (' + (min ?? '−∞') + ' a ' + (max ?? '∞') + '): ele nunca dispararia.', 400);
  }
  const antes = cadastroDo(ativo, tipo, (await alertasRepo.listarLimiares()).filter(l => l.location_id === ativo.location_id));
  const salvo = await alertasRepo.salvarLimiar({
    location_id: ativo.location_id, asset_type: ativo.asset_type, tipo_medicao: tipo, unidade: UNIDADE_DA_MEDICAO[tipo],
    attention_threshold: v.atencao, critical_threshold: v.critico, ack_timeout_minutes: v.ackMin, hysteresis_minutes: v.supressaoMin,
    updated_by: usuario.id, updated_at: new Date().toISOString(),
  });
  recarregarLimiares();
  await auditar(req, { usuarioId: usuario.id, acao: 'THRESHOLD_UPDATED', resultado: 'SUCCESS', detalhes: { ativo: ativo.asset_code, tipo, sentido: v.sentido, antes: resumo(antes), depois: resumo(salvo) } });
  return { ok: true };
}

/** DELETE /api/limites/:ativoId/:medicao: apaga o cadastro do local e volta a valer o padrão. */
export async function restaurarPadrao(usuario, ativoId, tipo, req) {
  const ativo = await ativoEMedicao(ativoId, tipo);
  const removidos = await alertasRepo.removerLimiar(ativo.location_id, ativo.asset_type, tipo);
  recarregarLimiares();
  if (removidos) await auditar(req, { usuarioId: usuario.id, acao: 'THRESHOLD_RESET', resultado: 'SUCCESS', detalhes: { ativo: ativo.asset_code, tipo } });
  return { ok: true };
}
