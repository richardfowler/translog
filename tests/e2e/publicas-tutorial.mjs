/**
 * As telas que existem antes do login e o tutorial guiado.
 *
 * Cadastro por link é a porta de entrada do motorista: se ela quebrar, ninguém
 * novo entra no sistema. O teste percorre o link inteiro — inclusive o código
 * de indicação, que é o que decide se alguém vai receber a bonificação.
 */
import { abrirNavegador, BASE, conferirErros, consultar, encerrar, entrar, ESPERA_RELOAD, aceitarPoliticaApi, darCienciaSeAparecer, limparMotoristasDeTeste, marcarTermos, passo, secao, sql } from './_lib.mjs';
import { ADMIN, prepararUsuarios } from './_seed.mjs';

const { token } = await prepararUsuarios();

async function api(caminho, opts = {}) {
  const res = await fetch(BASE + caminho, {
    ...opts,
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token, ...(opts.headers || {}) },
  });
  return { status: res.status, dados: await res.json().catch(() => ({})) };
}

sql("DELETE FROM usuarios WHERE email = 'convidado@local.test'");
limparMotoristasDeTeste();

// Um motorista já aprovado, para ter um código de indicação de verdade.
const ops = (await api('/api/operacoes')).dados;
const opLast = ops.find(o => (o.tipo || 'last') === 'last');

const indicador = await api('/api/motoristas', {
  method: 'POST',
  body: JSON.stringify({
    nome: 'Teste Indicador Publico', cpf: '15350946056', telefone: '16991234572',
    cidade_base: 'Ribeirão Preto', id_operacao: opLast.id,
  }),
});
if (indicador.status !== 201) throw new Error('não criei o indicador: ' + JSON.stringify(indicador.dados));
await api(`/api/motoristas/${indicador.dados.id}`, { method: 'PUT', body: JSON.stringify({ status: 'aprovado' }) });

// O código só é gerado quando o motorista abre Indique e Ganhe — é lá que ele
// aparece pela primeira vez. O teste segue o mesmo caminho, em vez de escrever
// o código direto no banco.
await api(`/api/motoristas/${indicador.dados.id}/senha`, {
  method: 'PATCH', body: JSON.stringify({ senha: 'MotoristaTeste@2025' }),
});
const loginIndicador = await fetch(BASE + '/api/auth/login', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ email: '15350946056', senha: 'MotoristaTeste@2025' }),
}).then(r => r.json());
await aceitarPoliticaApi(loginIndicador.token);
await fetch(BASE + '/api/indicacoes', {
  headers: { Authorization: 'Bearer ' + loginIndicador.token },
});

const codigo = consultar(`SELECT codigo_indicacao FROM motoristas WHERE id = '${indicador.dados.id}'`);
if (!codigo) throw new Error('o motorista aprovado ficou sem código de indicação');

// O link de cadastro, gerado pelo próprio escritório.
const convite = await api('/api/auth/convidar-motorista', {
  method: 'POST',
  body: JSON.stringify({ id_operacao: opLast.id, observacao: 'Convite do teste de telas públicas' }),
});
if (!convite.dados.link) throw new Error('não gerei o convite: ' + JSON.stringify(convite.dados));
const linkCadastro = convite.dados.link;

const { browser, page, erros, respostasRuins } = await abrirNavegador();

// ── Cadastro do motorista pelo link ────────────────────────────────────────
secao('Cadastro do motorista pelo link');

await passo('link inválido avisa e trava o botão', async () => {
  await page.goto(BASE + '/cadastro-motorista?token=naoexiste', { waitUntil: 'networkidle' });
  await page.waitForSelector('#cm-btn', { timeout: ESPERA_RELOAD });
  await page.waitForFunction(
    () => document.getElementById('cm-btn')?.disabled === true, { timeout: 10000 });
  const txt = await page.textContent('.login-logo p');
  if (!txt.includes('inválido')) throw new Error(txt);
});

await passo('link válido mostra a operação do convite', async () => {
  await page.goto(linkCadastro, { waitUntil: 'networkidle' });
  await page.waitForSelector('#cm-nome', { timeout: ESPERA_RELOAD });
  await page.waitForFunction(
    () => document.querySelector('.login-logo p')?.textContent.includes('operação'), { timeout: 10000 });
});

await passo('faltando campo obrigatório, diz exatamente o que falta', async () => {
  await page.fill('#cm-nome', 'Teste Cadastrado');
  await page.locator('button', { hasText: 'Concluir meu cadastro' }).click();
  const erro = await page.textContent('.alerta.erro');
  if (!erro.includes('o CPF')) throw new Error(erro);
  if (!erro.includes('a senha')) throw new Error(erro);
});

await passo('CPF inválido é apontado no próprio campo', async () => {
  await page.fill('#cm-cpf', '11111111111');
  await page.waitForFunction(
    () => document.querySelector('#cm-cpf + .dica, .campo:has(#cm-cpf) .dica')?.textContent.includes('CPF inválido'),
    { timeout: 5000 });
});

await passo('código de indicação errado avisa antes de enviar', async () => {
  await page.fill('#cm-indicacao', 'ZZZZZZ9');
  await page.waitForFunction(
    () => document.body.textContent.includes('Não encontrei esse código'), { timeout: 10000 });
});

await passo('código certo mostra o primeiro nome de quem indicou', async () => {
  await page.fill('#cm-indicacao', codigo);
  await page.waitForFunction(
    () => document.body.textContent.includes('Indicado por Teste'), { timeout: 10000 });
});

await passo('cadastro completo entra no sistema já logado e fica pendente', async () => {
  await page.fill('#cm-cpf', '52998224725');
  await page.fill('#cm-tel', '16991234573');
  await page.fill('#cm-cidade', 'Ribeirão Preto');
  await page.fill('#cm-senha', 'MotoristaTeste@2025');
  await page.locator('button', { hasText: 'Concluir meu cadastro' }).click();

  // Entra direto: a pessoa não precisa fazer login depois de se cadastrar.
  await darCienciaSeAparecer(page);
  await page.waitForSelector('.sidebar', { timeout: ESPERA_RELOAD });
  if (new URL(page.url()).pathname !== '/') throw new Error('não voltou para o dashboard');

  const linha = consultar(
    "SELECT status, indicado_por IS NOT NULL FROM motoristas WHERE nome = 'Teste Cadastrado'"
  ).split('|');
  if (linha[0] !== 'pendente') throw new Error('status: ' + linha[0]);
  if (linha[1] !== 't') throw new Error('a indicação não foi registrada');
});

await passo('o banner avisa que o cadastro está pendente', async () => {
  const txt = await page.textContent('.banner-pendente');
  if (!txt.includes('pendente de aprovação')) throw new Error(txt);
});

// ── Tutorial ───────────────────────────────────────────────────────────────
secao('Tutorial guiado');

await passo('abre sozinho no primeiro login do motorista', async () => {
  // O tutorial abre no primeiro LOGIN: é a resposta do login que traz
  // tutorial_visto = false. Logo depois do cadastro ele ainda não aparece —
  // era assim no app.js e continua sendo.
  if (await page.$('#tutorial-overlay')) throw new Error('abriu logo após o cadastro');
  await page.evaluate(() => localStorage.clear());
  // Login cru, sem o `entrar()` do _lib: ele fecha o tutorial de propósito, e
  // aqui o tutorial é justamente o que está sendo testado.
  await page.goto(BASE, { waitUntil: 'networkidle' });
  await page.waitForSelector('.login-card', { timeout: ESPERA_RELOAD });
  await page.fill('#l-email', '52998224725');
  await page.fill('#l-senha', 'MotoristaTeste@2025');
  await marcarTermos(page);
  await page.click('.btn.primario');
  await page.waitForSelector('#tutorial-overlay.aberto', { timeout: 15000 });
  const etapa = await page.textContent('.tut-etapa');
  if (etapa !== 'Passo 1 de 6') throw new Error('etapa: ' + etapa);
});

await passo('as setas do teclado andam entre os passos', async () => {
  await page.keyboard.press('ArrowRight');
  await page.waitForFunction(
    () => document.querySelector('.tut-etapa')?.textContent === 'Passo 2 de 6', { timeout: 5000 });
  await page.keyboard.press('ArrowLeft');
  await page.waitForFunction(
    () => document.querySelector('.tut-etapa')?.textContent === 'Passo 1 de 6', { timeout: 5000 });
});

await passo('o texto vem com o destaque, não com a marcação crua', async () => {
  const html = await page.innerHTML('.tut-texto');
  if (html.includes('&lt;strong&gt;')) throw new Error('a marcação apareceu como texto');
  if (!html.includes('<strong>')) throw new Error('o destaque não foi aplicado');
  // {TOTAL} tem que ter virado o número de passos.
  const txt = await page.textContent('.tut-texto');
  if (txt.includes('{TOTAL}')) throw new Error('o {TOTAL} não foi substituído');
});

await passo('pular marca como visto no banco e não reabre', async () => {
  await page.locator('.tut-pular').click();
  await page.waitForFunction(
    () => !document.querySelector('#tutorial-overlay'), { timeout: 5000 });
  await page.waitForFunction(
    () => JSON.parse(localStorage.getItem('tl_user') || '{}').tutorial_visto === true,
    { timeout: 5000 });

  const visto = consultar("SELECT tutorial_visto FROM motoristas WHERE nome = 'Teste Cadastrado'");
  if (visto !== 't') throw new Error('no banco continua ' + visto);

  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForSelector('.sidebar', { timeout: ESPERA_RELOAD });
  await page.waitForTimeout(1500);
  if (await page.$('#tutorial-overlay')) throw new Error('reabriu sozinho depois de visto');
});

await passo('o menu reabre o tutorial quando a pessoa quiser', async () => {
  await page.locator('.sidebar .mi', { hasText: 'Como usar o sistema' }).click();
  await page.waitForSelector('#tutorial-overlay.aberto', { timeout: 5000 });
  const etapa = await page.textContent('.tut-etapa');
  if (etapa !== 'Passo 1 de 6') throw new Error('não voltou ao começo: ' + etapa);
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => !document.querySelector('#tutorial-overlay'), { timeout: 5000 });
});

await passo('o tutorial do escritório tem mais passos que o do motorista', async () => {
  await page.evaluate(() => localStorage.clear());
  await entrar(page, ADMIN.email, ADMIN.senha);
  await page.locator('.sidebar .mi', { hasText: 'Como usar o sistema' }).click();
  await page.waitForSelector('#tutorial-overlay.aberto', { timeout: 5000 });
  const etapa = await page.textContent('.tut-etapa');
  const total = Number(etapa.match(/de (\d+)/)[1]);
  // admin: boasVindas, dashboard, motoristas, rotas, prospeccao, financeiro,
  // operacoes, acompanhamento, seguranca, admin, fim
  if (total !== 11) throw new Error('passos do admin: ' + total);
  const pontos = await page.$$eval('.tut-ponto', e => e.length);
  if (pontos !== total) throw new Error('bolinhas: ' + pontos);
});

await passo('o último passo fecha com "Começar a usar"', async () => {
  for (let i = 0; i < 10; i++) await page.keyboard.press('ArrowRight');
  const rotulo = await page.textContent('.tut-acoes .btn.primario');
  if (rotulo.trim() !== 'Começar a usar') throw new Error('rótulo: ' + rotulo);
  await page.locator('.tut-acoes .btn.primario').click();
  await page.waitForFunction(() => !document.querySelector('#tutorial-overlay'), { timeout: 5000 });
});

// ── Convite de usuário interno ─────────────────────────────────────────────
secao('Convite de usuário interno');

const conviteInterno = await api('/api/auth/convidar', {
  method: 'POST',
  body: JSON.stringify({ email: 'convidado@local.test', perfil: 'colaborador', setor: 'financeiro' }),
});
if (!conviteInterno.dados.link) throw new Error('não gerei o convite: ' + JSON.stringify(conviteInterno.dados));

await passo('o convite mostra o e-mail e pede o setor do colaborador', async () => {
  await page.evaluate(() => localStorage.clear());
  await page.goto(conviteInterno.dados.link, { waitUntil: 'networkidle' });
  await page.waitForSelector('#reg-nome', { timeout: ESPERA_RELOAD });
  await page.waitForFunction(
    () => document.querySelector('.login-logo p')?.textContent.includes('@local.test'),
    { timeout: 10000 });
  const sub = await page.textContent('.login-logo p');
  if (sub.includes('convidado@')) throw new Error('mostrou o e-mail inteiro: ' + sub);
  if (!sub.includes('•')) throw new Error('não mascarou o e-mail: ' + sub);
  // Setor só aparece para colaborador — e já vem no valor que o convite trouxe.
  const setor = await page.inputValue('#reg-setor');
  if (setor !== 'financeiro') throw new Error('setor: ' + setor);
});

await passo('criar a conta entra direto no sistema', async () => {
  await page.fill('#reg-nome', 'Convidado de Teste');
  await page.fill('#reg-senha', 'ConvidadoTeste@2025');
  await page.locator('button', { hasText: 'Criar minha conta' }).click();
  await darCienciaSeAparecer(page);
  await page.waitForSelector('.sidebar', { timeout: ESPERA_RELOAD });

  const linha = consultar(
    "SELECT nome, perfil, setor FROM usuarios WHERE email = 'convidado@local.test'"
  ).split('|');
  if (linha[0] !== 'Convidado de Teste') throw new Error('nome: ' + linha[0]);
  if (linha[1] !== 'colaborador') throw new Error('perfil: ' + linha[1]);
  if (linha[2] !== 'financeiro') throw new Error('setor: ' + linha[2]);
});

conferirErros(erros, respostasRuins, ['404 /api/auth/convite-motorista/naoexiste']);
await browser.close();
encerrar();
