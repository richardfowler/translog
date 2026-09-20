/**
 * Move para o Cloudflare R2 as fotos e PDFs que já estão dentro do banco.
 *
 * O sistema novo já grava fora do banco assim que as variáveis R2_* existem.
 * Este script cuida do que ficou para trás: cada coluna que ainda tem
 * `data:image/...;base64,...` vira uma referência `r2://…`, e o arquivo passa
 * a morar no bucket.
 *
 * Roda em SIMULAÇÃO por padrão — mostra o que faria e não toca em nada. Para
 * valer, é preciso pedir com todas as letras:
 *
 *   node scripts/migrar-arquivos.js              (simula)
 *   node scripts/migrar-arquivos.js --aplicar    (move de verdade)
 *   node scripts/migrar-arquivos.js --aplicar --tabela ocorrencias
 *
 * Ordem segura, e ela importa:
 *   1. tire um backup (`npm run backup`) ANTES;
 *   2. simule e leia o resumo;
 *   3. aplique.
 *
 * Cada linha só é reescrita DEPOIS que o arquivo sobe. Se a subida falhar, a
 * linha fica como está — o dado continua no banco, que é onde ele sempre
 * esteve. Nenhum arquivo é apagado do banco antes de existir no bucket.
 *
 * Sobre espaço: o Postgres não devolve o espaço ao sistema operacional só
 * porque a coluna encolheu. Depois da migração, um `VACUUM FULL` (com o
 * sistema parado) ou o autovacuum ao longo dos dias é que fazem o arquivo do
 * banco encolher de verdade.
 */

require('dotenv').config({ path: require('path').join(__dirname, '../.env') });

const { Client } = require('pg');
const arquivos = require('../backend/lib/arquivos');

function arg(nome, padrao = null) {
  const i = process.argv.indexOf(`--${nome}`);
  return i > 0 && process.argv[i + 1] && !process.argv[i + 1].startsWith('--')
    ? process.argv[i + 1]
    : padrao;
}
const tem = (nome) => process.argv.includes(`--${nome}`);

const URL_BANCO = arg('url', process.env.DATABASE_URL);
const APLICAR = tem('aplicar');
const SO_TABELA = arg('tabela');
const LOTE = 25; // arquivos por vez: cada um é um PUT no R2

/** As colunas onde o sistema guarda arquivo, e o prefixo de cada uma no bucket. */
const COLUNAS = [
  { tabela: 'motoristas', coluna: 'cartao_foto_frente', prefixo: 'cartao' },
  { tabela: 'motoristas', coluna: 'foto_treinamento_logistic', prefixo: 'treinamento' },
  { tabela: 'ocorrencias', coluna: 'foto', prefixo: 'ocorrencia' },
  { tabela: 'fechamento_itens', coluna: 'comprovante_pedagio', prefixo: 'pedagio' },
  { tabela: 'fechamento_anexos', coluna: 'arquivo', prefixo: 'anexo' },
  { tabela: 'descontos', coluna: 'comprovante', prefixo: 'desconto' },
  { tabela: 'espelhos_pagamento', coluna: 'arquivo_pdf', prefixo: 'espelho' },
];

const mb = (b) => `${(Number(b) / 1048576).toFixed(1)} MB`;

(async () => {
  if (!URL_BANCO) {
    console.error('Falta a DATABASE_URL. Defina no .env ou passe --url "postgresql://…".');
    process.exit(1);
  }
  if (!arquivos.configurado()) {
    console.error(
      'O R2 não está configurado. Defina R2_CONTA, R2_BUCKET, R2_CHAVE e R2_SEGREDO\n' +
        'no .env (veja .env.example) antes de migrar.'
    );
    process.exit(1);
  }

  const cli = new Client({
    connectionString: URL_BANCO,
    ssl: /localhost|127\.0\.0\.1/.test(URL_BANCO) ? false : { rejectUnauthorized: false },
  });
  await cli.connect();

  console.log(APLICAR ? '\nMIGRANDO DE VERDADE.\n' : '\nSIMULAÇÃO — nada será alterado. Use --aplicar para valer.\n');

  let totalArquivos = 0, totalBytes = 0, totalFalhas = 0;

  for (const { tabela, coluna, prefixo } of COLUNAS) {
    if (SO_TABELA && SO_TABELA !== tabela) continue;

    const { rows: [existe] } = await cli.query(
      `SELECT 1 FROM information_schema.columns
        WHERE table_schema='public' AND table_name=$1 AND column_name=$2`,
      [tabela, coluna]
    );
    if (!existe) continue;

    const { rows: [resumo] } = await cli.query(
      `SELECT COUNT(*)::int AS quantos, COALESCE(SUM(pg_column_size("${coluna}")),0)::bigint AS bytes
         FROM "${tabela}" WHERE "${coluna}" LIKE 'data:%'`
    );
    if (!resumo.quantos) {
      console.log(`  ${(tabela + '.' + coluna).padEnd(40)} nada a migrar`);
      continue;
    }

    console.log(`  ${(tabela + '.' + coluna).padEnd(40)} ${String(resumo.quantos).padStart(5)} arquivo(s)  ${mb(resumo.bytes)}`);
    totalArquivos += resumo.quantos;
    totalBytes += Number(resumo.bytes);

    if (!APLICAR) continue;

    let migrados = 0, falhas = 0, ignorados = 0;
    for (;;) {
      const { rows } = await cli.query(
        `SELECT id, "${coluna}" AS valor FROM "${tabela}"
          WHERE "${coluna}" LIKE 'data:%' LIMIT ${LOTE}`
      );
      if (!rows.length) break;

      // Sem isto o laço pode girar para sempre: se um UPDATE não pegar (a
      // linha mudou no meio do caminho), a mesma linha volta na próxima
      // consulta, e a próxima, e a próxima. Um lote que não mudou nada
      // encerra a coluna.
      const antes = migrados;

      for (const linha of rows) {
        const ref = await arquivos.guardar(linha.valor, { prefixo });
        if (!arquivos.ehReferencia(ref)) {
          // `guardar` devolveu o data URL: a subida falhou e já gritou no log.
          // Parar é melhor que insistir 800 vezes contra um bucket fora do ar.
          falhas++;
          console.log(`      falhou em ${tabela}/${linha.id} — interrompendo esta coluna`);
          break;
        }
        // O `AND coluna = valor` é a trava: se alguém trocou a foto enquanto
        // isso rodava, a linha nova não é sobrescrita pela antiga.
        const r = await cli.query(
          `UPDATE "${tabela}" SET "${coluna}" = $1 WHERE id = $2 AND "${coluna}" = $3`,
          [ref, linha.id, linha.valor]
        );
        if (r.rowCount) migrados++;
        else ignorados++;
        process.stdout.write(`\r      ${migrados}/${resumo.quantos}…   `);
      }
      if (falhas) break;
      if (migrados === antes) {
        console.log(`\r      lote sem nenhuma alteração — parando esta coluna   `);
        break;
      }
    }
    totalFalhas += falhas;
    console.log(
      `\r      ${migrados} migrado(s)` +
        `${falhas ? `, ${falhas} falha(s)` : ''}` +
        `${ignorados ? `, ${ignorados} linha(s) mudaram no meio do caminho e ficaram como estavam` : ''}          `
    );
  }

  await cli.end();

  console.log(`\n${totalArquivos} arquivo(s), ${mb(totalBytes)} no total.`);
  if (!APLICAR) {
    console.log('Simulação. Tire um backup (`npm run backup`) e rode de novo com --aplicar.');
  } else {
    if (totalFalhas) console.log(`${totalFalhas} falha(s) — as linhas correspondentes continuam no banco.`);
    console.log(
      'O banco só encolhe de verdade depois de um VACUUM FULL (com o sistema parado)\n' +
        'ou do autovacuum ao longo dos dias. Confira o antes e o depois com `npm run peso`.'
    );
  }
})().catch((e) => {
  console.error('\nFalhou:', e.message);
  process.exit(1);
});
