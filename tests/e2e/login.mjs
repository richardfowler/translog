/**
 * Autenticação: login, validação, senha errada, sessão e logout.
 */
import { abrirNavegador, BASE, conferirErros, encerrar, ESPERA_RELOAD, fecharTutorialSeAbrir, marcarTermos, passo, secao } from './_lib.mjs';

const EMAIL = 'admin@local.test';
const SENHA = 'SenhaLocal@2025';

const { browser, page, erros, respostasRuins } = await abrirNavegador();

secao('Tela de login');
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
await passo('Entrar fica desativado até aceitar os termos (LGPD)', async () => {
  const desativado = await page.$eval('.btn.primario', (b) => b.disabled || b.getAttribute('data-disabled') === 'true');
  if (!desativado) throw new Error('o botão já vinha liberado sem o aceite');
  await marcarTermos(page);
  const agora = await page.$eval('.btn.primario', (b) => b.disabled || b.getAttribute('data-disabled') === 'true');
  if (agora) throw new Error('o aceite não liberou o botão');
});
// O Entrar deixou de ser verde chapado: é o degradê da marca (--grad-verde),
// (#036349 → #06845C).
await passo('botão primário usa o degradê verde da marca (--grad-verde)', async () => {
  const fundo = await page.evaluate(() => {
    const b = document.querySelector('.btn.primario');
    return b ? getComputedStyle(b).backgroundImage : null;
  });
  if (!fundo || !fundo.includes('gradient') || !fundo.includes('rgb(3, 99, 73)')) throw new Error('fundo = ' + fundo);
});
await passo('fonte = Inter', async () => {
  const f = await page.evaluate(() => getComputedStyle(document.body).fontFamily);
  if (!f.includes('Inter')) throw new Error('fonte = ' + f);
});
await passo('fundo da página = #F8FAFC', async () => {
  const c = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  if (c !== 'rgb(248, 250, 252)') throw new Error('bg = ' + c);
});

secao('Validação local');
await passo('login vazio mostra "Preencha e-mail e senha."', async () => {
  await page.click('.btn.primario');
  await page.waitForSelector('.alerta.erro', { timeout: 3000 });
  const t = await page.textContent('.alerta.erro');
  if (!t.includes('Preencha e-mail e senha')) throw new Error('texto = ' + t);
});

secao('Senha errada');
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

secao('Esqueci minha senha');
await passo('pede o e-mail e responde sem dizer se ele existe', async () => {
  await page.click('text=Esqueci minha senha');
  await page.waitForSelector('#es-email', { timeout: 5000 });
  await page.fill('#es-email', 'ninguem-com-este-email@local.test');
  await page.locator('.login-card button', { hasText: 'Enviar link' }).click();
  await page.waitForFunction(
    () => document.querySelector('.alerta.ok')?.textContent?.includes('Se este e-mail estiver cadastrado'),
    { timeout: 8000 }
  );
  await page.click('text=Voltar para o login');
  await page.waitForSelector('#l-email', { timeout: 5000 });
});
await passo('link de redefinição inválido é recusado pelo servidor', async () => {
  const r = await fetch(BASE + '/api/auth/redefinir-senha', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ token: 'token-que-nao-existe', senha_nova: 'Qualquer@2026x' }),
  });
  if (r.status !== 400) throw new Error('status = ' + r.status);
});

secao('Login correto');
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

secao('Sessão persiste no reload');
await passo('recarregar mantém logado (não volta para o login)', async () => {
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForSelector('.sidebar', { timeout: ESPERA_RELOAD });
  if (await page.$('.login-card')) throw new Error('voltou para a tela de login');
});

secao('Logout');
await passo('sair limpa tl_token e tl_user, mas preserva tl_dispositivos', async () => {
  await page.evaluate(() => localStorage.setItem('tl_dispositivos', JSON.stringify(['token-de-teste-do-aparelho'])));
  // Banco novo: é o primeiro acesso do admin, e o tutorial cobre a tela.
  await fecharTutorialSeAbrir(page, 3000);
  await page.click('.btn-sair');
  await page.waitForSelector('.modal .btn.vermelho', { timeout: 5000 });
  await page.click('.modal .btn.vermelho');
  await page.waitForSelector('.login-card', { timeout: ESPERA_RELOAD });
  const st = await page.evaluate(() => ({
    token: localStorage.getItem('tl_token'),
    user: localStorage.getItem('tl_user'),
    disp: JSON.parse(localStorage.getItem('tl_dispositivos') || '[]')[0],
    email: localStorage.getItem('tl_email'),
  }));
  if (st.token || st.user) throw new Error('sessão não foi limpa: ' + JSON.stringify(st));
  if (st.disp !== 'token-de-teste-do-aparelho') throw new Error('tl_dispositivos foi apagado! ' + JSON.stringify(st));
});

// A única resposta com erro esperada é a 401 do teste de senha errada.
conferirErros(erros, respostasRuins, ['401 /api/auth/login']);
await browser.close();
encerrar();
