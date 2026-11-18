// Eventos em tempo real para o painel (Server-Sent Events): o navegador mantém uma conexão
// aberta em /api/eventos e recarrega os indicadores quando chega uma leitura.

const clientes = new Set();

export function adicionarCliente(res) {
  clientes.add(res);
  res.on('close', () => clientes.delete(res));
}

/** Envia um evento a todos os painéis abertos. */
export function emitir(tipo, dados) {
  const msg = 'event: ' + tipo + '\ndata: ' + JSON.stringify(dados) + '\n\n';
  for (const res of clientes) res.write(msg);
}

export const totalClientes = () => clientes.size;

// Mantém a conexão viva atrás de proxies que encerram conexões ociosas.
setInterval(() => { for (const res of clientes) res.write(': ping\n\n'); }, 25000).unref();
