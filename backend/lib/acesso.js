// backend/lib/acesso.js — quem pode ver o quê
// Fica separado do middleware para poder ser usado também nos módulos de
// apresentação, sem criar dependência circular entre rotas.

// Documento sem máscara: só admin, e a própria pessoa vendo os próprios dados.
// Operador e colaborador trabalham com o dado mascarado — dá para conferir os
// 4 últimos dígitos, que é o que o dia a dia precisa.
function podeVerCompleto(user, idDono) {
  if (!user) return false;
  if (user.perfil === 'admin') return true;
  return !!idDono && user.id === idDono;
}

module.exports = { podeVerCompleto };
