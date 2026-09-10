import { useEffect, type RefObject } from 'react';

/**
 * As animações de scroll das telas de conteúdo (GSAP + ScrollTrigger).
 *
 * O app.js carregava o GSAP inteiro embutido no index.html e guardava os
 * ScrollTriggers criados num array `stGenericos` — que nunca era esvaziado.
 * Navegar entre as seções várias vezes ia empilhando gatilho sobre gatilho.
 * Aqui cada tela mata os seus ao desmontar, que era a intenção clara daquele
 * array.
 *
 * A biblioteca entra por import() dinâmico: só as telas de conteúdo animam, e
 * quem nunca abre nenhuma delas não baixa nada.
 */

type Gsap = typeof import('gsap')['gsap'];
type ScrollTrigger = typeof import('gsap/ScrollTrigger')['ScrollTrigger'];

let carregando: Promise<{ gsap: Gsap; ScrollTrigger: ScrollTrigger } | null> | null = null;

async function carregarGsap() {
  carregando ??= (async () => {
    try {
      const [{ gsap }, { ScrollTrigger }] = await Promise.all([
        import('gsap'),
        import('gsap/ScrollTrigger'),
      ]);
      gsap.registerPlugin(ScrollTrigger);
      return { gsap, ScrollTrigger };
    } catch {
      // Sem a biblioteca a tela continua legível — só não anima. É o mesmo
      // `if (!window.gsap) return` do original.
      return null;
    }
  })();
  return carregando;
}

/** Respeita quem pediu ao sistema para não animar. */
const prefereSemAnimacao = () =>
  typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * Os borrões decorativos do fundo se movem com o scroll, um para cada lado.
 * Velocidades e distâncias são as do `iniciarParalaxeDecorativa`.
 */
export function useParalaxeDecorativa(secao: RefObject<HTMLElement | null>) {
  useEffect(() => {
    if (prefereSemAnimacao()) return;
    let vivo = true;
    const gatilhos: Array<{ kill: () => void }> = [];

    void carregarGsap().then((lib) => {
      const el = secao.current;
      if (!vivo || !lib || !el) return;
      el.querySelectorAll<HTMLElement>('.decor-blob').forEach((blob, i) => {
        const velocidade = i % 2 === 0 ? 0.18 : -0.14;
        gatilhos.push(
          lib.ScrollTrigger.create({
            trigger: el,
            start: 'top bottom',
            end: 'bottom top',
            scrub: 0.8,
            onUpdate: (self) =>
              lib.gsap.set(blob, {
                y: self.progress * 260 * velocidade,
                rotate: self.progress * 20 * velocidade,
              }),
          })
        );
      });
    });

    return () => {
      vivo = false;
      gatilhos.forEach((g) => g.kill());
    };
  }, [secao]);
}

/**
 * Cada item entra deslizando da esquerda quando chega a 85% da tela, uma vez
 * só. `dependencia` reexecuta quando o conteúdo troca — a timeline vem da API,
 * então os itens só existem depois da resposta.
 */
export function useAnimacaoEntrada(
  container: RefObject<HTMLElement | null>,
  seletor: string,
  dependencia?: unknown
) {
  useEffect(() => {
    if (prefereSemAnimacao()) return;
    let vivo = true;
    const gatilhos: Array<{ kill: () => void }> = [];

    void carregarGsap().then((lib) => {
      const el = container.current;
      if (!vivo || !lib || !el) return;
      el.querySelectorAll<HTMLElement>(seletor).forEach((item) => {
        lib.gsap.set(item, { opacity: 0, x: -30 });
        gatilhos.push(
          lib.ScrollTrigger.create({
            trigger: item,
            start: 'top 85%',
            once: true,
            onEnter: () =>
              lib.gsap.to(item, { opacity: 1, x: 0, duration: 0.6, ease: 'power2.out' }),
          })
        );
      });
      lib.ScrollTrigger.refresh();
    });

    return () => {
      vivo = false;
      gatilhos.forEach((g) => g.kill());
      // Se a tela sair antes do gatilho disparar, o item ficaria invisível.
      container.current
        ?.querySelectorAll<HTMLElement>(seletor)
        .forEach((item) => item.removeAttribute('style'));
    };
  }, [container, seletor, dependencia]);
}

/**
 * As animações de "Sobre a Empresa", na mesma ordem e com os mesmos tempos do
 * `iniciarAnimacoesSobreEmpresa`: selos subindo em cascata com os números
 * contando, galeria em cascata, marcos deslizando da esquerda, os cards de
 * Propósito/Missão/Visão, a citação e a grade de valores. As imagens da
 * galeria ganham a paralaxe sutil dentro do próprio quadro.
 *
 * `dependencia` refaz tudo quando o conteúdo chega da API — antes disso não há
 * nada na tela para animar.
 */
export function useAnimacoesSobreEmpresa(
  secao: RefObject<HTMLElement | null>,
  dependencia?: unknown
) {
  useEffect(() => {
    if (prefereSemAnimacao()) return;
    let vivo = true;
    const gatilhos: Array<{ kill: () => void }> = [];
    let recarga: ReturnType<typeof setTimeout> | undefined;

    void carregarGsap().then((lib) => {
      const el = secao.current;
      if (!vivo || !lib || !el) return;
      const { gsap, ScrollTrigger } = lib;

      const cascata = (
        seletor: string,
        gatilho: string,
        de: gsap.TweenVars,
        para: gsap.TweenVars,
        inicio: string,
        aoEntrar?: (itens: NodeListOf<HTMLElement>) => void
      ) => {
        const itens = el.querySelectorAll<HTMLElement>(seletor);
        const alvo = el.querySelector(gatilho);
        if (!itens.length || !alvo) return;
        gsap.set(itens, de);
        gatilhos.push(
          ScrollTrigger.create({
            trigger: alvo,
            start: inicio,
            once: true,
            onEnter: () => {
              gsap.to(itens, para);
              aoEntrar?.(itens);
            },
          })
        );
      };

      // Selos: sobem em cascata e os números contam até o valor escrito.
      cascata(
        '.empresa-selo',
        '.empresa-selos',
        { opacity: 0, y: 24, scale: 0.92 },
        { opacity: 1, y: 0, scale: 1, duration: 0.55, stagger: 0.1, ease: 'back.out(1.6)' },
        'top 88%',
        (selos) =>
          selos.forEach((s) => {
            const numEl = s.querySelector<HTMLElement>('.empresa-selo-num');
            const texto = numEl?.textContent?.trim() ?? '';
            const m = texto.match(/^\d+/);
            if (!numEl || !m) return;
            const alvo = parseInt(m[0], 10);
            const sufixo = texto.slice(m[0].length);
            const obj = { v: 0 };
            gsap.to(obj, {
              v: alvo,
              duration: 1.1,
              delay: 0.15,
              ease: 'power1.out',
              onUpdate: () => {
                numEl.textContent = Math.round(obj.v) + sufixo;
              },
            });
          })
      );

      cascata(
        '.empresa-galeria-item',
        '.empresa-galeria',
        { opacity: 0, y: 24 },
        { opacity: 1, y: 0, duration: 0.5, stagger: 0.08, ease: 'power2.out' },
        'top 88%'
      );
      cascata(
        '.card-destaque',
        '.grid-destaque',
        { opacity: 0, y: 30, scale: 0.94 },
        { opacity: 1, y: 0, scale: 1, duration: 0.6, stagger: 0.12, ease: 'back.out(1.4)' },
        'top 85%'
      );
      cascata(
        '.valor-card',
        '.grid-valores',
        { opacity: 0, y: 20 },
        { opacity: 1, y: 0, duration: 0.45, stagger: 0.06 },
        'top 90%'
      );

      const quote = el.querySelector<HTMLElement>('.quote-block');
      if (quote) {
        gsap.set(quote, { opacity: 0, y: 20 });
        gatilhos.push(
          ScrollTrigger.create({
            trigger: quote,
            start: 'top 88%',
            once: true,
            onEnter: () => gsap.to(quote, { opacity: 1, y: 0, duration: 0.5 }),
          })
        );
      }

      el.querySelectorAll<HTMLElement>('.timeline-item').forEach((item) => {
        gsap.set(item, { opacity: 0, x: -30 });
        gatilhos.push(
          ScrollTrigger.create({
            trigger: item,
            start: 'top 85%',
            once: true,
            onEnter: () => gsap.to(item, { opacity: 1, x: 0, duration: 0.6, ease: 'power2.out' }),
          })
        );
      });

      // Paralaxe sutil: a imagem anda um pouco dentro do próprio quadro.
      el.querySelectorAll<HTMLElement>('.empresa-galeria img').forEach((img) => {
        gsap.set(img, { scale: 1.18 });
        gatilhos.push(
          ScrollTrigger.create({
            trigger: img,
            start: 'top bottom',
            end: 'bottom top',
            scrub: 0.8,
            onUpdate: (self) => gsap.set(img, { yPercent: (self.progress - 0.5) * 14 }),
          })
        );
      });

      ScrollTrigger.refresh();
      // Reajusta depois que as imagens carregam e mudam a altura da página.
      recarga = setTimeout(() => ScrollTrigger.refresh(), 500);
    });

    return () => {
      vivo = false;
      clearTimeout(recarga);
      gatilhos.forEach((g) => g.kill());
    };
  }, [secao, dependencia]);
}

/**
 * O grid de módulos do treinamento: os cartões sobem em cascata e, dentro de
 * cada um, a imagem sai do zoom enquanto o número e os textos aparecem. Mesma
 * coreografia e mesmos tempos do `animarModulosGrid`.
 */
export function useAnimacaoModulos(grid: RefObject<HTMLElement | null>, dependencia?: unknown) {
  useEffect(() => {
    if (prefereSemAnimacao()) return;
    let vivo = true;
    const gatilhos: Array<{ kill: () => void }> = [];

    void carregarGsap().then((lib) => {
      const el = grid.current;
      if (!vivo || !lib || !el) return;
      const { gsap, ScrollTrigger } = lib;

      const cards = el.querySelectorAll<HTMLElement>('.modulo-card');
      if (!cards.length) return;

      const partes = (card: HTMLElement) => ({
        img: card.querySelector<HTMLElement>('img'),
        num: card.querySelector<HTMLElement>('.modulo-card-num'),
        titulo: card.querySelector<HTMLElement>('.modulo-card-titulo'),
        sub: card.querySelector<HTMLElement>('.modulo-card-sub'),
      });

      cards.forEach((card) => {
        const { img, num, titulo, sub } = partes(card);
        gsap.set(card, { opacity: 0, y: 32 });
        if (img) gsap.set(img, { scale: 1.18 });
        if (num) gsap.set(num, { opacity: 0, scale: 0.3 });
        if (titulo) gsap.set(titulo, { opacity: 0, y: 14 });
        if (sub) gsap.set(sub, { opacity: 0, y: 14 });
      });

      gatilhos.push(
        ScrollTrigger.create({
          trigger: el,
          start: 'top 90%',
          once: true,
          onEnter: () => {
            cards.forEach((card, i) => {
              const { img, num, titulo, sub } = partes(card);
              const tl = gsap.timeline({ delay: i * 0.12 });
              tl.to(card, { opacity: 1, y: 0, duration: 0.5, ease: 'power2.out' });
              if (img) tl.to(img, { scale: 1, duration: 0.7, ease: 'power2.out' }, '<');
              if (num) tl.to(num, { opacity: 1, scale: 1, duration: 0.4, ease: 'back.out(2)' }, '-=.3');
              if (titulo) tl.to(titulo, { opacity: 1, y: 0, duration: 0.35, ease: 'power2.out' }, '-=.2');
              if (sub) tl.to(sub, { opacity: 1, y: 0, duration: 0.35, ease: 'power2.out' }, '-=.2');
            });
          },
        })
      );
      ScrollTrigger.refresh();
    });

    return () => {
      vivo = false;
      gatilhos.forEach((g) => g.kill());
      grid.current
        ?.querySelectorAll<HTMLElement>('.modulo-card, .modulo-card *')
        .forEach((el) => el.removeAttribute('style'));
    };
  }, [grid, dependencia]);
}
