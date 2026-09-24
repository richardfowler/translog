// backend/routes/exportar.js — os dados da operação para planilha (Excel)
//
// Devolve as linhas já com os cabeçalhos em português, uma lista por aba. O
// arquivo .xlsx é montado no navegador (a biblioteca já vai no bundle do
// front); aqui só se decide O QUE cada perfil pode levar:
//
//   - Motoristas, Veículos, Rotas, Operações: toda a equipe interna.
//   - Financeiro, Fechamentos, Descontos: só quem tem `financeiro`.
//
// Documento (CPF, telefone, CNH) sai com a mesma máscara da tela — quem não
// tem `documentos_completos` recebe o número mascarado. Toda exportação fica
// na auditoria, com as abas e a quantidade de linhas.

const router = require('express').Router();
const { all } = require('../db/index');
const { autenticar, adminOuOperador, auditar } = require('../middleware/auth');
const { pode } = require('../lib/permissoes');
const { prepararMotorista } = require('../lib/apresentacao');
const { erroInterno } = require('../lib/erroInterno');

const dia = (v) => (v ? String(v).slice(0, 10) : '');
const num = (v) => (v === null || v === undefined || v === '' ? null : Number(v));

const ROTULO_ACEITE = { pendente: 'Aguardando resposta', aceita: 'Aceita', recusada: 'Recusada' };

const ABAS = {
  motoristas: {
    nome: 'Motoristas',
    recurso: 'motoristas',
    async linhas(user) {
      const dados = await all(`
        SELECT m.id, m.nome, m.cpf, m.cpf_enc, m.telefone, m.telefone_enc, m.email, m.cidade_base,
               m.status, m.tipo_motorista, m.preferencia_pagamento,
               o.nome AS operacao, d.numero_cnh, d.numero_cnh_enc, d.categoria_cnh,
               d.validade_cnh::text, d.validade_toxicologico::text, m.criado_em::text
          FROM motoristas m
          LEFT JOIN operacoes o ON o.id = m.id_operacao
          LEFT JOIN documentos d ON d.id_motorista = m.id
         ORDER BY m.nome`);
      return dados.map((m) => prepararMotorista(m, user)).map((m) => ({
        'Nome': m.nome,
        'CPF': m.cpf || '',
        'Telefone': m.telefone || '',
        'E-mail': m.email || '',
        'Cidade': m.cidade_base || '',
        'Status': m.status,
        'Tipo': m.tipo_motorista || '',
        'Preferência de pagamento': m.preferencia_pagamento || '',
        'Operação': m.operacao || '',
        'CNH': m.numero_cnh || '',
        'Categoria CNH': m.categoria_cnh || '',
        'Validade CNH': dia(m.validade_cnh),
        'Validade toxicológico': dia(m.validade_toxicologico),
        'Cadastrado em': dia(m.criado_em),
      }));
    },
  },

  veiculos: {
    nome: 'Veículos',
    recurso: 'veiculos',
    async linhas() {
      const dados = await all(`
        SELECT v.placa, v.modelo, v.ano, v.tipo_veiculo, v.tipo_carroceria, v.ativo,
               m.nome AS motorista, v.criado_em::text
          FROM veiculos v LEFT JOIN motoristas m ON m.id = v.id_motorista
         ORDER BY v.placa`);
      return dados.map((v) => ({
        'Placa': v.placa,
        'Modelo': v.modelo,
        'Ano': v.ano,
        'Tipo': v.tipo_veiculo,
        'Carroceria': v.tipo_carroceria,
        'Ativo': v.ativo ? 'Sim' : 'Não',
        'Motorista': v.motorista || '',
        'Cadastrado em': dia(v.criado_em),
      }));
    },
  },

  rotas: {
    nome: 'Rotas',
    recurso: 'rotas',
    porMes: true,
    async linhas(_user, mes) {
      const dados = await all(`
        SELECT r.data_viagem::text, r.origem, r.destino, r.regiao, r.distancia_km, r.valor_frete,
               r.status, r.aceite, r.motivo_recusa, r.respondida_em::text, r.observacoes,
               m.nome AS motorista, v.placa
          FROM rotas r
          LEFT JOIN motoristas m ON m.id = r.id_motorista
          LEFT JOIN veiculos   v ON v.id = r.id_veiculo
         WHERE ($1::text IS NULL OR TO_CHAR(r.data_viagem, 'YYYY-MM') = $1)
         ORDER BY r.data_viagem DESC, m.nome`, [mes]);
      return dados.map((r) => ({
        'Data': dia(r.data_viagem),
        'Motorista': r.motorista || '',
        'Placa': r.placa || '',
        'Origem': r.origem,
        'Destino': r.destino,
        'Região': r.regiao || '',
        'Distância (km)': num(r.distancia_km),
        'Valor do frete (R$)': num(r.valor_frete),
        'Status': r.status,
        'Resposta do motorista': ROTULO_ACEITE[r.aceite] || r.aceite || '',
        'Motivo da recusa': r.motivo_recusa || '',
        'Respondida em': dia(r.respondida_em),
        'Observações': r.observacoes || '',
      }));
    },
  },

  operacoes: {
    nome: 'Operações',
    recurso: 'operacoes',
    async linhas() {
      const dados = await all(`
        SELECT o.nome, o.tipo, o.local, o.ativo,
               (SELECT COUNT(*)::int FROM motoristas m
                 WHERE m.id_operacao = o.id AND m.status = 'aprovado') AS motoristas_ativos
          FROM operacoes o ORDER BY o.nome`);
      return dados.map((o) => ({
        'Operação': o.nome,
        'Tipo': o.tipo || '',
        'Local': o.local || '',
        'Ativa': o.ativo ? 'Sim' : 'Não',
        'Motoristas aprovados': o.motoristas_ativos,
      }));
    },
  },

  financeiro: {
    nome: 'Financeiro',
    recurso: 'financeiro',
    porMes: true,
    async linhas(_user, mes) {
      const dados = await all(`
        SELECT f.data::text, f.tipo, f.categoria, f.descricao, f.valor, f.status, m.nome AS motorista
          FROM financeiro f LEFT JOIN motoristas m ON m.id = f.id_motorista
         WHERE ($1::text IS NULL OR TO_CHAR(f.data, 'YYYY-MM') = $1)
         ORDER BY f.data DESC`, [mes]);
      return dados.map((f) => ({
        'Data': dia(f.data),
        'Tipo': f.tipo,
        'Categoria': f.categoria,
        'Descrição': f.descricao,
        'Valor (R$)': num(f.valor),
        'Status': f.status,
        'Motorista': f.motorista || '',
      }));
    },
  },

  fechamentos: {
    nome: 'Fechamentos',
    recurso: 'financeiro',
    porMes: true,
    async linhas(_user, mes) {
      const dados = await all(`
        SELECT f.mes_ref, f.status, f.valor_total, f.enviado_em::text, f.analisado_em::text,
               m.nome AS motorista, o.nome AS operacao
          FROM fechamentos f
          JOIN motoristas m ON m.id = f.id_motorista
          LEFT JOIN operacoes o ON o.id = m.id_operacao
         WHERE ($1::text IS NULL OR f.mes_ref = $1)
         ORDER BY f.mes_ref DESC, m.nome`, [mes]);
      return dados.map((f) => ({
        'Mês': f.mes_ref,
        'Motorista': f.motorista,
        'Operação': f.operacao || '',
        'Status': f.status,
        'Valor total (R$)': num(f.valor_total),
        'Enviado em': dia(f.enviado_em),
        'Analisado em': dia(f.analisado_em),
      }));
    },
  },

  descontos: {
    nome: 'Descontos',
    recurso: 'financeiro',
    porMes: true,
    async linhas(_user, mes) {
      const dados = await all(`
        SELECT d.data_ref::text, d.tipo, d.descricao, d.valor, d.status, d.quinzena, m.nome AS motorista
          FROM descontos d JOIN motoristas m ON m.id = d.id_motorista
         WHERE ($1::text IS NULL OR TO_CHAR(d.data_ref, 'YYYY-MM') = $1)
         ORDER BY d.data_ref DESC`, [mes]);
      return dados.map((d) => ({
        'Data': dia(d.data_ref),
        'Motorista': d.motorista,
        'Tipo': d.tipo,
        'Descrição': d.descricao,
        'Valor (R$)': num(d.valor),
        'Quinzena': d.quinzena || '',
        'Status': d.status,
      }));
    },
  },
};

// A primeira aba do arquivo: os números do período, para quem abre a
// planilha não precisar somar coluna para saber como foi o mês.
async function resumo(user, mes, chaves) {
  const linhas = [{ 'Indicador': 'Período', 'Valor': mes ? rotuloMes(mes) : 'Todos os meses' }];
  const add = (k, v) => linhas.push({ 'Indicador': k, 'Valor': v });
  if (chaves.includes('rotas')) {
    const r = await all(`
      SELECT status, COUNT(*)::int AS n, COALESCE(SUM(valor_frete),0)::float AS frete
        FROM rotas WHERE ($1::text IS NULL OR TO_CHAR(data_viagem, 'YYYY-MM') = $1)
       GROUP BY status`, [mes]);
    const tot = r.reduce((a, x) => a + x.n, 0);
    add('Rotas no período', tot);
    for (const x of r) add(`Rotas — ${ROTULO_STATUS[x.status] || x.status}`, x.n);
    add('Frete total das rotas (R$)', r.reduce((a, x) => a + x.frete, 0));
  }
  if (chaves.includes('financeiro')) {
    const [f] = await all(`
      SELECT COALESCE(SUM(CASE WHEN tipo='receita' AND status='pago' THEN valor END),0)::float AS rec,
             COALESCE(SUM(CASE WHEN tipo='despesa' AND status='pago' THEN valor END),0)::float AS des,
             COALESCE(SUM(CASE WHEN status='pendente' THEN valor END),0)::float AS pen
        FROM financeiro WHERE ($1::text IS NULL OR TO_CHAR(data, 'YYYY-MM') = $1)`, [mes]);
    add('Receitas pagas (R$)', f.rec);
    add('Despesas pagas (R$)', f.des);
    add('Resultado (R$)', f.rec - f.des);
    add('Lançamentos pendentes (R$)', f.pen);
  }
  if (chaves.includes('motoristas')) {
    const [m] = await all(`SELECT COUNT(*) FILTER (WHERE status='aprovado')::int AS ativos,
                                  COUNT(*) FILTER (WHERE status='pendente')::int AS pend FROM motoristas`);
    add('Motoristas aprovados (hoje)', m.ativos);
    add('Cadastros pendentes (hoje)', m.pend);
  }
  return linhas;
}

const MESES = ['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
const rotuloMes = (mes) => `${MESES[Number(mes.slice(5, 7)) - 1]} de ${mes.slice(0, 4)}`;
const ROTULO_STATUS = { agendada: 'agendadas', em_transito: 'em trânsito', entregue: 'entregues', cancelada: 'canceladas' };

// GET /api/exportar?abas=motoristas,rotas&mes=2026-09
//   sem `abas`: tudo o que o perfil pode ver; sem `mes`: todos os meses.
//   `mes` filtra rotas, financeiro, fechamentos e descontos. Cadastros
//   (motoristas, veículos, operações) saem como estão hoje.
router.get('/exportar', autenticar, adminOuOperador, async (req, res) => {
  try {
    const mes = /^\d{4}-(0[1-9]|1[0-2])$/.test(String(req.query.mes || '')) ? String(req.query.mes) : null;
    const pedidas = String(req.query.abas || '')
      .split(',').map((s) => s.trim()).filter(Boolean);
    const chaves = (pedidas.length ? pedidas : Object.keys(ABAS))
      .filter((k) => ABAS[k] && pode(req.user.perfil, ABAS[k].recurso));

    if (!chaves.length) {
      return res.status(403).json({ erro: 'Seu perfil não tem acesso a esses dados.' });
    }

    const abas = [{ chave: 'resumo', nome: 'Resumo', linhas: await resumo(req.user, mes, chaves) }];
    for (const k of chaves) {
      abas.push({ chave: k, nome: ABAS[k].nome, linhas: await ABAS[k].linhas(req.user, mes) });
    }

    await auditar(req, 'exportou_planilha', {
      detalhe: (mes ? `${mes} · ` : 'todos os meses · ')
        + abas.slice(1).map((a) => `${a.nome}: ${a.linhas.length}`).join(', '),
    });

    res.json({ gerado_em: new Date().toISOString(), mes, abas });
  } catch (e) {
    res.status(500).json({ erro: erroInterno(req, e) });
  }
});

module.exports = router;
