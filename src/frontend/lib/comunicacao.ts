// Comunicação com a bancada (RF07): uma leitura só conta como atual enquanto o dispositivo estiver
// conectado. Com o ESP32 desligado, as medições mostram a última leitura recebida e o aviso "Sem sinal",
// em vez de "Válida".
import type { DiagnosticoMedicao, Dispositivo } from './tipos';
import { partesBrt } from './formato';

/** Data e hora curtas em BRT: "25/11 às 15:44". */
export const quando = (iso: string | null | undefined) => {
  if (!iso) return '';
  const p = partesBrt(iso);
  return p.dia + '/' + p.mes + ' às ' + p.hora + ':' + p.minuto;
};

/**
 * A leitura está mais velha que o limite do dispositivo (ciclos sem leitura × ciclo)? A referência é
 * o horário do servidor na resposta (atualizadoEm), e não o relógio do computador, que pode estar
 * adiantado ou atrasado.
 */
export function semSinal(em: string, dispositivo: Pick<Dispositivo, 'cicloS' | 'estado'> | undefined, ciclos: number, referencia?: string) {
  if (dispositivo?.estado === 'desconectado') return true;
  const limite = (dispositivo?.cicloS ?? 30) * Math.max(1, ciclos) * 1000;
  const agora = referencia ? new Date(referencia).getTime() : NaN;
  return (Number.isFinite(agora) ? agora : Date.now()) - new Date(em).getTime() > limite;
}

/** Situação geral: todos os dispositivos sem comunicação e a última vez que algum falou. */
export function situacaoDispositivos(lista: Dispositivo[] | undefined) {
  const l = lista ?? [];
  const conectados = l.filter((d) => d.estado === 'conectado').length;
  const ultimo = l.map((d) => d.ultimoContato).filter(Boolean).sort().at(-1) ?? null;
  return { total: l.length, conectados, todosDesligados: l.length > 0 && conectados === 0, ultimoContato: ultimo };
}

/** Texto do motivo de o consumo estar vazio, a partir do diagnóstico do backend. */
export function motivoSemConsumo(d: DiagnosticoMedicao | undefined, oque: 'energia' | 'água'): { curto: string; longo: string } {
  const medidor = oque === 'energia' ? 'o medidor de energia' : 'o medidor de água'; // "n" + "o medidor" = "no medidor"
  if (d && d.leituras > 0 && d.falhas === d.leituras) {
    return {
      curto: 'Medidor de ' + oque + ' com falha nas últimas 24 h',
      longo: 'As leituras de ' + oque + ' das últimas 24 h vieram com falha de leitura n' + medidor + ' e não entram no consumo, para não distorcer os números.'
        + (d.ultimaValida ? ' Última leitura válida: ' + quando(d.ultimaValida) + '.' : ''),
    };
  }
  if (d && d.leituras === 0 && d.ultimaLeitura) {
    return { curto: 'Sem leituras de ' + oque + ' nas últimas 24 h', longo: 'Nenhuma leitura de ' + oque + ' nas últimas 24 h. A última chegou em ' + quando(d.ultimaLeitura) + '.' };
  }
  return { curto: 'Sem leituras de ' + oque + ' nas últimas 24 h', longo: 'Sem leituras de ' + oque + ' nas últimas 24 h. O gráfico aparece quando a bancada enviar as próximas medições.' };
}
