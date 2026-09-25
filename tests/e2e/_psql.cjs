// Substituto mínimo do `psql` para os testes, usado quando o cliente do
// PostgreSQL não está instalado na máquina (é o caso comum no Windows).
// Entende só o que _lib.mjs usa:
//   node _psql.cjs <url> [-v ON_ERROR_STOP=1] [-q] [-tAF <sep>] -c "<sql>"
// Com -tAF: imprime as linhas sem cabeçalho, colunas separadas por <sep>.
const { Client } = require('pg');

const args = process.argv.slice(2);
const url = args[0];
let sep = null;
let comando = null;
for (let i = 1; i < args.length; i++) {
  if (args[i] === '-tAF') sep = args[++i];
  else if (args[i] === '-c') comando = args[++i];
  else if (args[i] === '-v') i++;
}

(async () => {
  const c = new Client({ connectionString: url });
  await c.connect();
  try {
    // rowMode array: colunas de mesmo nome (a.status, f.status) não se fundem.
    const r = await c.query({ text: comando, rowMode: 'array' });
    const ultimos = Array.isArray(r) ? r[r.length - 1] : r;
    if (sep !== null && ultimos?.rows) {
      const fmt = (v) => (v === null || v === undefined ? ''
        : v instanceof Date ? v.toISOString()
        : typeof v === 'boolean' ? (v ? 't' : 'f')
        : typeof v === 'object' ? JSON.stringify(v) : String(v));
      process.stdout.write(ultimos.rows.map((row) => row.map(fmt).join(sep)).join('\n'));
    }
  } catch (e) {
    process.stderr.write(e.message + '\n');
    process.exitCode = 1;
  } finally {
    await c.end();
  }
})();
