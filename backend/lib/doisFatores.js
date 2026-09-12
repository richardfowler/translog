// backend/lib/doisFatores.js — a regra do prazo da verificação em duas etapas
//
// A verificação em duas etapas deixou de ser opcional: todo mundo precisa
// ativar, inclusive o motorista. Mas ligar a obrigação de um dia para o outro
// pararia a operação no dia da publicação — quem está no pátio às 5h não
// instala um autenticador naquele momento.
//
// Por isso a cobrança tem prazo. O relógio de cada conta começa no PRIMEIRO
// LOGIN depois desta mudança, e não numa data global: quem entra hoje tem os
// mesmos dias que quem entrar daqui a um mês, e ninguém chega numa
// segunda-feira e encontra o sistema trancado sem nunca ter sido avisado.
//
// A coluna `totp_exigido_em` guarda quando o relógio começou. Nula significa
// "a pessoa ainda não entrou desde a mudança" — e aí não há o que cobrar.

const DIAS_PRAZO = Math.max(1, Number(process.env.DIAS_PRAZO_2FA) || 7);

const DIA_MS = 24 * 60 * 60 * 1000;

/**
 * A situação de uma conta diante da obrigação.
 *
 * Recebe o que veio do banco (`totp_ativo`, `totp_exigido_em`) e devolve o
 * que a tela precisa para decidir entre não mostrar nada, avisar, ou trancar.
 *
 * `bloqueado` é a única coisa que o servidor realmente impõe. Os outros
 * campos existem para a pessoa saber quanto tempo tem — o aviso só serve se
 * disser quando vira obrigatório.
 */
function situacao(dono) {
  if (!dono) return { ativo: false, pendente: false, bloqueado: false };
  if (dono.totp_ativo) return { ativo: true, pendente: false, bloqueado: false };

  const inicio = dono.totp_exigido_em ? new Date(dono.totp_exigido_em) : null;
  if (!inicio || Number.isNaN(inicio.getTime())) {
    // Sem relógio começado não há prazo a cobrar. Acontece entre a migração
    // do banco e o primeiro login da pessoa.
    return { ativo: false, pendente: true, bloqueado: false, dias_restantes: DIAS_PRAZO, prazo_em: null };
  }

  const prazo = new Date(inicio.getTime() + DIAS_PRAZO * DIA_MS);
  const restam = Math.ceil((prazo.getTime() - Date.now()) / DIA_MS);

  return {
    ativo: false,
    pendente: true,
    bloqueado: restam <= 0,
    // Nunca negativo na tela: depois do prazo o que importa é "acabou", e
    // "-3 dias restantes" não diz isso para ninguém.
    dias_restantes: Math.max(0, restam),
    prazo_em: prazo.toISOString(),
  };
}

/**
 * Caminhos que continuam abertos para quem está bloqueado.
 *
 * Sem esta lista o bloqueio se morde: a pessoa precisa chamar justamente as
 * rotas de 2FA para sair do bloqueio, e elas passam pelo mesmo middleware.
 * Entra também `/auth/me`, de onde a tela lê a própria situação.
 */
const LIBERADOS = [
  '/api/auth/me',
  '/api/auth/2fa',
];

function caminhoLiberado(url) {
  const limpo = String(url || '').split('?')[0];
  return LIBERADOS.some((p) => limpo === p || limpo.startsWith(p + '/'));
}

module.exports = { situacao, caminhoLiberado, DIAS_PRAZO };
