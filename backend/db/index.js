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
// intermediário se fazendo de banco. O Neon usa certificado público válido,
// então a verificação fica ligada. DB_SSL_SEM_VERIFICAR=1 existe só para um
// provedor com certificado próprio.
//
// Quando a URL traz `sslmode=` (a do Neon traz), é ela que manda: o driver dá
// precedência aos parâmetros da connection string.
function configSsl() {
  const producao = process.env.NODE_ENV === 'production' || NA_VERCEL;
  if (!producao && !/sslmode=/.test(process.env.DATABASE_URL || '')) return false;
  return { rejectUnauthorized: process.env.DB_SSL_SEM_VERIFICAR !== '1' };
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
