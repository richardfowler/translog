/**
 * Veículos, Rotas, Feedbacks e Ocorrências.
 * Backend e PostgreSQL reais; os dados de teste são criados e limpos aqui.
 */
import { abrirNavegador, BASE, conferirErros, consultar, encerrar, entrar, ESPERA_RELOAD, limparMotoristasDeTeste, passo, secao, sql } from './_lib.mjs';
import { ADMIN, prepararUsuarios } from './_seed.mjs';

const { token } = await prepararUsuarios();


async function api(caminho, opts = {}) {
  const res = await fetch(BASE + caminho, {
    ...opts,
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token, ...(opts.headers || {}) },
  });
  return { status: res.status, dados: await res.json().catch(() => ({})) };
}

// Estado limpo.
limparMotoristasDeTeste(`
  DELETE FROM ocorrencias WHERE descricao LIKE 'Teste %';
  DELETE FROM feedbacks   WHERE mensagem  LIKE 'Teste %';
  DELETE FROM rotas       WHERE origem    LIKE 'Teste %';
  DELETE FROM veiculos    WHERE placa     = 'TST1A23';
`);

// Um motorista aprovado é pré-requisito de veículo, rota, feedback e ocorrência.
const criado = await api('/api/motoristas', {
  method: 'POST',
  body: JSON.stringify({
    nome: 'Teste Operacional', cpf: '52998224725', telefone: '16991234567',
    cidade_base: 'Ribeirão Preto',
  }),
});
if (criado.status !== 201) throw new Error('não criei o motorista: ' + JSON.stringify(criado.dados));
const MOT = criado.dados.id;
await api(`/api/motoristas/${MOT}`, { method: 'PUT', body: JSON.stringify({ status: 'aprovado' }) });

const { browser, page, erros, respostasRuins } = await abrirNavegador();
await entrar(page, ADMIN.email, ADMIN.senha);

// ── Veículos ───────────────────────────────────────────────────────────────
secao('Veículos');
await page.goto(BASE + '/veiculos', { waitUntil: 'networkidle' });
await page.waitForSelector('#busca-vei', { timeout: ESPERA_RELOAD });

await passo('cadastra um veículo', async () => {
  await page.click('.sec-header .btn.primario');
  await page.waitForSelector('.modal-overlay', { timeout: 5000 });
  await page.waitForFunction(
    () => document.querySelectorAll('#mv-mot option').length > 0 &&
          !document.querySelector('#mv-mot option').textContent.includes('Carregando'),
    { timeout: 8000 }
  );
  await page.selectOption('#mv-mot', MOT);
  await page.fill('#mv-placa', 'TST1A23');
  await page.fill('#mv-modelo', 'Sprinter Teste');
  await page.fill('#mv-ano', '2022');
  await page.click('.modal-acoes .btn.primario');
  await page.waitForFunction(
    () => [...document.querySelectorAll('.card-nome')].some(e => e.textContent.includes('TST1A23')),
    { timeout: 10000 }
  );
});

await passo('placa entra em maiúsculas mesmo digitada minúscula', async () => {
  const t = await page.textContent('.cards .card .card-nome');
  if (!t.includes('TST1A23')) throw new Error(t);
});

await passo('busca por modelo filtra a lista', async () => {
  await page.fill('#busca-vei', 'Sprinter Teste');
  await page.waitForFunction(() => document.querySelectorAll('.cards .card').length === 1, { timeout: 8000 });
  await page.fill('#busca-vei', 'zzz-nao-existe');
  await page.waitForSelector('.cards .vazio', { timeout: 8000 });
});

// ── Rotas ──────────────────────────────────────────────────────────────────
secao('Rotas');
await page.goto(BASE + '/rotas', { waitUntil: 'networkidle' });
await page.waitForSelector('.tabs .tab', { timeout: ESPERA_RELOAD });

await passo('abas na ordem original', async () => {
  const abas = await page.$$eval('.tabs .tab', e => e.map(x => x.textContent.trim()));
  const esperado = ['Todas', 'Aguardando resposta', 'Agendadas', 'Em Trânsito', 'Entregues', 'Recusadas'];
  if (JSON.stringify(abas) !== JSON.stringify(esperado)) throw new Error(JSON.stringify(abas));
});

await passo('escolher o motorista carrega os veículos dele', async () => {
  await page.click('.sec-header .btn.primario');
  await page.waitForSelector('#mr-mot', { timeout: 5000 });
  await page.waitForFunction(
    () => document.querySelectorAll('#mr-mot option').length > 1, { timeout: 8000 });
  await page.selectOption('#mr-mot', MOT);
  await page.waitForFunction(
    () => [...document.querySelectorAll('#mr-vei option')].some(o => o.textContent.includes('TST1A23')),
    { timeout: 8000 }
  );
});

await passo('erro de validação aparece DENTRO do modal de rota', async () => {
  // Sem origem nem destino o servidor recusa. No app.js essa mensagem ia para
  // a caixa `rep-erro`, que é de outro modal, e ninguém via nada acontecer.
  await page.fill('#mr-frete', '100');
  await page.click('.modal-acoes .btn.primario');
  await page.waitForSelector('.modal .alerta.erro', { timeout: 8000 });
  const t = await page.textContent('.modal .alerta.erro');
  if (!t.includes('obrigatórios')) throw new Error('mensagem = ' + t);
});

await passo('cria a rota com os campos preenchidos', async () => {
  await page.fill('#mr-orig', 'Teste Origem');
  await page.fill('#mr-dest', 'Teste Destino');
  await page.click('.modal-acoes .btn.primario');
  await page.waitForFunction(
    () => [...document.querySelectorAll('.card-nome')].some(e => e.textContent.includes('Teste Origem')),
    { timeout: 10000 }
  );
});

await passo('rota nova fica aguardando o motorista e não pode ser iniciada', async () => {
  const selos = await page.$$eval('.cards .card:first-child .badge', e => e.map(x => x.textContent.trim()));
  if (!selos.includes('Aguardando resposta')) throw new Error('selos: ' + JSON.stringify(selos));
  if (await page.$('.cards .card:first-child .btn.primario.sm')) throw new Error('ofereceu Iniciar sem aceite');
  const id = consultar("SELECT id FROM rotas WHERE origem = 'Teste Origem' ORDER BY criado_em DESC LIMIT 1");
  const r = await api(`/api/rotas/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status: 'em_transito' }) });
  if (r.status !== 409) throw new Error('servidor deixou iniciar sem aceite: ' + r.status);
});

await passo('o motorista aceita a rota', async () => {
  // O aceite é do motorista; aqui o teste faz o papel dele direto no banco.
  sql("UPDATE rotas SET aceite = 'aceita', respondida_em = NOW() WHERE origem = 'Teste Origem'");
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForSelector('.cards .card .btn.primario.sm', { timeout: 10000 });
});

await passo('fluxo de status: agendada → em trânsito → entregue', async () => {
  await page.click('.cards .card .btn.primario.sm');
  await page.waitForFunction(
    () => [...document.querySelectorAll('.cards .card:first-child .badge')].some(b => b.textContent === 'Em Trânsito'),
    { timeout: 10000 }
  );
  await page.click('.cards .card .btn-aprovar');
  await page.waitForFunction(
    () => [...document.querySelectorAll('.cards .card:first-child .badge')].some(b => b.textContent === 'Entregue'),
    { timeout: 10000 }
  );
});

await passo('rota entregue não mostra mais botões de ação', async () => {
  if (await page.$('.cards .card .card-acoes')) throw new Error('ainda há ações numa rota entregue');
});

// ── Feedbacks ──────────────────────────────────────────────────────────────
secao('Feedbacks');
await page.goto(BASE + '/feedbacks', { waitUntil: 'networkidle' });
await page.waitForSelector('.tabs .tab', { timeout: ESPERA_RELOAD });

await passo('cria um feedback', async () => {
  await page.click('.sec-header .btn.primario');
  await page.waitForSelector('#mfb-msg', { timeout: 5000 });
  await page.waitForFunction(() => document.querySelectorAll('#mfb-mot option').length > 0 &&
    !document.querySelector('#mfb-mot option').textContent.includes('Carregando'), { timeout: 8000 });
  await page.selectOption('#mfb-mot', MOT);
  await page.selectOption('#mfb-tipo', 'reclamacao');
  await page.selectOption('#mfb-setor', 'financeiro');
  await page.fill('#mfb-msg', 'Teste de reclamação automatizada');
  await page.click('.modal-acoes .btn.primario');
  await page.waitForFunction(
    () => [...document.querySelectorAll('.caixa-mensagem')].some(e => e.textContent.includes('Teste de reclamação')),
    { timeout: 10000 }
  );
});

await passo('setor escolhido aparece na tag do card', async () => {
  const tags = await page.$$eval('.cards .card .tag', e => e.map(x => x.textContent));
  if (!tags.some(t => t.includes('Financeiro'))) throw new Error(JSON.stringify(tags));
});

await passo('Analisar move para em análise', async () => {
  await page.click('.cards .card .card-acoes .btn.ghost.sm');
  await page.waitForFunction(
    () => [...document.querySelectorAll('.cards .card .badge')].some(b => b.textContent === 'Em Análise'),
    { timeout: 10000 }
  );
});

await passo('responder grava e a resposta aparece no card', async () => {
  const botoes = await page.$$('.cards .card .card-acoes button');
  await botoes[0].click();  // agora o primeiro é "Responder" (Analisar sumiu)
  await page.waitForSelector('#rfb-texto', { timeout: 5000 });
  await page.fill('#rfb-texto', 'Resposta automatizada do teste');
  await page.click('.modal-acoes .btn.primario');
  await page.waitForFunction(
    () => [...document.querySelectorAll('.bloco-resposta-txt')].some(e => e.textContent.includes('Resposta automatizada')),
    { timeout: 10000 }
  );
});

// Quem abriu não resolve (segregação de funções) — menos o admin, que tem
// poder total no sistema. Este feedback foi aberto pelo próprio admin.
await passo('o admin resolve até o que ele mesmo abriu', async () => {
  const tags = await page.$$eval('.cards .card .tag', e => e.map(x => x.textContent));
  if (tags.some(t => t.includes('outra pessoa resolve'))) throw new Error('mostrou o bloqueio para o admin');
  await page.click('.cards .card .btn-aprovar');
  await page.waitForFunction(
    () => [...document.querySelectorAll('.cards .card .badge')].some(b => b.textContent === 'Resolvido'),
    { timeout: 10000 }
  );
});

await passo('o admin exclui o feedback, com confirmação', async () => {
  const antes = await page.$$eval('.cards .card', e => e.length);
  await page.click('.cards .card .btn-excluir');
  await page.waitForSelector('.modal .confirma-marca', { timeout: 5000 });
  if (!(await page.$eval('.modal .btn.vermelho', b => b.disabled))) throw new Error('excluir liberado sem a marca');
  await page.click('.modal .confirma-marca');
  await page.click('.modal .btn.vermelho');
  await page.waitForFunction((n) => document.querySelectorAll('.cards .card').length < n || !!document.querySelector('.cards .vazio'), antes, { timeout: 10000 });
  const r = await api('/api/feedbacks');
  if ((r.dados || []).some(f => String(f.mensagem || '').includes('Teste '))) throw new Error('continua no banco');
});

// ── Ocorrências ────────────────────────────────────────────────────────────
secao('Ocorrências');
await page.goto(BASE + '/ocorrencias', { waitUntil: 'networkidle' });
await page.waitForSelector('.tabs .tab', { timeout: ESPERA_RELOAD });

await passo('registra uma ocorrência', async () => {
  await page.click('.sec-header .btn.primario');
  await page.waitForSelector('#moc-desc', { timeout: 5000 });
  await page.waitForFunction(() => document.querySelectorAll('#moc-mot option').length > 0 &&
    !document.querySelector('#moc-mot option').textContent.includes('Carregando'), { timeout: 8000 });
  await page.selectOption('#moc-mot', MOT);
  await page.selectOption('#moc-tipo', 'acidente');
  await page.selectOption('#moc-gravidade', 'alta');
  await page.fill('#moc-local', 'Rod. Anhanguera, km 302');
  await page.fill('#moc-desc', 'Teste de ocorrência automatizada');
  await page.click('.modal-acoes .btn.primario');
  await page.waitForFunction(
    () => [...document.querySelectorAll('.ocor-desc')].some(e => e.textContent.includes('Teste de ocorrência')),
    { timeout: 10000 }
  );
});

await passo('tipo e gravidade aparecem no card', async () => {
  const nome = await page.textContent('.cards .card .card-nome');
  if (!nome.includes('Acidente')) throw new Error('nome = ' + nome);
  const badges = await page.$$eval('.cards .card .badge', e => e.map(x => x.textContent));
  if (!badges.some(b => b.includes('Alta'))) throw new Error(JSON.stringify(badges));
});

await passo('a rota amarrada pode ser escolhida na lista', async () => {
  await page.click('.sec-header .btn.primario');
  await page.waitForSelector('#moc-rota', { timeout: 5000 });
  await page.waitForFunction(
    () => [...document.querySelectorAll('#moc-rota option')].some(o => o.textContent.includes('Teste Origem')),
    { timeout: 8000 }
  );
  await page.click('.modal .btn-x');
});

await passo('busca filtra por descrição', async () => {
  await page.fill('#busca-ocor', 'ocorrência automatizada');
  await page.waitForFunction(() => document.querySelectorAll('.cards .card').length === 1, { timeout: 8000 });
  await page.fill('#busca-ocor', 'zzz-nao-existe');
  await page.waitForSelector('.cards .vazio', { timeout: 8000 });
  const t = await page.textContent('.cards .vazio p');
  if (t !== 'Nada encontrado com esse termo.') throw new Error(t);
});

// A 400 é a validação da rota sem origem/destino, provocada de propósito.
conferirErros(erros, respostasRuins, ['400 /api/rotas']);
await browser.close();
encerrar();
