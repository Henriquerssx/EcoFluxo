// Escopo de dados por perfil (RF01, Quadro 3): indicadores sem dados operacionais, saúde detalhada só
// para o gestor e auditoria das páginas barradas. Serviços simulados (sem banco).
import { test, mock } from 'node:test';
import assert from 'node:assert/strict';

const AGORA = new Date().toISOString();
const visao = {
  atualizadoEm: AGORA,
  sites: [{ nome: 'Bancada de testes', dispositivos: 1, alertas: 4 }],
  totais: { sites: 1, ativos: 4, dispositivos: 2, conectados: 1 },
  energia: null, agua: null,
  diagnostico: { energia: { leituras: 0, falhas: 0 }, agua: { leituras: 0, falhas: 0 } },
  leituras24h: { total: 0, validas: 0, falhas: 0 },
  alertas: { abertos: 4, criticos: 1, pendentes: 2, lista: [{ titulo: 'Vazamento' }] },
  dispositivos: [
    { codigo: 'esp32-bancada-01', estado: 'desconectado', ultimoContato: '2026-11-25T10:00:00.000Z', cicloS: 10 },
    { codigo: 'esp32-bancada-02', estado: 'conectado', ultimoContato: '2026-11-25T12:00:00.000Z', cicloS: 10 },
  ],
};
let sessao = null;
const auditados = [];
mock.module('../services/visaoGeralService.js', { namedExports: { montarVisaoGeral: async () => visao } });
mock.module('../services/ativosService.js', { namedExports: { montarAtivos: async () => ({ ativos: [], ciclosSemLeitura: 3 }) } });
mock.module('../services/alertasService.js', { namedExports: { montarAlertas: async () => ({ alertas: [] }) } });
mock.module('../services/comparacaoService.js', { namedExports: { montarComparacao: async () => ({ edificios: [] }), consumoNoPeriodo: async () => null } });
mock.module('../services/campoService.js', { namedExports: { montarCampo: async () => ({}), fichaDoAlerta: async () => ({}), iniciarAtendimento: async () => ({}), resolver: async () => ({}) } });
mock.module('../services/auditoriaService.js', { namedExports: { auditar: (req, e) => auditados.push(e) } });
mock.module('../services/authService.js', {
  namedExports: { sessaoDoPedido: async () => sessao, MENSAGEM_RECUPERACAO: '', encerrar: () => null, entrar: async () => ({}), recuperarSenha: async () => ({}), redefinirSenha: async () => ({}), hashDoEmail: () => '', hashDoToken: () => '', conferirSenhaUsuario: async () => null, emitirSessao: async () => ({}) },
});
mock.module('../services/mfaService.js', { namedExports: { iniciarDesafioMfa: async () => ({ cookie: '' }), mfaAtivoParaUsuario: async () => false } });
mock.module('../services/mqttService.js', { namedExports: { estadoMqtt: { conectado: true } } });
mock.module('../services/ingestaoService.js', { namedExports: { estadoIngestao: { naoCadastrados: ['esp-x'] }, tamanhoFila: () => 0 } });
mock.module('../services/eventosService.js', { namedExports: { totalClientes: () => 0 } });
mock.module('../services/lunaService.js', { namedExports: { lunaConfigurada: () => false, estadoLuna: { chamadasHoje: 0, respostasDoCache: 0, semIAPorCota: 0 }, perguntarLuna: async () => ({}), resumoSemIA: async () => ({}) } });
mock.module('../database/supabase.js', { namedExports: { bancoAusente: [] } });

const { obterIndicadores } = await import('../controllers/perfisController.js');
const { registrarPaginaNegada } = await import('../controllers/authController.js');
const { obterSaude } = await import('../controllers/saudeController.js');
const resposta = () => {
  const r = { cabecalhos: {} };
  r.status = c => { r.codigo = c; return r; };
  r.json = j => { r.corpo = j; return r; };
  r.set = (k, v) => { r.cabecalhos[k] = v; return r; };
  r.end = () => r;
  return r;
};

test('/api/indicadores: consumo e resumo da conexão, sem alertas nem lista de dispositivos', async () => {
  const res = resposta();
  await obterIndicadores({}, res, e => { throw e; });
  const c = res.corpo;
  assert.deepEqual(c.sites, [{ nome: 'Bancada de testes' }], 'sem sites[].alertas');
  assert.equal(c.dispositivos, undefined);
  assert.equal(c.alertas, undefined);
  assert.equal(c.totais, undefined);
  assert.deepEqual(c.conexao, { total: 2, conectados: 1, ultimoContato: '2026-11-25T12:00:00.000Z' });
  assert.doesNotMatch(JSON.stringify(c), /esp32-bancada|Vazamento/);
});

test('/api/saude: detalhes só para o gestor; consultor, técnico e sem login recebem só "no ar"', async () => {
  for (const s of [null, { perfil: 'consultor' }, { perfil: 'tecnico' }]) {
    sessao = s;
    const res = resposta();
    await obterSaude({ headers: {} }, res);
    assert.deepEqual(Object.keys(res.corpo).sort(), ['em', 'ok'], String(s?.perfil));
  }
  sessao = { perfil: 'gestor' };
  const res = resposta();
  await obterSaude({ headers: {} }, res);
  assert.deepEqual(res.corpo.ingestao.naoCadastrados, ['esp-x']);
  assert.equal(res.cabecalhos['Cache-Control'], 'no-store');
});

test('Página barrada pelo middleware: auditada só se existir e não for do perfil', () => {
  auditados.length = 0;
  const chamar = (perfil, pagina) => { const res = resposta(); registrarPaginaNegada({ usuario: { id: 'u', perfil }, body: { pagina } }, res); return res.codigo; };
  assert.equal(chamar('tecnico', '/ativos'), 204);
  assert.equal(chamar('consultor', '/alertas/'), 204);
  assert.equal(chamar('gestor', '/indicadores'), 204, 'indicadores são só do consultor');
  assert.equal(chamar('tecnico', '/pagina-que-nao-existe'), 204);
  assert.equal(chamar('tecnico', '/campo'), 204);
  assert.deepEqual(auditados.map(a => [a.acao, a.detalhes.pagina]), [['ACCESS_DENIED', '/ativos'], ['ACCESS_DENIED', '/alertas'], ['ACCESS_DENIED', '/indicadores']]);
});
