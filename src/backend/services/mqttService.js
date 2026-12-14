// Conexão do backend ao broker MQTT (EMQX Cloud): assina os tópicos de todos os dispositivos
// (jll/+/+/#) e entrega cada mensagem à ingestão. TLS na porta 8883; o certificado do EMQX
// (DigiCert Global Root G2) já é reconhecido pelo Node.
import mqtt from 'mqtt';
import { config, faltando } from '../config/index.js';

export const estadoMqtt = { configurado: false, conectado: false, ultimaMensagem: null, erro: null, mensagens: 0 };
let clienteAtual = null;

/** Publica uma mensagem (QoS 1). Sem conexão, não faz nada e devolve false. */
export function publicar(topico, mensagem, opcoes = {}) {
  if (!clienteAtual || !estadoMqtt.conectado) return false;
  clienteAtual.publish(topico, typeof mensagem === 'string' ? mensagem : JSON.stringify(mensagem), { qos: 1, ...opcoes }, err => {
    if (err) console.warn('[mqtt] não publicou em ' + topico + ': ' + err.message);
  });
  return true;
}

/**
 * Publica (QoS 1) e espera a confirmação do broker (PUBACK): para comandos em que a tela precisa dizer
 * se o comando foi entregue ao broker (teste da luz de alerta, CT56). O aparelho não confirma a
 * execução: ele recebe do broker quando está conectado (ou ao reconectar, se a mensagem for retida).
 * @returns {Promise<{ ok: boolean, erro?: string }>}
 */
export function publicarConfirmado(topico, mensagem, opcoes = {}, prazoMs = 5000) {
  if (!clienteAtual || !estadoMqtt.conectado) return Promise.resolve({ ok: false, erro: 'backend sem conexão com o broker MQTT' });
  return new Promise(resolve => {
    const prazo = setTimeout(() => resolve({ ok: false, erro: 'o broker não confirmou em ' + prazoMs / 1000 + ' s' }), prazoMs);
    clienteAtual.publish(topico, typeof mensagem === 'string' ? mensagem : JSON.stringify(mensagem), { qos: 1, ...opcoes }, err => {
      clearTimeout(prazo);
      resolve(err ? { ok: false, erro: err.message } : { ok: true });
    });
  });
}

/**
 * @param {(topico: string, payload: Buffer) => void} aoReceber
 */
export function conectarMqtt(aoReceber) {
  const ausentes = faltando('mqtt');
  if (ausentes.length) {
    estadoMqtt.erro = 'MQTT não configurado: preencha ' + ausentes.join(', ') + ' no .env';
    console.warn('[mqtt] ' + estadoMqtt.erro + '. A ingestão fica desligada.');
    return null;
  }
  estadoMqtt.configurado = true;
  const base = config.mqtt.topicoBase;
  const topicos = [base + '/+/+/telemetria', base + '/+/+/status', base + '/+/+/evento/botao', base + '/+/+/sync/pedido', base + '/+/+/telemetria/lote', base + '/+/+/evento/sd', base + '/+/+/evento/buzzer', base + '/+/+/evento/comando'];

  const cliente = mqtt.connect(config.mqtt.url, {
    username: config.mqtt.usuario,
    password: config.mqtt.senha,
    clientId: config.mqtt.clientId,
    clean: false,            // sessão persistente: o broker guarda as mensagens QoS 1 se o backend cair
    keepalive: 30,
    reconnectPeriod: 5000,
    connectTimeout: 15000,
  });

  clienteAtual = cliente;
  cliente.on('connect', () => {
    estadoMqtt.conectado = true;
    estadoMqtt.erro = null;
    cliente.subscribe(topicos, { qos: 1 }, (err, concedidos) => {
      // No MQTT 3.1.1 o broker recusa a assinatura com o código 128, sem dizer o motivo: no EMQX,
      // quase sempre é falta de permissão (Authorization) do usuário do backend.
      const recusados = (concedidos ?? []).filter(g => g.qos === 128).map(g => g.topic);
      if (err || recusados.length) {
        const quais = recusados.length ? recusados : topicos;
        estadoMqtt.erro = 'assinatura recusada pelo broker: ' + quais.join(', ');
        console.error('[mqtt] o broker recusou a assinatura de: ' + quais.join(', '));
        console.error('[mqtt] confira no EMQX Cloud, em Access Control > Authorization, se o usuário "' + config.mqtt.usuario +
          '" tem permissão Allow para assinar (Subscribe) esses tópicos (regras da Tabela 27 da documentação). Depois, reinicie o backend.');
      } else {
        estadoMqtt.erro = null;
        console.log('[mqtt] conectado ao broker; assinando ' + topicos.join(', '));
      }
    });
  });
  cliente.on('message', (topico, payload) => {
    estadoMqtt.ultimaMensagem = new Date().toISOString();
    estadoMqtt.mensagens++;
    aoReceber(topico, payload);
  });
  cliente.on('close', () => {
    if (estadoMqtt.conectado) console.warn('[mqtt] conexão encerrada; nova tentativa em 5 s');
    estadoMqtt.conectado = false;
  });
  // Só a mensagem do erro: o endereço e as credenciais não aparecem no log.
  cliente.on('error', err => { estadoMqtt.erro = err.message; console.error('[mqtt] ' + err.message); });
  return cliente;
}
