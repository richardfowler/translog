// backend/routes/motoristas.js
const router = require('express').Router();
const bcrypt = require('bcryptjs');
const { one, all, run } = require('../db/index');
const { autenticar, adminOuOperador } = require('../middleware/auth');

// GET /api/motoristas
router.get('/motoristas', autenticar, async (req, res) => {
  try {
    if (req.user.perfil === 'motorista') {
      const m = await one(
        `SELECT m.*, d.numero_cnh, d.categoria_cnh, d.validade_cnh::text, d.validade_toxicologico::text
         FROM motoristas m
         LEFT JOIN documentos d ON d.id_motorista = m.id
         WHERE m.id = $1`,
        [req.user.id]
      );
      return res.json({ total: 1, pagina: 1, dados: m ? [m] : [] });
    }

    const { busca, status, grupo, page = 1, limit = 20 } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);
    const params = [];
    const conds  = [];

    if (status) {
      params.push(status);
      conds.push(`m.status = $${params.length}`);
    }
    if (grupo) {
      params.push(grupo === 'Last' ? 'Last%' : grupo);
      conds.push(grupo === 'Last'
        ? `EXISTS (SELECT 1 FROM operacoes o WHERE o.id = m.id_operacao AND o.nome LIKE $${params.length})`
        : `EXISTS (SELECT 1 FROM operacoes o WHERE o.id = m.id_operacao AND o.nome = $${params.length})`
      );
    }
    if (busca) {
      params.push(`%${busca}%`);
      const n = params.length;
      conds.push(`(m.nome ILIKE $${n} OR m.cpf ILIKE $${n} OR m.telefone ILIKE $${n})`);
    }

    const where = conds.length ? 'WHERE ' + conds.join(' AND ') : '';

    const countParams = [...params];
    const countRow = await one(
      `SELECT COUNT(*)::int as total FROM motoristas m ${where}`,
      countParams
    );

    params.push(parseInt(limit), offset);
    const dados = await all(
      `SELECT m.id, m.nome, m.cpf, m.telefone, m.email, m.cidade_base, m.status,
              m.criado_em::text,
              d.validade_cnh::text, d.validade_toxicologico::text,
              v.placa, v.modelo, v.tipo_veiculo
       FROM motoristas m
       LEFT JOIN documentos d ON d.id_motorista = m.id
       LEFT JOIN veiculos   v ON v.id_motorista = m.id AND v.ativo = true
       ${where}
       ORDER BY m.criado_em DESC
       LIMIT $${params.length - 1} OFFSET $${params.length}`,
      params
    );

    res.json({ total: countRow.total, pagina: parseInt(page), dados });
  } catch (e) {
    console.error('GET /motoristas error:', e.message);
    res.status(500).json({ erro: e.message });
  }
});

// GET /api/motoristas/:id
router.get('/motoristas/:id', autenticar, async (req, res) => {
  try {
    const id = req.params.id;
    if (req.user.perfil === 'motorista' && req.user.id !== id) {
      return res.status(403).json({ erro: 'Acesso negado.' });
    }
    const m = await one(
      `SELECT m.*, d.numero_cnh, d.categoria_cnh,
              d.validade_cnh::text, d.validade_toxicologico::text
       FROM motoristas m
       LEFT JOIN documentos d ON d.id_motorista = m.id
       WHERE m.id = $1`,
      [id]
    );
    if (!m) return res.status(404).json({ erro: 'Motorista não encontrado.' });
    const veiculos = await all('SELECT * FROM veiculos WHERE id_motorista = $1', [id]);
    res.json({ ...m, veiculos });
  } catch (e) {
    console.error('GET /motoristas/:id error:', e.message);
    res.status(500).json({ erro: e.message });
  }
});

// POST /api/motoristas
router.post('/motoristas', autenticar, adminOuOperador, async (req, res) => {
  try {
    const { nome, cpf, telefone, email, cidade_base, senha, id_operacao } = req.body;
    if (!nome || !cpf || !telefone || !cidade_base) {
      return res.status(400).json({ erro: 'Nome, CPF, telefone e cidade base são obrigatórios.' });
    }
    const cpfLimpo = cpf.replace(/\D/g, '');
    const existente = await one('SELECT id FROM motoristas WHERE cpf = $1', [cpfLimpo]);
    if (existente) return res.status(409).json({ erro: 'CPF já cadastrado.' });

    let senhaHash = null;
    if (senha) senhaHash = await bcrypt.hash(senha, 12);

    const m = await one(
      `INSERT INTO motoristas (nome, cpf, telefone, email, cidade_base, senha_hash, id_operacao)
       VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
      [nome.trim(), cpfLimpo, telefone.trim(), email?.toLowerCase()||null, cidade_base.trim(), senhaHash, id_operacao || null]
    );
    res.status(201).json(m);
  } catch (e) {
    console.error('POST /motoristas error:', e.message);
    res.status(500).json({ erro: e.message });
  }
});

// PUT /api/motoristas/:id
router.put('/motoristas/:id', autenticar, async (req, res) => {
  try {
    const { id } = req.params;
    if (req.user.perfil === 'motorista' && req.user.id !== id) {
      return res.status(403).json({ erro: 'Acesso negado.' });
    }
    const campos = [];
    const vals   = [];
    const lista  = req.user.perfil === 'motorista'
      ? ['telefone','email','cidade_base','cep','endereco']
      : ['nome','telefone','email','cidade_base','cep','endereco','status','id_operacao'];

    lista.forEach(c => {
      if (req.body[c] !== undefined) {
        vals.push(req.body[c]);
        campos.push(`${c} = $${vals.length}`);
      }
    });
    if (!campos.length) return res.status(400).json({ erro: 'Nada para atualizar.' });
    vals.push(new Date(), id);
    const m = await one(
      `UPDATE motoristas SET ${campos.join(', ')}, atualizado_em = $${vals.length-1}
       WHERE id = $${vals.length} RETURNING *`,
      vals
    );
    res.json(m);
  } catch (e) {
    console.error('PUT /motoristas error:', e.message);
    res.status(500).json({ erro: e.message });
  }
});

// PATCH /api/motoristas/:id/senha
router.patch('/motoristas/:id/senha', autenticar, async (req, res) => {
  try {
    const { id } = req.params;
    if (req.user.id !== id && !['admin','operador'].includes(req.user.perfil)) {
      return res.status(403).json({ erro: 'Acesso negado.' });
    }
    const { senha } = req.body;
    if (!senha || senha.length < 8) return res.status(400).json({ erro: 'Senha mínimo 8 caracteres.' });
    const hash = await bcrypt.hash(senha, 12);
    await run('UPDATE motoristas SET senha_hash = $1 WHERE id = $2', [hash, id]);
    res.json({ mensagem: 'Senha atualizada.' });
  } catch (e) {
    res.status(500).json({ erro: e.message });
  }
});

// POST /api/motoristas/:id/documentos
router.post('/motoristas/:id/documentos', autenticar, async (req, res) => {
  try {
    if (req.user.perfil === 'motorista' && req.user.id !== req.params.id) {
      return res.status(403).json({ erro: 'Acesso negado.' });
    }
    const { numero_cnh, categoria_cnh, validade_cnh, validade_toxicologico } = req.body;
    const existente = await one('SELECT id FROM documentos WHERE id_motorista = $1', [req.params.id]);
    if (existente) {
      const d = await one(
        `UPDATE documentos SET numero_cnh=$1, categoria_cnh=$2, validade_cnh=$3,
         validade_toxicologico=$4, atualizado_em=NOW()
         WHERE id_motorista=$5 RETURNING *`,
        [numero_cnh, categoria_cnh||'C', validade_cnh, validade_toxicologico||null, req.params.id]
      );
      return res.json(d);
    }
    const d = await one(
      `INSERT INTO documentos (id_motorista, numero_cnh, categoria_cnh, validade_cnh, validade_toxicologico)
       VALUES ($1,$2,$3,$4,$5) RETURNING *`,
      [req.params.id, numero_cnh, categoria_cnh||'C', validade_cnh, validade_toxicologico||null]
    );
    res.status(201).json(d);
  } catch (e) {
    res.status(500).json({ erro: e.message });
  }
});

// GET /api/motoristas/:id/cartao — status do cartão (o motorista só vê o seu)
router.get('/motoristas/:id/cartao', autenticar, async (req, res) => {
  try {
    const { id } = req.params;
    if (req.user.perfil === 'motorista' && req.user.id !== id) {
      return res.status(403).json({ erro: 'Acesso negado.' });
    }
    const m = await one('SELECT status_pagbem AS status_cartao, obs_pagbem AS obs_cartao FROM motoristas WHERE id = $1', [id]);
    if (!m) return res.status(404).json({ erro: 'Motorista não encontrado.' });
    res.json(m);
  } catch (e) {
    res.status(500).json({ erro: e.message });
  }
});

// PATCH /api/motoristas/:id/cartao — admin atualiza o status do cartão
router.patch('/motoristas/:id/cartao', autenticar, adminOuOperador, async (req, res) => {
  try {
    const { status_cartao, obs_cartao } = req.body;
    const validos = ['nao_iniciado', 'em_envio', 'em_analise', 'enviado'];
    if (!validos.includes(status_cartao)) {
      return res.status(400).json({ erro: 'Status inválido.' });
    }
    const m = await one(
      `UPDATE motoristas SET status_pagbem=$1, obs_pagbem=$2, atualizado_em=NOW()
       WHERE id=$3 RETURNING id, status_pagbem AS status_cartao, obs_pagbem AS obs_cartao`,
      [status_cartao, obs_cartao || null, req.params.id]
    );
    if (!m) return res.status(404).json({ erro: 'Motorista não encontrado.' });
    res.json(m);
  } catch (e) {
    res.status(500).json({ erro: e.message });
  }
});

// GET /api/cartoes — admin: lista todos os motoristas com status do cartão (filtro opcional)
router.get('/cartoes', autenticar, adminOuOperador, async (req, res) => {
  try {
    const { status } = req.query;
    const params = [];
    let where = '';
    if (status) { params.push(status); where = 'WHERE status_pagbem = $1'; }
    const dados = await all(
      `SELECT id, nome, cpf, telefone, status_pagbem AS status_cartao, obs_pagbem AS obs_cartao, atualizado_em::text
       FROM motoristas ${where} ORDER BY nome`,
      params
    );
    res.json(dados);
  } catch (e) {
    res.status(500).json({ erro: e.message });
  }
});

module.exports = router;
