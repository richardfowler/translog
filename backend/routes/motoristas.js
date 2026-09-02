// backend/routes/motoristas.js
const router = require('express').Router();
const bcrypt = require('bcryptjs');
const { one, all, run } = require('../db/index');
const { autenticar, adminOuOperador, suporteMotorista } = require('../middleware/auth');

// Módulos de treinamento em vigor — usado tanto no progresso quanto no cálculo
// de pendências que aparece no card de cada motorista.
const MODULOS_VALIDOS = ['inicio', 'epis', 'patio', 'pnr', 'extravios'];

// GET /api/motoristas
// GET /api/motoristas/exportar — admin: baixa a relação de motoristas em CSV (abre direto no Excel)
router.get('/motoristas/exportar', autenticar, adminOuOperador, async (req, res) => {
  try {
    const dados = await all(`
      SELECT m.nome, m.cpf, m.telefone, m.email, m.cidade_base, m.status,
             m.tipo_motorista, m.preferencia_pagamento,
             o.nome AS operacao, d.numero_cnh, d.categoria_cnh,
             d.validade_cnh::text, d.validade_toxicologico::text,
             m.criado_em::text
      FROM motoristas m
      LEFT JOIN operacoes o ON o.id = m.id_operacao
      LEFT JOIN documentos d ON d.id_motorista = m.id
      ORDER BY m.nome
    `);

    const cab = ['Nome','CPF','Telefone','E-mail','Cidade','Status','Tipo','Preferência de Pagamento','Operação','CNH','Categoria CNH','Validade CNH','Validade Toxicológico','Cadastrado em'];
    const linhaCSV = arr => arr.map(v => {
      const s = (v === null || v === undefined) ? '' : String(v);
      return /[";\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
    }).join(';');

    const linhas = [linhaCSV(cab)];
    dados.forEach(m => linhas.push(linhaCSV([
      m.nome, m.cpf, m.telefone, m.email || '', m.cidade_base, m.status,
      m.tipo_motorista, m.preferencia_pagamento, m.operacao || '',
      m.numero_cnh || '', m.categoria_cnh || '',
      m.validade_cnh ? m.validade_cnh.slice(0,10) : '',
      m.validade_toxicologico ? m.validade_toxicologico.slice(0,10) : '',
      m.criado_em ? m.criado_em.slice(0,10) : '',
    ])));

    const csv = '\uFEFF' + linhas.join('\r\n'); // BOM garante acentos corretos no Excel
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="motoristas_${new Date().toISOString().slice(0,10)}.csv"`);
    res.send(csv);
  } catch (e) {
    console.error('GET /motoristas/exportar:', e.message);
    res.status(500).json({ erro: e.message });
  }
});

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
      // Aceita "João", "444.658.868-02" ou "(16) 98174-5825" — a busca por CPF/telefone
      // compara só os dígitos, então a pontuação digitada não atrapalha.
      params.push(`%${busca}%`);
      const n = params.length;
      const digitos = String(busca).replace(/\D/g, '');
      if (digitos) {
        params.push(`%${digitos}%`);
        const d = params.length;
        conds.push(`(m.nome ILIKE $${n}
                     OR REGEXP_REPLACE(m.cpf, '\\D', '', 'g') LIKE $${d}
                     OR REGEXP_REPLACE(COALESCE(m.telefone,''), '\\D', '', 'g') LIKE $${d})`);
      } else {
        conds.push(`(m.nome ILIKE $${n} OR COALESCE(m.email,'') ILIKE $${n} OR m.cidade_base ILIKE $${n})`);
      }
    }

    const where = conds.length ? 'WHERE ' + conds.join(' AND ') : '';

    const countParams = [...params];
    const countRow = await one(
      `SELECT COUNT(*)::int as total FROM motoristas m ${where}`,
      countParams
    );

    params.push(MODULOS_VALIDOS);
    const pMod = params.length;
    params.push(parseInt(limit), offset);
    const dados = await all(
      `SELECT m.id, m.nome, m.cpf, m.telefone, m.email, m.cidade_base, m.status,
              m.tipo_motorista, m.dias_esporadico,
              m.criado_em::text,
              d.validade_cnh::text, d.validade_toxicologico::text,
              v.placa, v.modelo, v.tipo_veiculo,
              o.nome AS operacao,
              -- Pendências mostradas no card (subqueries evitam multiplicar linhas no JOIN)
              (SELECT COUNT(*)::int FROM treinamento_progresso tp
                WHERE tp.id_motorista = m.id AND tp.modulo_id = ANY($${pMod}::text[])) AS treino_vistos,
              (SELECT COUNT(*)::int FROM fechamentos f
                WHERE f.id_motorista = m.id AND f.status IN ('enviado','em_analise')) AS pagamentos_pendentes,
              (SELECT COUNT(*)::int FROM feedbacks fb
                WHERE fb.id_motorista = m.id AND fb.status IN ('aberto','em_analise')) AS feedbacks_abertos
       FROM motoristas m
       LEFT JOIN documentos d ON d.id_motorista = m.id
       LEFT JOIN veiculos   v ON v.id_motorista = m.id AND v.ativo = true
       LEFT JOIN operacoes  o ON o.id = m.id_operacao
       ${where}
       ORDER BY m.criado_em DESC
       LIMIT $${params.length - 1} OFFSET $${params.length}`,
      params
    );

    dados.forEach(m => { m.treino_total = MODULOS_VALIDOS.length; });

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
router.post('/motoristas', autenticar, suporteMotorista, async (req, res) => {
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
      ? ['telefone','email','cidade_base','cep','endereco','preferencia_pagamento','tipo_motorista','dias_esporadico','obs_esporadico']
      : ['nome','telefone','email','cidade_base','cep','endereco','status','id_operacao','preferencia_pagamento','tipo_motorista','dias_esporadico','obs_esporadico','obs_admin_esporadico'];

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
    if (req.user.id !== id && !['admin','operador','colaborador'].includes(req.user.perfil)) {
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
    const m = await one(
      `SELECT status_pagbem AS status_cartao, obs_pagbem AS obs_cartao,
              cartao_foto_frente, cartao_confirmado_em::text
       FROM motoristas WHERE id = $1`, [id]
    );
    if (!m) return res.status(404).json({ erro: 'Motorista não encontrado.' });
    res.json(m);
  } catch (e) {
    res.status(500).json({ erro: e.message });
  }
});

// PATCH /api/motoristas/:id/cartao/confirmar — motorista confirma recebimento (com foto obrigatória)
router.patch('/motoristas/:id/cartao/confirmar', autenticar, async (req, res) => {
  try {
    const { id } = req.params;
    if (req.user.perfil === 'motorista' && req.user.id !== id) {
      return res.status(403).json({ erro: 'Acesso negado.' });
    }
    const { foto } = req.body;
    if (!foto) return res.status(400).json({ erro: 'Envie a foto da frente do cartão.' });
    const m = await one(
      `UPDATE motoristas SET cartao_foto_frente=$1, cartao_confirmado_em=NOW(), atualizado_em=NOW()
       WHERE id=$2 RETURNING id, cartao_foto_frente, cartao_confirmado_em::text`,
      [foto, id]
    );
    if (!m) return res.status(404).json({ erro: 'Motorista não encontrado.' });
    res.json(m);
  } catch (e) {
    res.status(500).json({ erro: e.message });
  }
});

// PATCH /api/motoristas/:id/cartao — admin atualiza o status do cartão
router.patch('/motoristas/:id/cartao', autenticar, suporteMotorista, async (req, res) => {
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
router.get('/cartoes', autenticar, suporteMotorista, async (req, res) => {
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

// PATCH /api/motoristas/:id/treinamento-logistic — motorista envia foto do treinamento do app Logistic
router.patch('/motoristas/:id/treinamento-logistic', autenticar, async (req, res) => {
  try {
    const { id } = req.params;
    if (req.user.perfil === 'motorista' && req.user.id !== id) {
      return res.status(403).json({ erro: 'Acesso negado.' });
    }
    const { foto } = req.body;
    if (!foto) return res.status(400).json({ erro: 'Envie a foto do treinamento.' });
    const m = await one(
      `UPDATE motoristas SET foto_treinamento_logistic=$1, foto_treinamento_enviada_em=NOW(), atualizado_em=NOW()
       WHERE id=$2 RETURNING id, foto_treinamento_enviada_em::text`,
      [foto, id]
    );
    if (!m) return res.status(404).json({ erro: 'Motorista não encontrado.' });
    res.json(m);
  } catch (e) {
    res.status(500).json({ erro: e.message });
  }
});

// ── TREINAMENTOS: progresso por módulo (motorista marca, admin acompanha) ──

// GET /api/treinamentos/progresso — o próprio motorista vê o que já viu
router.get('/treinamentos/progresso', autenticar, async (req, res) => {
  try {
    const rows = await all('SELECT modulo_id FROM treinamento_progresso WHERE id_motorista = $1', [req.user.id]);
    res.json({ modulos_vistos: rows.map(r => r.modulo_id), total_modulos: MODULOS_VALIDOS.length });
  } catch (e) { res.status(500).json({ erro: e.message }); }
});

// POST /api/treinamentos/progresso — marca um módulo como visto
router.post('/treinamentos/progresso', autenticar, async (req, res) => {
  try {
    const { modulo_id } = req.body;
    if (!MODULOS_VALIDOS.includes(modulo_id)) return res.status(400).json({ erro: 'Módulo inválido.' });
    await run(
      `INSERT INTO treinamento_progresso (id_motorista, modulo_id) VALUES ($1,$2)
       ON CONFLICT (id_motorista, modulo_id) DO NOTHING`,
      [req.user.id, modulo_id]
    );
    res.json({ ok: true });
  } catch (e) { res.status(500).json({ erro: e.message }); }
});

// GET /api/treinamentos/progresso-todos — admin: visão geral de todos os motoristas
router.get('/treinamentos/progresso-todos', autenticar, suporteMotorista, async (req, res) => {
  try {
    // Conta só os módulos que ainda existem — módulos antigos removidos da lista
    // não podem inflar o progresso e dar "completo" pra quem não terminou.
    const rows = await all(`
      SELECT m.id, m.nome, m.cpf, m.telefone, m.status,
             o.nome AS operacao,
             COUNT(tp.modulo_id)::int AS modulos_vistos
      FROM motoristas m
      LEFT JOIN operacoes o ON o.id = m.id_operacao
      LEFT JOIN treinamento_progresso tp
             ON tp.id_motorista = m.id AND tp.modulo_id = ANY($1::text[])
      WHERE m.status IN ('aprovado','pendente','suspenso')
      GROUP BY m.id, m.nome, m.cpf, m.telefone, m.status, o.nome
      ORDER BY m.nome
    `, [MODULOS_VALIDOS]);
    res.json(rows.map(r => ({ ...r, total_modulos: MODULOS_VALIDOS.length, completo: r.modulos_vistos >= MODULOS_VALIDOS.length })));
  } catch (e) { res.status(500).json({ erro: e.message }); }
});

module.exports = router;
