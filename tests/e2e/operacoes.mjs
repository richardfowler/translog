/**
 * Operações, Tabela de Valores e — o mais importante — as calculadoras.
 *
 * A conta do First é a regra mais delicada do sistema: KM da ida dobrado,
 * faixa da tabela, teto de 1500 km. O teste compara o resultado da tela com o
 * que o PRÓPRIO BACKEND calcula (POST /frete-first/calcular), que é a fonte da
 * verdade em backend/lib/frete.js. Se os dois divergirem, o teste falha.
 */
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { abrirNavegador, BASE, conferirErros, encerrar, entrar, ESPERA_RELOAD, passo, secao } from './_lib.mjs';
import { ADMIN, prepararUsuarios } from './_seed.mjs';

const { token } = await prepararUsuarios();

function sql(c) {
  const env = readFileSync(new URL('../../.env', import.meta.url), 'utf8');
  const url = env.match(/^DATABASE_URL=(.*)$/m)?.[1]?.trim();
  execFileSync('psql', [url, '-v', 'ON_ERROR_STOP=1', '-q', '-c', c], { stdio: 'pipe' });
}
async function api(caminho, opts = {}) {
  const res = await fetch(BASE + caminho, {
    ...opts,
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token, ...(opts.headers || {}) },
  });
  return { status: res.status, dados: await res.json().catch(() => ({})) };
}

sql(`
  DELETE FROM documentos WHERE id_motorista IN (SELECT id FROM motoristas WHERE nome LIKE 'Teste %');
  DELETE FROM veiculos WHERE id_motorista IN (SELECT id FROM motoristas WHERE nome LIKE 'Teste %');
  DELETE FROM motoristas WHERE nome LIKE 'Teste %';
`);

const SENHA_MOT = 'MotoristaTeste@2025';

// Um motorista do First (com hub) e um do Last, para exercitar as duas telas.
const ops = (await api('/api/operacoes')).dados;
const opFirst = ops.find(o => (o.tipo || 'last') === 'first');
const opLast  = ops.find(o => (o.tipo || 'last') === 'last' && (o.valores || []).length);
if (!opFirst) throw new Error('nenhuma operação First no banco');

const hubs = (await api('/api/hubs-first')).dados;
const hubMg = hubs.find(h => h.uf === 'MG');
const hubOutro = hubs.find(h => h.uf !== 'MG' && h.uf !== 'GERAL');

async function criarMotorista(nome, cpf, telefone, id_operacao, id_hub_first) {
  const r = await api('/api/motoristas', {
    method: 'POST',
    body: JSON.stringify({ nome, cpf, telefone, cidade_base: 'Ribeirão Preto', id_operacao, id_hub_first }),
  });
  if (r.status !== 201) throw new Error(`não criei ${nome}: ` + JSON.stringify(r.dados));
  await api(`/api/motoristas/${r.dados.id}`, { method: 'PUT', body: JSON.stringify({ status: 'aprovado' }) });
  await api(`/api/motoristas/${r.dados.id}/senha`, { method: 'PATCH', body: JSON.stringify({ senha: SENHA_MOT }) });
  return r.dados.id;
}

await criarMotorista('Teste First', '52998224725', '16991234567', opFirst.id, hubOutro?.id);
if (opLast) await criarMotorista('Teste Last', '15350946056', '16991234568', opLast.id, null);

const { browser, page, erros, respostasRuins } = await abrirNavegador();

// ── Escritório ─────────────────────────────────────────────────────────────
secao('Operações — escritório');
await entrar(page, ADMIN.email, ADMIN.senha);
await page.goto(BASE + '/operacoes', { waitUntil: 'networkidle' });
await page.waitForSelector('.acesso-rapido .nav-card', { timeout: ESPERA_RELOAD });

await passo('passo 1 lista os grupos de operação', async () => {
  const nomes = await page.$$eval('.nav-card-titulo', e => e.map(x => x.textContent.trim()));
  if (!nomes.includes('First')) throw new Error(JSON.stringify(nomes));
  if (!nomes.includes('Last')) throw new Error(JSON.stringify(nomes));
});

await passo('abrir First mostra a malha de regiões, não o modal de edição', async () => {
  await page.locator('.nav-card', { hasText: 'First' }).first().click();
  await page.waitForSelector('#busca-hub', { timeout: 10000 });
  if (await page.$('.modal-overlay')) throw new Error('abriu o modal em vez da malha');
  const n = await page.$$eval('.hub-card', e => e.length);
  if (n === 0) throw new Error('nenhuma região listada');
});

await passo('busca filtra as regiões', async () => {
  const antes = await page.$$eval('.hub-card', e => e.length);
  await page.fill('#busca-hub', 'zzz-nao-existe');
  await page.waitForFunction(() => document.querySelectorAll('.hub-card').length === 0, { timeout: 5000 });
  await page.fill('#busca-hub', '');
  await page.waitForFunction(n => document.querySelectorAll('.hub-card').length === n, antes, { timeout: 5000 });
});

await passo('editar a operação First NÃO oferece diária por perfil', async () => {
  await page.locator('button', { hasText: 'Editar a operação' }).first().click();
  await page.waitForSelector('#opa-local', { timeout: 5000 });
  if (await page.$('.linha-valor-op')) throw new Error('editor de diárias apareceu no First');
  const txt = await page.textContent('.modal');
  if (!txt.includes('faixa de KM')) throw new Error('faltou a explicação do frete por KM');
  await page.click('.modal .btn-x');
});

await passo('voltar e abrir Last mostra as regiões do grupo', async () => {
  await page.locator('button', { hasText: 'Voltar' }).first().click();
  await page.waitForSelector('.acesso-rapido .nav-card', { timeout: 5000 });
  await page.locator('.nav-card', { hasText: 'Last' }).first().click();
  await page.waitForSelector('.acesso-rapido .nav-card', { timeout: 5000 });
  const t = await page.textContent('.bloco-titulo');
  if (!t.includes('regiões atendidas')) throw new Error(t);
});

await passo('editar uma região do Last oferece diária por perfil', async () => {
  await page.locator('.acesso-rapido .nav-card').first().click();
  await page.waitForSelector('#opa-local', { timeout: 5000 });
  await page.waitForSelector('.linha-valor-op, button:has-text("Adicionar perfil")', { timeout: 5000 });
  await page.click('.modal .btn-x');
});

secao('Tabela de Valores');
await page.goto(BASE + '/tabela-valores', { waitUntil: 'networkidle' });
await page.waitForSelector('#busca-val', { timeout: ESPERA_RELOAD });

await passo('First aparece sem diária e com os botões de tabela', async () => {
  await page.waitForSelector('.cards .card', { timeout: 10000 });
  const txt = await page.textContent('.sec');
  if (!txt.includes('No First não existe fixo mensal nem diária')) throw new Error('faltou o aviso do First');
});

await passo('abrir a tabela de frete mostra faixas e perfis', async () => {
  await page.locator('button', { hasText: 'Tabela · demais regiões' }).first().click();
  await page.waitForSelector('.tabela-frete', { timeout: 10000 });
  const linhas = await page.$$eval('.tabela-frete tbody tr', e => e.length);
  if (linhas === 0) throw new Error('tabela vazia');
  const cab = await page.$$eval('.tabela-frete thead th', e => e.map(x => x.textContent.trim()));
  if (cab[0] !== 'Faixa (km)') throw new Error(JSON.stringify(cab));
  await page.click('.modal .btn-x');
});

await passo('busca por operação filtra os cards', async () => {
  await page.fill('#busca-val', 'zzz-nao-existe');
  await page.waitForSelector('.cards .vazio', { timeout: 8000 });
  const t = await page.textContent('.cards .vazio p');
  if (t !== 'Nenhuma operação encontrada com esse nome.') throw new Error(t);
});

// ── Calculadora do First: o resultado tem que bater com o backend ──────────
secao('Calculadora do First — conferida contra o backend');
await page.evaluate(() => localStorage.clear());
await entrar(page, '52998224725', SENHA_MOT);
await page.goto(BASE + '/minha-operacao', { waitUntil: 'networkidle' });
await page.waitForSelector('#calcf-km', { timeout: ESPERA_RELOAD });

await passo('a tela mostra o hub e a tabela do motorista', async () => {
  const txt = await page.textContent('.op-base');
  if (!txt.includes('Frete por faixa de KM')) throw new Error(txt);
});

/** Lê os três valores das caixas de resultado. */
const lerResultado = () =>
  page.$$eval('.caixa-resultado-v', e =>
    // Intl pt-BR separa "R$" do número com espaço não separável (U+00A0).
    e.map(x => x.textContent.replace(/\u00A0/g, ' ').trim())
  );

// Três KMs diferentes, cobrindo faixas distintas da tabela.
for (const kmIda of [40, 120, 300]) {
  await passo(`KM ${kmIda} (ida) bate com o cálculo do servidor`, async () => {
    const perfil = await page.$eval('#calcf-perfil', e => e.value);
    await page.fill('#calcf-km', String(kmIda));
    await page.fill('#calcf-qtd', '1');
    await page.fill('#calcf-pedagio', '0');
    await page.selectOption('#calcf-pessoa', 'pj');

    await page.waitForFunction(
      () => document.querySelector('#calcf-faixa') !== null, { timeout: 5000 });

    const doServidor = await api('/api/frete-first/calcular', {
      method: 'POST',
      body: JSON.stringify({ km_ida: kmIda, perfil }),
    });
    if (!doServidor.dados.ok) throw new Error('servidor recusou: ' + JSON.stringify(doServidor.dados));

    const [bruto] = await lerResultado();
    const esperado = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })
      .format(doServidor.dados.valor)
      .replace(/\u00A0/g, ' ');
    if (bruto !== esperado) {
      throw new Error(`tela=${bruto} servidor=${esperado} (perfil ${perfil}, faixa ${doServidor.dados.faixa_km})`);
    }
  });
}

await passo('o KM da ida é dobrado na prévia (ida + volta)', async () => {
  await page.fill('#calcf-km', '100');
  await page.waitForFunction(
    () => document.querySelector('#calcf-faixa')?.textContent?.includes('200'), { timeout: 5000 });
  const txt = await page.textContent('#calcf-faixa');
  if (!txt.includes('Ida + volta')) throw new Error(txt);
});

await passo('acima do teto de 1500 km rodados avisa em vez de calcular', async () => {
  await page.fill('#calcf-km', '900');   // 1800 rodados
  await page.waitForSelector('.frete-previa.erro', { timeout: 5000 });
  const txt = await page.textContent('.frete-previa.erro');
  if (!txt.includes('1500')) throw new Error(txt);
  const [bruto] = await lerResultado();
  if (bruto !== 'R$ 0,00') throw new Error('calculou mesmo acima do teto: ' + bruto);
});

await passo('múltiplas coletas multiplicam o frete', async () => {
  await page.fill('#calcf-km', '120');
  await page.fill('#calcf-qtd', '1');
  await page.waitForFunction(() => document.querySelector('#calcf-faixa'), { timeout: 5000 });
  const [umaColeta] = await lerResultado();
  await page.fill('#calcf-qtd', '3');
  await page.waitForFunction(
    b => document.querySelectorAll('.caixa-resultado-v')[0]?.textContent.replace(/\u00A0/g, ' ').trim() !== b,
    umaColeta, { timeout: 5000 }
  );
  const [tresColetas] = await lerResultado();
  const num = s => Number(s.replace(/[^\d,]/g, '').replace(',', '.'));
  if (Math.abs(num(tresColetas) - num(umaColeta) * 3) > 0.01) {
    throw new Error(`1 coleta=${umaColeta}, 3 coletas=${tresColetas}`);
  }
});

await passo('pessoa física aplica os ~3% de SEST/SENAT', async () => {
  await page.fill('#calcf-qtd', '1');
  await page.fill('#calcf-pedagio', '100');
  await page.selectOption('#calcf-pessoa', 'pf');
  await page.waitForFunction(
    () => document.querySelectorAll('.caixa-resultado-v')[1]?.textContent.replace(/\u00A0/g, ' ').trim() !== 'R$ 0,00',
    { timeout: 5000 }
  );
  const [bruto, desconto, liquido] = await lerResultado();
  const num = s => Number(s.replace(/[^\d,]/g, '').replace(',', '.'));
  if (Math.abs(num(desconto) - num(bruto) * 0.03) > 0.01) throw new Error(`bruto=${bruto} desconto=${desconto}`);
  if (Math.abs(num(liquido) - (num(bruto) - num(desconto))) > 0.01) throw new Error(`líquido=${liquido}`);
});

await passo('pedágio entra no bruto e é pago à parte do frete', async () => {
  await page.selectOption('#calcf-pessoa', 'pj');
  await page.fill('#calcf-pedagio', '0');
  await page.waitForFunction(
    () => document.querySelectorAll('.caixa-resultado-v')[1]?.textContent.replace(/\u00A0/g, ' ').trim() === 'R$ 0,00',
    { timeout: 5000 }
  );
  const [semPedagio] = await lerResultado();
  await page.fill('#calcf-pedagio', '50');
  await page.waitForFunction(
    b => document.querySelectorAll('.caixa-resultado-v')[0]?.textContent.replace(/\u00A0/g, ' ').trim() !== b,
    semPedagio, { timeout: 5000 }
  );
  const [comPedagio] = await lerResultado();
  const num = s => Number(s.replace(/[^\d,]/g, '').replace(',', '.'));
  if (Math.abs(num(comPedagio) - num(semPedagio) - 50) > 0.01) {
    throw new Error(`sem=${semPedagio} com=${comPedagio}`);
  }
});

conferirErros(erros, respostasRuins);
await browser.close();
encerrar();
