// Prefixo dos tópicos MQTT de cada dispositivo (ex.: jll/predio-01/bancada-01). Vale o cadastrado em
// devices.topico_mqtt ou, sem cadastro, o primeiro em que o dispositivo apareceu desde que o backend
// subiu. A ingestão registra o cadastro e os tópicos aprendidos; o motor de alertas e a luz de alerta
// leem daqui o tópico para publicar os comandos (LED, buzzer e bipe). Fica num módulo próprio, sem
// depender de outros serviços, para a ingestão e o motor de alertas não dependerem um do outro.
import { config } from '../config/index.js';

let cadastrados = new Map();      // device_code -> devices.topico_mqtt (cadastro em cache da ingestão)
const aprendidos = new Map();     // device_code -> prefixo da primeira mensagem recebida

/** A ingestão recarregou o cadastro de dispositivos: guarda o tópico cadastrado de cada um. */
export function registrarCadastro(dispositivos) {
  cadastrados = new Map(dispositivos.filter(d => d.topico_mqtt).map(d => [d.device_code, d.topico_mqtt]));
}

/** Tópico aprendido das mensagens (sem cadastro em devices.topico_mqtt), ou undefined. */
export const topicoAprendido = codigo => aprendidos.get(codigo);

/** Guarda o primeiro tópico em que o dispositivo apareceu. */
export const aprenderTopico = (codigo, prefixo) => { aprendidos.set(codigo, prefixo); };

/** Prefixo dos tópicos de um dispositivo, aprendido das mensagens recebidas (ex.: jll/predio-01/bancada-01). */
export const prefixoDoDispositivo = codigo => cadastrados.get(codigo) || aprendidos.get(codigo) || null;

/**
 * Prefixo para publicar comandos ao dispositivo; depois de um reinício do backend, antes da primeira
 * mensagem, vale MQTT_PREFIXO_PADRAO. A resposta não espera nada (o import é estático): comandos
 * pedidos em sequência (LED e depois buzzer) saem na ordem em que foram pedidos.
 */
export async function prefixoMqtt(dispositivo) {
  if (!dispositivo?.device_code) return null;
  return prefixoDoDispositivo(dispositivo.device_code) ?? config.mqtt.prefixoPadrao ?? null;
}

/** Só para os testes. */
export function _reiniciar() { cadastrados = new Map(); aprendidos.clear(); }
