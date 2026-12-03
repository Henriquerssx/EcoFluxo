// Fechamento automático do consumo de ontem (D-1): janela do dia em Brasília, horário da rotina,
// números gravados (energia, água, emissões, custo e qualidade), idempotência, recuperação dos dias
// que faltam, D-1 fechado na hora do pedido e funcionamento sem a tabela no banco.
import { test, mock, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const chamadas = [];
const PADRAO = () => ({ dias: 1, dispositivos: 2, energiaKwh: 100, aguaM3: 2, diasComDados: { energia: 1, agua: 0 } });
let consumo = PADRAO;
mock.module('../services/comparacaoService.js', { namedExports: {
  consumoNoPeriodo: async (nome, inicio, fim) => { chamadas.push({ nome, inicio: inicio.toISOString(), fim: fim.toISOString() }); return consumo(nome); },
} });
mock.module('../repositories/ativoRepository.js', { namedExports: {
  listarLocais: async () => [{ id: 'l1', building_name: 'Torre B' }, { id: 'l2', building_name: 'Torre A' }, { id: 'l3', building_name: 'Torre A' }],
} });

// Supabase falso: tabela fechamentos_diarios em memória, com upsert por (dia, edificio).
const tabela = new Map();
let erroTabela = null;
const upserts = [];
const banco = {
  from: () => ({
    upsert: async (linhas, opcoes) => {
      if (erroTabela) return { error: erroTabela };
      upserts.push({ linhas, opcoes });
      for (const l of linhas) tabela.set(l.dia + '|' + l.edificio, { ...l });
      return { error: null };
    },
    select: () => {
      const f = { de: '', ate: '9999' };
      const q = {
        gte: (_c, v) => { f.de = v; return q; },
        lte: (_c, v) => { f.ate = v; return q; },
        order: async () => (erroTabela ? { data: null, error: erroTabela } : { data: [...tabela.values()].filter(l => l.dia >= f.de && l.dia <= f.ate), error: null }),
      };
      return q;
    },
  }),
};
mock.module('../database/supabase.js', { namedExports: { supabase: banco, bancoAusente: [], exigirBanco: () => banco, verificar: x => x.data } });

const svc = await import('../services/fechamentoService.js');

// 03/12/2026 às 08:00 em Brasília (11:00 UTC): ontem é 02/12.
const MANHA = new Date('2026-12-03T11:00:00Z');

beforeEach(() => {
  chamadas.length = 0; upserts.length = 0; tabela.clear(); erroTabela = null; svc._reiniciar();
  consumo = PADRAO;
});

test('Dia em Brasília e janela D-1 de 00:00 a 24:00 BRT', () => {
  assert.equal(svc.diaBrt(new Date('2026-12-03T02:59:00Z')), '2026-12-02');   // 23:59 BRT do dia 2
  assert.equal(svc.diaBrt(new Date('2026-12-03T03:00:00Z')), '2026-12-03');   // meia-noite BRT
  assert.equal(svc.ontem(MANHA), '2026-12-02');
  assert.equal(svc.diaAnterior('2026-03-01'), '2026-02-28');
  const { inicio, fim } = svc.janelaDoDia('2026-12-02');
  assert.equal(inicio.toISOString(), '2026-12-02T03:00:00.000Z');
  assert.equal(fim.toISOString(), '2026-12-03T03:00:00.000Z');
});

test('A rotina roda às 00:05 BRT: próxima execução hoje ou amanhã', () => {
  assert.equal(svc.msAteProximoFechamento(new Date('2026-12-03T03:00:00Z')), 5 * 60000);           // 00:00 BRT
  assert.equal(svc.msAteProximoFechamento(MANHA), (24 * 60 + 5 - 8 * 60) * 60000);                  // 08:00 BRT
  assert.equal(svc.msAteProximoFechamento(new Date('2026-12-03T03:05:00Z')), 24 * 3600000);         // exatamente 00:05
});

test('Fechar o dia: um registro por edifício, com emissões, custo e qualidade', async () => {
  const linhas = await svc.fecharDia('2026-12-02', MANHA);
  assert.deepEqual(linhas.map(l => l.edificio), ['Torre A', 'Torre B']);
  assert.ok(chamadas.every(c => c.inicio === '2026-12-02T03:00:00.000Z' && c.fim === '2026-12-03T03:00:00.000Z'));
  const a = linhas[0];
  assert.equal(a.energia_kwh, 100);
  assert.equal(a.agua_m3, 2);
  assert.equal(a.emissao_kg, 3.85);        // 100 kWh x 0,0385 kg/kWh (MCTI 2023)
  assert.equal(a.custo_energia, 102.5);    // 100 kWh x 1,025 R$/kWh
  assert.equal(a.custo_agua, 127.36);      // 2 m³ x 63,68 R$/m³
  assert.equal(a.energia_completa, true);
  assert.equal(a.agua_completa, false);
  assert.equal(upserts[0].opcoes.onConflict, 'dia,edificio');
});

test('Sem medidor com leitura válida: valores nulos, não zero', async () => {
  consumo = () => ({ dias: 1, dispositivos: 0, energiaKwh: null, aguaM3: null, diasComDados: { energia: 0, agua: 0 } });
  const [l] = await svc.fecharDia('2026-12-02', MANHA);
  assert.equal(l.energia_kwh, null);
  assert.equal(l.emissao_kg, null);
  assert.equal(l.custo_agua, null);
});

test('Idempotente: fechar o mesmo dia de novo não duplica; pedidos simultâneos usam o mesmo cálculo', async () => {
  await Promise.all([svc.fecharDia('2026-12-02', MANHA), svc.fecharDia('2026-12-02', MANHA)]);
  assert.equal(chamadas.length, 2);        // dois edifícios, um cálculo
  await svc.fecharDia('2026-12-02', MANHA);
  assert.equal(tabela.size, 2);
});

test('Leitura atrasada: recalcula e substitui fechamento já gravado do dia afetado', async () => {
  await svc.fecharDia('2026-12-02', MANHA);
  consumo = () => ({ ...PADRAO(), aguaM3: 9, diasComDados: { energia: 1, agua: 1 } });
  const dias = await svc.recalcularDias(['2026-12-02', '2026-12-02', '2026-12-03'], MANHA);
  assert.deepEqual(dias, ['2026-12-02']);
  assert.equal(tabela.get('2026-12-02|Torre A').agua_m3, 9);
  assert.equal(upserts.length, 2);
});

test('Recuperação: ao ligar, fecha só os dias que faltam dos últimos 7', async () => {
  await svc.fecharDia('2026-12-02', MANHA);
  await svc.fecharDia('2026-11-29', MANHA);
  svc._reiniciar();                          // reinício do servidor: memória vazia, tabela mantida
  const fechados = await svc.recuperarFaltantes(MANHA);
  assert.deepEqual(fechados, ['2026-11-26', '2026-11-27', '2026-11-28', '2026-11-30', '2026-12-01']);
  assert.equal(tabela.size, 14);
  assert.deepEqual(await svc.recuperarFaltantes(MANHA), []);
});

test('Relatório: D-1 fechado na hora se faltar, total do portfólio e mais recente primeiro', async () => {
  await svc.fecharDia('2026-12-01', MANHA);
  const r = await svc.listarFechamentos(7, MANHA);
  assert.equal(r.referencia, '2026-12-02');
  assert.deepEqual(r.fechamentos.map(f => f.dia), ['2026-12-02', '2026-12-01']);
  const d1 = r.fechamentos[0];
  assert.equal(d1.total.energiaKwh, 200);
  assert.equal(d1.total.aguaM3, 4);
  assert.equal(d1.total.emissaoKg, 7.7);
  assert.deepEqual(d1.completo, { energia: true, agua: false });
  assert.deepEqual(d1.edificios.map(e => e.nome), ['Torre A', 'Torre B']);
  assert.equal(r.persistido, true);
  assert.equal(r.metodologia.fatorEmissaoKgKwh, 0.0385);
  assert.equal(r.proximoFechamento, '2026-12-04T03:05:00.000Z');
});

test('Período limitado a 1..90 dias', async () => {
  await svc.fecharDia('2026-12-02', MANHA);
  await svc.fecharDia('2026-08-01', MANHA);   // fora de 90 dias
  const r = await svc.listarFechamentos(9999, MANHA);
  assert.ok(r.fechamentos.every(f => f.dia >= '2026-09-04'));
  assert.equal((await svc.listarFechamentos(-3, MANHA)).fechamentos.length, 1);
});

test('Sem a tabela no banco (migração não aplicada): fechamentos na memória, sem erro', async () => {
  erroTabela = { code: '42P01', message: 'relation "fechamentos_diarios" does not exist' };
  const avisos = mock.method(console, 'warn', () => {});
  const r = await svc.listarFechamentos(7, MANHA);
  assert.equal(r.persistido, false);
  assert.equal(r.fechamentos[0].dia, '2026-12-02');
  assert.equal(r.fechamentos[0].total.energiaKwh, 200);
  assert.equal(avisos.mock.callCount(), 1);
  avisos.mock.restore();
});

test('Rota: gestor e consultor leem os fechamentos (Quadro 3; técnico não)', () => {
  const src = readFileSync(new URL('../routes/apiRoutes.js', import.meta.url), 'utf8');
  assert.match(src, /apiRoutes\.get\('\/fechamentos', exigirPerfil\('gestor', 'consultor'\), obterFechamentos\)/);
});

test('Edifício sem medidor de um tipo não deixa o dia parcial (nada a medir)', () => {
  const soEnergia = svc.montarLinha('2026-12-02', 'Torre B', { energiaKwh: 12, aguaM3: null, dispositivos: 1, diasComDados: { energia: 1, agua: 0 } });
  assert.deepEqual([soEnergia.energia_completa, soEnergia.agua_completa], [true, true]);
  const semDispositivos = svc.montarLinha('2026-12-02', 'Torre C', { energiaKwh: null, aguaM3: null, dispositivos: 0, diasComDados: { energia: 0, agua: 0 } });
  assert.deepEqual([semDispositivos.energia_completa, semDispositivos.agua_completa], [true, true]);
  // Medidor que existe e não leu no dia continua parcial.
  const parado = svc.montarLinha('2026-12-02', 'Torre A', { energiaKwh: 0, aguaM3: 0, dispositivos: 1, diasComDados: { energia: 0, agua: 1 } });
  assert.deepEqual([parado.energia_completa, parado.agua_completa], [false, true]);
});
