/**
 * Financeiro: o caminho inteiro do dinheiro, dos dois lados.
 *
 * O fluxo é o do backend e é ele que o teste percorre, na ordem em que
 * acontece na vida real:
 *
 *   o financeiro abre o faturamento → importa a planilha → envia ao motorista
 *   → o motorista contesta uma linha → o financeiro responde → aprova → paga
 *
 * Mais os descontos (lançar, contestar, responder) e o espelho de pagamento
 * (enviar, aparecer para o dono). Onde o valor importa, a conferência é contra
 * o BANCO, não contra o que a tela escreveu.
 */
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { writeFileSync } from 'node:fs';
import { abrirNavegador, BASE, conferirErros, consultar, encerrar, entrar, ESPERA_RELOAD, limparMotoristasDeTeste, passo, secao } from './_lib.mjs';
import { ADMIN, prepararUsuarios } from './_seed.mjs';

const { token } = await prepararUsuarios();

async function api(caminho, opts = {}) {
  const res = await fetch(BASE + caminho, {
    ...opts,
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token, ...(opts.headers || {}) },
  });
  return { status: res.status, dados: await res.json().catch(() => ({})) };
}
/** "R$ 1.234,56" → 1234.56. O Intl usa espaço não separável depois do R$. */
const num = s => Number(String(s).replace(/[^\d,]/g, '').replace(',', '.'));

/** Escolhe a <option> cujo texto contém `parte` — o rótulo traz mais coisa. */
async function escolherPorTexto(page, seletor, parte) {
  // A lista de motoristas chega da API depois que o modal abre.
  await page.waitForFunction(
    ([s, p]) => [...document.querySelectorAll(s + ' option')].some(o => o.textContent.includes(p)),
    [seletor, parte],
    { timeout: 8000 }
  ).catch(() => {});
  const valor = await page.$$eval(
    seletor + ' option',
    (opcoes, p) => opcoes.find(o => o.textContent.includes(p))?.value,
    parte
  );
  if (!valor) throw new Error(`nenhuma opção com "${parte}" em ${seletor}`);
  await page.selectOption(seletor, valor);
}

// ── Cenário limpo ──────────────────────────────────────────────────────────
limparMotoristasDeTeste();

const SENHA_MOT = 'MotoristaTeste@2025';
const CPF_MOT = '52998224725';

const ops = (await api('/api/operacoes')).dados;
const opLast = ops.find(o => (o.tipo || 'last') === 'last');
if (!opLast) throw new Error('nenhuma operação Last no banco');

const criado = await api('/api/motoristas', {
  method: 'POST',
  body: JSON.stringify({
    nome: 'Teste Faturamento', cpf: CPF_MOT, telefone: '16991234570',
    cidade_base: 'Ribeirão Preto', id_operacao: opLast.id,
  }),
});
if (criado.status !== 201) throw new Error('não criei o motorista: ' + JSON.stringify(criado.dados));
const idMotorista = criado.dados.id;
await api(`/api/motoristas/${idMotorista}`, { method: 'PUT', body: JSON.stringify({ status: 'aprovado' }) });
await api(`/api/motoristas/${idMotorista}/senha`, { method: 'PATCH', body: JSON.stringify({ senha: SENHA_MOT }) });

// A planilha que o financeiro vai importar: separador ';' e data em dd/mm/aaaa,
// que é como o Excel brasileiro exporta.
// Pasta temporária do sistema: `/tmp` não existe no Windows.
const PLANILHA = join(tmpdir(), 'rotas-teste-financeiro.csv');
writeFileSync(PLANILHA,
  '﻿rota;data;placa;km;qt_paradas;valor_frete;valor_pedagio;valor_dom_feriado;valor_deslocamento\n' +
  '900000001;03/09/2026;ABC1D23;120;95;499,20;22,49;0;0\n' +
  '900000002;04/09/2026;ABC1D23;98;80;410,00;18,00;0;35,50\n');

const TOTAL_ESPERADO = 499.20 + 22.49 + 410.00 + 18.00 + 35.50;

const { browser, page, erros, respostasRuins } = await abrirNavegador();

// ── O financeiro monta e envia ─────────────────────────────────────────────
secao('Financeiro — montar e enviar o faturamento');
await entrar(page, ADMIN.email, ADMIN.senha);
await page.goto(BASE + '/financeiro', { waitUntil: 'networkidle' });
await page.waitForSelector('#tabs-fech', { timeout: ESPERA_RELOAD });

await passo('as duas faixas de aba aparecem e o Last vem marcado', async () => {
  const ativo = await page.textContent('#tabs-operacao-fin .tab.ativo');
  if (!ativo.includes('Last')) throw new Error(ativo);
  const abas = await page.$$eval('#tabs-fech .tab', e => e.map(x => x.textContent.trim()));
  for (const esperada of ['Rascunhos', 'Aguardando conferência', 'Contestados', 'Pagos']) {
    if (!abas.includes(esperada)) throw new Error(JSON.stringify(abas));
  }
});

await passo('a aba de operação vai para a URL (sobrevive ao F5)', async () => {
  await page.locator('#tabs-operacao-fin .tab', { hasText: 'First' }).click();
  await page.waitForFunction(() => location.search.includes('operacao=first'), { timeout: 5000 });
  await page.locator('#tabs-operacao-fin .tab', { hasText: 'Last' }).click();
  await page.waitForFunction(() => location.search.includes('operacao=last'), { timeout: 5000 });
});

await passo('abrir um faturamento sugere a quinzena corrente', async () => {
  await page.locator('button', { hasText: 'Novo faturamento' }).click();
  await page.waitForSelector('#mnf-inicio', { timeout: 5000 });
  const ini = await page.inputValue('#mnf-inicio');
  const fim = await page.inputValue('#mnf-fim');
  const hoje = new Date();
  const dia = hoje.getDate();
  const esperadoIni = `${hoje.getFullYear()}-${String(hoje.getMonth() + 1).padStart(2, '0')}-${dia <= 15 ? '01' : '16'}`;
  if (ini !== esperadoIni) throw new Error(`início=${ini} esperado=${esperadoIni}`);
  if (fim <= ini) throw new Error(`fim=${fim} não é depois do início=${ini}`);
});

await passo('só motoristas aprovados da operação da aba aparecem', async () => {
  const nomes = await page.$$eval('#mnf-mot option', e => e.map(x => x.textContent));
  if (!nomes.some(n => n.includes('Teste Faturamento'))) throw new Error(JSON.stringify(nomes));
});

await passo('criar abre a edição já com o total zerado', async () => {
  await escolherPorTexto(page, '#mnf-mot', 'Teste Faturamento');
  await page.locator('.modal button', { hasText: 'Abrir faturamento' }).click();
  await page.waitForSelector('#mef-arquivo', { state: 'attached', timeout: 10000 });
  const total = await page.textContent('.fech-total-v');
  if (num(total) !== 0) throw new Error('total inicial ' + total);
});

await passo('importar a planilha lê as linhas e mostra a prévia', async () => {
  await page.setInputFiles('#mef-arquivo', PLANILHA);
  await page.waitForSelector('.alerta.ok', { timeout: 10000 });
  const txt = await page.textContent('.alerta.ok');
  if (!txt.includes('2 linha(s) lida(s)')) throw new Error(txt);
  // A prévia precisa mostrar a data JÁ normalizada para ISO.
  const previa = await page.textContent('.previa-linha');
  if (!previa.includes('2026-09-03')) throw new Error('data não normalizada: ' + previa);
});

await passo('confirmar a importação grava as rotas e soma o total', async () => {
  await page.locator('button', { hasText: 'Importar 2 rota(s)' }).click();
  await page.waitForSelector('.tabela-rotas tbody tr', { timeout: 10000 });
  const linhas = await page.$$eval('.tabela-rotas tbody tr', e => e.length);
  if (linhas !== 2) throw new Error('linhas na tela: ' + linhas);

  const doBanco = Number(consultar(
    `SELECT valor_total FROM fechamentos WHERE id_motorista = '${idMotorista}'`));
  if (Math.abs(doBanco - TOTAL_ESPERADO) > 0.01) {
    throw new Error(`banco=${doBanco} esperado=${TOTAL_ESPERADO}`);
  }
  const naTela = num(await page.textContent('.fech-total-v'));
  if (Math.abs(naTela - doBanco) > 0.01) throw new Error(`tela=${naTela} banco=${doBanco}`);
});

await passo('a mesma planilha de novo é recusada como duplicada', async () => {
  await page.setInputFiles('#mef-arquivo', PLANILHA);
  await page.waitForSelector('.alerta.ok', { timeout: 10000 });
  await page.locator('button', { hasText: 'Importar 2 rota(s)' }).click();
  await page.waitForSelector('.alerta.erro', { timeout: 10000 });
  const txt = await page.textContent('.alerta.erro');
  if (!txt.includes('já estão neste faturamento')) throw new Error(txt);
  // E oferece o caminho de saída, em vez de só barrar.
  if (!(await page.$('button:has-text("pulando as repetidas")'))) {
    throw new Error('não ofereceu importar pulando as repetidas');
  }
});

const idFechamento = consultar(`SELECT id FROM fechamentos WHERE id_motorista = '${idMotorista}'`);

await passo('enviar ao motorista pede confirmação e muda o status', async () => {
  await page.locator('.modal-acoes button', { hasText: 'Enviar ao motorista' }).click();
  await page.waitForSelector('.modal-confirma-titulo', { timeout: 5000 });
  await page.locator('.modal:has(.modal-confirma-titulo) .btn.primario').click();
  await page.waitForFunction(
    () => !document.querySelector('#mef-arquivo'), { timeout: 10000 });
  const st = consultar(`SELECT status FROM fechamentos WHERE id = '${idFechamento}'`);
  if (st !== 'enviado') throw new Error('status no banco: ' + st);
});

// ── O motorista confere ────────────────────────────────────────────────────
secao('Meu Faturamento — o motorista confere');
await page.evaluate(() => localStorage.clear());
await entrar(page, CPF_MOT, SENHA_MOT);
await page.goto(BASE + '/faturamento', { waitUntil: 'networkidle' });
await page.waitForSelector('.cards .card', { timeout: ESPERA_RELOAD });

await passo('o aviso diz quantos fechamentos esperam conferência', async () => {
  // `.main .sec`: fora dela há a faixa de cobrança do 2FA, que também é .alerta.
  const txt = await page.textContent('.main .sec .alerta');
  if (!txt.includes('1 fechamento(s)')) throw new Error(txt);
});

await passo('o card mostra o valor que o financeiro montou', async () => {
  const v = num(await page.textContent('.card-valor-v'));
  if (Math.abs(v - TOTAL_ESPERADO) > 0.01) throw new Error(`card=${v} esperado=${TOTAL_ESPERADO}`);
});

await passo('abrir o fechamento lista as duas rotas', async () => {
  await page.locator('.cards .card').first().click();
  await page.waitForSelector('.tabela-rotas tbody tr', { timeout: 10000 });
  const n = await page.$$eval('.tabela-rotas tbody tr', e => e.length);
  if (n !== 2) throw new Error('rotas: ' + n);
});

await passo('contestação vazia é recusada antes de chamar a API', async () => {
  await page.locator('button', { hasText: 'Tenho uma divergência' }).click();
  await page.waitForSelector('.tabela-ajuste', { timeout: 5000 });
  await page.locator('.modal button', { hasText: 'Enviar contestação' }).click();
  const erro = await page.textContent('.modal .alerta.erro');
  if (!erro.includes('ao menos um valor')) throw new Error(erro);
});

await passo('valor ajustado sem motivo também é recusado', async () => {
  await page.locator('.tabela-ajuste .aj-valor').first().fill('600');
  await page.locator('.modal button', { hasText: 'Enviar contestação' }).click();
  const erro = await page.textContent('.modal .alerta.erro');
  if (!erro.includes('observação')) throw new Error(erro);
});

await passo('com valor e motivo a contestação sobe e grava o ajuste', async () => {
  await page.locator('.tabela-ajuste .aj-obs').first().fill('O frete combinado era 600.');
  await page.locator('.modal button', { hasText: 'Enviar contestação' }).click();
  await page.waitForFunction(
    () => document.querySelector('.toast')?.textContent.includes('Contestação enviada'),
    { timeout: 10000 });

  const linha = consultar(
    `SELECT a.campo, a.valor_original, a.valor_ajustado, a.status, f.status
       FROM fechamento_ajustes a JOIN fechamentos f ON f.id = a.id_fechamento
      WHERE a.id_fechamento = '${idFechamento}'`).split('|');
  if (linha[0] !== 'frete') throw new Error('campo: ' + linha[0]);
  if (Math.abs(Number(linha[1]) - 499.20) > 0.01) throw new Error('valor original: ' + linha[1]);
  if (Math.abs(Number(linha[2]) - 600) > 0.01) throw new Error('valor ajustado: ' + linha[2]);
  if (linha[3] !== 'aberto') throw new Error('status do ajuste: ' + linha[3]);
  if (linha[4] !== 'contestado') throw new Error('status do fechamento: ' + linha[4]);
});

// ── O financeiro responde e paga ───────────────────────────────────────────
secao('Financeiro — responder, aprovar e pagar');
await page.evaluate(() => localStorage.clear());
await entrar(page, ADMIN.email, ADMIN.senha);
await page.goto(BASE + '/financeiro?operacao=last&status=contestado', { waitUntil: 'networkidle' });
await page.waitForSelector('.cards .card', { timeout: ESPERA_RELOAD });

await passo('o card avisa que há ajuste para responder', async () => {
  const txt = await page.textContent('.cards .card');
  if (!txt.includes('1 ajuste(s) para responder')) throw new Error(txt);
});

await passo('recusar o ajuste exige o motivo', async () => {
  await page.locator('.cards .card').first().click();
  await page.waitForSelector('.ajuste-linha', { timeout: 10000 });
  await page.locator('.ajuste-linha button', { hasText: 'Recusar' }).click();
  await page.waitForSelector('#rep-motivo', { timeout: 5000 });
  await page.fill('#rep-motivo', 'não');
  await page.locator('.modal button', { hasText: 'Recusar' }).last().click();
  const dica = await page.textContent('.modal .dica.erro');
  if (!dica.includes('precisa saber')) throw new Error(dica);
});

await passo('com o motivo escrito, a recusa grava a resposta', async () => {
  await page.fill('#rep-motivo', 'O valor da planilha da operação é 499,20.');
  await page.locator('.modal button', { hasText: 'Recusar' }).last().click();
  await page.waitForFunction(
    () => document.querySelector('.toast')?.textContent.includes('recusado'), { timeout: 10000 });
  const linha = consultar(
    `SELECT status, resposta FROM fechamento_ajustes WHERE id_fechamento = '${idFechamento}'`).split('|');
  if (linha[0] !== 'recusado') throw new Error('status: ' + linha[0]);
  if (!linha[1].includes('499,20')) throw new Error('resposta: ' + linha[1]);
});

await passo('aprovar e depois marcar como pago', async () => {
  await page.locator('.modal-acoes button', { hasText: 'Aprovar' }).click();
  await page.waitForFunction(
    () => document.querySelector('.toast')?.textContent.includes('aprovado'), { timeout: 10000 });
  if (consultar(`SELECT status FROM fechamentos WHERE id = '${idFechamento}'`) !== 'aprovado') {
    throw new Error('não ficou aprovado');
  }

  await page.goto(BASE + '/financeiro?operacao=last&status=aprovado', { waitUntil: 'networkidle' });
  await page.waitForSelector('.cards .card', { timeout: ESPERA_RELOAD });
  await page.locator('.cards .card').first().click();
  await page.locator('.modal-acoes button', { hasText: 'Marcar como pago' }).click();
  await page.waitForFunction(
    () => document.querySelector('.toast')?.textContent.includes('pago'), { timeout: 10000 });
  const linha = consultar(
    `SELECT status, pago_em IS NOT NULL FROM fechamentos WHERE id = '${idFechamento}'`).split('|');
  if (linha[0] !== 'pago') throw new Error('status: ' + linha[0]);
  if (linha[1] !== 't') throw new Error('pago_em não foi gravado');
});

// ── Descontos ──────────────────────────────────────────────────────────────
secao('Descontos');
await page.goto(BASE + '/financeiro?operacao=last', { waitUntil: 'networkidle' });
await page.waitForSelector('#lista-desc-admin', { timeout: ESPERA_RELOAD });

await passo('lançar um desconto grava e ele aparece na lista', async () => {
  await page.locator('button', { hasText: 'Lançar desconto' }).click();
  await page.waitForSelector('#mds-valor', { timeout: 5000 });
  await escolherPorTexto(page, '#mds-mot', 'Teste Faturamento');
  await page.selectOption('#mds-tipo', 'avaria');
  await page.fill('#mds-valor', '150,50'.replace(',', '.'));
  await page.fill('#mds-desc', 'Avaria na porta lateral do baú.');
  await page.locator('.modal button', { hasText: 'Lançar desconto' }).click();
  await page.waitForFunction(
    () => document.querySelector('.toast')?.textContent.includes('Desconto lançado'), { timeout: 10000 });

  const linha = consultar(
    `SELECT tipo, valor, status FROM descontos WHERE id_motorista = '${idMotorista}'`).split('|');
  if (linha[0] !== 'avaria') throw new Error('tipo: ' + linha[0]);
  if (Math.abs(Number(linha[1]) - 150.50) > 0.01) throw new Error('valor: ' + linha[1]);
  if (linha[2] !== 'ativo') throw new Error('status: ' + linha[2]);

  await page.waitForFunction(
    () => document.querySelector('#lista-desc-admin')?.textContent.includes('Teste Faturamento'),
    { timeout: 10000 });
});

const idDesconto = consultar(`SELECT id FROM descontos WHERE id_motorista = '${idMotorista}'`);

await passo('o motorista vê o desconto e discorda dele', async () => {
  await page.evaluate(() => localStorage.clear());
  await entrar(page, CPF_MOT, SENHA_MOT);
  await page.goto(BASE + '/faturamento', { waitUntil: 'networkidle' });
  await page.waitForFunction(
    () => document.body.textContent.includes('Avaria na porta lateral'), { timeout: ESPERA_RELOAD });

  // O total descontado tem que bater com o valor lançado.
  const total = num(await page.textContent('.fech-total-v.vermelho'));
  if (Math.abs(total - 150.50) > 0.01) throw new Error('total descontado: ' + total);

  await page.locator('button', { hasText: 'Não concordo' }).click();
  await page.waitForSelector('#mcd-texto', { timeout: 5000 });
  await page.fill('#mcd-texto', 'A avaria já existia quando peguei o veículo.');
  await page.locator('.modal button', { hasText: 'Enviar' }).click();
  await page.waitForFunction(
    () => document.querySelector('.toast')?.textContent.includes('Contestação enviada'), { timeout: 10000 });

  const st = consultar(`SELECT status FROM descontos WHERE id = '${idDesconto}'`);
  if (st !== 'contestado') throw new Error('status: ' + st);
});

await passo('o financeiro responde e cancela o desconto na mesma ação', async () => {
  await page.evaluate(() => localStorage.clear());
  await entrar(page, ADMIN.email, ADMIN.senha);
  await page.goto(BASE + '/financeiro?operacao=last', { waitUntil: 'networkidle' });
  await page.waitForFunction(
    () => document.querySelector('#lista-desc-admin')?.textContent.includes('Avaria na porta'),
    { timeout: ESPERA_RELOAD });

  await page.locator('button', { hasText: 'Responder' }).click();
  await page.waitForSelector('#mrd-texto', { timeout: 5000 });
  await page.fill('#mrd-texto', 'Confirmado com a operação: a avaria é anterior. Cancelado.');
  await page.check('#mrd-cancelar');
  await page.locator('.modal button', { hasText: 'Enviar resposta' }).click();
  await page.waitForFunction(
    () => document.querySelector('.toast')?.textContent.includes('Resposta enviada'), { timeout: 10000 });

  const linha = consultar(
    `SELECT status, resposta FROM descontos WHERE id = '${idDesconto}'`).split('|');
  if (linha[0] !== 'cancelado') throw new Error('status: ' + linha[0]);
  if (!linha[1].includes('anterior')) throw new Error('resposta: ' + linha[1]);
});

// ── Espelho de pagamento ───────────────────────────────────────────────────
secao('Espelho de pagamento');

await passo('o escritório envia o PDF e ele fica no banco', async () => {
  await page.locator('button', { hasText: 'Enviar Espelho' }).click();
  await page.waitForSelector('#esp-titulo', { timeout: 5000 });
  await escolherPorTexto(page, '#esp-mot', 'Teste Faturamento');
  // Período no calendário: o primeiro e o último dia clicáveis do mês atual.
  const dias = page.locator('.cal-periodo-grade button:not([disabled])');
  await dias.first().click();
  await dias.last().click();
  if (!(await page.inputValue('#esp-titulo')).startsWith('Espelho de ')) throw new Error('o título não seguiu o período');
  await page.fill('#esp-titulo', 'Espelho de teste');

  // Um PDF mínimo, só para o upload ter um arquivo de verdade.
  const PDF = join(tmpdir(), 'espelho-teste.pdf');
  writeFileSync(PDF, '%PDF-1.4\n1 0 obj<</Type/Catalog>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF\n');
  await page.setInputFiles('#esp-arquivo', PDF);
  await page.locator('.modal button', { hasText: 'Enviar espelho' }).click();
  await page.waitForFunction(
    () => document.querySelector('.toast')?.textContent.includes('Espelho enviado'), { timeout: 10000 });

  const t = consultar(`SELECT titulo, periodo_inicio IS NOT NULL AND periodo_fim >= periodo_inicio FROM espelhos_pagamento WHERE id_motorista = '${idMotorista}'`);
  if (t !== 'Espelho de teste|t') throw new Error('título/período no banco: ' + t);
});

await passo('o motorista vê o espelho na própria tela', async () => {
  await page.evaluate(() => localStorage.clear());
  await entrar(page, CPF_MOT, SENHA_MOT);
  await page.goto(BASE + '/faturamento', { waitUntil: 'networkidle' });
  await page.waitForFunction(
    () => document.body.textContent.includes('Espelho de teste'), { timeout: ESPERA_RELOAD });
});

await passo('o fechamento pago aparece como pago, sem botões de ação', async () => {
  await page.locator('.cards .card').first().click();
  await page.waitForSelector('.tabela-rotas tbody tr', { timeout: 10000 });
  const badge = await page.textContent('.modal .badge');
  if (badge.trim() !== 'Pago') throw new Error('badge: ' + badge);
  if (await page.$('button:has-text("Tenho uma divergência")')) {
    throw new Error('ainda oferece contestar um fechamento já pago');
  }
});

conferirErros(erros, respostasRuins, ['409 /api/fechamentos/' + idFechamento + '/importar']);
await browser.close();
encerrar();
