// Relatório de entrega das leituras de um dispositivo num período (testes de longa duração: 1 h enviando
// sem falhas e 24 h sem internet com o cartão segurando tudo). Sem banco nem rede.
// O ESP32 numera cada ciclo de medição (amostra, que só cresce, e boot_id a cada reinício); todas as
// medições de um sensor no ciclo têm a mesma amostra. Então:
//   - ciclo faltando = buraco na numeração de um sensor dentro do mesmo boot;
//   - ciclo incompleto = ciclo com menos medições que o normal daquele sensor (ex.: energia sem a tensão);
//   - reinício = mais de um boot_id no período;
//   - maior intervalo = maior espaço entre dois ciclos seguidos (com o ciclo de 10 s, até 20 s é normal).

const TOLERANCIA_S = 5;

const moda = valores => {
  const n = new Map();
  for (const v of valores) n.set(v, (n.get(v) ?? 0) + 1);
  let melhor = null, vezes = 0;
  for (const [v, k] of n) if (k > vezes || (k === vezes && v > melhor)) { melhor = v; vezes = k; }
  return melhor;
};

/**
 * @param {{ sensor_id: string, tipo_medicao: string, amostra: number, boot_id: number, status: string, recorded_at: string }[]} linhas
 * @param {{ de: Date, ate: Date, cicloS?: number }} periodo
 */
export function analisarEntrega(linhas, { de, ate, cicloS = 10 }) {
  const duracaoS = Math.max(0, (ate.getTime() - de.getTime()) / 1000);
  const esperados = Math.floor(duracaoS / cicloS);
  const porSensor = new Map();
  const boots = new Set();
  for (const l of linhas) {
    if (l.tipo_medicao === 'motivo_reinicio') continue;
    boots.add(Number(l.boot_id));
    if (!porSensor.has(l.sensor_id)) porSensor.set(l.sensor_id, { tipos: new Set(), linhas: 0, falhas: 0, ciclos: new Map() });
    const s = porSensor.get(l.sensor_id);
    s.tipos.add(l.tipo_medicao);
    s.linhas++;
    if (l.status === 'STATUS_SENSOR_FAULT') s.falhas++;
    const k = l.boot_id + '|' + l.amostra;
    const c = s.ciclos.get(k) ?? { boot: Number(l.boot_id), amostra: Number(l.amostra), medicoes: 0, em: l.recorded_at };
    c.medicoes++;
    if (l.recorded_at < c.em) c.em = l.recorded_at;
    s.ciclos.set(k, c);
  }
  const sensores = [...porSensor.entries()].sort((a, b) => a[0].localeCompare(b[0])).map(([sensor, s]) => {
    const ciclos = [...s.ciclos.values()];
    const normal = moda(ciclos.map(c => c.medicoes)) ?? 0;
    const lacunas = [];
    const porBoot = new Map();
    for (const c of ciclos) { if (!porBoot.has(c.boot)) porBoot.set(c.boot, []); porBoot.get(c.boot).push(c.amostra); }
    for (const [boot, amostras] of porBoot) {
      amostras.sort((a, b) => a - b);
      for (let i = 1; i < amostras.length; i++) if (amostras[i] - amostras[i - 1] > 1) lacunas.push({ boot, de: amostras[i - 1] + 1, ate: amostras[i] - 1 });
    }
    const tempos = ciclos.map(c => Date.parse(c.em)).sort((a, b) => a - b);
    let maiorIntervaloS = 0;
    for (let i = 1; i < tempos.length; i++) maiorIntervaloS = Math.max(maiorIntervaloS, (tempos[i] - tempos[i - 1]) / 1000);
    const faltando = lacunas.reduce((a, g) => a + g.ate - g.de + 1, 0);
    return {
      sensor, medicoes: [...s.tipos].sort(), linhas: s.linhas, falhasDeSensor: s.falhas,
      ciclos: ciclos.length, esperados, entrega: esperados ? Math.min(1, ciclos.length / esperados) : null,
      faltando, lacunas, medicoesPorCiclo: normal, incompletos: ciclos.filter(c => c.medicoes < normal).length,
      maiorIntervaloS: Math.round(maiorIntervaloS * 10) / 10,
      primeira: tempos.length ? new Date(tempos[0]).toISOString() : null, ultima: tempos.length ? new Date(tempos.at(-1)).toISOString() : null,
    };
  });
  const reinicios = Math.max(0, boots.size - 1);
  const limiteIntervalo = 2 * cicloS + TOLERANCIA_S;
  const criterios = [
    { criterio: 'Leituras no período', ok: sensores.length > 0, detalhe: sensores.length + ' sensor(es), ' + linhas.length + ' linha(s)' },
    { criterio: 'Nenhum ciclo faltando na numeração', ok: sensores.every(s => s.faltando === 0), detalhe: sensores.reduce((a, s) => a + s.faltando, 0) + ' ciclo(s) faltando' },
    { criterio: 'Nenhum ciclo incompleto', ok: sensores.every(s => s.incompletos === 0), detalhe: sensores.reduce((a, s) => a + s.incompletos, 0) + ' ciclo(s) com medição a menos' },
    { criterio: 'Sem reinício do aparelho', ok: reinicios === 0, detalhe: reinicios + ' reinício(s) (boots ' + [...boots].sort((a, b) => a - b).join(', ') + ')' },
    { criterio: 'Entrega de ao menos 99% dos ciclos esperados', ok: sensores.every(s => s.entrega === null || s.entrega >= 0.99), detalhe: 'menor entrega ' + (sensores.length ? (Math.min(...sensores.map(s => s.entrega ?? 1)) * 100).toFixed(1).replace('.', ',') + '%' : '—') + ' de ' + esperados + ' ciclos de ' + cicloS + ' s' },
    { criterio: 'Nenhum intervalo maior que ' + limiteIntervalo + ' s entre ciclos', ok: sensores.every(s => s.maiorIntervaloS <= limiteIntervalo), detalhe: 'maior intervalo ' + (sensores.length ? Math.max(...sensores.map(s => s.maiorIntervaloS)) : 0) + ' s' },
  ];
  return {
    de: de.toISOString(), ate: ate.toISOString(), duracaoS, cicloS, esperados, reinicios, boots: [...boots].sort((a, b) => a - b),
    sensores, criterios, aprovado: criterios.every(c => c.ok),
    // Falha de sensor não é falha de envio (a leitura chegou), mas fica no relatório para o teste do sensor.
    falhasDeSensor: sensores.reduce((a, s) => a + s.falhasDeSensor, 0),
  };
}
