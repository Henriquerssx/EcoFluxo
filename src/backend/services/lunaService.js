// Luna: agente de IA da plataforma, com o Google Gemini.
// O navegador manda a pergunta, a tela aberta (contexto) e os ajustes da pessoa; o backend chama o
// Gemini com ferramentas que consultam os dados reais do perfil:
//   - gestor: painel, ativos, alertas e a ficha de cada um, histórico de medições, fluxo de dados e o
//     fechamento consolidado de ontem (D-1);
//   - consultor ESG: consumo das últimas 24 h, fechamento D-1, indicadores de sustentabilidade de cada
//     edifício (saúde dos dados, intensidades, índice inspirado no LEED) e histórico das medições de consumo;
//   - técnico: rotina de manutenção (fila na ordem de atendimento, por onde começar, o que ocorreu),
//     ficha de cada alerta, ativos e histórico das medições operacionais dos prédios dele.
// O Gemini decide quais usar, recebe os resultados e escreve a resposta. A chave fica só no backend (luna/gemini.js).
// Toda resposta diz o período de referência dos dados (campo `periodo`): tempo real, com o horário da
// última leitura, uma janela de dias ou o consolidado D-1, com a data (teste de usabilidade, SP05).
// Cada parte fica num módulo em services/luna/: ferramentas por perfil (ferramentas.js), instruções e
// contexto da tela (contexto.js), cartões, ações e resumo sem IA (resposta.js), período de referência
// (periodo.js), cota e cache (cota.js) e o cliente do Gemini (gemini.js). Este arquivo orquestra a
// conversa e mantém a API pública de sempre.
import { faltando } from '../config/index.js';
import { FERRAMENTAS, FERRAMENTAS_DO_PERFIL, FONTE, declaracoes } from './luna/ferramentas.js';
import { consultasIniciais, contextoValido, preferenciasValidas, sistemaDo } from './luna/contexto.js';
import { acoesDe, cartoesDe, textoSemIA } from './luna/resposta.js';
import { periodoDe, ultimaLeituraDe } from './luna/periodo.js';
import { estadoLuna, chaveResposta, guardarResposta, pessoaNoLimite, respostaGuardada } from './luna/cota.js';
import { chamarGemini, limpar } from './luna/gemini.js';
import { brt } from './luna/formato.js';

export { FERRAMENTAS, FERRAMENTAS_DO_PERFIL, MEDICOES_DO_PERFIL, declaracoes } from './luna/ferramentas.js';
export { FOCO, contextoValido, preferenciasValidas, sistemaDo } from './luna/contexto.js';
export { acoesDe } from './luna/resposta.js';
export { periodoDe } from './luna/periodo.js';
export { estadoLuna } from './luna/cota.js';

// Rodadas de ferramentas antes de exigir a resposta. Cada rodada é uma requisição ao Gemini: no plano
// gratuito, poucas e com os dados da tela já enviados junto (a maioria responde em 1).
const MAX_PASSOS = 4;

export const lunaConfigurada = () => faltando('gemini').length === 0;

/**
 * Resposta montada só com os dados (sem chamar o Gemini): abre a conversa e substitui a IA quando a
 * cota gratuita acaba ou a IA está fora. Usa as mesmas ferramentas e filtros do perfil.
 */
export async function resumoSemIA(usuario, contexto = {}) {
  const liberadas = FERRAMENTAS_DO_PERFIL[usuario?.perfil] ?? [];
  if (!liberadas.length) throw Object.assign(new Error('Perfil sem acesso à Luna.'), { status: 403 });
  const ctx = contextoValido(contexto);
  const consultas = consultasIniciais(usuario.perfil, ctx, liberadas);
  if (usuario.perfil === 'consultor' && !consultas.some(([n]) => n === 'indicadores_esg')) consultas.push(['indicadores_esg', { dias: 30 }]);
  const resultados = {};
  const [ultima] = await Promise.all([ultimaLeituraDe(usuario), ...consultas.map(async ([nome, args]) => {
    try { resultados[nome] = await FERRAMENTAS[nome].executar(args, usuario); } catch { /* segue com o que veio */ }
  })]);
  const texto = textoSemIA(usuario.perfil, resultados);
  return { texto, fala: texto, cartoes: cartoesDe(resultados), acoes: acoesDe(resultados, usuario.perfil, ctx), fontes: [...new Set(Object.keys(resultados).map(n => FONTE[n] ?? n)), 'sem IA'], periodo: periodoDe(Object.keys(resultados), resultados, ultima), semIA: true };
}

/**
 * Responde uma pergunta usando o Gemini e as ferramentas de dados.
 * @param {string} pergunta
 * @param {{ role: 'u'|'m', text: string }[]} historico  conversa anterior (curta)
 * @param {{ nome: string, perfil: string }} usuario  usuário da sessão: define as ferramentas liberadas
 */
export async function perguntarLuna(pergunta, historico = [], usuario, contexto = {}, ajustes = {}) {
  const contents = historico.map(m => ({ role: m.role === 'u' ? 'user' : 'model', parts: [{ text: m.text }] }));
  const liberadas = FERRAMENTAS_DO_PERFIL[usuario?.perfil] ?? [];
  if (!liberadas.length) throw Object.assign(new Error('Perfil sem acesso à Luna.'), { status: 403 });
  const ctx = contextoValido(contexto), prefs = preferenciasValidas(ajustes);
  // Sem chave do Gemini: responde com os dados de agora, sem IA (todos os perfis, não só o gestor).
  if (!lunaConfigurada()) {
    const r = await resumoSemIA(usuario, ctx);
    return { ...r, texto: 'A IA não está configurada; respondi com os dados de agora: ' + r.texto, fala: r.texto };
  }
  if (pessoaNoLimite(usuario)) {
    const r = await resumoSemIA(usuario, ctx);
    return { ...r, texto: 'Você fez muitas perguntas seguidas; para poupar a IA gratuita, aqui vai o resumo de agora: ' + r.texto, fala: r.texto };
  }
  const chave = chaveResposta(usuario, ctx, prefs, pergunta, historico);
  const guardada = respostaGuardada(chave);
  if (guardada) { estadoLuna.respostasDoCache++; return guardada; }
  try {
    const resposta = await responderComIA(pergunta, contents, usuario, liberadas, ctx, prefs);
    guardarResposta(chave, resposta);
    return resposta;
  } catch (err) {
    // Cota gratuita esgotada ou Gemini fora do ar/sobrecarregado: responde sem IA, com os dados de agora.
    if (!err.cota && ![502, 503].includes(err.status)) throw err;
    if (err.cota) estadoLuna.semIAPorCota++;
    // Pedido recusado pelo Google (ex.: declaração de ferramenta inválida) não é sobrecarga: fica no log.
    else console.error('[luna] ' + (usuario?.perfil ?? '') + ': ' + err.message.slice(0, 300) + (err.statusGemini === 400 ? ' (pedido recusado pelo Gemini: confira as declarações das ferramentas)' : ''));
    const r = await resumoSemIA(usuario, ctx);
    const motivo = err.cota ? 'A IA gratuita atingiu o limite ' + (err.cota === 'dia' ? 'de hoje' : 'deste minuto') : 'A IA não respondeu agora';
    return { ...r, texto: motivo + '; respondi sem IA, com os dados de agora: ' + r.texto, fala: r.texto };
  }
}

/** Uma resposta com o Gemini: dados da tela adiantados, rodadas de ferramentas e cartões e ações. */
async function responderComIA(pergunta, contents, usuario, liberadas, ctx, prefs) {
  const pedido = { sistema: sistemaDo(usuario, prefs, ctx), declaracoes: declaracoes(liberadas, usuario.perfil), maxTokens: prefs.estilo === 'detalhada' ? 700 : 400 };
  // Os dados da tela e do perfil já vão junto com a pergunta: a maioria das respostas sai na primeira
  // chamada, sem a rodada extra de ferramenta (a fala começa mais cedo). As outras continuam disponíveis.
  const iniciais = consultasIniciais(usuario.perfil, ctx, liberadas);
  const resultados = {};
  const [ultima] = await Promise.all([ultimaLeituraDe(usuario), ...iniciais.map(async ([nome, args]) => {
    try { resultados[nome] = await FERRAMENTAS[nome].executar(args, usuario); } catch { /* o modelo usa as ferramentas */ }
  })]);
  const blocos = Object.entries(resultados).map(([nome, r]) => 'Dados atuais, já consultados agora com ' + nome + (nome === 'ficha_alerta' ? ' (é o alerta aberto na tela)' : '') + ' (use-os sem chamar essa ferramenta de novo):\n' + JSON.stringify(r));
  // O horário da última leitura vai junto: é com ele que a resposta indica o "tempo real".
  blocos.push('Última leitura recebida pela plataforma: ' + (ultima ? brt(ultima) : 'nenhuma ainda') + '.');
  contents.push({ role: 'user', parts: [{ text: blocos.join('\n\n') + '\n\nPergunta: ' + pergunta }] });

  const usadas = Object.keys(resultados);
  let historicoUsado = null, modeloUsado = null;
  for (let passo = 0; passo < MAX_PASSOS; passo++) {
    const { resp, modelo } = await chamarGemini(contents, modeloUsado, pedido);
    modeloUsado = modelo;
    const conteudo = resp.candidates?.[0]?.content;
    const partes = conteudo?.parts ?? [];
    const chamadas = partes.filter(p => p.functionCall);
    if (!chamadas.length) {
      const texto = limpar(partes.map(p => p.text ?? '').join(''));
      if (!texto) throw Object.assign(new Error('Gemini não devolveu resposta (' + (resp.candidates?.[0]?.finishReason ?? 'sem motivo') + ').'), { status: 502 });
      const cartoes = historicoUsado?.pontos?.length > 2
        ? [{ type: 'spark', title: historicoUsado.tipo_medicao.replace(/_/g, ' ') + ' (' + historicoUsado.unidade + ') · ' + historicoUsado.janela_minutos + ' min', values: historicoUsado.pontos.map(p => p.valor), peak: -1 }]
        : cartoesDe(resultados);
      return { texto, fala: texto, fontes: [...new Set(usadas.map(n => FONTE[n] ?? n))], cartoes, acoes: acoesDe(resultados, usuario.perfil, ctx), periodo: periodoDe([...new Set(usadas)], resultados, ultima), modelo: modeloUsado };
    }
    // O modelo pediu dados: executa as ferramentas e devolve os resultados na conversa.
    contents.push(conteudo);
    const respostas = await Promise.all(chamadas.map(async ({ functionCall: { name, args } }) => {
      let resultado;
      try {
        resultado = liberadas.includes(name) ? await FERRAMENTAS[name].executar(args ?? {}, usuario) : { erro: 'ferramenta não liberada para este perfil' };
      } catch (err) {
        resultado = { erro: err.message };
      }
      usadas.push(name);
      if (name === 'historico_medicao' && !resultado.erro) historicoUsado = resultado;
      else if (!resultado?.erro && liberadas.includes(name)) resultados[name] = resultado;
      return { functionResponse: { name, response: { resultado } } };
    }));
    contents.push({ role: 'user', parts: respostas });
  }
  throw Object.assign(new Error('A Luna não chegou a uma resposta em ' + MAX_PASSOS + ' consultas.'), { status: 502 });
}
