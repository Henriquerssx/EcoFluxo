// Relatório de entrega das leituras de um dispositivo (testes de longa duração): ciclos esperados e
// recebidos por sensor, ciclos faltando na numeração, ciclos incompletos, reinícios e o maior intervalo
// entre ciclos, com o veredito do teste. Só lê o banco.
//
// Uso (na pasta src/backend, com o .env preenchido):
//   npm run relatorio:entrega -- --dispositivo esp32-bancada-01 --horas 1
//   npm run relatorio:entrega -- --dispositivo esp32-bancada-01 --de 2026-12-03T13:00:00-03:00 --ate 2026-12-03T14:00:00-03:00 --csv entrega.csv
// Opções: --horas N (período até agora, padrão 1) ou --de/--ate (ISO); --ciclo S (padrão: o do cadastro
// do dispositivo, ou 10 s); --csv arquivo (separador ";", abre no Excel); --json (saída em JSON).
import { writeFileSync } from 'node:fs';
import { analisarEntrega } from '../models/entrega.js';
import * as dispositivosRepo from '../repositories/dispositivoRepository.js';
import * as telemetriaRepo from '../repositories/telemetriaRepository.js';

const args = process.argv.slice(2);
const opcao = nome => { const i = args.indexOf('--' + nome); return i >= 0 ? args[i + 1] : undefined; };
const tem = nome => args.includes('--' + nome);

function sair(msg) {
  console.error(msg);
  process.exit(2);
}

const codigo = opcao('dispositivo') ?? sair('Informe o dispositivo: --dispositivo esp32-bancada-01');
const ate = opcao('ate') ? new Date(opcao('ate')) : new Date();
const de = opcao('de') ? new Date(opcao('de')) : new Date(ate.getTime() - Number(opcao('horas') ?? 1) * 3600000);
if (Number.isNaN(de.getTime()) || Number.isNaN(ate.getTime()) || de >= ate) sair('Período inválido: use --horas N ou --de e --ate em ISO (ex.: 2026-12-03T13:00:00-03:00).');

const d = (await dispositivosRepo.listarAtivos()).find(x => x.device_code === codigo) ?? sair('Dispositivo "' + codigo + '" não encontrado entre os ativos.');
const cicloS = Number(opcao('ciclo') ?? d.sampling_interval_s ?? 10) || 10;
const linhas = await telemetriaRepo.leiturasDoDispositivo(d.id, de.toISOString(), ate.toISOString());
const r = analisarEntrega(linhas, { de, ate, cicloS });

const brt = iso => (iso ? new Date(iso).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' }) : '—');
const pct = v => (v === null ? '—' : (v * 100).toFixed(1).replace('.', ',') + '%');

if (tem('json')) {
  console.log(JSON.stringify({ dispositivo: codigo, ...r }, null, 2));
} else {
  console.log('\nRelatório de entrega · ' + codigo);
  console.log('Período: ' + brt(r.de) + ' a ' + brt(r.ate) + ' (BRT) · ' + (r.duracaoS / 3600).toFixed(2).replace('.', ',') + ' h · ciclo de ' + cicloS + ' s · ' + r.esperados + ' ciclos esperados por sensor\n');
  console.table(r.sensores.map(s => ({
    Sensor: s.sensor, 'Medições': s.medicoes.length, 'Ciclos': s.ciclos, 'Entrega': pct(s.entrega), 'Faltando': s.faltando,
    'Incompletos': s.incompletos, 'Maior intervalo (s)': s.maiorIntervaloS, 'Falhas de sensor': s.falhasDeSensor,
  })));
  for (const s of r.sensores.filter(x => x.lacunas.length)) {
    console.log(s.sensor + ': ciclos faltando ' + s.lacunas.slice(0, 10).map(g => (g.de === g.ate ? g.de : g.de + '–' + g.ate) + ' (boot ' + g.boot + ')').join(', ') + (s.lacunas.length > 10 ? ' e mais ' + (s.lacunas.length - 10) : ''));
  }
  console.log('');
  for (const c of r.criterios) console.log((c.ok ? '  OK    ' : '  FALHA ') + c.criterio + ' · ' + c.detalhe);
  if (r.falhasDeSensor) console.log('  (info) ' + r.falhasDeSensor + ' leitura(s) com falha de sensor: chegaram, mas ficam fora dos totais');
  console.log('\nResultado: ' + (r.aprovado ? 'APROVADO · envio sem falhas no período' : 'REPROVADO · veja os critérios acima') + '\n');
}

const csv = opcao('csv');
if (csv) {
  const cel = v => { const t = String(v ?? ''); return /[";\n]/.test(t) ? '"' + t.replace(/"/g, '""') + '"' : t; };
  const dec = v => (typeof v === 'number' ? String(v).replace('.', ',') : v);
  const linhasCsv = [
    ['Dispositivo', 'Início (BRT)', 'Fim (BRT)', 'Ciclo (s)', 'Sensor', 'Medições', 'Ciclos esperados', 'Ciclos recebidos', 'Entrega (%)', 'Ciclos faltando', 'Intervalos faltando', 'Ciclos incompletos', 'Maior intervalo (s)', 'Falhas de sensor', 'Reinícios', 'Resultado'],
    ...r.sensores.map(s => [codigo, brt(r.de), brt(r.ate), cicloS, s.sensor, s.medicoes.join(', '), s.esperados, s.ciclos, dec(s.entrega === null ? '' : Math.round(s.entrega * 1000) / 10), s.faltando,
      s.lacunas.map(g => g.de + '-' + g.ate + ' (boot ' + g.boot + ')').join(' | '), s.incompletos, dec(s.maiorIntervaloS), s.falhasDeSensor, r.reinicios, r.aprovado ? 'APROVADO' : 'REPROVADO']),
  ];
  writeFileSync(csv, '﻿' + linhasCsv.map(l => l.map(cel).join(';')).join('\r\n') + '\r\n');
  console.log('CSV gravado em ' + csv);
}
process.exit(r.aprovado ? 0 : 1);
