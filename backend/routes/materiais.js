// backend/routes/materiais.js — o material em PDF que o escritório sobe
//
// O texto das abas do motorista já era editável pela tela (tabela `config`).
// O MATERIAL não era: os slides dos cinco módulos de treinamento estão no
// repositório, como imagem, e trocar um deles pedia commit e deploy. Era
// exatamente a queixa: "para não ter necessidade de subir no programa".
//
// Aqui o escritório sobe o PDF pela própria tela, e o motorista passa a ver
// o material novo no mesmo instante. Quatro decisões que valem registro:
//
// 1. NADA SUBSTITUI O QUE JÁ EXISTE. Os slides do repositório continuam
//    aparecendo. O PDF entra ao lado deles. É o que torna a mudança
//    reversível: apagar o material devolve a tela ao que ela era.
//
// 2. A LISTAGEM NÃO CARREGA O ARQUIVO. Um PDF de 3 MB vira 4 MB de texto;
//    cinco deles numa resposta JSON seriam 20 MB por abertura de tela. A
//    lista traz só a ficha, e o arquivo vem por um endereço próprio.
//
// 3. ESSE ENDEREÇO É UM TOKEN, pelo mesmo motivo de `routes/arquivos.js`:
//    `<iframe src>` e `<object data>` não mandam cabeçalho de autenticação.
//    Quem autoriza é o token, emitido pela listagem depois de conferir quem
//    pediu, e o campo `tipo` o separa do token de sessão.
//
// 4. QUEM LÊ É QUALQUER UM; QUEM MEXE PRECISA DE `treinamentos`. É a mesma
//    permissão que já governa o texto dessas telas — admin, colaborador e
//    operador — e é decidida aqui, não na tela.

const router = require('express').Router();
const jwt = require('jsonwebtoken');
const { one, all, run } = require('../db/index');
const { autenticar, auditar } = require('../middleware/auth');
const { exigir } = require('../lib/permissoes');
const { validarUUID } = require('../lib/validacao');
const midia = require('../lib/midia');
const arquivos = require('../lib/arquivos');

/** Os cinco módulos, os mesmos de routes/motoristas.js. */
const MODULOS = ['inicio', 'epis', 'patio', 'pnr', 'extravios'];

/**
 * Onde um material pode ser pendurado.
 *
 * As quatro primeiras são as mesmas chaves do texto editável, para quem
 * edita não precisar aprender um segundo vocabulário. As outras cinco são os
 * módulos de treinamento, uma por módulo: é ali que estão "os slides".
 */
const CHAVES = [
  'treinamentos',
  'politica_valores_last',
  'politica_valores_first',
  'sobre_empresa',
  ...MODULOS.map((m) => `treinamentos_${m}`),
];

/** Quantos materiais cabem numa chave. Teto de sanidade, não de produto. */
const MAX_POR_CHAVE = 20;
/** O mesmo prazo do serviço de arquivos: link que vaza não vale para sempre. */
const MINUTOS_DO_LINK = 30;

const tokenDoMaterial = (id, user) =>
  jwt.sign({ tipo: 'material', m: id, u: user?.id || null }, process.env.JWT_SECRET, {
    expiresIn: `${MINUTOS_DO_LINK}m`,
  });

function idDoToken(token) {
  const dados = jwt.verify(token, process.env.JWT_SECRET);
  if (dados?.tipo !== 'material' || !validarUUID(dados.m)) {
    throw new Error('Token não é de material.');
  }
  return dados.m;
}

/**
 * A ficha que vai para a tela: tudo menos o arquivo, mais o endereço dele.
 *
 * `mime` vem do `lib/arquivos`, que sabe tirá-lo tanto do data URL quanto da
 * extensão da chave no R2 — o endereço sozinho não diria o tipo, e a tela
 * precisa dele para decidir entre desenhar um PDF e uma imagem.
 */
const paraCliente = (m, user) => ({
  id: m.id,
  chave: m.chave,
  titulo: m.titulo,
  descricao: m.descricao,
  nome_arquivo: m.nome_arquivo,
  bytes: m.bytes,
  ordem: m.ordem,
  criado_em: m.criado_em,
  atualizado_em: m.atualizado_em,
  mime: arquivos.mimeDe(m.arquivo),
  url: `/api/materiais/arquivo/${tokenDoMaterial(m.id, user)}`,
});

// ── GET /api/materiais — tudo de uma vez, agrupado por chave ───────────────
//
// Existe por causa dos módulos de treinamento: são cinco, mais a aba geral, e
// uma chamada por chave faria seis requisições só para desenhar a tela de
// Treinamentos. Como a listagem não carrega arquivo nenhum, o mapa inteiro é
// pequeno — e uma chamada resolve a tela.
router.get('/materiais', autenticar, async (req, res) => {
  try {
    const linhas = await all(
      `SELECT id, chave, titulo, descricao, arquivo, nome_arquivo, bytes, ordem,
              criado_em, atualizado_em
         FROM materiais WHERE chave = ANY($1::text[])
        ORDER BY chave, ordem, criado_em`,
      [CHAVES]
    );

    const porChave = {};
    for (const m of linhas) {
      (porChave[m.chave] ||= []).push(paraCliente(m, req.user));
    }
    res.json(porChave);
  } catch (e) {
    console.error('GET /materiais:', e.message);
    res.status(500).json({ erro: e.message });
  }
});

// ── GET /api/materiais/:chave — a lista de uma aba, sem os arquivos ────────
router.get('/materiais/:chave', autenticar, async (req, res) => {
  try {
    const { chave } = req.params;
    if (!CHAVES.includes(chave)) return res.status(404).json({ erro: 'Material não encontrado.' });

    const linhas = await all(
      `SELECT id, chave, titulo, descricao, arquivo, nome_arquivo, bytes, ordem,
              criado_em, atualizado_em
         FROM materiais WHERE chave = $1
        ORDER BY ordem, criado_em`,
      [chave]
    );
    res.json(linhas.map((m) => paraCliente(m, req.user)));
  } catch (e) {
    console.error('GET /materiais:', e.message);
    res.status(500).json({ erro: e.message });
  }
});

// ── GET /api/materiais/arquivo/:token — o PDF em si ────────────────────────
//
// Sem `autenticar`, e pelo mesmo motivo de `routes/arquivos.js`: quem carrega
// este endereço é o `<iframe>`, que não manda cabeçalho nenhum. O token é a
// autorização, e ele saiu de uma listagem que já conferiu a sessão.
router.get('/materiais/arquivo/:token', async (req, res) => {
  let id;
  try {
    id = idDoToken(req.params.token);
  } catch {
    // Expirado e adulterado dão a mesma resposta: um não diz mais que o outro.
    return res.status(403).json({ erro: 'Este link de material não vale mais. Recarregue a tela.' });
  }

  try {
    const m = await one('SELECT arquivo, nome_arquivo FROM materiais WHERE id = $1', [id]);
    if (!m) return res.status(404).json({ erro: 'Material não encontrado.' });

    // Duas origens, um caminho só para a tela: o arquivo pode estar no R2 (o
    // caso novo) ou ainda dentro da coluna, em base64 (o caso de sempre).
    let tipo;
    let bytes;
    if (arquivos.ehReferencia(m.arquivo)) {
      ({ tipo, bytes } = await arquivos.ler(m.arquivo));
    } else {
      const partes = arquivos.partirDataUrl(m.arquivo);
      if (!partes) return res.status(500).json({ erro: 'Material gravado em formato desconhecido.' });
      tipo = partes.tipo;
      bytes = partes.bytes;
    }

    res.setHeader('Content-Type', tipo);
    res.setHeader('Content-Length', bytes.length);
    // Dez minutos é menos que o token, então nenhum cache sobrevive a ele.
    res.setHeader('Cache-Control', 'private, max-age=600');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    // A CSP do app inteiro diz `frame-ancestors 'none'` — e ela vale também
    // para ESTA resposta, porque o helmet roda antes de toda rota. Sem esta
    // linha o navegador recusa mostrar o PDF dentro do `<iframe>`, mesmo
    // sendo o próprio sistema abrindo o próprio arquivo. `'self'` libera só
    // as nossas telas; site de fora continua sem poder embutir nada.
    res.setHeader('Content-Security-Policy', "frame-ancestors 'self'");
    if (req.query.baixar) {
      const nome = String(req.query.nome || m.nome_arquivo || 'material').replace(/[^\w.\- ]/g, '');
      res.setHeader('Content-Disposition', `attachment; filename="${nome || 'material'}"`);
    }
    res.end(bytes);
  } catch (e) {
    console.error('GET /materiais/arquivo:', e.message);
    res.status(502).json({ erro: 'Não consegui buscar o material agora. Tente de novo.' });
  }
});

// ── POST /api/materiais/:chave — subir um PDF ──────────────────────────────
router.post('/materiais/:chave', autenticar, exigir('treinamentos'), async (req, res) => {
  try {
    const { chave } = req.params;
    if (!CHAVES.includes(chave)) return res.status(404).json({ erro: 'Material não encontrado.' });

    const titulo = String(req.body.titulo || '').trim();
    if (!titulo) return res.status(400).json({ erro: 'Dê um título ao material.' });
    if (titulo.length > 120) return res.status(400).json({ erro: 'Título muito longo (máx. 120).' });

    const descricao = String(req.body.descricao || '').trim().slice(0, 400) || null;

    // O mesmo conferidor das fotos, com PDF liberado: tipo e tamanho decididos
    // no servidor, porque quem chama a API com o token na mão não passa pela
    // tela que encolhe e valida.
    if (!midia.exigirMidia(res, req.body.arquivo, { rotulo: 'Material', pdf: true })) return;

    const quantos = await one('SELECT COUNT(*)::int AS n FROM materiais WHERE chave = $1', [chave]);
    if (quantos.n >= MAX_POR_CHAVE) {
      return res
        .status(400)
        .json({ erro: `Esta aba já tem ${MAX_POR_CHAVE} materiais. Apague um antes de subir outro.` });
    }

    // Guarda no R2 quando ele estiver configurado; sem isso, no banco, como
    // sempre foi. A tela não vê diferença nenhuma entre os dois casos.
    const guardado = await arquivos.guardar(req.body.arquivo, { prefixo: 'materiais' });

    const nomeArquivo = String(req.body.nome_arquivo || '').trim().slice(0, 160) || null;
    const proxima = await one(
      'SELECT COALESCE(MAX(ordem), -1) + 1 AS n FROM materiais WHERE chave = $1',
      [chave]
    );

    const novo = await one(
      `INSERT INTO materiais (chave, titulo, descricao, arquivo, nome_arquivo, bytes, ordem, criado_por)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
       RETURNING id, chave, titulo, descricao, arquivo, nome_arquivo, bytes, ordem, criado_em, atualizado_em`,
      [
        chave,
        titulo,
        descricao,
        guardado,
        nomeArquivo,
        midia.bytesDeDataUrl(req.body.arquivo),
        proxima.n,
        req.user.id,
      ]
    );

    await auditar(req, 'material_publicado', {
      alvo_tipo: 'material', alvo_id: novo.id, detalhe: `${chave}: ${titulo}`,
    });

    res.status(201).json(paraCliente(novo, req.user));
  } catch (e) {
    console.error('POST /materiais:', e.message);
    res.status(500).json({ erro: e.message });
  }
});

// ── PATCH /api/materiais/:id — renomear ou reordenar ───────────────────────
//
// O arquivo não se troca por aqui de propósito: trocar o PDF mantendo a mesma
// linha deixaria o material anterior órfão no R2 sem que ninguém percebesse.
// Quem quer outro PDF sobe o novo e apaga o velho, e as duas ações aparecem
// na trilha de auditoria.
router.patch('/materiais/:id', autenticar, exigir('treinamentos'), async (req, res) => {
  try {
    const { id } = req.params;
    if (!validarUUID(id)) return res.status(400).json({ erro: 'Identificador inválido.' });

    const atual = await one('SELECT * FROM materiais WHERE id = $1', [id]);
    if (!atual) return res.status(404).json({ erro: 'Material não encontrado.' });

    const campos = [];
    const params = [];
    if (req.body.titulo !== undefined) {
      const titulo = String(req.body.titulo).trim();
      if (!titulo) return res.status(400).json({ erro: 'Dê um título ao material.' });
      if (titulo.length > 120) return res.status(400).json({ erro: 'Título muito longo (máx. 120).' });
      params.push(titulo);
      campos.push(`titulo = $${params.length}`);
    }
    if (req.body.descricao !== undefined) {
      params.push(String(req.body.descricao || '').trim().slice(0, 400) || null);
      campos.push(`descricao = $${params.length}`);
    }
    if (req.body.ordem !== undefined) {
      const ordem = Number(req.body.ordem);
      if (!Number.isInteger(ordem) || ordem < 0 || ordem > 999) {
        return res.status(400).json({ erro: 'Posição inválida.' });
      }
      params.push(ordem);
      campos.push(`ordem = $${params.length}`);
    }
    if (!campos.length) return res.status(400).json({ erro: 'Nada para alterar.' });

    params.push(id);
    const atualizado = await one(
      `UPDATE materiais SET ${campos.join(', ')}, atualizado_em = NOW()
        WHERE id = $${params.length}
        RETURNING id, chave, titulo, descricao, arquivo, nome_arquivo, bytes, ordem, criado_em, atualizado_em`,
      params
    );

    await auditar(req, 'material_alterado', {
      alvo_tipo: 'material', alvo_id: id, detalhe: `${atual.chave}: ${atualizado.titulo}`,
    });

    res.json(paraCliente(atualizado, req.user));
  } catch (e) {
    console.error('PATCH /materiais/:id:', e.message);
    res.status(500).json({ erro: e.message });
  }
});

// ── DELETE /api/materiais/:id — tirar da tela do motorista ─────────────────
router.delete('/materiais/:id', autenticar, exigir('treinamentos'), async (req, res) => {
  try {
    const { id } = req.params;
    if (!validarUUID(id)) return res.status(400).json({ erro: 'Identificador inválido.' });

    const m = await one('SELECT chave, titulo, arquivo FROM materiais WHERE id = $1', [id]);
    if (!m) return res.status(404).json({ erro: 'Material não encontrado.' });

    await run('DELETE FROM materiais WHERE id = $1', [id]);
    // Só depois que a linha sumiu: se o DELETE falhar, o arquivo continua no
    // lugar e a tela segue inteira. A ordem contrária deixaria a ficha
    // apontando para um arquivo que não existe mais.
    await arquivos.apagar(m.arquivo);

    await auditar(req, 'material_apagado', {
      alvo_tipo: 'material', alvo_id: id, detalhe: `${m.chave}: ${m.titulo}`,
    });

    res.json({ mensagem: 'Material removido.' });
  } catch (e) {
    console.error('DELETE /materiais/:id:', e.message);
    res.status(500).json({ erro: e.message });
  }
});

module.exports = router;
