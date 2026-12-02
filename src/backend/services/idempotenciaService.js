// Idempotência das ações enviadas pelo PWA (plataforma offline, SP04): o aparelho guarda a ação do
// técnico sem internet e a reenvia ao reconectar, sempre com o mesmo cabeçalho Idempotency-Key. Se a
// conexão cair depois que o servidor processou a ação, o reenvio chega de novo: com a mesma chave, a
// resposta é a mesma da primeira vez, sem executar outra vez (sem auditoria nem notificação repetidas).
// Pedidos simultâneos com a mesma chave aguardam o mesmo processamento. Um erro não fica guardado: a
// ação pode ser tentada de novo. As chaves ficam na memória por CHAVE_TTL_MS; além delas, as próprias
// ações conferem o estado do alerta (services/campoService.js), o que vale também depois de um
// reinício do backend.

export const CHAVE_TTL_MS = 24 * 60 * 60 * 1000;
const MAX_CHAVES = 5000;
const FORMATO = /^[A-Za-z0-9_-]{8,80}$/;
const chaves = new Map();   // usuario|rota|chave -> { em, promessa }

/** Chave do cabeçalho Idempotency-Key, se tiver formato válido (UUID e afins); null se não houver. */
export function chaveDoPedido(req) {
  const v = req.get?.('Idempotency-Key') ?? req.headers?.['idempotency-key'];
  return typeof v === 'string' && FORMATO.test(v.trim()) ? v.trim() : null;
}

function limpar(agora) {
  for (const [k, v] of chaves) {
    if (agora - v.em > CHAVE_TTL_MS || chaves.size > MAX_CHAVES) chaves.delete(k);
    else break;   // o Map mantém a ordem de inserção: as mais antigas vêm primeiro
  }
}

/**
 * Executa a ação uma vez por chave e por usuário. Sem chave, executa normalmente.
 * @param {string|null} chave  Idempotency-Key do pedido
 * @param {string} escopo      usuário e rota (a mesma chave de outro usuário ou rota não conta)
 * @param {() => Promise<object>} acao
 * @returns {Promise<{ resultado: object, repetido: boolean }>}
 */
export async function umaVez(chave, escopo, acao, agora = Date.now()) {
  if (!chave) return { resultado: await acao(), repetido: false };
  limpar(agora);
  const k = escopo + '|' + chave;
  const salvo = chaves.get(k);
  if (salvo) return { resultado: await salvo.promessa, repetido: true };
  const promessa = acao();
  chaves.set(k, { em: agora, promessa });
  try {
    return { resultado: await promessa, repetido: false };
  } catch (err) {
    chaves.delete(k);
    throw err;
  }
}

/** Só para os testes. */
export const _chaves = chaves;
