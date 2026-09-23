// backend/lib/midia.js — o que entra como foto ou anexo, e até que tamanho
//
// Tudo que o sistema recebe como imagem ou documento chega no corpo da
// requisição, em base64, e vai para uma coluna TEXT. Duas coisas precisam ser
// conferidas ANTES disso, e estavam espalhadas (ou faltando) rota a rota:
//
// 1. O TAMANHO. Base64 é 33% maior que o arquivo. A tela já encolhe foto para
//    ~250 KB antes de subir, mas o servidor não pode depender disso: quem
//    chama a API com o token na mão não passa pela tela.
//
// 2. O TIPO. Uma coluna de foto que aceita qualquer texto vira um lugar onde
//    se guarda qualquer coisa — e a tela desenha esse conteúdo dentro de um
//    `src`. Aceitar só `data:` de imagem (ou PDF, onde PDF faz sentido) é o
//    que mantém a coluna sendo o que ela diz ser.
//
// Os limites são os mesmos em todo lugar, e vêm do teto de 4,5 MB por
// requisição da Vercel: 3 MB de arquivo dão ~4 MB de texto e cabem com folga.

/** ~3 MB de arquivo, já em base64. */
const LIMITE_BASE64 = 4.2 * 1024 * 1024;
/** O mesmo teto, dito em arquivo, para a mensagem de erro. */
const LIMITE_ARQUIVO_MB = 3;

// A lista é do que sai de câmera e de tela: JPEG e HEIC do celular, PNG das
// capturas, WEBP e AVIF dos navegadores novos, BMP e TIFF de scanner. Fica de
// fora o SVG, que não é foto — é um documento com script dentro.
const RE_IMAGEM = /^data:image\/(jpeg|jpg|png|webp|avif|gif|bmp|tiff?|heic|heif);base64,[A-Za-z0-9+/=\s]+$/i;
const RE_PDF = /^data:application\/pdf;base64,[A-Za-z0-9+/=\s]+$/i;

/** Quantos bytes o arquivo tem de verdade, a partir do texto base64. */
function bytesDeDataUrl(valor) {
  const base64 = String(valor).split(',')[1] || '';
  return Math.round((base64.length * 3) / 4);
}

const mb = (bytes) => `${(bytes / (1024 * 1024)).toFixed(1)} MB`;

/**
 * Confere um valor recebido como mídia.
 *
 * @param {string} valor      o data URL vindo do corpo da requisição
 * @param {object} [opcoes]
 * @param {string} [opcoes.rotulo]   como chamar isso na mensagem ("Foto", "Comprovante")
 * @param {boolean} [opcoes.pdf]     aceita PDF além de imagem
 * @param {number} [opcoes.limite]   teto em caracteres de base64
 * @returns {{ok: true, bytes: number} | {ok: false, erro: string}}
 */
function conferirMidia(valor, { rotulo = 'Arquivo', pdf = false, limite = LIMITE_BASE64 } = {}) {
  if (typeof valor !== 'string' || !valor.trim()) {
    return { ok: false, erro: `${rotulo} não recebido.` };
  }
  if (valor.length > limite) {
    return {
      ok: false,
      erro: `${rotulo} muito grande (${mb(bytesDeDataUrl(valor))}). O limite é ${
        limite === LIMITE_BASE64 ? `${LIMITE_ARQUIVO_MB} MB` : mb((limite * 3) / 4)}.`,
    };
  }
  const ehImagem = RE_IMAGEM.test(valor);
  const ehPdf = pdf && RE_PDF.test(valor);
  if (!ehImagem && !ehPdf) {
    return {
      ok: false,
      erro: pdf
        ? `${rotulo} precisa ser uma imagem ou um PDF.`
        : `${rotulo} precisa ser uma imagem (JPG, PNG ou WEBP).`,
    };
  }
  return { ok: true, bytes: bytesDeDataUrl(valor) };
}

/**
 * Atalho para as rotas: confere e, se reprovar, já responde 400.
 * Devolve `true` quando passou — a rota segue; `false` quando já respondeu.
 */
function exigirMidia(res, valor, opcoes) {
  const r = conferirMidia(valor, opcoes);
  if (r.ok) return true;
  res.status(400).json({ erro: r.erro });
  return false;
}

/** Foto de comprovante (cartão, treinamento): ~1 MB de arquivo. A tela já
 *  entrega ~150 KB; o teto aqui segura quem chamar a API direto. */
const LIMITE_FOTO_COMPROVANTE = Math.round(1.37 * 1024 * 1024);

module.exports = {
  conferirMidia, exigirMidia, bytesDeDataUrl, LIMITE_BASE64, LIMITE_ARQUIVO_MB, LIMITE_FOTO_COMPROVANTE,
};
