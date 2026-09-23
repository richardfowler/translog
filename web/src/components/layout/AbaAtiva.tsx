import { useLayoutEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';

/**
 * A aba do item ativo da sidebar.
 *
 * É uma peça com a cor do fundo da página que vai da esquerda do item até a
 * borda da sidebar: o item ativo parece "sair" da sidebar e se abrir para o
 * conteúdo. Em cima e embaixo, duas curvas côncavas (os pseudo-elementos do
 * CSS) fazem a sidebar contornar a aba por dentro. Quando a tela muda, a aba
 * desliza até o novo item.
 *
 * Mora fora do `.menu` de propósito: o menu rola (`overflow-y: auto`) e
 * cortaria as curvas, que passam da altura do item. Aqui ela é filha direta
 * da sidebar e a posição é medida a partir do `.mi.ativo`.
 */

interface Posicao {
  y: number;
  altura: number;
  /** Primeiro item com o menu no topo: acima dele não há onde a curva apoiar. */
  noTopo: boolean;
}

interface AbaAtivaProps {
  /** Muda a cada troca de tela; é o que dispara a nova medição. */
  caminho: string;
}

export function AbaAtiva({ caminho }: AbaAtivaProps) {
  const reduzir = useReducedMotion();
  const [pos, setPos] = useState<Posicao | null>(null);
  const eu = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    // A sidebar é achada a partir da própria aba, e não por uma ref do pai:
    // o efeito do filho roda ANTES de o React ligar as refs do pai, e na
    // primeira montagem a ref ainda vinha vazia — a aba só aparecia depois
    // da primeira troca de tela.
    const nav = eu.current?.closest<HTMLElement>('.sidebar');
    if (!nav) return;
    const menu = nav.querySelector<HTMLElement>('.menu');

    const medir = () => {
      const ativo = nav.querySelector<HTMLElement>('.menu .mi.ativo');
      if (!ativo || !menu) return setPos(null);
      const n = nav.getBoundingClientRect();
      const a = ativo.getBoundingClientRect();
      const m = menu.getBoundingClientRect();
      // Sem tamanho ainda (primeiro quadro) ou rolado para fora da área
      // visível do menu: sem aba, em vez de uma aba apontando para o logo.
      const centro = a.top + a.height / 2;
      if (a.height === 0 || centro < m.top || centro > m.bottom) return setPos(null);
      const primeiro = ativo === menu.querySelector('.mi') && menu.scrollTop < 4;
      setPos({ y: a.top - n.top, altura: a.height, noTopo: primeiro });
    };

    medir();
    // O NavLink marca `.ativo` no mesmo commit, mas fonte e logo ainda podem
    // estar carregando: mede de novo no quadro seguinte e um pouco depois.
    const quadro = requestAnimationFrame(medir);
    const tarde = setTimeout(medir, 300);
    menu?.addEventListener('scroll', medir, { passive: true });
    window.addEventListener('resize', medir);
    // Menu reduzido, contador que aparece, item que entra por permissão:
    // tudo isso mexe na posição dos itens sem trocar de tela.
    const tamanho = new ResizeObserver(medir);
    tamanho.observe(nav);
    if (menu) tamanho.observe(menu);
    const classes = new MutationObserver(medir);
    if (menu) classes.observe(menu, { subtree: true, attributes: true, attributeFilter: ['class'], childList: true });
    return () => {
      cancelAnimationFrame(quadro);
      clearTimeout(tarde);
      menu?.removeEventListener('scroll', medir);
      window.removeEventListener('resize', medir);
      tamanho.disconnect();
      classes.disconnect();
    };
  }, [caminho]);

  return (
    <motion.div
      ref={eu}
      className={`sidebar-aba${pos?.noTopo ? ' no-topo' : ''}`}
      aria-hidden="true"
      initial={false}
      animate={{ y: pos?.y ?? 0, height: pos?.altura ?? 44, opacity: pos ? 1 : 0 }}
      transition={
        reduzir
          ? { duration: 0 }
          : {
              y: { type: 'spring', stiffness: 460, damping: 36, mass: 0.8 },
              height: { duration: 0.2 },
              opacity: { duration: 0.15 },
            }
      }
    />
  );
}
