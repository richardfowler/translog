/**
 * Onde o banco está pesando.
 *
 * O sistema guarda foto e PDF DENTRO do banco, em colunas de texto (base64).
 * Isso funciona bem no começo e vira problema depois: o backup fica lento, o
 * plano do provedor estoura e uma consulta boba passa a trazer megabytes.
 *
 * Este script responde, com número, a pergunta que decide se vale mover os
 * arquivos para fora: quanto do banco é arquivo, e em quais colunas.
 *
 * Não altera nada — só lê.
 *
 * Uso:
 *   node scripts/peso-banco.js
 *   node scripts/peso-banco.js --url "postgresql://…"
 */

require('dotenv').config({ path: require('path').join(__dirname, '../.env') });

const { Client } = require('pg');

function arg(nome, padrao = null) {
  const i = process.argv.indexOf(`--${nome}`);
  return i > 0 && process.argv[i + 1] ? process.argv[i + 1] : padrao;
}

const URL_BANCO = arg('url', process.env.DATABASE_URL);

/**
 * As colunas em que o sistema guarda arquivo. Lista explícita, e não um
 * palpite por nome: é ela que separa "coluna de texto grande" de "arquivo
 * inteiro dentro do banco".
 */
const COLUNAS_DE_ARQUIVO = [
  ['motoristas', 'cartao_foto_frente'],
  ['motoristas', 'foto_treinamento_logistic'],
  ['ocorrencias', 'foto'],
  ['fechamento_itens', 'comprovante_pedagio'],
  ['fechamento_anexos', 'arquivo'],
  ['descontos', 'comprovante'],
  ['espelhos_pagamento', 'arquivo_pdf'],
];

const mb = (b) => `${(Number(b) / 1048576).toFixed(1)} MB`;

(async () => {
  if (!URL_BANCO) {
    console.error('Falta a DATABASE_URL. Defina no .env ou passe --url "postgresql://…".');
    process.exit(1);
  }

  const cli = new Client({
    connectionString: URL_BANCO,
    ssl: /localhost|127\.0\.0\.1/.test(URL_BANCO) ? false : { rejectUnauthorized: false },
  });
  await cli.connect();

  const { rows: [banco] } = await cli.query(
    'SELECT current_database() AS nome, pg_database_size(current_database()) AS bytes'
  );
  console.log(`\nBanco ${banco.nome}: ${mb(banco.bytes)}\n`);

  // ── Tabelas, da maior para a menor ──────────────────────────────────────
  const { rows: tabelas } = await cli.query(`
    SELECT relname AS tabela,
           pg_total_relation_size(c.oid) AS bytes,
           n_live_tup AS linhas
      FROM pg_class c
      JOIN pg_namespace n ON n.oid = c.relnamespace
      LEFT JOIN pg_stat_user_tables s ON s.relid = c.oid
     WHERE n.nspname = 'public' AND c.relkind = 'r'
     ORDER BY pg_total_relation_size(c.oid) DESC
     LIMIT 12
  `);

  console.log('Tabelas maiores');
  for (const t of tabelas) {
    console.log(`  ${t.tabela.padEnd(26)} ${mb(t.bytes).padStart(9)}  ${String(t.linhas ?? '?').padStart(7)} linha(s)`);
  }

  // ── Arquivos guardados dentro do banco ──────────────────────────────────
  console.log('\nArquivos dentro do banco (foto e PDF em base64)');
  let totalArquivos = 0;
  for (const [tabela, coluna] of COLUNAS_DE_ARQUIVO) {
    const { rows: [existe] } = await cli.query(
      `SELECT 1 FROM information_schema.columns
        WHERE table_schema='public' AND table_name=$1 AND column_name=$2`,
      [tabela, coluna]
    );
    if (!existe) continue;

    // `pg_column_size` e não `LENGTH`: o Postgres comprime texto grande antes
    // de gravar (TOAST), e base64 comprime bem. LENGTH contaria o tamanho do
    // texto, que é maior que o espaço realmente ocupado — e a conta de "quanto
    // do banco é arquivo" sairia inflada.
    const { rows: [r] } = await cli.query(
      `SELECT COUNT(*) FILTER (WHERE "${coluna}" IS NOT NULL)::int AS quantos,
              COALESCE(SUM(pg_column_size("${coluna}")), 0)::bigint AS bytes,
              COALESCE(MAX(pg_column_size("${coluna}")), 0)::bigint AS maior
         FROM "${tabela}"`
    );
    if (!r.quantos) continue;
    totalArquivos += Number(r.bytes);
    console.log(
      `  ${(tabela + '.' + coluna).padEnd(40)} ${String(r.quantos).padStart(6)} arquivo(s)` +
        `  ${mb(r.bytes).padStart(9)}  maior: ${mb(r.maior)}`
    );
  }

  const pct = banco.bytes ? Math.round((totalArquivos / Number(banco.bytes)) * 100) : 0;
  console.log(`\n  Total em arquivos: ${mb(totalArquivos)} — cerca de ${pct}% do banco.`);
  if (pct >= 40) {
    console.log(
      '  Acima de 40% é o sinal de que vale tirar os arquivos do banco e guardá-los\n' +
        '  num serviço de arquivos, deixando no banco só o endereço.'
    );
  }

  await cli.end();
})().catch((e) => {
  console.error('\nFalhou:', e.message);
  process.exit(1);
});
