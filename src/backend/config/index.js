// Configuração do backend, lida do arquivo .env desta pasta (modelo em .env.example).
// Nenhum segredo é impresso: os avisos citam só o nome das variáveis que faltam.
import dotenv from 'dotenv';
import { fileURLToPath } from 'node:url';

dotenv.config({ path: fileURLToPath(new URL('../.env', import.meta.url)) });

const texto = (nome, padrao = '') => (process.env[nome] ?? padrao).trim();
const numero = (nome, padrao) => {
  const v = Number(process.env[nome]);
  return Number.isFinite(v) && v > 0 ? v : padrao;
};

export const config = {
  porta: numero('PORTA', 3000),
  host: texto('HOST', '127.0.0.1'),
  fusoHorario: 'America/Sao_Paulo', // BRT, RF10
  // RF07: Desconectado após 3 ciclos nominais sem telemetria. O ciclo vem de
  // devices.sampling_interval_s; este valor só vale para ativo sem dispositivo cadastrado
  // (3 x 30 s, ciclo nominal da documentação).
  ciclosHeartbeat: 3,
  heartbeatPadraoS: numero('HEARTBEAT_S', 90),
  supabase: {
    url: texto('SUPABASE_URL'),
    chaveServico: texto('SUPABASE_CHAVE_SERVICO'),
  },
  // Sessão do login (RF01 / RNF06): cookie assinado com este segredo. Sem ele, o backend gera um
  // segredo novo a cada início, e todos precisam entrar de novo depois de reiniciar o servidor.
  sessao: {
    segredo: texto('SESSAO_SEGREDO'),
    horas: numero('SESSAO_HORAS', 8),
  },
  // Endereço público do painel: base do link de redefinição de senha enviado por e-mail.
  // Fica no .env (e não vem do cabeçalho Host do pedido) para ninguém forjar o link.
  painelUrl: texto('PAINEL_URL', 'http://localhost:3001').replace(/\/+$/, ''),
  // Luna (agente de IA): a chave do Google Gemini fica só no servidor; o navegador nunca a recebe.
  gemini: {
    chave: texto('GEMINI_API_KEY'),
    modelo: texto('GEMINI_MODELO', 'gemini-3.5-flash-lite'),
    // Voz da Luna (geração de voz do Gemini) e a voz feminina padrão.
    modeloVoz: texto('GEMINI_MODELO_VOZ', 'gemini-3.8-flash-lite-tts'),
    voz: texto('GEMINI_VOZ', 'Kore'),
  },
  mqtt: {
    url: texto('MQTT_URL'),
    usuario: texto('MQTT_USUARIO'),
    senha: texto('MQTT_SENHA'),
    clientId: texto('MQTT_CLIENT_ID', 'ecofluxo-backend-01'),
    // Sem barras nas pontas: "jll/" viraria "jll//+/+/telemetria", que não recebe nada.
    topicoBase: texto('MQTT_TOPICO_BASE', 'jll').replace(/^\/+|\/+$/g, '') || 'jll',
  },
};

// Valores de exemplo do .env.example contam como ausentes.
export const preenchido = v => !!v && !/SEU_PROJETO|CHAVE_SERVICE_ROLE|ENDERECO_DO_BROKER|USUARIO_DO_BACKEND|SENHA_DO_BACKEND|CHAVE_DO_GEMINI|TROQUE_/.test(v);

export function faltando(grupo) {
  const exigidas = {
    supabase: [['SUPABASE_URL', config.supabase.url], ['SUPABASE_CHAVE_SERVICO', config.supabase.chaveServico]],
    mqtt: [['MQTT_URL', config.mqtt.url], ['MQTT_USUARIO', config.mqtt.usuario], ['MQTT_SENHA', config.mqtt.senha]],
    gemini: [['GEMINI_API_KEY', config.gemini.chave]],
  }[grupo];
  return exigidas.filter(([, v]) => !preenchido(v)).map(([nome]) => nome);
}
