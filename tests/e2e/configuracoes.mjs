/**
 * Configurações — escritório e motorista.
 */
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { abrirNavegador, BASE, conferirErros, encerrar, entrar, ESPERA_RELOAD, passo, secao } from './_lib.mjs';
import { ADMIN, OPERADOR, prepararUsuarios } from './_seed.mjs';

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
  DELETE FROM usuarios WHERE email = 'descartavel@local.test';
  DELETE FROM documentos WHERE id_motorista IN (SELECT id FROM motoristas WHERE nome LIKE 'Teste %');
  DELETE FROM veiculos WHERE placa = 'CFG1A23';
  DELETE FROM motoristas WHERE nome LIKE 'Teste %';
`);

const SENHA_MOT = 'MotoristaTeste@2025';
const r = await api('/api/motoristas', {
  method: 'POST',
  body: JSON.stringify({ nome: 'Teste Config', cpf: '52998224725', telefone: '16991234567', cidade_base: 'Ribeirão Preto' }),
});
if (r.status !== 201) throw new Error('não criei o motorista: ' + JSON.stringify(r.dados));
await api(`/api/motoristas/${r.dados.id}`, { method: 'PUT', body: JSON.stringify({ status: 'aprovado' }) });
await api(`/api/motoristas/${r.dados.id}/senha`, { method: 'PATCH', body: JSON.stringify({ senha: SENHA_MOT }) });

const { browser, page, erros, respostasRuins } = await abrirNavegador();

// ── Escritório (admin) ─────────────────────────────────────────────────────
secao('Configurações — admin');
await entrar(page, ADMIN.email, ADMIN.senha);
await page.goto(BASE + '/configuracoes', { waitUntil: 'networkidle' });
await page.waitForSelector('#cfg-inst', { timeout: ESPERA_RELOAD });

await passo('todos os blocos do admin aparecem', async () => {
  const titulos = await page.$$eval('.bloco-titulo', e => e.map(x => x.textContent.trim()));
  for (const esperado of ['📱 WhatsApp (Z-API)', '🔐 Segurança da minha conta',
                          '💻 Computadores lembrados', '🛡️ Segurança do sistema',
                          '👥 Cadastrar Usuário', '👤 Usuários do Sistema']) {
    if (!titulos.includes(esperado)) throw new Error('faltou "' + esperado + '" em ' + JSON.stringify(titulos));
  }
});

await passo('o campo de token da Z-API NÃO vem preenchido com a máscara', async () => {
  // Reenviar a máscara gravaria a máscara como token.
  const v = await page.$eval('#cfg-tok', e => e.value);
  if (v !== '') throw new Error('token veio preenchido: ' + v);
});

await passo('painel de segurança mostra as etiquetas de criptografia e 2FA', async () => {
  await page.waitForSelector('.lista-auditoria', { timeout: 10000 });
  const tags = await page.$$eval('.card-meta .tag', e => e.map(x => x.textContent));
  if (!tags.some(t => t.includes('Senhas em'))) throw new Error(JSON.stringify(tags));
  if (!tags.some(t => t.includes('usuários com 2FA'))) throw new Error(JSON.stringify(tags));
});

await passo('auditoria lista ações com nome legível', async () => {
  const linhas = await page.$$eval('.linha-auditoria', e => e.map(x => x.textContent));
  if (!linhas.length) throw new Error('auditoria vazia');
  if (!linhas.some(l => l.includes('entrou no sistema'))) throw new Error(linhas[0]);
});

// Há vários `.btn.primario.sm` na tela (o Salvar da Z-API vem antes);
// mirar pelo texto evita clicar no botão errado.
const botaoCriarUsuario = () =>
  page.locator('button', { hasText: 'Criar usuário' }).first();

await passo('gerar senha preenche o campo com o padrão Palavra@1234', async () => {
  await page.click('#nu-senha ~ .btn-eye');
  const v = await page.$eval('#nu-senha', e => e.value);
  if (!/^\p{Lu}\p{L}*@\d{4}$/u.test(v)) throw new Error('senha = ' + v);
});

await passo('setor aparece só quando a função é Colaborador', async () => {
  if (await page.$('#nu-setor')) throw new Error('setor visível com Operador');
  await page.selectOption('#nu-perfil', 'colaborador');
  await page.waitForSelector('#nu-setor', { timeout: 3000 });
  await page.selectOption('#nu-perfil', 'operador');
  await page.waitForFunction(() => !document.querySelector('#nu-setor'), { timeout: 3000 });
});

await passo('senha curta é recusada antes de chamar a API', async () => {
  await page.fill('#nu-nome', 'Descartavel Teste');
  await page.fill('#nu-email', 'descartavel@local.test');
  await page.fill('#nu-senha', '123');
  await botaoCriarUsuario().click();
  await page.waitForSelector('.bloco .alerta.erro', { timeout: 5000 });
  const t = await page.textContent('.bloco .alerta.erro');
  if (!t.includes('mínimo 8 caracteres')) throw new Error(t);
});

await passo('cria o usuário e mostra os dados de acesso', async () => {
  await page.click('#nu-senha ~ .btn-eye');
  await botaoCriarUsuario().click();
  await page.waitForSelector('.texto-multilinha', { timeout: 10000 });
  const t = await page.textContent('.texto-multilinha');
  if (!t.includes('descartavel@local.test')) throw new Error(t);
});

await passo('o usuário criado aparece na lista', async () => {
  await page.fill('#busca-usuarios', 'Descartavel');
  await page.waitForFunction(
    () => [...document.querySelectorAll('.card-nome')].some(e => e.textContent.includes('Descartavel')),
    { timeout: 10000 }
  );
});

await passo('clicar no usuário abre a edição', async () => {
  await page.click('.cards .card.card-clicavel');
  await page.waitForSelector('#eu-perfil', { timeout: 5000 });
  const t = (await page.textContent('.modal-h h3')).replace(/\s+/g, ' ').trim();
  if (!t.includes('Descartavel')) throw new Error('título = ' + t);
});

await passo('desativar a conta grava', async () => {
  await page.uncheck('.modal .login-lembrar input');
  await page.click('.modal-acoes .btn.primario');
  await page.waitForFunction(
    () => [...document.querySelectorAll('.cards .card .tag')].some(t => t.textContent.includes('Conta desativada')),
    { timeout: 10000 }
  );
});

await passo('excluir pede confirmação e remove', async () => {
  await page.click('.cards .card.card-clicavel');
  await page.waitForSelector('#eu-perfil', { timeout: 5000 });
  await page.click('.modal-acoes .btn.vermelho');
  await page.waitForSelector('.modal-confirma-titulo', { timeout: 5000 });
  const t = await page.textContent('.modal-confirma-titulo');
  if (!t.includes('Excluir')) throw new Error(t);
  // Com o modal de edição AINDA aberto por baixo, `.modal .btn.vermelho`
  // casaria também com o "🗑 Excluir" dele, que está coberto. Mirar só o
  // modal de confirmação.
  await page.click('.modal:has(.modal-confirma-titulo) .btn.vermelho');
  await page.waitForFunction(
    () => ![...document.querySelectorAll('.card-nome')].some(e => e.textContent.includes('Descartavel')),
    { timeout: 10000 }
  );
});

// ── Operador: blocos de admin somem ────────────────────────────────────────
secao('Configurações — operador');
await page.evaluate(() => localStorage.clear());
await entrar(page, OPERADOR.email, OPERADOR.senha);
await page.goto(BASE + '/configuracoes', { waitUntil: 'networkidle' });
await page.waitForSelector('.bloco-titulo', { timeout: ESPERA_RELOAD });

await passo('operador vê só os blocos da própria conta', async () => {
  const titulos = await page.$$eval('.bloco-titulo', e => e.map(x => x.textContent.trim()));
  const proibidos = ['📱 WhatsApp (Z-API)', '🛡️ Segurança do sistema', '👥 Cadastrar Usuário', '👤 Usuários do Sistema'];
  const vazou = proibidos.filter(p => titulos.includes(p));
  if (vazou.length) throw new Error('operador viu: ' + JSON.stringify(vazou));
  if (!titulos.includes('🔐 Segurança da minha conta')) throw new Error(JSON.stringify(titulos));
});

await passo('bloco de 2FA carrega (não fica preso em "Carregando…")', async () => {
  await page.waitForSelector('.bloco .btn.primario.sm, .bloco .alerta.ok', { timeout: 10000 });
  const txt = await page.textContent('.sec');
  if (!txt.includes('Ativar verificação em duas etapas') && !txt.includes('duas etapas')) {
    throw new Error('bloco 2FA não renderizou');
  }
});

// ── Motorista ──────────────────────────────────────────────────────────────
secao('Configurações — motorista');
await page.evaluate(() => localStorage.clear());
await entrar(page, '52998224725', SENHA_MOT);
await page.goto(BASE + '/configuracoes', { waitUntil: 'networkidle' });
await page.waitForSelector('#cf-cep', { timeout: ESPERA_RELOAD });

await passo('bloco de 2FA do motorista carrega — era o bug dos ids duplicados', async () => {
  // No app.js, preencher só o primeiro elemento deixava a tela do motorista
  // travada em "Carregando…". Agora é um componente só.
  const txt = await page.textContent('.sec');
  if (txt.includes('Carregando…')) throw new Error('ficou preso em Carregando…');
  if (!txt.includes('duas etapas')) throw new Error('bloco 2FA ausente');
});

await passo('dados do motorista vêm preenchidos', async () => {
  await page.waitForFunction(
    () => document.querySelector('#cf-cidade')?.value === 'Ribeirão Preto', { timeout: 10000 });
});

await passo('explicação do pagamento muda com a opção', async () => {
  const quinzenal = await page.textContent('.explicacao-pagamento');
  if (!quinzenal.includes('5 ou 20')) throw new Error(quinzenal);
  await page.selectOption('#cf-pref-pgto', 'semanal');
  await page.waitForFunction(
    () => document.querySelector('.explicacao-pagamento')?.textContent.includes('80%'),
    { timeout: 5000 }
  );
});

await passo('campos de esporádico só aparecem com a caixa marcada', async () => {
  if (await page.$('#cf-dias-esp')) throw new Error('campos visíveis sem marcar');
  await page.check('#cf-esporadico');
  await page.waitForSelector('#cf-dias-esp', { timeout: 3000 });
  await page.fill('#cf-dias-esp', 'sábados e domingos');
});

await passo('CNH sem validade é recusada antes de chamar a API', async () => {
  await page.fill('#cf-cnh', '10000000091');
  await page.click('.sec > .btn.primario');
  await page.waitForSelector('.sec > .alerta.erro', { timeout: 5000 });
  const t = await page.textContent('.sec > .alerta.erro');
  if (!t.includes('validade da CNH')) throw new Error(t);
});

await passo('salva os dados e grava no banco', async () => {
  await page.fill('#cf-cnh', '');
  await page.fill('#cf-cidade', 'Uberlândia');
  await page.click('.sec > .btn.primario');
  await page.waitForSelector('.sec > .alerta.ok', { timeout: 10000 });

  // A listagem do escritório não devolve preferencia_pagamento (só a ficha do
  // próprio motorista traz), então a conferência é feita no banco.
  const linha = execFileSync('psql', [
    readFileSync(new URL('../../.env', import.meta.url), 'utf8').match(/^DATABASE_URL=(.*)$/m)[1].trim(),
    '-tAF', '|', '-c',
    "SELECT cidade_base, preferencia_pagamento, tipo_motorista, dias_esporadico FROM motoristas WHERE nome = 'Teste Config'",
  ]).toString().trim().split('|');
  const [cidade, pref, tipo, dias] = linha;
  if (cidade !== 'Uberlândia') throw new Error('cidade = ' + cidade);
  if (pref !== 'semanal') throw new Error('pref = ' + pref);
  if (tipo !== 'esporadico') throw new Error('tipo = ' + tipo);
  if (dias !== 'sábados e domingos') throw new Error('dias = ' + dias);
});

await passo('adiciona um veículo e ele aparece na lista', async () => {
  await page.fill('#cf-placa', 'cfg1a23');
  await page.fill('#cf-modelo', 'Ducato Teste');
  await page.selectOption('#cf-tipo-veiculo', 'van');
  await page.locator('button', { hasText: 'Adicionar veículo' }).first().click();
  await page.waitForFunction(
    () => [...document.querySelectorAll('.card-nome')].some(e => e.textContent.includes('CFG1A23')),
    { timeout: 10000 }
  );
});

// A 400 é a senha curta recusada pelo servidor? Não — essa é barrada no
// navegador. Nenhuma resposta com erro é esperada aqui.
conferirErros(erros, respostasRuins);
await browser.close();
encerrar();
