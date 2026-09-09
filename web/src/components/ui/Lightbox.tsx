import { useEffect } from 'react';
import { createPortal } from 'react-dom';

import { Icone } from '@/components/layout/Icone';

/**
 * Visualizador de imagem em tela cheia. Porte do `abrirLightbox(src)` do
 * app.js, que reaproveitava um único elemento `#lightbox-overlay` fixo no
 * HTML. Aqui ele existe só enquanto há imagem para mostrar.
 *
 * Escape para fechar foi acrescentado — o original só fechava no clique.
 */
export function Lightbox({ src, aoFechar }: { src: string | null; aoFechar: () => void }) {
  useEffect(() => {
    if (!src) return;
    const aoTeclar = (e: KeyboardEvent) => {
      if (e.key === 'Escape') aoFechar();
    };
    document.addEventListener('keydown', aoTeclar);
    // Trava o scroll do fundo, como o `abrirLightbox()` fazia.
    const anterior = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', aoTeclar);
      document.body.style.overflow = anterior;
    };
  }, [src, aoFechar]);

  if (!src) return null;

  return createPortal(
    <div className="lightbox-overlay visivel" onClick={aoFechar}>
      <button type="button" className="lightbox-fechar" onClick={aoFechar} aria-label="Fechar">
        <Icone nome="x" tamanho={20} />
      </button>
      <img src={src} alt="Foto ampliada" />
    </div>,
    document.body
  );
}
