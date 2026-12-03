// Eventos em tempo real para o painel (Server-Sent Events): o navegador mantém uma conexão aberta em
// /api/eventos e se atualiza quando chega uma leitura ou um alerta. Cada conexão guarda o usuário da
// sessão: eventos de alerta só vão para o gestor(a) e para o técnico(a) do prédio do alerta (evento
// sem prédio não vai para técnico nenhum); o consultor(a) ESG não recebe alertas nem eventos
// operacionais da bancada (RF01, Quadro 3). Sessão expirada ou encerrada não recebe nada.

const clientes = new Map(); // res -> { perfil, predios }

export function adicionarCliente(res, usuario, aindaValida = () => true) {
  clientes.set(res, { perfil: usuario?.perfil ?? null, predios: usuario?.predios ?? [], aindaValida });
  // (predios pode ser uma função: os prédios atuais do técnico, relidos com cache curto)
  res.on('close', () => clientes.delete(res));
}

/**
 * Quem pode receber o evento (fail-closed: tipo não listado não vai para ninguém):
 * - alerta: gestor sempre; técnico só se o evento trouxer o prédio e ele for dele; consultor nunca;
 * - status, botão, cartão microSD e buzzer da bancada (tópico sem prédio cadastrado): só o gestor;
 * - telemetria (só a contagem de leituras gravadas): todos, para as telas se atualizarem;
 * - sensor_agua (troca ou identificação pendente do sensor de água): só o gestor (cartão Medidor de água);
 * - luz_alerta (comando manual da luz de alerta, CT55): só o gestor.
 */
export function podeReceber(cliente, tipo, dados) {
  if (tipo === 'alerta') {
    if (cliente.perfil === 'gestor') return true;
    return cliente.perfil === 'tecnico' && !!dados?.predio && prediosDo(cliente).includes(dados.predio);
  }
  if (tipo === 'status' || tipo === 'botao' || tipo === 'sd' || tipo === 'buzzer') return cliente.perfil === 'gestor';
  if (tipo === 'telemetria') return ['gestor', 'consultor', 'tecnico'].includes(cliente.perfil);
  // Sensor de água identificado, trocado ou aguardando a gestão informar qual é (#218).
  if (tipo === 'sensor_agua') return cliente.perfil === 'gestor';
  if (tipo === 'luz_alerta') return cliente.perfil === 'gestor';
  return false;
}
/** Prédios do técnico: os atuais (relidos do Supabase Auth com cache curto) ou os do login. */
const prediosDo = c => (typeof c.predios === 'function' ? c.predios() : c.predios) ?? [];

function fechar(res) {
  clientes.delete(res);
  try { res.end(); } catch { /* conexão já caiu */ }
}

/** Envia um evento aos painéis abertos que podem recebê-lo; sessão que deixou de valer é desconectada. */
export function emitir(tipo, dados) {
  const msg = 'event: ' + tipo + '\ndata: ' + JSON.stringify(dados) + '\n\n';
  for (const [res, cliente] of clientes) {
    if (!cliente.aindaValida()) { fechar(res); continue; }
    if (!podeReceber(cliente, tipo, dados)) continue;
    try { res.write(msg); } catch { fechar(res); }
  }
}

export const totalClientes = () => clientes.size;

/** Fecha as conexões de sessões que expiraram ou foram encerradas; nas outras, manda o ping. */
export function revisarConexoes() {
  for (const [res, cliente] of clientes) {
    if (!cliente.aindaValida()) { fechar(res); continue; }
    try { res.write(': ping\n\n'); } catch { fechar(res); }
  }
}
// Ping mantém a conexão viva atrás de proxies que encerram conexões ociosas.
setInterval(revisarConexoes, 25000).unref();
