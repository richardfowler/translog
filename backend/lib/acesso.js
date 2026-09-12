// backend/lib/acesso.js — quem pode ver o quê
// Fica separado do middleware para poder ser usado também nos módulos de
// apresentação, sem criar dependência circular entre rotas.

const { pode } = require('./permissoes');

/**
 * Documento sem máscara (CPF, telefone e CNH inteiros).
 *
 * Quem decide é a matriz de permissões, pela chave `documentos_completos` —
 * mais a regra que nenhuma matriz revoga: a própria pessoa sempre vê os
 * próprios dados.
 *
 * Antes esta função tinha `'admin'` escrito no código, e a chave
 * `documentos_completos` da matriz não era lida por ninguém: estava lá, ia
 * para o navegador no login, e não ligava nada. Quem tentasse liberar o
 * documento editando a matriz não veria efeito. Agora a alavanca que parece
 * controlar isso é a que controla de fato.
 *
 * `permissoes.js` não importa este arquivo, então não há ciclo.
 */
function podeVerCompleto(user, idDono) {
  if (!user) return false;
  // O dono vê o próprio dado, seja qual for o perfil — inclusive o motorista,
  // que não está em matriz nenhuma.
  if (idDono && user.id === idDono) return true;
  return pode(user.perfil, 'documentos_completos');
}

module.exports = { podeVerCompleto };
