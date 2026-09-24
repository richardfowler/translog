/**
 * Harness de preview do Dashboard do motorista.
 *
 * Serve o build do React (frontend/dist) e finge a API com dados de um
 * motorista. Existe só para conferir a tela no navegador — não roda banco,
 * não toca em produção e não entra no deploy: quem sobe é o backend/server.js.
 *
 * O cenário é escolhido por ?cenario= na querystring do próprio servidor:
 *   pendente  → fechamento aguardando conferência + ocorrência aberta
 *   emdia     → tudo conferido, nada pendente
 *   vazio     → motorista novo, sem nada
 *   falha     → as três chamadas quebram (para ver a degradação)
 */
const path = require('path');

const RAIZ = path.join(__dirname, '..');
const express = require('express');
const app = express();
app.use(express.json({ limit: '40mb' }));  // dataURL do conversor passa por aqui

let cenario = 'pendente';
// O escritorio ve outra tela na mesma rota (.stat + lista de motoristas).
// Trocar com /perfil/escritorio ou /perfil/motorista.
let perfil = 'motorista';
// Atraso artificial, para conseguir ver o esqueleto de carga. /lento/1500
let atrasoMs = 0;
app.get('/lento/:ms', (req, res) => { atrasoMs = Number(req.params.ms) || 0; res.json({ atrasoMs }); });
app.use('/api', (_req, _res, next) => (atrasoMs ? setTimeout(next, atrasoMs) : next()));
app.get('/perfil/:nome', (req, res) => { perfil = req.params.nome; res.json({ perfil }); });

// Sistema fora do ar: toda a API responde o 503 com `indisponivel` que o
// backend real dá quando sobe sem banco. /indisponivel/sim e /indisponivel/nao.
let foraDoAr = false;
app.get('/indisponivel/:estado', (req, res) => { foraDoAr = req.params.estado === 'sim'; res.json({ foraDoAr }); });
app.use('/api', (_req, res, next) => (foraDoAr
  ? res.status(503).json({ erro: 'O sistema está temporariamente fora do ar. Tente de novo em alguns minutos.', indisponivel: true })
  : next()));

// Quebra de propósito a tela Indique e Ganhe (resposta com formato errado),
// para ver o limite de erro segurar a falha dentro da moldura.
let quebrarTela = false;
app.get('/quebrar-tela/:estado', (req, res) => { quebrarTela = req.params.estado === 'sim'; res.json({ quebrarTela }); });
app.get('/cenario/:nome', (req, res) => {
  cenario = req.params.nome;
  res.json({ cenario });
});

// A matriz do backend para admin: todos os recursos liberados. Devolver {}
// aqui fazia RotaProtegida redirecionar toda tela com recurso para /.
const PERMISSOES_ADMIN = Object.fromEntries(['motoristas','veiculos','rotas','feedbacks',
  'ocorrencias','treinamentos','cartoes','operacoes','prospeccao','financeiro','fechamentos',
  'espelhos','tabela_valores','operacoes_valores','indicacoes','indicacoes_ver','usuarios',
  'seguranca','configuracoes','integracoes','documentos_completos','motoristas_excluir'].map(r => [r, true]));
const USUARIO = {
  id: 'mot-1',
  nome: 'Richard Benetti Fowler',
  email: 'richard@exemplo.com',
  perfil: 'motorista',
  status: 'aprovado',
  tutorial_visto: true,
};

const FECHAMENTOS = {
  pendente: [
    {
      id: 'f1', mes_ref: '2026-09', quinzena: '1', status: 'enviado',
      valor_total: 8432.9, periodo_inicio: '2026-09-01', periodo_fim: '2026-09-15',
      enviado_em: '2026-09-09T10:00:00Z', pago_em: null, qtd_itens: 22, ajustes_abertos: 2,
    },
  ],
  emdia: [
    {
      id: 'f2', mes_ref: '2026-08', quinzena: '2', status: 'pago',
      valor_total: 7180.45, periodo_inicio: '2026-08-16', periodo_fim: '2026-08-31',
      enviado_em: '2026-09-01T10:00:00Z', pago_em: '2026-09-05T10:00:00Z',
      qtd_itens: 19, ajustes_abertos: 0,
    },
  ],
  vazio: [],
};

const ROTAS = {
  pendente: [
    { id: 'r1', data_viagem: '2026-09-12', origem: 'Guarulhos', destino: 'Campinas',
      status: 'agendada', aceite: 'pendente', valor_frete: 940, distancia_km: 98, veiculo_placa: 'ABC-1D23',
      motorista_nome: 'Ana Paula Cosmo', observacoes: 'Carregar no CD até 7h.' },
    { id: 'r0', data_viagem: '2026-09-20', origem: 'Campinas', destino: 'Sorocaba',
      status: 'agendada', aceite: 'recusada', motivo_recusa: 'Veículo em manutenção nesse dia.',
      valor_frete: 610, distancia_km: 76, veiculo_placa: 'ABC-1D23', motorista_nome: 'Igor Costa' },
  ],
  emdia: [
    { id: 'r2', data_viagem: '2026-09-11', origem: 'São Bernardo do Campo', destino: 'Ribeirão Preto',
      status: 'agendada', aceite: 'aceita', valor_frete: 1480, distancia_km: 320, veiculo_placa: 'XYZ-9K87' },
  ],
  vazio: [],
};

const OCORRENCIAS = {
  pendente: [
    { id: 'o1', tipo: 'avaria', gravidade: 'media', status: 'aberta',
      data_ocorrencia: '2026-09-08', descricao: 'Caixa amassada na entrega', criado_em: '2026-09-08' },
    { id: 'o2', tipo: 'atraso', gravidade: 'baixa', status: 'em_analise',
      data_ocorrencia: '2026-09-06', descricao: 'Trânsito na Dutra', criado_em: '2026-09-06' },
  ],
  emdia: [
    { id: 'o3', tipo: 'avaria', gravidade: 'baixa', status: 'resolvida',
      data_ocorrencia: '2026-08-20', descricao: 'Resolvida', criado_em: '2026-08-20' },
  ],
  vazio: [],
};

const quebrar = (res) => res.status(500).json({ erro: 'falha simulada' });

// Estado da verificação em duas etapas, trocável por /2fa/:estado —
// 'ativo' (nada a cobrar), 'prazo' (aviso com dias) ou 'bloqueado'.
let estado2fa = 'ativo';
const SITUACAO_2FA = {
  ativo:     { ativo: true,  pendente: false, bloqueado: false },
  prazo:     { ativo: false, pendente: true,  bloqueado: false, dias_restantes: 3,
               prazo_em: new Date(Date.now() + 3 * 86400000).toISOString() },
  bloqueado: { ativo: false, pendente: true,  bloqueado: true,  dias_restantes: 0,
               prazo_em: new Date(Date.now() - 86400000).toISOString() },
};
app.get('/2fa/:estado', (req, res) => {
  estado2fa = SITUACAO_2FA[req.params.estado] ? req.params.estado : 'ativo';
  res.json({ estado2fa });
});

let politicaAceita = false;
app.get('/politica/:estado', (req, res) => {
  politicaAceita = req.params.estado === 'aceita';
  res.json({ politicaAceita });
});
app.post('/api/auth/politica/aceitar', (_req, res) => {
  politicaAceita = true;
  res.json({ aceita: true, versao_atual: '2026-09-1', aceita_em: new Date().toISOString() });
});

app.get('/api/auth/me', (_req, res) =>
  res.json({ usuario: {
    ...(perfil === 'escritorio'
      ? { ...USUARIO, perfil: 'admin', permissoes: PERMISSOES_ADMIN }
      : USUARIO),
    dois_fatores: SITUACAO_2FA[estado2fa],
    politica: { aceita: politicaAceita, versao_atual: '2026-09-1', versao_aceita: politicaAceita ? '2026-09-1' : null },
  } }));

// O fluxo de ativação, para a tela de bloqueio poder ser percorrida inteira.
app.post('/api/auth/2fa/iniciar', (_req, res) => res.json({
  // Um QR de verdade não é necessário aqui — o que se testa é o layout.
  qr: 'data:image/svg+xml,' + encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="148" height="148">' +
    '<rect width="148" height="148" fill="#fff"/>' +
    '<rect x="14" y="14" width="40" height="40" fill="#000"/>' +
    '<rect x="94" y="14" width="40" height="40" fill="#000"/>' +
    '<rect x="14" y="94" width="40" height="40" fill="#000"/>' +
    '<rect x="70" y="70" width="18" height="18" fill="#000"/></svg>'),
  segredo: 'JBSWY3DPEHPK3PXP',
}));
app.post('/api/auth/2fa/ativar', (req, res) => {
  if (String(req.body?.codigo || '').length !== 6) return res.status(400).json({ erro: 'Código inválido.' });
  res.json({ codigos_recuperacao: [
    '4F2A-91BC', '7D08-33EA', 'B1C5-6072', '9E44-1AD3',
    '2760-C8F1', 'A035-7B9E', '5C1D-4402', 'E68F-20A7',
  ] });
});

const MOT = (id, nome, cidade, status, operacao) => ({
  id, nome, cpf_ult4: String(1000 + id * 7).slice(-4),
  cpf: '•••.•••.' + String(1000 + id * 7).slice(-3) + '-••',
  telefone: '(45) 9991' + (4000 + id), email: null, cidade_base: cidade, status,
  operacao, grupo_operacao: operacao, tipo_motorista: 'regular',
  criado_em: '2026-01-1' + id, treino_vistos: id % 3 === 0 ? 2 : 5, treino_total: 5,
  pagamentos_pendentes: id === 2 ? 1 : 0, feedbacks_abertos: id === 3 ? 2 : 0,
  placa: ['RXY-2B34','QXZ-7C21','FGH-8D76','JKL-3M90'][id % 4],
  modelo: ['Scania R450','Volvo FH 540','Mercedes-Benz Actros','DAF XF'][id % 4],
  em_rota: id <= 3,
});

app.get('/api/rotas/dashboard', (_req, res) => res.json({
  stats: {
    total_rotas: 1284, em_transito: 37, entregues_mes: 412,
    motoristas_last: 68, motoristas_first: 24,
    motoristas_pendentes: 7, motoristas_inativos: 13,
  },
  motoristas_por_operacao: {
    Last: [
      MOT(1, 'Ana Paula Ribeiro', 'Guarulhos', 'aprovado', 'Last'),
      MOT(2, 'Carlos Eduardo Nunes', 'Osasco', 'aprovado', 'Last'),
      MOT(3, 'Débora Lima', 'Santo André', 'aprovado', 'Last'),
      MOT(4, 'Eduardo Farias', 'Campinas', 'aprovado', 'Last'),
      MOT(5, 'Fernanda Souza', 'Barueri', 'aprovado', 'Last'),
      MOT(6, 'Gustavo Prado', 'Diadema', 'aprovado', 'Last'),
      MOT(7, 'Helena Martins', 'Cotia', 'aprovado', 'Last'),
    ],
    First: [MOT(8, 'Igor Tavares', 'Sorocaba', 'aprovado', 'First')],
    sem_operacao: [],
  },
}));
// ── Sino ───────────────────────────────────────────────────────────────
// Com lista vazia não dava para ver o painel: nem o contador, nem o aviso
// sumindo depois de visto, nem a aba das já lidas. /notificacoes/zerar
// devolve as quatro ao estado de não lidas.
const NOTIFICACOES_BASE = () => ([
  { id: 'n1', tipo: 'fechamento_aprovado', titulo: 'Fechamento de agosto aprovado',
    mensagem: 'O valor entra no próximo pagamento.', secao: 'meu-faturamento', lida: false,
    criado_em: new Date(Date.now() - 3600e3).toISOString() },
  { id: 'n2', tipo: 'ocorrencia_respondida', titulo: 'Sua ocorrência foi respondida',
    mensagem: 'Veja o que o escritório respondeu sobre a caixa amassada.', secao: 'ocorrencias',
    lida: false, criado_em: new Date(Date.now() - 26 * 3600e3).toISOString() },
  { id: 'n3', tipo: 'comprovante_reprovado', titulo: 'Comprovante do treinamento reprovado',
    mensagem: 'A foto saiu cortada — envie de novo.', secao: 'treinamentos', lida: false,
    criado_em: new Date(Date.now() - 3 * 86400e3).toISOString() },
  { id: 'n4', tipo: 'cadastro_aprovado', titulo: 'Cadastro aprovado',
    mensagem: null, secao: 'dashboard', lida: true,
    criado_em: new Date(Date.now() - 20 * 86400e3).toISOString() },
]);
let notificacoes = NOTIFICACOES_BASE();
app.get('/notificacoes/zerar', (_req, res) => {
  notificacoes = NOTIFICACOES_BASE();
  res.json({ ok: true, nao_lidas: notificacoes.filter((n) => !n.lida).length });
});
app.get('/api/notificacoes', (_req, res) =>
  res.json({ nao_lidas: notificacoes.filter((n) => !n.lida).length, notificacoes }));
app.post('/api/notificacoes/lidas', (req, res) => {
  const ids = Array.isArray(req.body?.ids) ? req.body.ids : null;
  notificacoes = notificacoes.map((n) => (!ids || ids.includes(n.id) ? { ...n, lida: true } : n));
  res.json({ nao_lidas: notificacoes.filter((n) => !n.lida).length });
});

// ── Entrar ─────────────────────────────────────────────────────────────
// O harness não tinha login: só dava para ver a tela, nunca atravessá-la.
// Qualquer senha entra. E-mail com "2fa" cai no passo do código, para as
// seis casas poderem ser testadas; lá, qualquer 6 dígitos passam.
const SESSAO = () => ({
  token: 'preview-token',
  usuario: {
    ...(perfil === 'escritorio' ? { ...USUARIO, perfil: 'admin', permissoes: PERMISSOES_ADMIN } : USUARIO),
    dois_fatores: SITUACAO_2FA[estado2fa],
    politica: { aceita: politicaAceita, versao_atual: '2026-09-1', versao_aceita: politicaAceita ? '2026-09-1' : null },
  },
});
app.post('/api/auth/login', (req, res) => {
  const email = String(req.body?.email || '');
  if (!email || !req.body?.senha) return res.status(400).json({ erro: 'Preencha e-mail e senha.' });
  if (/2fa/i.test(email)) {
    return res.json({ etapa: '2fa', token_parcial: 'parcial', nome: 'Richard Benetti Fowler', dias_confianca: 30 });
  }
  res.json(SESSAO());
});
app.post('/api/auth/login/2fa', (req, res) => {
  const codigo = String(req.body?.codigo || '');
  if (!/^\d{6}$/.test(codigo) && !/^[A-Z0-9]{4}-[A-Z0-9]{4}$/i.test(codigo)) {
    return res.status(401).json({ erro: 'Código inválido.' });
  }
  res.json(SESSAO());
});
app.get('/api/auth/microsoft/status', (_req, res) => res.json({ ativo: false }));

app.get('/api/fechamentos/meus', (_req, res) =>
  cenario === 'falha' ? quebrar(res) : res.json(FECHAMENTOS[cenario] ?? []));

app.get('/api/rotas', (_req, res) =>
  cenario === 'falha'
    ? quebrar(res)
    : res.json({ total: (ROTAS[cenario] ?? []).length, pagina: 1, dados: ROTAS[cenario] ?? [] }));

app.get('/api/ocorrencias', (_req, res) =>
  cenario === 'falha' ? quebrar(res) : res.json(OCORRENCIAS[cenario] ?? []));

// Endpoints que devolvem OBJETO e nao lista. Cada um destes ja quebrou a
// tela no preview porque o catch-all respondia [] onde o codigo faz
// `resposta.campo.length`. Nao e bug da aplicacao — e do harness.
app.get('/api/motoristas', (_req, res) =>
  res.json({ total: 8, pagina: 1, dados: [
    MOT(1, 'Ana Paula Cosmo', 'Cascavel - PR', 'aprovado', 'Last'),
    MOT(2, 'Igor Costa', 'Joinville - SC', 'aprovado', 'Last'),
    MOT(3, 'Joao Souza Junior', 'Ribeirao Preto - SP', 'aprovado', 'Last'),
    MOT(4, 'Beatriz Nogueira', 'Sorocaba - SP', 'pendente', 'First'),
  ] }));
// Exclusão: os três primeiros têm histórico (o backend real devolve 409 com a
// lista do que impede); o quarto, pendente, é cadastro limpo e sai.
app.delete('/api/motoristas/:id', (req, res) => {
  if (Number(req.params.id) <= 3) {
    return res.status(409).json({
      erro: 'Este motorista tem histórico que precisa ser guardado. Inative o cadastro em vez de excluir.',
      impedimentos: [
        { rotulo: 'rota(s) lançada(s)', quantidade: 14 },
        { rotulo: 'fechamento(s)', quantidade: 3 },
      ],
      ja_inativo: false,
    });
  }
  res.json({ ok: true });
});
app.put('/api/motoristas/:id', (req, res) => res.json({ id: req.params.id, ...req.body }));

// Veículos em memória, para cadastrar, editar e excluir de verdade na tela.
let VEICULOS = [
  { id: 'v1', id_motorista: 'mot-1', motorista_nome: 'Richard Benetti Fowler', placa: 'ABC1D23',
    modelo: 'Fiat Fiorino', ano: 2021, tipo_veiculo: 'utilitario', tipo_carroceria: 'bau', ativo: true },
  { id: 'v2', id_motorista: 1, motorista_nome: 'Ana Paula Cosmo', placa: 'RXY2B34',
    modelo: 'Renault Master', ano: 2019, tipo_veiculo: 'van', tipo_carroceria: null, ativo: true },
  { id: 'v3', id_motorista: 2, motorista_nome: 'Igor Costa', placa: 'QXZ7C21',
    modelo: 'Volvo FH 540', ano: 2022, tipo_veiculo: 'carreta', tipo_carroceria: 'sider', ativo: true },
];
let proximoVeiculo = 4;
const doMotorista = () => VEICULOS.filter((v) => v.id_motorista === 'mot-1');
app.get('/api/veiculos', (_req, res) => res.json(perfil === 'escritorio' ? VEICULOS : doMotorista()));
app.post('/api/veiculos', (req, res) => {
  const v = { id: 'v' + proximoVeiculo++, ativo: true, motorista_nome: null,
    ...req.body, id_motorista: perfil === 'escritorio' ? req.body.id_motorista : 'mot-1' };
  VEICULOS.push(v);
  res.status(201).json(v);
});
app.put('/api/veiculos/:id', (req, res) => {
  const v = VEICULOS.find((x) => x.id === req.params.id);
  if (!v) return res.status(404).json({ erro: 'Veículo não encontrado.' });
  Object.assign(v, req.body);
  res.json(v);
});
// v2 "já rodou rota": o backend real arquiva em vez de apagar.
app.delete('/api/veiculos/:id', (req, res) => {
  VEICULOS = VEICULOS.filter((x) => x.id !== req.params.id);
  res.json({ ok: true, modo: req.params.id === 'v2' ? 'arquivado' : 'removido' });
});
app.get('/api/motoristas/mot-1', (_req, res) => res.json({
  ...USUARIO, cidade_base: 'Cascavel - PR', telefone: '(45) 99914-0001', cep: null, endereco: null,
  preferencia_pagamento: 'quinzenal', tipo_motorista: 'regular', veiculos: doMotorista(),
}));

app.get('/api/config', (_req, res) => res.json({}));
app.get('/api/auth/seguranca', (_req, res) => res.json({
  cripto: { ativa: true, algoritmo: 'aes-256-gcm', senhas: 'argon2id' },
  usuarios: { total: 6, com2fa: 4 },
  motoristas: { total: 92, com2fa: 11 },
  auditoria: [
    { ator_nome: 'Richard Benetti Fowler', acao: 'login', detalhe: null, criado_em: '2026-09-10T11:02:00Z' },
    { ator_nome: 'Richard Benetti Fowler', acao: 'fechamento.enviar', detalhe: 'quinzena 1/09', criado_em: '2026-09-10T09:41:00Z' },
    { ator_nome: 'Marina Alves', acao: 'motorista.editar', detalhe: 'CNH atualizada', criado_em: '2026-09-09T16:20:00Z' },
  ],
}));
app.get('/api/auth/2fa/status', (_req, res) => res.json({ ativo: false }));
app.get('/api/auth/dispositivos', (_req, res) => res.json([]));
app.get('/api/auth/usuarios', (_req, res) => res.json([]));
app.get('/api/operacoes/minha', (_req, res) => res.json(null));
app.get('/api/frete-first', (_req, res) => res.json({ tabelas: [], linhas: [] }));

// Endpoints que devolvem OBJETO e nao lista. O catch-all abaixo responde []
// e as telas que fazem `resposta.campo.length` quebravam com ele.
app.get('/api/descontos', (_req, res) => res.json({ total: 0, descontos: [] }));
// ── Agenda (calendário) ────────────────────────────────────────────────
// Eventos espalhados pelo mês corrente, um de cada tipo, para a grade, a
// legenda e o dia aberto poderem ser conferidos.
app.get('/api/agenda', (req, res) => {
  const hoje = new Date();
  const dia = (n) => {
    const d = new Date(hoje.getFullYear(), hoje.getMonth(), n);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  };
  const doEscritorio = perfil === 'escritorio';
  const eventos = [
    { tipo: 'rota', id: 'r1', data: dia(3), titulo: 'Guarulhos → Campinas',
      detalhe: 'ABC-1D23', status: 'entregue', id_motorista: 'mot-1', motorista_nome: doEscritorio ? 'Richard Benetti Fowler' : null },
    { tipo: 'rota', id: 'r2', data: dia(12), titulo: 'Campinas → Sorocaba',
      detalhe: 'ABC-1D23', status: 'agendada', id_motorista: 'mot-1', motorista_nome: doEscritorio ? 'Richard Benetti Fowler' : null },
    { tipo: 'rota', id: 'r3', data: dia(12), titulo: 'Sorocaba → Jundiaí',
      detalhe: 'XYZ-9K87', status: 'agendada', id_motorista: 'mot-2', motorista_nome: doEscritorio ? 'Ana Paula Ribeiro' : null },
    { tipo: 'ocorrencia', id: 'o1', data: dia(8), titulo: 'Ocorrência: avaria',
      detalhe: 'media', status: 'aberta', id_motorista: 'mot-1', motorista_nome: null },
    { tipo: 'fechamento', id: 'f1', data: dia(15), titulo: 'Fechamento 1ª quinzena',
      detalhe: null, status: 'enviado', valor: 8432.9, id_motorista: 'mot-1', motorista_nome: null },
    { tipo: 'documento', id: 'cnh-mot-1', data: dia(22), titulo: doEscritorio ? 'CNH de Ana Paula Ribeiro vence' : 'Sua CNH vence',
      detalhe: null, status: 'vence', id_motorista: 'mot-1', motorista_nome: null },
  ];
  if (doEscritorio) {
    eventos.push(
      { tipo: 'despesa', id: 'd1', data: dia(5), titulo: 'Pagamento de fechamento',
        detalhe: 'pagamento · Richard Benetti Fowler', status: 'pendente', valor: 8432.9,
        id_motorista: 'mot-1', motorista_nome: 'Richard Benetti Fowler' },
      { tipo: 'receita', id: 'rc1', data: dia(15), titulo: 'Repasse da operação',
        detalhe: 'operacao', status: 'pago', valor: 41200, id_motorista: null, motorista_nome: null },
    );
  }
  res.json({ de: req.query.de, ate: req.query.ate, eventos });
});

// ── Espelhos e os pedidos deles ────────────────────────────────────────
// Guardados em memória, para os dois lados da conversa poderem ser
// percorridos: o motorista pede, o escritório atende ou recusa.
let espelhos = [];
let pedidosEspelho = [
  { id: 'pe-1', id_motorista: 'mot-2', motorista_nome: 'Ana Paula Ribeiro', referencia: '2026-07',
    periodo_inicio: '2026-07-16', periodo_fim: '2026-07-31',
    observacao: 'Preciso para o financiamento do veículo.', status: 'pendente',
    resposta: null, id_espelho: null, atendida_em: null,
    criado_em: new Date(Date.now() - 2 * 86400e3).toISOString() },
];
app.get('/api/espelhos', (_req, res) => res.json(espelhos));
app.post('/api/espelhos', (req, res) => {
  const esp = {
    id: 'esp-' + (espelhos.length + 1),
    titulo: req.body?.titulo || 'Espelho',
    id_motorista: req.body?.id_motorista || 'mot-1',
    tamanho_kb: Math.round(String(req.body?.arquivo_pdf || '').length * 0.75 / 1024),
    criado_em: new Date().toISOString(),
  };
  espelhos = [esp, ...espelhos];
  res.status(201).json(esp);
});
app.get('/api/espelhos/solicitacoes', (_req, res) =>
  res.json(perfil === 'escritorio' ? pedidosEspelho : pedidosEspelho.filter((p) => p.id_motorista === 'mot-1')));
app.post('/api/espelhos/solicitacoes', (req, res) => {
  const ini = String(req.body?.periodo_inicio || '');
  const fim = String(req.body?.periodo_fim || ini);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(ini)) {
    return res.status(400).json({ erro: 'Escolha no calendário de que dia a que dia você quer o espelho.' });
  }
  // Mesma regra do servidor: dois pedidos abertos não cobrem o mesmo dia.
  const bate = pedidosEspelho.some((p) => p.id_motorista === 'mot-1' && p.status === 'pendente'
    && p.periodo_inicio <= fim && p.periodo_fim >= ini);
  if (bate) {
    return res.status(409).json({ erro: 'Você já tem um pedido aguardando resposta que cobre esses dias.' });
  }
  const pedido = {
    id: 'pe-' + (pedidosEspelho.length + 1), id_motorista: 'mot-1',
    motorista_nome: USUARIO.nome, referencia: ini.slice(0, 7),
    periodo_inicio: ini, periodo_fim: fim,
    observacao: req.body?.observacao || null,
    status: 'pendente', resposta: null, id_espelho: null, atendida_em: null,
    criado_em: new Date().toISOString(),
  };
  pedidosEspelho = [pedido, ...pedidosEspelho];
  res.status(201).json(pedido);
});
app.patch('/api/espelhos/solicitacoes/:id', (req, res) => {
  const pedido = pedidosEspelho.find((p) => p.id === req.params.id);
  if (!pedido) return res.status(404).json({ erro: 'Pedido não encontrado.' });
  if (pedido.status !== 'pendente') return res.status(409).json({ erro: 'Este pedido já foi respondido.' });
  if (req.body?.status === 'recusada' && !req.body?.resposta) {
    return res.status(400).json({ erro: 'Diga o motivo da recusa — o motorista precisa saber o que fazer.' });
  }
  Object.assign(pedido, {
    status: req.body?.status, resposta: req.body?.resposta || null,
    id_espelho: req.body?.id_espelho || null, atendida_em: new Date().toISOString(),
  });
  res.json(pedido);
});
app.get('/api/fechamentos', (_req, res) => res.json([]));


// ── Treinamentos e Sobre a Empresa ────────────────────────────────────
app.get('/api/treinamentos/progresso', (_req, res) => res.json({
  modulos_vistos: ['inicio', 'epis', 'patio'],
  total_modulos: 5,
  comprovante: {
    treino_logistic_status: 'pendente',
    treino_logistic_obs: null,
    treino_logistic_avaliado_em: null,
    foto_treinamento_enviada_em: '2026-09-08T14:20:00Z',
  },
}));

const VISTOS = [5, 3, 5, 1, 4, 0];
const STATUS_COMPROVANTE = ['aprovado','pendente','reprovado','nao_enviado','pendente','nao_enviado'];

app.get('/api/treinamentos/progresso-todos', (_req, res) => res.json(
  ['Ana Paula Ribeiro','Carlos Eduardo Nunes','Débora Lima','Eduardo Farias','Fernanda Souza','Gustavo Prado']
    .map((nome, i) => ({
      id: 'p' + i, nome, cpf: '•••.•••.' + (100 + i) + '-••',
      telefone: '(45) 9991-400' + i, status: 'aprovado',
      operacao: i % 2 ? 'First Uberlândia' : 'Last Cascavel',
      modulos_vistos: VISTOS[i], total_modulos: 5, completo: VISTOS[i] === 5,
      foto_treinamento_logistic: i < 3 ? 'x' : null,
      foto_treinamento_enviada_em: i < 3 ? '2026-09-0' + (i + 1) + 'T10:00:00Z' : null,
      treino_logistic_status: STATUS_COMPROVANTE[i],
      treino_logistic_obs: i === 2 ? 'Foto ilegível, refazer.' : null,
    }))
));

// O texto de "Sobre a Empresa" precisa de 8 blocos separados por linha
// dupla, senão a tela cai no layout genérico de timeline.
const BLOCOS_SOBRE = [
  ['SOBRE A EMPRESA'],
  ['NOSSA HISTÓRIA',
   'De uma transportadora de bairro a uma operação que atravessa o país, sem nunca terceirizar o cuidado com quem dirige.'],
  ['1979 — O começo', 'Dois caminhões e uma garagem em Uberlândia. O primeiro contrato foi de grãos.', '',
   '1998 — A primeira filial', 'Contagem abre e a operação passa a cobrir Minas inteira.', '',
   '2015 — Entrada no e-commerce', 'A malha de last mile nasce para atender o varejo online.', '',
   '2021 — Nexway', 'A marca se reposiciona e a frota passa a rodar com telemetria.', '',
   '2025 — 46 anos', 'Mais de 900 motoristas agregados e presença em cinco estados.'],
  ['PROPÓSITO', '',
   'Compartilhar o caminho para o futuro, levando o que as pessoas precisam com previsibilidade e respeito por quem dirige.'],
  ['MISSÃO', '',
   'Entregar com segurança, no prazo combinado, tratando cada carga como se fosse a primeira.'],
  ['VISÃO', '',
   'Ser a operação de transporte que o motorista escolhe primeiro, pela clareza do que paga e pelo cuidado que oferece.'],
  ['#SOUIN', '',
   'Quem veste a camisa da imediato nexway sabe: aqui ninguém roda sozinho.'],
  ['Segurança em primeiro lugar', 'Nenhuma entrega vale um risco desnecessário.', '',
   'Transparência no pagamento', 'O motorista sabe quanto vai receber antes de sair.', '',
   'Respeito pelo tempo', 'Hora marcada é hora cumprida, dos dois lados.', '',
   'Melhoria contínua', 'O que deu errado ontem vira processo hoje.'],
];

const SOBRE = BLOCOS_SOBRE.map((b) => b.join(String.fromCharCode(10))).join(String.fromCharCode(10, 10, 10));

// O conteúdo editável agora é gravável no harness: o modo de alteração de
// Treinamentos e de Operações precisa de ida e volta para ser percorrido.
const CONTEUDOS = { sobre_empresa: SOBRE };
app.get('/api/conteudo/:chave', (req, res) => {
  if (CONTEUDOS[req.params.chave] !== undefined) return res.json({ valor: CONTEUDOS[req.params.chave] });
  res.json({ valor: 'TREINAMENTOS — LAST MILE IMEDIATO NEXWAY' });
});
app.patch('/api/conteudo/:chave', (req, res) => {
  CONTEUDOS[req.params.chave] = String(req.body?.valor || '');
  res.json({ mensagem: 'Conteúdo salvo.' });
});

// ── Material em PDF (o mesmo contrato de backend/routes/materiais.js) ──
// Guarda o data URL numa lista em memória e devolve o endereço do arquivo,
// como o servidor de verdade faz. É o que permite percorrer o ciclo inteiro
// no navegador: subir, abrir, renomear, mudar de lugar e apagar.
let materiais = [];
let seqMaterial = 1;
const fichaDoMaterial = (m) => ({
  id: m.id, chave: m.chave, titulo: m.titulo, descricao: m.descricao,
  nome_arquivo: m.nome_arquivo, bytes: m.bytes, ordem: m.ordem,
  criado_em: m.criado_em, atualizado_em: m.atualizado_em,
  mime: (/^data:([^;,]+)[;,]/.exec(m.arquivo) || [])[1] || '',
  url: `/api/materiais/arquivo/${m.id}`,
});
const emOrdem = (a, b) => a.ordem - b.ordem;

app.get('/api/materiais', (_req, res) => {
  const porChave = {};
  for (const m of [...materiais].sort(emOrdem)) (porChave[m.chave] ||= []).push(fichaDoMaterial(m));
  res.json(porChave);
});
app.get('/api/materiais/arquivo/:id', (req, res) => {
  const m = materiais.find((x) => x.id === req.params.id);
  if (!m) return res.status(404).json({ erro: 'Material não encontrado.' });
  const [, tipo, b64] = /^data:([^;,]+);base64,(.*)$/s.exec(m.arquivo) || [];
  res.setHeader('Content-Type', tipo || 'application/octet-stream');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.end(Buffer.from(b64 || '', 'base64'));
});
app.get('/api/materiais/:chave', (req, res) => {
  res.json(materiais.filter((m) => m.chave === req.params.chave).sort(emOrdem).map(fichaDoMaterial));
});
app.post('/api/materiais/:chave', (req, res) => {
  const { titulo, descricao, arquivo, nome_arquivo } = req.body || {};
  if (!String(titulo || '').trim()) return res.status(400).json({ erro: 'Dê um título ao material.' });
  if (!/^data:(application\/pdf|image\/)/.test(String(arquivo || ''))) {
    return res.status(400).json({ erro: 'Material precisa ser uma imagem ou um PDF.' });
  }
  const daChave = materiais.filter((m) => m.chave === req.params.chave);
  const novo = {
    id: 'mat-' + seqMaterial++, chave: req.params.chave, titulo: String(titulo).trim(),
    descricao: String(descricao || '').trim() || null, arquivo, nome_arquivo: nome_arquivo || null,
    bytes: Math.round(((String(arquivo).split(',')[1] || '').length * 3) / 4),
    ordem: daChave.length ? Math.max(...daChave.map((m) => m.ordem)) + 1 : 0,
    criado_em: new Date().toISOString(), atualizado_em: new Date().toISOString(),
  };
  materiais.push(novo);
  res.status(201).json(fichaDoMaterial(novo));
});
app.patch('/api/materiais/:id', (req, res) => {
  const m = materiais.find((x) => x.id === req.params.id);
  if (!m) return res.status(404).json({ erro: 'Material não encontrado.' });
  if (req.body?.titulo !== undefined) m.titulo = String(req.body.titulo).trim();
  if (req.body?.descricao !== undefined) m.descricao = String(req.body.descricao).trim() || null;
  if (req.body?.ordem !== undefined) m.ordem = Number(req.body.ordem);
  m.atualizado_em = new Date().toISOString();
  res.json(fichaDoMaterial(m));
});
app.delete('/api/materiais/:id', (req, res) => {
  materiais = materiais.filter((x) => x.id !== req.params.id);
  res.json({ mensagem: 'Material removido.' });
});

// ── Operações e os valores por perfil (Tabela de Valores em modo de alteração) ──
let operacoes = [
  { id: 'op-1', nome: 'Last - Ribeirão Preto', local: 'CD Ribeirão Preto', tipo: 'last', ativo: true,
    horario_manha: '06:00', horario_tarde: '13:00', sla_minimo: '95%', regras: 'Uso obrigatório de EPI.',
    valores: [
      { id: 'v-1', perfil_veiculo: 'Fiorino', valor_fixo_mensal: 4200, valor_diaria: 210 },
      { id: 'v-2', perfil_veiculo: 'VUC', valor_fixo_mensal: 6800, valor_diaria: 340 },
    ] },
  { id: 'op-2', nome: 'First - Malha nacional', local: null, tipo: 'first', ativo: true,
    total_hubs: 48, km_maximo: 1500, valores: [] },
];
let seqValor = 3;
app.get('/api/operacoes', (_req, res) => res.json(operacoes));
app.patch('/api/operacoes/:id', (req, res) => {
  const op = operacoes.find((o) => o.id === req.params.id);
  if (!op) return res.status(404).json({ erro: 'Operação não encontrada.' });
  Object.assign(op, req.body || {});
  res.json(op);
});
app.post('/api/operacoes/:id/valores', (req, res) => {
  const op = operacoes.find((o) => o.id === req.params.id);
  if (!op) return res.status(404).json({ erro: 'Operação não encontrada.' });
  const v = { id: 'v-' + seqValor++, perfil_veiculo: req.body?.perfil_veiculo,
              valor_fixo_mensal: req.body?.valor_fixo_mensal ? Number(req.body.valor_fixo_mensal) : null,
              valor_diaria: Number(req.body?.valor_diaria) };
  op.valores.push(v);
  res.status(201).json(v);
});
app.patch('/api/operacoes/valores/:valorId', (req, res) => {
  for (const op of operacoes) {
    const v = op.valores.find((x) => x.id === req.params.valorId);
    if (v) {
      Object.assign(v, { perfil_veiculo: req.body?.perfil_veiculo,
        valor_fixo_mensal: req.body?.valor_fixo_mensal ? Number(req.body.valor_fixo_mensal) : null,
        valor_diaria: Number(req.body?.valor_diaria) });
      return res.json(v);
    }
  }
  res.status(404).json({ erro: 'Valor não encontrado.' });
});
app.delete('/api/operacoes/valores/:valorId', (req, res) => {
  for (const op of operacoes) {
    const i = op.valores.findIndex((x) => x.id === req.params.valorId);
    if (i >= 0) { op.valores.splice(i, 1); return res.json({ mensagem: 'Removido.' }); }
  }
  res.status(404).json({ erro: 'Valor não encontrado.' });
});
/* As telas que esperam um OBJETO, não uma lista.
   O curinga lá embaixo devolve `[]`, e `[].indicacoes` é undefined: a tela
   de Indique e Ganhe morria em `dados.indicacoes.length` e derrubava o resto
   da varredura junto. Mesma armadilha do /api/descontos, que responde
   { total, descontos }. Quem espera objeto precisa receber objeto. */
app.get('/api/indicacoes/minhas', (_req, res) => quebrarTela ? res.json([]) : res.json({
  codigo: 'RICH-4482', valor_atual: 300, a_receber: 300, recebido: 0,
  em_andamento: 1, total: 2,
  indicacoes: [
    { id: 'i1', status: 'liberado', valor: 300, criado_em: '2026-08-02T10:00:00Z',
      indicado_nome: 'Marcos Vinícius Antunes', pago_em: null, motivo: null },
    { id: 'i2', status: 'cadastrado', valor: 300, criado_em: '2026-09-01T10:00:00Z',
      indicado_nome: null, nome_indicado: 'Cláudia Ferraz', pago_em: null, motivo: null },
  ],
}));

app.get('/api/indicacoes', (_req, res) => res.json({
  totais: { a_pagar: 300, pago: 0, em_andamento: 1, total: 2 },
  valor_padrao: 300,
  indicacoes: [],
}));

app.get('/api/indicacoes-valor', (_req, res) => res.json({ valor: 300 }));
app.get('/api/auth/microsoft/status', (_req, res) => res.json({ ativo: false }));

// Qualquer outra chamada de API responde vazio, para nenhuma tela quebrar.
app.all('/api/*', (_req, res) => res.json([]));

/* O auditor de tela (contraste, ícone solto, transbordo, área de toque) mora
   no scratchpad da sessão e é servido daqui para o navegador poder buscá-lo
   com `fetch`. Já perdi ele uma vez quando o painel foi recriado e o
   localStorage foi junto; assim ele volta com uma linha. */
app.get('/__auditor.js', (_req, res) => {
  const f = path.join(
    process.env.LOCALAPPDATA || '',
    'Temp/claude/C--Users-richa-OneDrive-Desktop-translog-main-translog-main',
    '45cb7839-2206-4bc2-a257-be87012d2666/scratchpad/auditor-navegador.js'
  );
  res.type('application/javascript').sendFile(f, (e) => {
    if (e) res.status(404).end('// auditor não encontrado em ' + f);
  });
});

app.use(express.static(path.join(RAIZ, 'frontend/dist')));
app.use(express.static(path.join(RAIZ, 'frontend')));
app.get('*', (_req, res) => res.sendFile(path.join(RAIZ, 'frontend/dist/index.html')));

app.listen(4174, () => console.log('preview do motorista em http://localhost:4174'));

// ── Conversor de imagem (só no preview) ────────────────────────────────
// Recebe um dataURL do navegador e grava o arquivo. Existe porque a máquina
// não tem sharp nem ImageMagick, e o canvas do navegador codifica JPEG de
// graça. Não entra no deploy — este arquivo é só o harness de preview.
app.post('/converter', express.json({ limit: '30mb' }), (req, res) => {
  const { nome, dataUrl } = req.body || {};
  if (!nome || !dataUrl) return res.status(400).json({ erro: 'faltou nome ou dataUrl' });
  const base64 = String(dataUrl).split(',')[1];
  const destino = path.join(RAIZ, 'frontend/img', path.basename(nome));
  require('fs').writeFileSync(destino, Buffer.from(base64, 'base64'));
  res.json({ ok: true, destino, bytes: Buffer.from(base64, 'base64').length });
});
