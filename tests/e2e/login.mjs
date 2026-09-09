import { existsSync } from 'node:fs';
import { chromium } from 'playwright';

const BASE = process.env.BASE_URL || 'http://localhost:3000';

// O container já traz um Chromium; usá-lo evita baixar outro a cada versão do
// Playwright. Se não existir, deixa o Playwright resolver do jeito dele.
const CHROMIUM = '/opt/pw-browsers/chromium-1194/chrome-linux/chrome';
const opcoesNavegador = existsSync(CHROMIUM) ? { executablePath: CHROMIUM } : {};

// O <link> do Google Fonts no <head> bloqueia a execução do script até
// resolver — comportamento normal do navegador, e o mesmo que o index.html
// Vanilla sempre teve. Neste container o domínio é bloqueado e leva ~20s para
// falhar, então tudo que acontece depois de um reload precisa desta folga.
// Em produção a fonte responde e a espera é instantânea.
const ESPERA_RELOAD = 30000;
const EMAIL = 'admin@local.test';
const SENHA = 'SenhaLocal@2025';

// Erros de rede de terceiros (Google Fonts, telemetria do Chrome) não são
// erros do app. Neste container o proxy bloqueia esses domínios, e a falha
// aparece no console — filtrar aqui evita ruído sem esconder erro nosso.
const RUIDO_EXTERNO = /fonts\.googleapis|fonts\.gstatic|accounts\.google|content-autofill|ERR_CONNECTION_RESET/;

const erros = [];
// Respostas HTTP com erro são acompanhadas à parte: o Chrome registra toda
// resposta 4xx/5xx como "erro de console", e este roteiro provoca uma 401 de
// propósito (o teste de senha errada). Contar por URL+status deixa distinguir
// a esperada das inesperadas.
const respostasRuins = [];

const browser = await chromium.launch(opcoesNavegador);
const page = await browser.newPage();
page.on('response', r => {
  if (r.status() < 400) return;
  const u = new URL(r.url());
  if (u.host !== 'localhost:3000') return;
  respostasRuins.push(`${r.status()} ${u.pathname}`);
});
page.on('console', m => {
  if (m.type() !== 'error') return;
  const t = m.text();
  // "Failed to load resource" é o eco do Chrome para respostas HTTP com erro;
  // essas são verificadas em `respostasRuins`, com URL e status.
  if (RUIDO_EXTERNO.test(t) || t.startsWith('Failed to load resource')) return;
  erros.push('console: ' + t);
});
page.on('pageerror', e => erros.push('pageerror: ' + e.message));

async function passo(nome, fn) {
  try { await fn(); console.log('  ✓', nome); }
  catch (e) { console.log('  ✗', nome, '->', e.message); process.exitCode = 1; }
}

console.log('\n== Tela de login ==');
await page.goto(BASE, { waitUntil: 'networkidle' });

await passo('card de login renderizou', async () => {
  await page.waitForSelector('.login-card', { timeout: 5000 });
});
await passo('logo carregou (não é 404)', async () => {
  const ok = await page.evaluate(() => {
    const img = document.querySelector('.logo-img');
    return img && img.complete && img.naturalWidth > 0;
  });
  if (!ok) throw new Error('logo não carregou');
});
await passo('cor do botão primário = #047857 (verde-fundo da marca)', async () => {
  const cor = await page.evaluate(() => {
    const b = document.querySelector('.btn.primario');
    return b ? getComputedStyle(b).backgroundColor : null;
  });
  if (cor !== 'rgb(4, 120, 87)') throw new Error('cor = ' + cor);
});
await passo('fonte = Inter', async () => {
  const f = await page.evaluate(() => getComputedStyle(document.body).fontFamily);
  if (!f.includes('Inter')) throw new Error('fonte = ' + f);
});
await passo('fundo da página = #F8FAFC', async () => {
  const c = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  if (c !== 'rgb(248, 250, 252)') throw new Error('bg = ' + c);
});

console.log('\n== Validação local ==');
await passo('login vazio mostra "Preencha e-mail e senha."', async () => {
  await page.click('.btn.primario');
  await page.waitForSelector('.alerta.erro', { timeout: 3000 });
  const t = await page.textContent('.alerta.erro');
  if (!t.includes('Preencha e-mail e senha')) throw new Error('texto = ' + t);
});

console.log('\n== Senha errada ==');
await passo('mostra erro do servidor e não derruba a página', async () => {
  await page.fill('#l-email', EMAIL);
  await page.fill('#l-senha', 'senha-errada-mesmo');
  await page.click('.btn.primario');
  await page.waitForFunction(
    () => document.querySelector('.alerta.erro')?.textContent?.includes('incorretos'),
    { timeout: 8000 }
  );
  if (!(await page.$('.login-card'))) throw new Error('a tela de login sumiu');
});

console.log('\n== Login correto ==');
await passo('entra e guarda tl_token + tl_user', async () => {
  await page.fill('#l-senha', SENHA);
  await page.click('.btn.primario');
  await page.waitForFunction(() => !!localStorage.getItem('tl_token'), { timeout: 10000 });
  const u = await page.evaluate(() => JSON.parse(localStorage.getItem('tl_user') || 'null'));
  if (!u || u.perfil !== 'admin') throw new Error('usuario = ' + JSON.stringify(u));
  if (!u.permissoes || u.permissoes.financeiro !== true) throw new Error('permissoes ausentes');
});
await passo('toast de boas-vindas apareceu', async () => {
  const t = await page.textContent('.toast .titulo').catch(() => null);
  if (!t || !t.includes('Bem-vindo')) throw new Error('toast = ' + t);
});

console.log('\n== Sessão persiste no reload ==');
await passo('recarregar mantém logado (não volta para o login)', async () => {
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForSelector('.titulo', { timeout: ESPERA_RELOAD });
  if (await page.$('.login-card')) throw new Error('voltou para a tela de login');
});

console.log('\n== Logout ==');
await passo('sair limpa tl_token e tl_user, mas preserva tl_dispositivo', async () => {
  await page.evaluate(() => localStorage.setItem('tl_dispositivo', 'token-de-teste-do-aparelho'));
  await page.click('.btn.ghost');
  await page.waitForSelector('.login-card', { timeout: ESPERA_RELOAD });
  const st = await page.evaluate(() => ({
    token: localStorage.getItem('tl_token'),
    user: localStorage.getItem('tl_user'),
    disp: localStorage.getItem('tl_dispositivo'),
    email: localStorage.getItem('tl_email'),
  }));
  if (st.token || st.user) throw new Error('sessão não foi limpa: ' + JSON.stringify(st));
  if (st.disp !== 'token-de-teste-do-aparelho') throw new Error('tl_dispositivo foi apagado! ' + JSON.stringify(st));
});

console.log('\n== Erros de JavaScript ==');
if (erros.length) { console.log(erros.map(e => '  ✗ ' + e).join('\n')); process.exitCode = 1; }
else console.log('  ✓ nenhum');

console.log('\n== Respostas HTTP com erro ==');
// A única esperada: a 401 do teste de senha errada.
const ESPERADAS = ['401 /api/auth/login'];
const inesperadas = respostasRuins.filter(r => !ESPERADAS.includes(r));
console.log('  esperadas:', respostasRuins.filter(r => ESPERADAS.includes(r)).join(', ') || '(nenhuma)');
if (inesperadas.length) { console.log('  ✗ inesperadas:', inesperadas.join(', ')); process.exitCode = 1; }
else console.log('  ✓ nenhuma inesperada');

await browser.close();
