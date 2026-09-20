/**
 * Backup do banco, sem precisar do pg_dump.
 *
 * Por que isto existe: o `pg_dump` não vem com o sistema e nem todo mundo
 * consegue instalar o PostgreSQL só para tirar uma cópia. Este script usa a
 * MESMA biblioteca que o servidor já usa (`pg`) e escreve um arquivo .sql com
 * os dados de todas as tabelas.
 *
 * O que ele salva: os DADOS. O esquema não vai junto de propósito — quem cria
 * tabela, índice e coluna neste sistema é o próprio `backend/db/schema.js`, a
 * cada partida do servidor. Restaurar é: subir o servidor apontando para o
 * banco novo (ele cria o esquema), parar, e rodar `restaurar-banco.js`.
 *
 * O que ele NÃO substitui: um backup gerenciado do provedor. Isto é a cópia
 * que se leva embora — para trocar de provedor, para guardar fora, para
 * dormir em paz enquanto o plano gratuito expira.
 *
 * ATENÇÃO, e isto vale mais que o arquivo: o backup NÃO inclui as chaves
 * DADOS_SECRET e INDICE_SECRET. CPF, telefone e CNH estão cifrados dentro
 * dele, e sem essas duas chaves eles não voltam — nem você, nem ninguém.
 * Guarde as chaves junto, e em outro lugar.
 *
 * Uso:
 *   node scripts/backup-banco.js
 *   node scripts/backup-banco.js --saida C:/caminho/backup.sql
 *   node scripts/backup-banco.js --url "postgresql://..."   (outro banco)
 */

require('dotenv').config({ path: require('path').join(__dirname, '../.env') });

const fs = require('fs');
const path = require('path');
const { Client } = require('pg');

// ── Argumentos ────────────────────────────────────────────────────────────
function arg(nome, padrao = null) {
  const i = process.argv.indexOf(`--${nome}`);
  return i > 0 && process.argv[i + 1] ? process.argv[i + 1] : padrao;
}

const URL_BANCO = arg('url', process.env.DATABASE_URL);
const LOTE = 200; // linhas por consulta — as tabelas de anexo têm base64 gordo

function nomePadrao() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  return path.join(
    __dirname,
    '..',
    'backup',
    `translog-${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}.sql`
  );
}

// ── Conversão de valores para SQL ─────────────────────────────────────────
/**
 * Um literal SQL para cada valor que o driver devolve.
 *
 * Aspas simples dobradas, e nada de concatenar texto do banco sem passar por
 * aqui: um nome com apóstrofo ("D'Ávila") quebraria o arquivo inteiro.
 */
function literal(v) {
  if (v === null || v === undefined) return 'NULL';
  if (typeof v === 'number') return Number.isFinite(v) ? String(v) : 'NULL';
  if (typeof v === 'boolean') return v ? 'TRUE' : 'FALSE';
  if (v instanceof Date) return `'${v.toISOString()}'`;
  if (Buffer.isBuffer(v)) return `'\\x${v.toString('hex')}'::bytea`;
  if (Array.isArray(v) || typeof v === 'object') {
    return `'${JSON.stringify(v).replace(/'/g, "''")}'::jsonb`;
  }
  return `'${String(v).replace(/'/g, "''")}'`;
}

// ── Ordem das tabelas ─────────────────────────────────────────────────────
/**
 * Tabelas na ordem em que podem ser inseridas: quem é referenciado primeiro.
 *
 * Sem isso, restaurar `rotas` antes de `motoristas` explode na chave
 * estrangeira. A ordenação é topológica, e um ciclo (A aponta para B que
 * aponta para A) não trava: as que sobram vão para o fim, e o restaurador
 * avisa se alguma linha não entrar.
 */
async function ordemDasTabelas(cli) {
  const { rows: tabelas } = await cli.query(`
    SELECT tablename FROM pg_tables
     WHERE schemaname = 'public'
     ORDER BY tablename
  `);
  const nomes = tabelas.map((t) => t.tablename);

  const { rows: fks } = await cli.query(`
    SELECT c.conrelid::regclass::text AS filha,
           c.confrelid::regclass::text AS mae
      FROM pg_constraint c
      JOIN pg_class f ON f.oid = c.conrelid
      JOIN pg_namespace n ON n.oid = f.relnamespace
     WHERE c.contype = 'f' AND n.nspname = 'public'
  `);

  const limpo = (s) => String(s).replace(/^public\./, '').replace(/"/g, '');
  const dependeDe = new Map(nomes.map((n) => [n, new Set()]));
  for (const fk of fks) {
    const filha = limpo(fk.filha);
    const mae = limpo(fk.mae);
    if (filha === mae) continue; // auto-referência: resolve-se na mesma tabela
    if (dependeDe.has(filha)) dependeDe.get(filha).add(mae);
  }

  const ordem = [];
  const pendentes = new Set(nomes);
  while (pendentes.size) {
    const prontas = [...pendentes].filter((t) =>
      [...dependeDe.get(t)].every((m) => !pendentes.has(m))
    );
    if (!prontas.length) {
      // Ciclo: o resto vai na ordem alfabética e o restaurador que avise.
      ordem.push(...[...pendentes].sort());
      break;
    }
    for (const t of prontas.sort()) {
      ordem.push(t);
      pendentes.delete(t);
    }
  }
  return ordem;
}

// ── Principal ─────────────────────────────────────────────────────────────
(async () => {
  if (!URL_BANCO) {
    console.error('Falta a DATABASE_URL. Defina no .env ou passe --url "postgresql://…".');
    process.exit(1);
  }

  const saida = arg('saida', nomePadrao());
  fs.mkdirSync(path.dirname(saida), { recursive: true });

  const cli = new Client({
    connectionString: URL_BANCO,
    ssl: /localhost|127\.0\.0\.1/.test(URL_BANCO) ? false : { rejectUnauthorized: false },
  });

  await cli.connect();
  const { rows: [info] } = await cli.query(
    'SELECT current_database() AS banco, pg_database_size(current_database()) AS bytes, version() AS versao'
  );
  const mb = (b) => `${(Number(b) / 1048576).toFixed(1)} MB`;
  console.log(`Banco: ${info.banco} — ${mb(info.bytes)}`);
  console.log(info.versao.split(' ').slice(0, 2).join(' '));

  const ordem = await ordemDasTabelas(cli);
  const arquivo = fs.createWriteStream(saida, { encoding: 'utf8' });
  const escrever = (t) =>
    new Promise((r) => (arquivo.write(t) ? r() : arquivo.once('drain', r)));

  await escrever(
    `-- Backup de dados do TransLog — ${new Date().toISOString()}\n` +
      `-- Banco: ${info.banco} (${mb(info.bytes)})\n` +
      `-- O ESQUEMA NÃO ESTÁ AQUI: quem cria as tabelas é backend/db/schema.js,\n` +
      `-- na partida do servidor. Restaure com: node scripts/restaurar-banco.js <arquivo>\n` +
      `-- As chaves DADOS_SECRET e INDICE_SECRET NÃO estão neste arquivo, e sem\n` +
      `-- elas CPF, telefone e CNH não voltam.\n\n`
  );

  let totalLinhas = 0;
  for (const tabela of ordem) {
    const { rows: [{ n }] } = await cli.query(`SELECT COUNT(*)::int AS n FROM "${tabela}"`);
    const { rows: [{ bytes }] } = await cli.query(
      `SELECT pg_total_relation_size($1) AS bytes`, [tabela]
    );
    process.stdout.write(`  ${tabela.padEnd(26)} ${String(n).padStart(7)} linha(s)  ${mb(bytes).padStart(9)}`);

    if (!n) {
      console.log('  (vazia)');
      continue;
    }

    const { rows: colunas } = await cli.query(
      `SELECT column_name FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = $1
        ORDER BY ordinal_position`,
      [tabela]
    );
    const nomes = colunas.map((c) => `"${c.column_name}"`).join(', ');

    await escrever(`\n-- ${tabela} (${n} linha(s))\n`);

    for (let off = 0; off < n; off += LOTE) {
      // ctid dá uma ordem estável sem precisar conhecer a chave de cada tabela.
      const { rows } = await cli.query(
        `SELECT * FROM "${tabela}" ORDER BY ctid LIMIT ${LOTE} OFFSET ${off}`
      );
      for (const linha of rows) {
        const valores = colunas.map((c) => literal(linha[c.column_name])).join(', ');
        await escrever(`INSERT INTO "${tabela}" (${nomes}) VALUES (${valores}) ON CONFLICT DO NOTHING;\n`);
      }
    }
    totalLinhas += n;
    console.log('  gravada');
  }

  await new Promise((r) => arquivo.end(r));
  await cli.end();

  const tam = fs.statSync(saida).size;
  console.log(`\n${totalLinhas} linha(s) de ${ordem.length} tabela(s).`);
  console.log(`Arquivo: ${saida} (${mb(tam)})`);
  console.log('\nGuarde JUNTO, e em outro lugar, as chaves DADOS_SECRET e INDICE_SECRET.');
})().catch((e) => {
  console.error('\nFalhou:', e.message);
  process.exit(1);
});
