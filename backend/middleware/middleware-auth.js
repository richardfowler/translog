// backend/middleware/auth.js
const jwt = require('jsonwebtoken');
const SECRET = process.env.JWT_SECRET || 'dev_secret_troque_em_producao';

function autenticar(req, res, next) {
  const h = req.headers.authorization;
  if (!h || !h.startsWith('Bearer ')) {
    return res.status(401).json({ erro: 'Não autenticado.' });
  }
  try {
    req.user = jwt.verify(h.slice(7), SECRET);
    next();
  } catch {
    res.status(401).json({ erro: 'Token inválido ou expirado.' });
  }
}

function soAdmin(req, res, next) {
  if (!req.user || req.user.perfil !== 'admin') {
    return res.status(403).json({ erro: 'Acesso restrito a admins.' });
  }
  next();
}

function adminOuOperador(req, res, next) {
  if (!req.user || !['admin','operador','colaborador'].includes(req.user.perfil)) {
    return res.status(403).json({ erro: 'Acesso negado.' });
  }
  next();
}

// Alias mantido por compatibilidade — colaborador tem o mesmo acesso funcional que admin/operador,
// exceto onde soAdmin é usado explicitamente (convidar, editar/excluir outras contas).
const suporteMotorista = adminOuOperador;

module.exports = { autenticar, soAdmin, adminOuOperador, suporteMotorista };
