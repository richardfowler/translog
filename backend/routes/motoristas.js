// backend/routes/motoristas.js
const { erroInterno } = require('../lib/erroInterno');
const router = require('express').Router();
const { pool, one, all, run } = require('../db/index');
const { autenticar, adminOuOperador, suporteMotorista, auditar, podeVerCompleto } = require('../middleware/auth');
const seg = require('../lib/seguranca');
const val = require('../lib/validacao');
const { prepararMotorista, COLUNAS_SENSIVEIS } = require('../lib/apresentacao');
const { exigir, pode } = require('../lib/permissoes');
const notif = require('../lib/notificacoes');
const midia = require('../lib/midia');
const arquivos = require('../lib/arquivos');
const indicacoes = require('../lib/indicacoes');

// Módulos de treinamento em vigor — usado tanto no progresso quanto no cálculo
// de pendências que aparece no card de cada motorista.
const MODULOS_VALIDOS = ['inicio', 'epis', 'patio', 'pnr', 'extravios'];


// GET /api/motoristas
// GET /api/motoristas/exportar — admin: baixa a relação de motoristas em CSV (abre direto no Excel)
router.get('/motoristas/exportar', autenticar, adminOuOperador, async (req, res) => {
  try {
    const dados = await all(`
      SELECT m.id, m.nome, m.cpf, m.cpf_enc, m.telefone, m.telefone_enc, m.email, m.cidade_base, m.status,
             m.tipo_motorista, m.preferencia_pagamento,
             o.nome AS operacao, d.numero_cnh, d.numero_cnh_enc, d.categoria_cnh,
             d.validade_cnh::text, d.validade_toxicologico::text,
             m.criado_em::text
      FROM motoristas m
      LEFT JOIN operacoes o ON o.id = m.id_operacao
      LEFT JOIN documentos d ON d.id_motorista = m.id
      ORDER BY m.nome
    `);

    const cab = ['Nome','CPF','Telefone','E-mail','Cidade','Status','Tipo','Preferência de Pagamento','Operação','CNH','Categoria CNH','Validade CNH','Validade Toxicológico','Cadastrado em'];
    const linhaCSV = arr => arr.map(v => {
      const s = (v === null || v === undefined) ? '' : String(v);
      return /[";\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
    }).join(';');

    // A planilha carrega CPF e CNH em claro — por isso a exportação é só de
    // admin e fica registrada na auditoria, com quantas pessoas foram expostas.
    await auditar(req, 'exportou_csv_motoristas', { detalhe: `${dados.length} motorista(s)` });

    const linhas = [linhaCSV(cab)];
    dados.map(m => prepararMotorista(m, req.user)).forEach(m => linhas.push(linhaCSV([
      m.nome, m.cpf, m.telefone, m.email || '', m.cidade_base, m.status,
      m.tipo_motorista, m.preferencia_pagamento, m.operacao || '',
      m.numero_cnh || '', m.categoria_cnh || '',
      m.validade_cnh ? m.validade_cnh.slice(0,10) : '',
      m.validade_toxicologico ? m.validade_toxicologico.slice(0,10) : '',
      m.criado_em ? m.criado_em.slice(0,10) : '',
    ])));

    const csv = '\uFEFF' + linhas.join('\r\n'); // BOM garante acentos corretos no Excel
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="motoristas_${new Date().toISOString().slice(0,10)}.csv"`);
    res.send(csv);
  } catch (e) {
    res.status(500).json({ erro: erroInterno(req, e) });
  }
});

router.get('/motoristas', autenticar, async (req, res) => {
  try {
    if (req.user.perfil === 'motorista') {
      const m = await one(
        `SELECT m.id, m.nome, m.email, m.cidade_base, m.cep, m.endereco, m.status,
                m.tipo_motorista, m.dias_esporadico, m.obs_esporadico, m.obs_admin_esporadico,
                m.preferencia_pagamento, m.id_operacao, m.id_hub_first, m.totp_ativo, m.criado_em::text,
                ${COLUNAS_SENSIVEIS},
                d.numero_cnh, d.numero_cnh_enc, d.categoria_cnh,
                d.validade_cnh::text, d.validade_toxicologico::text,
                o.nome AS operacao, COALESCE(o.tipo,'last') AS operacao_tipo,
                hb.cod_hub, hb.cidade_hub AS hub_cidade, hb.uf AS hub_uf
         FROM motoristas m
         LEFT JOIN documentos d ON d.id_motorista = m.id
         LEFT JOIN operacoes  o  ON o.id  = m.id_operacao
         LEFT JOIN hubs_first hb ON hb.id = m.id_hub_first
         WHERE m.id = $1`,
        [req.user.id]
      );
      return res.json({ total: 1, pagina: 1, dados: m ? [prepararMotorista(m, req.user)] : [] });
    }

    const { busca, status, grupo, page = 1, limit = 20 } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);
    const params = [];
    const conds  = [];

    if (status) {
      params.push(status);
      conds.push(`m.status = $${params.length}`);
    }
    if (grupo) {
      params.push(grupo === 'Last' ? 'Last%' : grupo);
      conds.push(grupo === 'Last'
        ? `EXISTS (SELECT 1 FROM operacoes o WHERE o.id = m.id_operacao AND o.nome LIKE $${params.length})`
        : `EXISTS (SELECT 1 FROM operacoes o WHERE o.id = m.id_operacao AND o.nome = $${params.length})`
      );
    }
    if (busca) {
      // Nome e cidade continuam com busca parcial. CPF e telefone estão cifrados,
      // então busca parcial neles deixou de existir — o que casa é o índice cego,
      // com o número completo. É menos cômodo e bem mais seguro: nem o banco nem
      // uma consulta solta conseguem varrer CPF por prefixo.
      const termo = val.limpar(busca, 120);
      params.push(`%${termo}%`);
      const n = params.length;
      const alt = [`m.nome ILIKE $${n}`, `COALESCE(m.email,'') ILIKE $${n}`, `m.cidade_base ILIKE $${n}`,
        // Também pelo hub do First: olhando a malha, a pergunta que se faz é
        // "quem eu tenho saindo de Uberlândia?" — pelo código ou pela cidade.
        `EXISTS (SELECT 1 FROM hubs_first h WHERE h.id = m.id_hub_first
                   AND (h.cod_hub ILIKE $${n} OR h.cidade_hub ILIKE $${n}))`];

      const d = val.digitos(termo);
      if (d.length >= 10) {
        params.push(seg.indice(d));
        alt.push(`m.cpf_hash = $${params.length}`, `m.telefone_hash = $${params.length}`);
        params.push(d);
        alt.push(`m.cpf = $${params.length}`, `m.telefone = $${params.length}`);  // linhas ainda não migradas
      }
      conds.push(`(${alt.join(' OR ')})`);
    }

    const where = conds.length ? 'WHERE ' + conds.join(' AND ') : '';

    const countParams = [...params];
    const countRow = await one(
      `SELECT COUNT(*)::int as total FROM motoristas m ${where}`,
      countParams
    );

    params.push(MODULOS_VALIDOS);
    const pMod = params.length;
    params.push(parseInt(limit), offset);
    const dados = await all(
      `SELECT m.id, m.nome, m.email, m.cidade_base, m.status,
              m.tipo_motorista, m.dias_esporadico,
              m.criado_em::text,
              ${COLUNAS_SENSIVEIS},
              d.validade_cnh::text, d.validade_toxicologico::text,
              v.placa, v.modelo, v.tipo_veiculo,
              o.nome AS operacao, COALESCE(o.tipo,'last') AS operacao_tipo,
              hb.cod_hub, hb.cidade_hub AS hub_cidade, hb.uf AS hub_uf,
              -- Pendências mostradas no card (subqueries evitam multiplicar linhas no JOIN)
              (SELECT COUNT(*)::int FROM treinamento_progresso tp
                WHERE tp.id_motorista = m.id AND tp.modulo_id = ANY($${pMod}::text[])) AS treino_vistos,
              (SELECT COUNT(*)::int FROM fechamentos f
                WHERE f.id_motorista = m.id AND f.status IN ('enviado','em_analise')) AS pagamentos_pendentes,
              (SELECT COUNT(*)::int FROM feedbacks fb
                WHERE fb.id_motorista = m.id AND fb.status IN ('aberto','em_analise')) AS feedbacks_abertos,
              -- Mesmo campo que o dashboard passou a devolver, para a linha
              -- de motorista ser a MESMA nas duas telas.
              EXISTS (SELECT 1 FROM rotas r
                       WHERE r.id_motorista = m.id AND r.status = 'em_transito') AS em_rota
       FROM motoristas m
       LEFT JOIN documentos d ON d.id_motorista = m.id
       LEFT JOIN veiculos   v ON v.id_motorista = m.id AND v.ativo = true
       LEFT JOIN operacoes  o ON o.id = m.id_operacao
       LEFT JOIN hubs_first hb ON hb.id = m.id_hub_first
       ${where}
       ORDER BY m.criado_em DESC
       LIMIT $${params.length - 1} OFFSET $${params.length}`,
      params
    );

    const saida = dados.map(m => {
      const p = prepararMotorista(m, req.user);
      p.treino_total = MODULOS_VALIDOS.length;
      return p;
    });

    res.json({ total: countRow.total, pagina: parseInt(page), dados: saida });
  } catch (e) {
    res.status(500).json({ erro: erroInterno(req, e) });
  }
});

// GET /api/motoristas/:id
router.get('/motoristas/:id', autenticar, async (req, res) => {
  try {
    const id = req.params.id;
    if (req.user.perfil === 'motorista' && req.user.id !== id) {
      return res.status(403).json({ erro: 'Acesso negado.' });
    }
    if (!val.validarUUID(id)) return res.status(400).json({ erro: 'Identificador inválido.' });
    const m = await one(
      `SELECT m.*, d.numero_cnh, d.numero_cnh_enc, d.categoria_cnh,
              d.validade_cnh::text, d.validade_toxicologico::text,
              o.nome AS operacao, COALESCE(o.tipo,'last') AS operacao_tipo,
              hb.cod_hub, hb.cidade_hub AS hub_cidade, hb.uf AS hub_uf
       FROM motoristas m
       LEFT JOIN documentos d ON d.id_motorista = m.id
       LEFT JOIN operacoes  o  ON o.id  = m.id_operacao
       LEFT JOIN hubs_first hb ON hb.id = m.id_hub_first
       WHERE m.id = $1`,
      [id]
    );
    if (!m) return res.status(404).json({ erro: 'Motorista não encontrado.' });
    // Só os ativos. Veículo excluído depois de já ter rodado rota é arquivado
    // (ativo = false) e não pode reaparecer na ficha como se ainda rodasse.
    const veiculos = await all('SELECT * FROM veiculos WHERE id_motorista = $1 AND ativo = true', [id]);
    // Abrir a ficha de alguém é justamente o acesso que precisa ficar
    // registrado — é por aqui que CPF e CNH aparecem inteiros na tela.
    //
    // O detalhe diz SE o documento saiu inteiro. Agora que operador e
    // colaborador também enxergam o número completo, "quem abriu a ficha" e
    // "quem viu o CPF" deixaram de ser a mesma pergunta: sem essa marca, a
    // trilha não distingue a consulta corriqueira do acesso ao documento.
    if (req.user.id !== id) {
      await auditar(req, 'consultou_ficha_motorista', {
        alvo_tipo: 'motorista',
        alvo_id: id,
        detalhe: podeVerCompleto(req.user, id) ? 'documento completo' : 'documento mascarado',
      });
    }
    res.json({ ...prepararMotorista(m, req.user), veiculos });
  } catch (e) {
    res.status(500).json({ erro: erroInterno(req, e) });
  }
});

// POST /api/motoristas
router.post('/motoristas', autenticar, suporteMotorista, async (req, res) => {
  try {
    const v = val.validar(req.body, {
      nome:        { obrigatorio: true, tipo: 'nome' },
      cpf:         { obrigatorio: true, tipo: 'cpf' },
      telefone:    { obrigatorio: true, tipo: 'telefone' },
      cidade_base: { obrigatorio: true, tipo: 'texto', max: 80, min: 2 },
      email:       { tipo: 'email' },
      cep:         { tipo: 'cep' },
      endereco:    { tipo: 'texto', max: 200 },
      id_operacao: { tipo: 'uuid' },
    });
    if (!v.ok) return res.status(400).json({ erro: v.mensagem, campos: v.erros });

    if (req.body.senha) {
      const forca = val.validarSenha(req.body.senha);
      if (!forca.ok) return res.status(400).json({ erro: forca.erro });
    }

    const cpfHash = seg.indice(v.dados.cpf);
    const existente = await one('SELECT id FROM motoristas WHERE cpf_hash = $1 OR cpf = $2', [cpfHash, v.dados.cpf]);
    if (existente) return res.status(409).json({ erro: 'CPF já cadastrado.' });

    if (v.dados.email) {
      const dupEmail = await one('SELECT id FROM motoristas WHERE email = $1', [v.dados.email]);
      if (dupEmail) return res.status(409).json({ erro: 'Esse e-mail já está em outro cadastro.' });
    }

    const m = await one(
      `INSERT INTO motoristas
         (nome, cpf_enc, cpf_hash, telefone_enc, telefone_hash, email, cidade_base, cep, endereco, senha_hash, id_operacao, status)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)
       RETURNING id, nome, email, cidade_base, status, criado_em::text`,
      [
        v.dados.nome,
        seg.cifrar(v.dados.cpf), cpfHash,
        seg.cifrar(v.dados.telefone), seg.indice(v.dados.telefone),
        v.dados.email || null, v.dados.cidade_base, v.dados.cep || null, v.dados.endereco || null,
        req.body.senha ? await seg.hashSenha(req.body.senha) : null,
        v.dados.id_operacao || null,
        ['pendente','aprovado'].includes(req.body.status) ? req.body.status : 'pendente',
      ]
    );
    await auditar(req, 'motorista_criado', { alvo_tipo: 'motorista', alvo_id: m.id, detalhe: m.nome });
    res.status(201).json(m);
  } catch (e) {
    console.error('POST /motoristas error:', e.message);
    res.status(500).json({ erro: 'Não foi possível cadastrar o motorista.' });
  }
});

// PUT /api/motoristas/:id
router.put('/motoristas/:id', autenticar, async (req, res) => {
  try {
    const { id } = req.params;
    if (req.user.perfil === 'motorista' && req.user.id !== id) {
      return res.status(403).json({ erro: 'Acesso negado.' });
    }
    if (!val.validarUUID(id)) return res.status(400).json({ erro: 'Identificador inválido.' });

    // Lista fechada de campos por perfil. Sem isso, um PUT com
    // {"status":"aprovado"} deixaria o próprio motorista se aprovar.
    const REGRAS = {
      nome:          { tipo: 'nome' },
      telefone:      { tipo: 'telefone' },
      email:         { tipo: 'email' },
      cidade_base:   { tipo: 'texto', max: 80, min: 2 },
      cep:           { tipo: 'cep' },
      endereco:      { tipo: 'texto', max: 200 },
      id_operacao:   { tipo: 'uuid' },
      id_hub_first:  { tipo: 'uuid' },
      status:        { tipo: 'texto', opcoes: ['pendente','aprovado','suspenso','inativo'] },
      preferencia_pagamento: { tipo: 'texto', opcoes: ['quinzenal','semanal'] },
      tipo_motorista:{ tipo: 'texto', opcoes: ['regular','esporadico'] },
      dias_esporadico:     { tipo: 'texto', max: 120 },
      obs_esporadico:      { tipo: 'texto', max: 500 },
      obs_admin_esporadico:{ tipo: 'texto', max: 500 },
    };
    const permitidos = req.user.perfil === 'motorista'
      ? ['telefone','email','cidade_base','cep','endereco','preferencia_pagamento','tipo_motorista','dias_esporadico','obs_esporadico']
      : Object.keys(REGRAS);

    const regras = {};
    permitidos.forEach(c => { if (req.body[c] !== undefined) regras[c] = REGRAS[c]; });
    if (!Object.keys(regras).length) return res.status(400).json({ erro: 'Nada para atualizar.' });

    const v = val.validar(req.body, regras);
    if (!v.ok) return res.status(400).json({ erro: v.mensagem, campos: v.erros });

    const campos = [];
    const vals   = [];
    for (const [c, valor] of Object.entries(v.dados)) {
      if (c === 'telefone') {
        // Telefone é cifrado: grava a versão cifrada + o índice, e zera o texto puro.
        vals.push(seg.cifrar(valor)); campos.push(`telefone_enc = $${vals.length}`);
        vals.push(seg.indice(valor)); campos.push(`telefone_hash = $${vals.length}`);
        campos.push('telefone = NULL');
        continue;
      }
      vals.push(valor);
      campos.push(`${c} = $${vals.length}`);
    }

    vals.push(id);
    const m = await one(
      // O "AS m" existe por causa do RETURNING: COLUNAS_SENSIVEIS vem com o
      // prefixo m. (é compartilhada com os SELECTs que dão JOIN). Sem o alias,
      // este UPDATE quebrava com "missing FROM-clause entry for table m" — ou
      // seja, editar motorista pela tela devolvia erro 500 sempre.
      `UPDATE motoristas AS m SET ${campos.join(', ')}, atualizado_em = NOW()
       WHERE m.id = $${vals.length}
       RETURNING m.id, m.nome, m.email, m.cidade_base, m.cep, m.endereco, m.status,
                 m.id_operacao, m.id_hub_first,
                 m.preferencia_pagamento, m.tipo_motorista, m.dias_esporadico,
                 ${COLUNAS_SENSIVEIS}`,
      vals
    );
    if (!m) return res.status(404).json({ erro: 'Motorista não encontrado.' });
    if ('status' in v.dados) {
      await auditar(req, 'status_motorista_alterado', { alvo_tipo: 'motorista', alvo_id: id, detalhe: v.dados.status });
      const avisos = {
        aprovado: ['Cadastro aprovado ✅', 'Você já pode lançar suas rotas e solicitar pagamento.'],
        suspenso: ['Cadastro suspenso', 'Fale com o escritório para entender o motivo.'],
        inativo:  ['Cadastro inativado', 'Fale com o escritório para entender o motivo.'],
      };
      if (avisos[v.dados.status]) {
        await notif.avisarMotorista(id, 'cadastro_' + v.dados.status,
          avisos[v.dados.status][0], avisos[v.dados.status][1], 'config-mot');
      }
      // Se este motorista entrou por indicação, aprovar o cadastro dele é o
      // primeiro dos dois passos da bonificação de quem o trouxe.
      if (v.dados.status === 'aprovado') await indicacoes.aoAprovarMotorista(id);
    }
    res.json(prepararMotorista(m, req.user));
  } catch (e) {
    res.status(500).json({ erro: erroInterno(req, e) });
  }
});

// DELETE /api/motoristas/:id
//
// O schema cobra caro por uma exclusão descuidada. Quase toda tabela ligada ao
// motorista está com ON DELETE CASCADE — inclusive fechamentos, espelhos de
// pagamento e descontos. Um DELETE simples apagaria em silêncio o histórico do
// que foi pago a ele, que a empresa é obrigada a guardar.
//
// Por isso a regra: exclusão só de cadastro SEM histórico (duplicado, feito por
// engano, quem nunca rodou). Quem já tem rota, pagamento ou ocorrência recebe
// 409 com a lista do que impede, e a tela oferece inativar — que corta o acesso
// na hora (o middleware trata `inativo` como conta desativada) e preserva tudo.
//
// O que vai junto, e pode ir: documentos, veículos, feedbacks, metas, perfil de
// operação e progresso de treinamento — dados do cadastro, sem uso depois que a
// pessoa sai da base.
const HISTORICO_QUE_IMPEDE = [
  { tabela: 'rotas',              coluna: 'id_motorista', rotulo: 'rota(s) lançada(s)' },
  { tabela: 'fechamentos',        coluna: 'id_motorista', rotulo: 'fechamento(s)' },
  { tabela: 'espelhos_pagamento', coluna: 'id_motorista', rotulo: 'espelho(s) de pagamento' },
  { tabela: 'financeiro',         coluna: 'id_motorista', rotulo: 'lançamento(s) no financeiro' },
  { tabela: 'descontos',          coluna: 'id_motorista', rotulo: 'desconto(s)' },
  { tabela: 'operacao_diarias',   coluna: 'id_motorista', rotulo: 'diária(s) de operação' },
  { tabela: 'ocorrencias',        coluna: 'id_motorista', rotulo: 'ocorrência(s)' },
  { tabela: 'indicacoes',         coluna: 'id_indicador', rotulo: 'indicação(ões) feita(s)' },
];

router.delete('/motoristas/:id', autenticar, exigir('motoristas_excluir'), async (req, res) => {
  const { id } = req.params;
  if (!val.validarUUID(id)) return res.status(400).json({ erro: 'Identificador inválido.' });

  let nome = null;
  const fotosDoExcluido = [];
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // FOR UPDATE segura a linha até o fim: uma rota lançada para este
    // motorista no meio da conferência espera, em vez de ser apagada junto.
    const { rows: [m] } = await client.query(
      `SELECT id, nome, status, cartao_foto_frente, foto_treinamento_logistic
         FROM motoristas WHERE id = $1 FOR UPDATE`, [id]
    );
    if (!m) {
      await client.query('ROLLBACK');
      return res.status(404).json({ erro: 'Motorista não encontrado.' });
    }
    nome = m.nome;
    fotosDoExcluido.push(m.cartao_foto_frente, m.foto_treinamento_logistic);

    // Os nomes de tabela vêm da constante acima, nunca da requisição.
    const contagem = HISTORICO_QUE_IMPEDE
      .map((h, i) => `(SELECT COUNT(*)::int FROM ${h.tabela} WHERE ${h.coluna} = $1) AS n${i}`)
      .join(', ');
    const { rows: [n] } = await client.query(`SELECT ${contagem}`, [id]);
    const impedimentos = HISTORICO_QUE_IMPEDE
      .map((h, i) => ({ rotulo: h.rotulo, quantidade: n[`n${i}`] }))
      .filter((x) => x.quantidade > 0);

    if (impedimentos.length) {
      await client.query('ROLLBACK');
      return res.status(409).json({
        erro: 'Este motorista tem histórico que precisa ser guardado. Inative o cadastro em vez de excluir.',
        impedimentos,
        ja_inativo: m.status === 'inativo',
      });
    }

    // Estas três guardam o dono como (dono_id, dono_tipo), sem chave
    // estrangeira — o CASCADE não chega nelas. Sem limpar aqui, sobrariam
    // notificações e aparelhos confiáveis de alguém que não existe mais.
    for (const tabela of ['notificacoes', 'dispositivos_confiaveis', 'totp_recuperacao']) {
      await client.query(`DELETE FROM ${tabela} WHERE dono_id = $1 AND dono_tipo = 'motorista'`, [id]);
    }
    await client.query('DELETE FROM motoristas WHERE id = $1', [id]);
    await client.query('COMMIT');
  } catch (e) {
    await client.query('ROLLBACK').catch(() => {});
    // Chave estrangeira sem CASCADE que a lista acima não previu: recusa em vez
    // de 500, e o log diz qual foi, para a lista ser completada.
    if (e.code === '23503') {
      console.error('DELETE /motoristas: vínculo não previsto —', e.detail || e.message);
      return res.status(409).json({ erro: 'Este motorista tem registros ligados a ele. Inative o cadastro em vez de excluir.' });
    }
    console.error('DELETE /motoristas error:', e.message);
    return res.status(500).json({ erro: 'Não foi possível excluir o motorista.' });
  } finally {
    client.release();
  }

  // Depois do COMMIT e fora da transação: a exclusão já aconteceu, e a
  // auditoria é best-effort por desenho — não pode desfazer nem travar nada.
  await auditar(req, 'motorista_excluido', { alvo_tipo: 'motorista', alvo_id: id, detalhe: nome });
  // As fotos que estavam fora do banco também saem. Falhar aqui não desfaz a
  // exclusão: o cadastro já foi, e o que sobra é um arquivo órfão — anotado no
  // log, e não um erro na cara de quem excluiu.
  for (const ref of fotosDoExcluido) await arquivos.apagar(ref);
  res.json({ ok: true });
});

// PATCH /api/motoristas/:id/senha
router.patch('/motoristas/:id/senha', autenticar, async (req, res) => {
  try {
    const { id } = req.params;
    // Só o escritório define senha por aqui, e sem pedir a atual — é o
    // "redefinir" da ficha. O motorista troca a própria em /auth/me/senha,
    // que confere a senha atual: antes ele também podia usar esta rota, e
    // bastava um token vazado para tomar a conta trocando a senha.
    if (req.user.perfil === 'motorista' || !pode(req.user.perfil, 'motoristas')) {
      return res.status(403).json({ erro: 'Acesso negado.' });
    }
    if (!val.validarUUID(id)) return res.status(400).json({ erro: 'Identificador inválido.' });
    const forca = val.validarSenha(req.body.senha);
    if (!forca.ok) return res.status(400).json({ erro: forca.erro });

    const m = await one(
      `UPDATE motoristas SET senha_hash = $1, token_versao = token_versao + 1,
                             tentativas_falhas = 0, bloqueado_ate = NULL
        WHERE id = $2 RETURNING nome`,
      [await seg.hashSenha(req.body.senha), id]
    );
    if (!m) return res.status(404).json({ erro: 'Motorista não encontrado.' });
    await auditar(req, 'senha_motorista_definida', { alvo_tipo: 'motorista', alvo_id: id, detalhe: m.nome });
    res.json({ mensagem: 'Senha atualizada.' });
  } catch (e) {
    res.status(500).json({ erro: erroInterno(req, e) });
  }
});

// POST /api/motoristas/:id/documentos
router.post('/motoristas/:id/documentos', autenticar, async (req, res) => {
  try {
    if (req.user.perfil === 'motorista' && req.user.id !== req.params.id) {
      return res.status(403).json({ erro: 'Acesso negado.' });
    }
    if (!val.validarUUID(req.params.id)) return res.status(400).json({ erro: 'Identificador inválido.' });

    const v = val.validar(req.body, {
      numero_cnh:    { obrigatorio: true, tipo: 'cnh' },
      categoria_cnh: { tipo: 'categoria_cnh' },
      validade_cnh:  { obrigatorio: true, tipo: 'data' },
      validade_toxicologico: { tipo: 'data' },
    });
    if (!v.ok) return res.status(400).json({ erro: v.mensagem, campos: v.erros });

    const args = [
      seg.cifrar(v.dados.numero_cnh),
      v.dados.categoria_cnh || 'C',
      v.dados.validade_cnh,
      v.dados.validade_toxicologico || null,
      req.params.id,
    ];
    const existente = await one('SELECT id FROM documentos WHERE id_motorista = $1', [req.params.id]);
    const d = existente
      ? await one(
          `UPDATE documentos SET numero_cnh_enc=$1, numero_cnh=NULL, categoria_cnh=$2,
                                 validade_cnh=$3, validade_toxicologico=$4, atualizado_em=NOW()
            WHERE id_motorista=$5 RETURNING id, categoria_cnh, validade_cnh::text, validade_toxicologico::text`, args)
      : await one(
          `INSERT INTO documentos (numero_cnh_enc, categoria_cnh, validade_cnh, validade_toxicologico, id_motorista)
           VALUES ($1,$2,$3,$4,$5) RETURNING id, categoria_cnh, validade_cnh::text, validade_toxicologico::text`, args);

    res.status(existente ? 200 : 201).json({ ...d, numero_cnh: seg.mascararCnh(v.dados.numero_cnh) });
  } catch (e) {
    res.status(500).json({ erro: erroInterno(req, e) });
  }
});

// GET /api/motoristas/:id/cartao — status do cartão (o motorista só vê o seu)
router.get('/motoristas/:id/cartao', autenticar, async (req, res) => {
  try {
    const { id } = req.params;
    if (req.user.perfil === 'motorista' && req.user.id !== id) {
      return res.status(403).json({ erro: 'Acesso negado.' });
    }
    const m = await one(
      `SELECT status_pagbem AS status_cartao, obs_pagbem AS obs_cartao,
              cartao_foto_frente, cartao_confirmado_em::text,
              cartao_foto_status, cartao_foto_obs, cartao_foto_avaliado_em::text
       FROM motoristas WHERE id = $1`, [id]
    );
    if (!m) return res.status(404).json({ erro: 'Motorista não encontrado.' });
    // Esta rota devolve o registro direto, sem passar por `prepararMotorista`;
    // a conversão da foto precisa ser feita aqui.
    res.json(arquivos.camposParaCliente(m, ['cartao_foto_frente'], req.user));
  } catch (e) {
    res.status(500).json({ erro: erroInterno(req, e) });
  }
});

// PATCH /api/motoristas/:id/cartao/confirmar — motorista confirma recebimento (com foto obrigatória)
router.patch('/motoristas/:id/cartao/confirmar', autenticar, async (req, res) => {
  try {
    const { id } = req.params;
    if (req.user.perfil === 'motorista' && req.user.id !== id) {
      return res.status(403).json({ erro: 'Acesso negado.' });
    }
    const { foto } = req.body;
    if (!foto) return res.status(400).json({ erro: 'Envie a foto da frente do cartão.' });
    // Esta rota não tinha teto nenhum: o que chegasse ia direto para uma
    // coluna TEXT. A tela encolhe a foto antes de subir, mas quem chama a API
    // com o token na mão não passa pela tela.
    if (!midia.exigirMidia(res, foto, { rotulo: 'Foto do cartão', limite: midia.LIMITE_FOTO_COMPROVANTE })) return;
    // Fora do banco quando houver R2 configurado; do jeito de sempre quando não.
    const guardado = await arquivos.guardar(foto, { prefixo: 'cartao' });
    const m = await one(
      `UPDATE motoristas SET cartao_foto_frente=$1, cartao_confirmado_em=NOW(),
              cartao_foto_status='em_analise', cartao_foto_obs=NULL, cartao_foto_avaliado_em=NULL,
              atualizado_em=NOW()
       WHERE id=$2 RETURNING id, cartao_foto_frente, cartao_confirmado_em::text`,
      [guardado, id]
    );
    if (!m) return res.status(404).json({ erro: 'Motorista não encontrado.' });
    res.json(arquivos.camposParaCliente(m, ['cartao_foto_frente'], req.user));
  } catch (e) {
    res.status(500).json({ erro: erroInterno(req, e) });
  }
});

// PATCH /api/motoristas/:id/cartao — admin atualiza o status do cartão
router.patch('/motoristas/:id/cartao', autenticar, suporteMotorista, async (req, res) => {
  try {
    const { status_cartao, obs_cartao } = req.body;
    const validos = ['nao_iniciado', 'em_envio', 'em_analise', 'enviado'];
    if (!validos.includes(status_cartao)) {
      return res.status(400).json({ erro: 'Status inválido.' });
    }
    const m = await one(
      `UPDATE motoristas SET status_pagbem=$1, obs_pagbem=$2, atualizado_em=NOW()
       WHERE id=$3 RETURNING id, status_pagbem AS status_cartao, obs_pagbem AS obs_cartao`,
      [status_cartao, obs_cartao || null, req.params.id]
    );
    if (!m) return res.status(404).json({ erro: 'Motorista não encontrado.' });
    res.json(m);
  } catch (e) {
    res.status(500).json({ erro: erroInterno(req, e) });
  }
});

// GET /api/cartoes — admin: lista todos os motoristas com status do cartão (filtro opcional)
router.get('/cartoes', autenticar, suporteMotorista, async (req, res) => {
  try {
    const { status } = req.query;
    const params = [];
    let where = '';
    if (status) { params.push(status); where = 'WHERE m.status_pagbem = $1'; }
    const dados = await all(
      `SELECT id, nome, cpf, cpf_enc, telefone, telefone_enc,
              status_pagbem AS status_cartao, obs_pagbem AS obs_cartao,
              cartao_foto_frente, cartao_confirmado_em::text,
              cartao_foto_status, cartao_foto_obs, cartao_foto_avaliado_em::text,
              atualizado_em::text
       FROM motoristas m ${where} ORDER BY nome`,
      params
    );
    res.json(dados.map(d => prepararMotorista(d, req.user)));
  } catch (e) {
    res.status(500).json({ erro: erroInterno(req, e) });
  }
});

// PATCH /api/motoristas/:id/treinamento-logistic — motorista envia foto do treinamento do app Logistic
router.patch('/motoristas/:id/treinamento-logistic', autenticar, async (req, res) => {
  try {
    const { id } = req.params;
    if (req.user.perfil === 'motorista' && req.user.id !== id) {
      return res.status(403).json({ erro: 'Acesso negado.' });
    }
    const { foto } = req.body;
    if (!foto) return res.status(400).json({ erro: 'Envie a foto do treinamento.' });
    if (!midia.exigirMidia(res, foto, { rotulo: 'Foto do comprovante', limite: midia.LIMITE_FOTO_COMPROVANTE })) return;
    const guardado = await arquivos.guardar(foto, { prefixo: 'treinamento' });
    const m = await one(
      `UPDATE motoristas SET foto_treinamento_logistic=$1, foto_treinamento_enviada_em=NOW(),
              treino_logistic_status='em_analise', treino_logistic_obs=NULL,
              treino_logistic_avaliado_em=NULL, atualizado_em=NOW()
       WHERE id=$2 RETURNING id, foto_treinamento_enviada_em::text, treino_logistic_status`,
      [guardado, id]
    );
    if (!m) return res.status(404).json({ erro: 'Motorista não encontrado.' });
    res.json(m);
  } catch (e) {
    res.status(500).json({ erro: erroInterno(req, e) });
  }
});

// ── TREINAMENTOS: progresso por módulo (motorista marca, admin acompanha) ──

// GET /api/treinamentos/progresso — o próprio motorista vê o que já viu
router.get('/treinamentos/progresso', autenticar, async (req, res) => {
  try {
    const rows = await all('SELECT modulo_id FROM treinamento_progresso WHERE id_motorista = $1', [req.user.id]);
    // Junto vai a situação do comprovante do app Logistic, para o motorista
    // saber se foi aprovado ou se precisa reenviar — e por quê.
    const m = await one(
      `SELECT treino_logistic_status, treino_logistic_obs, treino_logistic_avaliado_em::text,
              foto_treinamento_enviada_em::text
         FROM motoristas WHERE id = $1`, [req.user.id]);
    res.json({
      modulos_vistos: rows.map(r => r.modulo_id),
      total_modulos: MODULOS_VALIDOS.length,
      comprovante: m || null,
    });
  } catch (e) { res.status(500).json({ erro: erroInterno(req, e) }); }
});

// POST /api/treinamentos/progresso — marca um módulo como visto
router.post('/treinamentos/progresso', autenticar, async (req, res) => {
  try {
    const { modulo_id } = req.body;
    if (!MODULOS_VALIDOS.includes(modulo_id)) return res.status(400).json({ erro: 'Módulo inválido.' });
    await run(
      `INSERT INTO treinamento_progresso (id_motorista, modulo_id) VALUES ($1,$2)
       ON CONFLICT (id_motorista, modulo_id) DO NOTHING`,
      [req.user.id, modulo_id]
    );
    res.json({ ok: true });
  } catch (e) { res.status(500).json({ erro: erroInterno(req, e) }); }
});

// GET /api/treinamentos/progresso-todos — admin: visão geral de todos os motoristas
router.get('/treinamentos/progresso-todos', autenticar, suporteMotorista, async (req, res) => {
  try {
    // Conta só os módulos que ainda existem — módulos antigos removidos da lista
    // não podem inflar o progresso e dar "completo" pra quem não terminou.
    const rows = await all(`
      SELECT m.id, m.nome, m.status, m.cpf, m.cpf_enc, m.telefone, m.telefone_enc,
             o.nome AS operacao,
             m.foto_treinamento_logistic,
             m.foto_treinamento_enviada_em::text,
             m.treino_logistic_status, m.treino_logistic_obs,
             m.treino_logistic_avaliado_em::text,
             COUNT(tp.modulo_id)::int AS modulos_vistos
      FROM motoristas m
      LEFT JOIN operacoes o ON o.id = m.id_operacao
      LEFT JOIN treinamento_progresso tp
             ON tp.id_motorista = m.id AND tp.modulo_id = ANY($1::text[])
      WHERE m.status IN ('aprovado','pendente','suspenso')
      GROUP BY m.id, m.nome, m.status, m.cpf, m.cpf_enc, m.telefone, m.telefone_enc, o.nome,
               m.foto_treinamento_logistic, m.foto_treinamento_enviada_em,
               m.treino_logistic_status, m.treino_logistic_obs, m.treino_logistic_avaliado_em
      ORDER BY m.nome
    `, [MODULOS_VALIDOS]);
    res.json(rows.map(r => ({
      ...prepararMotorista(r, req.user),
      total_modulos: MODULOS_VALIDOS.length,
      completo: r.modulos_vistos >= MODULOS_VALIDOS.length,
    })));
  } catch (e) { res.status(500).json({ erro: erroInterno(req, e) }); }
});

// ══════════════════════════════════════════════════════════
//  VALIDAÇÃO DOS COMPROVANTES ENVIADOS PELO MOTORISTA
// ══════════════════════════════════════════════════════════
// Antes a foto do treinamento e a do cartão sumiam dentro do banco: o motorista
// enviava e ninguém do escritório via. Agora as duas passam por aprovação, com
// observação que volta para a tela dele.
const STATUS_COMPROVANTE = ['aprovado', 'reprovado', 'em_analise'];

async function avaliarComprovante(req, res, { colStatus, colObs, colData, acao, rotulo, secao }) {
  if (!val.validarUUID(req.params.id)) return res.status(400).json({ erro: 'Identificador inválido.' });

  const { status, observacao } = req.body;
  if (!STATUS_COMPROVANTE.includes(status)) {
    return res.status(400).json({ erro: 'Status inválido.' });
  }
  // Reprovar sem dizer por quê deixa o motorista sem saber o que corrigir.
  if (status === 'reprovado' && !String(observacao || '').trim()) {
    return res.status(400).json({ erro: 'Explique o motivo da reprovação — o motorista vê essa mensagem.' });
  }

  const m = await one(
    `UPDATE motoristas SET ${colStatus} = $1, ${colObs} = $2, ${colData} = NOW(), atualizado_em = NOW()
      WHERE id = $3 RETURNING id, nome, ${colStatus} AS status`,
    [status, val.limpar(observacao, 400) || null, req.params.id]
  );
  if (!m) return res.status(404).json({ erro: 'Motorista não encontrado.' });

  await auditar(req, acao, { alvo_tipo: 'motorista', alvo_id: m.id, detalhe: `${rotulo}: ${status}` });

  // Quem mandou a foto fica sabendo do resultado sem precisar ficar
  // conferindo a tela todo dia — e, se reprovou, já lê o motivo no aviso.
  if (status !== 'em_analise') {
    await notif.avisarMotorista(
      m.id, 'comprovante_' + status,
      `${rotulo}: ${status === 'aprovado' ? 'aprovado ✅' : 'reprovado ❌'}`,
      status === 'reprovado' ? observacao : null,
      secao
    );
  }

  res.json({ mensagem: `${rotulo} de ${m.nome}: ${status === 'aprovado' ? 'aprovado' : status === 'reprovado' ? 'reprovado' : 'em análise'}.`, status: m.status });
}

// PATCH /api/motoristas/:id/treinamento-logistic/avaliar
router.patch('/motoristas/:id/treinamento-logistic/avaliar', autenticar, exigir('treinamentos'), async (req, res) => {
  try {
    await avaliarComprovante(req, res, {
      colStatus: 'treino_logistic_status', colObs: 'treino_logistic_obs',
      colData: 'treino_logistic_avaliado_em',
      acao: 'avaliou_treinamento_logistic', rotulo: 'Comprovante do treinamento',
      secao: 'treinamentos',
    });
  } catch (e) {
    console.error('avaliar treinamento:', e.message);
    res.status(500).json({ erro: 'Erro interno.' });
  }
});

// PATCH /api/motoristas/:id/cartao/avaliar
router.patch('/motoristas/:id/cartao/avaliar', autenticar, exigir('cartoes'), async (req, res) => {
  try {
    await avaliarComprovante(req, res, {
      colStatus: 'cartao_foto_status', colObs: 'cartao_foto_obs',
      colData: 'cartao_foto_avaliado_em',
      acao: 'avaliou_foto_cartao', rotulo: 'Foto do cartão',
      secao: 'cartao-mot',
    });
  } catch (e) {
    console.error('avaliar cartao:', e.message);
    res.status(500).json({ erro: 'Erro interno.' });
  }
});

module.exports = router;
