import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Carrossel de imagem com texto por cima. Avança sozinho a cada 4s, pausa
 * quando o ponteiro está em cima e volta a andar quando sai — igual ao
 * `criarSlideStory` do app.js.
 *
 * O original guardava o `setInterval` numa propriedade pendurada no próprio
 * elemento (`container._slideStoryInterval`) e limpava na chamada seguinte;
 * aqui o timer morre com o componente, que é o que aquele malabarismo tentava
 * garantir.
 */

export interface CenaSlide {
  imagem: string;
  numero?: string;
  titulo: string;
  texto: string;
}

export function SlideStory({
  cenas,
  modo,
  id,
}: {
  cenas: CenaSlide[];
  /** 'slide' aplica a proporção usada nos módulos de treinamento. */
  modo?: 'slide';
  id?: string;
}) {
  const [atual, setAtual] = useState(0);
  const [pausado, setPausado] = useState(false);
  const total = cenas.length;

  // Trocar de cena manualmente reinicia a contagem: quem clicou quer olhar.
  const [reinicio, setReinicio] = useState(0);
  const irPara = useCallback((i: number) => {
    setAtual(i);
    setReinicio((r) => r + 1);
  }, []);

  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  useEffect(() => {
    if (pausado || total < 2) return;
    timer.current = setInterval(() => setAtual((i) => (i + 1) % total), 4000);
    return () => {
      if (timer.current) clearInterval(timer.current);
    };
  }, [pausado, total, reinicio]);

  if (!total) return null;

  return (
    <div
      className="slide-story"
      id={id}
      onMouseEnter={() => setPausado(true)}
      onMouseLeave={() => setPausado(false)}
    >
      <div className={`slide-story-pin${modo === 'slide' ? ' modo-slide' : ''}`}>
        {cenas.map((c, i) => (
          <div
            key={c.imagem}
            className={`slide-story-cena${i === atual ? ' ativa' : ''}`}
            style={{ opacity: i === atual ? 1 : 0 }}
          >
            <img src={c.imagem} alt={c.titulo} />
            <div className="slide-story-overlay">
              {c.numero && <div className="slide-story-num">{c.numero}</div>}
              <div className="slide-story-titulo">{c.titulo}</div>
              <div className="slide-story-texto">{c.texto}</div>
            </div>
          </div>
        ))}
      </div>

      <div className="slide-story-dots">
        {cenas.map((c, i) => (
          <button
            key={c.imagem}
            type="button"
            className={`slide-story-dot${i === atual ? ' ativo' : ''}`}
            aria-label={`Ir para ${c.titulo}`}
            onClick={() => irPara(i)}
          />
        ))}
      </div>
    </div>
  );
}
