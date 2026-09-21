import type { Transition, Variants } from 'framer-motion';

/**
 * O movimento do sistema, num lugar só.
 *
 * O cliente mandou as referências e elas usam `framer-motion`: cartão que
 * sobe 5px sob o cursor, lista que entra em cascata, dígito que pula ao ser
 * digitado. A diferença entre isso e uma transição de CSS não é o destino —
 * é a CURVA: uma mola passa do ponto e volta, e é isso que se sente.
 *
 * Por que os números daqui e não os padrões da biblioteca: a mola padrão do
 * framer é mais lenta e mais solta, boa para elementos grandes. Estes valores
 * são de um movimento curto e firme — 5px em pouco mais de 200ms, sem ficar
 * balançando depois que o cursor já saiu.
 *
 * Regra que vale para tudo o que sair daqui: quem pediu menos movimento ao
 * sistema operacional recebe o estado final direto, sem animação. Quem usa
 * `useReducedMotion()` do framer não precisa de nada além disso.
 */

/** A mola curta, usada no que responde a um toque. */
export const MOLA: Transition = { type: 'spring', stiffness: 420, damping: 28, mass: 0.6 };

/** Entrada: sobe para o lugar desacelerando, sem passar do ponto. */
export const ENTRADA: Transition = { duration: 0.42, ease: [0.16, 1, 0.3, 1] };

/** O cartão sob o cursor. É o `whileHover={{ y: -5 }}` das referências. */
export const SOBE = { y: -5 };
/** E o afundar do clique, que confirma que o toque pegou. */
export const AFUNDA = { scale: 0.98 };

/**
 * Lista que entra em cascata. O pai orquestra; cada filho usa `ITEM`.
 * `staggerChildren` em 45ms é curto de propósito: cascata que se faz notar
 * atrasa quem só queria ler a tela.
 */
export const CASCATA: Variants = {
  oculto: {},
  visivel: { transition: { staggerChildren: 0.045 } },
};

/** O item da cascata, deslizando da direita (é o "passando" da faixa). */
export const ITEM_LATERAL: Variants = {
  oculto: { opacity: 0, x: 26 },
  visivel: { opacity: 1, x: 0, transition: ENTRADA },
};

/** O item da cascata subindo, para grades e formulários. */
export const ITEM_SOBE: Variants = {
  oculto: { opacity: 0, y: 12 },
  visivel: { opacity: 1, y: 0, transition: ENTRADA },
};
