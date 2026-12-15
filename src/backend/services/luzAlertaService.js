// Luz de alerta do aparelho comandada pelo painel (CT56). Normalmente quem acende e apaga a luz é o motor
// de alertas (acende quando nasce um alerta, apaga quando não sobra nenhum aberto). Esta camada deixa a
// gestão de facilities acender e apagar a luz à distância para testar o caminho completo
// (painel -> backend -> broker MQTT -> ESP32) e depois devolver ao automático.
// O comando é o mesmo do motor: {"comando":"led_alerta","acao":"ligar"|"desligar"} em {base}/comando,
// retido no broker (o aparelho recebe ao reconectar). A tela informa se o broker confirmou o recebimento
// (PUBACK); o aparelho não devolve confirmação de execução, então a prova final é olhar a luz.
import { config } from '../config/index.js';
import * as dispositivosRepo from '../repositories/dispositivoRepository.js';
import * as ativosRepo from '../repositories/ativoRepository.js';
import * as alertasRepo from '../repositories/alertaRepository.js';
import { heartbeatDe } from '../models/ativo.js';
import { TIPOS_AVISO } from '../models/alerta.js';
import { prefixoMqtt } from './motorAlertasService.js';
import { publicarConfirmado } from './mqttService.js';
import { emitir } from './eventosService.js';
import { ultimoToque } from './botaoService.js';

export const ACOES_LUZ = ['ligar', 'desligar', 'automatico'];
const ultimos = new Map();   // device_id -> último comando manual { acao, enviada, em, por, entregue, erro, topico }
const falha = (mensagem, status) => Object.assign(new Error(mensagem), { status });

/** O que o motor de alertas mandaria agora: acesa com algum alerta aberto no aparelho (avisos não contam). */
const estadoAutomatico = (abertos, deviceId) => (abertos.some(a => a.device_id === deviceId && !TIPOS_AVISO.includes(a.tipo_medicao)) ? 'ligar' : 'desligar');

/** GET /api/luz-alerta: aparelhos, se estão comunicando, o estado pelos alertas, o último comando manual e o último toque no botão. */
export async function situacaoLuz(agoraMs = Date.now()) {
  const [disp, ativos, abertos] = await Promise.all([dispositivosRepo.listarAtivos(), ativosRepo.listarComLocal(), alertasRepo.listarAbertos()]);
  const ativoPorId = new Map(ativos.map(a => [a.id, a]));
  const lista = [];
  for (const d of disp) {
    const prefixo = await prefixoMqtt(d).catch(() => null);
    const limiteMs = heartbeatDe(d, config.ciclosHeartbeat, config.heartbeatPadraoS) * 1000;
    lista.push({
      dispositivo: d.device_code,
      ativo: ativoPorId.get(d.asset_id)?.name ?? null,
      topico: prefixo ? prefixo + '/comando' : null,
      ultimaComunicacao: d.last_ping ?? null,
      comunicando: !!d.last_ping && agoraMs - Date.parse(d.last_ping) <= limiteMs,
      automatico: estadoAutomatico(abertos, d.id),
      alertasAbertos: abertos.filter(a => a.device_id === d.id && !TIPOS_AVISO.includes(a.tipo_medicao)).length,
      ultimoComando: ultimos.get(d.id) ?? null,
      // Último toque no botão da bancada (evento/botao), para conferir pela tela que o toque chegou.
      ultimoToque: ultimoToque(d.device_code),
    });
  }
  return { dispositivos: lista };
}

/**
 * POST /api/luz-alerta { dispositivo, acao }: acende ('ligar'), apaga ('desligar') ou devolve ao estado
 * dos alertas ('automatico'). Responde com o que foi enviado e se o broker confirmou.
 */
export async function comandarLuz({ dispositivo, acao } = {}, usuario) {
  if (!ACOES_LUZ.includes(acao)) throw falha('Ação inválida: use ligar, desligar ou automatico.', 400);
  if (typeof dispositivo !== 'string' || !dispositivo.trim() || dispositivo.length > 50) throw falha('Dispositivo inválido.', 400);
  const d = (await dispositivosRepo.listarAtivos()).find(x => x.device_code === dispositivo);
  if (!d) throw falha('Dispositivo não encontrado.', 404);
  const prefixo = await prefixoMqtt(d);
  if (!prefixo) throw falha('Tópico MQTT do dispositivo desconhecido: ele ainda não mandou leitura desde que o backend ligou.', 409);
  const enviada = acao === 'automatico' ? estadoAutomatico(await alertasRepo.listarAbertos(), d.id) : acao;
  const topico = prefixo + '/comando';
  const r = await publicarConfirmado(topico, { comando: 'led_alerta', acao: enviada }, { retain: true });
  const registro = { acao, enviada, em: new Date().toISOString(), por: usuario?.nome ?? usuario?.email ?? 'Gestão', entregue: r.ok, erro: r.erro ?? null, topico };
  ultimos.set(d.id, registro);
  console.log('[luz de alerta] ' + d.device_code + ': ' + acao + (acao === 'automatico' ? ' (' + enviada + ')' : '') + ' por ' + registro.por + (r.ok ? '; broker confirmou' : '; não entregue: ' + r.erro));
  emitir('luz_alerta', { dispositivo: d.device_code, acao, enviada, entregue: r.ok, em: registro.em });
  if (!r.ok) throw Object.assign(falha('Comando não entregue ao broker: ' + r.erro + '.', 503), { registro });
  return registro;
}

/** Só para os testes. */
export const _reiniciar = () => ultimos.clear();
