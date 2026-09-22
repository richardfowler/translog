import { useLayoutEffect, useState, type RefObject } from 'react';
import { motion, useReducedMotion } from 'framer-motion';

/**
 * A curva na borda direita da sidebar que acompanha o item ativo.
 *
 * Mora fora do `.menu` de propósito: o menu rola (`overflow-y: auto`) e
 * cortaria qualquer coisa que passasse da borda. Aqui ela é filha direta da
 * sidebar, que não corta, e a altura é medida a partir do item `.mi.ativo`.
 *
 * A cor é a da própria casca (`--casca-fundo`), então ela parece a sidebar
 * "esticando" até a aba — nenhuma cor nova entra no sistema.
 */

const ALTURA = 88;

interface CurvaAtivaProps {
  /** A `<nav class="sidebar">`, referência para medir a posição. */
  sidebar: RefObject<HTMLElement | null>;
  /** Muda a cada troca de tela; é o que dispara a nova medição. */
  caminho: string;
}

export function CurvaAtiva({ sidebar, caminho }: CurvaAtivaProps) {
  const reduzir = useReducedMotion();
  const [y, setY] = useState<number | null>(null);

  useLayoutEffect(() => {
    const nav = sidebar.current;
    if (!nav) return;
    const menu = nav.querySelector<HTMLElement>('.menu');

    const medir = () => {
      const ativo = nav.querySelector<HTMLElement>('.menu .mi.ativo');
      if (!ativo || !menu) return setY(null);
      const n = nav.getBoundingClientRect();
      const a = ativo.getBoundingClientRect();
      const m = menu.getBoundingClientRect();
      // Item rolado para fora da área visível do menu: a curva some em vez
      // de ficar apontando para o logo ou para o rodapé.
      const centro = a.top + a.height / 2;
      if (centro < m.top || centro > m.bottom) return setY(null);
      setY(centro - n.top - ALTURA / 2);
    };

    medir();
    // O NavLink marca `.ativo` no mesmo commit; um quadro depois garante a
    // medida com a classe já aplicada.
    const quadro = requestAnimationFrame(medir);
    menu?.addEventListener('scroll', medir, { passive: true });
    window.addEventListener('resize', medir);
    // Menu reduzido, contador que aparece, fonte que carrega: tudo isso
    // muda a altura dos itens sem trocar de tela.
    const obs = new ResizeObserver(medir);
    if (menu) obs.observe(menu);
    return () => {
      cancelAnimationFrame(quadro);
      menu?.removeEventListener('scroll', medir);
      window.removeEventListener('resize', medir);
      obs.disconnect();
    };
  }, [sidebar, caminho]);

  return (
    <motion.div
      className="sidebar-curva"
      aria-hidden="true"
      initial={false}
      animate={{ y: y ?? 0, opacity: y === null ? 0 : 1 }}
      transition={
        reduzir
          ? { duration: 0 }
          : { y: { type: 'spring', stiffness: 420, damping: 34, mass: 0.8 }, opacity: { duration: 0.15 } }
      }
    >
      <svg viewBox={`0 0 18 ${ALTURA}`} width="18" height={ALTURA} preserveAspectRatio="none">
        <path d={`M0 0 C0 26 18 24 18 ${ALTURA / 2} C18 ${ALTURA - 24} 0 ${ALTURA - 26} 0 ${ALTURA} Z`} />
      </svg>
      <span className="sidebar-curva-ponto" />
    </motion.div>
  );
}
