// backend/routes/fechamentos.js
const router = require('express').Router();
const { one, all, run } = require('../db/index');
const { autenticar, adminOuOperador } = require('../middleware/auth');
const { exigir, pode } = require('../lib/permissoes');
const val = require('../lib/validacao');
const seg = require('../lib/seguranca');
const { podeVerCompleto } = require('../lib/acesso');

const MAX_ANEXO_CHARS = 7 * 1024 * 1024; // ~5MB de arquivo em base64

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
    for (const op of operacoes) {
      op.valores = await all(
        'SELECT * FROM operacao_valores WHERE id_operacao = $1 ORDER BY valor_diaria',
        [op.id]
      );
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
    const mot = await one('SELECT id_operacao FROM motoristas WHERE id = $1', [req.user.id]);
    if (!mot?.id_operacao) {
      return res.json(null);
    }
    const op = await one('SELECT * FROM operacoes WHERE id = $1', [mot.id_operacao]);
    if (!op) return res.json(null);
    op.valores = await all(
      'SELECT * FROM operacao_valores WHERE id_operacao = $1 ORDER BY valor_diaria',
      [op.id]
    );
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

// ══════════════════ FECHAMENTOS (calculadora → aprovação) ══════════════════

// O CPF do motorista vive cifrado; aqui ele é decifrado e mascarado conforme o
// perfil de quem consulta, igual ao resto do sistema.
function comCpf(f, user) {
  if (!f) return f;
  const cpf = seg.decifrar(f.motorista_cpf_enc) || f.motorista_cpf || null;
  delete f.motorista_cpf_enc;
  f.motorista_cpf = podeVerCompleto(user, f.id_motorista) ? cpf : seg.mascararCpf(cpf);
  return f;
}

// Leitura de dinheiro do motorista. O próprio motorista sempre vê o que é dele;
// entre os perfis internos, só quem tem a permissão. Esconder o botão no menu
// não bastaria — sem isto, o operador ainda conseguiria consultar pela URL.
function exigirLeituraDinheiro(req, res, next) {
  if (req.user?.perfil === 'motorista') return next();
  if (pode(req.user?.perfil, 'fechamentos')) return next();
  return res.status(403).json({ erro: 'Seu perfil não tem acesso a valores de motorista.' });
}

// GET /api/fechamentos — motorista vê os seus; admin/colaborador veem todos
router.get('/fechamentos', autenticar, exigirLeituraDinheiro, async (req, res) => {
  try {
    const { status, mes, id_motorista } = req.query;
    const params = [];
    const conds = [];

    if (req.user.perfil === 'motorista') {
      params.push(req.user.id);
      conds.push(`f.id_motorista = $${params.length}`);
    } else if (id_motorista) {
      params.push(id_motorista);
      conds.push(`f.id_motorista = $${params.length}`);
    }
    if (status) { params.push(status); conds.push(`f.status = $${params.length}`); }
    if (mes)    { params.push(mes);    conds.push(`f.mes_ref = $${params.length}`); }

    const where = conds.length ? 'WHERE ' + conds.join(' AND ') : '';
    const lista = await all(
      `SELECT f.*, f.valor_total::float,
              f.periodo_inicio::text AS periodo_inicio, f.periodo_fim::text AS periodo_fim,
              m.nome AS motorista_nome, m.cpf AS motorista_cpf, m.cpf_enc AS motorista_cpf_enc,
              m.preferencia_pagamento,
              (SELECT COUNT(*)::int FROM fechamento_itens WHERE id_fechamento = f.id) AS total_itens,
              -- Como o motorista pediu para receber: vem do que ele marcou em
              -- cada rota. Se misturou, os dois aparecem.
              (SELECT ARRAY_AGG(DISTINCT COALESCE(tipo_solicitacao,'quinzenal'))
                 FROM fechamento_itens WHERE id_fechamento = f.id) AS tipos_solicitacao,
              -- Intervalo real das viagens lançadas, para conferir contra o período informado
              (SELECT MIN(data_viagem)::text FROM fechamento_itens WHERE id_fechamento = f.id) AS primeira_viagem,
              (SELECT MAX(data_viagem)::text FROM fechamento_itens WHERE id_fechamento = f.id) AS ultima_viagem
       FROM fechamentos f
       JOIN motoristas m ON m.id = f.id_motorista
       ${where}
       ORDER BY f.mes_ref DESC, f.criado_em DESC`,
      params
    );
    res.json(lista.map(f => comCpf(f, req.user)));
  } catch (e) {
    console.error('GET /fechamentos:', e.message);
    res.status(500).json({ erro: e.message });
  }
});

// GET /api/fechamentos/atual — motorista: pega (ou cria) o rascunho do mês corrente, com itens
router.get('/fechamentos/atual', autenticar, async (req, res) => {
  try {
    if (req.user.perfil !== 'motorista') {
      return res.status(403).json({ erro: 'Apenas motoristas.' });
    }
    const mes = req.query.mes || mesAtual();
    // As colunas de data vêm com ::text de propósito: sem isso o driver devolve
    // um objeto Date do JS e a tela mostrava "Tue Sep 01" no lugar de 01/09/2026.
    const COLUNAS_FECH = `id, id_motorista, mes_ref, status, valor_total::float,
                          obs_admin, enviado_em::text, analisado_em::text,
                          periodo_inicio::text, periodo_fim::text,
                          criado_em::text, atualizado_em::text`;
    let fech = await one(
      `SELECT ${COLUNAS_FECH} FROM fechamentos WHERE id_motorista = $1 AND mes_ref = $2`,
      [req.user.id, mes]
    );
    if (!fech) {
      fech = await one(
        `INSERT INTO fechamentos (id_motorista, mes_ref) VALUES ($1,$2) RETURNING ${COLUNAS_FECH}`,
        [req.user.id, mes]
      );
    }
    const itens = await all(
      'SELECT * FROM fechamento_itens WHERE id_fechamento = $1 ORDER BY data_viagem',
      [fech.id]
    );
    fech.valor_total = parseFloat(fech.valor_total);
    fech.itens = itens.map(i => ({ ...i, valor_frete: parseFloat(i.valor_frete), valor_pedagio: parseFloat(i.valor_pedagio) }));
    res.json(fech);
  } catch (e) {
    console.error('GET /fechamentos/atual:', e.message);
    res.status(500).json({ erro: e.message });
  }
});

// GET /api/fechamentos/:id — detalhe (admin ou dono)
router.get('/fechamentos/:id', autenticar, exigirLeituraDinheiro, async (req, res) => {
  try {
    const fech = await one(
      `SELECT f.*, f.valor_total::float,
              f.periodo_inicio::text AS periodo_inicio, f.periodo_fim::text AS periodo_fim,
              m.nome AS motorista_nome, m.cpf AS motorista_cpf, m.cpf_enc AS motorista_cpf_enc,
              m.preferencia_pagamento
       FROM fechamentos f JOIN motoristas m ON m.id = f.id_motorista WHERE f.id = $1`,
      [req.params.id]
    );
    if (!fech) return res.status(404).json({ erro: 'Fechamento não encontrado.' });
    if (req.user.perfil === 'motorista' && fech.id_motorista !== req.user.id) {
      return res.status(403).json({ erro: 'Acesso negado.' });
    }
    const itens = await all(
      'SELECT * FROM fechamento_itens WHERE id_fechamento = $1 ORDER BY data_viagem',
      [fech.id]
    );
    fech.itens = itens.map(i => ({ ...i, valor_frete: parseFloat(i.valor_frete), valor_pedagio: parseFloat(i.valor_pedagio) }));
    res.json(comCpf(fech, req.user));
  } catch (e) {
    console.error('GET /fechamentos/:id:', e.message);
    res.status(500).json({ erro: e.message });
  }
});

// POST /api/fechamentos/:id/itens — motorista adiciona uma rota (com pedágio + comprovante opcional)
router.post('/fechamentos/:id/itens', autenticar, async (req, res) => {
  try {
    if (req.user.perfil !== 'motorista') {
      return res.status(403).json({ erro: 'Apenas motoristas.' });
    }
    const { id } = req.params;
    const fech = await one('SELECT * FROM fechamentos WHERE id = $1', [id]);
    if (!fech || fech.id_motorista !== req.user.id) {
      return res.status(404).json({ erro: 'Fechamento não encontrado.' });
    }
    if (fech.status !== 'rascunho') {
      return res.status(400).json({ erro: 'Este fechamento já foi enviado e não pode mais ser editado.' });
    }

    const { data_viagem, tipo_solicitacao, valor_frete, valor_pedagio, comprovante_pedagio, observacoes } = req.body;
    if (!data_viagem || valor_frete == null) {
      return res.status(400).json({ erro: 'Data e valor do frete são obrigatórios.' });
    }
    if (!['semanal', 'quinzenal'].includes(tipo_solicitacao)) {
      return res.status(400).json({ erro: 'Informe o tipo de solicitação: semanal ou quinzenal.' });
    }
    if (comprovante_pedagio && comprovante_pedagio.length > MAX_ANEXO_CHARS) {
      return res.status(400).json({ erro: 'Comprovante muito grande (máx. ~5MB).' });
    }

    const item = await one(
      `INSERT INTO fechamento_itens (id_fechamento, data_viagem, tipo_solicitacao, valor_frete, valor_pedagio, comprovante_pedagio, observacoes)
       VALUES ($1,$2,$3,$4,$5,$6,$7)
       RETURNING *, valor_frete::float, valor_pedagio::float`,
      [id, data_viagem, tipo_solicitacao, valor_frete, valor_pedagio || 0, comprovante_pedagio || null, observacoes || null]
    );

    await recalcularTotal(id);
    res.status(201).json(item);
  } catch (e) {
    console.error('POST /fechamentos/:id/itens:', e.message);
    res.status(500).json({ erro: e.message });
  }
});

// DELETE /api/fechamentos/itens/:itemId — motorista remove um item (só se ainda rascunho)
router.delete('/fechamentos/itens/:itemId', autenticar, async (req, res) => {
  try {
    const item = await one('SELECT * FROM fechamento_itens WHERE id = $1', [req.params.itemId]);
    if (!item) return res.status(404).json({ erro: 'Item não encontrado.' });
    const fech = await one('SELECT * FROM fechamentos WHERE id = $1', [item.id_fechamento]);
    if (req.user.perfil === 'motorista' && fech.id_motorista !== req.user.id) {
      return res.status(403).json({ erro: 'Acesso negado.' });
    }
    if (fech.status !== 'rascunho') {
      return res.status(400).json({ erro: 'Este fechamento já foi enviado e não pode mais ser editado.' });
    }
    await run('DELETE FROM fechamento_itens WHERE id = $1', [req.params.itemId]);
    await recalcularTotal(fech.id);
    res.json({ mensagem: 'Removido.' });
  } catch (e) {
    console.error('DELETE /fechamentos/itens/:itemId:', e.message);
    res.status(500).json({ erro: e.message });
  }
});

// PATCH /api/fechamentos/:id/periodo — motorista informa de quando até quando
// é este fechamento. É o que faltava para o financeiro saber a que dias o valor
// se refere sem precisar abrir item por item.
router.patch('/fechamentos/:id/periodo', autenticar, async (req, res) => {
  try {
    if (req.user.perfil !== 'motorista') return res.status(403).json({ erro: 'Apenas motoristas.' });

    const v = val.validar(req.body, {
      periodo_inicio: { obrigatorio: true, tipo: 'data' },
      periodo_fim:    { obrigatorio: true, tipo: 'data' },
    });
    if (!v.ok) return res.status(400).json({ erro: v.mensagem, campos: v.erros });
    if (v.dados.periodo_fim < v.dados.periodo_inicio) {
      return res.status(400).json({ erro: 'A data final não pode ser anterior à inicial.' });
    }
    // Um "período" de meses não é fechamento, é erro de digitação.
    const dias = (new Date(v.dados.periodo_fim) - new Date(v.dados.periodo_inicio)) / 86400000;
    if (dias > 62) return res.status(400).json({ erro: 'O período não pode passar de dois meses.' });

    const fech = await one('SELECT id_motorista, status FROM fechamentos WHERE id = $1', [req.params.id]);
    if (!fech || fech.id_motorista !== req.user.id) return res.status(404).json({ erro: 'Fechamento não encontrado.' });
    if (fech.status !== 'rascunho') return res.status(400).json({ erro: 'Este fechamento já foi enviado e não pode mais ser alterado.' });

    const f = await one(
      `UPDATE fechamentos SET periodo_inicio = $1, periodo_fim = $2, atualizado_em = NOW()
        WHERE id = $3 RETURNING periodo_inicio::text AS periodo_inicio, periodo_fim::text AS periodo_fim`,
      [v.dados.periodo_inicio, v.dados.periodo_fim, req.params.id]
    );
    res.json(f);
  } catch (e) {
    console.error('PATCH /fechamentos/:id/periodo:', e.message);
    res.status(500).json({ erro: 'Erro interno.' });
  }
});

// POST /api/fechamentos/:id/enviar — motorista envia para análise (rascunho → enviado)
router.post('/fechamentos/:id/enviar', autenticar, async (req, res) => {
  try {
    if (req.user.perfil !== 'motorista') {
      return res.status(403).json({ erro: 'Apenas motoristas.' });
    }
    const fech = await one('SELECT * FROM fechamentos WHERE id = $1', [req.params.id]);
    if (!fech || fech.id_motorista !== req.user.id) {
      return res.status(404).json({ erro: 'Fechamento não encontrado.' });
    }
    if (fech.status !== 'rascunho') {
      return res.status(400).json({ erro: 'Este fechamento já foi enviado.' });
    }
    const itens = await all('SELECT id, data_viagem FROM fechamento_itens WHERE id_fechamento = $1 ORDER BY data_viagem', [fech.id]);
    if (!itens.length) {
      return res.status(400).json({ erro: 'Adicione ao menos uma rota antes de enviar.' });
    }

    // Se o motorista não informou o período, usa o intervalo real das viagens —
    // melhor um período correto preenchido sozinho do que campo vazio chegando
    // no financeiro.
    const ini = fech.periodo_inicio || itens[0].data_viagem;
    const fim = fech.periodo_fim    || itens[itens.length - 1].data_viagem;

    const atualizado = await one(
      `UPDATE fechamentos SET status='enviado', enviado_em=NOW(), atualizado_em=NOW(),
              periodo_inicio = $2, periodo_fim = $3
        WHERE id=$1 RETURNING *, valor_total::float,
                  periodo_inicio::text AS periodo_inicio, periodo_fim::text AS periodo_fim`,
      [fech.id, ini, fim]
    );
    res.json(atualizado);
  } catch (e) {
    console.error('POST /fechamentos/:id/enviar:', e.message);
    res.status(500).json({ erro: e.message });
  }
});

// PATCH /api/fechamentos/:id/status — admin avança o fluxo (enviado→em_analise→aprovado/reprovado)
router.patch('/fechamentos/:id/status', autenticar, exigir('fechamentos'), async (req, res) => {
  try {
    const { status, obs_admin } = req.body;
    const validos = ['em_analise', 'aprovado', 'reprovado'];
    if (!validos.includes(status)) {
      return res.status(400).json({ erro: 'Status inválido.' });
    }
    const atualizado = await one(
      `UPDATE fechamentos SET
         status=$1, obs_admin=COALESCE($2,obs_admin),
         analisado_em=CASE WHEN $1 IN ('aprovado','reprovado') THEN NOW() ELSE analisado_em END,
         analisado_por=CASE WHEN $1 IN ('aprovado','reprovado') THEN $3 ELSE analisado_por END,
         atualizado_em=NOW()
       WHERE id=$4 RETURNING *, valor_total::float`,
      [status, obs_admin || null, req.user.id, req.params.id]
    );
    if (!atualizado) return res.status(404).json({ erro: 'Fechamento não encontrado.' });

    // Aprovado → cria (ou atualiza) o lançamento correspondente em Financeiro, pra aparecer no Meu Faturamento
    if (status === 'aprovado') {
      const jaExiste = await one('SELECT id FROM financeiro WHERE id_fechamento = $1', [atualizado.id]);
      if (jaExiste) {
        await run('UPDATE financeiro SET valor=$1 WHERE id=$2', [atualizado.valor_total, jaExiste.id]);
      } else {
        await run(
          `INSERT INTO financeiro (tipo, categoria, descricao, valor, data, id_motorista, status, id_fechamento)
           VALUES ('receita','Fechamento de rotas',$1,$2,CURRENT_DATE,$3,'pendente',$4)`,
          [`Fechamento ${atualizado.mes_ref}`, atualizado.valor_total, atualizado.id_motorista, atualizado.id]
        );
      }
    }

    res.json(atualizado);
  } catch (e) {
    console.error('PATCH /fechamentos/:id/status:', e.message);
    res.status(500).json({ erro: e.message });
  }
});

async function recalcularTotal(idFechamento) {
  const r = await one(
    `SELECT COALESCE(SUM(valor_frete + valor_pedagio),0)::float AS total
     FROM fechamento_itens WHERE id_fechamento = $1`,
    [idFechamento]
  );
  await run('UPDATE fechamentos SET valor_total=$1, atualizado_em=NOW() WHERE id=$2', [r.total, idFechamento]);
}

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
    res.json({ titulo: esp.titulo, arquivo_pdf: esp.arquivo_pdf });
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
    if (arquivo_pdf.length > MAX_ANEXO_CHARS) {
      return res.status(400).json({ erro: 'Arquivo muito grande (máx. ~5MB).' });
    }
    const tamanhoKb = Math.round((arquivo_pdf.length * 0.75) / 1024);
    const esp = await one(
      `INSERT INTO espelhos_pagamento (id_motorista, titulo, arquivo_pdf, tamanho_kb, enviado_por)
       VALUES ($1,$2,$3,$4,$5) RETURNING id, titulo, tamanho_kb, criado_em, id_motorista`,
      [id_motorista, titulo.trim(), arquivo_pdf, tamanhoKb, req.user.id]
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
    await run('DELETE FROM espelhos_pagamento WHERE id = $1', [req.params.id]);
    res.json({ mensagem: 'Removido.' });
  } catch (e) {
    res.status(500).json({ erro: e.message });
  }
});

module.exports = router;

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
