import { useEffect, useState } from 'react';

/**
 * Conta de 0 até o valor, como o `animN(id, alvo)` do app.js: 20 passos, um a
 * cada 40ms. É o número dos cards do dashboard "subindo" ao carregar.
 *
 * A diferença é o cleanup: no original o `setInterval` só parava ao chegar no
 * alvo, então carregar o dashboard duas vezes seguidas deixava dois timers
 * escrevendo no mesmo elemento. Aqui o efeito cancela o anterior.
 */
export function useNumeroAnimado(alvo: number): number {
  const [valor, setValor] = useState(0);

  useEffect(() => {
    if (alvo <= 0) {
      setValor(0);
      return;
    }
    let atual = 0;
    const passo = Math.max(1, Math.ceil(alvo / 20));
    const t = setInterval(() => {
      atual = Math.min(atual + passo, alvo);
      setValor(atual);
      if (atual >= alvo) clearInterval(t);
    }, 40);
    return () => clearInterval(t);
  }, [alvo]);

  return valor;
}
