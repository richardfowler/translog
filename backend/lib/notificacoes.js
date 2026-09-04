// backend/lib/notificacoes.js — o sininho
//
// O motorista mandava o fechamento e ficava no escuro: descobria a aprovação,
// a reprovação ou a resposta de uma ocorrência só se abrisse a tela certa por
// conta própria. Agora todo evento que muda a vida dele gera um aviso.
//
// Regra de ouro deste módulo: notificar NUNCA derruba a ação principal. Se o
// aviso falhar, o fechamento continua aprovado. Por isso tudo aqui engole o
// erro e só registra no log.

const { run, one } = require('../db/index');

// Aviso é resumo, não relatório: o texto longo mora na tela para onde ele leva.
const LIMITE_TITULO = 120;
const LIMITE_MSG    = 400;

const corta = (s, max) => {
  const t = String(s == null ? '' : s).replace(/\s+/g, ' ').trim();
  return t.length > max ? t.slice(0, max - 1) + '…' : t;
};

/**
 * Cria um aviso para um motorista ou usuário.
 * @param {object} p
 * @param {string} p.dono_id    id do destinatário
 * @param {string} p.dono_tipo  'motorista' | 'usuario'
 * @param {string} p.tipo       chave do evento (fechamento_aprovado, ocorrencia_respondida…)
 * @param {string} p.titulo     uma linha, é o que aparece na lista
 * @param {string} [p.mensagem] detalhe curto (motivo da reprovação, por exemplo)
 * @param {string} [p.secao]    seção do app que o clique abre
 */
async function avisar({ dono_id, dono_tipo, tipo, titulo, mensagem, secao }) {
  try {
    if (!dono_id || !['motorista', 'usuario'].includes(dono_tipo) || !titulo) return null;
    return await one(
      `INSERT INTO notificacoes (dono_id, dono_tipo, tipo, titulo, mensagem, secao)
       VALUES ($1,$2,$3,$4,$5,$6) RETURNING id`,
      [dono_id, dono_tipo, String(tipo || 'aviso'), corta(titulo, LIMITE_TITULO),
       mensagem ? corta(mensagem, LIMITE_MSG) : null, secao || null]
    );
  } catch (e) {
    console.error('notificacao:', e.message);
    return null;
  }
}

// Atalho para os avisos de motorista, que são a maioria.
const avisarMotorista = (id, tipo, titulo, mensagem, secao) =>
  avisar({ dono_id: id, dono_tipo: 'motorista', tipo, titulo, mensagem, secao });

async function contarNaoLidas(dono_id, dono_tipo) {
  try {
    const r = await one(
      'SELECT COUNT(*)::int AS n FROM notificacoes WHERE dono_id = $1 AND dono_tipo = $2 AND lida = false',
      [dono_id, dono_tipo]
    );
    return r?.n || 0;
  } catch { return 0; }
}

async function marcarLidas(dono_id, dono_tipo, ids) {
  if (Array.isArray(ids) && ids.length) {
    await run(
      'UPDATE notificacoes SET lida = true, lida_em = NOW() WHERE dono_id = $1 AND dono_tipo = $2 AND id = ANY($3::uuid[])',
      [dono_id, dono_tipo, ids]
    );
  } else {
    await run(
      'UPDATE notificacoes SET lida = true, lida_em = NOW() WHERE dono_id = $1 AND dono_tipo = $2 AND lida = false',
      [dono_id, dono_tipo]
    );
  }
}

module.exports = { avisar, avisarMotorista, contarNaoLidas, marcarLidas };
