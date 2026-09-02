// backend/routes/auth.js
const router  = require('express').Router();
const bcrypt  = require('bcryptjs');
const jwt     = require('jsonwebtoken');
const crypto  = require('crypto');
const { one, run, all } = require('../db/index');
const { autenticar, soAdmin } = require('../middleware/auth');

const SECRET  = process.env.JWT_SECRET || 'dev_secret_troque_em_producao';
const EXPIRES = process.env.JWT_EXPIRES_IN || '30d';

// Microsoft Azure AD config (opcional — só ativa se as env vars existirem)
const MS_CLIENT_ID     = process.env.MS_CLIENT_ID;
const MS_CLIENT_SECRET = process.env.MS_CLIENT_SECRET;
const MS_TENANT_ID     = process.env.MS_TENANT_ID || 'common';
const MS_REDIRECT_URI  = process.env.MS_REDIRECT_URI || `${process.env.APP_URL || 'http://localhost:3000'}/api/auth/microsoft/callback`;
const MS_ENABLED       = !!(MS_CLIENT_ID && MS_CLIENT_SECRET);

// ── POST /api/auth/login ──────────────────────────────────
router.post('/login', async (req, res) => {
  try {
    const { email, senha } = req.body;
    if (!email || !senha) {
      return res.status(400).json({ erro: 'E-mail e senha obrigatórios.' });
    }

    const entrada    = email.toLowerCase().trim();
    const entradaCpf = entrada.replace(/\D/g, ''); // aceita CPF com ou sem pontuação

    let user = await one(
      'SELECT * FROM usuarios WHERE email = $1 AND ativo = true',
      [entrada]
    );

    let perfil = user ? user.perfil : null;
    let hash   = user ? user.senha_hash : null;
    let id     = user ? user.id : null;
    let nome   = user ? user.nome : null;
    let status = null;

    if (!user) {
      const motorista = await one(
        `SELECT * FROM motoristas
         WHERE (email = $1 OR cpf = $1 OR (cpf = $2 AND $2 != '')) AND status != 'inativo'`,
        [entrada, entradaCpf]
      );
      // Exige senha_hash já definido pelo admin — sem hash, sem acesso, sem exceção.
      if (motorista && motorista.senha_hash && motorista.senha_hash.startsWith('$2')) {
        perfil = 'motorista';
        hash   = motorista.senha_hash;
        id     = motorista.id;
        nome   = motorista.nome;
        status = motorista.status;
      }
    }

    // Guarda extra: só aceita hashes bcrypt válidos (formato $2a$/$2b$/$2y$...).
    // Qualquer valor fora desse formato é tratado como "sem senha definida".
    if (!hash || !hash.startsWith('$2')) {
      console.warn(`[login] tentativa falhou (sem hash válido) — identificador: ${entrada}`);
      return res.status(401).json({ erro: 'E-mail ou senha incorretos.' });
    }

    const ok = await bcrypt.compare(senha, hash);
    if (!ok) {
      console.warn(`[login] tentativa falhou (senha incorreta) — identificador: ${entrada}`);
      return res.status(401).json({ erro: 'E-mail ou senha incorretos.' });
    }

    if (perfil !== 'motorista') {
      await run('UPDATE usuarios SET ultimo_login = NOW() WHERE id = $1', [id]);
    }

    console.log(`[login] sucesso — perfil: ${perfil} — id: ${id}`);
    const token = jwt.sign({ id, nome, email: entrada, perfil }, SECRET, { expiresIn: EXPIRES });
    const usuario = { id, nome, email: entrada, perfil };
    if (perfil === 'motorista') usuario.status = status;
    res.json({ token, usuario });
  } catch (e) {
    console.error('Login error:', e.message);
    res.status(500).json({ erro: 'Erro interno.' });
  }
});

// ── GET /api/auth/microsoft/status — diz ao frontend se o SSO está ativo ──
router.get('/microsoft/status', (req, res) => {
  res.json({ enabled: MS_ENABLED });
});

// ── GET /api/auth/microsoft — inicia o fluxo OAuth2 ───────
router.get('/microsoft', (req, res) => {
  if (!MS_ENABLED) return res.status(503).json({ erro: 'Login com Microsoft não configurado.' });

  const state = crypto.randomBytes(16).toString('hex');
  const params = new URLSearchParams({
    client_id: MS_CLIENT_ID,
    response_type: 'code',
    redirect_uri: MS_REDIRECT_URI,
    response_mode: 'query',
    scope: 'openid profile email User.Read',
    state,
  });
  res.redirect(`https://login.microsoftonline.com/${MS_TENANT_ID}/oauth2/v2.0/authorize?${params}`);
});

// ── GET /api/auth/microsoft/callback — recebe o retorno do Azure ──
router.get('/microsoft/callback', async (req, res) => {
  if (!MS_ENABLED) return res.status(503).send('Login com Microsoft não configurado.');

  const { code, error, error_description } = req.query;
  if (error) {
    return res.redirect(`/?erro=${encodeURIComponent(error_description || error)}`);
  }
  if (!code) {
    return res.redirect('/?erro=Código de autorização ausente.');
  }

  try {
    const tokenResp = await fetch(`https://login.microsoftonline.com/${MS_TENANT_ID}/oauth2/v2.0/token`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_id: MS_CLIENT_ID,
        client_secret: MS_CLIENT_SECRET,
        code,
        redirect_uri: MS_REDIRECT_URI,
        grant_type: 'authorization_code',
      }),
    });
    const tokenData = await tokenResp.json();
    if (!tokenResp.ok) {
      console.error('MS token error:', tokenData);
      return res.redirect('/?erro=Falha ao autenticar com a Microsoft.');
    }

    const profileResp = await fetch('https://graph.microsoft.com/v1.0/me', {
      headers: { Authorization: `Bearer ${tokenData.access_token}` },
    });
    const profile = await profileResp.json();
    const email = (profile.mail || profile.userPrincipalName || '').toLowerCase().trim();
    const nome  = profile.displayName || email;

    if (!email) {
      return res.redirect('/?erro=Não foi possível obter o e-mail da conta Microsoft.');
    }

    let user = await one('SELECT * FROM usuarios WHERE email = $1', [email]);
    if (!user) {
      const senhaAleatoria = crypto.randomBytes(24).toString('hex');
      const hash = await bcrypt.hash(senhaAleatoria, 12);
      user = await one(
        `INSERT INTO usuarios (nome, email, senha_hash, perfil, ativo)
         VALUES ($1,$2,$3,'colaborador', true) RETURNING *`,
        [nome, email, hash]
      );
    }
    if (!user.ativo) {
      return res.redirect('/?erro=Sua conta está desativada. Contate o administrador.');
    }

    await run('UPDATE usuarios SET ultimo_login = NOW() WHERE id = $1', [user.id]);

    const jwtToken = jwt.sign(
      { id: user.id, nome: user.nome, email: user.email, perfil: user.perfil },
      SECRET, { expiresIn: EXPIRES }
    );

    res.redirect(`/?ms_token=${jwtToken}`);
  } catch (e) {
    console.error('MS callback error:', e.message);
    res.redirect('/?erro=Erro ao processar login com Microsoft.');
  }
});

// ── GET /api/auth/me ──────────────────────────────────────
router.get('/me', autenticar, async (req, res) => {
  try {
    if (req.user.perfil === 'motorista') {
      const m = await one('SELECT id, nome, email, telefone, cidade_base, status, criado_em::text FROM motoristas WHERE id = $1', [req.user.id]);
      return res.json({ usuario: { ...req.user, ...m } });
    }
    const u = await one('SELECT id, nome, email, perfil, criado_em::text, ultimo_login::text FROM usuarios WHERE id = $1', [req.user.id]);
    res.json({ usuario: u || req.user });
  } catch (e) {
    res.status(500).json({ erro: 'Erro interno.' });
  }
});

// ── PATCH /api/auth/me/senha — trocar a própria senha ─────
router.patch('/me/senha', autenticar, async (req, res) => {
  try {
    const { senha_atual, senha_nova } = req.body;
    if (!senha_nova || senha_nova.length < 8) {
      return res.status(400).json({ erro: 'Nova senha deve ter no mínimo 8 caracteres.' });
    }

    const tabela = req.user.perfil === 'motorista' ? 'motoristas' : 'usuarios';
    const user = await one(`SELECT senha_hash FROM ${tabela} WHERE id = $1`, [req.user.id]);
    if (!user || !user.senha_hash) {
      return res.status(400).json({ erro: 'Usuário sem senha definida.' });
    }

    const ok = await bcrypt.compare(senha_atual || '', user.senha_hash);
    if (!ok) return res.status(401).json({ erro: 'Senha atual incorreta.' });

    const hash = await bcrypt.hash(senha_nova, 12);
    await run(`UPDATE ${tabela} SET senha_hash = $1 WHERE id = $2`, [hash, req.user.id]);
    res.json({ mensagem: 'Senha atualizada.' });
  } catch (e) {
    res.status(500).json({ erro: 'Erro interno.' });
  }
});

// ── GET /api/auth/usuarios ────────────────────────────────
router.get('/usuarios', autenticar, soAdmin, async (req, res) => {
  try {
    const usuarios = await all(
      'SELECT id, nome, email, perfil, setor, ativo, criado_em::text, ultimo_login::text FROM usuarios ORDER BY criado_em DESC'
    );
    res.json(usuarios);
  } catch (e) {
    res.status(500).json({ erro: 'Erro interno.' });
  }
});

// ── POST /api/auth/usuarios — admin cria o usuário direto, já com senha ──
// Caminho mais curto que o convite: o admin cadastra a pessoa e passa o login
// e a senha inicial. Continua existindo o convite por link para quem preferir.
const PERFIS_VALIDOS = ['admin', 'operador', 'colaborador'];
const SETORES_VALIDOS = ['operacao', 'captacao', 'financeiro'];
const RE_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

router.post('/usuarios', autenticar, soAdmin, async (req, res) => {
  try {
    const { nome, email, senha, perfil = 'operador', setor } = req.body;

    if (!nome || !nome.trim()) return res.status(400).json({ erro: 'Informe o nome.' });
    if (!email || !RE_EMAIL.test(email.trim())) return res.status(400).json({ erro: 'E-mail inválido.' });
    if (!senha || senha.length < 8) return res.status(400).json({ erro: 'A senha inicial precisa de no mínimo 8 caracteres.' });
    if (!PERFIS_VALIDOS.includes(perfil)) return res.status(400).json({ erro: 'Perfil inválido.' });

    const setorFinal = perfil === 'colaborador' ? (setor || 'operacao') : null;
    if (setorFinal && !SETORES_VALIDOS.includes(setorFinal)) {
      return res.status(400).json({ erro: 'Setor inválido.' });
    }

    const emailLimpo = email.trim().toLowerCase();
    const existente = await one('SELECT id FROM usuarios WHERE email = $1', [emailLimpo]);
    if (existente) return res.status(409).json({ erro: 'Já existe um usuário com esse e-mail.' });

    const hash = await bcrypt.hash(senha, 12);
    const novo = await one(
      `INSERT INTO usuarios (nome, email, senha_hash, perfil, setor)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, nome, email, perfil, setor, ativo, criado_em::text`,
      [nome.trim(), emailLimpo, hash, perfil, setorFinal]
    );

    // Se havia convite pendente para esse e-mail, ele perde a razão de existir.
    await run('DELETE FROM convites WHERE email = $1 AND usado = false', [emailLimpo]);

    res.status(201).json(novo);
  } catch (e) {
    console.error('POST /auth/usuarios:', e.message);
    res.status(500).json({ erro: 'Erro interno.' });
  }
});

// ── PATCH /api/auth/usuarios/:id/senha — admin redefine a senha de um usuário ──
router.patch('/usuarios/:id/senha', autenticar, soAdmin, async (req, res) => {
  try {
    const { senha_nova } = req.body;
    if (!senha_nova || senha_nova.length < 8) {
      return res.status(400).json({ erro: 'A nova senha precisa de no mínimo 8 caracteres.' });
    }
    const hash = await bcrypt.hash(senha_nova, 12);
    const u = await one(
      'UPDATE usuarios SET senha_hash = $1 WHERE id = $2 RETURNING id, nome, email',
      [hash, req.params.id]
    );
    if (!u) return res.status(404).json({ erro: 'Usuário não encontrado.' });
    res.json({ mensagem: `Senha de ${u.nome} redefinida.` });
  } catch (e) {
    console.error('PATCH /auth/usuarios/:id/senha:', e.message);
    res.status(500).json({ erro: 'Erro interno.' });
  }
});

// ── DELETE /api/auth/usuarios/:id — admin remove um usuário ──
router.delete('/usuarios/:id', autenticar, soAdmin, async (req, res) => {
  try {
    if (req.params.id === req.user.id) {
      return res.status(400).json({ erro: 'Você não pode excluir a própria conta.' });
    }
    const u = await one('DELETE FROM usuarios WHERE id = $1 RETURNING nome', [req.params.id]);
    if (!u) return res.status(404).json({ erro: 'Usuário não encontrado.' });
    res.json({ mensagem: `${u.nome} foi removido.` });
  } catch (e) {
    // Um usuário referenciado em fechamentos/espelhos não pode ser apagado — desativar resolve.
    console.error('DELETE /auth/usuarios/:id:', e.message);
    res.status(409).json({ erro: 'Esse usuário já tem registros no sistema. Desative a conta em vez de excluir.' });
  }
});

// PATCH /api/auth/usuarios/:id — admin edita perfil/setor/ativo de um usuário (ex: colaborador que entrou pela Microsoft)
router.patch('/usuarios/:id', autenticar, soAdmin, async (req, res) => {
  try {
    const { perfil, setor, ativo } = req.body;
    if (perfil && !['admin','operador','colaborador'].includes(perfil)) {
      return res.status(400).json({ erro: 'Perfil inválido.' });
    }
    if (req.params.id === req.user.id && (perfil === 'colaborador' || perfil === 'operador' || ativo === false)) {
      return res.status(400).json({ erro: 'Você não pode remover seu próprio acesso de admin.' });
    }
    const usuario = await one(
      `UPDATE usuarios SET
         perfil = COALESCE($1, perfil),
         setor  = CASE WHEN $1 = 'colaborador' THEN COALESCE($2, setor) ELSE setor END,
         ativo  = COALESCE($3, ativo)
       WHERE id = $4
       RETURNING id, nome, email, perfil, setor, ativo`,
      [perfil || null, setor || null, ativo === undefined ? null : ativo, req.params.id]
    );
    if (!usuario) return res.status(404).json({ erro: 'Usuário não encontrado.' });
    res.json(usuario);
  } catch (e) {
    res.status(500).json({ erro: 'Erro interno.' });
  }
});

// ── POST /api/auth/convidar ───────────────────────────────
router.post('/convidar', autenticar, soAdmin, async (req, res) => {
  try {
    const { email, perfil = 'operador', setor } = req.body;
    if (!email || !RE_EMAIL.test(String(email).trim())) {
      return res.status(400).json({ erro: 'E-mail inválido.' });
    }
    if (!PERFIS_VALIDOS.includes(perfil)) {
      return res.status(400).json({ erro: 'Perfil inválido.' });
    }

    const emailLimpo = email.trim().toLowerCase();
    const jaExiste = await one('SELECT id FROM usuarios WHERE email = $1', [emailLimpo]);
    if (jaExiste) return res.status(409).json({ erro: 'Esse e-mail já tem conta no sistema.' });

    const token   = crypto.randomBytes(32).toString('hex');
    const expira  = new Date(Date.now() + 72 * 3600 * 1000);

    await run('DELETE FROM convites WHERE email = $1 AND usado = false', [emailLimpo]);
    await run(
      'INSERT INTO convites (email, token, perfil, setor, expira_em) VALUES ($1, $2, $3, $4, $5)',
      [emailLimpo, token, perfil, perfil === 'colaborador' ? (setor || null) : null, expira]
    );

    // APP_URL manda quando existir; senão monta a partir do request já com o
    // protocolo correto (o app roda atrás de proxy — ver trust proxy no server.js).
    const host = req.get('x-forwarded-host') || req.get('host');
    const base = (process.env.APP_URL || `${req.protocol}://${host}`).replace(/\/+$/, '');
    const link = `${base}/registro?token=${token}`;
    res.json({ mensagem: 'Convite gerado.', link, token, expira_em: expira.toISOString() });
  } catch (e) {
    console.error(e);
    res.status(500).json({ erro: 'Erro interno.' });
  }
});

// ── GET /api/auth/convite/:token ──────────────────────────
router.get('/convite/:token', async (req, res) => {
  try {
    const convite = await one(
      'SELECT * FROM convites WHERE token = $1 AND usado = false AND expira_em > NOW()',
      [req.params.token]
    );
    if (!convite) return res.status(404).json({ erro: 'Convite inválido ou expirado.' });
    res.json({ email: convite.email, perfil: convite.perfil, setor: convite.setor });
  } catch (e) {
    res.status(500).json({ erro: 'Erro interno.' });
  }
});

// ── POST /api/auth/registrar ──────────────────────────────
router.post('/registrar', async (req, res) => {
  try {
    const { token, nome, senha, setor } = req.body;
    if (!token || !nome || !senha) {
      return res.status(400).json({ erro: 'Dados incompletos.' });
    }
    if (senha.length < 8) {
      return res.status(400).json({ erro: 'Senha mínimo 8 caracteres.' });
    }

    const convite = await one(
      'SELECT * FROM convites WHERE token = $1 AND usado = false AND expira_em > NOW()',
      [token]
    );
    if (!convite) return res.status(400).json({ erro: 'Convite inválido ou expirado.' });
    if (convite.perfil === 'colaborador' && !setor && !convite.setor) {
      return res.status(400).json({ erro: 'Informe o setor em que você trabalha.' });
    }

    const existente = await one('SELECT id FROM usuarios WHERE email = $1', [convite.email]);
    if (existente) return res.status(409).json({ erro: 'E-mail já cadastrado.' });

    const hash = await bcrypt.hash(senha, 12);
    const novo = await one(
      'INSERT INTO usuarios (nome, email, senha_hash, perfil, setor) VALUES ($1, $2, $3, $4, $5) RETURNING id, nome, email, perfil, setor',
      [nome.trim(), convite.email, hash, convite.perfil, convite.perfil === 'colaborador' ? (setor || convite.setor) : null]
    );

    await run('UPDATE convites SET usado = true WHERE token = $1', [token]);

    const jwtToken = jwt.sign(
      { id: novo.id, nome: novo.nome, email: novo.email, perfil: novo.perfil },
      SECRET, { expiresIn: EXPIRES }
    );
    res.status(201).json({ token: jwtToken, usuario: novo });
  } catch (e) {
    console.error(e);
    res.status(500).json({ erro: 'Erro interno.' });
  }
});

// ── POST /api/auth/esqueci-senha — redefinição via CPF + telefone ──
// Fluxo pensado para motoristas cadastrados pelo admin: como não temos
// e-mail/SMS configurado, a identidade é confirmada cruzando CPF + telefone
// (ambos já cadastrados pelo admin), o que é bem mais seguro que CPF sozinho.
router.post('/esqueci-senha', async (req, res) => {
  try {
    const { cpf, telefone, senha_nova } = req.body;
    if (!cpf || !telefone || !senha_nova) {
      return res.status(400).json({ erro: 'Preencha CPF, telefone e nova senha.' });
    }
    if (senha_nova.length < 8) {
      return res.status(400).json({ erro: 'Nova senha deve ter no mínimo 8 caracteres.' });
    }

    const cpfLimpo = cpf.replace(/\D/g, '');
    const telLimpo = telefone.replace(/\D/g, '');
    if (cpfLimpo.length !== 11) {
      return res.status(400).json({ erro: 'CPF inválido.' });
    }

    const motorista = await one(
      `SELECT id, telefone FROM motoristas WHERE cpf = $1 AND status != 'inativo'`,
      [cpfLimpo]
    );
    if (!motorista || (motorista.telefone || '').replace(/\D/g, '') !== telLimpo) {
      return res.status(404).json({ erro: 'CPF ou telefone não conferem com o cadastro. Confira com o administrador.' });
    }

    const hash = await bcrypt.hash(senha_nova, 12);
    await run('UPDATE motoristas SET senha_hash = $1 WHERE id = $2', [hash, motorista.id]);

    res.json({ mensagem: 'Senha redefinida com sucesso.' });
  } catch (e) {
    console.error('esqueci-senha error:', e.message);
    res.status(500).json({ erro: 'Erro interno.' });
  }
});

module.exports = router;
