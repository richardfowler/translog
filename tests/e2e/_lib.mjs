import { existsSync } from 'node:fs';
import { chromium } from 'playwright';

export const BASE = process.env.BASE_URL || 'http://localhost:3000';

// O container já traz um Chromium; usá-lo evita baixar outro a cada versão do
// Playwright. Se não existir, deixa o Playwright resolver do jeito dele.
const CHROMIUM = '/opt/pw-browsers/chromium-1194/chrome-linux/chrome';
export const opcoesNavegador = existsSync(CHROMIUM) ? { executablePath: CHROMIUM } : {};

// O <link> do Google Fonts no <head> bloqueia a execução do script até
// resolver — comportamento normal do navegador, e o mesmo que o index.html
// Vanilla sempre teve. Neste container o domínio é bloqueado e leva ~20s para
// falhar, então tudo que acontece depois de um reload precisa desta folga.
// Em produção a fonte responde e a espera é instantânea.
export const ESPERA_RELOAD = 30000;

// Erros de rede de terceiros (Google Fonts, telemetria do Chrome) não são
// erros do app. Neste container o proxy bloqueia esses domínios.
const RUIDO_EXTERNO = /fonts\.googleapis|fonts\.gstatic|accounts\.google|content-autofill|ERR_CONNECTION_RESET/;

export async function abrirNavegador() {
  const browser = await chromium.launch(opcoesNavegador);
  const page = await browser.newPage();
  const erros = [];
  const respostasRuins = [];

  page.on('pageerror', e => erros.push('pageerror: ' + e.message));
  page.on('console', m => {
    if (m.type() !== 'error') return;
    const t = m.text();
    // "Failed to load resource" é o eco do Chrome para respostas HTTP com
    // erro; essas são verificadas em respostasRuins, com URL e status.
    if (RUIDO_EXTERNO.test(t) || t.startsWith('Failed to load resource')) return;
    erros.push('console: ' + t);
  });
  page.on('response', r => {
    if (r.status() < 400) return;
    const u = new URL(r.url());
    if (u.host !== new URL(BASE).host) return;
    respostasRuins.push(`${r.status()} ${u.pathname}`);
  });

  return { browser, page, erros, respostasRuins };
}

let falhou = false;

export async function passo(nome, fn) {
  try { await fn(); console.log('  ✓', nome); }
  catch (e) { console.log('  ✗', nome, '->', e.message.split('\n')[0]); falhou = true; }
}

export function secao(nome) { console.log('\n== ' + nome + ' =='); }

export function conferirErros(erros, respostasRuins, esperadas = []) {
  secao('Erros de JavaScript');
  if (erros.length) { console.log(erros.map(e => '  ✗ ' + e).join('\n')); falhou = true; }
  else console.log('  ✓ nenhum');

  secao('Respostas HTTP com erro');
  const inesperadas = respostasRuins.filter(r => !esperadas.includes(r));
  const previstas = respostasRuins.filter(r => esperadas.includes(r));
  console.log('  esperadas:', previstas.join(', ') || '(nenhuma)');
  if (inesperadas.length) { console.log('  ✗ inesperadas:', inesperadas.join(', ')); falhou = true; }
  else console.log('  ✓ nenhuma inesperada');
}

export function encerrar() {
  if (falhou) process.exitCode = 1;
  console.log(falhou ? '\nFALHOU\n' : '\nTUDO OK\n');
}

/**
 * Faz o login e espera o app montar.
 *
 * No primeiro acesso o tutorial abre sozinho 900ms depois e cobre a tela — é o
 * comportamento certo, e quem testa isso é a suíte publicas-tutorial. Nas
 * demais ele só atrapalharia o clique seguinte, então sai daqui; fechar já o
 * marca como visto, e ele não volta.
 */
export async function entrar(page, email = 'admin@local.test', senha = 'SenhaLocal@2025') {
  await page.goto(BASE, { waitUntil: 'networkidle' });
  await page.waitForSelector('.login-card', { timeout: ESPERA_RELOAD });
  await page.fill('#l-email', email);
  await page.fill('#l-senha', senha);
  await marcarTermos(page);
  await page.click('.btn.primario');
  await page.waitForSelector('.sidebar', { timeout: ESPERA_RELOAD });
  await fecharTutorialSeAbrir(page);
}

/**
 * O aceite dos Termos e da Política (LGPD). Na primeira vez neste navegador o
 * botão Entrar fica desativado até a caixa ser marcada; depois ela some.
 */
export async function marcarTermos(page) {
  const caixa = await page.$('.login-termos input[type="checkbox"]');
  if (caixa && !(await caixa.isChecked())) await caixa.check();
}

/** Dá ciência da Política pela API — sem ela, o servidor recusa o resto. */
export async function aceitarPoliticaApi(token) {
  await fetch(BASE + '/api/auth/politica/aceitar', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
  });
}

/**
 * Tela de ciência da Política, que aparece antes do painel para conta nova
 * (cadastro por link, convite). Rola o texto até o fim, marca e confirma.
 */
export async function darCienciaSeAparecer(page, espera = 5000) {
  try {
    await page.waitForSelector('.aceite-corpo', { timeout: espera });
  } catch {
    return;
  }
  await page.$eval('.aceite-corpo', (el) => { el.scrollTop = el.scrollHeight; el.dispatchEvent(new Event('scroll')); });
  await page.check('.aceite-marca input');
  await page.locator('.aceite-acoes button', { hasText: 'Confirmar e continuar' }).click();
}

export async function fecharTutorialSeAbrir(page, espera = 1400) {
  try {
    await page.waitForSelector('#tutorial-overlay.aberto', { timeout: espera });
    await page.locator('.tut-pular').click();
    await page.waitForFunction(() => !document.querySelector('#tutorial-overlay'), { timeout: 5000 });
  } catch {
    /* não abriu — quem já viu o tutorial não vê de novo */
  }
}

// ── Limpeza do banco entre execuções ───────────────────────────────────────
// Não existe endpoint de exclusão de motorista (e nem deveria: apagar cadastro
// é decisão de negócio, não de tela), então a limpeza do ambiente de teste é
// feita direto no banco.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const URL_BANCO = (() => {
  const env = readFileSync(new URL('../../.env', import.meta.url), 'utf8');
  const url = env.match(/^DATABASE_URL=(.*)$/m)?.[1]?.trim();
  if (!url) throw new Error('DATABASE_URL não encontrada no .env');
  return url;
})();

// Sem o `psql` instalado (comum no Windows), usa o substituto em Node com o
// driver `pg` que o projeto já tem. O resultado é o mesmo para os testes.
const TEM_PSQL = (() => {
  try { execFileSync('psql', ['--version'], { stdio: 'ignore' }); return true; } catch { return false; }
})();
const SHIM = fileURLToPath(new URL('./_psql.cjs', import.meta.url));
const psql = (args, opts) => TEM_PSQL
  ? execFileSync('psql', args, opts)
  : execFileSync(process.execPath, [SHIM, ...args], opts);

export function sql(comando) {
  psql([URL_BANCO, '-v', 'ON_ERROR_STOP=1', '-q', '-c', comando], { stdio: 'pipe' });
}

/** Uma linha só, com as colunas separadas por `|`. */
export function consultar(comando) {
  return psql([URL_BANCO, '-tAF', '|', '-c', comando]).toString().trim();
}

/**
 * Apaga os motoristas 'Teste %' e TUDO que pende deles, na ordem das chaves
 * estrangeiras. Vive aqui, e não em cada suíte, porque a suíte que roda depois
 * herda o que a anterior deixou: o teste do Financeiro fecha um faturamento e
 * isso cria um lançamento em `financeiro`, que segura o motorista. Cada suíte
 * apagando só o que ela mesma cria funciona isolada e quebra em sequência.
 */
export function limparMotoristasDeTeste(extras = '') {
  sql(`
    DELETE FROM financeiro WHERE id_fechamento IN (
      SELECT f.id FROM fechamentos f JOIN motoristas m ON m.id = f.id_motorista
       WHERE m.nome LIKE 'Teste %');
    DELETE FROM financeiro WHERE id_motorista IN (SELECT id FROM motoristas WHERE nome LIKE 'Teste %');
    DELETE FROM fechamento_anexos WHERE id_fechamento IN (
      SELECT f.id FROM fechamentos f JOIN motoristas m ON m.id = f.id_motorista
       WHERE m.nome LIKE 'Teste %');
    DELETE FROM fechamento_ajustes WHERE id_fechamento IN (
      SELECT f.id FROM fechamentos f JOIN motoristas m ON m.id = f.id_motorista
       WHERE m.nome LIKE 'Teste %');
    DELETE FROM fechamento_itens WHERE id_fechamento IN (
      SELECT f.id FROM fechamentos f JOIN motoristas m ON m.id = f.id_motorista
       WHERE m.nome LIKE 'Teste %');
    DELETE FROM fechamentos          WHERE id_motorista IN (SELECT id FROM motoristas WHERE nome LIKE 'Teste %');
    DELETE FROM descontos            WHERE id_motorista IN (SELECT id FROM motoristas WHERE nome LIKE 'Teste %');
    DELETE FROM espelhos_pagamento   WHERE id_motorista IN (SELECT id FROM motoristas WHERE nome LIKE 'Teste %');
    DELETE FROM treinamento_progresso WHERE id_motorista IN (SELECT id FROM motoristas WHERE nome LIKE 'Teste %');
    DELETE FROM indicacoes  WHERE id_indicador IN (SELECT id FROM motoristas WHERE nome LIKE 'Teste %')
                               OR id_indicado  IN (SELECT id FROM motoristas WHERE nome LIKE 'Teste %');
    DELETE FROM ocorrencias WHERE id_motorista IN (SELECT id FROM motoristas WHERE nome LIKE 'Teste %');
    DELETE FROM feedbacks   WHERE id_motorista IN (SELECT id FROM motoristas WHERE nome LIKE 'Teste %');
    DELETE FROM rotas       WHERE id_motorista IN (SELECT id FROM motoristas WHERE nome LIKE 'Teste %');
    DELETE FROM documentos  WHERE id_motorista IN (SELECT id FROM motoristas WHERE nome LIKE 'Teste %');
    DELETE FROM veiculos    WHERE id_motorista IN (SELECT id FROM motoristas WHERE nome LIKE 'Teste %');
    -- O convite usado continua na lista de "Convites" acima dos cards de
    -- motorista: deixá-lo para trás faz a suíte seguinte ler o card errado.
    DELETE FROM convites_motorista
      WHERE id_motorista IN (SELECT id FROM motoristas WHERE nome LIKE 'Teste %')
         OR observacao ILIKE '%teste%';
    ${extras}
    -- motoristas aponta para si mesma em indicado_por: um motorista de teste
    -- indicado por outro segura a exclusão do indicador.
    UPDATE motoristas SET indicado_por = NULL WHERE nome LIKE 'Teste %';
    DELETE FROM motoristas WHERE nome LIKE 'Teste %';
  `);
}
