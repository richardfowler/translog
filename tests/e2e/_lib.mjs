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

/** Faz o login e espera o app montar. */
export async function entrar(page, email = 'admin@local.test', senha = 'SenhaLocal@2025') {
  await page.goto(BASE, { waitUntil: 'networkidle' });
  await page.waitForSelector('.login-card', { timeout: ESPERA_RELOAD });
  await page.fill('#l-email', email);
  await page.fill('#l-senha', senha);
  await page.click('.btn.primario');
  await page.waitForSelector('.sidebar', { timeout: ESPERA_RELOAD });
}
