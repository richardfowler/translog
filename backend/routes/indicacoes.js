// backend/routes/indicacoes.js — indique e ganhe
const router = require('express').Router();
const { one, all, run } = require('../db/index');
const { autenticar, auditar } = require('../middleware/auth');
const { exigir, pode } = require('../lib/permissoes');
const val = require('../lib/validacao');
const ind = require('../lib/indicacoes');
const notif = require('../lib/notificacoes');

// Ler indicação é como ler fechamento: o motorista vê as dele, e do escritório
// só quem cuida de dinheiro entra. Operador consulta, não decide.
function exigirLeitura(req, res, next) {
  if (req.user?.perfil === 'motorista') return next();
  if (pode(req.user?.perfil, 'indicacoes_ver')) return next();
  return res.status(403).json({ erro: 'Acesso negado.' });
}

const STATUS = ['cadastrado', 'aprovado', 'liberado', 'pago', 'recusado', 'cancelado'];

// ── GET /api/indicacoes/minhas — a tela do motorista ──────
router.get('/indicacoes/minhas', autenticar, async (req, res) => {
  try {
    if (req.user.perfil !== 'motorista') return res.status(403).json({ erro: 'Apenas motoristas.' });
    res.json(await ind.resumoDoMotorista(req.user.id));
  } catch (e) {
    console.error('GET /indicacoes/minhas:', e.message);
    res.status(500).json({ erro: e.message });
  }
});

// ── GET /api/indicacoes/validar/:codigo — usado no cadastro ──
// Confirma o nome de quem indicou antes de a pessoa terminar o cadastro, para
// ela ver que digitou o código certo. Rota aberta de propósito: quem está se
// cadastrando ainda não tem login. Devolve só o primeiro nome — o suficiente
// para reconhecer quem te chamou, sem virar uma lista de motoristas da
// empresa para quem ficar tentando códigos.
router.get('/indicacoes/validar/:codigo', async (req, res) => {
  try {
    const indicador = await ind.indicadorDoCodigo(req.params.codigo);
    if (!indicador) return res.json({ valido: false });
    res.json({ valido: true, indicador: String(indicador.nome).split(' ')[0] });
  } catch (e) {
    console.error('GET /indicacoes/validar:', e.message);
    res.json({ valido: false });
  }
});

// ── GET /api/indicacoes — o controle do escritório ────────
router.get('/indicacoes', autenticar, exigirLeitura, async (req, res) => {
  try {
    if (req.user.perfil === 'motorista') {
      return res.json(await ind.resumoDoMotorista(req.user.id));
    }
    const conds = [], params = [];
    if (STATUS.includes(req.query.status)) {
      params.push(req.query.status);
      conds.push(`i.status = $${params.length}`);
    }
    if (req.query.id_indicador && val.validarUUID(req.query.id_indicador)) {
      params.push(req.query.id_indicador);
      conds.push(`i.id_indicador = $${params.length}`);
    }
    if (req.query.busca) {
      params.push(`%${val.limpar(req.query.busca, 120)}%`);
      const n = params.length;
      conds.push(`(ia.nome ILIKE $${n} OR COALESCE(mi.nome, i.nome_indicado) ILIKE $${n} OR i.codigo_usado ILIKE $${n})`);
    }
    const where = conds.length ? 'WHERE ' + conds.join(' AND ') : '';

    const limite = Math.min(Math.max(parseInt(req.query.limit, 10) || 50, 1), 200);
    const pagina = Math.max(parseInt(req.query.page, 10) || 1, 1);
    params.push(limite, (pagina - 1) * limite);

    const indicacoes = await all(
      `SELECT i.id, i.status, i.valor::float, i.motivo, i.origem, i.codigo_usado,
              i.criado_em::text, i.aprovado_em::text, i.liberado_em::text, i.pago_em::text,
              ia.id AS indicador_id, ia.nome AS indicador_nome,
              mi.id AS indicado_id, COALESCE(mi.nome, i.nome_indicado) AS indicado_nome,
              mi.status AS indicado_status
         FROM indicacoes i
         JOIN motoristas ia ON ia.id = i.id_indicador
         LEFT JOIN motoristas mi ON mi.id = i.id_indicado
         ${where}
        ORDER BY i.criado_em DESC
        LIMIT $${params.length - 1} OFFSET $${params.length}`,
      params
    );

    const totais = await one(
      `SELECT COUNT(*)::int AS total,
              COALESCE(SUM(CASE WHEN status='liberado' THEN valor END),0)::float AS a_pagar,
              COALESCE(SUM(CASE WHEN status='pago'     THEN valor END),0)::float AS pago,
              COUNT(*) FILTER (WHERE status IN ('cadastrado','aprovado'))::int AS em_andamento
         FROM indicacoes`
    );

    res.json({ indicacoes, totais, valor_padrao: await ind.valorPadrao(), pagina, limite });
  } catch (e) {
    console.error('GET /indicacoes:', e.message);
    res.status(500).json({ erro: e.message });
  }
});

// ── POST /api/indicacoes — lançamento manual ──────────────
// Para a indicação que aconteceu por fora (o motorista avisou por telefone e
// o indicado se cadastrou sem o código). Amarra os dois pelo cadastro que já
// existe, em vez de deixar a conversa sem registro.
router.post('/indicacoes', autenticar, exigir('indicacoes'), async (req, res) => {
  try {
    const { id_indicador, id_indicado } = req.body || {};
    if (!val.validarUUID(id_indicador || '')) return res.status(400).json({ erro: 'Informe quem indicou.' });
    if (!val.validarUUID(id_indicado || ''))  return res.status(400).json({ erro: 'Informe quem foi indicado.' });
    if (id_indicador === id_indicado) return res.status(400).json({ erro: 'Ninguém indica a si mesmo.' });

    const [quem, indicado] = await Promise.all([
      one('SELECT id, nome, status FROM motoristas WHERE id = $1', [id_indicador]),
      one('SELECT id, nome, status FROM motoristas WHERE id = $1', [id_indicado]),
    ]);
    if (!quem || !indicado) return res.status(404).json({ erro: 'Motorista não encontrado.' });

    const jaTem = await one('SELECT id FROM indicacoes WHERE id_indicado = $1', [id_indicado]);
    if (jaTem) return res.status(409).json({ erro: `${indicado.nome} já consta como indicado em outro registro.` });

    let valor = req.body.valor == null || req.body.valor === '' ? await ind.valorPadrao() : Number(req.body.valor);
    if (!isFinite(valor) || valor < 0) return res.status(400).json({ erro: 'Valor inválido.' });

    const registro = await one(
      `INSERT INTO indicacoes (id_indicador, id_indicado, nome_indicado, valor, origem, criado_por,
                               status, aprovado_em)
       VALUES ($1,$2,$3,$4,'manual',$5,$6,$7)
       RETURNING *, valor::float`,
      [id_indicador, id_indicado, indicado.nome, valor, req.user.id,
       indicado.status === 'aprovado' ? 'aprovado' : 'cadastrado',
       indicado.status === 'aprovado' ? new Date() : null]
    );
    await run('UPDATE motoristas SET indicado_por = $1 WHERE id = $2 AND indicado_por IS NULL',
      [id_indicador, id_indicado]);

    await notif.avisarMotorista(id_indicador, 'indicacao_cadastrada',
      'Indicação registrada',
      `O escritório registrou que você indicou ${indicado.nome}.`, 'indicacoes');
    await auditar(req, 'indicacao_criada', { alvo_tipo: 'indicacao', alvo_id: registro.id,
      detalhe: `${quem.nome} → ${indicado.nome}` });

    res.status(201).json(registro);
  } catch (e) {
    console.error('POST /indicacoes:', e.message);
    res.status(500).json({ erro: e.message });
  }
});

// ── PATCH /api/indicacoes/:id — valor e status ────────────
// Os passos automáticos (cadastrado → aprovado → liberado) acontecem sozinhos.
// Aqui é a decisão humana: pagar, recusar ou corrigir o valor.
const TRANSICOES = {
  cadastrado: ['recusado', 'cancelado', 'aprovado'],
  aprovado:   ['liberado', 'recusado', 'cancelado'],
  liberado:   ['pago', 'recusado', 'cancelado'],
  pago:       [],
  recusado:   ['cancelado', 'aprovado'],
  cancelado:  [],
};

router.patch('/indicacoes/:id', autenticar, exigir('indicacoes'), async (req, res) => {
  try {
    if (!val.validarUUID(req.params.id)) return res.status(400).json({ erro: 'Identificador inválido.' });
    const atual = await one('SELECT * FROM indicacoes WHERE id = $1', [req.params.id]);
    if (!atual) return res.status(404).json({ erro: 'Indicação não encontrada.' });

    const novoStatus = req.body?.status;
    let valor = atual.valor;
    if (req.body?.valor != null && req.body.valor !== '') {
      valor = Number(req.body.valor);
      if (!isFinite(valor) || valor < 0) return res.status(400).json({ erro: 'Valor inválido.' });
    }
    const motivo = val.limpar(req.body?.motivo || '', 300);

    if (novoStatus) {
      if (!STATUS.includes(novoStatus)) return res.status(400).json({ erro: 'Status inválido.' });
      if (novoStatus !== atual.status && !TRANSICOES[atual.status].includes(novoStatus)) {
        return res.status(400).json({
          erro: `Uma indicação ${atual.status} não pode virar ${novoStatus}.`,
        });
      }
      if (novoStatus === 'recusado' && !motivo) {
        return res.status(400).json({ erro: 'Explique o motivo da recusa — o motorista lê essa mensagem.' });
      }
    }

    const status = novoStatus || atual.status;
    const registro = await one(
      `UPDATE indicacoes SET
         status = $2, valor = $3, motivo = COALESCE(NULLIF($4,''), motivo),
         aprovado_em = CASE WHEN $2 = 'aprovado' AND aprovado_em IS NULL THEN NOW() ELSE aprovado_em END,
         liberado_em = CASE WHEN $2 = 'liberado' AND liberado_em IS NULL THEN NOW() ELSE liberado_em END,
         pago_em     = CASE WHEN $2 = 'pago'     AND pago_em     IS NULL THEN NOW() ELSE pago_em     END,
         atualizado_em = NOW()
       WHERE id = $1 RETURNING *, valor::float`,
      [atual.id, status, valor, motivo]
    );

    if (novoStatus && novoStatus !== atual.status) {
      const texto = {
        aprovado:  ['Indicação aprovada', 'O cadastro de quem você indicou foi aprovado.'],
        liberado:  ['Indicação liberada 🎉', 'A sua bonificação está liberada para pagamento.'],
        pago:      ['Indicação paga 💰', `Sua bonificação de indicação foi paga.`],
        recusado:  ['Indicação recusada', motivo || 'Fale com o escritório.'],
        cancelado: ['Indicação cancelada', motivo || 'Fale com o escritório.'],
      }[novoStatus];
      if (texto) {
        await notif.avisarMotorista(atual.id_indicador, `indicacao_${novoStatus}`,
          texto[0], texto[1], 'indicacoes');
      }
      await auditar(req, 'indicacao_status', { alvo_tipo: 'indicacao', alvo_id: atual.id,
        detalhe: `${atual.status} → ${novoStatus}` });
    }

    res.json(registro);
  } catch (e) {
    console.error('PATCH /indicacoes/:id:', e.message);
    res.status(500).json({ erro: e.message });
  }
});

// ── GET/PATCH /api/indicacoes-valor — o valor padrão ──────
router.get('/indicacoes-valor', autenticar, exigirLeitura, async (req, res) => {
  try { res.json({ valor: await ind.valorPadrao() }); }
  catch (e) { res.status(500).json({ erro: e.message }); }
});

router.patch('/indicacoes-valor', autenticar, exigir('indicacoes'), async (req, res) => {
  try {
    const valor = Number(req.body?.valor);
    if (!isFinite(valor) || valor < 0 || valor > 100000) {
      return res.status(400).json({ erro: 'Informe um valor entre 0 e 100.000.' });
    }
    await run(
      `INSERT INTO config (chave, valor, atualizado_em) VALUES ('indicacao_valor', $1, NOW())
       ON CONFLICT (chave) DO UPDATE SET valor = $1, atualizado_em = NOW()`,
      [String(valor)]
    );
    await auditar(req, 'indicacao_valor_alterado', { detalhe: `novo valor: ${valor}` });
    res.json({ valor });
  } catch (e) {
    console.error('PATCH /indicacoes-valor:', e.message);
    res.status(500).json({ erro: e.message });
  }
});

module.exports = router;
