// backend/lib/email.js — envio de e-mail transacional
//
// Usa a API HTTP do Resend (https://resend.com), sem dependência nova: é um
// POST com a chave. Configuração no ambiente:
//
//   RESEND_API_KEY   chave da API ("re_...")
//   EMAIL_REMETENTE  quem envia, ex.: "TransLog <nao-responda@seudominio.com.br>"
//                    (o domínio precisa estar verificado no Resend)
//
// Sem a chave, nada é enviado: o conteúdo vai para o log do servidor. Serve
// para desenvolver e testar sem conta de e-mail; em produção fica um aviso
// alto no log, porque quem pediu o link não vai recebê-lo.

const CHAVE = process.env.RESEND_API_KEY || '';
const REMETENTE = process.env.EMAIL_REMETENTE || 'TransLog <onboarding@resend.dev>';

const configurado = () => !!CHAVE;

async function enviar({ para, assunto, html, texto }) {
  if (!CHAVE) {
    const aviso = process.env.NODE_ENV === 'production'
      ? '⚠️  E-MAIL NÃO ENVIADO: RESEND_API_KEY não definida.'
      : '[e-mail de desenvolvimento — RESEND_API_KEY não definida]';
    console.warn(`${aviso}\n   Para: ${para}\n   Assunto: ${assunto}\n   ${texto}`);
    return { enviado: false };
  }
  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${CHAVE}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: REMETENTE, to: [para], subject: assunto, html, text: texto }),
  });
  if (!r.ok) {
    // O corpo da resposta explica (domínio não verificado, chave errada...),
    // mas fica no log: nunca vai para quem pediu o link.
    throw new Error(`Resend respondeu ${r.status}: ${(await r.text()).slice(0, 300)}`);
  }
  return { enviado: true };
}

/** Escapa o que entra no HTML do e-mail (o nome vem do cadastro). */
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[c]));

function emailRedefinirSenha({ nome, link, minutos }) {
  const primeiro = String(nome || '').trim().split(/\s+/)[0] || 'olá';
  const texto =
    `Olá, ${primeiro}.\n\nRecebemos um pedido para redefinir a sua senha no TransLog.\n` +
    `Abra o link abaixo em até ${minutos} minutos para criar uma senha nova:\n\n${link}\n\n` +
    'Se não foi você, ignore este e-mail: a sua senha atual continua valendo.';
  const html = `
<div style="font-family:Arial,Helvetica,sans-serif;max-width:520px;margin:0 auto;color:#0F172A">
  <p style="font-size:16px">Olá, ${esc(primeiro)}.</p>
  <p style="font-size:15px;line-height:1.5">Recebemos um pedido para redefinir a sua senha no
     <strong>TransLog</strong>. O link vale por <strong>${minutos} minutos</strong> e serve uma vez só.</p>
  <p style="margin:28px 0">
    <a href="${esc(link)}" style="background:#047857;color:#fff;text-decoration:none;padding:13px 22px;border-radius:10px;font-weight:bold;display:inline-block">Criar nova senha</a>
  </p>
  <p style="font-size:13px;color:#475569;line-height:1.5">Se o botão não abrir, copie este endereço no navegador:<br>
     <span style="word-break:break-all">${esc(link)}</span></p>
  <p style="font-size:13px;color:#475569">Se não foi você, ignore este e-mail: a sua senha atual continua valendo.</p>
  <p style="font-size:12px;color:#94A3B8;margin-top:32px">imediato nexway · TransLog</p>
</div>`;
  return { assunto: 'Redefinir sua senha — TransLog', html, texto };
}

module.exports = { enviar, configurado, emailRedefinirSenha };
