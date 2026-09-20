// backend/db/index.js — PostgreSQL nativo
const { Pool } = require('pg');

// Na Vercel cada instância de função tem o próprio pool, e várias instâncias
// sobem juntas num pico. Com `max: 10` por instância, isso abriria dezenas de
// conexões diretas no banco. Lá o pool é pequeno, as conexões ociosas saem
// logo, e a DATABASE_URL deve ser a "pooled" do Neon (PgBouncer), que
// multiplexa as conexões do lado dele.
const NA_VERCEL = !!process.env.VERCEL;

// TLS. Antes era sempre `rejectUnauthorized: false`: a conexão ia cifrada, mas
// o certificado do servidor não era conferido — o que deixa passar um
// intermediário se fazendo de banco. Verificar é o certo, e é o padrão aqui.
//
// O que essa regra custou na primeira tentativa: o Postgres do RENDER usa
// certificado autoassinado, e a verificação derrubou o deploy com
// "self-signed certificate". Ligar a verificação pensando só no destino
// (Neon, que tem certificado público) quebrou o provedor onde o sistema
// roda hoje.
//
// A ordem abaixo é a de quem sabe mais sobre o banco, primeiro:
//
//   1. DB_CA_CERT   — a autoridade do provedor, colada no ambiente. É o
//                     melhor dos dois mundos: verificação ligada, com a raiz
//                     certa. O Render oferece esse certificado para download.
//   2. DB_SSL_SEM_VERIFICAR=1 — a saída explícita, para quem decidiu abrir mão.
//   3. Render sem nenhuma das duas — conexão cifrada e certificado não
//      conferido, com aviso no log. É o comportamento que o sistema sempre
//      teve nesse provedor; o que não pode é o app não subir.
//   4. Qualquer outro — verifica.
//
// Quando a URL traz `sslmode=` (a do Neon traz), é ela que manda: o driver dá
// precedência aos parâmetros da connection string.
function hostDoBanco(url) {
  try { return new URL(url).hostname; } catch { return ''; }
}

/** Host de banco do Render: `algo.oregon-postgres.render.com` (externo) ou
 *  `dpg-xxxxx-a` (interno, um rótulo só, na rede privada deles). */
function ehRender(url) {
  const h = hostDoBanco(url);
  return /\.render\.com$/i.test(h) || /^dpg-[a-z0-9-]+$/i.test(h);
}

function configSsl() {
  const url = process.env.DATABASE_URL || '';
  const producao = process.env.NODE_ENV === 'production' || NA_VERCEL;
  if (!producao && !/sslmode=/.test(url)) return false;

  if (process.env.DB_CA_CERT) {
    return { ca: process.env.DB_CA_CERT, rejectUnauthorized: true };
  }
  if (process.env.DB_SSL_SEM_VERIFICAR === '1') {
    return { rejectUnauthorized: false };
  }
  if (ehRender(url)) {
    console.warn(
      'BANCO: o Postgres do Render usa certificado autoassinado — a conexão vai ' +
      'cifrada, mas SEM conferir o certificado. Para conferir, baixe o ' +
      'certificado no painel do Render e ponha o conteúdo em DB_CA_CERT.'
    );
    return { rejectUnauthorized: false };
  }
  return { rejectUnauthorized: true };
}

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: configSsl(),
  max: NA_VERCEL ? 5 : 10,
  idleTimeoutMillis: NA_VERCEL ? 5000 : 30000,
  // O Neon suspende o compute ocioso e acorda na primeira conexão. 5s podia
  // cortar justamente essa, e a pessoa via "sistema fora do ar" à toa.
  connectionTimeoutMillis: 10000,
});

pool.on('error', (err) => {
  console.error('Pool error:', err.message);
});

// Fluid compute: fecha as conexões ociosas antes de a instância ser suspensa,
// em vez de deixá-las penduradas até o banco derrubar. Só existe na Vercel.
if (NA_VERCEL) {
  try {
    require('@vercel/functions').attachDatabasePool(pool);
  } catch (e) {
    console.warn('attachDatabasePool indisponível:', e.message);
  }
}

const query = (sql, p = []) => pool.query(sql, p).then(r => r.rows);
const one   = (sql, p = []) => query(sql, p).then(r => r[0] || null);
const all   = (sql, p = []) => query(sql, p);
const run   = (sql, p = []) => pool.query(sql, p).then(() => {});

module.exports = { pool, one, all, run };
