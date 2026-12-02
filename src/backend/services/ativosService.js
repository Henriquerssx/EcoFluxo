// Tela de Ativos: cada ativo com o estado (RF07) e as leituras consolidadas dos sensores dele
// (vazão -> caixa d'água, SCT-013 -> caixa de energia, temperatura -> ar-condicionado,
// VL53L0X -> presença de pessoas). O ar-condicionado traz também, como referência, a presença de
// pessoas e o consumo de energia do mesmo local (relacionadas), sem misturar com as leituras dele.
import { config } from '../config/index.js';
import * as ativosRepo from '../repositories/ativoRepository.js';
import * as dispositivosRepo from '../repositories/dispositivoRepository.js';
import * as telemetriaRepo from '../repositories/telemetriaRepository.js';
import * as alertasRepo from '../repositories/alertaRepository.js';
import { ESTADOS, dispositivoDoAtivo, estadoDoAtivo, heartbeatDe, siteDoAtivo } from '../models/ativo.js';
import { GRUPOS, grupoDaMedicao, grupoDoAtivo } from '../models/consolidacao.js';

const LEITURAS_RECENTES = 800;   // janela para achar a última leitura de cada medição de cada ativo

export async function montarAtivos() {
  const agoraMs = Date.now();
  const [ativos, dispositivos, abertos] = await Promise.all([ativosRepo.listarComLocal(), dispositivosRepo.listarAtivos(), alertasRepo.listarAbertos()]);
  const leituras = await telemetriaRepo.ultimasDosAtivos(ativos.map(a => a.id), LEITURAS_RECENTES);
  const codigoDoDispositivo = new Map(dispositivos.map(d => [d.id, d.device_code]));

  // Última leitura de cada medição de cada ativo (as leituras vêm da mais nova para a mais antiga).
  const porAtivo = new Map(), vistas = new Set();
  for (const l of leituras) {
    const k = l.asset_id + '|' + l.tipo_medicao;
    if (vistas.has(k)) continue;
    vistas.add(k);
    if (!porAtivo.has(l.asset_id)) porAtivo.set(l.asset_id, []);
    porAtivo.get(l.asset_id).push({
      medicao: l.tipo_medicao, sensor: l.sensor_id, dispositivo: codigoDoDispositivo.get(l.device_id) ?? '',
      valor: Number(l.valor), unidade: l.unidade, status: l.status, em: l.recorded_at,
    });
  }

  const lista = ativos.map(a => {
    const grupo = grupoDoAtivo(a);
    const disp = dispositivoDoAtivo(a, dispositivos);
    const medicoes = (porAtivo.get(a.id) ?? []).sort((x, y) => {
      const ordem = m => GRUPOS[grupoDaMedicao(m)]?.medicoes.indexOf(m) ?? 99;
      return ordem(x.medicao) - ordem(y.medicao) || x.medicao.localeCompare(y.medicao);
    });
    const principal = medicoes.find(m => m.medicao === GRUPOS[grupo]?.principal) ?? medicoes[0] ?? null;
    return {
      id: a.id, codigo: a.asset_code, nome: a.name, tipo: a.asset_type, especialidade: a.specialty ?? null, tier1: !!a.is_tier_1,
      grupo, site: siteDoAtivo(a), local: a.locations?.name ?? '', andar: a.locations?.floor_sector ?? '',
      estado: estadoDoAtivo(a, abertos.filter(x => x.asset_id === a.id), agoraMs, heartbeatDe(disp, config.ciclosHeartbeat, config.heartbeatPadraoS)),
      ultimaComunicacao: a.last_communication_at,
      dispositivo: disp?.device_code ?? null,
      principal, medicoes,
      alertasAbertos: abertos.filter(x => x.asset_id === a.id).length,
    };
  });
  // Leituras relacionadas (referência): a última de cada medição listada no grupo, vinda de outro ativo do mesmo local.
  for (const item of lista) {
    const quer = GRUPOS[item.grupo]?.relacionadas ?? [];
    const local = ativos.find(a => a.id === item.id)?.location_id;
    item.relacionadas = quer.flatMap(m => {
      const origem = lista.find(o => o.id !== item.id && ativos.find(a => a.id === o.id)?.location_id === local && o.medicoes.some(x => x.medicao === m));
      const leitura = origem?.medicoes.find(x => x.medicao === m);
      return leitura ? [{ ...leitura, ativo: origem.nome, codigoAtivo: origem.codigo, ativoId: origem.id }] : [];
    });
  }

  // Mais grave primeiro; no mesmo estado, climatização (HVAC) primeiro (RN03), depois Tier 1 e o código.
  const hvac = x => (x.grupo === 'climatizacao' ? 0 : 1);
  lista.sort((x, y) => ESTADOS.indexOf(x.estado) - ESTADOS.indexOf(y.estado) || hvac(x) - hvac(y) || (y.tier1 ? 1 : 0) - (x.tier1 ? 1 : 0) || x.codigo.localeCompare(y.codigo));

  return {
    atualizadoEm: new Date(agoraMs).toISOString(),
    ciclosSemLeitura: config.ciclosHeartbeat,
    grupos: Object.entries(GRUPOS).map(([chave, g]) => ({ chave, nome: g.nome, ativo: g.ativo, medicoes: g.medicoes })),
    ativos: lista,
  };
}
