import { useEffect, useState } from 'react';

/**
 * Atrasa o valor até parar de mudar. É o `adiar(fn, ms)` do app.js.
 *
 * Vale registrar por que aquela função existia: a versão anterior chamava
 * `debounce(fn, ms)()` direto no `oninput` do HTML, o que criava uma closure
 * nova a cada tecla — então o timer nunca era cancelado e a busca disparava
 * uma vez por caractere, o oposto de um debounce. Aqui o efeito cancela o
 * anterior a cada mudança, que é o comportamento pretendido.
 */
export function useDebounce<T>(valor: T, ms = 300): T {
  const [atrasado, setAtrasado] = useState(valor);

  useEffect(() => {
    const t = setTimeout(() => setAtrasado(valor), ms);
    return () => clearTimeout(t);
  }, [valor, ms]);

  return atrasado;
}
