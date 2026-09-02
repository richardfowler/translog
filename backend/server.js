// backend/server.js — TransLog imediato nexway v3
require('dotenv').config({ path: require('path').join(__dirname, '../.env') });

const express    = require('express');
const helmet     = require('helmet');
const cors       = require('cors');
const morgan     = require('morgan');
const path       = require('path');
const rateLimit  = require('express-rate-limit');
const bcrypt     = require('bcryptjs');

const { pool, one, run } = require('./db/index');
const { initSchema }     = require('./db/schema');

const app = express();

// Render/Railway ficam atrás de um proxy: sem isso req.protocol volta como "http",
// o que gerava links de convite em http:// (quebrados) e IPs errados no rate limit.
app.set('trust proxy', 1);

// ── Segurança ─────────────────────────────────────────────
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc:    ["'self'"],
      scriptSrc:     ["'self'", "'unsafe-inline'", "'unsafe-eval'"],
      scriptSrcAttr: ["'unsafe-inline'"],
      styleSrc:      ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
      fontSrc:       ["'self'", "https://fonts.gstatic.com"],
      imgSrc:        ["'self'", "data:"],
      connectSrc:    ["'self'", "https://api.z-api.io", "https://viacep.com.br"],
    }
  }
}));

app.use(cors({ origin: '*', methods: ['GET','POST','PUT','PATCH','DELETE'], allowedHeaders: ['Content-Type','Authorization'] }));
app.use(express.json({ limit: '12mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(morgan('dev'));

// Rate limiting
app.use('/api/', rateLimit({ windowMs: 15*60*1000, max: 300, standardHeaders: true, legacyHeaders: false }));
app.use('/api/auth/login', rateLimit({ windowMs: 15*60*1000, max: 20, message: { erro: 'Muitas tentativas. Aguarde.' } }));
app.use('/api/auth/esqueci-senha', rateLimit({ windowMs: 15*60*1000, max: 10, message: { erro: 'Muitas tentativas. Aguarde.' } }));

// ── Rotas da API ──────────────────────────────────────────
app.use('/api/auth',  require('./routes/auth'));
app.use('/api',       require('./routes/motoristas'));
app.use('/api',       require('./routes/dados'));
app.use('/api',       require('./routes/fechamentos'));

// ── Health check ──────────────────────────────────────────
app.get('/api/health', async (req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ status: 'ok', db: 'connected', ts: new Date().toISOString() });
  } catch (e) {
    res.status(503).json({ status: 'error', db: e.message });
  }
});

// ── Frontend ──────────────────────────────────────────────
app.use(express.static(path.join(__dirname, '../frontend')));
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '../frontend/index.html'));
});

// ── Error handler ─────────────────────────────────────────
app.use((err, req, res, next) => {
  console.error('Unhandled:', err.message);
  res.status(500).json({ erro: 'Erro interno.' });
});

// ── Criar admin automaticamente se não existir ───────────
async function criarAdminInicial() {
  const total = await one('SELECT COUNT(*)::int as n FROM usuarios');
  if (total.n > 0) return;

  const nome  = process.env.ADMIN_NOME  || 'Admin';
  const email = process.env.ADMIN_EMAIL || 'admin@nexway.com';
  const senha = process.env.ADMIN_SENHA || 'Nexway@2025';

  const hash = await bcrypt.hash(senha, 12);
  await run(
    `INSERT INTO usuarios (nome, email, senha_hash, perfil) VALUES ($1,$2,$3,'admin')`,
    [nome, email.toLowerCase(), hash]
  );

  console.log('\n✅ Admin criado:');
  console.log(`   📧 Email: ${email}`);
  console.log(`   🔑 Senha: ${senha}`);
  console.log('   ⚠️  Altere a senha após o primeiro acesso!\n');
}

// ── Inicializar ───────────────────────────────────────────
const PORT = process.env.PORT || 3000;

(async () => {
  try {
    await initSchema();
    await criarAdminInicial();

    app.listen(PORT, () => {
      console.log(`\n🚚 TransLog – imediato nexway`);
      console.log(`   http://localhost:${PORT}`);
      console.log(`   PostgreSQL: ${process.env.DATABASE_URL ? 'conectado' : '⚠️ DATABASE_URL não definida!'}\n`);
    });
  } catch (e) {
    console.error('❌ Falha ao inicializar:', e.message);
    process.exit(1);
  }
})();
