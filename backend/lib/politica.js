// backend/lib/politica.js — o aceite da Política de Privacidade (LGPD)
//
// ── Por que "ciência" e não "consentimento" ───────────────────────────
// Consentimento é UMA das dez bases legais da LGPD (art. 7º), e não é a que
// sustenta este sistema. O tratamento de CPF, CNH, telefone e dados de rota
// do motorista agregado se apoia em:
//
//   - execução de contrato (art. 7º, V) — é o contrato de transporte;
//   - obrigação legal e regulatória (art. 7º, II) — ANTT/RNTRC, fiscal;
//   - legítimo interesse (art. 7º, IX) — segurança da operação e da carga.
//
// Isso importa na prática: consentimento pode ser revogado a qualquer
// momento (art. 8º, §5º), e se ele fosse a base, revogar obrigaria a parar
// de tratar o dado — ou seja, encerrar o contrato. Pedir "consentimento"
// para algo que não depende dele é um erro comum e cria uma promessa que a
// empresa não pode cumprir.
//
// O que esta tela faz é o art. 9º: garantir acesso facilitado e claro à
// informação sobre o tratamento. Por isso o registro é de CIÊNCIA — a
// pessoa declara que leu. E fica registrado com data e versão, porque quem
// trata precisa conseguir demonstrar que informou.
//
// ── Versão ────────────────────────────────────────────────────────────
// O aceite é por VERSÃO, não por conta. Mudou a política de forma
// relevante, sobe a versão aqui e todo mundo vê de novo — que é o que "uma
// vez" significa quando o texto muda. Mantendo a versão, ninguém é
// incomodado duas vezes.
const VERSAO = '2026-09-1';

/** O que a tela precisa saber: já deu ciência desta versão? */
function situacao(dono) {
  if (!dono) return { aceita: false, versao_atual: VERSAO, versao_aceita: null, aceita_em: null };
  const versaoAceita = dono.politica_versao || null;
  return {
    aceita: versaoAceita === VERSAO,
    versao_atual: VERSAO,
    versao_aceita: versaoAceita,
    aceita_em: dono.politica_aceita_em || null,
  };
}

/**
 * Caminhos que seguem abertos para quem ainda não deu ciência.
 *
 * Mesma lógica do prazo de 2FA: sem esta lista a pessoa não conseguiria
 * chamar a rota que a tira do bloqueio. `/auth/2fa` entra porque os dois
 * portões podem estar de pé ao mesmo tempo, e travar um com o outro
 * deixaria a conta sem saída.
 */
const LIBERADOS = [
  '/api/auth/me',
  '/api/auth/politica',
  '/api/auth/2fa',
];

function caminhoLiberado(url) {
  const limpo = String(url || '').split('?')[0];
  return LIBERADOS.some((p) => limpo === p || limpo.startsWith(p + '/'));
}

module.exports = { situacao, caminhoLiberado, VERSAO };
