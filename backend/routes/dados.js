// backend/routes/dados.js
const { erroInterno } = require('../lib/erroInterno');
const router = require('express').Router();
const { one, all, run } = require('../db/index');
const { autenticar, adminOuOperador, soAdmin, suporteMotorista, auditar } = require('../middleware/auth');
const { prepararMotorista } = require('../lib/apresentacao');
const val = require('../lib/validacao');
const { exigir, pode } = require('../lib/permissoes');
const frete = require('../lib/frete');
const notif = require('../lib/notificacoes');
const midia = require('../lib/midia');
const arquivos = require('../lib/arquivos');

// O motorista consulta a tabela para conferir o próprio pagamento; quem edita
// é só quem tem a permissão `tabela_valores`.
function exigirLeituraValores(req, res, next) {
  if (req.user?.perfil === 'motorista' || pode(req.user?.perfil, 'tabela_valores')) return next();
  return res.status(403).json({ erro: 'Seu perfil não tem acesso a esta área.' });
}

// ════════════════════════════════════
//  CEP
// ════════════════════════════════════
// A consulta passa a sair do servidor, não do navegador de cada pessoa. Ganhos:
// o endereço IP do usuário não vai para um terceiro, o ViaCEP some do CSP, e
// funciona mesmo em rede corporativa que bloqueia domínio externo no navegador.
const cacheCep = new Map();   // CEP não muda; cache simples poupa a chamada

router.get('/cep/:cep', autenticar, async (req, res) => {
  const cep = String(req.params.cep || '').replace(/\D/g, '');
  if (!val.validarCEP(cep)) return res.status(400).json({ erro: 'CEP inválido.' });

  if (cacheCep.has(cep)) return res.json(cacheCep.get(cep));

  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 6000);   // não deixa o formulário travar
    const r = await fetch(`https://viacep.com.br/ws/${cep}/json/`, { signal: ctrl.signal });
    clearTimeout(t);
    if (!r.ok) return res.status(502).json({ erro: 'Serviço de CEP indisponível.' });

    const d = await r.json();
    if (d.erro) return res.status(404).json({ erro: 'CEP não encontrado.' });

    // Devolve só o que o formulário usa, já limpo — não repassa o JSON do
    // terceiro direto para dentro do app.
    const saida = {
      cep,
      logradouro: val.limpar(d.logradouro, 120),
      bairro:     val.limpar(d.bairro, 80),
      cidade:     val.limpar(d.localidade, 80),
      uf:         val.limpar(d.uf, 2).toUpperCase(),
      endereco:   [val.limpar(d.logradouro, 120), val.limpar(d.bairro, 80)].filter(Boolean).join(', '),
    };
    if (cacheCep.size > 5000) cacheCep.clear();
    cacheCep.set(cep, saida);
    res.json(saida);
  } catch (e) {
    res.status(502).json({ erro: 'Não foi possível consultar o CEP agora.' });
  }
});

// ════════════════════════════════════
//  VEÍCULOS
// ════════════════════════════════════
router.get('/veiculos', autenticar, async (req, res) => {
  try {
    const { id_motorista } = req.query;
    const params = [];
    const conds  = ['v.ativo = true'];

    if (req.user.perfil === 'motorista') {
      params.push(req.user.id);
      conds.push(`v.id_motorista = $${params.length}`);
    } else if (id_motorista) {
      params.push(id_motorista);
      conds.push(`v.id_motorista = $${params.length}`);
    }

    const vs = await all(
      `SELECT v.*, m.nome as motorista_nome
       FROM veiculos v LEFT JOIN motoristas m ON m.id = v.id_motorista
       WHERE ${conds.join(' AND ')} ORDER BY v.criado_em DESC`,
      params
    );
    res.json(vs);
  } catch (e) {
    res.status(500).json({ erro: erroInterno(req, e) });
  }
});

const TIPOS_VEICULO    = ['caminhao','carreta','bitruck','van','utilitario','outros'];
const TIPOS_CARROCERIA = ['bau','sider','grade_baixa','frigorifico','graneleiro','porta_carro','outros'];

// Quem pode mexer num veículo: o motorista dono dele, ou o escritório com a
// permissão `veiculos`. A regra mora num lugar só porque cadastrar, editar e
// excluir precisam concordar — se uma das três esquecesse de conferir o dono,
// um motorista mexeria no veículo de outro trocando o id na URL.
function podeMexerNoVeiculo(user, idMotorista) {
  if (user.perfil === 'motorista') return user.id === idMotorista;
  return pode(user.perfil, 'veiculos');
}

// Carroceria e ano valem igual no cadastro e na edição.
function conferirDetalhesVeiculo(dados, corpo) {
  if (corpo.tipo_carroceria && !TIPOS_CARROCERIA.includes(corpo.tipo_carroceria)) {
    return 'Tipo de carroceria inválido.';
  }
  if (dados.ano && (dados.ano < 1970 || dados.ano > new Date().getFullYear() + 1)) {
    return 'Ano do veículo fora do intervalo.';
  }
  return null;
}

router.post('/veiculos', autenticar, async (req, res) => {
  try {
    // O motorista só cadastra para si. Mandar o próprio id é opcional; mandar o
    // de outra pessoa é recusado, e não corrigido em silêncio.
    const corpo = { ...req.body };
    if (req.user.perfil === 'motorista') {
      if (corpo.id_motorista && corpo.id_motorista !== req.user.id) {
        return res.status(403).json({ erro: 'Acesso negado.' });
      }
      corpo.id_motorista = req.user.id;
    }
    if (!podeMexerNoVeiculo(req.user, corpo.id_motorista)) {
      return res.status(403).json({ erro: 'Acesso negado.' });
    }
    const vv = val.validar(corpo, {
      id_motorista: { obrigatorio: true, tipo: 'uuid' },
      placa:        { obrigatorio: true, tipo: 'placa' },
      modelo:       { obrigatorio: true, tipo: 'texto', max: 80, min: 2 },
      ano:          { tipo: 'inteiro' },
    });
    if (!vv.ok) return res.status(400).json({ erro: vv.mensagem, campos: vv.erros });
    if (!TIPOS_VEICULO.includes(corpo.tipo_veiculo)) {
      return res.status(400).json({ erro: 'Tipo de veículo inválido.' });
    }
    const problema = conferirDetalhesVeiculo(vv.dados, corpo);
    if (problema) return res.status(400).json({ erro: problema });

    // Antes, um id de motorista inexistente estourava a chave estrangeira e
    // voltava 500 com a mensagem do Postgres.
    const dono = await one('SELECT id FROM motoristas WHERE id = $1', [vv.dados.id_motorista]);
    if (!dono) return res.status(400).json({ erro: 'Motorista não encontrado.' });

    const existente = await one('SELECT id, ativo FROM veiculos WHERE placa = $1', [vv.dados.placa]);
    if (existente?.ativo) return res.status(409).json({ erro: 'Placa já cadastrada.' });

    const valores = [
      vv.dados.id_motorista, vv.dados.placa, vv.dados.modelo, vv.dados.ano || null,
      corpo.tipo_veiculo, corpo.tipo_carroceria || null,
    ];
    // A placa pode pertencer a um veículo ARQUIVADO — excluído depois de já ter
    // rodado rota (ver DELETE abaixo). A linha continua existindo pelo
    // histórico, e a placa é única no banco. Cadastrar de novo reaproveita a
    // linha, em vez de a placa ficar bloqueada para sempre.
    const v = existente
      ? await one(
          `UPDATE veiculos SET id_motorista = $1, placa = $2, modelo = $3, ano = $4,
                  tipo_veiculo = $5, tipo_carroceria = $6, ativo = true
            WHERE id = $7 RETURNING *`,
          [...valores, existente.id]
        )
      : await one(
          `INSERT INTO veiculos (id_motorista, placa, modelo, ano, tipo_veiculo, tipo_carroceria)
           VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
          valores
        );
    await auditar(req, existente ? 'veiculo_reativado' : 'veiculo_criado', {
      alvo_tipo: 'veiculo', alvo_id: v.id, detalhe: v.placa,
    });
    res.status(201).json(v);
  } catch (e) {
    console.error('POST /veiculos:', e.message);
    res.status(500).json({ erro: 'Não foi possível cadastrar o veículo.' });
  }
});

router.put('/veiculos/:id', autenticar, async (req, res) => {
  try {
    const { id } = req.params;
    if (!val.validarUUID(id)) return res.status(400).json({ erro: 'Identificador inválido.' });

    const atual = await one('SELECT * FROM veiculos WHERE id = $1 AND ativo = true', [id]);
    if (!atual) return res.status(404).json({ erro: 'Veículo não encontrado.' });
    if (!podeMexerNoVeiculo(req.user, atual.id_motorista)) {
      return res.status(403).json({ erro: 'Acesso negado.' });
    }

    // Lista fechada, como no PUT de motorista. Trocar o dono do veículo é
    // decisão do escritório: vindo do motorista, o campo nem é lido.
    const permitidos = ['placa', 'modelo', 'ano', 'tipo_veiculo', 'tipo_carroceria'];
    if (req.user.perfil !== 'motorista') permitidos.push('id_motorista');
    const corpo = Object.fromEntries(
      permitidos.filter((c) => req.body[c] !== undefined).map((c) => [c, req.body[c]])
    );
    if (!Object.keys(corpo).length) return res.status(400).json({ erro: 'Nada para atualizar.' });

    const REGRAS = {
      id_motorista: { tipo: 'uuid' },
      placa:        { tipo: 'placa' },
      modelo:       { tipo: 'texto', max: 80, min: 2 },
      ano:          { tipo: 'inteiro' },
    };
    const vv = val.validar(corpo, Object.fromEntries(Object.entries(REGRAS).filter(([c]) => c in corpo)));
    if (!vv.ok) return res.status(400).json({ erro: vv.mensagem, campos: vv.erros });

    // Ano e carroceria podem ficar em branco; dono, placa, modelo e tipo não.
    const OBRIGATORIOS = { id_motorista: 'O motorista', placa: 'A placa', modelo: 'O modelo' };
    for (const [c, rotulo] of Object.entries(OBRIGATORIOS)) {
      if (c in vv.dados && vv.dados[c] === null) return res.status(400).json({ erro: `${rotulo} não pode ficar em branco.` });
    }
    if ('tipo_veiculo' in corpo && !TIPOS_VEICULO.includes(corpo.tipo_veiculo)) {
      return res.status(400).json({ erro: 'Tipo de veículo inválido.' });
    }
    const problema = conferirDetalhesVeiculo(vv.dados, corpo);
    if (problema) return res.status(400).json({ erro: problema });

    if (vv.dados.id_motorista && vv.dados.id_motorista !== atual.id_motorista) {
      const dono = await one('SELECT id FROM motoristas WHERE id = $1', [vv.dados.id_motorista]);
      if (!dono) return res.status(400).json({ erro: 'Motorista não encontrado.' });
    }
    if (vv.dados.placa && vv.dados.placa !== atual.placa) {
      const outro = await one('SELECT id FROM veiculos WHERE placa = $1 AND id <> $2', [vv.dados.placa, id]);
      if (outro) return res.status(409).json({ erro: 'Placa já cadastrada em outro veículo.' });
    }

    const valores = { ...vv.dados };
    if ('tipo_veiculo' in corpo) valores.tipo_veiculo = corpo.tipo_veiculo;
    if ('tipo_carroceria' in corpo) valores.tipo_carroceria = corpo.tipo_carroceria || null;

    // Os nomes de coluna saem de `permitidos`, nunca da requisição.
    const campos = [];
    const vals = [];
    for (const [c, valor] of Object.entries(valores)) {
      vals.push(valor);
      campos.push(`${c} = $${vals.length}`);
    }
    vals.push(id);
    const v = await one(
      `UPDATE veiculos SET ${campos.join(', ')} WHERE id = $${vals.length} RETURNING *`,
      vals
    );
    await auditar(req, 'veiculo_editado', {
      alvo_tipo: 'veiculo', alvo_id: id,
      detalhe: v.placa !== atual.placa ? `${atual.placa} → ${v.placa}` : v.placa,
    });
    res.json(v);
  } catch (e) {
    if (e.code === '23505') return res.status(409).json({ erro: 'Placa já cadastrada em outro veículo.' });
    console.error('PUT /veiculos:', e.message);
    res.status(500).json({ erro: 'Não foi possível salvar o veículo.' });
  }
});

// Veículo que já rodou rota não pode sumir do banco: `rotas.id_veiculo` aponta
// para ele sem ON DELETE, e a viagem antiga perderia a placa que rodou. Nesse
// caso ele é ARQUIVADO (ativo = false) — sai de todas as listas, que já filtram
// por ativo, e o histórico continua íntegro. Sem rota, a linha é apagada de
// verdade e a placa fica livre. A resposta diz qual dos dois aconteceu.
router.delete('/veiculos/:id', autenticar, async (req, res) => {
  try {
    const { id } = req.params;
    if (!val.validarUUID(id)) return res.status(400).json({ erro: 'Identificador inválido.' });

    const atual = await one('SELECT id, id_motorista, placa FROM veiculos WHERE id = $1 AND ativo = true', [id]);
    if (!atual) return res.status(404).json({ erro: 'Veículo não encontrado.' });
    if (!podeMexerNoVeiculo(req.user, atual.id_motorista)) {
      return res.status(403).json({ erro: 'Acesso negado.' });
    }

    const usos = await one('SELECT COUNT(*)::int AS n FROM rotas WHERE id_veiculo = $1', [id]);
    let modo = 'removido';
    if (usos.n > 0) {
      await run('UPDATE veiculos SET ativo = false WHERE id = $1', [id]);
      modo = 'arquivado';
    } else {
      try {
        await run('DELETE FROM veiculos WHERE id = $1', [id]);
      } catch (e) {
        // Uma rota lançada entre a contagem e o DELETE: arquiva em vez de falhar.
        if (e.code !== '23503') throw e;
        await run('UPDATE veiculos SET ativo = false WHERE id = $1', [id]);
        modo = 'arquivado';
      }
    }
    await auditar(req, 'veiculo_excluido', { alvo_tipo: 'veiculo', alvo_id: id, detalhe: `${atual.placa} (${modo})` });
    res.json({ ok: true, modo });
  } catch (e) {
    console.error('DELETE /veiculos:', e.message);
    res.status(500).json({ erro: 'Não foi possível excluir o veículo.' });
  }
});

// ════════════════════════════════════
//  ROTAS
// ════════════════════════════════════
router.get('/rotas/dashboard', autenticar, suporteMotorista, async (req, res) => {
  try {
    const MODULOS = ['inicio', 'epis', 'patio', 'pnr', 'extravios'];

    const [total, transito, entregues, ativos, pendentes, inativos] = await Promise.all([
      one(`SELECT COUNT(*)::int as v FROM rotas`),
      one(`SELECT COUNT(*)::int as v FROM rotas WHERE status = 'em_transito'`),
      one(`SELECT COUNT(*)::int as v FROM rotas WHERE status = 'entregue' AND TO_CHAR(data_viagem,'YYYY-MM') = TO_CHAR(NOW(),'YYYY-MM')`),
      // Lista completa dos aprovados já com o grupo e as pendências — o dashboard
      // mostra os motoristas de Last e First no lugar das últimas rotas.
      all(`SELECT m.id, m.nome, m.cpf, m.cpf_enc, m.telefone, m.telefone_enc, m.cidade_base,
                  m.tipo_motorista, m.dias_esporadico,
                  o.nome AS operacao,
                  CASE WHEN o.nome LIKE 'Last%'  THEN 'Last'
                       WHEN o.nome LIKE 'First%' THEN 'First'
                       ELSE COALESCE(o.nome, 'Sem operação') END AS grupo,
                  d.validade_cnh::text,
                  (SELECT COUNT(*)::int FROM treinamento_progresso tp
                    WHERE tp.id_motorista = m.id AND tp.modulo_id = ANY($1::text[])) AS treino_vistos,
                  (SELECT COUNT(*)::int FROM fechamentos f
                    WHERE f.id_motorista = m.id AND f.status IN ('enviado','em_analise')) AS pagamentos_pendentes,
                  (SELECT COUNT(*)::int FROM feedbacks fb
                    WHERE fb.id_motorista = m.id AND fb.status IN ('aberto','em_analise')) AS feedbacks_abertos,
                  v.placa, v.modelo,
                  -- "Em rota" da listagem: existe rota em trânsito para ele agora.
                  EXISTS (SELECT 1 FROM rotas r
                           WHERE r.id_motorista = m.id AND r.status = 'em_transito') AS em_rota
           FROM motoristas m
           LEFT JOIN operacoes  o ON o.id = m.id_operacao
           LEFT JOIN documentos d ON d.id_motorista = m.id
           -- LATERAL e não JOIN simples: motorista com dois veículos ativos
           -- duplicaria a linha e o mesmo motorista apareceria duas vezes na
           -- grade. Aqui sai no máximo um, o mais recente.
           LEFT JOIN LATERAL (
             SELECT vv.placa, vv.modelo FROM veiculos vv
              WHERE vv.id_motorista = m.id AND vv.ativo = true
              ORDER BY vv.criado_em DESC LIMIT 1
           ) v ON true
           WHERE m.status = 'aprovado'
           ORDER BY m.nome`, [MODULOS]),
      one(`SELECT COUNT(*)::int as v FROM motoristas WHERE status = 'pendente'`),
      one(`SELECT COUNT(*)::int as v FROM motoristas WHERE status = 'inativo'`),
    ]);

    const prontos = ativos.map(m => ({ ...prepararMotorista(m, req.user), treino_total: MODULOS.length, grupo: m.grupo }));
    const last  = prontos.filter(m => m.grupo === 'Last');
    const first = prontos.filter(m => m.grupo === 'First');
    const semOperacao = prontos.filter(m => m.grupo !== 'Last' && m.grupo !== 'First');

    res.json({
      stats: {
        total_rotas:          total.v      || 0,
        em_transito:          transito.v   || 0,
        entregues_mes:        entregues.v  || 0,
        motoristas_last:      last.length,
        motoristas_first:     first.length,
        motoristas_pendentes: pendentes.v  || 0,
        motoristas_inativos:  inativos.v   || 0,
      },
      motoristas_por_operacao: { Last: last, First: first, sem_operacao: semOperacao },
    });
  } catch (e) {
    res.status(500).json({ erro: erroInterno(req, e) });
  }
});

router.get('/rotas', autenticar, async (req, res) => {
  try {
    const { status, aceite, page = 1, limit = 20, id_motorista } = req.query;
    const offset = (parseInt(page)-1) * parseInt(limit);
    const params = [];
    const conds  = [];

    if (req.user.perfil === 'motorista') {
      params.push(req.user.id);
      conds.push(`r.id_motorista = $${params.length}`);
    } else if (id_motorista) {
      params.push(id_motorista);
      conds.push(`r.id_motorista = $${params.length}`);
    }
    if (status) { params.push(status); conds.push(`r.status = $${params.length}`); }
    if (aceite) { params.push(aceite); conds.push(`r.aceite = $${params.length}`); }

    const where = conds.length ? 'WHERE ' + conds.join(' AND ') : '';
    const countParams = [...params];
    const countRow = await one(`SELECT COUNT(*)::int as total FROM rotas r ${where}`, countParams);

    params.push(parseInt(limit), offset);
    const dados = await all(
      `SELECT r.id, r.origem, r.destino, r.status, r.valor_frete::float,
              r.data_viagem::text, r.distancia_km::float, r.observacoes,
              r.criado_em::text, r.regiao,
              r.aceite, r.motivo_recusa, r.respondida_em::text,
              m.nome as motorista_nome,
              v.placa as veiculo_placa, v.modelo as veiculo_modelo
       FROM rotas r
       LEFT JOIN motoristas m ON m.id = r.id_motorista
       LEFT JOIN veiculos   v ON v.id = r.id_veiculo
       ${where}
       ORDER BY r.data_viagem DESC
       LIMIT $${params.length-1} OFFSET $${params.length}`,
      params
    );
    res.json({ total: countRow.total, pagina: parseInt(page), dados });
  } catch (e) {
    res.status(500).json({ erro: erroInterno(req, e) });
  }
});

router.post('/rotas', autenticar, suporteMotorista, async (req, res) => {
  try {
    const { id_motorista, id_veiculo, data_viagem, origem, destino, regiao, distancia_km, valor_frete, observacoes } = req.body;
    if (!id_motorista || !data_viagem || !origem || !destino) {
      return res.status(400).json({ erro: 'Campos obrigatórios faltando.' });
    }
    const m = await one(`SELECT id FROM motoristas WHERE id = $1 AND status = 'aprovado'`, [id_motorista]);
    if (!m) return res.status(400).json({ erro: 'Motorista não encontrado ou não aprovado.' });
    const r = await one(
      `INSERT INTO rotas (id_motorista, id_veiculo, data_viagem, origem, destino, regiao, distancia_km, valor_frete, observacoes, aceite)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,'pendente')
       RETURNING *, valor_frete::float, data_viagem::text`,
      [id_motorista, id_veiculo||null, data_viagem, origem.trim(), destino.trim(),
       regiao||null, distancia_km||null, parseFloat(valor_frete)||0, observacoes||null]
    );
    // A rota só vale depois do aceite: o motorista precisa saber que tem uma
    // esperando resposta.
    await notif.avisarMotorista(
      id_motorista, 'rota_atribuida',
      `Nova rota para você: ${origem.trim()} → ${destino.trim()}`,
      'Abra Minhas Rotas para aceitar ou recusar.',
      'rotas'
    );
    res.status(201).json(r);
  } catch (e) {
    res.status(500).json({ erro: erroInterno(req, e) });
  }
});

router.patch('/rotas/:id/status', autenticar, suporteMotorista, async (req, res) => {
  try {
    const validos = ['agendada','em_transito','entregue','cancelada'];
    if (!validos.includes(req.body.status)) return res.status(400).json({ erro: 'Status inválido.' });
    // Rota sem aceite não sai do lugar: iniciar uma viagem que o motorista
    // não confirmou (ou recusou) seria escalar alguém que não vai.
    if (req.body.status === 'em_transito') {
      const atual = await one('SELECT aceite FROM rotas WHERE id = $1', [req.params.id]);
      if (atual && atual.aceite !== 'aceita') {
        return res.status(409).json({ erro: atual.aceite === 'recusada'
          ? 'O motorista recusou esta rota. Atribua a outro motorista.'
          : 'Aguardando o motorista aceitar a rota.' });
      }
    }
    const r = await one(
      `UPDATE rotas SET status=$1, atualizado_em=NOW() WHERE id=$2
       RETURNING *, valor_frete::float, data_viagem::text`,
      [req.body.status, req.params.id]
    );
    if (!r) return res.status(404).json({ erro: 'Rota não encontrada.' });
    res.json(r);
  } catch (e) {
    res.status(500).json({ erro: erroInterno(req, e) });
  }
});

// O motorista responde à rota atribuída a ele: aceita ou recusa com motivo.
// Só a própria rota, só enquanto está pendente e ainda agendada.
router.patch('/rotas/:id/resposta', autenticar, async (req, res) => {
  try {
    if (req.user.perfil !== 'motorista') {
      return res.status(403).json({ erro: 'Só o motorista da rota pode responder.' });
    }
    const { resposta, motivo } = req.body || {};
    if (!['aceita', 'recusada'].includes(resposta)) {
      return res.status(400).json({ erro: 'Resposta inválida.' });
    }
    const motivoLimpo = String(motivo || '').trim().slice(0, 500);
    if (resposta === 'recusada' && !motivoLimpo) {
      return res.status(400).json({ erro: 'Diga o motivo da recusa.' });
    }
    const r = await one(
      `UPDATE rotas SET aceite = $1, motivo_recusa = $2, respondida_em = NOW(), atualizado_em = NOW()
        WHERE id = $3 AND id_motorista = $4 AND aceite = 'pendente' AND status = 'agendada'
        RETURNING id, origem, destino, aceite, motivo_recusa, respondida_em::text`,
      [resposta, resposta === 'recusada' ? motivoLimpo : null, req.params.id, req.user.id]
    );
    if (!r) return res.status(409).json({ erro: 'Esta rota não está mais aguardando resposta.' });

    const equipe = await all(
      `SELECT id FROM usuarios WHERE ativo = true AND perfil = ANY($1::text[])`,
      [['admin', 'colaborador', 'operador']]
    );
    for (const u of equipe) {
      await notif.avisar({
        dono_id: u.id, dono_tipo: 'usuario',
        tipo: resposta === 'aceita' ? 'rota_aceita' : 'rota_recusada',
        titulo: `${req.user.nome || 'Motorista'} ${resposta === 'aceita' ? 'aceitou' : 'recusou'} a rota ${r.origem} → ${r.destino}`,
        mensagem: resposta === 'recusada' ? `Motivo: ${motivoLimpo}` : null,
        secao: 'rotas',
      });
    }
    await auditar(req, resposta === 'aceita' ? 'rota_aceita' : 'rota_recusada', {
      alvo_tipo: 'rota', alvo_id: r.id, detalhe: motivoLimpo || null,
    });
    res.json(r);
  } catch (e) {
    res.status(500).json({ erro: erroInterno(req, e) });
  }
});

// ════════════════════════════════════
//  FEEDBACKS
// ════════════════════════════════════
router.get('/feedbacks', autenticar, async (req, res) => {
  try {
    const { status, tipo } = req.query;
    const params = [];
    const conds  = [];
    if (req.user.perfil === 'motorista') { params.push(req.user.id); conds.push(`f.id_motorista = $${params.length}`); }
    if (status) { params.push(status); conds.push(`f.status = $${params.length}`); }
    if (tipo)   { params.push(tipo);   conds.push(`f.tipo   = $${params.length}`); }
    const where = conds.length ? 'WHERE ' + conds.join(' AND ') : '';

    // O nome de quem abriu e de quem resolveu é informação INTERNA: serve
    // para a equipe saber de quem foi a decisão. O motorista vê o próprio
    // feedback sem esses nomes — ele não precisa saber qual pessoa do
    // escritório mexeu no registro dele.
    const ehMotorista = req.user.perfil === 'motorista';
    const colunasEquipe = ehMotorista
      ? ''
      : ', ua.nome AS criado_por_nome, ur.nome AS resolvido_por_nome';
    const juncoesEquipe = ehMotorista
      ? ''
      : `LEFT JOIN usuarios ua ON ua.id = f.criado_por
         LEFT JOIN usuarios ur ON ur.id = f.resolvido_por`;

    const dados = await all(
      `SELECT f.*, f.criado_em::text, m.nome as motorista_nome${colunasEquipe}
       FROM feedbacks f
       LEFT JOIN motoristas m ON m.id = f.id_motorista
       ${juncoesEquipe}
       ${where} ORDER BY f.criado_em DESC`,
      params
    );
    res.json(dados);
  } catch (e) {
    res.status(500).json({ erro: erroInterno(req, e) });
  }
});

router.post('/feedbacks', autenticar, async (req, res) => {
  try {
    const id_motorista = req.user.perfil === 'motorista' ? req.user.id : req.body.id_motorista;
    const { tipo, mensagem, setor } = req.body;
    if (!id_motorista || !tipo || !mensagem) return res.status(400).json({ erro: 'Campos obrigatórios faltando.' });
    if (mensagem.length < 10) return res.status(400).json({ erro: 'Mensagem muito curta.' });
    const setoresValidos = ['operacao', 'captacao', 'financeiro'];
    const setorFinal = setoresValidos.includes(setor) ? setor : 'operacao';
    // Quem DIGITOU. Nulo quando é o próprio motorista, que já está
    // identificado por `id_motorista` — `usuarios` e `motoristas` são tabelas
    // diferentes e a coluna referencia `usuarios`.
    const criado_por = req.user.perfil === 'motorista' ? null : req.user.id;
    const f = await one(
      `INSERT INTO feedbacks (id_motorista, tipo, mensagem, setor, criado_por)
       VALUES ($1,$2,$3,$4,$5) RETURNING *, criado_em::text`,
      [id_motorista, tipo, mensagem.trim(), setorFinal, criado_por]
    );
    res.status(201).json(f);
  } catch (e) {
    res.status(500).json({ erro: erroInterno(req, e) });
  }
});

const STATUS_FEEDBACK = ['aberto', 'em_analise', 'resolvido'];

/**
 * Mudar o status de um feedback.
 *
 * Três coisas que faltavam aqui:
 *
 * 1. VALIDAÇÃO. `req.body.status` ia cru para o SQL e `req.params.id`
 *    tampouco era conferido — quem barrava era o CHECK do Postgres, e o erro
 *    voltava como 500 com a mensagem do banco vazando para o cliente.
 *
 * 2. SEGREGAÇÃO. Não havia leitura do registro antes do UPDATE, então quem
 *    abria um feedback podia fechá-lo no segundo seguinte. Resolver é a
 *    decisão que encerra o assunto; ela precisa de outra pessoa. Analisar e
 *    responder continuam liberados para o autor — o que se quer evitar é o
 *    fecho sem ninguém olhar, não o tratamento.
 *
 * 3. RASTRO. Nenhuma chamada a `auditar` neste arquivo. Agora a mudança de
 *    status registra origem → destino, como `indicacao_status` já faz.
 */
router.patch('/feedbacks/:id/status', autenticar, suporteMotorista, async (req, res) => {
  try {
    if (!val.validarUUID(req.params.id)) return res.status(400).json({ erro: 'Identificador inválido.' });

    const { status } = req.body;
    if (!STATUS_FEEDBACK.includes(status)) return res.status(400).json({ erro: 'Status inválido.' });

    const atual = await one('SELECT status, criado_por FROM feedbacks WHERE id = $1', [req.params.id]);
    if (!atual) return res.status(404).json({ erro: 'Não encontrado.' });

    // O admin tem a palavra final e pode fechar até o que ele mesmo abriu.
    if (status === 'resolvido' && atual.criado_por && atual.criado_por === req.user.id
        && req.user.perfil !== 'admin') {
      return res.status(403).json({
        erro: 'Quem abriu o feedback não pode marcá-lo como resolvido. Peça a outra pessoa da equipe.',
      });
    }

    const f = await one(
      `UPDATE feedbacks SET
         status=$1,
         resolvido_por=CASE WHEN $1='resolvido' THEN $2::uuid ELSE NULL END,
         resolvido_em =CASE WHEN $1='resolvido' THEN NOW() ELSE NULL END
       WHERE id=$3 RETURNING *`,
      [status, req.user.id, req.params.id]
    );

    await auditar(req, 'feedback_status', {
      alvo_tipo: 'feedback',
      alvo_id: f.id,
      detalhe: `${atual.status} → ${status}`,
    });

    res.json(f);
  } catch (e) {
    console.error('PATCH /feedbacks/:id/status:', e.message);
    res.status(500).json({ erro: 'Não consegui mudar o status do feedback.' });
  }
});

router.patch('/feedbacks/:id/resposta', autenticar, suporteMotorista, async (req, res) => {
  try {
    const { resposta } = req.body;
    if (!resposta || !resposta.trim()) return res.status(400).json({ erro: 'Escreva uma resposta.' });
    const f = await one(
      `UPDATE feedbacks SET resposta=$1, respondido_em=NOW() WHERE id=$2 RETURNING *, respondido_em::text`,
      [resposta.trim(), req.params.id]
    );
    if (!f) return res.status(404).json({ erro: 'Não encontrado.' });
    res.json(f);
  } catch (e) { res.status(500).json({ erro: erroInterno(req, e) }); }
});

// DELETE /api/feedbacks/:id — só o admin apaga de vez.
router.delete('/feedbacks/:id', autenticar, exigir('registros_excluir'), async (req, res) => {
  try {
    if (!val.validarUUID(req.params.id)) return res.status(400).json({ erro: 'ID inválido.' });
    const f = await one(
      `SELECT f.id, f.tipo, f.mensagem, m.nome AS motorista
         FROM feedbacks f LEFT JOIN motoristas m ON m.id = f.id_motorista WHERE f.id = $1`,
      [req.params.id]
    );
    if (!f) return res.status(404).json({ erro: 'Feedback não encontrado.' });
    await run('DELETE FROM feedbacks WHERE id = $1', [f.id]);
    await auditar(req, 'feedback_excluido', {
      alvo_tipo: 'feedback', alvo_id: f.id,
      detalhe: `${f.motorista || '—'} · ${f.tipo}: ${String(f.mensagem || '').slice(0, 120)}`,
    });
    res.json({ ok: true });
  } catch (e) {
    res.status(500).json({ erro: erroInterno(req, e) });
  }
});

// ════════════════════════════════════
//  NOTIFICAÇÕES (o sininho)
// ════════════════════════════════════
router.get('/notificacoes', autenticar, async (req, res) => {
  try {
    const tipoDono = req.user.perfil === 'motorista' ? 'motorista' : 'usuario';
    const lista = await all(
      `SELECT id, tipo, titulo, mensagem, secao, lida, criado_em::text
         FROM notificacoes WHERE dono_id = $1 AND dono_tipo = $2
        ORDER BY criado_em DESC LIMIT 50`,
      [req.user.id, tipoDono]
    );
    res.json({ nao_lidas: lista.filter(n => !n.lida).length, notificacoes: lista });
  } catch (e) {
    res.status(500).json({ erro: erroInterno(req, e) });
  }
});

router.post('/notificacoes/lidas', autenticar, async (req, res) => {
  try {
    const tipoDono = req.user.perfil === 'motorista' ? 'motorista' : 'usuario';
    const ids = Array.isArray(req.body?.ids) ? req.body.ids.filter(val.validarUUID) : null;
    await notif.marcarLidas(req.user.id, tipoDono, ids);
    res.json({ nao_lidas: await notif.contarNaoLidas(req.user.id, tipoDono) });
  } catch (e) {
    res.status(500).json({ erro: erroInterno(req, e) });
  }
});

// ════════════════════════════════════
//  FIRST — hubs e tabela de frete
// ════════════════════════════════════
router.get('/hubs-first', autenticar, async (req, res) => {
  try {
    // O escritório precisa ver a malha inteira do First — as 48 regiões, qual
    // tabela de frete vale em cada uma e quantos motoristas saem de lá. O
    // motorista só precisa da lista para escolher; contagem de gente não é
    // assunto dele.
    const detalhado = req.user.perfil !== 'motorista';
    res.json(await all(
      `SELECT h.id, h.cod_hub, h.cidade_hub, h.uf,
              CASE WHEN h.uf = 'MG' THEN 'mg' ELSE 'geral' END AS tabela_frete
              ${detalhado ? `,
              (SELECT COUNT(*)::int FROM motoristas m
                WHERE m.id_hub_first = h.id AND m.status <> 'inativo') AS motoristas` : ''}
         FROM hubs_first h
        WHERE h.ativo = true
        ORDER BY (h.uf = 'GERAL'), h.uf, h.cidade_hub, h.cod_hub`
    ));
  } catch (e) {
    res.status(500).json({ erro: erroInterno(req, e) });
  }
});

// A tabela que o motorista consulta antes de lançar, e o financeiro usa para
// conferir. Sem `?tabela=`, devolve a que vale para quem está pedindo.
router.get('/frete-first', autenticar, async (req, res) => {
  try {
    let tabela = String(req.query.tabela || '').toLowerCase();
    // O motorista vê só a tabela da região dele, peça a que pedir.
    if (req.user.perfil === 'motorista' || !frete.TABELAS.includes(tabela)) {
      let uf = null;
      if (req.user.perfil === 'motorista') {
        const m = await one(
          `SELECT h.uf FROM motoristas m LEFT JOIN hubs_first h ON h.id = m.id_hub_first WHERE m.id = $1`,
          [req.user.id]
        );
        uf = m?.uf || null;
      }
      tabela = frete.tabelaDoUf(uf);
    }
    res.json({
      tabela,
      nome: tabela === 'mg' ? 'Minas Gerais' : 'Demais regiões',
      perfis: await frete.perfisDisponiveis(tabela),
      linhas: await frete.tabelaCompleta(tabela),
      km_maximo: frete.KM_MAXIMO,
    });
  } catch (e) {
    res.status(500).json({ erro: erroInterno(req, e) });
  }
});

// Simulação: o motorista digita o KM da ida e vê o valor antes de lançar.
router.post('/frete-first/calcular', autenticar, async (req, res) => {
  try {
    let uf = req.body?.uf || null;
    if (!uf && req.user.perfil === 'motorista') {
      const m = await one(
        `SELECT h.uf FROM motoristas m LEFT JOIN hubs_first h ON h.id = m.id_hub_first WHERE m.id = $1`,
        [req.user.id]
      );
      uf = m?.uf || null;
    }
    const r = await frete.calcular({ km_ida: req.body?.km_ida, perfil: req.body?.perfil, uf });
    if (!r.ok) return res.status(400).json({ erro: r.erro });
    res.json(r);
  } catch (e) {
    res.status(500).json({ erro: erroInterno(req, e) });
  }
});

// ════════════════════════════════════
//  OCORRÊNCIAS DE ROTA
// ════════════════════════════════════
// Separado de Feedbacks de propósito. Feedback é opinião sobre o serviço;
// ocorrência é problema NA ROTA — atraso, avaria, acidente, carga, veículo.
// Enquanto os dois dividiam a mesma lista, o que era urgente sumia no meio de
// elogio e sugestão.
const TIPOS_OCOR = ['atraso', 'avaria', 'acidente', 'carga', 'veiculo', 'via', 'cliente', 'roubo', 'outro'];
const GRAVIDADES = ['baixa', 'media', 'alta'];
const STATUS_OCOR = ['aberta', 'em_analise', 'resolvida'];

router.get('/ocorrencias', autenticar, async (req, res) => {
  try {
    const { status, tipo, gravidade } = req.query;
    const params = [];
    const conds  = [];
    if (req.user.perfil === 'motorista') { params.push(req.user.id); conds.push(`o.id_motorista = $${params.length}`); }
    if (STATUS_OCOR.includes(status))    { params.push(status);      conds.push(`o.status = $${params.length}`); }
    if (TIPOS_OCOR.includes(tipo))       { params.push(tipo);        conds.push(`o.tipo = $${params.length}`); }
    if (GRAVIDADES.includes(gravidade))  { params.push(gravidade);   conds.push(`o.gravidade = $${params.length}`); }
    const where = conds.length ? 'WHERE ' + conds.join(' AND ') : '';
    // Quem abriu e quem resolveu só interessa — e só pode aparecer — para o
    // escritório. Nome de funcionário não desce para a tela do motorista.
    const colsAutor = req.user.perfil === 'motorista'
      ? ''
      : ', o.criado_por, o.resolvido_em::text, ua.nome AS criado_por_nome, ur.nome AS resolvido_por_nome';
    const joinAutor = req.user.perfil === 'motorista'
      ? ''
      : `LEFT JOIN usuarios ua ON ua.id = o.criado_por
         LEFT JOIN usuarios ur ON ur.id = o.resolvido_por`;
    // A foto NÃO vem na listagem. Vinha, e cada ocorrência arrastava alguns MB
    // de base64: 300 ocorrências viravam uma resposta de centenas de MB para
    // desenhar uma lista onde a foto é uma miniatura. Agora a lista diz que
    // existe foto e o tamanho dela; o conteúdo sai em /ocorrencias/:id/foto,
    // só quando alguém clica.
    const dados = await all(
      `SELECT o.id, o.id_motorista, o.id_rota, o.tipo, o.gravidade,
              o.data_ocorrencia::text, o.local, o.descricao, o.status,
              (o.foto IS NOT NULL) AS tem_foto, LENGTH(o.foto) AS foto_bytes,
              o.resposta, o.respondido_em::text, o.criado_em::text,
              m.nome AS motorista_nome,
              r.origem AS rota_origem, r.destino AS rota_destino, r.data_viagem::text AS rota_data,
              u.nome AS respondido_por_nome
              ${colsAutor}
         FROM ocorrencias o
         LEFT JOIN motoristas m ON m.id = o.id_motorista
         LEFT JOIN rotas      r ON r.id = o.id_rota
         LEFT JOIN usuarios   u ON u.id = o.respondido_por
         ${joinAutor}
         ${where}
        ORDER BY CASE o.status WHEN 'aberta' THEN 0 WHEN 'em_analise' THEN 1 ELSE 2 END,
                 CASE o.gravidade WHEN 'alta' THEN 0 WHEN 'media' THEN 1 ELSE 2 END,
                 o.data_ocorrencia DESC, o.criado_em DESC
        LIMIT 300`,
      params
    );
    res.json(dados);
  } catch (e) {
    res.status(500).json({ erro: erroInterno(req, e) });
  }
});

// GET /api/ocorrencias/:id/foto — a foto, só quando pedem
router.get('/ocorrencias/:id/foto', autenticar, async (req, res) => {
  try {
    if (!val.validarUUID(req.params.id)) return res.status(400).json({ erro: 'Identificador inválido.' });
    const o = await one('SELECT id_motorista, foto FROM ocorrencias WHERE id = $1', [req.params.id]);
    if (!o || !o.foto) return res.status(404).json({ erro: 'Foto não encontrada.' });
    if (req.user.perfil === 'motorista' && o.id_motorista !== req.user.id) {
      return res.status(404).json({ erro: 'Foto não encontrada.' });
    }
    res.json({ foto: arquivos.paraCliente(o.foto, req.user), foto_mime: arquivos.mimeDe(o.foto) });
  } catch (e) {
    res.status(500).json({ erro: erroInterno(req, e) });
  }
});

router.post('/ocorrencias', autenticar, async (req, res) => {
  try {
    const id_motorista = req.user.perfil === 'motorista' ? req.user.id : req.body.id_motorista;
    const { tipo, gravidade, data_ocorrencia, local, descricao, id_rota, foto } = req.body;

    if (!id_motorista) return res.status(400).json({ erro: 'Informe o motorista.' });
    if (!TIPOS_OCOR.includes(tipo)) return res.status(400).json({ erro: 'Escolha o tipo da ocorrência.' });
    if (!val.validarData(data_ocorrencia)) return res.status(400).json({ erro: 'Informe a data da ocorrência.' });
    if (data_ocorrencia > new Date().toISOString().slice(0, 10)) {
      return res.status(400).json({ erro: 'A data não pode ser no futuro.' });
    }
    const texto = val.limpar(descricao || '', 4000);
    if (texto.length < 10) return res.status(400).json({ erro: 'Descreva o que aconteceu (pelo menos 10 caracteres).' });
    if (foto && !midia.exigirMidia(res, foto, { rotulo: 'Foto' })) return;
    if (id_rota && !val.validarUUID(id_rota)) return res.status(400).json({ erro: 'Rota inválida.' });

    // Motorista só anexa ocorrência às rotas dele.
    if (id_rota) {
      const r = await one('SELECT id_motorista FROM rotas WHERE id = $1', [id_rota]);
      if (!r) return res.status(400).json({ erro: 'Rota não encontrada.' });
      if (req.user.perfil === 'motorista' && r.id_motorista !== req.user.id) {
        return res.status(403).json({ erro: 'Essa rota não é sua.' });
      }
    }

    const o = await one(
      `INSERT INTO ocorrencias (id_motorista, id_rota, tipo, gravidade, data_ocorrencia, local, descricao, foto, criado_por)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
       RETURNING *, data_ocorrencia::text, criado_em::text`,
      [
        id_motorista, id_rota || null, tipo,
        GRAVIDADES.includes(gravidade) ? gravidade : 'media',
        data_ocorrencia, val.limpar(local || '', 160) || null, texto,
        foto ? await arquivos.guardar(foto, { prefixo: 'ocorrencia' }) : null,
        // Nulo quando é o próprio motorista: ali `id_motorista` já diz quem
        // abriu, e ele não resolve ocorrência de ninguém.
        req.user.perfil === 'motorista' ? null : req.user.id,
      ]
    );
    res.status(201).json(o);
  } catch (e) {
    res.status(500).json({ erro: erroInterno(req, e) });
  }
});

router.patch('/ocorrencias/:id/status', autenticar, exigir('ocorrencias'), async (req, res) => {
  try {
    if (!val.validarUUID(req.params.id)) return res.status(400).json({ erro: 'Identificador inválido.' });
    if (!STATUS_OCOR.includes(req.body.status)) return res.status(400).json({ erro: 'Status inválido.' });

    const atual = await one('SELECT status, criado_por FROM ocorrencias WHERE id = $1', [req.params.id]);
    if (!atual) return res.status(404).json({ erro: 'Ocorrência não encontrada.' });

    // Mesma segregação do feedback: dar como resolvida encerra o assunto, e
    // encerrar exige outra pessoa. Analisar, responder e reabrir continuam
    // liberados para quem abriu — o que se evita é o fecho sem ninguém olhar.
    if (req.body.status === 'resolvida' && atual.criado_por && atual.criado_por === req.user.id
        && req.user.perfil !== 'admin') {
      return res.status(403).json({
        erro: 'Quem abriu a ocorrência não pode marcá-la como resolvida. Peça a outra pessoa da equipe.',
      });
    }

    const o = await one(
      `UPDATE ocorrencias SET
         status=$1,
         resolvido_por=CASE WHEN $1='resolvida' THEN $2::uuid ELSE NULL END,
         resolvido_em =CASE WHEN $1='resolvida' THEN NOW() ELSE NULL END,
         atualizado_em=NOW()
       WHERE id=$3
       RETURNING *, data_ocorrencia::text, criado_em::text`,
      [req.body.status, req.user.id, req.params.id]
    );

    // Reabrir é um caso à parte no aviso: dar como resolvida por engano
    // acontece, e o motorista precisa saber que o assunto voltou — senão ele
    // recebeu "resolvida" ontem e ninguém mais fala nisso.
    const reabrindo = atual.status === 'resolvida' && o.status !== 'resolvida';
    const avisos = {
      aberta:     reabrindo ? 'Sua ocorrência foi reaberta' : null,
      em_analise: reabrindo ? 'Sua ocorrência foi reaberta e está em análise' : 'Sua ocorrência entrou em análise',
      resolvida:  'Sua ocorrência foi resolvida',
    };
    if (avisos[o.status]) {
      await notif.avisarMotorista(o.id_motorista, 'ocorrencia_' + o.status,
        avisos[o.status], null, 'ocorrencias');
    }

    await auditar(req, 'ocorrencia_status', {
      alvo_tipo: 'ocorrencia',
      alvo_id: o.id,
      detalhe: `${atual.status} → ${o.status}` + (reabrindo ? ' (reaberta)' : ''),
    });

    res.json(o);
  } catch (e) {
    console.error('PATCH /ocorrencias/:id/status:', e.message);
    res.status(500).json({ erro: 'Não consegui mudar o status da ocorrência.' });
  }
});

router.patch('/ocorrencias/:id/resposta', autenticar, exigir('ocorrencias'), async (req, res) => {
  try {
    const resposta = val.limpar(req.body.resposta || '', 4000);
    if (resposta.length < 2) return res.status(400).json({ erro: 'Escreva uma resposta.' });
    const o = await one(
      `UPDATE ocorrencias SET resposta=$1, respondido_em=NOW(), respondido_por=$2, atualizado_em=NOW()
        WHERE id=$3 RETURNING *, data_ocorrencia::text, respondido_em::text`,
      [resposta, req.user.id, req.params.id]
    );
    if (!o) return res.status(404).json({ erro: 'Ocorrência não encontrada.' });
    await notif.avisarMotorista(o.id_motorista, 'ocorrencia_respondida',
      'Sua ocorrência foi respondida', resposta, 'ocorrencias');
    res.json(o);
  } catch (e) { res.status(500).json({ erro: erroInterno(req, e) }); }
});

// DELETE /api/ocorrencias/:id — só o admin apaga de vez (com a foto).
router.delete('/ocorrencias/:id', autenticar, exigir('registros_excluir'), async (req, res) => {
  try {
    if (!val.validarUUID(req.params.id)) return res.status(400).json({ erro: 'ID inválido.' });
    const o = await one(
      `SELECT o.id, o.tipo, o.descricao, o.foto, m.nome AS motorista
         FROM ocorrencias o LEFT JOIN motoristas m ON m.id = o.id_motorista WHERE o.id = $1`,
      [req.params.id]
    );
    if (!o) return res.status(404).json({ erro: 'Ocorrência não encontrada.' });
    await run('DELETE FROM ocorrencias WHERE id = $1', [o.id]);
    // Banco primeiro, arquivo depois: se o arquivo falhar, sobra só um órfão.
    await arquivos.apagar(o.foto).catch((e) => console.error('foto da ocorrência:', e.message));
    await auditar(req, 'ocorrencia_excluida', {
      alvo_tipo: 'ocorrencia', alvo_id: o.id,
      detalhe: `${o.motorista || '—'} · ${o.tipo}: ${String(o.descricao || '').slice(0, 120)}`,
    });
    res.json({ ok: true });
  } catch (e) {
    res.status(500).json({ erro: erroInterno(req, e) });
  }
});

// ════════════════════════════════════
//  TABELA DE VALORES
// ════════════════════════════════════
router.get('/tabela-valores', autenticar, exigirLeituraValores, async (req, res) => {
  try {
    const { regiao } = req.query;
    const params = [];
    const conds  = ['ativo = true'];
    if (regiao) { params.push(`%${regiao}%`); conds.push(`regiao ILIKE $${params.length}`); }
    const dados = await all(
      `SELECT *, valor_base::float, valor_por_km::float FROM tabela_valores
       WHERE ${conds.join(' AND ')} ORDER BY regiao, tipo_veiculo`,
      params
    );
    res.json(dados);
  } catch (e) {
    res.status(500).json({ erro: erroInterno(req, e) });
  }
});

router.post('/tabela-valores', autenticar, exigir('tabela_valores'), async (req, res) => {
  try {
    const { tipo_veiculo, tipo_carroceria, regiao, valor_base, valor_por_km, descricao } = req.body;
    const v = await one(
      `INSERT INTO tabela_valores (tipo_veiculo, tipo_carroceria, regiao, valor_base, valor_por_km, descricao)
       VALUES ($1,$2,$3,$4,$5,$6) RETURNING *, valor_base::float, valor_por_km::float`,
      [tipo_veiculo, tipo_carroceria||null, regiao.trim(), parseFloat(valor_base), valor_por_km?parseFloat(valor_por_km):null, descricao||null]
    );
    res.status(201).json(v);
  } catch (e) { res.status(500).json({ erro: erroInterno(req, e) }); }
});

router.delete('/tabela-valores/:id', autenticar, exigir('tabela_valores'), async (req, res) => {
  try {
    await run('UPDATE tabela_valores SET ativo = false WHERE id = $1', [req.params.id]);
    res.json({ mensagem: 'Removido.' });
  } catch (e) { res.status(500).json({ erro: erroInterno(req, e) }); }
});

// ════════════════════════════════════
//  METAS
// ════════════════════════════════════
router.get('/metas', autenticar, async (req, res) => {
  try {
    const { mes_ref, status, id_motorista } = req.query;
    const params = [];
    const conds  = [];
    if (req.user.perfil === 'motorista') { params.push(req.user.id); conds.push(`mt.id_motorista = $${params.length}`); }
    else if (id_motorista) { params.push(id_motorista); conds.push(`mt.id_motorista = $${params.length}`); }
    if (mes_ref) { params.push(mes_ref); conds.push(`mt.mes_ref = $${params.length}`); }
    if (status)  { params.push(status);  conds.push(`mt.status  = $${params.length}`); }
    const where = conds.length ? 'WHERE ' + conds.join(' AND ') : '';
    const dados = await all(
      `SELECT mt.*, mt.valor_meta::float, mt.valor_atual::float,
              ROUND((mt.valor_atual / NULLIF(mt.valor_meta,0) * 100)::numeric, 1)::float as percentual,
              m.nome as motorista_nome
       FROM metas mt LEFT JOIN motoristas m ON m.id = mt.id_motorista
       ${where} ORDER BY mt.criado_em DESC`,
      params
    );
    res.json(dados);
  } catch (e) {
    res.status(500).json({ erro: erroInterno(req, e) });
  }
});

router.post('/metas', autenticar, adminOuOperador, async (req, res) => {
  try {
    const { id_motorista, titulo, tipo, valor_meta, mes_ref } = req.body;
    const mt = await one(
      `INSERT INTO metas (id_motorista, titulo, tipo, valor_meta, mes_ref)
       VALUES ($1,$2,$3,$4,$5) RETURNING *, valor_meta::float, valor_atual::float`,
      [id_motorista, titulo.trim(), tipo, parseFloat(valor_meta), mes_ref]
    );
    res.status(201).json(mt);
  } catch (e) { res.status(500).json({ erro: erroInterno(req, e) }); }
});

router.patch('/metas/:id/progresso', autenticar, adminOuOperador, async (req, res) => {
  try {
    const mt = await one('SELECT * FROM metas WHERE id = $1', [req.params.id]);
    if (!mt) return res.status(404).json({ erro: 'Meta não encontrada.' });
    const novoValor = parseFloat(req.body.valor_atual);
    const status = novoValor >= parseFloat(mt.valor_meta) ? 'atingida' : 'em_andamento';
    const atualizado = await one(
      `UPDATE metas SET valor_atual=$1, status=$2 WHERE id=$3
       RETURNING *, valor_meta::float, valor_atual::float`,
      [novoValor, status, req.params.id]
    );
    res.json(atualizado);
  } catch (e) { res.status(500).json({ erro: erroInterno(req, e) }); }
});

router.delete('/metas/:id', autenticar, adminOuOperador, async (req, res) => {
  try { await run('DELETE FROM metas WHERE id = $1', [req.params.id]); res.json({ mensagem: 'Removido.' }); }
  catch (e) { res.status(500).json({ erro: erroInterno(req, e) }); }
});

// ════════════════════════════════════
//  FINANCEIRO
// ════════════════════════════════════
router.get('/financeiro', autenticar, exigir('financeiro'), async (req, res) => {
  try {
    if (req.user.perfil !== 'motorista' && !['admin','operador','colaborador'].includes(req.user.perfil)) {
      return res.status(403).json({ erro: 'Acesso negado.' });
    }
    const { tipo, status, mes } = req.query;
    const params = [];
    const conds  = [];

    if (req.user.perfil === 'motorista') {
      params.push(req.user.id);
      conds.push(`f.id_motorista = $${params.length}`);
    }
    if (tipo)   { params.push(tipo);   conds.push(`f.tipo   = $${params.length}`); }
    if (status) { params.push(status); conds.push(`f.status = $${params.length}`); }
    if (mes)    { params.push(mes);    conds.push(`TO_CHAR(f.data,'YYYY-MM') = $${params.length}`); }
    const where = conds.length ? 'WHERE ' + conds.join(' AND ') : '';

    const [registros, totais] = await Promise.all([
      all(`SELECT f.*, f.valor::float, f.data::text, m.nome as motorista_nome
           FROM financeiro f LEFT JOIN motoristas m ON m.id = f.id_motorista
           ${where} ORDER BY f.data DESC`, params),
      one(`SELECT
             COALESCE(SUM(CASE WHEN tipo='receita' AND status='pago' THEN valor ELSE 0 END),0)::float as receitas,
             COALESCE(SUM(CASE WHEN tipo='despesa' AND status='pago' THEN valor ELSE 0 END),0)::float as despesas,
             COALESCE(SUM(CASE WHEN status='pendente' THEN valor ELSE 0 END),0)::float as pendentes
           FROM financeiro f ${where}`, params)
    ]);

    totais.lucro = totais.receitas - totais.despesas;
    res.json({ totais, registros });
  } catch (e) {
    res.status(500).json({ erro: erroInterno(req, e) });
  }
});

router.post('/financeiro', autenticar, exigir('financeiro'), async (req, res) => {
  try {
    const { tipo, categoria, descricao, valor, data, id_motorista, status = 'pendente' } = req.body;
    const f = await one(
      `INSERT INTO financeiro (tipo, categoria, descricao, valor, data, id_motorista, status)
       VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *, valor::float, data::text`,
      [tipo, categoria.trim(), descricao.trim(), parseFloat(valor), data, id_motorista||null, status]
    );
    res.status(201).json(f);
  } catch (e) { res.status(500).json({ erro: erroInterno(req, e) }); }
});

router.patch('/financeiro/:id/status', autenticar, exigir('financeiro'), async (req, res) => {
  try {
    const f = await one('UPDATE financeiro SET status=$1 WHERE id=$2 RETURNING *, valor::float', [req.body.status, req.params.id]);
    if (!f) return res.status(404).json({ erro: 'Não encontrado.' });
    res.json(f);
  } catch (e) { res.status(500).json({ erro: erroInterno(req, e) }); }
});

router.delete('/financeiro/:id', autenticar, exigir('financeiro'), async (req, res) => {
  try { await run('DELETE FROM financeiro WHERE id = $1', [req.params.id]); res.json({ mensagem: 'Removido.' }); }
  catch (e) { res.status(500).json({ erro: erroInterno(req, e) }); }
});

// ════════════════════════════════════
//  CONFIG
// ════════════════════════════════════
router.get('/config', autenticar, exigir('integracoes'), async (req, res) => {
  try {
    const rows = await all(`SELECT chave, valor FROM config`);
    const cfg = {};
    rows.forEach(r => { cfg[r.chave] = r.chave === 'zapi_token' ? '••••' + r.valor.slice(-4) : r.valor; });
    res.json(cfg);
  } catch (e) {
    res.status(500).json({ erro: erroInterno(req, e) });
  }
});

router.post('/config', autenticar, exigir('integracoes'), async (req, res) => {
  try {
    const campos = ['zapi_instance','zapi_token','zapi_client_token','numero_admin'];
    for (const c of campos) {
      if (req.body[c]) {
        await run(
          `INSERT INTO config (chave, valor, atualizado_em) VALUES ($1,$2,NOW())
           ON CONFLICT (chave) DO UPDATE SET valor=$2, atualizado_em=NOW()`,
          [c, req.body[c].trim()]
        );
      }
    }
    res.json({ mensagem: 'Configuração salva.' });
  } catch (e) { res.status(500).json({ erro: erroInterno(req, e) }); }
});

router.post('/config/testar-whatsapp', autenticar, exigir('integracoes'), async (req, res) => {
  try {
    const rows = await all(`SELECT chave, valor FROM config`);
    const cfg = {};
    rows.forEach(r => { cfg[r.chave] = r.valor; });
    if (!cfg.zapi_instance || !cfg.zapi_token) return res.status(400).json({ erro: 'Z-API não configurada.' });
    const numero = req.body.telefone || cfg.numero_admin;
    if (!numero) return res.status(400).json({ erro: 'Informe um número.' });
    const resp = await fetch(
      `https://api.z-api.io/instances/${cfg.zapi_instance}/token/${cfg.zapi_token}/send-text`,
      { method:'POST', headers:{'Content-Type':'application/json','client-token':cfg.zapi_client_token||''},
        body: JSON.stringify({ phone: numero.replace(/\D/g,''), message: '🚚 *TransLog – imediato nexway*\nTeste OK! ✅' }) }
    );
    const data = await resp.json();
    res.json({ ok: resp.ok, data });
  } catch (e) { res.status(500).json({ erro: erroInterno(req, e) }); }
});

module.exports = router;

// ════════════════════════════════════
//  OPERAÇÃO / DIÁRIAS
// ════════════════════════════════════
router.get('/operacao/perfil', autenticar, async (req, res) => {
  try {
    const id = req.user.perfil === 'motorista' ? req.user.id : req.query.id_motorista;
    if (!id) return res.status(400).json({ erro: 'Informe o motorista.' });
    const perfil = await one(
      `SELECT * FROM operacao_perfil WHERE id_motorista = $1`, [id]
    );
    res.json(perfil || null);
  } catch (e) {
    res.status(500).json({ erro: erroInterno(req, e) });
  }
});

router.post('/operacao/perfil', autenticar, async (req, res) => {
  try {
    const id_motorista = req.user.perfil === 'motorista' ? req.user.id : req.body.id_motorista;
    const { tipo_veiculo, valor_diaria, turno } = req.body;
    if (!id_motorista || !valor_diaria) {
      return res.status(400).json({ erro: 'Campos obrigatórios faltando.' });
    }
    const existente = await one('SELECT id FROM operacao_perfil WHERE id_motorista = $1', [id_motorista]);
    if (existente) {
      const p = await one(
        `UPDATE operacao_perfil SET tipo_veiculo=$1, valor_diaria=$2, turno=$3, atualizado_em=NOW()
         WHERE id_motorista=$4 RETURNING *, valor_diaria::float`,
        [tipo_veiculo||null, parseFloat(valor_diaria), turno||null, id_motorista]
      );
      return res.json(p);
    }
    const p = await one(
      `INSERT INTO operacao_perfil (id_motorista, tipo_veiculo, valor_diaria, turno)
       VALUES ($1,$2,$3,$4) RETURNING *, valor_diaria::float`,
      [id_motorista, tipo_veiculo||null, parseFloat(valor_diaria), turno||null]
    );
    res.status(201).json(p);
  } catch (e) {
    res.status(500).json({ erro: erroInterno(req, e) });
  }
});

router.get('/operacao/diarias', autenticar, async (req, res) => {
  try {
    const id_motorista = req.user.perfil === 'motorista' ? req.user.id : req.query.id_motorista;
    const { mes } = req.query;
    const params = [id_motorista];
    let where = 'id_motorista = $1';
    if (mes) { params.push(mes); where += ` AND mes_ref = $2`; }
    const diarias = await all(
      `SELECT *, valor_diaria::float, total_bruto::float, total_liquido::float
       FROM operacao_diarias WHERE ${where} ORDER BY mes_ref DESC`,
      params
    );
    res.json(diarias);
  } catch (e) {
    res.status(500).json({ erro: erroInterno(req, e) });
  }
});

router.post('/operacao/diarias', autenticar, async (req, res) => {
  try {
    const id_motorista = req.user.perfil === 'motorista' ? req.user.id : req.body.id_motorista;
    const { mes_ref, dias_trabalhados, valor_diaria, observacoes } = req.body;
    if (!id_motorista || !mes_ref || dias_trabalhados === undefined || !valor_diaria) {
      return res.status(400).json({ erro: 'Campos obrigatórios faltando.' });
    }
    const dias     = parseInt(dias_trabalhados);
    const diaria   = parseFloat(valor_diaria);
    const bruto    = dias * diaria;
    const liquido  = bruto * 0.97; // desconto 3% SEST/SENAT padrão

    const existente = await one(
      'SELECT id FROM operacao_diarias WHERE id_motorista=$1 AND mes_ref=$2',
      [id_motorista, mes_ref]
    );
    if (existente) {
      const d = await one(
        `UPDATE operacao_diarias
         SET dias_trabalhados=$1, valor_diaria=$2, total_bruto=$3, total_liquido=$4, observacoes=$5, atualizado_em=NOW()
         WHERE id_motorista=$6 AND mes_ref=$7
         RETURNING *, valor_diaria::float, total_bruto::float, total_liquido::float`,
        [dias, diaria, bruto, liquido, observacoes||null, id_motorista, mes_ref]
      );
      return res.json(d);
    }
    const d = await one(
      `INSERT INTO operacao_diarias (id_motorista, mes_ref, dias_trabalhados, valor_diaria, total_bruto, total_liquido, observacoes)
       VALUES ($1,$2,$3,$4,$5,$6,$7)
       RETURNING *, valor_diaria::float, total_bruto::float, total_liquido::float`,
      [id_motorista, mes_ref, dias, diaria, bruto, liquido, observacoes||null]
    );
    res.status(201).json(d);
  } catch (e) {
    res.status(500).json({ erro: erroInterno(req, e) });
  }
});
