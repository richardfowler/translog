// backend/lib/arquivos.js — foto e PDF fora do banco (Cloudflare R2)
//
// O sistema sempre guardou arquivo DENTRO do banco, em coluna de texto, no
// formato `data:image/jpeg;base64,...`. Funciona, e foi a decisão certa
// enquanto eram poucos motoristas: nada para configurar, nada para expirar,
// backup do banco é backup de tudo.
//
// O que muda com o tempo: base64 é 33% maior que o arquivo, cada comprovante
// fica em uma linha que o Postgres comprime e guarda, e o banco cresce em
// megabytes por semana. Backup lento, plano estourado, e uma consulta que
// esquece de excluir a coluna passa a trazer dezenas de MB.
//
// Este módulo tira os arquivos de lá SEM mudar o contrato da API:
//
//   - gravar: `guardar(dataUrl)` devolve `r2://chave` (ou o próprio dataUrl,
//     se o R2 não estiver configurado — e aí nada muda em lugar nenhum);
//   - ler: `paraCliente(valor, user)` devolve o dataUrl como sempre, ou um
//     endereço `/api/arquivos/<token>` que a tela usa igual.
//
// Três decisões que valem registro:
//
// 1. SEM R2 CONFIGURADO, O COMPORTAMENTO É EXATAMENTE O DE HOJE. As variáveis
//    ausentes não são erro: são o estado atual do sistema. É o que permite
//    subir este código sem migrar nada e migrar quando quiser.
//
// 2. O BUCKET FICA PRIVADO. São fotos de CNH, de cartão e de comprovante de
//    pagamento — dado pessoal. Nada de URL pública "que ninguém adivinha":
//    quem entrega o arquivo é o servidor, depois de conferir quem pediu.
//
// 3. O ENDEREÇO É DO PRÓPRIO SISTEMA (`/api/arquivos/...`), e não do R2. Isso
//    mantém a política de segurança do navegador (a CSP só permite imagem do
//    próprio domínio) e evita que um link vazado valha para sempre: o token
//    dura 30 minutos.

const crypto = require('crypto');
const jwt = require('jsonwebtoken');

const CONTA = process.env.R2_CONTA;
const BUCKET = process.env.R2_BUCKET;
const CHAVE_ACESSO = process.env.R2_CHAVE;
const SEGREDO = process.env.R2_SEGREDO;

const PREFIXO = 'r2://';
/** Quanto tempo vale o endereço entregue à tela. */
const MINUTOS_DO_LINK = 30;

let cliente = null;
let base = null;

function configurado() {
  return !!(CONTA && BUCKET && CHAVE_ACESSO && SEGREDO);
}

function conectar() {
  if (cliente || !configurado()) return cliente;
  const { AwsClient } = require('aws4fetch');
  cliente = new AwsClient({
    accessKeyId: CHAVE_ACESSO,
    secretAccessKey: SEGREDO,
    service: 's3',
    region: 'auto',
  });
  base = `https://${CONTA}.r2.cloudflarestorage.com/${BUCKET}`;
  return cliente;
}

const ehReferencia = (v) => typeof v === 'string' && v.startsWith(PREFIXO);
const chaveDaReferencia = (v) => String(v).slice(PREFIXO.length);

/** Extensão a partir do tipo, para o arquivo baixado ter nome decente. */
const EXTENSAO = {
  'image/jpeg': 'jpg', 'image/jpg': 'jpg', 'image/png': 'png', 'image/webp': 'webp',
  'image/avif': 'avif', 'image/gif': 'gif', 'image/bmp': 'bmp', 'image/tiff': 'tif',
  'image/heic': 'heic', 'image/heif': 'heif', 'application/pdf': 'pdf',
};

/** Separa um data URL em tipo e bytes. Devolve null se não for um. */
function partirDataUrl(valor) {
  const m = /^data:([^;,]+);base64,(.*)$/s.exec(String(valor || ''));
  if (!m) return null;
  return { tipo: m[1].toLowerCase(), bytes: Buffer.from(m[2].replace(/\s/g, ''), 'base64') };
}

/**
 * Guarda o arquivo e devolve o que vai para a coluna do banco.
 *
 * Sem R2 configurado, devolve o próprio data URL — o sistema continua como
 * sempre foi. Com R2 configurado e uma falha na subida, também devolve o data
 * URL: o motorista no pátio não pode perder o comprovante porque o bucket
 * está fora do ar. A falha fica gritando no log, que é onde ela precisa
 * aparecer.
 */
async function guardar(dataUrl, { prefixo = 'arquivo' } = {}) {
  if (!dataUrl || ehReferencia(dataUrl)) return dataUrl;
  if (!configurado()) return dataUrl;

  const partes = partirDataUrl(dataUrl);
  if (!partes) return dataUrl;

  const agora = new Date();
  const chave =
    `${prefixo}/${agora.getFullYear()}/${String(agora.getMonth() + 1).padStart(2, '0')}/` +
    `${crypto.randomUUID()}.${EXTENSAO[partes.tipo] || 'bin'}`;

  try {
    const r = await conectar().fetch(`${base}/${chave}`, {
      method: 'PUT',
      body: partes.bytes,
      headers: { 'content-type': partes.tipo, 'content-length': String(partes.bytes.length) },
    });
    if (!r.ok) throw new Error(`R2 respondeu ${r.status}`);
    return PREFIXO + chave;
  } catch (e) {
    console.error(
      'ARQUIVO: R2 está configurado mas a subida falhou — guardando no banco como antes.',
      e.message
    );
    return dataUrl;
  }
}

/** Busca o arquivo no R2. Só faz sentido para `r2://`. */
async function ler(ref) {
  if (!ehReferencia(ref)) throw new Error('Isto não é uma referência de arquivo.');
  if (!configurado()) throw new Error('R2 não configurado neste ambiente.');
  const r = await conectar().fetch(`${base}/${chaveDaReferencia(ref)}`);
  if (!r.ok) throw new Error(`R2 respondeu ${r.status}`);
  return {
    tipo: r.headers.get('content-type') || 'application/octet-stream',
    bytes: Buffer.from(await r.arrayBuffer()),
  };
}

/** Apaga de verdade. Usado quando a linha que apontava para o arquivo some. */
async function apagar(ref) {
  if (!ehReferencia(ref) || !configurado()) return false;
  try {
    const r = await conectar().fetch(`${base}/${chaveDaReferencia(ref)}`, { method: 'DELETE' });
    return r.ok || r.status === 404;
  } catch (e) {
    console.error('ARQUIVO: não consegui apagar no R2:', e.message);
    return false;
  }
}

/**
 * O token que autoriza a busca de UM arquivo.
 *
 * `tipo: 'arquivo'` é o que impede um token de sessão de virar chave de
 * arquivo e vice-versa, já que os dois são assinados com o mesmo segredo.
 */
function tokenDe(chave, user) {
  return jwt.sign(
    { tipo: 'arquivo', c: chave, u: user?.id || null },
    process.env.JWT_SECRET,
    { expiresIn: `${MINUTOS_DO_LINK}m` }
  );
}

function chaveDoToken(token) {
  const dados = jwt.verify(token, process.env.JWT_SECRET);
  if (dados?.tipo !== 'arquivo' || !dados.c) throw new Error('Token não é de arquivo.');
  return PREFIXO + dados.c;
}

/** O contrário de EXTENSAO: da extensão da chave de volta para o tipo. */
const TIPO_POR_EXTENSAO = Object.fromEntries(
  Object.entries(EXTENSAO).map(([tipo, ext]) => [ext, tipo])
);

/**
 * O tipo do arquivo, venha ele de onde vier.
 *
 * A tela precisa disto para saber se desenha `<img>` ou `<iframe>`. Com o
 * arquivo no banco, o tipo estava escrito no próprio data URL; com o arquivo
 * no R2, o endereço é um token e não diz nada — mas a chave guardada termina
 * na extensão, e é dela que o tipo volta.
 */
function mimeDe(valor) {
  if (ehReferencia(valor)) {
    const ext = String(valor).split('.').pop().toLowerCase();
    return TIPO_POR_EXTENSAO[ext] || 'application/octet-stream';
  }
  const m = /^data:([^;,]+)[;,]/.exec(String(valor || ''));
  return m ? m[1].toLowerCase() : '';
}

/**
 * O valor que vai para a tela: o data URL de sempre, ou o endereço do
 * arquivo. A tela não precisa saber a diferença — `<img src>` e o link de
 * baixar funcionam igual nos dois casos.
 */
function paraCliente(valor, user) {
  if (!ehReferencia(valor)) return valor;
  return `/api/arquivos/${tokenDe(chaveDaReferencia(valor), user)}`;
}

/**
 * Aplica `paraCliente` a uma lista de campos de um registro, sem copiá-lo, e
 * acrescenta `<campo>_mime` — o tipo, que o endereço sozinho não carrega.
 */
function camposParaCliente(registro, campos, user) {
  if (!registro) return registro;
  for (const c of campos) {
    if (!registro[c]) continue;
    registro[`${c}_mime`] = mimeDe(registro[c]);
    registro[c] = paraCliente(registro[c], user);
  }
  return registro;
}

module.exports = {
  configurado, guardar, ler, apagar, ehReferencia, chaveDaReferencia,
  paraCliente, camposParaCliente, mimeDe, tokenDe, chaveDoToken, partirDataUrl,
  MINUTOS_DO_LINK,
};
