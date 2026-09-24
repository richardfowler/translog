// backend/lib/permissoes.js — quem pode o quê, num lugar só
//
// Esta é a fonte da verdade. O menu do frontend é montado a partir daqui
// (via GET /api/auth/me), mas esconder um botão não protege nada: quem decide
// é o middleware `exigir()` aplicado em cada rota.
//
// Para mudar uma permissão, mexa só na tabela abaixo.

const PERFIS = ['admin', 'operador', 'colaborador', 'motorista'];

// Cada chave é um recurso; o valor é a lista de perfis que podem usá-lo.
const MATRIZ = {
  // ── Cadastro e operação do dia a dia ────────────────────
  motoristas:        ['admin', 'colaborador', 'operador'],
  // Excluir fica separado de "mexer em motorista" porque não tem volta. O
  // operador cadastra, edita, aprova e suspende — mas apagar um cadastro é de
  // quem responde pela base. Mesmo com a permissão, o servidor recusa excluir
  // quem já tem histórico de rota ou de pagamento (DELETE /motoristas/:id).
  motoristas_excluir: ['admin', 'colaborador'],
  veiculos:          ['admin', 'colaborador', 'operador'],
  rotas:             ['admin', 'colaborador', 'operador'],
  feedbacks:         ['admin', 'colaborador', 'operador'],
  ocorrencias:       ['admin', 'colaborador', 'operador'],
  treinamentos:      ['admin', 'colaborador', 'operador'],
  cartoes:           ['admin', 'colaborador', 'operador'],
  operacoes:         ['admin', 'colaborador', 'operador'],
  prospeccao:        ['admin', 'colaborador', 'operador'],

  // ── Dinheiro ────────────────────────────────────────────
  // O operador toca em tudo que é rotina de motorista, mas não em nada que
  // envolva valor: não vê o caixa, não aprova fechamento, não envia espelho de
  // pagamento e não mexe na tabela do que se paga por rota.
  financeiro:        ['admin', 'colaborador'],
  fechamentos:       ['admin', 'colaborador'],
  espelhos:          ['admin', 'colaborador'],
  tabela_valores:    ['admin', 'colaborador'],
  operacoes_valores: ['admin', 'colaborador'],
  // Indicação é bonificação, então liberar e pagar é dinheiro: fica com quem
  // já cuida do resto. O operador consulta para responder ao motorista que
  // pergunta "e a minha indicação?", mas não decide nada.
  indicacoes:        ['admin', 'colaborador'],
  indicacoes_ver:    ['admin', 'colaborador', 'operador'],

  // ── Administração ───────────────────────────────────────
  usuarios:          ['admin'],
  seguranca:         ['admin'],
  // A tela de Configurações é de todo mundo — é onde cada um liga o próprio 2FA
  // e gerencia os computadores lembrados. Os blocos de administração dentro dela
  // são escondidos por perfil (classe .somente-admin) e protegidos pelas
  // permissões `usuarios`, `seguranca` e `integracoes`.
  configuracoes:     ['admin', 'colaborador', 'operador'],
  integracoes:       ['admin'],
  // Ver CPF, telefone e CNH sem máscara.
  //
  // ATENÇÃO: até agora esta chave era configuração MORTA. Ela existia aqui,
  // era tipada no frontend e ia para o navegador, mas nenhum código a lia —
  // quem decidia era um `'admin'` cravado em lib/acesso.js. Quem tentasse
  // liberar o documento mexendo nesta linha não veria efeito nenhum.
  // Agora `podeVerCompleto` consulta esta lista, e ela passa a valer.
  //
  // Operador e colaborador entraram por decisão do cliente: os dois fazem
  // cadastro e conferência documental e precisam do número inteiro. O acesso
  // fica registrado na auditoria (ação `viu_ficha_completa`).
  documentos_completos: ['admin', 'colaborador', 'operador'],

  // Apagar feedback e ocorrência de vez. Some da tela de todo mundo — por
  // isso é só do admin, e fica na auditoria com o que foi apagado.
  registros_excluir: ['admin'],
};

function pode(perfil, recurso) {
  // O administrador tem poder total no sistema: qualquer recurso, inclusive
  // um que entre na matriz amanhã e alguém esqueça de listar o admin.
  if (perfil === 'admin') return true;
  const lista = MATRIZ[recurso];
  if (!lista) return false;                 // recurso desconhecido = negado
  return lista.includes(perfil);
}

// Middleware. Uso: router.get('/financeiro', autenticar, exigir('financeiro'), ...)
function exigir(recurso) {
  return (req, res, next) => {
    if (!req.user) return res.status(401).json({ erro: 'Não autenticado.' });
    if (!pode(req.user.perfil, recurso)) {
      return res.status(403).json({ erro: 'Seu perfil não tem acesso a esta área.' });
    }
    next();
  };
}

// Enviado no login para o frontend montar o menu. Motorista tem o menu próprio
// dele, então recebe a lista vazia.
function permissoesDe(perfil) {
  if (perfil === 'motorista') return {};
  return Object.fromEntries(Object.keys(MATRIZ).map(r => [r, pode(perfil, r)]));
}

// Rótulos usados no tutorial e nas telas de ajuda.
const NOMES_PERFIL = {
  admin:       'Administrador',
  colaborador: 'Colaborador',
  operador:    'Operador',
  motorista:   'Motorista',
};

module.exports = { MATRIZ, PERFIS, pode, exigir, permissoesDe, NOMES_PERFIL };
