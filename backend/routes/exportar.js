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
    async linhas() {
      const dados = await all(`
        SELECT r.data_viagem::text, r.origem, r.destino, r.regiao, r.distancia_km, r.valor_frete,
               r.status, r.aceite, r.motivo_recusa, r.respondida_em::text, r.observacoes,
               m.nome AS motorista, v.placa
          FROM rotas r
          LEFT JOIN motoristas m ON m.id = r.id_motorista
          LEFT JOIN veiculos   v ON v.id = r.id_veiculo
         ORDER BY r.data_viagem DESC`);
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
    async linhas() {
      const dados = await all(`
        SELECT f.data::text, f.tipo, f.categoria, f.descricao, f.valor, f.status, m.nome AS motorista
          FROM financeiro f LEFT JOIN motoristas m ON m.id = f.id_motorista
         ORDER BY f.data DESC`);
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
    async linhas() {
      const dados = await all(`
        SELECT f.mes_ref, f.status, f.valor_total, f.enviado_em::text, f.analisado_em::text,
               m.nome AS motorista, o.nome AS operacao
          FROM fechamentos f
          JOIN motoristas m ON m.id = f.id_motorista
          LEFT JOIN operacoes o ON o.id = m.id_operacao
         ORDER BY f.mes_ref DESC, m.nome`);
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
    async linhas() {
      const dados = await all(`
        SELECT d.data_ref::text, d.tipo, d.descricao, d.valor, d.status, d.quinzena, m.nome AS motorista
          FROM descontos d JOIN motoristas m ON m.id = d.id_motorista
         ORDER BY d.data_ref DESC`);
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

// GET /api/exportar?abas=motoristas,rotas — sem `abas`, tudo o que o perfil pode ver.
router.get('/exportar', autenticar, adminOuOperador, async (req, res) => {
  try {
    const pedidas = String(req.query.abas || '')
      .split(',').map((s) => s.trim()).filter(Boolean);
    const chaves = (pedidas.length ? pedidas : Object.keys(ABAS))
      .filter((k) => ABAS[k] && pode(req.user.perfil, ABAS[k].recurso));

    if (!chaves.length) {
      return res.status(403).json({ erro: 'Seu perfil não tem acesso a esses dados.' });
    }

    const abas = [];
    for (const k of chaves) {
      abas.push({ chave: k, nome: ABAS[k].nome, linhas: await ABAS[k].linhas(req.user) });
    }

    await auditar(req, 'exportou_planilha', {
      detalhe: abas.map((a) => `${a.nome}: ${a.linhas.length}`).join(', '),
    });

    res.json({ gerado_em: new Date().toISOString(), abas });
  } catch (e) {
    res.status(500).json({ erro: erroInterno(req, e) });
  }
});

module.exports = router;
