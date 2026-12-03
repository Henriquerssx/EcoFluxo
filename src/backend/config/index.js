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

function painelUrls() {
  const lista = texto('PAINEL_URL', 'http://localhost:3001').split(',').map(u => u.trim().replace(/\/+$/, '')).filter(Boolean);
  return lista.length ? lista : ['http://localhost:3001'];
}
/** Origens (protocolo + host + porta) do painel; localhost e 127.0.0.1 valem como o mesmo endereço. */
function origensPermitidas(urls) {
  const origens = new Set();
  for (const u of urls) {
    try {
      const url = new URL(u);
      origens.add(url.origin);
      if (url.hostname === 'localhost') origens.add(url.origin.replace('//localhost', '//127.0.0.1'));
      if (url.hostname === '127.0.0.1') origens.add(url.origin.replace('//127.0.0.1', '//localhost'));
    } catch { console.warn('[config] PAINEL_URL com endereço inválido: ' + u.slice(0, 80)); }
  }
  return origens;
}

/**
 * Política de confiança de proxy reverso (Express `trust proxy`):
 * - Local/Docker (padrão): confia apenas em loopback/redes privadas.
 * - Nuvem (Render/Vercel): defina TRUST_PROXY com o número de saltos (ex.: "1" ou "2").
 *   Normaliza maiúsculas/minúsculas e nunca retorna `true` irrestrito (express-rate-limit).
 */
export function resolverTrustProxy(bruto = texto('TRUST_PROXY')) {
  const valor = String(bruto ?? '').trim();
  if (!valor) return 'loopback, linklocal, uniquelocal';
  const lower = valor.toLowerCase();
  if (lower === 'false' || lower === '0') return false;
  if (lower === 'true') return 1;
  if (/^\d+$/.test(valor)) return Math.min(10, Math.max(1, Number(valor)));
  return valor;
}

/**
 * Resolve porta, host e política de proxy a partir de um objeto de variáveis de ambiente
 * (função pura: permite testes isolados mesmo quando existe `src/backend/.env` local).
 */
export function resolverRede(env = process.env) {
  const lerTexto = (nome, padrao = '') => String(env[nome] ?? padrao).trim();
  const lerNumero = (nome, padrao) => {
    const v = Number(env[nome]);
    return Number.isFinite(v) && v > 0 ? v : padrao;
  };
  return {
    // Em PaaS em nuvem (Render, Railway, Cloud Run), o provedor injeta PORT e exige bind em 0.0.0.0.
    porta: lerNumero('PORTA', lerNumero('PORT', 3000)),
    host: lerTexto('HOST', env.PORT ? '0.0.0.0' : '127.0.0.1'),
    trustProxy: resolverTrustProxy(lerTexto('TRUST_PROXY')),
  };
}

const rede = resolverRede();

export const config = {
  porta: rede.porta,
  host: rede.host,
  trustProxy: rede.trustProxy,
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
    // Entre 1 h e 12 h (uma jornada de trabalho), mesmo que o .env peça mais.
    horas: Math.min(12, Math.max(1, numero('SESSAO_HORAS', 8))),
  },
  // Endereço público do painel: base do link de redefinição de senha enviado por e-mail e origem
  // aceita nos pedidos que alteram algo (CSRF). Fica no .env (e não vem do cabeçalho Host do pedido)
  // para ninguém forjar o link. Vários endereços: separados por vírgula; o primeiro vai no e-mail.
  // Login com Google (OAuth 2.0 / OIDC, RF01 / RNF06): credenciais Web do Google Cloud Console.
  // Sem elas, a opção de login com Google responde indisponível sem afetar e-mail e senha.
  google: {
    clientId: texto('GOOGLE_CLIENT_ID'),
    clientSecret: texto('GOOGLE_CLIENT_SECRET'),
    redirectUri: texto('GOOGLE_REDIRECT_URI'),
  },
  // Verificação em 2 etapas (2FA/MFA, RF01 / RNF06): chave AES-256-GCM dos segredos TOTP em user_mfa.
  mfa: {
    chaveCripto: texto('MFA_CHAVE_CRIPTO'),
  },
  painelUrl: painelUrls()[0],
  origensPainel: origensPermitidas(painelUrls()),
  // Luna (agente de IA): a chave do Google Gemini fica só no servidor; o navegador nunca a recebe.
  gemini: {
    chave: texto('GEMINI_API_KEY'),
    modelo: texto('GEMINI_MODELO', 'gemini-3.5-flash-lite'),
    // Voz da Luna (geração de voz do Gemini) e a voz feminina padrão.
    modeloVoz: texto('GEMINI_MODELO_VOZ', 'gemini-3.8-flash-lite-tts'),
    voz: texto('GEMINI_VOZ', 'Kore'),
    // Cota do plano gratuito: a Luna para de chamar o Gemini antes do limite do Google e responde sem
    // IA, com os dados de agora. Ajuste conforme o limite do modelo usado (requisições por dia e por
    // minuto) no Google AI Studio.
    limiteDia: numero('GEMINI_LIMITE_DIA', 200),
    limiteMinuto: numero('GEMINI_LIMITE_MINUTO', 10),
  },
  mqtt: {
    url: texto('MQTT_URL'),
    usuario: texto('MQTT_USUARIO'),
    senha: texto('MQTT_SENHA'),
    clientId: texto('MQTT_CLIENT_ID', 'ecofluxo-backend-01'),
    // Sem barras nas pontas: "jll/" viraria "jll//+/+/telemetria", que não recebe nada.
    topicoBase: texto('MQTT_TOPICO_BASE', 'jll').replace(/^\/+|\/+$/g, '') || 'jll',
    // Tópico da bancada (sem /telemetria) para o comando do LED antes da primeira mensagem do ESP32.
    prefixoPadrao: texto('MQTT_PREFIXO_PADRAO', 'jll/predio-01/bancada-01').replace(/\/+$/, ''),
  },
};

// Valores de exemplo do .env.example contam como ausentes.
export const preenchido = v => !!v && !/SEU_PROJETO|CHAVE_SERVICE_ROLE|ENDERECO_DO_BROKER|USUARIO_DO_BACKEND|SENHA_DO_BACKEND|CHAVE_DO_GEMINI|TROQUE_|SEU_GOOGLE_CLIENT_ID|SEU_GOOGLE_CLIENT_SECRET/.test(v);

export function faltando(grupo) {
  const exigidas = {
    supabase: [['SUPABASE_URL', config.supabase.url], ['SUPABASE_CHAVE_SERVICO', config.supabase.chaveServico]],
    mqtt: [['MQTT_URL', config.mqtt.url], ['MQTT_USUARIO', config.mqtt.usuario], ['MQTT_SENHA', config.mqtt.senha]],
    gemini: [['GEMINI_API_KEY', config.gemini.chave]],
  }[grupo];
  return exigidas.filter(([, v]) => !preenchido(v)).map(([nome]) => nome);
}
