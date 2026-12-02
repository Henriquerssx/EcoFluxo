// Primitivas criptográficas do 2FA/MFA (RF01 / RNF06):
// - Base32 (RFC 4648) e TOTP 6 dígitos / 30 s (RFC 6238 / RFC 4226, HMAC-SHA1) com anti-replay.
// - Cifragem em repouso do segredo TOTP com AES-256-GCM (chave derivada de MFA_CHAVE_CRIPTO).
// - Geração e verificação de 8 códigos de recuperação de uso único (hash SHA-256 com salt).
// Zero dependências externas: usa exclusivamente node:crypto.
import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';

const ALFABETO_BASE32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
const ALFABETO_BACKUP = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // sem 0/O/1/I para evitar erro de digitação
export const PASSO_TOTP_S = 30;
export const DIGITOS_TOTP = 6;

/** Codifica bytes em Base32 sem padding (RFC 4648), padrão dos aplicativos autenticadores. */
export function codificarBase32(buffer) {
  let bits = 0;
  let valor = 0;
  let saida = '';
  for (const byte of buffer) {
    valor = (valor << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      saida += ALFABETO_BASE32[(valor >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) saida += ALFABETO_BASE32[(valor << (5 - bits)) & 31];
  return saida;
}

/** Decodifica Base32 (ignora espaços, hífens e maiúsculas/minúsculas). */
export function decodificarBase32(texto) {
  const limpo = String(texto ?? '').toUpperCase().replace(/[\s=-]+/g, '');
  if (!limpo) throw new Error('Segredo Base32 vazio.');
  let bits = 0;
  let valor = 0;
  const bytes = [];
  for (const ch of limpo) {
    const idx = ALFABETO_BASE32.indexOf(ch);
    if (idx < 0) throw new Error('Caractere Base32 inválido.');
    valor = (valor << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      bytes.push((valor >>> (bits - 8)) & 0xff);
      bits -= 8;
    }
  }
  return Buffer.from(bytes);
}

/** Gera segredo TOTP aleatório de 160 bits (20 bytes) em Base32. */
export function gerarSegredoTotp() {
  return codificarBase32(randomBytes(20));
}

/** Calcula o passo temporal TOTP (epoch_s / 30). */
export const passoAtualTotp = (agoraMs = Date.now()) => Math.floor(agoraMs / 1000 / PASSO_TOTP_S);

/** Gera o código HOTP/TOTP de 6 dígitos (RFC 4226 / RFC 6238, HMAC-SHA1) para um passo específico. */
export function gerarCodigoTotp(segredoBase32, passo = passoAtualTotp()) {
  const chave = decodificarBase32(segredoBase32);
  const contador = Buffer.alloc(8);
  contador.writeBigUInt64BE(BigInt(passo));
  const hmac = createHmac('sha1', chave).update(contador).digest();
  const offset = hmac[hmac.length - 1] & 0x0f;
  const binario = ((hmac[offset] & 0x7f) << 24)
    | ((hmac[offset + 1] & 0xff) << 16)
    | ((hmac[offset + 2] & 0xff) << 8)
    | (hmac[offset + 3] & 0xff);
  return String(binario % (10 ** DIGITOS_TOTP)).padStart(DIGITOS_TOTP, '0');
}

/** Comparação em tempo constante entre duas strings ASCII. */
function igualSeguro(a, b) {
  const ba = Buffer.from(String(a ?? ''));
  const bb = Buffer.from(String(b ?? ''));
  return ba.length === bb.length && timingSafeEqual(ba, bb);
}

/**
 * Valida código TOTP de 6 dígitos na janela ±1 passo (30 s), com proteção anti-replay:
 * qualquer passo <= ultimoPasso já utilizado é recusado mesmo dentro da janela de tolerância.
 * @returns {{ valido: true, passo: number } | { valido: false, motivo: 'FORMAT' | 'REPLAY' | 'INVALID' }}
 */
export function verificarCodigoTotp(segredoBase32, codigo, { agoraMs = Date.now(), janela = 1, ultimoPasso = null } = {}) {
  const limpo = String(codigo ?? '').replace(/[\s-]+/g, '');
  if (!/^\d{6}$/.test(limpo)) return { valido: false, motivo: 'FORMAT' };
  const base = passoAtualTotp(agoraMs);
  for (let delta = -janela; delta <= janela; delta++) {
    const passo = base + delta;
    if (passo < 0) continue;
    const esperado = gerarCodigoTotp(segredoBase32, passo);
    if (igualSeguro(limpo, esperado)) {
      if (ultimoPasso !== null && ultimoPasso !== undefined && passo <= Number(ultimoPasso)) {
        return { valido: false, motivo: 'REPLAY' };
      }
      return { valido: true, passo };
    }
  }
  return { valido: false, motivo: 'INVALID' };
}

/** Deriva chave AES-256 (32 bytes) a partir da chave configurada. */
const derivarChaveAes = chaveTexto => createHash('sha256').update('ecofluxo-mfa-aes:' + String(chaveTexto)).digest();

/** Cifra segredo TOTP com AES-256-GCM (IV aleatório de 96 bits + tag de autenticação de 128 bits). */
export function cifrarSegredo(textoPlano, chaveTexto) {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', derivarChaveAes(chaveTexto), iv);
  const cifrado = Buffer.concat([cipher.update(String(textoPlano), 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return 'v1:' + iv.toString('base64url') + ':' + tag.toString('base64url') + ':' + cifrado.toString('base64url');
}

/** Decifra segredo TOTP protegido por AES-256-GCM; lança erro se a tag ou chave forem inválidas. */
export function decifrarSegredo(pacote, chaveTexto) {
  const partes = String(pacote ?? '').split(':');
  if (partes.length !== 4 || partes[0] !== 'v1') throw new Error('Formato de segredo cifrado inválido.');
  const iv = Buffer.from(partes[1], 'base64url');
  const tag = Buffer.from(partes[2], 'base64url');
  const dados = Buffer.from(partes[3], 'base64url');
  const decipher = createDecipheriv('aes-256-gcm', derivarChaveAes(chaveTexto), iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(dados), decipher.final()]).toString('utf8');
}

/** Normaliza código de recuperação para comparação (maiúsculas, sem hífens/espaços). */
export const normalizarCodigoBackup = codigo => String(codigo ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '');

/** Gera hash SHA-256 com salt aleatório para armazenar código de recuperação com segurança. */
export function hashCodigoBackup(codigo) {
  const salt = randomBytes(16).toString('hex');
  const norm = normalizarCodigoBackup(codigo);
  const digest = createHash('sha256').update(salt + ':' + norm).digest('hex');
  return salt + ':' + digest;
}

/** Confere um código de recuperação contra a lista de hashes; devolve o índice encontrado ou -1. */
export function localizarCodigoBackup(codigo, listaHashes) {
  const norm = normalizarCodigoBackup(codigo);
  if (norm.length < 8 || !Array.isArray(listaHashes)) return -1;
  for (let i = 0; i < listaHashes.length; i++) {
    const [salt, esperado] = String(listaHashes[i] ?? '').split(':');
    if (!salt || !esperado) continue;
    const calculado = createHash('sha256').update(salt + ':' + norm).digest('hex');
    if (igualSeguro(calculado, esperado)) return i;
  }
  return -1;
}

/** Gera 8 códigos de recuperação de uso único no formato XXXX-XXXX-XXXX e seus respectivos hashes. */
export function gerarCodigosRecuperacao(quantidade = 8) {
  const planos = [];
  const hashes = [];
  for (let i = 0; i < quantidade; i++) {
    const bytes = randomBytes(12);
    let bruto = '';
    for (let j = 0; j < 12; j++) bruto += ALFABETO_BACKUP[bytes[j] % ALFABETO_BACKUP.length];
    const formatado = bruto.slice(0, 4) + '-' + bruto.slice(4, 8) + '-' + bruto.slice(8, 12);
    planos.push(formatado);
    hashes.push(hashCodigoBackup(formatado));
  }
  return { planos, hashes };
}

/** Monta URI padrão otpauth://totp/ reconhecida por Google Authenticator, Authy e Microsoft Authenticator. */
export function montarUriOtpAuth({ emissor = 'EcoFluxo', email, segredoBase32 }) {
  const rotulo = encodeURIComponent(emissor + ':' + String(email ?? '').trim().toLowerCase());
  const params = new URLSearchParams({
    secret: segredoBase32,
    issuer: emissor,
    algorithm: 'SHA1',
    digits: String(DIGITOS_TOTP),
    period: String(PASSO_TOTP_S),
  });
  return 'otpauth://totp/' + rotulo + '?' + params.toString();
}

/** Formata segredo Base32 em blocos de 4 caracteres para digitação manual no autenticador. */
export const formatarSegredoManual = segredoBase32 =>
  String(segredoBase32 ?? '').replace(/(.{4})(?=.)/g, '$1 ');