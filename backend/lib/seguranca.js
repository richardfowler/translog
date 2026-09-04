// backend/lib/seguranca.js — hashing, criptografia em coluna, tokens e TOTP
//
// Três chaves diferentes, cada uma com um papel:
//   JWT_SECRET   → assina os tokens de sessão
//   DADOS_SECRET → cifra CPF/CNH/telefone no banco (AES-256-GCM)
//   INDICE_SECRET→ gera o índice cego (HMAC) que permite achar um CPF sem decifrar
//
// Se DADOS_SECRET não estiver definida o app continua funcionando em texto puro
// e avisa alto no boot. Isso é de propósito: é muito pior cifrar com uma chave
// improvisada (e perder o acesso aos dados) do que rodar sem cifrar por um dia.

const crypto = require('crypto');
const argon2 = require('@node-rs/argon2');

// ── Chaves ────────────────────────────────────────────────
const DADOS_SECRET   = process.env.DADOS_SECRET || '';
const INDICE_SECRET  = process.env.INDICE_SECRET || DADOS_SECRET;
const CRIPTO_ATIVA   = DADOS_SECRET.length >= 32;

// scrypt fixa o custo de derivar a chave uma única vez, no boot.
const CHAVE_DADOS  = CRIPTO_ATIVA ? crypto.scryptSync(DADOS_SECRET,  'translog.dados.v1',  32) : null;
const CHAVE_INDICE = CRIPTO_ATIVA ? crypto.scryptSync(INDICE_SECRET, 'translog.indice.v1', 32) : null;

function statusCripto() {
  return {
    ativa: CRIPTO_ATIVA,
    algoritmo: CRIPTO_ATIVA ? 'AES-256-GCM' : null,
    senhas: 'Argon2id',
  };
}

// ── Criptografia de campo (AES-256-GCM) ───────────────────
// Formato guardado: v1.<iv base64url>.<tag base64url>.<cifra base64url>
const PREFIXO = 'v1';

function cifrar(texto) {
  if (texto === null || texto === undefined || texto === '') return null;
  if (!CRIPTO_ATIVA) return String(texto);            // modo texto puro
  const iv = crypto.randomBytes(12);
  const c  = crypto.createCipheriv('aes-256-gcm', CHAVE_DADOS, iv);
  const dados = Buffer.concat([c.update(String(texto), 'utf8'), c.final()]);
  return [PREFIXO, iv.toString('base64url'), c.getAuthTag().toString('base64url'), dados.toString('base64url')].join('.');
}

function decifrar(blob) {
  if (blob === null || blob === undefined || blob === '') return null;
  const s = String(blob);
  if (!s.startsWith(PREFIXO + '.')) return s;         // valor ainda em texto puro
  if (!CRIPTO_ATIVA) return null;                     // cifrado, mas sem a chave
  try {
    const [, iv, tag, dados] = s.split('.');
    const d = crypto.createDecipheriv('aes-256-gcm', CHAVE_DADOS, Buffer.from(iv, 'base64url'));
    d.setAuthTag(Buffer.from(tag, 'base64url'));
    return Buffer.concat([d.update(Buffer.from(dados, 'base64url')), d.final()]).toString('utf8');
  } catch {
    return null;                                      // chave trocada ou dado adulterado
  }
}

function estaCifrado(valor) {
  return typeof valor === 'string' && valor.startsWith(PREFIXO + '.');
}

// ── Índice cego ───────────────────────────────────────────
// Permite `WHERE cpf_hash = $1` sem guardar o CPF em claro. Determinístico de
// propósito: é o que faz o login e a busca exata funcionarem.
function indice(valor) {
  if (valor === null || valor === undefined || valor === '') return null;
  const normal = String(valor).replace(/\D/g, '') || String(valor).trim().toLowerCase();
  const chave = CHAVE_INDICE || Buffer.alloc(32);     // sem chave o índice ainda casa consigo mesmo
  return crypto.createHmac('sha256', chave).update(normal).digest('hex');
}

// ── Senhas (Argon2id) ─────────────────────────────────────
// Parâmetros conforme OWASP: 19 MiB, 2 iterações, paralelismo 1.
const ARGON = { algorithm: 2, memoryCost: 19456, timeCost: 2, parallelism: 1 };

async function hashSenha(senha) {
  return argon2.hash(String(senha), ARGON);
}

// Aceita hash bcrypt antigo para não deslogar ninguém na virada. Quem entrar com
// senha certa e hash bcrypt é re-hasheado em Argon2id na hora (precisaRehash).
async function verificarSenha(hashGuardado, senha) {
  if (!hashGuardado) return { ok: false, precisaRehash: false };
  const h = String(hashGuardado);
  try {
    if (h.startsWith('$argon2')) {
      return { ok: await argon2.verify(h, String(senha)), precisaRehash: false };
    }
    if (h.startsWith('$2a$') || h.startsWith('$2b$') || h.startsWith('$2y$')) {
      const bcrypt = require('bcryptjs');
      const ok = await bcrypt.compare(String(senha), h);
      return { ok, precisaRehash: ok };
    }
  } catch { /* hash corrompido cai no return abaixo */ }
  return { ok: false, precisaRehash: false };
}

// ── Tokens ────────────────────────────────────────────────
// O token vai para o usuário; o banco guarda só o SHA-256. Se o banco vazar,
// ninguém consegue usar um convite ou link de reset a partir do que está lá.
function gerarToken(bytes = 32) {
  return crypto.randomBytes(bytes).toString('base64url');
}
function hashToken(token) {
  return crypto.createHash('sha256').update(String(token)).digest('hex');
}
// Comparação em tempo constante — evita descobrir o token por medida de tempo.
function comparaSegura(a, b) {
  const ba = Buffer.from(String(a || ''));
  const bb = Buffer.from(String(b || ''));
  if (ba.length !== bb.length) return false;
  return crypto.timingSafeEqual(ba, bb);
}

// ── TOTP (RFC 6238) — 6 dígitos, SHA-1, janela de 30s ─────
// Implementado direto no crypto do Node: é código curto, sem dependência que
// muda de API, e compatível com Google Authenticator / Authy / 1Password.
const B32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

function base32Encode(buf) {
  let bits = 0, valor = 0, saida = '';
  for (const byte of buf) {
    valor = (valor << 8) | byte; bits += 8;
    while (bits >= 5) { saida += B32[(valor >>> (bits - 5)) & 31]; bits -= 5; }
  }
  if (bits > 0) saida += B32[(valor << (5 - bits)) & 31];
  return saida;
}
function base32Decode(txt) {
  let bits = 0, valor = 0; const bytes = [];
  for (const ch of String(txt).toUpperCase().replace(/[^A-Z2-7]/g, '')) {
    valor = (valor << 5) | B32.indexOf(ch); bits += 5;
    if (bits >= 8) { bytes.push((valor >>> (bits - 8)) & 255); bits -= 8; }
  }
  return Buffer.from(bytes);
}

function gerarSegredoTotp() {
  return base32Encode(crypto.randomBytes(20));  // 160 bits, o recomendado pela RFC
}

function codigoTotp(segredo, contador) {
  const buf = Buffer.alloc(8);
  buf.writeUInt32BE(Math.floor(contador / 0x100000000), 0);
  buf.writeUInt32BE(contador >>> 0, 4);
  const hmac = crypto.createHmac('sha1', base32Decode(segredo)).update(buf).digest();
  const off  = hmac[hmac.length - 1] & 0x0f;
  const bin  = ((hmac[off] & 0x7f) << 24) | (hmac[off+1] << 16) | (hmac[off+2] << 8) | hmac[off+3];
  return String(bin % 1e6).padStart(6, '0');
}

// janela=1 aceita o código anterior e o seguinte: cobre relógio de celular
// atrasado alguns segundos sem abrir margem real para tentativa e erro.
function verificarTotp(segredo, codigo, janela = 1) {
  const limpo = String(codigo || '').replace(/\D/g, '');
  if (limpo.length !== 6 || !segredo) return false;
  const agora = Math.floor(Date.now() / 1000 / 30);
  for (let i = -janela; i <= janela; i++) {
    if (comparaSegura(codigoTotp(segredo, agora + i), limpo)) return true;
  }
  return false;
}

function uriTotp(segredo, conta, emissor = 'TransLog imediato nexway') {
  return `otpauth://totp/${encodeURIComponent(emissor)}:${encodeURIComponent(conta)}`
       + `?secret=${segredo}&issuer=${encodeURIComponent(emissor)}&algorithm=SHA1&digits=6&period=30`;
}

// Códigos de recuperação: usados uma vez, guardados só como hash.
function gerarCodigosRecuperacao(qtd = 8) {
  return Array.from({ length: qtd }, () =>
    crypto.randomBytes(5).toString('hex').toUpperCase().replace(/(.{5})/, '$1-')
  );
}

// ── Mascaramento ──────────────────────────────────────────
// O dado completo só sai da API para admin. Para todo o resto vai mascarado —
// inclusive na tela do próprio motorista, que não precisa ver o CPF inteiro.
function mascararCpf(cpf) {
  const d = String(cpf || '').replace(/\D/g, '');
  if (d.length !== 11) return d ? '•••' : '';
  return `•••.•••.${d.slice(6, 9)}-${d.slice(9)}`;
}
function mascararTelefone(tel) {
  const d = String(tel || '').replace(/\D/g, '');
  if (d.length < 10) return d ? '•••' : '';
  return `(${d.slice(0, 2)}) ••••-${d.slice(-4)}`;
}
function mascararCnh(cnh) {
  const d = String(cnh || '').replace(/\D/g, '');
  if (!d) return '';
  return '•'.repeat(Math.max(0, d.length - 4)) + d.slice(-4);
}
function mascararEmail(email) {
  const s = String(email || '');
  const i = s.indexOf('@');
  if (i < 1) return s ? '•••' : '';
  const nome = s.slice(0, i);
  return (nome.length <= 2 ? nome[0] + '•' : nome.slice(0, 2) + '•'.repeat(nome.length - 2)) + s.slice(i);
}

module.exports = {
  CRIPTO_ATIVA, statusCripto,
  cifrar, decifrar, estaCifrado, indice,
  hashSenha, verificarSenha,
  gerarToken, hashToken, comparaSegura,
  gerarSegredoTotp, verificarTotp, uriTotp, gerarCodigosRecuperacao,
  mascararCpf, mascararTelefone, mascararCnh, mascararEmail,
};
