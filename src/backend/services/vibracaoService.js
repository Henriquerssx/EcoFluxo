// Cartão de vibração (GET /api/vibracao): para cada ar-condicionado (ativo de climatização), a leitura
// atual do MPU-6050 (resultante e eixos), os limites que valem (cadastro da gestão ou padrão) e a série
// das últimas horas. O técnico vê só os ativos dos prédios dele.
import { config } from '../config/index.js';
import * as ativosRepo from '../repositories/ativoRepository.js';
import * as dispositivosRepo from '../repositories/dispositivoRepository.js';
import * as telemetriaRepo from '../repositories/telemetriaRepository.js';
import * as alertasRepo from '../repositories/alertaRepository.js';
import { dispositivoDoAtivo, heartbeatDe, siteDoAtivo } from '../models/ativo.js';
import { grupoDoAtivo } from '../models/consolidacao.js';
import { JANELA_MIN, TIPOS_VIBRACAO, horasPedidas, leituraAtual, limiaresVibracao, serieEmJanelas } from '../models/vibracao.js';

const falha = (mensagem, status) => Object.assign(new Error(mensagem), { status });
const LEITURAS_POR_HORA = 360;   // uma leitura a cada 10 s (firmware: INTERVALO_MS)

export async function montarVibracao(usuario, query = {}) {
  const horas = horasPedidas(query.horas);
  if (horas === null) throw falha('Período inválido: use 1, 6 ou 24 horas.', 400);
  const agoraMs = Date.now();
  const [todos, dispositivos, cadastrados] = await Promise.all([
    ativosRepo.listarComLocal(), dispositivosRepo.listarAtivos(), alertasRepo.listarLimiares().catch(() => []),
  ]);
  const predios = usuario?.perfil === 'tecnico' ? new Set(usuario.predios ?? []) : null;
  const ativos = todos.filter(a => grupoDoAtivo(a) === 'climatizacao' && (!predios || predios.has(siteDoAtivo(a))));
  const ids = ativos.map(a => a.id);
  const desdeIso = new Date(agoraMs - horas * 3600000).toISOString();
  const [ultimas, serie] = await Promise.all([
    telemetriaRepo.ultimasDosAtivosDe(ids, TIPOS_VIBRACAO, 40 * ids.length),
    telemetriaRepo.leiturasValidasDosAtivos(ids, 'vibracao_rms', desdeIso, (horas * LEITURAS_POR_HORA + 60) * ids.length),
  ]);
  const codigo = new Map(dispositivos.map(d => [d.id, d.device_code]));
  return {
    atualizadoEm: new Date(agoraMs).toISOString(),
    horas, janelaMin: JANELA_MIN[horas],
    ativos: ativos.map(a => {
      const atual = leituraAtual(ultimas.filter(l => l.asset_id === a.id));
      const disp = dispositivoDoAtivo(a, dispositivos);
      const heartbeatS = heartbeatDe(disp, config.ciclosHeartbeat, config.heartbeatPadraoS);
      return {
        id: a.id, codigo: a.asset_code, nome: a.name, site: siteDoAtivo(a), local: a.locations?.name ?? '',
        limiares: limiaresVibracao(a, cadastrados),
        atual: atual ? {
          valor: atual.valor, eixos: atual.eixos, status: atual.status, em: atual.em, sensor: atual.sensor,
          dispositivo: codigo.get(atual.deviceId) ?? '',
          // Sem leitura nova dentro do heartbeat (3 ciclos): o valor é o último recebido, não o de agora.
          semSinal: agoraMs - Date.parse(atual.em) > heartbeatS * 1000,
        } : null,
        serie: serieEmJanelas(serie.filter(l => l.asset_id === a.id), JANELA_MIN[horas]),
      };
    }),
  };
}
