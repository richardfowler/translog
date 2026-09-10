import { useCallback, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';

import { Icone } from '@/components/layout/Icone';

/**
 * Visualizador de slides dos treinamentos e da política de valores.
 *
 * Porte do `abrirSlideViewerGenerico` do app.js. Mantidos: o contador, os
 * pontinhos clicáveis, os botões desabilitados nas pontas e o travamento do
 * scroll do fundo.
 *
 * A transição animada com GSAP do original foi trocada por uma transição de
 * CSS: o efeito é o mesmo (fade curto com deslocamento lateral) e deixa de
 * exigir a biblioteca só para isso. As telas que realmente dependem do GSAP
 * — Sobre a Empresa e Política, com scroll-trigger — continuam usando ele.
 *
 * Acrescentado: as setas do teclado navegam, e Escape fecha.
 */
export interface VisualizadorSlidesProps {
  imagens: string[];
  titulo: string;
  aberto: boolean;
  aoFechar: () => void;
}

export function VisualizadorSlides({ imagens, titulo, aberto, aoFechar }: VisualizadorSlidesProps) {
  const [atual, setAtual] = useState(0);
  const [direcao, setDirecao] = useState<'next' | 'prev'>('next');

  useEffect(() => {
    if (aberto) setAtual(0);
  }, [aberto, imagens]);

  const ir = useCallback(
    (destino: number) => {
      setDirecao(destino > atual ? 'next' : 'prev');
      setAtual(Math.max(0, Math.min(imagens.length - 1, destino)));
    },
    [atual, imagens.length]
  );

  useEffect(() => {
    if (!aberto) return;
    const aoTeclar = (e: KeyboardEvent) => {
      if (e.key === 'Escape') aoFechar();
      if (e.key === 'ArrowRight') ir(atual + 1);
      if (e.key === 'ArrowLeft') ir(atual - 1);
    };
    document.addEventListener('keydown', aoTeclar);
    const anterior = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', aoTeclar);
      document.body.style.overflow = anterior;
    };
  }, [aberto, atual, ir, aoFechar]);

  if (!aberto || imagens.length === 0) return null;

  return createPortal(
    <div className="slide-viewer-overlay visivel">
      <div className="slide-viewer-topo">
        <button type="button" className="slide-viewer-fechar" onClick={aoFechar} aria-label="Fechar">
          <Icone nome="x" tamanho={18} />
        </button>
        <div className="slide-viewer-titulo">{titulo}</div>
        <div className="slide-viewer-contador">
          {atual + 1} / {imagens.length}
        </div>
      </div>

      <div className="slide-viewer-img-wrap">
        <button
          type="button"
          className="slide-nav prev"
          onClick={() => ir(atual - 1)}
          disabled={atual === 0}
          aria-label="Slide anterior"
        >
          <Icone nome="chevron-left" tamanho={20} />
        </button>

        <img
          // A chave força o React a recriar o <img> a cada slide, e é isso que
          // reinicia a animação de entrada.
          key={atual}
          className={`slide-anima ${direcao}`}
          src={imagens[atual]}
          alt={`Slide ${atual + 1} de ${titulo}`}
        />

        <button
          type="button"
          className="slide-nav next"
          onClick={() => ir(atual + 1)}
          disabled={atual === imagens.length - 1}
          aria-label="Próximo slide"
        >
          <Icone nome="chevron-right" tamanho={20} />
        </button>
      </div>

      <div className="slide-dots">
        {imagens.map((_, i) => (
          <button
            key={i}
            type="button"
            className={`slide-dot${i === atual ? ' ativo' : ''}`}
            onClick={() => ir(i)}
            aria-label={`Slide ${i + 1}`}
          />
        ))}
      </div>
    </div>,
    document.body
  );
}
