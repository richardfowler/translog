// backend/server.js — TransLog imediato nexway v3
require('dotenv').config({ path: require('path').join(__dirname, '../.env') });

const express    = require('express');
const helmet     = require('helmet');
const cors       = require('cors');
const morgan     = require('morgan');
const path       = require('path');
const rateLimit  = require('express-rate-limit');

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
      // 'unsafe-eval' foi removido: nada no app precisa de eval/new Function, e
      // mantê-lo abria caminho para um XSS virar execução de código arbitrário.
      scriptSrc:     ["'self'", "'unsafe-inline'"],
      scriptSrcAttr: ["'unsafe-inline'"],   // os onclick= do HTML dependem disso
      styleSrc:      ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
      fontSrc:       ["'self'", "https://fonts.gstatic.com"],
      imgSrc:        ["'self'", "data:"],
      // A consulta de CEP passou a ser feita pelo servidor, então o navegador
      // não precisa mais falar com o ViaCEP.
      connectSrc:    ["'self'", "https://api.z-api.io"],
      objectSrc:     ["'none'"],            // sem Flash/plugin embutido
      baseUri:       ["'self'"],            // impede <base> injetado sequestrar links
      formAction:    ["'self'"],            // formulário não posta para fora
      frameAncestors:["'none'"],            // ninguém coloca o app dentro de iframe
      upgradeInsecureRequests: [],
    }
  },
  // Um ano de HSTS: depois da primeira visita o navegador recusa http://
  hsts: { maxAge: 31536000, includeSubDomains: true, preload: true },
  referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
  crossOriginOpenerPolicy: { policy: 'same-origin' },
}));

// Sem APIs de dispositivo: o app não usa câmera, microfone nem geolocalização.
app.use((req, res, next) => {
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=(), usb=()');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  next();
});

// CORS fechado: o frontend é servido pelo mesmo domínio. `origin: '*'` deixava
// qualquer site chamar a API com o token da vítima.
const ORIGENS = (process.env.CORS_ORIGENS || '').split(',').map(o => o.trim()).filter(Boolean);
app.use(cors({
  origin: (origem, cb) => {
    if (!origem) return cb(null, true);            // app mesmo domínio, curl, apps nativos
    if (!ORIGENS.length) return cb(null, false);   // por padrão, ninguém de fora
    cb(null, ORIGENS.includes(origem));
  },
  methods: ['GET','POST','PUT','PATCH','DELETE'],
  allowedHeaders: ['Content-Type','Authorization'],
}));

app.use(express.json({ limit: '12mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));
app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));

// Rejeita JSON malformado com uma mensagem clara em vez de estourar 500.
app.use((err, req, res, next) => {
  if (err instanceof SyntaxError && 'body' in err) return res.status(400).json({ erro: 'Requisição malformada.' });
  next(err);
});

// ── Rate limiting ─────────────────────────────────────────
// Limite por IP. O bloqueio por conta (5 erros = 15 min) fica em routes/auth.js:
// os dois juntos cobrem tanto o ataque distribuído quanto o foco numa conta só.
const limite = (min, max, msg) => rateLimit({
  windowMs: min * 60 * 1000, max,
  standardHeaders: true, legacyHeaders: false,
  message: { erro: msg || 'Muitas tentativas. Aguarde alguns minutos.' },
});
// RATE_LIMIT_FATOR só existe para a bateria de testes automatizados poder
// rodar centenas de logins seguidos.
//
// "Em produção fica em 1" era uma intenção, não uma regra: bastava a variável
// existir no ambiente — por descuido ou por cópia de configuração de teste —
// para os limites de login afrouxarem sem ninguém notar. Agora produção
// ignora a variável em vez de confiar em quem configura.
const F = process.env.NODE_ENV === 'production'
  ? 1
  : Math.max(1, Number(process.env.RATE_LIMIT_FATOR) || 1);
app.use('/api/', limite(15, 300 * F));
app.use('/api/auth/login',          limite(15, 20 * F));
app.use('/api/auth/login/2fa',      limite(15, 20 * F, 'Muitas tentativas de código. Aguarde.'));
app.use('/api/auth/esqueci-senha',  limite(15, 10 * F));
app.use('/api/auth/registrar',      limite(60, 10 * F));
app.use('/api/auth/2fa',            limite(15, 30 * F));
// A conferência do código de indicação é aberta (quem se cadastra ainda não
// tem login) e devolve o primeiro nome de quem indicou. Sem limite, dava para
// varrer códigos e montar uma lista de motoristas da empresa.
app.use('/api/indicacoes/validar',  limite(15, 20 * F, 'Muitas tentativas de código. Aguarde alguns minutos.'));

// ── Rotas da API ──────────────────────────────────────────
app.use('/api/auth',  require('./routes/auth'));
app.use('/api',       require('./routes/motoristas'));
app.use('/api',       require('./routes/dados'));
app.use('/api',       require('./routes/fechamentos'));
app.use('/api',       require('./routes/indicacoes'));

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
// Durante a migração para React convivem dois frontends:
//   frontend/dist  → o app React compilado pelo Vite (npm run build)
//   frontend/      → o frontend Vanilla original, intacto
// Se o build existe, ele manda. Se não existe — porque ninguém rodou o build
// ainda, ou porque o dist foi apagado — cai no Vanilla e o sistema continua
// no ar exatamente como antes. Apagar frontend/dist reverte a migração.
const DIST   = path.join(__dirname, '../frontend/dist');
const VANILLA = path.join(__dirname, '../frontend');
const temBuildReact = require('fs').existsSync(path.join(DIST, 'index.html'));

const cacheDoIndex = (res, caminho) => {
  // index.html sempre fresco; o resto pode ficar em cache.
  if (caminho.endsWith('index.html')) res.setHeader('Cache-Control', 'no-cache');
};

if (temBuildReact) {
  app.use(express.static(DIST, { setHeaders: cacheDoIndex }));
}
// Segue servindo /img, /docs e /vendor — que continuam morando em frontend/ e
// são usados pelas duas versões, sem cópia duplicada dentro do dist.
app.use(express.static(VANILLA, { setHeaders: cacheDoIndex }));

app.get('*', (req, res) => {
  res.sendFile(path.join(temBuildReact ? DIST : VANILLA, 'index.html'));
});

// ── Error handler ─────────────────────────────────────────
app.use((err, req, res, next) => {
  // O detalhe vai para o log do servidor; o cliente recebe só a mensagem
  // genérica. Stack trace na resposta é mapa da mina para quem ataca.
  console.error('Unhandled:', err.stack || err.message);
  res.status(500).json({ erro: 'Erro interno.' });
});

// ── Criar admin automaticamente se não existir ───────────
async function criarAdminInicial() {
  const total = await one('SELECT COUNT(*)::int as n FROM usuarios');
  if (total.n > 0) return;

  const nome  = process.env.ADMIN_NOME  || 'Admin';
  const email = process.env.ADMIN_EMAIL || 'admin@nexway.com';
  const senha = process.env.ADMIN_SENHA || 'Nexway@2025';

  const hash = await require('./lib/seguranca').hashSenha(senha);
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
      console.log(`   PostgreSQL: ${process.env.DATABASE_URL ? 'conectado' : '⚠️ DATABASE_URL não definida!'}`);
      // Diz qual frontend subiu. Sem isto, um deploy que esquece o
      // `npm run build` serve o Vanilla calado e parece que nada mudou.
      console.log(temBuildReact
        ? '   Frontend: React (frontend/dist)\n'
        : '   Frontend: ⚠️  Vanilla — frontend/dist não existe. Rode `npm run build` no deploy.\n');
    });
  } catch (e) {
    console.error('❌ Falha ao inicializar:', e.message);
    process.exit(1);
  }
})();
