// backend/db/index.js — PostgreSQL nativo
const { Pool } = require('pg');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false,
  max: 10,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 5000,
});

pool.on('error', (err) => {
  console.error('Pool error:', err.message);
});

const query = (sql, p = []) => pool.query(sql, p).then(r => r.rows);
const one   = (sql, p = []) => query(sql, p).then(r => r[0] || null);
const all   = (sql, p = []) => query(sql, p);
const run   = (sql, p = []) => pool.query(sql, p).then(() => {});

module.exports = { pool, one, all, run };
