// backend/lib/erroInterno.js — a resposta de uma falha inesperada
//
// Antes, ~100 rotas respondiam `{ erro: e.message }` num 500. A mensagem de
// uma falha do PostgreSQL traz nome de tabela, coluna e constraint — é o mapa
// do banco entregue a quem estiver provocando o erro. Agora o detalhe vai
// para o log do servidor, com a rota, e o navegador recebe só o aviso.

function erroInterno(req, e) {
  console.error(`${req.method} ${req.originalUrl}:`, e?.stack || e?.message || e);
  return 'Erro interno. Tente novamente em instantes.';
}

module.exports = { erroInterno };
