// Avisos da gestão para os técnicos (RF08 / RF09): o gestor(a) de facilities escreve um aviso sobre um
// ativo (por exemplo, "trocar o filtro até sexta"), que entra na fila de campo dos técnicos daquele
// prédio com o mesmo atendimento dos alertas automáticos: aberto -> em atendimento -> resolvido, com a
// correção e o número da OS da JLL. Fica na tabela alerts com tipo_medicao 'aviso' (sem leitura) e
// não escalona sozinho.
import * as alertasRepo from '../repositories/alertaRepository.js';
import * as ativosRepo from '../repositories/ativoRepository.js';
import * as dispositivosRepo from '../repositories/dispositivoRepository.js';
import { auditar } from './auditoriaService.js';
import { emitir } from './eventosService.js';
import { invalidarCache } from './visaoGeralService.js';
import { esquemaAviso } from '../models/sessao.js';
import { siteDoAtivo } from '../models/ativo.js';
import { comandoBipe } from './motorAlertasService.js';

const falha = (mensagem, status) => Object.assign(new Error(mensagem), { status });

/** POST /api/avisos */
export async function criarAviso(usuario, corpo, req) {
  const r = esquemaAviso.safeParse(corpo ?? {});
  if (!r.success) throw falha(r.error.issues[0]?.message ?? 'Dados inválidos.', 400);
  const { ativoId, nivel, titulo, mensagem } = r.data;
  const [ativos, dispositivos] = await Promise.all([ativosRepo.listarComLocal(), dispositivosRepo.listarAtivos()]);
  const ativo = ativos.find(a => a.id === ativoId);
  if (!ativo) throw falha('Ativo não encontrado.', 404);
  // alerts.device_id é obrigatório: o dispositivo do ativo ou, sem ele, o do mesmo local.
  const dispositivo = dispositivos.find(d => d.asset_id === ativo.id) ?? dispositivos.find(d => d.location_id === ativo.location_id);
  if (!dispositivo) throw falha('Este ativo não tem dispositivo cadastrado para receber avisos.', 409);
  const alerta = await alertasRepo.inserir({
    asset_id: ativo.id, device_id: dispositivo.id, tipo_medicao: 'aviso', measured_value: 0, unidade: '-',
    severity: nivel === 'critico' ? 'Crítico' : 'Atenção', status: 'PENDENTE', title: titulo, message: mensagem,
  });
  await auditar(req, { usuarioId: usuario.id, acao: 'NOTICE_CREATED', resultado: 'SUCCESS', detalhes: { alerta: alerta.id, ativo: ativo.asset_code, nivel } });
  invalidarCache();
  emitir('alerta', { id: alerta.id, evento: 'novo', tipo: 'aviso', severidade: alerta.severity, titulo, ativo: ativo.name, predio: siteDoAtivo(ativo) });
  // Aviso sonoro de 5 s no ESP32 do ativo (grupos de 2 bipes em Atenção, 3 em Crítico): quem está no
  // local percebe o aviso.
  comandoBipe(dispositivo, nivel, alerta.id)
    .catch(err => console.warn('[avisos] bipe: ' + err.message));
  return { id: alerta.id };
}
