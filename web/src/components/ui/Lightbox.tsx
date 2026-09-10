import { useCallback, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';

import { Icone } from '@/components/layout/Icone';

/**
 * Visualizador de imagem em tela cheia. Porte do `abrirLightbox(src)` do
 * app.js, que reaproveitava um único elemento `#lightbox-overlay` fixo no
 * HTML. Aqui ele existe só enquanto há imagem para mostrar.
 *
 * Escape para fechar foi acrescentado — o original só fechava no clique.
 *
 * ── Galeria ───────────────────────────────────────────────────────────
 * Passando `galeria`, ele deixa de ser uma foto e vira o conjunto: setas,
 * contador e as teclas ←/→ para andar sem fechar e reabrir. É o que faltava
 * no Sobre a Empresa, onde a pessoa clicava numa das cinco fotos, via, saía,
 * clicava na seguinte, via, saía — cinco vezes.
 *
 * Quem só tem uma imagem (o comprovante do cartão, o do treinamento) continua
 * chamando do mesmo jeito, sem `galeria`: aí não aparece controle nenhum.
 */
export interface FotoGaleria {
  src: string;
  alt: string;
}

export function Lightbox({
  src,
  galeria,
  aoFechar,
}: {
  src: string | null;
  /** Quando existe e contém `src`, o visualizador ganha navegação. */
  galeria?: FotoGaleria[];
  aoFechar: () => void;
}) {
  // O índice segue a foto que foi aberta; enquanto ela não estiver na
  // galeria, a navegação não aparece.
  const indiceInicial = galeria?.findIndex((f) => f.src === src) ?? -1;
  const [indice, setIndice] = useState(indiceInicial);

  useEffect(() => {
    setIndice(galeria?.findIndex((f) => f.src === src) ?? -1);
  }, [src, galeria]);

  const temGaleria = !!galeria && galeria.length > 1 && indice >= 0;
  const total = galeria?.length ?? 0;

  const ir = useCallback(
    (passo: number) => {
      if (!temGaleria) return;
      setIndice((i) => (i + passo + total) % total);
    },
    [temGaleria, total]
  );

  useEffect(() => {
    if (!src) return;
    const aoTeclar = (e: KeyboardEvent) => {
      if (e.key === 'Escape') aoFechar();
      else if (e.key === 'ArrowLeft') { e.preventDefault(); ir(-1); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); ir(1); }
    };
    document.addEventListener('keydown', aoTeclar);
    // Trava o scroll do fundo, como o `abrirLightbox()` fazia.
    const anterior = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', aoTeclar);
      document.body.style.overflow = anterior;
    };
  }, [src, aoFechar, ir]);

  if (!src) return null;

  const foto = temGaleria ? galeria![indice] : null;
  const mostrando = foto?.src ?? src;

  return createPortal(
    <div
      className="lightbox-overlay visivel"
      onClick={aoFechar}
      role="dialog"
      aria-modal="true"
      aria-label={foto?.alt ?? 'Foto ampliada'}
    >
      <button type="button" className="lightbox-fechar" onClick={aoFechar} aria-label="Fechar">
        <Icone nome="x" tamanho={20} />
      </button>

      {temGaleria && (
        <button
          type="button"
          className="lightbox-seta anterior"
          aria-label="Foto anterior"
          // Sem isto o clique sobe até o overlay, que fecha tudo.
          onClick={(e) => { e.stopPropagation(); ir(-1); }}
        >
          <Icone nome="chevron-left" tamanho={24} />
        </button>
      )}

      <figure className="lightbox-figura" onClick={(e) => e.stopPropagation()}>
        <img src={mostrando} alt={foto?.alt ?? 'Foto ampliada'} />
        {foto && <figcaption className="lightbox-legenda">{foto.alt}</figcaption>}
      </figure>

      {temGaleria && (
        <>
          <button
            type="button"
            className="lightbox-seta proxima"
            aria-label="Próxima foto"
            onClick={(e) => { e.stopPropagation(); ir(1); }}
          >
            <Icone nome="chevron-right" tamanho={24} />
          </button>
          <div className="lightbox-contador" aria-live="polite">
            {indice + 1} / {total}
          </div>
        </>
      )}
    </div>,
    document.body
  );
}
