// backend/routes/agenda.js — o calendário dos acontecimentos
//
// Nenhum evento é criado aqui. O calendário lê o que o sistema JÁ registra —
// rota marcada, ocorrência aberta, fechamento fechando, lançamento com data,
// CNH e exame vencendo — e devolve tudo numa lista só, ordenada por dia.
//
// Duas regras que valem mais que a forma da tela:
//
// 1. NADA É INVENTADO. Cada item tem uma linha correspondente no banco e um
//    lugar para onde levar. Compromisso que o sistema não guarda não aparece.
//
// 2. Quem vê o quê é decidido AQUI, não na tela. O motorista enxerga só a
//    própria agenda; do escritório, cada bloco depende da permissão que já
//    protege a tela de origem — quem não abre o Financeiro não vê vencimento
//    de pagamento no calendário.

const { erroInterno } = require('../lib/erroInterno');
const router = require('express').Router();
const { all } = require('../db/index');
const { autenticar } = require('../middleware/auth');
const { pode } = require('../lib/permissoes');

/** Janela máxima de consulta. Três meses cobrem o calendário e o entorno. */
const DIAS_MAX = 100;
/** Teto por fonte, para uma operação grande não devolver um mês inteiro de rotas. */
const LIMITE_POR_FONTE = 400;

const RE_DATA = /^\d{4}-\d{2}-\d{2}$/;

function faixaPedida(query) {
  const hoje = new Date();
  const primeiro = new Date(hoje.getFullYear(), hoje.getMonth(), 1);
  const ultimo = new Date(hoje.getFullYear(), hoje.getMonth() + 1, 0);
  const iso = (d) => d.toISOString().slice(0, 10);

  const de = RE_DATA.test(String(query.de || '')) ? String(query.de) : iso(primeiro);
  let ate = RE_DATA.test(String(query.ate || '')) ? String(query.ate) : iso(ultimo);

  // Faixa invertida ou grande demais volta para o limite, em vez de varrer o
  // banco inteiro porque alguém digitou o ano errado na URL.
  if (ate < de) ate = de;
  const dias = (Date.parse(ate) - Date.parse(de)) / 86400000;
  if (dias > DIAS_MAX) {
    ate = new Date(Date.parse(de) + DIAS_MAX * 86400000).toISOString().slice(0, 10);
  }
  return { de, ate };
}

// GET /api/agenda?de=AAAA-MM-DD&ate=AAAA-MM-DD
router.get('/agenda', autenticar, async (req, res) => {
  try {
    const { de, ate } = faixaPedida(req.query);
    const ehMotorista = req.user.perfil === 'motorista';
    const perfil = req.user.perfil;
    const eu = req.user.id;

    // Filtro por motorista: o motorista só vê o que é dele; o escritório pode
    // pedir um motorista específico pela querystring.
    const filtroMot = ehMotorista ? eu : (req.query.id_motorista || null);

    const eventos = [];
    const junta = (linhas, montar) => {
      for (const l of linhas) eventos.push(montar(l));
    };

    // ── Rotas ────────────────────────────────────────────────────────────
    if (ehMotorista || pode(perfil, 'rotas')) {
      const linhas = await all(
        `SELECT r.id, r.data_viagem::text AS data, r.origem, r.destino, r.status,
                r.id_motorista, m.nome AS motorista_nome, v.placa
           FROM rotas r
           JOIN motoristas m ON m.id = r.id_motorista
           LEFT JOIN veiculos v ON v.id = r.id_veiculo
          WHERE r.data_viagem BETWEEN $1 AND $2
            AND ($3::uuid IS NULL OR r.id_motorista = $3)
          ORDER BY r.data_viagem LIMIT ${LIMITE_POR_FONTE}`,
        [de, ate, filtroMot]
      );
      junta(linhas, (l) => ({
        tipo: 'rota',
        id: l.id,
        data: l.data,
        titulo: `${l.origem} → ${l.destino}`,
        detalhe: [l.placa, ehMotorista ? null : l.motorista_nome].filter(Boolean).join(' · ') || null,
        status: l.status,
        id_motorista: l.id_motorista,
        motorista_nome: ehMotorista ? null : l.motorista_nome,
      }));
    }

    // ── Ocorrências ──────────────────────────────────────────────────────
    if (ehMotorista || pode(perfil, 'ocorrencias')) {
      const linhas = await all(
        `SELECT o.id, o.data_ocorrencia::text AS data, o.tipo, o.gravidade, o.status,
                o.id_motorista, m.nome AS motorista_nome
           FROM ocorrencias o
           JOIN motoristas m ON m.id = o.id_motorista
          WHERE o.data_ocorrencia BETWEEN $1 AND $2
            AND ($3::uuid IS NULL OR o.id_motorista = $3)
          ORDER BY o.data_ocorrencia LIMIT ${LIMITE_POR_FONTE}`,
        [de, ate, filtroMot]
      );
      junta(linhas, (l) => ({
        tipo: 'ocorrencia',
        id: l.id,
        data: l.data,
        titulo: `Ocorrência: ${l.tipo}`,
        detalhe: [l.gravidade, ehMotorista ? null : l.motorista_nome].filter(Boolean).join(' · ') || null,
        status: l.status,
        id_motorista: l.id_motorista,
        motorista_nome: ehMotorista ? null : l.motorista_nome,
      }));
    }

    // ── Fechamentos ──────────────────────────────────────────────────────
    // A data é o FIM do período: é o dia em que aquele fechamento "fecha".
    // Fechamento sem período (importação antiga) não entra — colocá-lo num
    // dia qualquer seria inventar a data.
    if (ehMotorista || pode(perfil, 'fechamentos')) {
      const linhas = await all(
        `SELECT f.id, f.periodo_fim::text AS data, f.status, f.quinzena,
                f.valor_total::float AS valor, f.id_motorista, m.nome AS motorista_nome
           FROM fechamentos f
           JOIN motoristas m ON m.id = f.id_motorista
          WHERE f.periodo_fim BETWEEN $1 AND $2
            AND ($3::uuid IS NULL OR f.id_motorista = $3)
          ORDER BY f.periodo_fim LIMIT ${LIMITE_POR_FONTE}`,
        [de, ate, filtroMot]
      );
      junta(linhas, (l) => ({
        tipo: 'fechamento',
        id: l.id,
        data: l.data,
        titulo: `Fechamento ${l.quinzena ? `${l.quinzena}ª quinzena` : ''}`.trim(),
        detalhe: ehMotorista ? null : l.motorista_nome,
        status: l.status,
        valor: l.valor,
        id_motorista: l.id_motorista,
        motorista_nome: ehMotorista ? null : l.motorista_nome,
      }));
    }

    // ── Lançamentos financeiros ──────────────────────────────────────────
    // Só do escritório: é o caixa da empresa, não o pagamento de um motorista.
    if (!ehMotorista && pode(perfil, 'financeiro')) {
      const linhas = await all(
        `SELECT fi.id, fi.data::text AS data, fi.tipo, fi.categoria, fi.descricao,
                fi.valor::float AS valor, fi.status, fi.id_motorista,
                m.nome AS motorista_nome
           FROM financeiro fi
           LEFT JOIN motoristas m ON m.id = fi.id_motorista
          WHERE fi.data BETWEEN $1 AND $2
            AND ($3::uuid IS NULL OR fi.id_motorista = $3)
          ORDER BY fi.data LIMIT ${LIMITE_POR_FONTE}`,
        [de, ate, filtroMot]
      );
      junta(linhas, (l) => ({
        tipo: l.tipo === 'receita' ? 'receita' : 'despesa',
        id: l.id,
        data: l.data,
        titulo: l.descricao,
        detalhe: [l.categoria, l.motorista_nome].filter(Boolean).join(' · ') || null,
        status: l.status,
        valor: l.valor,
        id_motorista: l.id_motorista,
        motorista_nome: l.motorista_nome,
      }));
    }

    // ── Vencimentos de documento ─────────────────────────────────────────
    // CNH e toxicológico vencendo são os únicos compromissos com data futura
    // que o sistema já conhece — e os que mais tiram motorista da rua.
    if (ehMotorista || pode(perfil, 'motoristas')) {
      const linhas = await all(
        `SELECT d.id_motorista, m.nome AS motorista_nome,
                d.validade_cnh::text AS venc_cnh,
                d.validade_toxicologico::text AS venc_tox
           FROM documentos d
           JOIN motoristas m ON m.id = d.id_motorista
          WHERE (d.validade_cnh BETWEEN $1 AND $2
                 OR d.validade_toxicologico BETWEEN $1 AND $2)
            AND ($3::uuid IS NULL OR d.id_motorista = $3)
          LIMIT ${LIMITE_POR_FONTE}`,
        [de, ate, filtroMot]
      );
      for (const l of linhas) {
        if (l.venc_cnh && l.venc_cnh >= de && l.venc_cnh <= ate) {
          eventos.push({
            tipo: 'documento',
            id: `cnh-${l.id_motorista}`,
            data: l.venc_cnh,
            titulo: ehMotorista ? 'Sua CNH vence' : `CNH de ${l.motorista_nome} vence`,
            detalhe: null,
            status: 'vence',
            id_motorista: l.id_motorista,
            motorista_nome: ehMotorista ? null : l.motorista_nome,
          });
        }
        if (l.venc_tox && l.venc_tox >= de && l.venc_tox <= ate) {
          eventos.push({
            tipo: 'documento',
            id: `tox-${l.id_motorista}`,
            data: l.venc_tox,
            titulo: ehMotorista ? 'Seu exame toxicológico vence' : `Toxicológico de ${l.motorista_nome} vence`,
            detalhe: null,
            status: 'vence',
            id_motorista: l.id_motorista,
            motorista_nome: ehMotorista ? null : l.motorista_nome,
          });
        }
      }
    }

    eventos.sort((a, b) => (a.data < b.data ? -1 : a.data > b.data ? 1 : 0));
    res.json({ de, ate, eventos });
  } catch (e) {
    res.status(500).json({ erro: erroInterno(req, e) });
  }
});

module.exports = router;
