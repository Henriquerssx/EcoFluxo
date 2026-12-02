// Validação automática de faturas de energia e de água (consultor(a) ESG): compara o que a
// concessionária cobrou com o que a plataforma mediu no mesmo período e com a tarifa contratada.
// Só fórmulas, sem acesso a banco, para serem conferidas nos testes (tests/fatura.test.js):
//   tarifa efetiva         = valor cobrado / quantidade cobrada                  (R$/kWh ou R$/m³)
//   desvio da tarifa       = (tarifa efetiva - tarifa contratada) / tarifa contratada
//   valor esperado         = quantidade cobrada x tarifa contratada
//   desvio do consumo      = (quantidade cobrada - quantidade medida) / quantidade medida
//   cobrança excedente     = (quantidade cobrada - quantidade medida) x tarifa efetiva, se positiva
// A tarifa efetiva inclui tributos e bandeiras; por isso a tarifa contratada informada deve ser a do
// contrato com tributos, e os limites de alerta têm folga (padrão: 15% na tarifa, 10% no consumo).
import { z } from 'zod';

export const LIMITES_FATURA = { tarifa: 0.15, consumo: 0.10, coberturaMinima: 0.75 };
export const MAX_DIAS_FATURA = 92;
export const UNIDADE_FATURA = { energia: 'kWh', agua: 'm³' };

const data = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Data no formato AAAA-MM-DD.');
const positivo = (max, nome) => z.coerce.number({ error: nome + ' inválido.' }).positive(nome + ' deve ser maior que zero.').max(max, nome + ' muito alto.');

export const esquemaFatura = z.object({
  edificio: z.string().trim().min(1, 'Escolha o edifício.').max(120),
  tipo: z.enum(['energia', 'agua'], { error: 'Tipo deve ser energia ou água.' }),
  inicio: data,
  fim: data,
  quantidade: positivo(1e9, 'Consumo cobrado'),
  valor: positivo(1e10, 'Valor cobrado'),
  tarifaContratada: z.union([z.literal(''), z.null(), positivo(1000, 'Tarifa contratada')]).optional()
    .transform(v => (v === '' || v === null || v === undefined ? null : v)),
});

/** Intervalo da fatura no fuso de Brasília: do início do primeiro dia ao fim do último. */
const dataExiste = s => { const d = new Date(s + 'T12:00:00Z'); return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s; };

export function intervaloDaFatura(inicio, fim, agoraMs = Date.now()) {
  if (!dataExiste(inicio) || !dataExiste(fim)) return { erro: 'Data inexistente no calendário.' };
  const ini = new Date(inicio + 'T00:00:00-03:00');
  const fimDia = new Date(new Date(fim + 'T00:00:00-03:00').getTime() + 86400000);
  if (Number.isNaN(ini.getTime()) || Number.isNaN(fimDia.getTime())) return { erro: 'Datas inválidas.' };
  if (fimDia <= ini) return { erro: 'O fim do período deve ser depois do início.' };
  if (ini.getTime() > agoraMs) return { erro: 'O período da fatura ainda não começou.' };
  const dias = Math.round((fimDia - ini) / 86400000);
  if (dias > MAX_DIAS_FATURA) return { erro: 'Período de até ' + MAX_DIAS_FATURA + ' dias (um ciclo de faturamento).' };
  return { inicio: ini, fim: new Date(Math.min(fimDia.getTime(), agoraMs)), dias };
}

const pct = v => (v * 100).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + '%';
const reais = v => 'R$ ' + v.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const ORDEM = { critico: 0, atencao: 1, aviso: 2 };

/**
 * Confere a fatura. medido é o consumo da plataforma no período (null sem medição) e cobertura a
 * fração de dias com dados (0 a 1). Devolve os números, as fórmulas e os alertas (Crítico, Atenção ou
 * Aviso), do mais grave ao menos grave.
 */
export function avaliarFatura({ tipo, quantidade, valor, tarifaContratada = null, medido = null, cobertura = 0, limites = LIMITES_FATURA, referencia = false }) {
  // referencia: a tarifa veio da referência do Inteli (o consultor não informou a do contrato). É uma
  // estimativa: o alerta fica em Atenção, sem "tarifa abusiva" nem sugestão de contestação.
  const nomeTarifa = referencia ? 'referência do Inteli' : 'contratada';
  const un = UNIDADE_FATURA[tipo];
  const tarifaEfetiva = valor / quantidade;
  const desvioTarifa = tarifaContratada ? (tarifaEfetiva - tarifaContratada) / tarifaContratada : null;
  const valorEsperado = tarifaContratada ? quantidade * tarifaContratada : null;
  const medicaoValida = medido !== null && medido > 0 && cobertura >= limites.coberturaMinima;
  const desvioConsumo = medicaoValida ? (quantidade - medido) / medido : null;
  const excedente = desvioConsumo !== null && quantidade > medido ? (quantidade - medido) * tarifaEfetiva : 0;
  const alertas = [];

  if (desvioTarifa === null) {
    alertas.push({ nivel: 'aviso', codigo: 'sem-tarifa', titulo: 'Tarifa contratada não informada', detalhe: 'Sem ela, a plataforma não confere se a tarifa cobrada é abusiva.' });
  } else if (referencia && desvioTarifa > limites.tarifa) {
    alertas.push({ nivel: 'atencao', codigo: 'tarifa-acima', titulo: 'Tarifa ' + pct(desvioTarifa) + ' acima da referência do Inteli', detalhe: 'Diferença de ' + reais(valor - valorEsperado) + ' em relação à referência do Inteli.' });
  } else if (desvioTarifa > 2 * limites.tarifa) {
    alertas.push({ nivel: 'critico', codigo: 'tarifa-abusiva', titulo: 'Tarifa abusiva: ' + pct(desvioTarifa) + ' acima da ' + nomeTarifa, detalhe: 'Cobrado ' + reais(valor) + '; pela tarifa ' + (nomeTarifa === 'contratada' ? 'contratada' : 'de ' + nomeTarifa) + ' seriam ' + reais(valorEsperado) + ' (diferença de ' + reais(valor - valorEsperado) + '). Contestar com a concessionária.' });
  } else if (desvioTarifa > limites.tarifa) {
    alertas.push({ nivel: 'atencao', codigo: 'tarifa-acima', titulo: 'Tarifa ' + pct(desvioTarifa) + ' acima da ' + nomeTarifa, detalhe: 'Conferir bandeira tarifária, tributos e reajuste antes de contestar. Diferença de ' + reais(valor - valorEsperado) + '.' });
  } else if (desvioTarifa < -limites.tarifa) {
    alertas.push({ nivel: 'aviso', codigo: 'tarifa-abaixo', titulo: 'Tarifa ' + pct(-desvioTarifa) + ' abaixo da ' + nomeTarifa, detalhe: 'Pode ser crédito, desconto ou cobrança parcial: conferir a próxima fatura.' });
  }

  if (!medicaoValida) {
    alertas.push({ nivel: 'aviso', codigo: 'medicao-incompleta', titulo: 'Medição incompleta no período', detalhe: medido === null || medido <= 0 ? 'A plataforma não mediu ' + (tipo === 'energia' ? 'energia' : 'água') + ' nesse período.' : 'Só ' + pct(cobertura) + ' dos dias têm dados (mínimo ' + pct(limites.coberturaMinima) + '): a comparação do consumo não é conclusiva.' });
  } else if (desvioConsumo > 2 * limites.consumo) {
    alertas.push({ nivel: 'critico', codigo: 'consumo-acima', titulo: 'Cobrado ' + pct(desvioConsumo) + ' acima do medido', detalhe: 'Excedente de ' + Math.round(quantidade - medido).toLocaleString('pt-BR') + ' ' + un + ', cerca de ' + reais(excedente) + '. Conferir a leitura do medidor da concessionária (ou se a medição da plataforma cobre todos os circuitos).' });
  } else if (desvioConsumo > limites.consumo) {
    alertas.push({ nivel: 'atencao', codigo: 'consumo-acima', titulo: 'Cobrado ' + pct(desvioConsumo) + ' acima do medido', detalhe: 'Excedente de cerca de ' + reais(excedente) + '. Conferir a data de leitura da concessionária.' });
  } else if (desvioConsumo < -limites.consumo) {
    alertas.push({ nivel: 'aviso', codigo: 'consumo-abaixo', titulo: 'Cobrado ' + pct(-desvioConsumo) + ' abaixo do medido', detalhe: 'Pode ser leitura estimada pela concessionária: a diferença costuma vir na próxima fatura.' });
  }

  alertas.sort((a, b) => ORDEM[a.nivel] - ORDEM[b.nivel]);
  const pior = alertas.find(a => a.nivel !== 'aviso')?.nivel ?? null;
  return {
    unidade: un,
    tarifaEfetiva, tarifaContratada, desvioTarifa, valorEsperado,
    medido, cobertura, desvioConsumo, excedente,
    situacao: pior === 'critico' ? 'divergente' : pior === 'atencao' ? 'conferir'
      : alertas.some(a => a.codigo === 'medicao-incompleta' || a.codigo === 'sem-tarifa') ? 'inconclusiva'
        : alertas.length ? 'observacao' : 'consistente',
    alertas,
    formulas: [
      'Tarifa efetiva = valor cobrado ÷ consumo cobrado',
      'Desvio da tarifa = (tarifa efetiva − tarifa contratada) ÷ tarifa contratada (alerta acima de ' + pct(limites.tarifa) + '; abusiva acima de ' + pct(2 * limites.tarifa) + ')',
      'Valor esperado = consumo cobrado × tarifa contratada',
      'Desvio do consumo = (consumo cobrado − consumo medido) ÷ consumo medido (alerta acima de ' + pct(limites.consumo) + ', com ao menos ' + pct(limites.coberturaMinima) + ' dos dias medidos)',
      'Cobrança excedente = (consumo cobrado − consumo medido) × tarifa efetiva',
    ],
  };
}
