/**
 * Cartões, Treinamentos e Indicações — visões de escritório e de motorista.
 */
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { abrirNavegador, BASE, conferirErros, encerrar, entrar, ESPERA_RELOAD, passo, secao } from './_lib.mjs';
import { ADMIN, prepararUsuarios } from './_seed.mjs';

const { token } = await prepararUsuarios();

function sql(comando) {
  const env = readFileSync(new URL('../../.env', import.meta.url), 'utf8');
  const url = env.match(/^DATABASE_URL=(.*)$/m)?.[1]?.trim();
  execFileSync('psql', [url, '-v', 'ON_ERROR_STOP=1', '-q', '-c', comando], { stdio: 'pipe' });
}

async function api(caminho, opts = {}) {
  const res = await fetch(BASE + caminho, {
    ...opts,
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token, ...(opts.headers || {}) },
  });
  return { status: res.status, dados: await res.json().catch(() => ({})) };
}

sql(`
  DELETE FROM treinamento_progresso WHERE id_motorista IN (SELECT id FROM motoristas WHERE nome LIKE 'Teste %');
  DELETE FROM indicacoes WHERE id_indicador IN (SELECT id FROM motoristas WHERE nome LIKE 'Teste %')
                            OR id_indicado  IN (SELECT id FROM motoristas WHERE nome LIKE 'Teste %');
  DELETE FROM documentos WHERE id_motorista IN (SELECT id FROM motoristas WHERE nome LIKE 'Teste %');
  UPDATE motoristas SET indicado_por = NULL WHERE nome LIKE 'Teste %';
  DELETE FROM motoristas WHERE nome LIKE 'Teste %';
`);

const SENHA_MOT = 'MotoristaTeste@2025';
async function criarMotorista(nome, cpf, telefone) {
  const r = await api('/api/motoristas', {
    method: 'POST',
    body: JSON.stringify({ nome, cpf, telefone, cidade_base: 'Ribeirão Preto' }),
  });
  if (r.status !== 201) throw new Error(`não criei ${nome}: ` + JSON.stringify(r.dados));
  await api(`/api/motoristas/${r.dados.id}`, { method: 'PUT', body: JSON.stringify({ status: 'aprovado' }) });
  await api(`/api/motoristas/${r.dados.id}/senha`, { method: 'PATCH', body: JSON.stringify({ senha: SENHA_MOT }) });
  return r.dados.id;
}

const MOT_A = await criarMotorista('Teste Indicador', '52998224725', '16991234567');
const MOT_B = await criarMotorista('Teste Indicado', '15350946056', '16991234568');

const { browser, page, erros, respostasRuins } = await abrirNavegador();

// ── Escritório ─────────────────────────────────────────────────────────────
await entrar(page, ADMIN.email, ADMIN.senha);

secao('Cartões — escritório');
await page.goto(BASE + '/cartoes', { waitUntil: 'networkidle' });
await page.waitForSelector('.tabs .tab', { timeout: ESPERA_RELOAD });

await passo('abas na ordem original', async () => {
  const abas = await page.$$eval('.tabs .tab', e => e.map(x => x.textContent.trim()));
  const esperado = ['Todos', 'Não iniciado', 'Em Análise', 'Em Envio', 'Enviado'];
  if (JSON.stringify(abas) !== JSON.stringify(esperado)) throw new Error(JSON.stringify(abas));
});

// A lista não tem busca, e a ordem dos cards não é garantida — as ações
// precisam mirar o card do motorista certo, que é o que faz login depois.
const cardDoIndicador = () =>
  page.locator('.cards .card').filter({ hasText: 'Teste Indicador' }).first();

await passo('mudar o status pelo select grava', async () => {
  await page.waitForSelector('.cards .card', { timeout: 8000 });
  await cardDoIndicador().locator('.select-status-cartao').selectOption('em_envio');
  await page.waitForFunction(
    () => [...document.querySelectorAll('.cards .card')]
      .some(c => c.textContent.includes('Teste Indicador') &&
                 c.querySelector('.badge')?.textContent === 'Em processo de envio'),
    { timeout: 10000 }
  );
});

await passo('observação abre o modal e salva', async () => {
  await cardDoIndicador().locator('.tag-acao').click();
  await page.waitForSelector('#oc-texto', { timeout: 5000 });
  await page.fill('#oc-texto', 'Cartão saiu para entrega hoje');
  await page.click('.modal-acoes .btn.primario');
  await page.waitForFunction(
    () => [...document.querySelectorAll('.cards .card')]
      .some(c => c.textContent.includes('Teste Indicador') &&
                 c.textContent.includes('saiu para entrega')),
    { timeout: 10000 }
  );
});

secao('Treinamentos — escritório');
await page.goto(BASE + '/treinamentos', { waitUntil: 'networkidle' });
await page.waitForSelector('#busca-treino-admin', { timeout: ESPERA_RELOAD });

await passo('lista mostra progresso 0 de 5 e barra em 0%', async () => {
  await page.waitForSelector('.cards .card', { timeout: 8000 });
  const txt = await page.textContent('.linha-progresso-rotulo');
  if (!txt.includes('0 de 5')) throw new Error(txt);
  const pct = await page.textContent('.pct-verde');
  if (pct !== '0%') throw new Error('pct = ' + pct);
});

await passo('busca por nome filtra', async () => {
  await page.fill('#busca-treino-admin', 'Teste Indicador');
  await page.waitForFunction(() => document.querySelectorAll('.cards .card').length === 1, { timeout: 8000 });
  await page.fill('#busca-treino-admin', 'zzz-nao-existe');
  await page.waitForSelector('.cards .vazio', { timeout: 8000 });
  const t = await page.textContent('.cards .vazio p');
  if (t !== 'Nenhum motorista com esse nome ou CPF.') throw new Error(t);
});

secao('Indicações — escritório');
// Uma indicação lançada à mão, que é o caminho sem código.
await page.goto(BASE + '/indicacoes', { waitUntil: 'networkidle' });
await page.waitForSelector('.stats .stat', { timeout: ESPERA_RELOAD });

await passo('valor padrão vem preenchido do servidor', async () => {
  await page.waitForFunction(
    () => document.querySelector('#indic-valor-padrao')?.value?.length > 0, { timeout: 8000 });
});

await passo('lança uma indicação manual', async () => {
  await page.click('.sec-header .btn.ghost.sm');
  await page.waitForSelector('#mni-indicador', { timeout: 5000 });
  await page.waitForFunction(
    () => document.querySelectorAll('#mni-indicador option').length > 1, { timeout: 8000 });
  await page.selectOption('#mni-indicador', MOT_A);
  await page.selectOption('#mni-indicado', MOT_B);
  await page.fill('#mni-valor', '250');
  await page.click('.modal-acoes .btn.primario');
  await page.waitForFunction(
    () => [...document.querySelectorAll('.card-nome')].some(e => e.textContent.includes('Teste Indicador')),
    { timeout: 10000 }
  );
});

await passo('valor lançado aparece no card', async () => {
  const tags = await page.$$eval('.cards .card .tag', e => e.map(x => x.textContent));
  if (!tags.some(t => t.includes('250,00'))) throw new Error(JSON.stringify(tags));
});

await passo('alterar valor usa modal (não o prompt do navegador)', async () => {
  const botoes = await page.$$('.cards .card .card-acoes button');
  let achou = false;
  for (const b of botoes) {
    if ((await b.textContent()).includes('Valor')) { await b.click(); achou = true; break; }
  }
  if (!achou) throw new Error('botão Valor não encontrado');
  await page.waitForSelector('#mvi-valor', { timeout: 5000 });
  await page.fill('#mvi-valor', '300,50');   // vírgula como separador, como no prompt antigo
  await page.click('.modal-acoes .btn.primario');
  await page.waitForFunction(
    () => [...document.querySelectorAll('.cards .card .tag')].some(t => t.textContent.includes('300,50')),
    { timeout: 10000 }
  );
});

await passo('recusar exige o motivo antes de enviar', async () => {
  const botoes = await page.$$('.cards .card .card-acoes button');
  for (const b of botoes) {
    if ((await b.textContent()).trim() === 'Recusar') { await b.click(); break; }
  }
  await page.waitForSelector('#mri-motivo', { timeout: 5000 });
  await page.click('.modal-acoes .btn.vermelho');
  await page.waitForSelector('.modal .dica.erro', { timeout: 5000 });
  const t = await page.textContent('.modal .dica.erro');
  if (!t.includes('Escreva o motivo')) throw new Error(t);
  await page.click('.modal .btn-x');
});

// ── Motorista ──────────────────────────────────────────────────────────────
secao('Treinamentos — motorista');
await page.evaluate(() => localStorage.clear());
await entrar(page, '52998224725', SENHA_MOT);
await page.goto(BASE + '/treinamentos', { waitUntil: 'networkidle' });
await page.waitForSelector('.grid-modulos', { timeout: ESPERA_RELOAD });

await passo('os 5 módulos aparecem', async () => {
  const n = await page.$$eval('.modulo-card', e => e.length);
  if (n !== 5) throw new Error('módulos = ' + n);
});

await passo('progresso começa em 0%', async () => {
  const pct = await page.textContent('.treino-progresso-pct');
  if (pct !== '0%') throw new Error('pct = ' + pct);
});

await passo('abrir um módulo mostra os slides e marca como visto', async () => {
  await page.click('.modulo-card');
  await page.waitForSelector('.slide-viewer-overlay.visivel', { timeout: 5000 });
  const contador = await page.textContent('.slide-viewer-contador');
  if (contador.trim() !== '1 / 8') throw new Error('contador = ' + contador);
  // A seta avança e o contador acompanha.
  await page.click('.slide-nav.next');
  await page.waitForFunction(
    () => document.querySelector('.slide-viewer-contador')?.textContent.trim() === '2 / 8',
    { timeout: 5000 }
  );
  await page.click('.slide-viewer-fechar');
  await page.waitForFunction(
    () => !document.querySelector('.slide-viewer-overlay'), { timeout: 5000 });
  await page.waitForFunction(
    () => document.querySelector('.treino-progresso-pct')?.textContent === '20%',
    { timeout: 10000 }
  );
});

await passo('o módulo visto ganha o selo de concluído', async () => {
  const n = await page.$$eval('.modulo-card-check', e => e.length);
  if (n !== 1) throw new Error('selos = ' + n);
});

secao('Cartões — motorista');
await page.goto(BASE + '/cartoes', { waitUntil: 'networkidle' });
await page.waitForSelector('.trilha-cartao', { timeout: ESPERA_RELOAD });

await passo('a trilha mostra as 4 etapas', async () => {
  const rotulos = await page.$$eval('.trilha-rotulo', e => e.map(x => x.textContent.trim()));
  const esperado = ['Não iniciado', 'Em análise', 'Em processo de envio', 'Enviado'];
  if (JSON.stringify(rotulos) !== JSON.stringify(esperado)) throw new Error(JSON.stringify(rotulos));
});

await passo('etapa atual reflete o status gravado pelo escritório', async () => {
  // O escritório mudou para "em_envio": as três primeiras bolas ficam preenchidas.
  const feitas = await page.$$eval('.trilha-bola.feita', e => e.length);
  if (feitas !== 3) throw new Error('bolas preenchidas = ' + feitas);
});

await passo('a observação do escritório aparece para o motorista', async () => {
  const t = await page.textContent('.alerta.ok');
  if (!t.includes('saiu para entrega')) throw new Error(t);
});

secao('Indique e Ganhe — motorista');
await page.goto(BASE + '/indique-e-ganhe', { waitUntil: 'networkidle' });
await page.waitForSelector('.codigo-indic-valor', { timeout: ESPERA_RELOAD });

await passo('mostra o código de indicação', async () => {
  const c = await page.textContent('.codigo-indic-valor');
  if (!c || c === '—') throw new Error('código = ' + c);
});

await passo('os 4 passos do "como funciona" aparecem', async () => {
  const n = await page.$$eval('.first-passo', e => e.length);
  if (n !== 4) throw new Error('passos = ' + n);
});

await passo('a indicação lançada aparece na lista dele', async () => {
  await page.waitForFunction(
    () => [...document.querySelectorAll('.card-nome')].some(e => e.textContent.includes('Teste Indicado')),
    { timeout: 8000 }
  );
});

await passo('rótulos dos cartões de número usam o estilo .stat-r', async () => {
  // .stat-r não existia no CSS original; a regra foi acrescentada e anotada.
  const tam = await page.$eval('.stat-r', e => getComputedStyle(e).fontSize);
  if (tam !== '11px') throw new Error('font-size = ' + tam);
});

conferirErros(erros, respostasRuins);
await browser.close();
encerrar();
