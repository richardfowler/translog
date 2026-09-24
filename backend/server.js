// backend/server.js — TransLog imediato nexway v3
require('dotenv').config({ path: require('path').join(__dirname, '../.env') });

const express    = require('express');
const helmet     = require('helmet');
const cors       = require('cors');
const compression = require('compression');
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

// Compressão das respostas (gzip). O app React sai em ~1,5 MB de JS e CSS
// sem compressão; comprimido cai para uma fração disso, e é a diferença
// entre a tela abrir na hora ou ficar branca alguns segundos em rede móvel.
app.use(compression());

// 4,5 MB é o teto da Vercel para o corpo de uma requisição. Aceitar mais aqui
// só faria o sistema se comportar diferente na máquina e em produção: o
// arquivo passaria no teste local e voltaria 413 da plataforma no ar.
app.use(express.json({ limit: '4.5mb' }));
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
app.use('/api/auth/redefinir-senha', limite(15, 10 * F));
app.use('/api/auth/registrar',      limite(60, 10 * F));
app.use('/api/auth/2fa',            limite(15, 30 * F));
// A conferência do código de indicação é aberta (quem se cadastra ainda não
// tem login) e devolve o primeiro nome de quem indicou. Sem limite, dava para
// varrer códigos e montar uma lista de motoristas da empresa.
app.use('/api/indicacoes/validar',  limite(15, 20 * F, 'Muitas tentativas de código. Aguarde alguns minutos.'));

// ── Banco fora do ar ──────────────────────────────────────
// Enquanto o banco não responde, a API diz isso com todas as letras — 503 e
// `indisponivel: true` — em vez de cada rota estourar um 500 diferente. É esse
// sinal que a tela usa para mostrar "sistema temporariamente fora do ar" no
// lugar de uma mensagem de erro qualquer. O /health passa, porque existe
// justamente para responder se o banco já voltou.
let bancoPronto = false;
app.use('/api', (req, res, next) => {
  if (bancoPronto || req.path === '/health') return next();
  res.status(503).json({
    erro: 'O sistema está temporariamente fora do ar. Tente de novo em alguns minutos.',
    indisponivel: true,
  });
});

// ── Rotas da API ──────────────────────────────────────────
app.use('/api/auth',  require('./routes/auth'));
app.use('/api',       require('./routes/motoristas'));
app.use('/api',       require('./routes/dados'));
app.use('/api',       require('./routes/fechamentos'));
app.use('/api',       require('./routes/indicacoes'));
app.use('/api',       require('./routes/agenda'));
app.use('/api',       require('./routes/arquivos'));
app.use('/api',       require('./routes/materiais'));
app.use('/api',       require('./routes/exportar'));

// ── Health check ──────────────────────────────────────────
app.get('/api/health', async (req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({
      status: 'ok', db: 'connected', ts: new Date().toISOString(),
      // Onde os arquivos estão indo parar. Sem isto, um R2 mal configurado
      // ficaria invisível: as fotos continuariam a cair no banco e ninguém
      // saberia — a descoberta seria pelo tamanho do banco, meses depois.
      arquivos: require('./lib/arquivos').configurado() ? 'r2' : 'banco',
      // Se o build do React está no ar. `frontend/dist` não vai no git; um
      // deploy que esquece o `npm run build` sobe a API sem tela nenhuma, e
      // isto confere numa requisição, sem login.
      frontend: temBuildReact ? 'react' : 'ausente',
    });
  } catch (e) {
    // Rota aberta, sem login: o motivo da falha fica no log, não na resposta.
    console.error('GET /api/health:', e.message);
    res.status(503).json({ status: 'error', db: 'indisponivel' });
  }
});

// ── API: rota inexistente ─────────────────────────────────
// Responde JSON. Antes caía no curinga do frontend lá embaixo e devolvia o
// index.html com status 200 — e na Vercel, onde o backend não carrega o build
// do app, estouraria um 500 tentando mandar um arquivo que não está lá.
app.use('/api', (req, res) => res.status(404).json({ erro: 'Rota não encontrada.' }));

// ── Frontend ──────────────────────────────────────────────
//   frontend/dist → o app React compilado pelo Vite (npm run build)
//   frontend/img e frontend/docs → imagens e PDFs, servidos direto daqui
// O frontend Vanilla foi removido (Fase 19 do MIGRACAO.md). Sem o build não
// há tela para servir: a API segue no ar e a raiz responde 503 dizendo o que
// falta, em vez de uma página em branco.
const DIST   = path.join(__dirname, '../frontend/dist');
const ESTATICOS = path.join(__dirname, '../frontend');
const temBuildReact = require('fs').existsSync(path.join(DIST, 'index.html'));

const cacheDoIndex = (res, caminho) => {
  // index.html sempre fresco; o resto pode ficar em cache.
  if (caminho.endsWith('index.html')) res.setHeader('Cache-Control', 'no-cache');
  // Os arquivos do build levam o hash do conteúdo no nome: um arquivo novo é
  // um nome novo. Podem ficar em cache por um ano sem o navegador perguntar
  // de novo a cada visita — a mesma regra que o vercel.json já aplica.
  else if (/[\\/]assets[\\/]/.test(caminho)) res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
};

if (temBuildReact) {
  app.use(express.static(DIST, { setHeaders: cacheDoIndex }));
}
// /img e /docs moram em frontend/ e não são copiados para o dist no
// servidor local (o Vite só os copia no build).
// Fotos mudam raramente: uma semana em cache poupa o navegador de revalidar
// cada imagem a cada visita (era o atraso ao abrir "Sobre a Empresa").
app.use('/img',  express.static(path.join(ESTATICOS, 'img'), { maxAge: '7d' }));
app.use('/docs', express.static(path.join(ESTATICOS, 'docs')));

app.get('*', (req, res) => {
  if (!temBuildReact) {
    return res.status(503).send('Frontend não compilado. Rode `npm run build` no deploy.');
  }
  res.sendFile(path.join(DIST, 'index.html'));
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

  // Banco vazio precisa de um primeiro admin, senão ninguém entra. Em
  // desenvolvimento vale o padrão abaixo. Em PRODUÇÃO, não: a senha padrão está
  // escrita neste arquivo, num repositório, e um banco novo no ar com ela é um
  // admin aberto para quem ler o código. Sem ADMIN_EMAIL e ADMIN_SENHA
  // definidas, nenhum admin é criado e o log diz por quê.
  const producao = process.env.NODE_ENV === 'production';
  if (producao && (!process.env.ADMIN_EMAIL || !process.env.ADMIN_SENHA)) {
    console.error('⚠️  Banco sem usuários e ADMIN_EMAIL/ADMIN_SENHA não definidas — admin inicial NÃO foi criado.');
    return;
  }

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
  // Log de plataforma fica guardado e é lido por quem tem acesso ao projeto.
  if (!producao) console.log(`   🔑 Senha: ${senha}`);
  console.log('   ⚠️  Altere a senha após o primeiro acesso!\n');
}

// ── Inicializar ───────────────────────────────────────────
const PORT = process.env.PORT || 3000;

// Falha de CONEXÃO não é o mesmo que falha de MIGRAÇÃO, e as duas pedem
// reações opostas.
//
// Banco inacessível (suspenso pelo provedor, reiniciando, credencial trocada):
// antes o processo morria, o Render marcava "Failed service" e quem abria o
// sistema via a página genérica do provedor — sem marca e sem explicação.
// Agora o servidor sobe mesmo assim, entrega o app com a tela de
// indisponibilidade e tenta o banco de novo sozinho até ele voltar.
//
// Erro de SQL numa migração é outra história: é defeito de código e não se
// resolve esperando. Nesse caso o processo continua morrendo. Num servidor
// contínuo isso impede a versão nova de entrar no ar; na Vercel a migração
// roda na primeira requisição, não no deploy, e a saída é o Instant Rollback.
const CODIGOS_DE_REDE = new Set([
  'ECONNREFUSED', 'ECONNRESET', 'ENOTFOUND', 'ETIMEDOUT', 'EAI_AGAIN', 'EHOSTUNREACH', 'ENETUNREACH',
]);

// Aperto de mão TLS que não fecha é falha de CONEXÃO, e não defeito de código:
// certificado autoassinado do provedor, cadeia incompleta, relógio errado,
// certificado vencido. Sem esta lista, o deploy no Render morria com
// "self-signed certificate" e status 1, em vez de subir com a tela de
// indisponibilidade — exatamente o caso que a resiliência de boot existe para
// cobrir.
const CODIGOS_DE_TLS = new Set([
  'SELF_SIGNED_CERT_IN_CHAIN', 'DEPTH_ZERO_SELF_SIGNED_CERT',
  'UNABLE_TO_VERIFY_LEAF_SIGNATURE', 'UNABLE_TO_GET_ISSUER_CERT_LOCALLY',
  'CERT_HAS_EXPIRED', 'CERT_NOT_YET_VALID', 'ERR_TLS_CERT_ALTNAME_INVALID', 'EPROTO',
]);

function ehFalhaDeConexao(e) {
  if (!e) return false;
  if (CODIGOS_DE_REDE.has(e.code) || CODIGOS_DE_TLS.has(e.code)) return true;
  const sqlstate = String(e.code || '');
  // 08 = exceção de conexão · 28 = autenticação · 3D000 = banco não existe
  // 53300 = conexões esgotadas · 57P01..57P03 = servidor desligando ou subindo
  if (/^(08|28)/.test(sqlstate)) return true;
  if (['3D000', '53300', '57P01', '57P02', '57P03'].includes(sqlstate)) return true;
  // O driver `pg` não põe código nas falhas de tempo esgotado e de conexão
  // derrubada no meio — só a mensagem as identifica. O mesmo vale para o TLS,
  // que às vezes chega só como texto ("self-signed certificate").
  return /connection|timeout|certificate|self.signed|tls|ssl/i.test(e.message || '');
}

/** O conselho específico para uma falha de TLS, que a mensagem crua não dá. */
function dicaDeTls(e) {
  const texto = `${e.code || ''} ${e.message || ''}`;
  if (!/certificate|self.signed|CERT|TLS|SSL/i.test(texto)) return null;
  return [
    '   O certificado do banco não passou na verificação. Se o provedor usa',
    '   certificado próprio (é o caso do Postgres do Render), ponha o',
    '   certificado dele em DB_CA_CERT — ou, para não conferir, defina',
    '   DB_SSL_SEM_VERIFICAR=1.',
  ].join('\n');
}

// O schema tem centenas de comandos. Num servidor contínuo isso roda uma vez
// por boot; na Vercel, "boot" é cada instância nova, o que poria esse custo na
// primeira requisição de muita gente. A impressão digital do schema.js fica
// gravada em `config` depois de cada migração bem-sucedida: se o arquivo não
// mudou desde então, pula direto.
const VERSAO_SCHEMA = require('crypto')
  .createHash('sha256')
  .update(require('fs').readFileSync(path.join(__dirname, 'db/schema.js')))
  .digest('hex')
  .slice(0, 16);

async function schemaEmDia() {
  try {
    const r = await one(`SELECT valor FROM config WHERE chave = 'schema_versao'`);
    return r?.valor === VERSAO_SCHEMA;
  } catch (e) {
    if (e.code === '42P01') return false;   // banco novo: `config` ainda não existe
    throw e;                                // falha de conexão: quem decide é o boot
  }
}

async function prepararBanco() {
  if (!(await schemaEmDia())) {
    await initSchema();
    await run(
      `INSERT INTO config (chave, valor) VALUES ('schema_versao', $1)
       ON CONFLICT (chave) DO UPDATE SET valor = EXCLUDED.valor, atualizado_em = NOW()`,
      [VERSAO_SCHEMA]
    );
  }
  await criarAdminInicial();
  bancoPronto = true;
}

function falhaFatal(e) {
  console.error('❌ Falha ao inicializar:', e.message);
  process.exit(1);
}

// A espera cresce de 5 em 5 segundos até um minuto: insistir a cada segundo
// não faz o banco voltar mais rápido, só enche o log.
function tentarBancoDeNovo(tentativa) {
  const espera = Math.min(60, 5 * tentativa) * 1000;
  setTimeout(async () => {
    try {
      await prepararBanco();
      console.log('✅ Banco respondeu — sistema liberado.');
    } catch (e) {
      if (!ehFalhaDeConexao(e)) return falhaFatal(e);
      console.error(`⏳ Banco ainda inacessível (tentativa ${tentativa}): ${e.message}`);
      tentarBancoDeNovo(tentativa + 1);
    }
  }, espera);
}

(async () => {
  let esperandoBanco = false;
  try {
    await prepararBanco();
  } catch (e) {
    if (!ehFalhaDeConexao(e)) return falhaFatal(e);
    esperandoBanco = true;
    console.error(`❌ Banco inacessível: ${e.message}`);
    const dica = dicaDeTls(e);
    if (dica) console.error(dica);
    console.error('   O app sobe mesmo assim, com a tela de indisponibilidade, e segue tentando.');
  }

  app.listen(PORT, () => {
    console.log(`\n🚚 TransLog – imediato nexway`);
    console.log(`   http://localhost:${PORT}`);
    console.log(`   PostgreSQL: ${
      !process.env.DATABASE_URL ? '⚠️ DATABASE_URL não definida!'
        : bancoPronto ? 'conectado'
        : '⚠️ inacessível — tentando de novo'}`);
    // Diz se o frontend subiu. Sem isto, um deploy que esquece o
    // `npm run build` sobe só a API e a tela responde 503.
    console.log(temBuildReact
      ? '   Frontend: React (frontend/dist)\n'
      : '   Frontend: ⚠️  ausente — frontend/dist não existe. Rode `npm run build` no deploy.\n');
  });

  if (esperandoBanco) tentarBancoDeNovo(1);
})();
