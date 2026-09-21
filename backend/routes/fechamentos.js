// backend/routes/fechamentos.js
const router = require('express').Router();
const { one, all, run } = require('../db/index');
const { autenticar, adminOuOperador, auditar } = require('../middleware/auth');
const { exigir, pode } = require('../lib/permissoes');
const val = require('../lib/validacao');
const seg = require('../lib/seguranca');
const { podeVerCompleto } = require('../lib/acesso');
const frete = require('../lib/frete');
const notif = require('../lib/notificacoes');
const indicacoes = require('../lib/indicacoes');
const midia = require('../lib/midia');
const arquivos = require('../lib/arquivos');

// Quem é o motorista, do ponto de vista do pagamento: em que operação ele
// está, se é Last ou First, e (no First) de que hub ele sai.
async function contextoDoMotorista(idMotorista) {
  return one(
    `SELECT m.id, m.nome, m.id_operacao,
            o.nome AS operacao_nome, COALESCE(o.tipo,'last') AS operacao_tipo,
            h.cod_hub, h.cidade_hub, h.uf AS hub_uf
       FROM motoristas m
       LEFT JOIN operacoes  o ON o.id = m.id_operacao
       LEFT JOIN hubs_first h ON h.id = m.id_hub_first
      WHERE m.id = $1`,
    [idMotorista]
  );
}


function mesAtual() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

// ══════════════════ OPERAÇÕES (Last / First / XD) ══════════════════

// GET /api/operacoes — lista operações ativas com a tabela de valores (todos autenticados)
router.get('/operacoes', autenticar, async (req, res) => {
  try {
    const somenteAtivas = !['admin', 'operador'].includes(req.user.perfil);
    const operacoes = await all(
      `SELECT * FROM operacoes ${somenteAtivas ? 'WHERE ativo = true' : ''} ORDER BY nome`
    );
    let hubs = null;
    for (const op of operacoes) {
      op.valores = await all(
        'SELECT * FROM operacao_valores WHERE id_operacao = $1 ORDER BY valor_diaria',
        [op.id]
      );
      // O First não tem diária por perfil: o frete sai da tabela por faixa de
      // KM, e a divisão dele é por hub, não por CD. Quem desenha a tela
      // precisa saber disso pela resposta, senão desenha o Last de novo.
      if (op.tipo === 'first') {
        if (hubs === null) {
          hubs = (await one('SELECT COUNT(*)::int AS n FROM hubs_first WHERE ativo = true'))?.n || 0;
        }
        op.modelo_pagamento = 'frete_km';
        op.tabelas_frete    = frete.TABELAS;
        op.km_maximo        = frete.KM_MAXIMO;
        op.total_hubs       = hubs;
      } else {
        op.modelo_pagamento = 'diaria_perfil';
      }
    }
    res.json(operacoes);
  } catch (e) {
    console.error('GET /operacoes:', e.message);
    res.status(500).json({ erro: e.message });
  }
});

// GET /api/operacoes/minha — a operação do motorista logado
router.get('/operacoes/minha', autenticar, async (req, res) => {
  try {
    if (req.user.perfil !== 'motorista') {
      return res.status(403).json({ erro: 'Apenas motoristas.' });
    }
    const mot = await one(
      `SELECT m.id_operacao, h.cod_hub, h.cidade_hub, h.uf,
              (SELECT v.tipo_veiculo FROM veiculos v
                WHERE v.id_motorista = m.id AND v.ativo = true
                ORDER BY v.criado_em LIMIT 1) AS tipo_veiculo
         FROM motoristas m LEFT JOIN hubs_first h ON h.id = m.id_hub_first
        WHERE m.id = $1`,
      [req.user.id]
    );
    if (!mot?.id_operacao) {
      return res.json(null);
    }
    const op = await one('SELECT * FROM operacoes WHERE id = $1', [mot.id_operacao]);
    if (!op) return res.json(null);
    op.valores = await all(
      'SELECT * FROM operacao_valores WHERE id_operacao = $1 ORDER BY valor_diaria',
      [op.id]
    );
    // No First o que manda não é a diária da operação e sim o hub: é ele que
    // diz qual tabela de frete vale para este motorista. A tela dele precisa
    // da tabela inteira, não de uma lista de diárias que ali não existe.
    if (op.tipo === 'first') {
      op.hub = mot.cod_hub ? { cod_hub: mot.cod_hub, cidade_hub: mot.cidade_hub, uf: mot.uf } : null;
      op.tabela_frete = frete.tabelaDoUf(mot.uf);
      op.km_maximo    = frete.KM_MAXIMO;
      op.total_hubs   = (await one('SELECT COUNT(*)::int AS n FROM hubs_first WHERE ativo = true'))?.n || 0;
      op.perfis       = await frete.perfisDisponiveis(op.tabela_frete);
      op.frete        = await frete.tabelaCompleta(op.tabela_frete);
      op.perfil_sugerido = frete.perfilDoVeiculo(mot.tipo_veiculo, op.perfis);
      op.valores = []; // no First não existe diária por perfil
    }
    res.json(op);
  } catch (e) {
    console.error('GET /operacoes/minha:', e.message);
    res.status(500).json({ erro: e.message });
  }
});

// PATCH /api/operacoes/:id — admin edita nome/regras/local/escala/horários/SLA
router.patch('/operacoes/:id', autenticar, exigir('operacoes'), async (req, res) => {
  try {
    const { id } = req.params;
    const { local, escala, horario_manha, horario_tarde, sla_minimo, regras, ativo } = req.body;
    const op = await one(
      `UPDATE operacoes SET
         local=COALESCE($1,local), escala=COALESCE($2,escala),
         horario_manha=COALESCE($3,horario_manha), horario_tarde=COALESCE($4,horario_tarde),
         sla_minimo=COALESCE($5,sla_minimo), regras=COALESCE($6,regras),
         ativo=COALESCE($7,ativo), atualizado_em=NOW()
       WHERE id=$8 RETURNING *`,
      [local, escala, horario_manha, horario_tarde, sla_minimo, regras, ativo, id]
    );
    if (!op) return res.status(404).json({ erro: 'Operação não encontrada.' });
    res.json(op);
  } catch (e) {
    console.error('PATCH /operacoes/:id:', e.message);
    res.status(500).json({ erro: e.message });
  }
});

// POST /api/operacoes/:id/valores — admin adiciona uma linha de valor (perfil de veículo)
router.post('/operacoes/:id/valores', autenticar, exigir('operacoes_valores'), async (req, res) => {
  try {
    const { id } = req.params;
    const { perfil_veiculo, valor_diaria, valor_fixo_mensal } = req.body;
    if (!perfil_veiculo || valor_diaria == null) {
      return res.status(400).json({ erro: 'Perfil do veículo e valor da diária são obrigatórios.' });
    }
    const v = await one(
      `INSERT INTO operacao_valores (id_operacao, perfil_veiculo, valor_diaria, valor_fixo_mensal)
       VALUES ($1,$2,$3,$4) RETURNING *`,
      [id, perfil_veiculo.trim(), valor_diaria, valor_fixo_mensal || null]
    );
    res.status(201).json(v);
  } catch (e) {
    console.error('POST /operacoes/:id/valores:', e.message);
    res.status(500).json({ erro: e.message });
  }
});

// PATCH /api/operacoes/valores/:valorId — admin edita uma linha de valor
router.patch('/operacoes/valores/:valorId', autenticar, exigir('operacoes_valores'), async (req, res) => {
  try {
    const { valorId } = req.params;
    const { perfil_veiculo, valor_diaria, valor_fixo_mensal } = req.body;
    const v = await one(
      `UPDATE operacao_valores SET
         perfil_veiculo=COALESCE($1,perfil_veiculo),
         valor_diaria=COALESCE($2,valor_diaria),
         valor_fixo_mensal=COALESCE($3,valor_fixo_mensal)
       WHERE id=$4 RETURNING *`,
      [perfil_veiculo, valor_diaria, valor_fixo_mensal, valorId]
    );
    if (!v) return res.status(404).json({ erro: 'Valor não encontrado.' });
    res.json(v);
  } catch (e) {
    console.error('PATCH /operacoes/valores/:valorId:', e.message);
    res.status(500).json({ erro: e.message });
  }
});

// DELETE /api/operacoes/valores/:valorId — admin remove uma linha de valor
router.delete('/operacoes/valores/:valorId', autenticar, exigir('operacoes_valores'), async (req, res) => {
  try {
    await run('DELETE FROM operacao_valores WHERE id = $1', [req.params.valorId]);
    res.json({ mensagem: 'Removido.' });
  } catch (e) {
    res.status(500).json({ erro: e.message });
  }
});
// ══════════════════ FECHAMENTOS (financeiro monta → motorista confere) ══════════════════
//
// O fluxo virou de lado. Antes o motorista montava o pedido e mandava para o
// financeiro analisar. Agora é o financeiro que monta o faturamento — em geral
// importando a planilha da operação — envia ao motorista, e o motorista CONFERE.
// Se discordar de alguma linha, devolve com o valor a ajustar e a observação.
//
//   rascunho ──(financeiro envia)──► enviado
//                                      │
//                       ┌──────────────┴──────────────┐
//              (motorista confere)            (motorista contesta)
//                       │                              │
//                   conferido                     contestado
//                       │                              │
//                       │                     em_analise (financeiro responde)
//                       └──────────────┬───────────────┘
//                                  aprovado ──► pago

// O CPF do motorista vive cifrado; aqui ele é decifrado e mascarado conforme o
// perfil de quem consulta, igual ao resto do sistema.
function comCpf(f, user) {
  const cpf = f.motorista_cpf_enc ? seg.decifrar(f.motorista_cpf_enc) : f.motorista_cpf;
  const completo = podeVerCompleto(user, f.id_motorista);
  const { motorista_cpf_enc, ...resto } = f;
  return { ...resto, motorista_cpf: completo ? cpf : seg.mascararCpf(cpf) };
}

// Leitura de dinheiro do motorista. O próprio motorista sempre vê o que é dele;
// entre os perfis internos, só quem tem a permissão. Esconder o botão no menu
// não bastaria — sem isto, o operador ainda conseguiria consultar pela URL.
function exigirLeituraDinheiro(req, res, next) {
  if (req.user?.perfil === 'motorista') return next();
  return exigir('fechamentos')(req, res, next);
}

// As colunas de data vêm com ::text de propósito: sem isso o driver devolve
// um objeto Date do JS e a tela mostrava "Tue Sep 01" no lugar de 01/09/2026.
const COLUNAS_FECH = `id, id_motorista, mes_ref, quinzena, status, origem, modelo,
                      valor_total::float, valor_ajustado::float,
                      obs_admin, obs_motorista,
                      enviado_em::text, analisado_em::text, conferido_em::text,
                      contestado_em::text, pago_em::text,
                      periodo_inicio::text, periodo_fim::text,
                      criado_em::text, atualizado_em::text`;

const STATUS_VISIVEIS_MOTORISTA = ['enviado', 'contestado', 'em_analise', 'conferido', 'aprovado', 'pago', 'reprovado'];

// Recalcula o total somando o que o financeiro lançou em cada rota.
async function recalcularTotal(idFechamento) {
  await run(
    `UPDATE fechamentos SET valor_total = COALESCE((
        SELECT SUM(COALESCE(valor_total, valor_frete + valor_pedagio + valor_dom_feriado + valor_deslocamento + valor_ajudante))
          FROM fechamento_itens WHERE id_fechamento = $1), 0),
      atualizado_em = NOW()
     WHERE id = $1`,
    [idFechamento]
  );
}

// O valor de uma linha de rota. Se o financeiro informou o total fechado, é ele
// que vale; senão soma as partes. Nunca inventa: o que não veio entra como zero.
function totalDaLinha(l) {
  if (l.valor_total != null && l.valor_total !== '') return Number(l.valor_total);
  return ['valor_frete', 'valor_pedagio', 'valor_dom_feriado', 'valor_deslocamento', 'valor_ajudante']
    .reduce((s, c) => s + (Number(l[c]) || 0), 0);
}

// Quinzena no formato que a operação usa: 202609Q1 (dias 01–15) / 202609Q2 (16–31).
function quinzenaDe(dataIso) {
  const [ano, mes, dia] = String(dataIso).slice(0, 10).split('-');
  return `${ano}${mes}${Number(dia) <= 15 ? 'Q1' : 'Q2'}`;
}

// ── GET /api/fechamentos ────────────────────────────────
// Motorista vê os dele (menos os rascunhos que o financeiro ainda está montando);
// a equipe vê todos, com filtro por operação, status, quinzena e motorista.
router.get('/fechamentos', autenticar, exigirLeituraDinheiro, async (req, res) => {
  try {
    const { status, mes, quinzena, id_motorista, operacao } = req.query;
    const params = [];
    const conds = [];

    if (req.user.perfil === 'motorista') {
      params.push(req.user.id);
      conds.push(`f.id_motorista = $${params.length}`);
      // Rascunho é faturamento que o financeiro ainda está montando. Mostrar
      // isso ao motorista seria avisá-lo de um valor que ainda vai mudar.
      params.push(STATUS_VISIVEIS_MOTORISTA);
      conds.push(`f.status = ANY($${params.length}::text[])`);
    } else if (id_motorista) {
      params.push(id_motorista);
      conds.push(`f.id_motorista = $${params.length}`);
    }
    if (status)   { params.push(status);   conds.push(`f.status = $${params.length}`); }
    if (mes)      { params.push(mes);      conds.push(`f.mes_ref = $${params.length}`); }
    if (quinzena) { params.push(quinzena); conds.push(`f.quinzena = $${params.length}`); }
    // Last e First se pagam por contas diferentes; o financeiro trabalha uma
    // operação de cada vez para não misturar as duas réguas.
    if (operacao === 'last' || operacao === 'first') {
      params.push(operacao);
      conds.push(`COALESCE(o.tipo,'last') = $${params.length}`);
    }

    const where = conds.length ? 'WHERE ' + conds.join(' AND ') : '';
    const lista = await all(
      `SELECT f.*, f.valor_total::float, f.valor_ajustado::float,
              f.periodo_inicio::text AS periodo_inicio, f.periodo_fim::text AS periodo_fim,
              f.enviado_em::text AS enviado_em, f.conferido_em::text AS conferido_em,
              f.contestado_em::text AS contestado_em, f.pago_em::text AS pago_em,
              m.nome AS motorista_nome, m.cpf AS motorista_cpf, m.cpf_enc AS motorista_cpf_enc,
              m.preferencia_pagamento,
              o.nome AS operacao_nome, COALESCE(o.tipo,'last') AS operacao_tipo,
              hb.cod_hub, hb.cidade_hub AS hub_cidade, hb.uf AS hub_uf,
              u.nome AS criado_por_nome,
              (SELECT COUNT(*)::int FROM fechamento_itens WHERE id_fechamento = f.id) AS total_itens,
              (SELECT COUNT(*)::int FROM fechamento_ajustes a
                WHERE a.id_fechamento = f.id AND a.status = 'aberto') AS ajustes_abertos,
              (SELECT COUNT(*)::int FROM fechamento_ajustes a WHERE a.id_fechamento = f.id) AS ajustes_total,
              (SELECT MIN(data_viagem)::text FROM fechamento_itens WHERE id_fechamento = f.id) AS primeira_viagem,
              (SELECT MAX(data_viagem)::text FROM fechamento_itens WHERE id_fechamento = f.id) AS ultima_viagem
       FROM fechamentos f
       JOIN motoristas m ON m.id = f.id_motorista
       LEFT JOIN operacoes  o  ON o.id  = m.id_operacao
       LEFT JOIN hubs_first hb ON hb.id = m.id_hub_first
       LEFT JOIN usuarios   u  ON u.id  = f.criado_por
       ${where}
       ORDER BY f.quinzena DESC NULLS LAST, f.criado_em DESC`,
      params
    );
    res.json(lista.map(f => comCpf(f, req.user)));
  } catch (e) {
    console.error('GET /fechamentos:', e.message);
    res.status(500).json({ erro: e.message });
  }
});

// ── GET /api/fechamentos/meus — a caixa de entrada do motorista ──
// Ele não monta mais nada: só acompanha o que chegou e em que pé está.
router.get('/fechamentos/meus', autenticar, async (req, res) => {
  try {
    if (req.user.perfil !== 'motorista') return res.status(403).json({ erro: 'Apenas motoristas.' });
    const lista = await all(
      `SELECT ${COLUNAS_FECH},
              (SELECT COUNT(*)::int FROM fechamento_itens i WHERE i.id_fechamento = fechamentos.id) AS qtd_itens,
              (SELECT COUNT(*)::int FROM fechamento_ajustes a
                WHERE a.id_fechamento = fechamentos.id AND a.status = 'aberto') AS ajustes_abertos
         FROM fechamentos
        WHERE id_motorista = $1 AND status = ANY($2::text[])
        ORDER BY quinzena DESC NULLS LAST, criado_em DESC LIMIT 60`,
      [req.user.id, STATUS_VISIVEIS_MOTORISTA]
    );
    res.json(lista.map(f => ({ ...f, valor_total: parseFloat(f.valor_total) })));
  } catch (e) {
    console.error('GET /fechamentos/meus:', e.message);
    res.status(500).json({ erro: e.message });
  }
});

// ── POST /api/fechamentos — financeiro abre um faturamento ──
router.post('/fechamentos', autenticar, exigir('fechamentos'), async (req, res) => {
  try {
    const { id_motorista, periodo_inicio, periodo_fim } = req.body || {};
    if (!val.validarUUID(id_motorista || '')) return res.status(400).json({ erro: 'Escolha o motorista.' });
    if (!val.validarData(periodo_inicio) || !val.validarData(periodo_fim)) {
      return res.status(400).json({ erro: 'Informe o período (início e fim).' });
    }
    if (periodo_fim < periodo_inicio) {
      return res.status(400).json({ erro: 'A data final não pode ser anterior à inicial.' });
    }
    const dias = (new Date(periodo_fim) - new Date(periodo_inicio)) / 86400000;
    if (dias > 62) return res.status(400).json({ erro: 'O período não pode passar de dois meses.' });

    const mot = await contextoDoMotorista(id_motorista);
    if (!mot) return res.status(404).json({ erro: 'Motorista não encontrado.' });

    const quinzena = quinzenaDe(periodo_inicio);
    // Dois faturamentos abertos para a mesma quinzena é quase sempre engano —
    // alguém começou, deixou pela metade e recomeçou. Melhor devolver o que já existe.
    const aberto = await one(
      `SELECT ${COLUNAS_FECH} FROM fechamentos
        WHERE id_motorista = $1 AND quinzena = $2 AND status = 'rascunho' LIMIT 1`,
      [id_motorista, quinzena]
    );
    if (aberto) {
      return res.status(400).json({
        erro: `Já existe um faturamento em rascunho para ${quinzena} deste motorista.`,
        id: aberto.id,
      });
    }

    const novo = await one(
      `INSERT INTO fechamentos
         (id_motorista, mes_ref, quinzena, periodo_inicio, periodo_fim, status, origem, modelo, criado_por)
       VALUES ($1,$2,$3,$4,$5,'rascunho','financeiro',$6,$7)
       RETURNING ${COLUNAS_FECH}`,
      [id_motorista, String(periodo_inicio).slice(0, 7), quinzena, periodo_inicio, periodo_fim,
       mot.operacao_tipo === 'first' ? 'first' : 'last', req.user.id]
    );
    novo.valor_total = parseFloat(novo.valor_total);
    novo.itens = [];
    await auditar(req, 'fechamento_criado', { alvo_tipo: 'motorista', alvo_id: id_motorista, detalhe: quinzena });
    res.status(201).json(novo);
  } catch (e) {
    console.error('POST /fechamentos:', e.message);
    res.status(500).json({ erro: e.message });
  }
});

// ── GET /api/fechamentos/:id — o detalhe, com as rotas e as contestações ──
router.get('/fechamentos/:id', autenticar, exigirLeituraDinheiro, async (req, res) => {
  try {
    if (!val.validarUUID(req.params.id)) return res.status(400).json({ erro: 'Identificador inválido.' });
    const fech = await one(
      `SELECT f.*, f.valor_total::float, f.valor_ajustado::float,
              f.periodo_inicio::text AS periodo_inicio, f.periodo_fim::text AS periodo_fim,
              f.enviado_em::text AS enviado_em, f.conferido_em::text AS conferido_em,
              f.contestado_em::text AS contestado_em, f.pago_em::text AS pago_em,
              m.nome AS motorista_nome, m.cpf AS motorista_cpf, m.cpf_enc AS motorista_cpf_enc,
              m.preferencia_pagamento,
              o.nome AS operacao_nome, COALESCE(o.tipo,'last') AS operacao_tipo,
              hb.cod_hub, hb.cidade_hub AS hub_cidade, hb.uf AS hub_uf,
              u.nome AS criado_por_nome
       FROM fechamentos f
       JOIN motoristas m ON m.id = f.id_motorista
       LEFT JOIN operacoes  o  ON o.id  = m.id_operacao
       LEFT JOIN hubs_first hb ON hb.id = m.id_hub_first
       LEFT JOIN usuarios   u  ON u.id  = f.criado_por
       WHERE f.id = $1`,
      [req.params.id]
    );
    if (!fech) return res.status(404).json({ erro: 'Fechamento não encontrado.' });
    if (req.user.perfil === 'motorista') {
      if (fech.id_motorista !== req.user.id) return res.status(403).json({ erro: 'Acesso negado.' });
      if (!STATUS_VISIVEIS_MOTORISTA.includes(fech.status)) {
        return res.status(404).json({ erro: 'Fechamento não encontrado.' });
      }
    }

    fech.itens = (await all(
      // O alias data_viagem::text tem o mesmo nome da coluna, então o ORDER BY
      // fica ambíguo — daí ordenar pela coluna qualificada.
      `SELECT i.*, i.valor_frete::float, i.valor_pedagio::float, i.valor_km::float, i.valor_parada::float,
              i.valor_dom_feriado::float, i.valor_deslocamento::float, i.valor_ajudante::float,
              i.valor_total::float, i.km::float, i.km_ida::float, i.km_total::float,
              i.data_viagem::text AS data_viagem
         FROM fechamento_itens i WHERE i.id_fechamento = $1
        ORDER BY i.data_viagem, i.num_rota`,
      [fech.id]
    )).map(i => arquivos.camposParaCliente(
      { ...i, valor_calculado: totalDaLinha(i) }, ['comprovante_pedagio'], req.user
    ));

    fech.ajustes = await all(
      `SELECT a.*, a.valor_original::float, a.valor_ajustado::float, a.criado_em::text,
              a.respondido_em::text, i.num_rota, i.data_viagem::text AS data_viagem,
              u.nome AS respondido_por_nome
         FROM fechamento_ajustes a
         JOIN fechamento_itens i ON i.id = a.id_item
         LEFT JOIN usuarios u ON u.id = a.respondido_por
        WHERE a.id_fechamento = $1 ORDER BY a.criado_em`,
      [fech.id]
    );

    // A lista vem sem o arquivo: são anexos de vários MB e ninguém precisa
    // deles só para abrir a tela. O conteúdo sai em /anexos/:anexoId.
    fech.anexos = await all(
      `SELECT id, id_ajuste, tipo, descricao, nome_arquivo, enviado_por, criado_em::text,
              LENGTH(arquivo) AS tamanho
         FROM fechamento_anexos WHERE id_fechamento = $1 ORDER BY criado_em`,
      [fech.id]
    );

    res.json(comCpf(fech, req.user));
  } catch (e) {
    console.error('GET /fechamentos/:id:', e.message);
    res.status(500).json({ erro: e.message });
  }
});

// ── DELETE /api/fechamentos/:id — financeiro descarta um rascunho ──
router.delete('/fechamentos/:id', autenticar, exigir('fechamentos'), async (req, res) => {
  try {
    if (!val.validarUUID(req.params.id)) return res.status(400).json({ erro: 'Identificador inválido.' });
    const fech = await one('SELECT status FROM fechamentos WHERE id = $1', [req.params.id]);
    if (!fech) return res.status(404).json({ erro: 'Fechamento não encontrado.' });
    if (fech.status !== 'rascunho') {
      return res.status(400).json({ erro: 'Só dá para apagar um faturamento que ainda não foi enviado ao motorista.' });
    }
    await run('DELETE FROM fechamentos WHERE id = $1', [req.params.id]);
    await auditar(req, 'fechamento_apagado', { alvo_tipo: 'fechamento', alvo_id: req.params.id });
    res.json({ mensagem: 'Faturamento apagado.' });
  } catch (e) {
    console.error('DELETE /fechamentos/:id:', e.message);
    res.status(500).json({ erro: e.message });
  }
});

// ══════════════════ AS ROTAS DO FATURAMENTO ══════════════════

// Campos que o financeiro informa por rota. A planilha da operação traz esses
// mesmos nomes; a importação e o cadastro manual usam a lista.
const CAMPOS_NUMERICOS = [
  'km', 'valor_frete', 'valor_pedagio', 'valor_km', 'valor_parada',
  'valor_dom_feriado', 'valor_deslocamento', 'valor_ajudante', 'valor_total',
];

// Só aceita rascunho: depois de enviado, mexer nas linhas mudaria o valor
// debaixo do motorista, que já viu outro número.
async function fechamentoEditavel(id) {
  const f = await one('SELECT id, status FROM fechamentos WHERE id = $1', [id]);
  if (!f) return { erro: 'Fechamento não encontrado.', status: 404 };
  if (f.status !== 'rascunho') {
    return { erro: 'Este faturamento já foi enviado ao motorista e não pode mais ser alterado.', status: 400 };
  }
  return { fech: f };
}

// Data de planilha vem de todo jeito: 27/08/2026, 2026-08-27, ou o número de
// série do Excel. O navegador já converte, mas a API não pode depender disso —
// quem chamar direto tem que funcionar igual.
function dataDaPlanilha(v) {
  if (v == null || v === '') return '';
  if (v instanceof Date) return v.toISOString().slice(0, 10);
  const s = String(v).trim();
  const br = s.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})/);
  if (br) return `${br[3]}-${br[2].padStart(2, '0')}-${br[1].padStart(2, '0')}`;
  const iso = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (iso) return iso[0];
  const serie = Number(s);
  if (isFinite(serie) && serie > 20000 && serie < 80000) {
    // Serial do Excel: dias desde 30/12/1899.
    return new Date(Date.UTC(1899, 11, 30) + serie * 86400000).toISOString().slice(0, 10);
  }
  return s.slice(0, 10);
}

// Normaliza uma linha vinda da planilha ou do formulário.
function normalizarLinha(l) {
  const num = v => {
    if (v == null || v === '') return null;
    // Aceita "1.234,56" (planilha brasileira) e "1234.56".
    const s = String(v).trim().replace(/\s|R\$/g, '');
    const n = Number(s.includes(',') ? s.replace(/\./g, '').replace(',', '.') : s);
    return isFinite(n) ? n : null;
  };
  const bool = v => /^(sim|s|true|1|yes)$/i.test(String(v ?? '').trim());

  const out = {
    num_rota:      val.limpar(l.num_rota ?? l.rota ?? '', 40) || null,
    data_viagem:   dataDaPlanilha(l.data_viagem ?? l.data),
    placa:         val.limpar(l.placa ?? '', 10).toUpperCase() || null,
    tipo_viagem:   val.limpar(l.tipo_viagem ?? '', 40) || null,
    indicador:     val.limpar(l.indicador ?? '', 40) || null,
    origem:        val.limpar(l.origem ?? '', 120) || null,
    destino:       val.limpar(l.destino ?? '', 120) || null,
    observacoes:   val.limpar(l.observacoes ?? l.obs ?? '', 400) || null,
    qt_paradas:    l.qt_paradas != null && l.qt_paradas !== '' ? parseInt(l.qt_paradas, 10) : null,
    teve_dom_feriado: bool(l.teve_dom_feriado ?? l.dom_feriado),
    teve_ajudante:    bool(l.teve_ajudante ?? l.ajudante),
  };
  for (const c of CAMPOS_NUMERICOS) out[c] = num(l[c]);
  if (out.qt_paradas != null && !Number.isFinite(out.qt_paradas)) out.qt_paradas = null;
  return out;
}

function validarLinha(l, indice) {
  const onde = indice != null ? `Linha ${indice + 1}: ` : '';
  if (!val.validarData(l.data_viagem)) return `${onde}data da viagem inválida.`;
  for (const c of CAMPOS_NUMERICOS) {
    if (l[c] != null && (!isFinite(l[c]) || l[c] < 0)) return `${onde}${c.replace('valor_', '')} não pode ser negativo.`;
  }
  if (l.qt_paradas != null && (l.qt_paradas < 0 || l.qt_paradas > 1000)) return `${onde}quantidade de paradas fora do esperado.`;
  if (totalDaLinha(l) <= 0) return `${onde}o valor total da rota ficou zerado — confira frete, pedágio e demais valores.`;
  return null;
}

async function inserirLinha(idFechamento, l) {
  return one(
    `INSERT INTO fechamento_itens
       (id_fechamento, num_rota, data_viagem, placa, tipo_viagem, indicador, origem, destino,
        km, qt_paradas, valor_km, valor_parada, valor_frete, valor_pedagio,
        valor_dom_feriado, valor_deslocamento, valor_ajudante, valor_total,
        teve_dom_feriado, teve_ajudante, observacoes)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21)
     RETURNING *, valor_frete::float, valor_pedagio::float, valor_total::float, km::float`,
    [
      idFechamento, l.num_rota, l.data_viagem, l.placa, l.tipo_viagem, l.indicador, l.origem, l.destino,
      l.km, l.qt_paradas, l.valor_km, l.valor_parada, l.valor_frete || 0, l.valor_pedagio || 0,
      l.valor_dom_feriado || 0, l.valor_deslocamento || 0, l.valor_ajudante || 0, totalDaLinha(l),
      l.teve_dom_feriado, l.teve_ajudante, l.observacoes,
    ]
  );
}

// ── POST /api/fechamentos/:id/importar — a planilha da quinzena ──
// São dezenas de rotas por motorista; digitar uma a uma seria inviável. O
// arquivo é lido no navegador e chega aqui já como linhas.
router.post('/fechamentos/:id/importar', autenticar, exigir('fechamentos'), async (req, res) => {
  try {
    const { fech, erro, status } = await fechamentoEditavel(req.params.id);
    if (erro) return res.status(status).json({ erro });

    const linhas = Array.isArray(req.body?.linhas) ? req.body.linhas : null;
    if (!linhas || !linhas.length) return res.status(400).json({ erro: 'A planilha não trouxe nenhuma linha.' });
    if (linhas.length > 500) return res.status(400).json({ erro: 'Máximo de 500 rotas por importação.' });

    // Confere TUDO antes de gravar QUALQUER COISA: meia planilha importada é
    // pior que nenhuma, porque ninguém sabe onde parou.
    const normalizadas = linhas.map(normalizarLinha);
    const problemas = [];
    normalizadas.forEach((l, i) => {
      const p = validarLinha(l, i);
      if (p) problemas.push(p);
    });
    if (problemas.length) {
      return res.status(400).json({
        erro: `A planilha tem ${problemas.length} linha(s) com problema. Nada foi importado.`,
        problemas: problemas.slice(0, 20),
      });
    }

    // Rota repetida no mesmo faturamento é linha duplicada na planilha.
    const jaExistem = await all(
      'SELECT num_rota FROM fechamento_itens WHERE id_fechamento = $1 AND num_rota IS NOT NULL',
      [fech.id]
    );
    const vistas = new Set(jaExistem.map(r => r.num_rota));
    const duplicadas = [];
    for (const l of normalizadas) {
      if (!l.num_rota) continue;
      if (vistas.has(l.num_rota)) duplicadas.push(l.num_rota);
      vistas.add(l.num_rota);
    }
    if (duplicadas.length && !req.body.ignorar_duplicadas) {
      return res.status(409).json({
        erro: `${duplicadas.length} rota(s) já estão neste faturamento: ${duplicadas.slice(0, 5).join(', ')}${duplicadas.length > 5 ? '…' : ''}.`,
        duplicadas: duplicadas.slice(0, 20),
      });
    }

    const inseridas = [];
    for (const l of normalizadas) {
      if (duplicadas.includes(l.num_rota) && req.body.ignorar_duplicadas) continue;
      inseridas.push(await inserirLinha(fech.id, l));
    }
    await recalcularTotal(fech.id);
    await auditar(req, 'fechamento_importado', { alvo_tipo: 'fechamento', alvo_id: fech.id, detalhe: `${inseridas.length} rota(s)` });

    const atualizado = await one(`SELECT valor_total::float FROM fechamentos WHERE id = $1`, [fech.id]);
    res.status(201).json({
      importadas: inseridas.length,
      ignoradas: normalizadas.length - inseridas.length,
      valor_total: parseFloat(atualizado.valor_total),
    });
  } catch (e) {
    console.error('POST /fechamentos/:id/importar:', e.message);
    res.status(500).json({ erro: e.message });
  }
});

// ── POST /api/fechamentos/:id/itens — uma rota avulsa, na mão ──
router.post('/fechamentos/:id/itens', autenticar, exigir('fechamentos'), async (req, res) => {
  try {
    const { fech, erro, status } = await fechamentoEditavel(req.params.id);
    if (erro) return res.status(status).json({ erro });

    if (req.body.comprovante_pedagio &&
        !midia.exigirMidia(res, req.body.comprovante_pedagio, { rotulo: 'Comprovante', pdf: true })) return;

    const l = normalizarLinha(req.body);
    const problema = validarLinha(l);
    if (problema) return res.status(400).json({ erro: problema });

    const item = await inserirLinha(fech.id, l);
    await recalcularTotal(fech.id);
    res.status(201).json(item);
  } catch (e) {
    console.error('POST /fechamentos/:id/itens:', e.message);
    res.status(500).json({ erro: e.message });
  }
});

// ── PATCH /api/fechamentos/itens/:itemId — corrigir uma linha antes de enviar ──
router.patch('/fechamentos/itens/:itemId', autenticar, exigir('fechamentos'), async (req, res) => {
  try {
    if (!val.validarUUID(req.params.itemId)) return res.status(400).json({ erro: 'Identificador inválido.' });
    const item = await one('SELECT * FROM fechamento_itens WHERE id = $1', [req.params.itemId]);
    if (!item) return res.status(404).json({ erro: 'Rota não encontrada.' });
    const { erro, status } = await fechamentoEditavel(item.id_fechamento);
    if (erro) return res.status(status).json({ erro });

    const l = normalizarLinha({ ...item, ...req.body });
    const problema = validarLinha(l);
    if (problema) return res.status(400).json({ erro: problema });

    const atualizado = await one(
      `UPDATE fechamento_itens SET
         num_rota=$1, data_viagem=$2, placa=$3, tipo_viagem=$4, indicador=$5,
         km=$6, qt_paradas=$7, valor_km=$8, valor_parada=$9, valor_frete=$10,
         valor_pedagio=$11, valor_dom_feriado=$12, valor_deslocamento=$13,
         valor_ajudante=$14, valor_total=$15, teve_dom_feriado=$16, teve_ajudante=$17,
         observacoes=$18
       WHERE id=$19
       RETURNING *, valor_frete::float, valor_pedagio::float, valor_total::float, km::float`,
      [
        l.num_rota, l.data_viagem, l.placa, l.tipo_viagem, l.indicador,
        l.km, l.qt_paradas, l.valor_km, l.valor_parada, l.valor_frete || 0,
        l.valor_pedagio || 0, l.valor_dom_feriado || 0, l.valor_deslocamento || 0,
        l.valor_ajudante || 0, totalDaLinha(l), l.teve_dom_feriado, l.teve_ajudante,
        l.observacoes, req.params.itemId,
      ]
    );
    await recalcularTotal(item.id_fechamento);
    res.json(atualizado);
  } catch (e) {
    console.error('PATCH /fechamentos/itens/:itemId:', e.message);
    res.status(500).json({ erro: e.message });
  }
});

// ── DELETE /api/fechamentos/itens/:itemId ──
router.delete('/fechamentos/itens/:itemId', autenticar, exigir('fechamentos'), async (req, res) => {
  try {
    if (!val.validarUUID(req.params.itemId)) return res.status(400).json({ erro: 'Identificador inválido.' });
    const item = await one('SELECT id_fechamento FROM fechamento_itens WHERE id = $1', [req.params.itemId]);
    if (!item) return res.status(404).json({ erro: 'Rota não encontrada.' });
    const { erro, status } = await fechamentoEditavel(item.id_fechamento);
    if (erro) return res.status(status).json({ erro });

    await run('DELETE FROM fechamento_itens WHERE id = $1', [req.params.itemId]);
    await recalcularTotal(item.id_fechamento);
    res.json({ mensagem: 'Rota removida.' });
  } catch (e) {
    console.error('DELETE /fechamentos/itens/:itemId:', e.message);
    res.status(500).json({ erro: e.message });
  }
});

// ── PATCH /api/fechamentos/:id/periodo — financeiro ajusta o período ──
router.patch('/fechamentos/:id/periodo', autenticar, exigir('fechamentos'), async (req, res) => {
  try {
    const v = val.validar(req.body, {
      periodo_inicio: { obrigatorio: true, tipo: 'data' },
      periodo_fim:    { obrigatorio: true, tipo: 'data' },
    });
    if (!v.ok) return res.status(400).json({ erro: v.mensagem, campos: v.erros });
    if (v.dados.periodo_fim < v.dados.periodo_inicio) {
      return res.status(400).json({ erro: 'A data final não pode ser anterior à inicial.' });
    }
    const dias = (new Date(v.dados.periodo_fim) - new Date(v.dados.periodo_inicio)) / 86400000;
    if (dias > 62) return res.status(400).json({ erro: 'O período não pode passar de dois meses.' });

    const { erro, status } = await fechamentoEditavel(req.params.id);
    if (erro) return res.status(status).json({ erro });

    const f = await one(
      `UPDATE fechamentos SET periodo_inicio=$1, periodo_fim=$2, mes_ref=$3, quinzena=$4, atualizado_em=NOW()
        WHERE id=$5 RETURNING periodo_inicio::text AS periodo_inicio, periodo_fim::text AS periodo_fim, quinzena`,
      [v.dados.periodo_inicio, v.dados.periodo_fim, String(v.dados.periodo_inicio).slice(0, 7),
       quinzenaDe(v.dados.periodo_inicio), req.params.id]
    );
    res.json(f);
  } catch (e) {
    console.error('PATCH /fechamentos/:id/periodo:', e.message);
    res.status(500).json({ erro: 'Erro interno.' });
  }
});

// ── POST /api/fechamentos/:id/enviar — financeiro manda para conferência ──
router.post('/fechamentos/:id/enviar', autenticar, exigir('fechamentos'), async (req, res) => {
  try {
    const { fech, erro, status } = await fechamentoEditavel(req.params.id);
    if (erro) return res.status(status).json({ erro });

    const itens = await all('SELECT id FROM fechamento_itens WHERE id_fechamento = $1', [fech.id]);
    if (!itens.length) {
      return res.status(400).json({ erro: 'Importe ou lance ao menos uma rota antes de enviar ao motorista.' });
    }
    await recalcularTotal(fech.id);

    const atualizado = await one(
      `UPDATE fechamentos SET status='enviado', enviado_em=NOW(), atualizado_em=NOW()
        WHERE id=$1 RETURNING *, valor_total::float,
                  periodo_inicio::text AS periodo_inicio, periodo_fim::text AS periodo_fim`,
      [fech.id]
    );

    await notif.avisarMotorista(atualizado.id_motorista, 'fechamento_recebido',
      `Fechamento ${atualizado.quinzena || ''} disponível para conferência`.trim(),
      `${itens.length} rota(s) · ${Number(atualizado.valor_total).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}. Confira e, se houver divergência, informe o ajuste.`,
      'faturamento');
    await auditar(req, 'fechamento_enviado', { alvo_tipo: 'fechamento', alvo_id: fech.id });
    res.json(atualizado);
  } catch (e) {
    console.error('POST /fechamentos/:id/enviar:', e.message);
    res.status(500).json({ erro: e.message });
  }
});

// ── POST /api/fechamentos/:id/conferir — motorista concorda ──
router.post('/fechamentos/:id/conferir', autenticar, async (req, res) => {
  try {
    if (req.user.perfil !== 'motorista') return res.status(403).json({ erro: 'Apenas motoristas.' });
    const fech = await one('SELECT id, id_motorista, status FROM fechamentos WHERE id = $1', [req.params.id]);
    if (!fech || fech.id_motorista !== req.user.id) return res.status(404).json({ erro: 'Fechamento não encontrado.' });
    if (!['enviado', 'em_analise'].includes(fech.status)) {
      return res.status(400).json({ erro: 'Este fechamento não está aguardando a sua conferência.' });
    }
    const f = await one(
      `UPDATE fechamentos SET status='conferido', conferido_em=NOW(), atualizado_em=NOW()
        WHERE id=$1 RETURNING *, valor_total::float`,
      [fech.id]
    );
    res.json(f);
  } catch (e) {
    console.error('POST /fechamentos/:id/conferir:', e.message);
    res.status(500).json({ erro: e.message });
  }
});

// ── POST /api/fechamentos/:id/contestar — motorista devolve com ajustes ──
// É o "Controle de Ajustes": para cada rota ele aponta o campo, o valor que
// acha correto e o porquê. O que o financeiro enviou fica intacto — o pedido
// dele vive numa tabela à parte, para dar para auditar a diferença depois.
const CAMPOS_AJUSTE = ['frete', 'qt_paradas', 'dom_feriado', 'pedagio', 'ajudante', 'km', 'outro'];
const ORIGINAL_DO_CAMPO = {
  frete: 'valor_frete', pedagio: 'valor_pedagio', dom_feriado: 'valor_dom_feriado',
  ajudante: 'valor_ajudante', qt_paradas: 'qt_paradas', km: 'km', outro: 'valor_total',
};

router.post('/fechamentos/:id/contestar', autenticar, async (req, res) => {
  try {
    if (req.user.perfil !== 'motorista') return res.status(403).json({ erro: 'Apenas motoristas.' });
    const fech = await one('SELECT id, id_motorista, status FROM fechamentos WHERE id = $1', [req.params.id]);
    if (!fech || fech.id_motorista !== req.user.id) return res.status(404).json({ erro: 'Fechamento não encontrado.' });
    // `conferido` entra na lista: quem clica em "Está tudo certo" por engano
    // ficava sem saída — não podia mais contestar, e nem o escritório
    // conseguia devolver o fechamento para ele. A janela vai até a aprovação:
    // depois que o financeiro aprovou, o caminho é falar com ele, porque aí
    // já existe lançamento no Financeiro atrás desse número.
    if (!['enviado', 'em_analise', 'conferido'].includes(fech.status)) {
      return res.status(400).json({
        erro: fech.status === 'aprovado' || fech.status === 'pago'
          ? 'Este fechamento já foi aprovado pelo financeiro. Fale com a equipe para reabri-lo.'
          : 'Este fechamento não está mais aberto para contestação.',
      });
    }

    const ajustes = Array.isArray(req.body?.ajustes) ? req.body.ajustes : [];
    const observacao = val.limpar(req.body?.obs_motorista || '', 1000);
    if (!ajustes.length && !observacao) {
      return res.status(400).json({ erro: 'Aponte ao menos um ajuste ou escreva uma observação.' });
    }
    if (ajustes.length > 200) return res.status(400).json({ erro: 'Ajustes demais numa contestação só.' });

    // Valida tudo antes de gravar: contestação pela metade confunde os dois lados.
    const preparados = [];
    for (const a of ajustes) {
      if (!val.validarUUID(a.id_item || '')) return res.status(400).json({ erro: 'Rota inválida na contestação.' });
      if (!CAMPOS_AJUSTE.includes(a.campo)) return res.status(400).json({ erro: `Campo "${a.campo}" não pode ser contestado.` });
      const item = await one('SELECT * FROM fechamento_itens WHERE id = $1 AND id_fechamento = $2', [a.id_item, fech.id]);
      if (!item) return res.status(400).json({ erro: 'Uma das rotas contestadas não é deste fechamento.' });

      const novo = a.valor_ajustado == null || a.valor_ajustado === '' ? null : Number(a.valor_ajustado);
      if (novo != null && (!isFinite(novo) || novo < 0)) {
        return res.status(400).json({ erro: 'O valor a ajustar precisa ser um número positivo.' });
      }
      const obs = val.limpar(a.observacao || '', 500);
      if (novo == null && !obs) continue;   // linha em branco: o motorista não mexeu

      preparados.push({
        id_item: a.id_item, campo: a.campo, observacao: obs || null, valor_ajustado: novo,
        valor_original: Number(item[ORIGINAL_DO_CAMPO[a.campo]] ?? 0),
      });
    }
    if (!preparados.length && !observacao) {
      return res.status(400).json({ erro: 'Nenhum ajuste foi preenchido.' });
    }

    // Contestar de novo substitui a rodada anterior ainda em aberto.
    await run(`DELETE FROM fechamento_ajustes WHERE id_fechamento = $1 AND status = 'aberto'`, [fech.id]);
    for (const a of preparados) {
      await run(
        `INSERT INTO fechamento_ajustes (id_item, id_fechamento, campo, valor_original, valor_ajustado, observacao)
         VALUES ($1,$2,$3,$4,$5,$6)`,
        [a.id_item, fech.id, a.campo, a.valor_original, a.valor_ajustado, a.observacao]
      );
    }

    const f = await one(
      `UPDATE fechamentos SET status='contestado', contestado_em=NOW(),
              obs_motorista=$2, atualizado_em=NOW()
        WHERE id=$1 RETURNING *, valor_total::float`,
      [fech.id, observacao || null]
    );

    // Quem cuida do dinheiro precisa saber que voltou algo para analisar.
    const equipe = await all(
      `SELECT id FROM usuarios WHERE ativo = true AND perfil = ANY($1::text[])`,
      [['admin', 'colaborador']]
    );
    const motorista = await one('SELECT nome FROM motoristas WHERE id = $1', [fech.id_motorista]);
    for (const u of equipe) {
      await notif.avisar({
        dono_id: u.id, dono_tipo: 'usuario', tipo: 'fechamento_contestado',
        titulo: `${motorista?.nome || 'Um motorista'} contestou um fechamento`,
        mensagem: `${preparados.length} ajuste(s) apontado(s).`,
        secao: 'financeiro',
      });
    }

    res.json({ ...f, ajustes_enviados: preparados.length });
  } catch (e) {
    console.error('POST /fechamentos/:id/contestar:', e.message);
    res.status(500).json({ erro: e.message });
  }
});

// ══════════════════════════════════════════════════════════
//  COMPROVANTES ANEXADOS AO FATURAMENTO
// ══════════════════════════════════════════════════════════
// O motorista discordava de um pedágio e não tinha onde pôr o cupom: a prova
// ia por WhatsApp e sumia. Agora ela fica presa ao fechamento, e o financeiro
// abre do lado do valor que está sendo discutido.

const TIPOS_ANEXO = ['pedagio', 'abastecimento', 'manutencao', 'nota', 'recibo', 'foto', 'outro'];
const MAX_ANEXOS_FECH = 20;

// Quem pode mexer nos anexos deste fechamento — e como. O motorista só
// alcança o que é dele, e só enquanto o fechamento está na mão dele.
async function acessoAoAnexo(req, idFechamento) {
  if (!val.validarUUID(idFechamento)) return { erro: 'Identificador inválido.', http: 400 };
  const fech = await one('SELECT id, id_motorista, status FROM fechamentos WHERE id = $1', [idFechamento]);
  if (!fech) return { erro: 'Fechamento não encontrado.', http: 404 };

  if (req.user.perfil === 'motorista') {
    if (fech.id_motorista !== req.user.id) return { erro: 'Fechamento não encontrado.', http: 404 };
    if (!STATUS_VISIVEIS_MOTORISTA.includes(fech.status)) {
      return { erro: 'Fechamento não encontrado.', http: 404 };
    }
    return { fech, quem: 'motorista' };
  }
  if (!pode(req.user.perfil, 'fechamentos')) {
    return { erro: 'Acesso negado.', http: 403 };
  }
  return { fech, quem: 'escritorio' };
}

// POST /api/fechamentos/:id/anexos — anexa um comprovante
router.post('/fechamentos/:id/anexos', autenticar, async (req, res) => {
  try {
    const ac = await acessoAoAnexo(req, req.params.id);
    if (ac.erro) return res.status(ac.http).json({ erro: ac.erro });

    // Enquanto o fechamento está aberto para conferência o motorista anexa à
    // vontade. Depois de pago ele vira histórico: ninguém mais mexe.
    if (ac.quem === 'motorista' && !['enviado', 'em_analise', 'contestado'].includes(ac.fech.status)) {
      return res.status(400).json({ erro: 'Este fechamento já foi encerrado — não dá mais para anexar comprovantes.' });
    }

    const arquivo = String(req.body?.arquivo || '');
    // Tipo e tamanho na mesma conferência: `startsWith('data:')` deixava
    // passar qualquer data URL, inclusive um `text/html` inteiro.
    if (!midia.exigirMidia(res, arquivo, { rotulo: 'Anexo', pdf: true })) return;
    const tipo = TIPOS_ANEXO.includes(req.body?.tipo) ? req.body.tipo : 'outro';
    const descricao = val.limpar(req.body?.descricao || '', 300);
    const nome = val.limpar(req.body?.nome_arquivo || '', 160) || null;

    const quantos = await one(
      'SELECT COUNT(*)::int AS n FROM fechamento_anexos WHERE id_fechamento = $1',
      [ac.fech.id]
    );
    if (quantos.n >= MAX_ANEXOS_FECH) {
      return res.status(400).json({ erro: `Máximo de ${MAX_ANEXOS_FECH} comprovantes por fechamento.` });
    }

    let idAjuste = null;
    if (req.body?.id_ajuste) {
      if (!val.validarUUID(req.body.id_ajuste)) return res.status(400).json({ erro: 'Ajuste inválido.' });
      const aj = await one(
        'SELECT id FROM fechamento_ajustes WHERE id = $1 AND id_fechamento = $2',
        [req.body.id_ajuste, ac.fech.id]
      );
      if (!aj) return res.status(400).json({ erro: 'Esse ajuste não é deste fechamento.' });
      idAjuste = aj.id;
    }

    const anexo = await one(
      `INSERT INTO fechamento_anexos (id_fechamento, id_ajuste, tipo, descricao, nome_arquivo, arquivo, enviado_por)
       VALUES ($1,$2,$3,$4,$5,$6,$7)
       RETURNING id, id_ajuste, tipo, descricao, nome_arquivo, enviado_por, criado_em::text`,
      [ac.fech.id, idAjuste, tipo, descricao || null, nome,
       await arquivos.guardar(arquivo, { prefixo: 'anexo' }), ac.quem]
    );

    // Quem lançou o fechamento precisa saber que chegou prova nova, senão o
    // comprovante fica lá parado e a contestação continua sem resposta.
    if (ac.quem === 'motorista') {
      const mot = await one('SELECT nome FROM motoristas WHERE id = $1', [ac.fech.id_motorista]);
      const equipe = await all(
        `SELECT id FROM usuarios WHERE ativo = true AND perfil = ANY($1::text[])`,
        [['admin', 'colaborador']]
      );
      for (const u of equipe) {
        await notif.avisar({
          dono_id: u.id, dono_tipo: 'usuario', tipo: 'comprovante_enviado',
          titulo: `${mot?.nome || 'Um motorista'} anexou um comprovante`,
          mensagem: descricao || nome || 'Comprovante anexado ao faturamento.',
          secao: 'financeiro',
        });
      }
    }

    res.status(201).json(anexo);
  } catch (e) {
    console.error('POST /fechamentos/:id/anexos:', e.message);
    res.status(500).json({ erro: e.message });
  }
});

// GET /api/fechamentos/anexos/:anexoId — baixa o arquivo em si
router.get('/fechamentos/anexos/:anexoId', autenticar, async (req, res) => {
  try {
    if (!val.validarUUID(req.params.anexoId)) return res.status(400).json({ erro: 'Identificador inválido.' });
    const anexo = await one('SELECT * FROM fechamento_anexos WHERE id = $1', [req.params.anexoId]);
    if (!anexo) return res.status(404).json({ erro: 'Comprovante não encontrado.' });
    const ac = await acessoAoAnexo(req, anexo.id_fechamento);
    if (ac.erro) return res.status(ac.http).json({ erro: ac.erro });
    res.json(arquivos.camposParaCliente(anexo, ['arquivo'], req.user));
  } catch (e) {
    console.error('GET /fechamentos/anexos/:anexoId:', e.message);
    res.status(500).json({ erro: e.message });
  }
});

// DELETE /api/fechamentos/anexos/:anexoId — remove um comprovante
router.delete('/fechamentos/anexos/:anexoId', autenticar, async (req, res) => {
  try {
    if (!val.validarUUID(req.params.anexoId)) return res.status(400).json({ erro: 'Identificador inválido.' });
    const anexo = await one(
      'SELECT id, id_fechamento, enviado_por FROM fechamento_anexos WHERE id = $1',
      [req.params.anexoId]
    );
    if (!anexo) return res.status(404).json({ erro: 'Comprovante não encontrado.' });
    const ac = await acessoAoAnexo(req, anexo.id_fechamento);
    if (ac.erro) return res.status(ac.http).json({ erro: ac.erro });

    // O motorista só apaga o que ele mesmo anexou, e só enquanto o
    // fechamento ainda está aberto — depois vira prova de um lado só.
    if (ac.quem === 'motorista') {
      if (anexo.enviado_por !== 'motorista') return res.status(403).json({ erro: 'Este comprovante não é seu.' });
      if (!['enviado', 'em_analise', 'contestado'].includes(ac.fech.status)) {
        return res.status(400).json({ erro: 'Este fechamento já foi encerrado.' });
      }
    }
    // O arquivo some junto: linha apagada e arquivo órfão no R2 é conta
    // crescendo por um comprovante que ninguém mais alcança.
    const comArquivo = await one('SELECT arquivo FROM fechamento_anexos WHERE id = $1', [anexo.id]);
    await run('DELETE FROM fechamento_anexos WHERE id = $1', [anexo.id]);
    await arquivos.apagar(comArquivo?.arquivo);
    res.json({ mensagem: 'Comprovante removido.' });
  } catch (e) {
    console.error('DELETE /fechamentos/anexos/:anexoId:', e.message);
    res.status(500).json({ erro: e.message });
  }
});

// ── PATCH /api/fechamentos/ajustes/:id — financeiro responde um ajuste ──
router.patch('/fechamentos/ajustes/:id', autenticar, exigir('fechamentos'), async (req, res) => {
  try {
    if (!val.validarUUID(req.params.id)) return res.status(400).json({ erro: 'Identificador inválido.' });
    const { status, resposta } = req.body || {};
    if (!['aceito', 'recusado'].includes(status)) return res.status(400).json({ erro: 'Responda aceitando ou recusando.' });
    const texto = val.limpar(resposta || '', 500);
    if (status === 'recusado' && !texto) {
      return res.status(400).json({ erro: 'Explique o motivo da recusa — o motorista lê essa mensagem.' });
    }

    const ajuste = await one('SELECT * FROM fechamento_ajustes WHERE id = $1', [req.params.id]);
    if (!ajuste) return res.status(404).json({ erro: 'Ajuste não encontrado.' });

    const atualizado = await one(
      `UPDATE fechamento_ajustes SET status=$1, resposta=$2, respondido_em=NOW(), respondido_por=$3
        WHERE id=$4 RETURNING *, valor_original::float, valor_ajustado::float`,
      [status, texto || null, req.user.id, req.params.id]
    );

    // Aceitar um ajuste muda o valor da rota — e, com ele, o total.
    if (status === 'aceito' && ajuste.valor_ajustado != null) {
      const coluna = ORIGINAL_DO_CAMPO[ajuste.campo];
      if (coluna && coluna !== 'valor_total') {
        await run(`UPDATE fechamento_itens SET ${coluna} = $1 WHERE id = $2`, [ajuste.valor_ajustado, ajuste.id_item]);
        await run(
          `UPDATE fechamento_itens SET valor_total =
             COALESCE(valor_frete,0) + COALESCE(valor_pedagio,0) + COALESCE(valor_dom_feriado,0)
             + COALESCE(valor_deslocamento,0) + COALESCE(valor_ajudante,0)
           WHERE id = $1`,
          [ajuste.id_item]
        );
      } else if (coluna === 'valor_total') {
        await run(`UPDATE fechamento_itens SET valor_total = $1 WHERE id = $2`, [ajuste.valor_ajustado, ajuste.id_item]);
      }
      await recalcularTotal(ajuste.id_fechamento);
    }

    // Respondeu tudo? O fechamento volta para o motorista conferir o resultado.
    const abertos = await one(
      `SELECT COUNT(*)::int AS n FROM fechamento_ajustes WHERE id_fechamento = $1 AND status = 'aberto'`,
      [ajuste.id_fechamento]
    );
    if (abertos.n === 0) {
      await run(
        `UPDATE fechamentos SET status='em_analise', analisado_em=NOW(), analisado_por=$2, atualizado_em=NOW()
          WHERE id=$1 AND status='contestado'`,
        [ajuste.id_fechamento, req.user.id]
      );
      const f = await one('SELECT id_motorista, quinzena FROM fechamentos WHERE id = $1', [ajuste.id_fechamento]);
      await notif.avisarMotorista(f.id_motorista, 'contestacao_respondida',
        `Sua contestação de ${f.quinzena || 'fechamento'} foi respondida`,
        'Abra para ver o que foi aceito e o que não foi.', 'faturamento');
    }

    res.json(atualizado);
  } catch (e) {
    console.error('PATCH /fechamentos/ajustes/:id:', e.message);
    res.status(500).json({ erro: e.message });
  }
});

// ── PATCH /api/fechamentos/:id/status — financeiro fecha o ciclo ──
router.patch('/fechamentos/:id/status', autenticar, exigir('fechamentos'), async (req, res) => {
  try {
    const { status, obs_admin } = req.body;
    const validos = ['em_analise', 'aprovado', 'pago', 'reprovado'];
    if (!validos.includes(status)) return res.status(400).json({ erro: 'Status inválido.' });

    const atual = await one('SELECT status FROM fechamentos WHERE id = $1', [req.params.id]);
    if (!atual) return res.status(404).json({ erro: 'Fechamento não encontrado.' });
    if (atual.status === 'rascunho') {
      return res.status(400).json({ erro: 'Envie o faturamento ao motorista antes de aprovar.' });
    }

    // ── Desfazer uma aprovação ──────────────────────────────────────────
    // Aprovar errado acontece, e até aqui não havia volta pela tela. O
    // retrocesso passa a ser permitido, com duas travas.
    const desfazendo = atual.status === 'aprovado' && status !== 'aprovado' && status !== 'pago';

    // 1. Depois de PAGO não se volta. Marcar como pago dispara
    //    `aoPagarFechamento`, que libera a bonificação de quem indicou o
    //    motorista — dinheiro de terceiro, que este endpoint não tem como
    //    retirar de volta. Quem precisar corrigir um pagamento faz pelo
    //    lançamento no Financeiro, que é onde ele existe.
    if (atual.status === 'pago' && status !== 'pago') {
      return res.status(400).json({
        erro: 'Fechamento já pago não pode voltar: o pagamento já liberou a bonificação de indicação. Corrija pelo lançamento no Financeiro.',
      });
    }

    // 2. Aprovar criou um lançamento em `financeiro`. Voltar sem retirá-lo
    //    deixaria o valor contado duas vezes na próxima aprovação. Só dá
    //    para retirar enquanto ele continua `pendente`: se o financeiro já
    //    mexeu nele, quem decide o que fazer é uma pessoa, não esta rota.
    if (desfazendo) {
      const lanc = await one(
        'SELECT id, status FROM financeiro WHERE id_fechamento = $1',
        [req.params.id]
      );
      if (lanc && lanc.status !== 'pendente') {
        return res.status(400).json({
          erro: `O lançamento deste fechamento no Financeiro já está "${lanc.status}". Ajuste-o por lá antes de reabrir o fechamento.`,
        });
      }
      if (lanc) await run('DELETE FROM financeiro WHERE id = $1', [lanc.id]);
    }

    const atualizado = await one(
      `UPDATE fechamentos SET
         status=$1, obs_admin=COALESCE($2,obs_admin),
         analisado_em=CASE WHEN $1 IN ('aprovado','reprovado') THEN NOW() ELSE analisado_em END,
         analisado_por=CASE WHEN $1 IN ('aprovado','reprovado') THEN $3 ELSE analisado_por END,
         pago_em=CASE WHEN $1 = 'pago' THEN NOW() ELSE pago_em END,
         atualizado_em=NOW()
       WHERE id=$4 RETURNING *, valor_total::float`,
      [status, obs_admin || null, req.user.id, req.params.id]
    );

    const avisos = {
      // Quando é desfazer, o motorista precisa saber que a aprovação caiu —
      // senão ele viu "aprovado" ontem e hoje o valor sumiu sem explicação.
      em_analise: desfazendo
        ? ['Fechamento reaberto para análise', obs_admin || 'A aprovação foi desfeita pelo financeiro.']
        : ['Seu fechamento entrou em análise', null],
      aprovado:   ['Fechamento aprovado', obs_admin || 'O valor entra no seu faturamento.'],
      reprovado:  ['Fechamento reprovado', obs_admin || 'Abra para ver o motivo.'],
      pago:       ['Pagamento realizado', obs_admin || 'O valor foi creditado conforme o calendário.'],
    };
    if (avisos[status]) {
      await notif.avisarMotorista(atualizado.id_motorista, 'fechamento_' + status,
        avisos[status][0], avisos[status][1], 'faturamento');
    }

    // Aprovado → cria (ou atualiza) o lançamento correspondente em Financeiro
    if (status === 'aprovado') {
      const jaExiste = await one('SELECT id FROM financeiro WHERE id_fechamento = $1', [atualizado.id]);
      if (jaExiste) {
        await run('UPDATE financeiro SET valor=$1 WHERE id=$2', [atualizado.valor_total, jaExiste.id]);
      } else {
        await run(
          `INSERT INTO financeiro (tipo, categoria, descricao, valor, data, id_motorista, status, id_fechamento)
           VALUES ('receita','Fechamento de rotas',$1,$2,CURRENT_DATE,$3,'pendente',$4)`,
          [`Fechamento ${atualizado.quinzena || atualizado.mes_ref}`, atualizado.valor_total, atualizado.id_motorista, atualizado.id]
        );
      }
    }

    // Pago → se este motorista veio por indicação e é o primeiro fechamento
    // pago dele, a bonificação de quem o trouxe fica liberada. É aqui que a
    // regra fecha: cadastro aprovado + rodou de verdade.
    if (status === 'pago') await indicacoes.aoPagarFechamento(atualizado.id);

    // Aprovar e marcar como pago são as duas decisões de dinheiro do sistema,
    // e nenhuma das duas entrava na trilha — só `criar`, `enviar`, `apagar` e
    // `importar` eram auditados. Grava origem → destino, como a indicação.
    await auditar(req, 'fechamento_status', {
      alvo_tipo: 'fechamento',
      alvo_id: atualizado.id,
      detalhe: `${atual.status} → ${status}` + (desfazendo ? ' (desfez a aprovação)' : ''),
    });

    res.json(atualizado);
  } catch (e) {
    console.error('PATCH /fechamentos/:id/status:', e.message);
    res.status(500).json({ erro: e.message });
  }
});

// ══════════════════ DESCONTOS DO COOPERADO ══════════════════
// O motorista precisa enxergar de onde saiu cada valor descontado. Se
// discordar, contesta pelo mesmo caminho do fechamento.
const TIPOS_DESCONTO = ['avaria', 'falta', 'combustivel', 'adiantamento', 'multa', 'epi', 'manutencao', 'sla', 'outro'];

router.get('/descontos', autenticar, exigirLeituraDinheiro, async (req, res) => {
  try {
    const { status, tipo, quinzena, id_motorista } = req.query;
    const params = [];
    const conds = [];
    if (req.user.perfil === 'motorista') {
      params.push(req.user.id); conds.push(`d.id_motorista = $${params.length}`);
      conds.push(`d.status <> 'cancelado'`);   // desconto cancelado não é dele para ver
    } else if (id_motorista) {
      params.push(id_motorista); conds.push(`d.id_motorista = $${params.length}`);
    }
    if (status)   { params.push(status);   conds.push(`d.status = $${params.length}`); }
    if (TIPOS_DESCONTO.includes(tipo)) { params.push(tipo); conds.push(`d.tipo = $${params.length}`); }
    if (quinzena) { params.push(quinzena); conds.push(`d.quinzena = $${params.length}`); }

    const where = conds.length ? 'WHERE ' + conds.join(' AND ') : '';
    const lista = await all(
      // O comprovante fica fora da listagem pelo mesmo motivo das ocorrências:
      // são MB de base64 por linha para desenhar uma lista de valores.
      `SELECT d.id, d.id_motorista, d.id_fechamento, d.tipo, d.descricao, d.valor::float,
              d.data_ref::text, d.quinzena, d.status, d.contestacao,
              (d.comprovante IS NOT NULL) AS tem_comprovante,
              d.contestado_em::text, d.resposta, d.respondido_em::text, d.criado_em::text,
              m.nome AS motorista_nome, u.nome AS criado_por_nome,
              o.nome AS operacao_nome, COALESCE(o.tipo,'last') AS operacao_tipo
         FROM descontos d
         JOIN motoristas m ON m.id = d.id_motorista
         LEFT JOIN usuarios  u ON u.id = d.criado_por
         LEFT JOIN operacoes o ON o.id = m.id_operacao
         ${where}
        ORDER BY d.data_ref DESC, d.criado_em DESC LIMIT 300`,
      params
    );
    const total = lista.reduce((s, d) => s + (d.status === 'cancelado' ? 0 : d.valor), 0);
    res.json({ total, descontos: lista });
  } catch (e) {
    console.error('GET /descontos:', e.message);
    res.status(500).json({ erro: e.message });
  }
});

// GET /api/descontos/:id/comprovante — o arquivo, sob demanda
router.get('/descontos/:id/comprovante', autenticar, exigirLeituraDinheiro, async (req, res) => {
  try {
    if (!val.validarUUID(req.params.id)) return res.status(400).json({ erro: 'Identificador inválido.' });
    const d = await one('SELECT id_motorista, status, comprovante FROM descontos WHERE id = $1', [req.params.id]);
    if (!d || !d.comprovante) return res.status(404).json({ erro: 'Comprovante não encontrado.' });
    if (req.user.perfil === 'motorista' && (d.id_motorista !== req.user.id || d.status === 'cancelado')) {
      return res.status(404).json({ erro: 'Comprovante não encontrado.' });
    }
    res.json({
      comprovante: arquivos.paraCliente(d.comprovante, req.user),
      comprovante_mime: arquivos.mimeDe(d.comprovante),
    });
  } catch (e) {
    console.error('GET /descontos/:id/comprovante:', e.message);
    res.status(500).json({ erro: e.message });
  }
});

router.post('/descontos', autenticar, exigir('financeiro'), async (req, res) => {
  try {
    const { id_motorista, tipo, descricao, valor, data_ref, comprovante, id_fechamento } = req.body || {};
    if (!val.validarUUID(id_motorista || '')) return res.status(400).json({ erro: 'Escolha o motorista.' });
    if (!TIPOS_DESCONTO.includes(tipo)) return res.status(400).json({ erro: 'Escolha o tipo do desconto.' });
    const texto = val.limpar(descricao || '', 300);
    if (texto.length < 5) return res.status(400).json({ erro: 'Descreva o motivo do desconto.' });
    const v = Number(valor);
    if (!isFinite(v) || v <= 0) return res.status(400).json({ erro: 'O valor precisa ser maior que zero.' });
    if (!val.validarData(data_ref)) return res.status(400).json({ erro: 'Informe a data de referência.' });
    if (comprovante && !midia.exigirMidia(res, comprovante, { rotulo: 'Comprovante', pdf: true })) return;
    if (id_fechamento && !val.validarUUID(id_fechamento)) return res.status(400).json({ erro: 'Fechamento inválido.' });

    const d = await one(
      `INSERT INTO descontos (id_motorista, id_fechamento, tipo, descricao, valor, data_ref, quinzena, comprovante, criado_por)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
       RETURNING *, valor::float, data_ref::text, criado_em::text`,
      [id_motorista, id_fechamento || null, tipo, texto, v, data_ref, quinzenaDe(data_ref),
       comprovante ? await arquivos.guardar(comprovante, { prefixo: 'desconto' }) : null, req.user.id]
    );

    await notif.avisarMotorista(id_motorista, 'desconto_lancado',
      `Novo desconto lançado: ${v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}`,
      texto, 'faturamento');
    await auditar(req, 'desconto_criado', { alvo_tipo: 'motorista', alvo_id: id_motorista, detalhe: `${texto} — ${v}` });
    res.status(201).json(d);
  } catch (e) {
    console.error('POST /descontos:', e.message);
    res.status(500).json({ erro: e.message });
  }
});

router.patch('/descontos/:id', autenticar, exigir('financeiro'), async (req, res) => {
  try {
    if (!val.validarUUID(req.params.id)) return res.status(400).json({ erro: 'Identificador inválido.' });
    const atual = await one('SELECT * FROM descontos WHERE id = $1', [req.params.id]);
    if (!atual) return res.status(404).json({ erro: 'Desconto não encontrado.' });

    const campos = [];
    const vals = [];
    if (req.body.descricao !== undefined) {
      const t = val.limpar(req.body.descricao, 300);
      if (t.length < 5) return res.status(400).json({ erro: 'Descreva o motivo do desconto.' });
      vals.push(t); campos.push(`descricao = $${vals.length}`);
    }
    if (req.body.valor !== undefined) {
      const v = Number(req.body.valor);
      if (!isFinite(v) || v <= 0) return res.status(400).json({ erro: 'O valor precisa ser maior que zero.' });
      vals.push(v); campos.push(`valor = $${vals.length}`);
    }
    if (req.body.tipo !== undefined) {
      if (!TIPOS_DESCONTO.includes(req.body.tipo)) return res.status(400).json({ erro: 'Tipo inválido.' });
      vals.push(req.body.tipo); campos.push(`tipo = $${vals.length}`);
    }
    if (req.body.status !== undefined) {
      if (!['ativo', 'cancelado', 'aplicado'].includes(req.body.status)) {
        return res.status(400).json({ erro: 'Status inválido.' });
      }
      vals.push(req.body.status); campos.push(`status = $${vals.length}`);
    }
    if (!campos.length) return res.status(400).json({ erro: 'Nada para atualizar.' });

    vals.push(req.params.id);
    const d = await one(
      `UPDATE descontos SET ${campos.join(', ')}, atualizado_em=NOW()
        WHERE id=$${vals.length} RETURNING *, valor::float, data_ref::text`,
      vals
    );
    if (req.body.status === 'cancelado') {
      await notif.avisarMotorista(d.id_motorista, 'desconto_cancelado',
        'Um desconto foi cancelado', d.descricao, 'faturamento');
    }
    res.json(d);
  } catch (e) {
    console.error('PATCH /descontos/:id:', e.message);
    res.status(500).json({ erro: e.message });
  }
});

router.post('/descontos/:id/contestar', autenticar, async (req, res) => {
  try {
    if (req.user.perfil !== 'motorista') return res.status(403).json({ erro: 'Apenas motoristas.' });
    const texto = val.limpar(req.body?.contestacao || '', 800);
    if (texto.length < 10) return res.status(400).json({ erro: 'Explique por que você discorda deste desconto.' });

    const d = await one('SELECT * FROM descontos WHERE id = $1', [req.params.id]);
    if (!d || d.id_motorista !== req.user.id) return res.status(404).json({ erro: 'Desconto não encontrado.' });
    if (d.status === 'cancelado') return res.status(400).json({ erro: 'Este desconto já foi cancelado.' });

    const atualizado = await one(
      `UPDATE descontos SET status='contestado', contestacao=$1, contestado_em=NOW(), atualizado_em=NOW()
        WHERE id=$2 RETURNING *, valor::float, data_ref::text`,
      [texto, req.params.id]
    );

    const equipe = await all(
      `SELECT id FROM usuarios WHERE ativo = true AND perfil = ANY($1::text[])`, [['admin', 'colaborador']]
    );
    const motorista = await one('SELECT nome FROM motoristas WHERE id = $1', [req.user.id]);
    for (const u of equipe) {
      await notif.avisar({
        dono_id: u.id, dono_tipo: 'usuario', tipo: 'desconto_contestado',
        titulo: `${motorista?.nome || 'Um motorista'} contestou um desconto`,
        mensagem: texto, secao: 'financeiro',
      });
    }
    res.json(atualizado);
  } catch (e) {
    console.error('POST /descontos/:id/contestar:', e.message);
    res.status(500).json({ erro: e.message });
  }
});

router.patch('/descontos/:id/responder', autenticar, exigir('financeiro'), async (req, res) => {
  try {
    const texto = val.limpar(req.body?.resposta || '', 800);
    if (texto.length < 2) return res.status(400).json({ erro: 'Escreva uma resposta.' });
    const manter = req.body?.manter !== false;   // por padrão o desconto continua valendo

    const d = await one('SELECT * FROM descontos WHERE id = $1', [req.params.id]);
    if (!d) return res.status(404).json({ erro: 'Desconto não encontrado.' });

    const atualizado = await one(
      `UPDATE descontos SET resposta=$1, respondido_em=NOW(), status=$2, atualizado_em=NOW()
        WHERE id=$3 RETURNING *, valor::float, data_ref::text`,
      [texto, manter ? 'ativo' : 'cancelado', req.params.id]
    );
    await notif.avisarMotorista(d.id_motorista, 'desconto_respondido',
      manter ? 'Sua contestação foi respondida — o desconto foi mantido' : 'Sua contestação foi aceita — desconto cancelado',
      texto, 'faturamento');
    res.json(atualizado);
  } catch (e) {
    console.error('PATCH /descontos/:id/responder:', e.message);
    res.status(500).json({ erro: e.message });
  }
});

// ══════════════════ ESPELHOS DE PAGAMENTO (PDF) ══════════════════

// GET /api/espelhos — motorista: os seus; admin: filtra por ?id_motorista=
router.get('/espelhos', autenticar, exigirLeituraDinheiro, async (req, res) => {
  try {
    const params = [];
    let where = '';
    if (req.user.perfil === 'motorista') {
      params.push(req.user.id);
      where = 'WHERE e.id_motorista = $1';
    } else if (req.query.id_motorista) {
      params.push(req.query.id_motorista);
      where = 'WHERE e.id_motorista = $1';
    }
    const lista = await all(
      `SELECT e.id, e.titulo, e.tamanho_kb, e.criado_em, e.id_motorista, m.nome AS motorista_nome
       FROM espelhos_pagamento e JOIN motoristas m ON m.id = e.id_motorista
       ${where} ORDER BY e.criado_em DESC`,
      params
    );
    res.json(lista);
  } catch (e) {
    console.error('GET /espelhos:', e.message);
    res.status(500).json({ erro: e.message });
  }
});

// GET /api/espelhos/:id/arquivo — baixa o PDF (dono ou admin)
router.get('/espelhos/:id/arquivo', autenticar, exigirLeituraDinheiro, async (req, res) => {
  try {
    const esp = await one('SELECT * FROM espelhos_pagamento WHERE id = $1', [req.params.id]);
    if (!esp) return res.status(404).json({ erro: 'Não encontrado.' });
    if (req.user.perfil === 'motorista' && esp.id_motorista !== req.user.id) {
      return res.status(403).json({ erro: 'Acesso negado.' });
    }
    res.json({
      titulo: esp.titulo,
      arquivo_pdf: arquivos.paraCliente(esp.arquivo_pdf, req.user),
      arquivo_pdf_mime: arquivos.mimeDe(esp.arquivo_pdf),
    });
  } catch (e) {
    res.status(500).json({ erro: e.message });
  }
});

// POST /api/espelhos — admin envia um PDF para um motorista
router.post('/espelhos', autenticar, exigir('espelhos'), async (req, res) => {
  try {
    const { id_motorista, titulo, arquivo_pdf } = req.body;
    if (!id_motorista || !titulo || !arquivo_pdf) {
      return res.status(400).json({ erro: 'Motorista, título e arquivo são obrigatórios.' });
    }
    if (!midia.exigirMidia(res, arquivo_pdf, { rotulo: 'Espelho', pdf: true })) return;
    // O tamanho é medido AQUI, antes de guardar: se o arquivo for para o R2, o
    // que fica na coluna é a referência, e `LENGTH` dela não diz nada.
    const tamanhoKb = Math.round((arquivo_pdf.length * 0.75) / 1024);
    const esp = await one(
      `INSERT INTO espelhos_pagamento (id_motorista, titulo, arquivo_pdf, tamanho_kb, enviado_por)
       VALUES ($1,$2,$3,$4,$5) RETURNING id, titulo, tamanho_kb, criado_em, id_motorista`,
      [id_motorista, titulo.trim(), await arquivos.guardar(arquivo_pdf, { prefixo: 'espelho' }),
       tamanhoKb, req.user.id]
    );
    res.status(201).json(esp);
  } catch (e) {
    console.error('POST /espelhos:', e.message);
    res.status(500).json({ erro: e.message });
  }
});

// DELETE /api/espelhos/:id — admin remove
router.delete('/espelhos/:id', autenticar, exigir('espelhos'), async (req, res) => {
  try {
    const esp = await one('SELECT arquivo_pdf FROM espelhos_pagamento WHERE id = $1', [req.params.id]);
    await run('DELETE FROM espelhos_pagamento WHERE id = $1', [req.params.id]);
    await arquivos.apagar(esp?.arquivo_pdf);
    res.json({ mensagem: 'Removido.' });
  } catch (e) {
    res.status(500).json({ erro: e.message });
  }
});

// ══════════════════ PEDIDO DE ESPELHO ══════════════════
//
// O motorista pede o espelho de um mês; o financeiro atende (anexando o PDF
// pelo caminho de sempre) ou recusa, dizendo por quê. Antes isso acontecia
// por WhatsApp e não ficava registrado em lugar nenhum: ninguém sabia quantos
// pedidos estavam abertos, nem há quanto tempo.

/** "AAAA-MM", nunca no futuro e não antes de 2020 (o sistema não tem dado). */
function referenciaValida(v) {
  const s = String(v || '').trim();
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(s)) return null;
  if (s < '2020-01' || s > mesAtual()) return null;
  return s;
}

/** Um ano é o teto de um pedido: além disso não é espelho, é histórico. */
const DIAS_MAX_PERIODO = 366;
const hojeISO = () => new Date().toISOString().slice(0, 10);

/**
 * O período pedido, conferido.
 *
 * O pedido nasceu por mês e passou a ser por DIA A DIA, escolhido no
 * calendário — quinzena, semana, mês inteiro. Aceita também o formato antigo
 * (`referencia: 'AAAA-MM'`), que vira o mês inteiro: cliente velho continua
 * funcionando enquanto não for atualizado.
 *
 * Devolve `{ inicio, fim }` ou `{ erro }` com a frase pronta para a tela.
 */
function periodoPedido(corpo) {
  const dia = (v) => (/^\d{4}-\d{2}-\d{2}$/.test(String(v || '')) ? String(v) : null);
  let inicio = dia(corpo?.periodo_inicio);
  let fim = dia(corpo?.periodo_fim);

  if (!inicio && !fim) {
    const ref = referenciaValida(corpo?.referencia);
    if (!ref) return { erro: 'Escolha no calendário de que dia a que dia você quer o espelho.' };
    const [ano, mes] = ref.split('-').map(Number);
    inicio = `${ref}-01`;
    fim = new Date(Date.UTC(ano, mes, 0)).toISOString().slice(0, 10); // último dia do mês
  }
  if (!inicio || !fim) return { erro: 'Escolha o primeiro e o último dia do período.' };
  if (inicio > fim) [inicio, fim] = [fim, inicio];  // clicou de trás para a frente

  if (fim > hojeISO()) return { erro: 'Não dá para pedir espelho de um período que ainda não terminou.' };
  if (inicio < '2020-01-01') return { erro: 'Escolha um período a partir de 2020.' };

  const dias = Math.round((Date.parse(fim) - Date.parse(inicio)) / 86400000) + 1;
  if (dias > DIAS_MAX_PERIODO) return { erro: 'O período é longo demais — peça no máximo um ano por vez.' };

  return { inicio, fim, dias };
}

const COLUNAS_SOLIC = `s.id, s.id_motorista, s.referencia, s.observacao, s.status,
                       s.resposta, s.id_espelho, s.atendida_em::text, s.criado_em::text,
                       s.periodo_inicio::text AS periodo_inicio,
                       s.periodo_fim::text    AS periodo_fim`;

/** Pendências demais é sinal de engano, não de necessidade. */
const MAX_PEDIDOS_ABERTOS = 6;

// POST /api/espelhos/solicitacoes — só o motorista pede, e só para si
router.post('/espelhos/solicitacoes', autenticar, async (req, res) => {
  try {
    if (req.user.perfil !== 'motorista') {
      return res.status(403).json({ erro: 'Só o motorista pede o próprio espelho.' });
    }

    const periodo = periodoPedido(req.body);
    if (periodo.erro) return res.status(400).json({ erro: periodo.erro });
    // `referencia` continua existindo, com o mês do primeiro dia: é o que os
    // pedidos antigos usam e o que dá nome ao pedido na lista.
    const referencia = periodo.inicio.slice(0, 7);

    const abertos = await one(
      `SELECT COUNT(*)::int AS n FROM solicitacoes_espelho
        WHERE id_motorista = $1 AND status = 'pendente'`,
      [req.user.id]
    );
    if ((abertos?.n || 0) >= MAX_PEDIDOS_ABERTOS) {
      return res.status(400).json({
        erro: `Você já tem ${abertos.n} pedidos aguardando resposta. Espere o financeiro responder antes de pedir outro.`,
      });
    }

    const observacao = req.body?.observacao ? val.limpar(req.body.observacao, 400) : null;

    // Dois pedidos abertos não podem cobrir o mesmo dia. A 1ª e a 2ª quinzena
    // de agosto são pedidos diferentes e convivem; o mesmo intervalo pedido
    // duas vezes é engano, e o financeiro receberia a fila dobrada.
    const conflito = await one(
      `SELECT periodo_inicio::text AS ini, periodo_fim::text AS fim
         FROM solicitacoes_espelho
        WHERE id_motorista = $1 AND status = 'pendente'
          AND periodo_inicio <= $3 AND periodo_fim >= $2
        LIMIT 1`,
      [req.user.id, periodo.inicio, periodo.fim]
    );
    if (conflito) {
      const br = (d) => String(d).split('-').reverse().join('/');
      return res.status(409).json({
        erro: `Você já tem um pedido aguardando resposta que cobre esses dias (${br(conflito.ini)} a ${br(conflito.fim)}).`,
      });
    }

    const pedido = await one(
      `INSERT INTO solicitacoes_espelho
         (id_motorista, referencia, observacao, periodo_inicio, periodo_fim)
       VALUES ($1,$2,$3,$4,$5)
       RETURNING id, referencia, observacao, status, criado_em::text,
                 periodo_inicio::text AS periodo_inicio, periodo_fim::text AS periodo_fim`,
      [req.user.id, referencia, observacao, periodo.inicio, periodo.fim]
    );

    // Quem cuida do dinheiro precisa saber que há um pedido esperando.
    const equipe = await all(
      `SELECT id FROM usuarios WHERE ativo = true AND perfil = ANY($1::text[])`,
      [['admin', 'colaborador']]
    );
    const motorista = await one('SELECT nome FROM motoristas WHERE id = $1', [req.user.id]);
    const br = (d) => String(d).split('-').reverse().join('/');
    const periodoEmTexto = `${br(periodo.inicio)} a ${br(periodo.fim)}`;
    for (const u of equipe) {
      await notif.avisar({
        dono_id: u.id, dono_tipo: 'usuario', tipo: 'espelho_solicitado',
        titulo: `${motorista?.nome || 'Um motorista'} pediu o espelho de ${periodoEmTexto}`,
        mensagem: observacao || null,
        secao: 'financeiro',
      });
    }

    await auditar(req, 'espelho_solicitado', {
      alvo_tipo: 'motorista', alvo_id: req.user.id, detalhe: periodoEmTexto,
    });

    res.status(201).json(pedido);
  } catch (e) {
    console.error('POST /espelhos/solicitacoes:', e.message);
    res.status(500).json({ erro: e.message });
  }
});

// GET /api/espelhos/solicitacoes — motorista: os seus; escritório: todos
router.get('/espelhos/solicitacoes', autenticar, exigirLeituraDinheiro, async (req, res) => {
  try {
    const params = [];
    const conds = [];

    if (req.user.perfil === 'motorista') {
      params.push(req.user.id);
      conds.push(`s.id_motorista = $${params.length}`);
    } else if (req.query.id_motorista) {
      params.push(req.query.id_motorista);
      conds.push(`s.id_motorista = $${params.length}`);
    }
    if (req.query.status) {
      params.push(String(req.query.status));
      conds.push(`s.status = $${params.length}`);
    }

    const lista = await all(
      `SELECT ${COLUNAS_SOLIC}, m.nome AS motorista_nome
         FROM solicitacoes_espelho s
         JOIN motoristas m ON m.id = s.id_motorista
        ${conds.length ? 'WHERE ' + conds.join(' AND ') : ''}
        ORDER BY s.status = 'pendente' DESC, s.criado_em DESC
        LIMIT 200`,
      params
    );
    res.json(lista);
  } catch (e) {
    console.error('GET /espelhos/solicitacoes:', e.message);
    res.status(500).json({ erro: e.message });
  }
});

// PATCH /api/espelhos/solicitacoes/:id — o financeiro responde
router.patch('/espelhos/solicitacoes/:id', autenticar, exigir('espelhos'), async (req, res) => {
  try {
    if (!val.validarUUID(req.params.id)) return res.status(400).json({ erro: 'Pedido inválido.' });

    const status = String(req.body?.status || '');
    if (!['atendida', 'recusada'].includes(status)) {
      return res.status(400).json({ erro: 'Responda com "atendida" ou "recusada".' });
    }

    const resposta = req.body?.resposta ? val.limpar(req.body.resposta, 400) : null;
    if (status === 'recusada' && !resposta) {
      return res.status(400).json({ erro: 'Diga o motivo da recusa — o motorista precisa saber o que fazer.' });
    }

    const pedido = await one('SELECT * FROM solicitacoes_espelho WHERE id = $1', [req.params.id]);
    if (!pedido) return res.status(404).json({ erro: 'Pedido não encontrado.' });
    if (pedido.status !== 'pendente') {
      return res.status(409).json({ erro: 'Este pedido já foi respondido.' });
    }

    // O espelho anexado, quando houver, tem de ser do MESMO motorista —
    // senão um clique errado manda o pagamento de um para a tela de outro.
    let idEspelho = null;
    if (req.body?.id_espelho) {
      if (!val.validarUUID(req.body.id_espelho)) {
        return res.status(400).json({ erro: 'Espelho inválido.' });
      }
      const esp = await one('SELECT id, id_motorista FROM espelhos_pagamento WHERE id = $1', [req.body.id_espelho]);
      if (!esp) return res.status(404).json({ erro: 'Espelho não encontrado.' });
      if (esp.id_motorista !== pedido.id_motorista) {
        return res.status(400).json({ erro: 'Esse espelho é de outro motorista.' });
      }
      idEspelho = esp.id;
    }

    const atualizado = await one(
      `UPDATE solicitacoes_espelho
          SET status = $2, resposta = $3, id_espelho = $4,
              atendida_por = $5, atendida_em = NOW()
        WHERE id = $1
        RETURNING id, referencia, status, resposta, id_espelho, atendida_em::text`,
      [pedido.id, status, resposta, idEspelho, req.user.id]
    );

    // O aviso diz o período pedido, e não o mês: quem pediu a 2ª quinzena
    // precisa saber que é dela que se está falando. Pedido antigo, sem
    // período, continua sendo dito pelo mês.
    const br = (d) => String(d).split('-').reverse().join('/');
    const periodoEmTexto = pedido.periodo_inicio && pedido.periodo_fim
      ? `${br(pedido.periodo_inicio.toISOString?.().slice(0, 10) || pedido.periodo_inicio)} a ` +
        `${br(pedido.periodo_fim.toISOString?.().slice(0, 10) || pedido.periodo_fim)}`
      : pedido.referencia;

    await notif.avisarMotorista(
      pedido.id_motorista,
      status === 'atendida' ? 'espelho_enviado' : 'espelho_recusado',
      status === 'atendida'
        ? `O espelho de ${periodoEmTexto} está disponível`
        : `O pedido do espelho de ${periodoEmTexto} não foi atendido`,
      resposta,
      'faturamento'
    );

    await auditar(req, 'espelho_solicitacao_respondida', {
      alvo_tipo: 'motorista', alvo_id: pedido.id_motorista,
      detalhe: `${periodoEmTexto} → ${status}`,
    });

    res.json(atualizado);
  } catch (e) {
    console.error('PATCH /espelhos/solicitacoes/:id:', e.message);
    res.status(500).json({ erro: e.message });
  }
});

// ══════════════════ CONTEÚDO EDITÁVEL (Treinamentos, Política de Valores, Sobre a Empresa) ══════════════════
const CHAVES_CONTEUDO = ['treinamentos', 'sobre_empresa', 'politica_valores_last', 'politica_valores_first'];

// GET /api/conteudo/:chave — qualquer usuário autenticado pode ler
router.get('/conteudo/:chave', autenticar, async (req, res) => {
  try {
    const { chave } = req.params;
    if (!CHAVES_CONTEUDO.includes(chave)) return res.status(404).json({ erro: 'Conteúdo não encontrado.' });
    const row = await one('SELECT valor, atualizado_em FROM config WHERE chave = $1', [chave]);
    res.json({ chave, valor: row?.valor || '', atualizado_em: row?.atualizado_em || null });
  } catch (e) {
    res.status(500).json({ erro: e.message });
  }
});

// PATCH /api/conteudo/:chave — só admin/operador edita
router.patch('/conteudo/:chave', autenticar, exigir('treinamentos'), async (req, res) => {
  try {
    const { chave } = req.params;
    if (!CHAVES_CONTEUDO.includes(chave)) return res.status(404).json({ erro: 'Conteúdo não encontrado.' });
    const { valor } = req.body;
    await run(
      `INSERT INTO config (chave, valor, atualizado_em) VALUES ($1,$2,NOW())
       ON CONFLICT (chave) DO UPDATE SET valor=$2, atualizado_em=NOW()`,
      [chave, valor || '']
    );
    res.json({ mensagem: 'Conteúdo salvo.' });
  } catch (e) {
    res.status(500).json({ erro: e.message });
  }
});

module.exports = router;
