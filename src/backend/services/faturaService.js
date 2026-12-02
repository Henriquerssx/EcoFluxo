// Validação automática de faturas (consultor(a) ESG, POST /api/faturas/validar): lê o consumo medido
// do edifício no período da fatura e aplica as fórmulas de models/fatura.js. Nada é gravado: o
// consultor confere a fatura e leva o resultado para a contestação ou para o relatório.
import { REFERENCIA_INTELI } from '../models/sustentabilidade.js';
import { esquemaFatura, intervaloDaFatura, avaliarFatura } from '../models/fatura.js';
import { consumoNoPeriodo } from './comparacaoService.js';

const falha = (mensagem, status) => Object.assign(new Error(mensagem), { status });

export async function validarFatura(corpo, agoraMs = Date.now()) {
  const r = esquemaFatura.safeParse(corpo ?? {});
  if (!r.success) throw falha(r.error.issues[0]?.message ?? 'Dados inválidos.', 400);
  const f = r.data;
  const intervalo = intervaloDaFatura(f.inicio, f.fim, agoraMs);
  if (intervalo.erro) throw falha(intervalo.erro, 400);
  const consumo = await consumoNoPeriodo(f.edificio, intervalo.inicio, intervalo.fim);
  if (!consumo) throw falha('Edifício não encontrado.', 404);
  const energia = f.tipo === 'energia';
  const medido = energia ? consumo.energiaKwh : consumo.aguaM3;
  const diasComDados = energia ? consumo.diasComDados.energia : consumo.diasComDados.agua;
  // Tarifa informada pelo consultor ou, sem ela, a de referência do Inteli (models/sustentabilidade.js).
  const tarifaContratada = f.tarifaContratada ?? (energia ? REFERENCIA_INTELI.tarifas.energiaKwh : REFERENCIA_INTELI.tarifas.aguaM3) ?? null;
  const resultado = avaliarFatura({
    tipo: f.tipo, quantidade: f.quantidade, valor: f.valor, tarifaContratada,
    nomeTarifa: f.tarifaContratada ? 'contratada' : 'referência do Inteli',
    medido, cobertura: consumo.dias ? diasComDados / consumo.dias : 0,   // dias até agora, se a fatura termina hoje
  });
  return {
    ...resultado,
    edificio: f.edificio, tipo: f.tipo, inicio: f.inicio, fim: f.fim, dias: intervalo.dias, diasComDados,
    quantidade: f.quantidade, valor: f.valor,
    origemTarifa: f.tarifaContratada ? 'informada' : tarifaContratada ? 'referencia' : null,
    fonteTarifa: f.tarifaContratada ? null : tarifaContratada ? REFERENCIA_INTELI.tarifas.fonte : null,
    dispositivos: consumo.dispositivos,
  };
}
