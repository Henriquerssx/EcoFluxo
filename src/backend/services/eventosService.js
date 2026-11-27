// Eventos em tempo real para o painel (Server-Sent Events): o navegador mantém uma conexão aberta em
// /api/eventos e se atualiza quando chega uma leitura ou um alerta. Cada conexão guarda o usuário da
// sessão: eventos de alerta só vão para o gestor(a) e para o técnico(a) do prédio do alerta; o
// consultor(a) ESG não recebe alertas operacionais (RF01, Quadro 3).

const clientes = new Map(); // res -> { perfil, predios }

export function adicionarCliente(res, usuario, aindaValida = () => true) {
  clientes.set(res, { perfil: usuario?.perfil ?? null, predios: usuario?.predios ?? [], aindaValida });
  res.on('close', () => clientes.delete(res));
}

/** Quem pode receber o evento: alertas só para gestor e técnico (deste prédio, quando informado). */
export function podeReceber(cliente, tipo, dados) {
  if (tipo !== 'alerta') return true;
  if (cliente.perfil === 'gestor') return true;
  if (cliente.perfil !== 'tecnico') return false;
  return !dados?.predio || cliente.predios.includes(dados.predio);
}

/** Envia um evento aos painéis abertos que podem recebê-lo. */
export function emitir(tipo, dados) {
  const msg = 'event: ' + tipo + '\ndata: ' + JSON.stringify(dados) + '\n\n';
  for (const [res, cliente] of clientes) if (podeReceber(cliente, tipo, dados)) res.write(msg);
}

export const totalClientes = () => clientes.size;

/** Fecha as conexões de sessões que expiraram ou foram encerradas; nas outras, manda o ping. */
export function revisarConexoes() {
  for (const [res, cliente] of clientes) {
    if (!cliente.aindaValida()) { clientes.delete(res); res.end(); continue; }
    res.write(': ping\n\n');
  }
}
// Ping mantém a conexão viva atrás de proxies que encerram conexões ociosas.
setInterval(revisarConexoes, 25000).unref();
