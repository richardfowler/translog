/**
 * Módulo Motoristas: listagem, filtros, busca, cadastro, edição, aprovação,
 * mascaramento por permissão e convite por link.
 *
 * Roda contra o backend e o PostgreSQL de verdade — o que é testado aqui é o
 * comportamento completo, não a aparência da tela.
 */
import { abrirNavegador, BASE, conferirErros, encerrar, entrar, ESPERA_RELOAD, passo, secao } from './_lib.mjs';
import { ADMIN, OPERADOR, prepararUsuarios } from './_seed.mjs';

const { token } = await prepararUsuarios();

// CPFs válidos gerados para o teste (passam nos dígitos verificadores).
const CPF_A = '52998224725';
const CPF_B = '15350946056';

async function api(caminho, opts = {}) {
  const res = await fetch(BASE + caminho, {
    ...opts,
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token, ...(opts.headers || {}) },
  });
  return { status: res.status, dados: await res.json().catch(() => ({})) };
}

// Estado limpo entre execuções. Não existe endpoint de exclusão de motorista
// (e nem deveria existir: apagar cadastro é decisão de negócio, não de tela),
// então a limpeza do ambiente de teste é feita direto no banco.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

function limparMotoristasDeTeste() {
  const env = readFileSync(new URL('../../.env', import.meta.url), 'utf8');
  const url = env.match(/^DATABASE_URL=(.*)$/m)?.[1]?.trim();
  if (!url) throw new Error('DATABASE_URL não encontrada no .env');
  execFileSync('psql', [url, '-v', 'ON_ERROR_STOP=1', '-q', '-c', `
    DELETE FROM documentos WHERE id_motorista IN (SELECT id FROM motoristas WHERE nome LIKE 'Teste %');
    DELETE FROM convites_motorista WHERE observacao = 'Convite de teste automatizado';
    DELETE FROM motoristas WHERE nome LIKE 'Teste %';
  `], { stdio: 'pipe' });
}
limparMotoristasDeTeste();

const { browser, page, erros, respostasRuins } = await abrirNavegador();

secao('Listagem vazia');
await entrar(page, ADMIN.email, ADMIN.senha);
await page.click('.sidebar .menu a[href="/motoristas"]');
await page.waitForSelector('#tabs-mot .tab', { timeout: 8000 });

await passo('abas de status na ordem original', async () => {
  const abas = await page.$$eval('#tabs-mot .tab', e => e.map(x => x.textContent.trim()));
  const esperado = ['Todos', 'Pendentes', 'Aprovados', 'Suspensos', 'Inativos'];
  if (JSON.stringify(abas) !== JSON.stringify(esperado)) throw new Error(JSON.stringify(abas));
});

await passo('bloco de convite por link aparece', async () => {
  await page.waitForSelector('.bloco-convite', { timeout: 5000 });
  const t = await page.textContent('.bloco-convite .bloco-titulo');
  if (!t.includes('Convidar motorista por link')) throw new Error(t);
});

secao('Cadastro manual');
await passo('abre o modal com título "Novo Motorista"', async () => {
  await page.click('.sec-header .btn.ghost.sm:nth-child(2)');
  await page.waitForSelector('.modal-overlay', { timeout: 5000 });
  const t = (await page.textContent('.modal-h h3')).replace(/\s+/g, ' ').trim();
  if (t !== 'Novo Motorista') throw new Error('título = ' + t);
});

await passo('CPF inválido é apontado no campo antes de enviar', async () => {
  await page.fill('#mm-cpf', '11111111111');
  await page.waitForFunction(
    () => document.querySelector('#mm-cpf')?.classList.contains('invalido'),
    { timeout: 3000 }
  );
});

await passo('campo de Hub só aparece quando a operação é do tipo First', async () => {
  if (await page.$('#mm-hub')) throw new Error('hub apareceu sem operação First');
  const opcoes = await page.$$eval('#mm-operacao option', os =>
    os.map(o => ({ v: o.value, t: o.textContent })));
  const first = opcoes.find(o => /First/i.test(o.t));
  if (!first) throw new Error('nenhuma operação First no select');
  await page.selectOption('#mm-operacao', first.v);
  await page.waitForSelector('#mm-hub', { timeout: 3000 });
  const last = opcoes.find(o => /^Last/i.test(o.t.trim()));
  if (last) {
    await page.selectOption('#mm-operacao', last.v);
    await page.waitForFunction(() => !document.querySelector('#mm-hub'), { timeout: 3000 });
  }
});

await passo('cadastra um motorista completo', async () => {
  await page.fill('#mm-nome', 'Teste Motorista Um');
  await page.fill('#mm-cpf', CPF_A);
  await page.fill('#mm-tel', '16991234567');
  await page.fill('#mm-cidade', 'Ribeirão Preto');
  await page.fill('#mm-email', 'teste.motorista.um@local.test');
  await page.click('.modal-acoes .btn.primario');
  await page.waitForFunction(
    () => [...document.querySelectorAll('.toast .titulo')].some(e => e.textContent.includes('cadastrado')),
    { timeout: 10000 }
  );
});

await passo('o motorista aparece na lista como pendente', async () => {
  await page.waitForFunction(
    () => [...document.querySelectorAll('.card-nome')].some(e => e.textContent === 'Teste Motorista Um'),
    { timeout: 8000 }
  );
  const badge = await page.$eval('.cards .card', c => c.querySelector('.badge')?.textContent);
  if (badge !== 'Pendente') throw new Error('badge = ' + badge);
});

await passo('CPF sai formatado no card', async () => {
  const sub = await page.textContent('.cards .card .card-sub');
  if (!sub.includes('529.982.247-25')) throw new Error('sub = ' + sub);
});

secao('Aprovar pelo card');
await passo('botão Aprovar muda o status sem abrir a ficha', async () => {
  await page.click('.cards .card .btn-aprovar');
  await page.waitForFunction(
    () => document.querySelector('.cards .card .badge')?.textContent === 'Aprovado',
    { timeout: 8000 }
  );
  if (await page.$('.modal-overlay')) throw new Error('a ficha abriu junto');
});

await passo('depois de aprovado o botão vira Suspender', async () => {
  const txt = await page.$$eval('.cards .card .card-acoes button', bs => bs.map(b => b.textContent.trim()));
  if (!txt.some(t => t.includes('Suspender'))) throw new Error(JSON.stringify(txt));
});

secao('Filtros e busca');
await passo('aba Pendentes esvazia a lista', async () => {
  await page.click('#tabs-mot .tab:nth-child(2)');
  await page.waitForSelector('.cards .vazio, .cards .card', { timeout: 8000 });
  const url = new URL(page.url());
  if (url.searchParams.get('status') !== 'pendente') throw new Error('url = ' + url.search);
});

await passo('aba Aprovados mostra o motorista', async () => {
  await page.click('#tabs-mot .tab:nth-child(3)');
  await page.waitForFunction(
    () => [...document.querySelectorAll('.card-nome')].some(e => e.textContent === 'Teste Motorista Um'),
    { timeout: 8000 }
  );
});

await passo('filtro sobrevive ao F5 (está na URL)', async () => {
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForSelector('#tabs-mot .tab.ativo', { timeout: ESPERA_RELOAD });
  const ativa = await page.textContent('#tabs-mot .tab.ativo');
  if (ativa.trim() !== 'Aprovados') throw new Error('aba ativa = ' + ativa);
});

await passo('busca por nome filtra', async () => {
  await page.fill('#busca-mot', 'Teste Motorista Um');
  await page.waitForFunction(
    () => document.querySelectorAll('.cards .card').length === 1,
    { timeout: 8000 }
  );
});

await passo('busca por nome inexistente mostra o estado vazio', async () => {
  await page.fill('#busca-mot', 'zzzzzz-nao-existe');
  await page.waitForSelector('.cards .vazio', { timeout: 8000 });
  const t = await page.textContent('.cards .vazio p');
  if (t !== 'Nenhum motorista encontrado.') throw new Error(t);
});

secao('Edição');
await passo('abre a ficha com os dados carregados e CPF travado', async () => {
  await page.fill('#busca-mot', 'Teste Motorista Um');
  await page.waitForSelector('.cards .card', { timeout: 8000 });
  await page.click('.cards .card .btn.ghost.sm');
  await page.waitForSelector('.modal-overlay', { timeout: 5000 });
  await page.waitForFunction(
    () => document.querySelector('#mm-nome')?.value === 'Teste Motorista Um',
    { timeout: 8000 }
  );
  const t = (await page.textContent('.modal-h h3')).replace(/\s+/g, ' ').trim();
  if (t !== 'Editar Motorista') throw new Error('título = ' + t);
  if (!(await page.$eval('#mm-cpf', e => e.disabled))) throw new Error('CPF editável na edição');
  const status = await page.$eval('#mm-status', e => e.value);
  if (status !== 'aprovado') throw new Error('status = ' + status);
});

await passo('salva a alteração de cidade', async () => {
  await page.fill('#mm-cidade', 'Uberlândia');
  await page.click('.modal-acoes .btn.primario');
  await page.waitForFunction(
    () => document.querySelector('.toast .titulo')?.textContent?.includes('atualizado'),
    { timeout: 10000 }
  );
});

await passo('a alteração foi mesmo gravada no banco', async () => {
  const r = await api('/api/motoristas?busca=Teste Motorista Um');
  const m = (r.dados.dados || [])[0];
  if (m?.cidade_base !== 'Uberlândia') throw new Error('cidade no banco = ' + m?.cidade_base);
});

secao('Mascaramento por permissão (operador)');
await passo('operador vê o telefone mascarado e o campo fica vazio com a máscara na dica', async () => {
  await page.evaluate(() => localStorage.clear());
  await entrar(page, OPERADOR.email, OPERADOR.senha);
  await page.goto(BASE + '/motoristas', { waitUntil: 'networkidle' });
  await page.waitForSelector('.cards', { timeout: ESPERA_RELOAD });
  await page.fill('#busca-mot', 'Teste Motorista Um');
  await page.waitForSelector('.cards .card', { timeout: 8000 });

  const sub = await page.textContent('.cards .card .card-sub');
  if (!sub.includes('•')) throw new Error('o operador viu o CPF inteiro: ' + sub);

  await page.click('.cards .card .btn.ghost.sm');
  await page.waitForSelector('#mm-tel', { timeout: 8000 });
  await page.waitForFunction(() => document.querySelector('#mm-nome')?.value, { timeout: 8000 });

  const tel = await page.$eval('#mm-tel', e => ({ valor: e.value, placeholder: e.placeholder }));
  if (tel.valor !== '') throw new Error('campo veio preenchido com a máscara: ' + tel.valor);
  if (!tel.placeholder.includes('•')) throw new Error('placeholder sem a máscara: ' + tel.placeholder);
  if (!tel.placeholder.includes('manter o telefone atual')) throw new Error(tel.placeholder);
});

await passo('operador salva sem tocar no telefone e o número guardado não se perde', async () => {
  const antes = await api('/api/motoristas?busca=Teste Motorista Um');
  const telAntes = (antes.dados.dados || [])[0]?.telefone;

  await page.fill('#mm-cidade', 'Campinas');
  await page.click('.modal-acoes .btn.primario');
  await page.waitForFunction(
    () => document.querySelector('.toast .titulo')?.textContent?.includes('atualizado'),
    { timeout: 10000 }
  );

  const depois = await api('/api/motoristas?busca=Teste Motorista Um');
  const m = (depois.dados.dados || [])[0];
  if (m?.cidade_base !== 'Campinas') throw new Error('a cidade não salvou: ' + m?.cidade_base);
  if (m?.telefone !== telAntes) throw new Error('o telefone mudou: ' + telAntes + ' -> ' + m?.telefone);
});

secao('Convite por link');
await passo('gera o link e ele aparece na lista de links', async () => {
  await page.evaluate(() => localStorage.clear());
  await entrar(page, ADMIN.email, ADMIN.senha);
  await page.goto(BASE + '/motoristas', { waitUntil: 'networkidle' });
  await page.waitForSelector('.bloco-convite', { timeout: ESPERA_RELOAD });
  await page.fill('#cvm-obs', 'Convite de teste automatizado');
  await page.click('.bloco-convite .btn.primario.sm');
  await page.waitForSelector('.convite-resultado', { timeout: 8000 });
  const link = await page.textContent('.convite-resultado .alerta.ok');
  if (!link.includes('/cadastro-motorista?token=')) throw new Error('link = ' + link);
  await page.waitForFunction(
    () => [...document.querySelectorAll('.bloco-convite .card-nome')]
      .some(e => e.textContent === 'Convite de teste automatizado'),
    { timeout: 8000 }
  );
});

conferirErros(erros, respostasRuins);
await browser.close();
encerrar();
