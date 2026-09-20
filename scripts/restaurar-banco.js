/**
 * Restaura um arquivo gerado por `backup-banco.js` num banco VAZIO.
 *
 * A ordem é esta, e ela importa:
 *   1. crie o banco novo (Neon, Render, o que for);
 *   2. aponte a DATABASE_URL para ele e suba o servidor uma vez — é o
 *      `db/schema.js` que cria tabelas, índices e colunas;
 *   3. pare o servidor e rode:  node scripts/restaurar-banco.js <arquivo.sql>
 *
 * Cada INSERT do arquivo tem `ON CONFLICT DO NOTHING`, então rodar duas vezes
 * não duplica nada. O script lê linha a linha: um arquivo de centenas de MB
 * (o sistema guarda foto e PDF dentro do banco) nunca é carregado inteiro na
 * memória.
 *
 * Erros NÃO são engolidos: cada linha recusada é contada e a mensagem do
 * Postgres aparece. Um backup que "restaurou" calando 40 mil falhas é pior
 * que nenhum.
 */

require('dotenv').config({ path: require('path').join(__dirname, '../.env') });

const fs = require('fs');
const readline = require('readline');
const { Client } = require('pg');

function arg(nome, padrao = null) {
  const i = process.argv.indexOf(`--${nome}`);
  return i > 0 && process.argv[i + 1] ? process.argv[i + 1] : padrao;
}

const arquivo = process.argv.find((a, i) => i >= 2 && !a.startsWith('--') && a.endsWith('.sql'));
const URL_BANCO = arg('url', process.env.DATABASE_URL);

(async () => {
  if (!arquivo || !fs.existsSync(arquivo)) {
    console.error('Uso: node scripts/restaurar-banco.js <arquivo.sql> [--url "postgresql://…"]');
    process.exit(1);
  }
  if (!URL_BANCO) {
    console.error('Falta a DATABASE_URL. Defina no .env ou passe --url.');
    process.exit(1);
  }

  const cli = new Client({
    connectionString: URL_BANCO,
    ssl: /localhost|127\.0\.0\.1/.test(URL_BANCO) ? false : { rejectUnauthorized: false },
  });
  await cli.connect();

  const { rows: [{ banco }] } = await cli.query('SELECT current_database() AS banco');
  const { rows: [{ tabelas }] } = await cli.query(
    `SELECT COUNT(*)::int AS tabelas FROM pg_tables WHERE schemaname = 'public'`
  );
  if (!tabelas) {
    console.error(
      `O banco "${banco}" não tem nenhuma tabela. Suba o servidor uma vez apontando para ele ` +
        '(o schema.js cria tudo) e rode este script depois.'
    );
    await cli.end();
    process.exit(1);
  }
  console.log(`Restaurando em "${banco}" (${tabelas} tabelas) a partir de ${arquivo}`);

  const leitor = readline.createInterface({
    input: fs.createReadStream(arquivo, { encoding: 'utf8' }),
    crlfDelay: Infinity,
  });

  let aplicadas = 0;
  let recusadas = 0;
  const erros = new Map();

  for await (const linha of leitor) {
    const sql = linha.trim();
    if (!sql || sql.startsWith('--')) continue;
    try {
      await cli.query(sql);
      aplicadas++;
      if (aplicadas % 500 === 0) process.stdout.write(`\r  ${aplicadas} linha(s)…`);
    } catch (e) {
      recusadas++;
      const chave = `${e.code || '?'}: ${e.message.slice(0, 120)}`;
      erros.set(chave, (erros.get(chave) || 0) + 1);
    }
  }

  await cli.end();

  console.log(`\n\n${aplicadas} linha(s) aplicada(s).`);
  if (recusadas) {
    console.log(`${recusadas} recusada(s):`);
    for (const [msg, n] of [...erros.entries()].sort((a, b) => b[1] - a[1])) {
      console.log(`  ${String(n).padStart(6)}×  ${msg}`);
    }
    console.log(
      '\nLinha recusada por chave estrangeira costuma ser ordem de tabela: rode de novo,\n' +
        'que o que já entrou não duplica e o que faltava pode entrar agora.'
    );
    process.exit(1);
  }
  console.log('Nenhuma recusa.');
})().catch((e) => {
  console.error('\nFalhou:', e.message);
  process.exit(1);
});
