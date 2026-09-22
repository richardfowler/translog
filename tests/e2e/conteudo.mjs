/**
 * As telas de conteúdo: Prospecção, Dúvidas, Política de Valores, Sobre a
 * Empresa e o resumo em texto dos Treinamentos.
 *
 * O que importa aqui é que o TEXTO chegue certo. Ele vem da tabela `config` em
 * texto puro e é interpretado no navegador; se o parser quebrar, o motorista
 * abre a tela e não vê a regra de pagamento que precisa ler. Por isso o teste
 * confere o conteúdo montado contra o texto que está no banco.
 */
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

limparMotoristasDeTeste();

// Um motorista do Last de Ribeirão Preto: é o CD que cai na política do
// interior de São Paulo, a única com o guia de EPIs.
const SENHA_MOT = 'MotoristaTeste@2025';
const CPF_MOT = '52998224725';

const ops = (await api('/api/operacoes')).dados;
const opRibeirao = ops.find(o => o.nome === 'Last - Ribeirão Preto') || ops.find(o => (o.tipo || 'last') === 'last');
if (!opRibeirao) throw new Error('nenhuma operação Last no banco');

const criado = await api('/api/motoristas', {
  method: 'POST',
  body: JSON.stringify({
    nome: 'Teste Conteudo', cpf: CPF_MOT, telefone: '16991234571',
    cidade_base: 'Ribeirão Preto', id_operacao: opRibeirao.id,
  }),
});
if (criado.status !== 201) throw new Error('não criei o motorista: ' + JSON.stringify(criado.dados));
await api(`/api/motoristas/${criado.dados.id}`, { method: 'PUT', body: JSON.stringify({ status: 'aprovado' }) });
await api(`/api/motoristas/${criado.dados.id}/senha`, { method: 'PATCH', body: JSON.stringify({ senha: SENHA_MOT }) });

const { browser, page, erros, respostasRuins } = await abrirNavegador();

// ── Prospecção ─────────────────────────────────────────────────────────────
secao('Prospecção');
await entrar(page, ADMIN.email, ADMIN.senha);
await page.goto(BASE + '/prospeccao', { waitUntil: 'networkidle' });
await page.waitForSelector('#prospeccao-stats', { timeout: ESPERA_RELOAD });

await passo('mostra os quatro indicadores sem inventar número', async () => {
  const rotulos = await page.$$eval('#prospeccao-stats .stat-l', e => e.map(x => x.textContent.trim()));
  const esperado = ['Leads no mês', 'Em contato', 'Em análise', 'Taxa de conversão'];
  if (JSON.stringify(rotulos) !== JSON.stringify(esperado)) throw new Error(JSON.stringify(rotulos));
  const valores = await page.$$eval('#prospeccao-stats .stat-v', e => e.map(x => x.textContent.trim()));
  if (valores.some(v => v !== '—')) throw new Error('indicador com número: ' + JSON.stringify(valores));
});

await passo('o espaço do BI e os quatro itens previstos aparecem', async () => {
  if (!(await page.$('.bi-reservado'))) throw new Error('sem o espaço reservado do BI');
  const n = await page.$$eval('.prospec-item', e => e.length);
  if (n !== 4) throw new Error('itens previstos: ' + n);
});

// Dúvidas, Política de Valores e Sobre a Empresa são telas do motorista — no
// original elas só apareciam no menu dele, e a navegação por URL respeita isso.
await page.evaluate(() => localStorage.clear());
await entrar(page, CPF_MOT, SENHA_MOT);

// ── Dúvidas ────────────────────────────────────────────────────────────────
secao('Dúvidas Frequentes');
await page.goto(BASE + '/duvidas', { waitUntil: 'networkidle' });
await page.waitForSelector('.faq-item', { timeout: ESPERA_RELOAD });

await passo('as 15 perguntas dos 5 blocos estão na tela', async () => {
  const blocos = await page.$$eval('.faq-lista', e => e.length);
  if (blocos !== 5) throw new Error('blocos: ' + blocos);
  const itens = await page.$$eval('.faq-item', e => e.length);
  if (itens !== 15) throw new Error('perguntas: ' + itens);
});

await passo('as regras de pagamento estão escritas como no original', async () => {
  const txt = await page.textContent('.sec');
  for (const trecho of ['5 do mês seguinte', '20 do mês seguinte', '80%', '3%', 'SEST/SENAT']) {
    if (!txt.includes(trecho)) throw new Error('faltou: ' + trecho);
  }
});

await passo('dúvida curta demais é recusada antes de chamar a API', async () => {
  await page.fill('#faq-duvida', 'oi');
  await page.locator('button', { hasText: 'Enviar como Feedback' }).click();
  // A faixa do 2FA também é .alerta.aviso, fora da tela; a validação fica dentro.
  const aviso = await page.textContent('.main .sec .alerta.aviso');
  if (!aviso.includes('Digite sua dúvida')) throw new Error(aviso);
});

await passo('dúvida enviada vira feedback com o prefixo ❓ DÚVIDA', async () => {
  const texto = 'Teste automatizado: como funciona o adiantamento?';
  await page.fill('#faq-duvida', texto);
  await page.locator('button', { hasText: 'Enviar como Feedback' }).click();
  await page.waitForSelector('.alerta.ok', { timeout: 10000 });

  const gravado = consultar(
    `SELECT mensagem, tipo FROM feedbacks WHERE mensagem LIKE '%${texto}%' ORDER BY criado_em DESC LIMIT 1`
  ).split('|');
  if (!gravado[0].startsWith('❓ DÚVIDA: ')) throw new Error('sem o prefixo: ' + gravado[0]);
  if (gravado[1] !== 'sugestao') throw new Error('tipo: ' + gravado[1]);
});

// ── Política de Valores ────────────────────────────────────────────────────
secao('Política de Valores');
await page.goto(BASE + '/politica-valores', { waitUntil: 'networkidle' });
await page.waitForSelector('.cards .card', { timeout: ESPERA_RELOAD });

await passo('a política do CD do motorista vem destacada e fora da lista', async () => {
  await page.waitForSelector('.badge.aprovado', { timeout: 10000 });
  const destaque = await page.textContent('.card:has(.badge.aprovado) .card-nome');
  if (!destaque.includes('Interior de São Paulo')) throw new Error('destaque: ' + destaque);
  // A destacada não se repete na lista de baixo.
  const nomes = await page.$$eval('.cards .card .card-nome', e => e.map(x => x.textContent.trim()));
  if (nomes.some(n => n.includes('Interior de São Paulo'))) throw new Error('repetiu na lista');
  if (nomes.length !== 5) throw new Error('demais políticas: ' + nomes.length);
});

await passo('abrir a do interior de SP traz a tabela da operação, não número fixo', async () => {
  await page.locator('.card', { hasText: 'Interior de São Paulo' }).first().click();
  await page.waitForSelector('.pol-capa', { timeout: 10000 });

  // Os valores vêm da operação cadastrada — os mesmos que o financeiro usa.
  const daApi = (await api('/api/operacoes')).dados
    .filter(o => ['Last - São Carlos', 'Last - Franca', 'Last - Ribeirão Preto', 'Last - Cravinhos'].includes(o.nome))
    .flatMap(o => o.valores || []);
  const naTela = await page.$$eval('.tabela-frete tbody tr td:first-child', e => e.map(x => x.textContent.trim()));
  for (const v of daApi) {
    if (!naTela.includes(v.perfil_veiculo)) throw new Error(`perfil ${v.perfil_veiculo} não apareceu`);
  }
});

await passo('a política do interior de SP é a única com o guia de EPIs', async () => {
  const txt = await page.textContent('.sec');
  if (!txt.includes('EPIs obrigatórios')) throw new Error('faltou o guia de EPIs');
  if (!txt.includes('90%')) throw new Error('faltou a meta de visitação');
  if (!txt.includes('não faz pagamento sem vínculo na ANTT')) throw new Error('faltou o aviso da ANTT');
});

await passo('voltar devolve à lista', async () => {
  await page.locator('button', { hasText: 'Voltar' }).click();
  await page.waitForSelector('.cards .card', { timeout: 5000 });
  if (await page.$('.pol-capa')) throw new Error('continuou no detalhe');
});

await passo('a do First não oferece diária e abre a tabela de frete', async () => {
  await page.locator('.card', { hasText: 'First · Coletas' }).click();
  await page.waitForSelector('.pol-conta', { timeout: 10000 });
  const txt = await page.textContent('.sec');
  if (txt.includes('Ganho fixo mensal')) throw new Error('ofereceu fixo mensal no First');
  if (!txt.includes('faixa de KM rodado')) throw new Error('não explicou a faixa de KM');

  await page.locator('button', { hasText: 'Tabela · demais regiões' }).click();
  await page.waitForSelector('.modal .tabela-frete tbody tr', { timeout: 10000 });
  const linhas = await page.$$eval('.modal .tabela-frete tbody tr', e => e.length);
  if (linhas === 0) throw new Error('tabela de frete vazia');
  await page.click('.modal .btn-x');
});

// ── Sobre a Empresa ────────────────────────────────────────────────────────
secao('Sobre a Empresa');
await page.goto(BASE + '/sobre-empresa', { waitUntil: 'networkidle' });
await page.waitForSelector('.empresa-selos', { timeout: ESPERA_RELOAD });

await passo('propósito, missão e visão vêm do texto do banco', async () => {
  await page.waitForSelector('.card-destaque', { timeout: 10000 });
  const doBanco = consultar("SELECT valor FROM config WHERE chave = 'sobre_empresa'");
  const cartoes = await page.$$eval('.card-destaque', e =>
    e.map(x => ({
      titulo: x.querySelector('.card-destaque-titulo').textContent.trim(),
      txt: x.querySelector('.card-destaque-txt').textContent.trim(),
    }))
  );
  if (cartoes.length !== 3) throw new Error('cartões: ' + cartoes.length);
  for (const c of cartoes) {
    if (!c.txt) throw new Error(`${c.titulo} veio vazio`);
    // O texto tem que estar no que veio do banco, e não escrito na tela.
    if (!doBanco.replace(/\s+/g, ' ').includes(c.txt.replace(/\s+/g, ' '))) {
      throw new Error(`${c.titulo} não confere com o banco: ${c.txt}`);
    }
  }
});

await passo('a linha do tempo virou as cenas do carrossel', async () => {
  const cenas = await page.$$eval('.slide-story-cena', e => e.length);
  // "Quem somos" + um marco por bloco da história.
  if (cenas < 4) throw new Error('cenas: ' + cenas);
  const primeira = await page.textContent('.slide-story-cena.ativa .slide-story-titulo');
  if (primeira.trim() !== 'imediato nexway') throw new Error('primeira cena: ' + primeira);
});

await passo('os valores viram cartões com ícone', async () => {
  const n = await page.$$eval('.valor-card', e => e.length);
  if (n === 0) throw new Error('nenhum valor listado');
  const semIcone = await page.$$eval('.valor-card', e => e.filter(x => !x.querySelector('svg')).length);
  if (semIcone) throw new Error(`${semIcone} valores sem ícone`);
});

await passo('o prêmio do Mercado Livre e a galeria estão na tela', async () => {
  const txt = await page.textContent('.premio-bloco');
  if (!txt.includes('First Mile')) throw new Error('faltou a categoria do prêmio');
  if (!txt.includes('Beto Zampini')) throw new Error('faltou a citação do CEO');
  const fotos = await page.$$eval('.empresa-galeria-item', e => e.length);
  if (fotos !== 5) throw new Error('fotos da galeria: ' + fotos);
});

await passo('clicar numa foto abre a ampliação', async () => {
  await page.locator('.empresa-galeria-item').first().click();
  await page.waitForSelector('.lightbox-overlay img, .modal img', { timeout: 5000 });
});

// ── Treinamentos: o resumo em texto ────────────────────────────────────────
secao('Treinamentos — resumo em texto');
await page.goto(BASE + '/treinamentos', { waitUntil: 'networkidle' });
await page.waitForSelector('.grid-modulos', { timeout: ESPERA_RELOAD });

await passo('o carrossel dos módulos aparece antes do grid', async () => {
  const cenas = await page.$$eval('#story-treinamentos .slide-story-cena', e => e.length);
  if (cenas !== 5) throw new Error('cenas: ' + cenas);
});

await passo('o resumo em texto vem do banco, em blocos de linha do tempo', async () => {
  await page.waitForSelector('.timeline-item', { timeout: 10000 });
  const doBanco = consultar("SELECT valor FROM config WHERE chave = 'treinamentos'");
  const titulos = await page.$$eval('.timeline-title', e => e.map(x => x.textContent.trim()));
  if (!titulos.length) throw new Error('nenhum bloco montado');
  for (const t of titulos) {
    if (!doBanco.includes(t)) throw new Error(`bloco "${t}" não está no texto do banco`);
  }
});

conferirErros(erros, respostasRuins);
await browser.close();
encerrar();
