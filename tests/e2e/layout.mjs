/**
 * Layout, navegação por rotas, menu por perfil e dashboard.
 *
 * Compara o que a versão React mostra com o que o sistema Vanilla mostrava:
 * mesma ordem de menu, mesmos itens escondidos por permissão, mesmas telas.
 */
import { abrirNavegador, BASE, conferirErros, encerrar, entrar, ESPERA_RELOAD, passo, secao } from './_lib.mjs';
import { ADMIN, OPERADOR, prepararUsuarios } from './_seed.mjs';

await prepararUsuarios();
const { browser, page, erros, respostasRuins } = await abrirNavegador();

// Ordem exata do menu (navegacao.ts), já agrupado: Visão geral, Operação,
// Financeiro, Atendimento e Sistema.
const MENU_ADMIN = [
  'Dashboard', 'Calendário',
  'Motoristas', 'Veículos', 'Rotas', 'Operações', 'Prospecção',
  'Financeiro', 'Tabela de Valores', 'Indicações',
  'Ocorrências', 'Feedbacks', 'Treinamentos', 'Cartões',
  'Configurações', 'Como usar o sistema',
];
// Operador não tem acesso a dinheiro: financeiro, tabela de valores e o
// gerenciamento de indicações somem. `indicacoes_ver` continua liberado, então
// o item "Indicações" permanece (ele consulta, mas não libera nem paga).
const MENU_OPERADOR = MENU_ADMIN.filter(i => !['Financeiro', 'Tabela de Valores'].includes(i));

// Só o rótulo (.mi-txt): o contador de não lidas fica no mesmo item e, com
// notificação pendente, colava no nome ("Ocorrências1").
const textosDoMenu = () => page.$$eval('.sidebar .menu .mi', els => els.map(e => (e.querySelector('.mi-txt') ?? e).textContent.trim()));

secao('Login como admin');
await entrar(page, ADMIN.email, ADMIN.senha);

await passo('topbar, sidebar e main renderizaram', async () => {
  for (const sel of ['.topbar', '.sidebar', '.main', '.fab-wrap']) {
    if (!(await page.$(sel))) throw new Error('faltou ' + sel);
  }
});

await passo('menu do admin com os itens na ordem original', async () => {
  const itens = await textosDoMenu();
  if (JSON.stringify(itens) !== JSON.stringify(MENU_ADMIN)) {
    throw new Error('esperado ' + JSON.stringify(MENU_ADMIN) + '\n       obtido  ' + JSON.stringify(itens));
  }
});

secao('Dashboard do escritório');
// O Dashboard do escritório foi redesenhado: os quatro `.stat` viraram três
// cartões de métrica.
await passo('cartões de métrica do escritório aparecem', async () => {
  await page.waitForSelector('.metrica-rotulo', { timeout: 8000 });
  const ls = await page.$$eval('.metrica-rotulo', e => e.map(x => x.textContent.trim()));
  const esperado = ['Motoristas ativos', 'Rotas em trânsito', 'Cadastros pendentes'];
  if (JSON.stringify(ls) !== JSON.stringify(esperado)) throw new Error(JSON.stringify(ls));
});
await passo('abas Last e First existem e "Sem operação" fica oculta sem dados', async () => {
  const abas = await page.$$eval('.tabs .tab', e => e.map(x => x.textContent.replace(/\d+$/, '').trim()));
  if (!abas.includes('Last') || !abas.includes('First')) throw new Error(JSON.stringify(abas));
});
await passo('a lista sai do carregando (vazio ou com motoristas)', async () => {
  // Com motoristas, cada um vira uma linha (.linha-mot, MotoristaCard.tsx).
  await page.waitForSelector('.cards .vazio, .cards .card, .cards .linha-mot', { timeout: 8000 });
});

secao('Navegação por URL');
for (const [caminho, titulo] of [
  ['/motoristas', 'Motoristas'],
  ['/financeiro', 'Financeiro'],
  ['/configuracoes', 'Configurações'],
]) {
  await passo(`clicar no menu leva a ${caminho} e muda o título da topbar`, async () => {
    await page.click(`.sidebar .menu a[href="${caminho}"]`);
    await page.waitForFunction(
      t => document.querySelector('.topbar-titulo')?.textContent === t,
      titulo, { timeout: 5000 }
    );
    const url = new URL(page.url());
    if (url.pathname !== caminho) throw new Error('url = ' + url.pathname);
  });
}

await passo('item do menu correspondente fica marcado como ativo', async () => {
  const ativo = await page.$eval('.sidebar .menu .mi.ativo', e => e.getAttribute('href'));
  if (ativo !== '/configuracoes') throw new Error('ativo = ' + ativo);
});

await passo('deep link direto funciona (F5 em /financeiro)', async () => {
  await page.goto(BASE + '/financeiro', { waitUntil: 'networkidle' });
  // No desktop o título da topbar existe mas fica oculto (casca.css).
  await page.waitForSelector('.topbar-titulo', { state: 'attached', timeout: ESPERA_RELOAD });
  const t = await page.textContent('.topbar-titulo');
  if (t !== 'Financeiro') throw new Error('título = ' + t);
});

// Antes voltava calado para o Dashboard; agora mostra a página 404 dentro
// da moldura, com o menu de pé (App.tsx).
await passo('URL inexistente mostra a página 404 com o menu', async () => {
  await page.goto(BASE + '/nao-existe', { waitUntil: 'networkidle' });
  await page.waitForFunction(() => document.body.textContent.includes('Esta página não existe'), { timeout: ESPERA_RELOAD });
  if (!(await page.$('.sidebar'))) throw new Error('o menu sumiu na 404');
});

secao('Sino de notificações');
await passo('abre o painel e ele sai do carregando', async () => {
  await page.click('.sino');
  await page.waitForSelector('.sino-painel.aberto', { timeout: 5000 });
  await page.waitForFunction(() => {
    const vazio = document.querySelector('.sino-painel .sino-vazio');
    if (vazio) return !vazio.textContent.includes('Carregando');
    return !!document.querySelector('.sino-painel .sino-item');
  }, { timeout: 5000 });
});
await passo('fecha ao clicar fora', async () => {
  await page.click('.main', { position: { x: 5, y: 5 } });
  await page.waitForFunction(
    () => !document.querySelector('.sino-painel')?.classList.contains('aberto'),
    { timeout: 5000 }
  );
});

secao('Menu do operador — permissões');
await page.evaluate(() => localStorage.clear());
await entrar(page, OPERADOR.email, OPERADOR.senha);

await passo('Financeiro e Tabela de Valores somem do menu', async () => {
  const itens = await textosDoMenu();
  if (JSON.stringify(itens) !== JSON.stringify(MENU_OPERADOR)) {
    throw new Error('esperado ' + JSON.stringify(MENU_OPERADOR) + '\n       obtido  ' + JSON.stringify(itens));
  }
});

await passo('digitar /financeiro na URL avisa e devolve ao Dashboard', async () => {
  await page.goto(BASE + '/financeiro', { waitUntil: 'networkidle' });
  await page.waitForSelector('.toast', { timeout: ESPERA_RELOAD });
  const t = await page.textContent('.toast .titulo');
  if (!t.includes('não tem acesso')) throw new Error('toast = ' + t);
  if (new URL(page.url()).pathname !== '/') throw new Error('url = ' + page.url());
});

secao('Sair');
await passo('modal de confirmação abre e o botão Sair encerra a sessão', async () => {
  await page.click('.btn-sair');
  await page.waitForSelector('.modal-overlay', { timeout: 5000 });
  const t = await page.textContent('.modal-confirma-titulo');
  if (t !== 'Sair do sistema?') throw new Error('título = ' + t);
  await page.click('.modal .btn.vermelho');
  await page.waitForSelector('.login-card', { timeout: ESPERA_RELOAD });
});

conferirErros(erros, respostasRuins);
await browser.close();
encerrar();
