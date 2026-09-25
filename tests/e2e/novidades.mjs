/**
 * Aceite de rota pelo motorista, exportação para Excel, o que o motorista
 * enxerga da operação, exclusão pelo admin e o aparelho lembrado no 2FA
 * (7 dias a partir da verificação, uma entrada por conta no navegador).
 * Backend e PostgreSQL reais.
 */
import { createHmac } from 'node:crypto';

import { abrirNavegador, BASE, conferirErros, consultar, encerrar, entrar, ESPERA_RELOAD, limparMotoristasDeTeste, passo, secao, sql } from './_lib.mjs';
import { OPERADOR, prepararUsuarios } from './_seed.mjs';

const { token } = await prepararUsuarios();

async function api(caminho, opts = {}, tk = token) {
  const res = await fetch(BASE + caminho, {
    ...opts,
    headers: { 'Content-Type': 'application/json', ...(tk ? { Authorization: 'Bearer ' + tk } : {}), ...(opts.headers || {}) },
  });
  return { status: res.status, dados: await res.json().catch(() => ({})) };
}

/** Código TOTP (RFC 6238, SHA-1, 6 dígitos) a partir do segredo em base32. */
function totp(segredo) {
  const alfabeto = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  let bits = '';
  for (const c of segredo.replace(/=+$/, '').toUpperCase()) bits += alfabeto.indexOf(c).toString(2).padStart(5, '0');
  const chave = Buffer.from(bits.match(/.{8}/g).map((b) => parseInt(b, 2)));
  const contador = Buffer.alloc(8);
  contador.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 30000)));
  const h = createHmac('sha1', chave).update(contador).digest();
  const o = h[h.length - 1] & 0xf;
  return String((h.readUInt32BE(o) & 0x7fffffff) % 1_000_000).padStart(6, '0');
}

limparMotoristasDeTeste(`DELETE FROM rotas WHERE origem LIKE 'Teste %';`);

const SENHA_MOT = 'MotoristaTeste@2025';
const CPF_MOT = '52998224725';
const ops = (await api('/api/operacoes')).dados;
const opLast = ops.find((o) => o.nome === 'Last - Ribeirão Preto') || ops.find((o) => (o.tipo || 'last') === 'last');

const criado = await api('/api/motoristas', {
  method: 'POST',
  body: JSON.stringify({ nome: 'Teste Novidades', cpf: CPF_MOT, telefone: '16991234599', cidade_base: 'Ribeirão Preto', id_operacao: opLast.id }),
});
if (criado.status !== 201) throw new Error('não criei o motorista: ' + JSON.stringify(criado.dados));
const MOT = criado.dados.id;
await api(`/api/motoristas/${MOT}`, { method: 'PUT', body: JSON.stringify({ status: 'aprovado' }) });
await api(`/api/motoristas/${MOT}/senha`, { method: 'PATCH', body: JSON.stringify({ senha: SENHA_MOT }) });

const tokenDoMotorista = async () => {
  const r = await api('/api/auth/login', { method: 'POST', body: JSON.stringify({ email: CPF_MOT, senha: SENHA_MOT }) }, null);
  await api('/api/auth/politica/aceitar', { method: 'POST' }, r.dados.token);
  return r.dados.token;
};
const tkMot = await tokenDoMotorista();
const tkOp = (await api('/api/auth/login', { method: 'POST', body: JSON.stringify(OPERADOR) }, null)).dados.token;
await api('/api/auth/politica/aceitar', { method: 'POST' }, tkOp);

// ── Rotas: aceite e recusa ─────────────────────────────────────────────────
secao('Rotas — aceite do motorista');
const hoje = new Date().toISOString().slice(0, 10);
const novaRota = async (origem) => (await api('/api/rotas', {
  method: 'POST', body: JSON.stringify({ id_motorista: MOT, data_viagem: hoje, origem, destino: 'Teste Destino', valor_frete: 100 }),
})).dados;

const rotaA = await novaRota('Teste Aceitar');
const rotaB = await novaRota('Teste Recusar');

await passo('rota nova nasce aguardando o motorista', async () => {
  if (rotaA.aceite !== 'pendente') throw new Error('aceite = ' + rotaA.aceite);
});

await passo('o motorista recebe o aviso da rota no sino', async () => {
  const n = (await api('/api/notificacoes', {}, tkMot)).dados.notificacoes;
  if (!n.some((x) => x.tipo === 'rota_atribuida')) throw new Error(JSON.stringify(n.map((x) => x.tipo)));
});

await passo('o escritório não consegue iniciar rota sem aceite (409)', async () => {
  const r = await api(`/api/rotas/${rotaA.id}/status`, { method: 'PATCH', body: JSON.stringify({ status: 'em_transito' }) });
  if (r.status !== 409) throw new Error('status ' + r.status);
});

await passo('outro perfil não responde no lugar do motorista (403)', async () => {
  const r = await api(`/api/rotas/${rotaA.id}/resposta`, { method: 'PATCH', body: JSON.stringify({ resposta: 'aceita' }) });
  if (r.status !== 403) throw new Error('status ' + r.status);
});

await passo('recusar sem motivo é recusado (400)', async () => {
  const r = await api(`/api/rotas/${rotaB.id}/resposta`, { method: 'PATCH', body: JSON.stringify({ resposta: 'recusada' }) }, tkMot);
  if (r.status !== 400) throw new Error('status ' + r.status);
});

const { browser, page, erros, respostasRuins } = await abrirNavegador();
await entrar(page, CPF_MOT, SENHA_MOT);
await page.goto(BASE + '/rotas', { waitUntil: 'networkidle' });
await page.waitForSelector('.cards .card', { timeout: ESPERA_RELOAD });

await passo('o motorista vê "Minhas Rotas" com Aceitar e Recusar', async () => {
  const titulo = await page.textContent('.sec-header .titulo');
  if (!titulo.includes('Minhas Rotas')) throw new Error(titulo);
  const n = await page.$$eval('.cards .card .btn-aprovar', (e) => e.length);
  if (n !== 2) throw new Error('botões Aceitar: ' + n);
  if (await page.$('.sec-header .btn.primario')) throw new Error('motorista viu o "+ Nova"');
});

await passo('aceitar pela tela grava no banco', async () => {
  await page.locator('.card', { hasText: 'Teste Aceitar' }).locator('.btn-aprovar').click();
  await page.waitForFunction(() => document.querySelector('.toast')?.textContent.includes('Rota aceita'), { timeout: 10000 });
  const a = consultar(`SELECT aceite FROM rotas WHERE id = '${rotaA.id}'`);
  if (a !== 'aceita') throw new Error('aceite = ' + a);
});

await passo('recusar pela tela pede o motivo e grava', async () => {
  await page.locator('.card', { hasText: 'Teste Recusar' }).locator('.btn.vermelho').click();
  await page.waitForSelector('#rep-motivo', { timeout: 5000 });
  await page.fill('#rep-motivo', 'Veículo em manutenção nesse dia');
  await page.locator('.modal button', { hasText: 'Recusar rota' }).click();
  await page.waitForFunction(() => document.querySelector('.toast')?.textContent.includes('recusada'), { timeout: 10000 });
  const [aceite, motivo] = consultar(`SELECT aceite, motivo_recusa FROM rotas WHERE id = '${rotaB.id}'`).split('|');
  if (aceite !== 'recusada' || !motivo.includes('manutenção')) throw new Error(aceite + ' / ' + motivo);
});

await passo('rota aceita pode ser iniciada pelo escritório', async () => {
  const r = await api(`/api/rotas/${rotaA.id}/status`, { method: 'PATCH', body: JSON.stringify({ status: 'em_transito' }) });
  if (r.status !== 200) throw new Error('status ' + r.status);
});

await passo('responder de novo uma rota já respondida é recusado (409)', async () => {
  const r = await api(`/api/rotas/${rotaA.id}/resposta`, { method: 'PATCH', body: JSON.stringify({ resposta: 'recusada', motivo: 'mudei de ideia' }) }, tkMot);
  if (r.status !== 409) throw new Error('status ' + r.status);
});

// ── O motorista só vê a operação dele ──────────────────────────────────────
secao('Motorista — só a própria operação');
await passo('GET /operacoes devolve só a operação do motorista', async () => {
  const r = (await api('/api/operacoes', {}, tkMot)).dados;
  if (!Array.isArray(r) || r.length !== 1 || r[0].id !== opLast.id) throw new Error(JSON.stringify(r.map?.((o) => o.nome)));
});

await passo('a Política de Valores abre direto na dele, sem lista', async () => {
  await page.goto(BASE + '/politica-valores', { waitUntil: 'networkidle' });
  await page.waitForSelector('.pol-capa', { timeout: ESPERA_RELOAD });
  if (await page.$('.card-clicavel')) throw new Error('mostrou a lista das outras políticas');
});

await passo('o motorista não exporta planilha (403)', async () => {
  const r = await api('/api/exportar', {}, tkMot);
  if (r.status !== 403) throw new Error('status ' + r.status);
});

// ── Exportação ─────────────────────────────────────────────────────────────
secao('Exportar para Excel');
await passo('admin: resumo primeiro e todas as abas', async () => {
  const r = (await api('/api/exportar')).dados;
  const nomes = r.abas.map((a) => a.nome);
  if (nomes[0] !== 'Resumo') throw new Error(JSON.stringify(nomes));
  for (const n of ['Motoristas', 'Rotas', 'Financeiro', 'Fechamentos', 'Descontos']) {
    if (!nomes.includes(n)) throw new Error('faltou ' + n + ': ' + JSON.stringify(nomes));
  }
});

await passo('filtro de mês: só as rotas daquele mês', async () => {
  const mes = hoje.slice(0, 7);
  const r = (await api(`/api/exportar?abas=rotas&mes=${mes}`)).dados;
  const rotas = r.abas.find((a) => a.chave === 'rotas').linhas;
  if (!rotas.some((l) => l.Origem === 'Teste Aceitar')) throw new Error('rota do mês não veio');
  if (rotas.some((l) => !String(l.Data).startsWith(mes))) throw new Error('veio rota de outro mês');
  const vazio = (await api('/api/exportar?abas=rotas&mes=2001-01')).dados.abas.find((a) => a.chave === 'rotas').linhas;
  if (vazio.length) throw new Error('mês sem rotas trouxe ' + vazio.length);
  const periodo = r.abas[0].linhas[0].Valor;
  if (!String(periodo).includes(mes.slice(0, 4))) throw new Error('período do resumo: ' + periodo);
});

await passo('operador exporta sem as abas de dinheiro', async () => {
  const nomes = (await api('/api/exportar', {}, tkOp)).dados.abas.map((a) => a.nome);
  if (nomes.includes('Financeiro') || nomes.includes('Fechamentos')) throw new Error(JSON.stringify(nomes));
  if (!nomes.includes('Rotas')) throw new Error(JSON.stringify(nomes));
});

await passo('a exportação fica na auditoria', async () => {
  const n = consultar(`SELECT COUNT(*) FROM auditoria WHERE acao = 'exportou_planilha'`);
  if (Number(n) < 1) throw new Error('sem registro');
});

// ── Exclusão só pelo admin ─────────────────────────────────────────────────
secao('Excluir feedback e ocorrência');
const fb = (await api('/api/feedbacks', { method: 'POST', body: JSON.stringify({ id_motorista: MOT, tipo: 'sugestao', mensagem: 'Teste de exclusão pelo admin', setor: 'operacao' }) })).dados;

await passo('operador não exclui feedback (403)', async () => {
  const r = await api(`/api/feedbacks/${fb.id}`, { method: 'DELETE' }, tkOp);
  if (r.status !== 403) throw new Error('status ' + r.status);
});

await passo('admin exclui feedback e registra na auditoria', async () => {
  const r = await api(`/api/feedbacks/${fb.id}`, { method: 'DELETE' });
  if (r.status !== 200) throw new Error('status ' + r.status + ' ' + JSON.stringify(r.dados));
  if (consultar(`SELECT COUNT(*) FROM feedbacks WHERE id = '${fb.id}'`) !== '0') throw new Error('continua no banco');
  if (Number(consultar(`SELECT COUNT(*) FROM auditoria WHERE acao = 'feedback_excluido'`)) < 1) throw new Error('sem auditoria');
});

await passo('admin exclui ocorrência', async () => {
  const o = (await api('/api/ocorrencias', { method: 'POST', body: JSON.stringify({ id_motorista: MOT, tipo: 'atraso', gravidade: 'baixa', data_ocorrencia: hoje, descricao: 'Teste de exclusão de ocorrência' }) })).dados;
  const neg = await api(`/api/ocorrencias/${o.id}`, { method: 'DELETE' }, tkOp);
  if (neg.status !== 403) throw new Error('operador: ' + neg.status);
  const r = await api(`/api/ocorrencias/${o.id}`, { method: 'DELETE' });
  if (r.status !== 200) throw new Error('admin: ' + r.status);
});

// ── 2FA: aparelho lembrado por 7 dias, um por conta ────────────────────────
secao('Verificação em duas etapas — aparelho lembrado');
const { segredo } = (await api('/api/auth/2fa/iniciar', { method: 'POST' }, tkMot)).dados;
const ativou = await api('/api/auth/2fa/ativar', { method: 'POST', body: JSON.stringify({ codigo: totp(segredo) }) }, tkMot);
if (ativou.status !== 200) throw new Error('não ativei o 2FA: ' + JSON.stringify(ativou.dados));

const loginMot = (dispositivos) => api('/api/auth/login', { method: 'POST', body: JSON.stringify({ email: CPF_MOT, senha: SENHA_MOT, dispositivos }) }, null);
let tokenAparelho;

await passo('sem aparelho lembrado, o login pede o código', async () => {
  const r = (await loginMot([])).dados;
  if (r.etapa !== '2fa') throw new Error(JSON.stringify(r));
  if (r.dias_confianca !== 7) throw new Error('dias = ' + r.dias_confianca);
  const c = (await api('/api/auth/login/2fa', { method: 'POST', body: JSON.stringify({ token_parcial: r.token_parcial, codigo: totp(segredo), lembrar: true }) }, null)).dados;
  tokenAparelho = c.dispositivo?.token;
  if (!tokenAparelho) throw new Error('não devolveu o token do aparelho');
  if (c.dispositivo.dias !== 7) throw new Error('dias do aparelho = ' + c.dispositivo.dias);
});

await passo('com o aparelho lembrado, entra direto', async () => {
  const r = (await loginMot([tokenAparelho])).dados;
  if (!r.token) throw new Error(JSON.stringify(r));
});

await passo('o token de outra conta na lista não atrapalha', async () => {
  const r = (await loginMot(['token-de-outra-conta-no-mesmo-navegador-xx', tokenAparelho])).dados;
  if (!r.token) throw new Error(JSON.stringify(r));
});

await passo('usar o aparelho NÃO estica o prazo', async () => {
  const [criado, expira] = consultar(`SELECT criado_em, expira_em FROM dispositivos_confiaveis WHERE dono_id = '${MOT}'`).split('|');
  const dias = (new Date(expira) - new Date(criado)) / 86400000;
  if (Math.abs(dias - 7) > 0.01) throw new Error('prazo = ' + dias + ' dias');
});

await passo('passados 7 dias da verificação, pede o código de novo', async () => {
  sql(`UPDATE dispositivos_confiaveis SET criado_em = NOW() - interval '8 days' WHERE dono_id = '${MOT}'`);
  const r = (await loginMot([tokenAparelho])).dados;
  if (r.etapa !== '2fa') throw new Error('entrou sem código: ' + JSON.stringify(r).slice(0, 80));
});

await passo('/login/2fa sem código e sem aparelho válido não entra', async () => {
  const r = (await loginMot([])).dados;
  const s = await api('/api/auth/login/2fa', { method: 'POST', body: JSON.stringify({ token_parcial: r.token_parcial, dispositivos: [tokenAparelho] }) }, null);
  if (s.status !== 401 || s.dados.token) throw new Error('status ' + s.status);
});

// Desliga o 2FA de novo, para as outras suítes seguirem entrando sem código.
sql(`UPDATE motoristas SET totp_ativo = false, totp_segredo = NULL WHERE id = '${MOT}'`);

conferirErros(erros, respostasRuins);
await browser.close();
encerrar();
