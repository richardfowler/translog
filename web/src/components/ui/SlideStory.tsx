import { useCallback, useEffect, useRef, useState } from 'react';

import { Icone } from '@/components/layout/Icone';

/**
 * Carrossel de imagem com texto por cima, usado nos Treinamentos e no Sobre a
 * Empresa. Avança sozinho a cada 5s.
 *
 * O original guardava o `setInterval` numa propriedade pendurada no próprio
 * elemento (`container._slideStoryInterval`) e limpava na chamada seguinte;
 * aqui o timer morre com o componente, que é o que aquele malabarismo tentava
 * garantir.
 *
 * ── O que mudou nesta versão ──────────────────────────────────────────
 * Antes só dava para trocar de cena clicando num ponto de 8px. Agora:
 *
 * - setas para anterior e próxima, com teclado (←/→, Home/End);
 * - arrastar com o dedo, que é como se navega carrossel no celular;
 * - a barra de tempo mostra quanto falta para virar, em vez de a troca
 *   acontecer de surpresa;
 * - pausa no hover E no foco de teclado — quem está lendo pelo teclado
 *   tinha a cena trocando embaixo dele;
 * - contador "2 / 5", porque cinco pontinhos não dizem em qual você está
 *   sem contar de novo;
 * - `aria-live` para o leitor de tela anunciar a cena que entrou.
 *
 * O botão de pausa é explícito: `prefers-reduced-motion` desliga o avanço
 * automático, mas quem quer ler com calma sem mexer no sistema operacional
 * precisa de um jeito de parar.
 */

export interface CenaSlide {
  imagem: string;
  numero?: string;
  titulo: string;
  texto: string;
}

const INTERVALO = 5000;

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
  const total = cenas.length;
  const [atual, setAtual] = useState(0);
  const [pausadoPeloPonteiro, setPausadoPeloPonteiro] = useState(false);
  const [pausadoPeloBotao, setPausadoPeloBotao] = useState(false);
  const [progresso, setProgresso] = useState(0);

  const menosMovimento =
    typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

  const parado = pausadoPeloPonteiro || pausadoPeloBotao || menosMovimento || total < 2;

  const irPara = useCallback(
    (i: number) => {
      setAtual(((i % total) + total) % total);
      setProgresso(0);
    },
    [total]
  );

  const anterior = useCallback(() => irPara(atual - 1), [atual, irPara]);
  const proxima = useCallback(() => irPara(atual + 1), [atual, irPara]);

  /**
   * Um `requestAnimationFrame` no lugar do `setInterval`: além de trocar a
   * cena, ele alimenta a barra de tempo. Com dois timers separados a barra e
   * a troca saíam de sincronia depois de algumas voltas.
   */
  const quadro = useRef(0);
  useEffect(() => {
    if (parado) return;
    let inicio = performance.now();
    const passo = (agora: number) => {
      const decorrido = agora - inicio;
      if (decorrido >= INTERVALO) {
        inicio = agora;
        setAtual((i) => (i + 1) % total);
        setProgresso(0);
      } else {
        setProgresso(decorrido / INTERVALO);
      }
      quadro.current = requestAnimationFrame(passo);
    };
    quadro.current = requestAnimationFrame(passo);
    return () => cancelAnimationFrame(quadro.current);
  }, [parado, total, atual]);

  // ── Arrastar com o dedo ────────────────────────────────────────────────
  const toqueX = useRef<number | null>(null);
  const aoTocar = (e: React.TouchEvent) => {
    toqueX.current = e.touches[0].clientX;
  };
  const aoSoltar = (e: React.TouchEvent) => {
    if (toqueX.current === null) return;
    const dx = e.changedTouches[0].clientX - toqueX.current;
    toqueX.current = null;
    // 44px é o mínimo para não confundir com um toque tremido.
    if (Math.abs(dx) > 44) (dx < 0 ? proxima : anterior)();
  };

  function aoTeclar(e: React.KeyboardEvent) {
    if (e.key === 'ArrowLeft') { e.preventDefault(); anterior(); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); proxima(); }
    else if (e.key === 'Home') { e.preventDefault(); irPara(0); }
    else if (e.key === 'End') { e.preventDefault(); irPara(total - 1); }
  }

  if (!total) return null;

  const cena = cenas[atual];

  return (
    <div
      className="slide-story"
      id={id}
      onMouseEnter={() => setPausadoPeloPonteiro(true)}
      onMouseLeave={() => setPausadoPeloPonteiro(false)}
      onFocusCapture={() => setPausadoPeloPonteiro(true)}
      onBlurCapture={(e) => {
        // Só volta a andar quando o foco sai do carrossel inteiro.
        if (!e.currentTarget.contains(e.relatedTarget as Node)) setPausadoPeloPonteiro(false);
      }}
    >
      <div
        className={`slide-story-pin${modo === 'slide' ? ' modo-slide' : ''}`}
        role="region"
        aria-roledescription="carrossel"
        aria-label={`${total} cenas`}
        tabIndex={0}
        onKeyDown={aoTeclar}
        onTouchStart={aoTocar}
        onTouchEnd={aoSoltar}
      >
        {cenas.map((c, i) => (
          <div
            key={c.imagem}
            className={`slide-story-cena${i === atual ? ' ativa' : ''}`}
            aria-hidden={i !== atual}
          >
            {/* O material não tem uma proporção só: os slides de EPIs, Pátio,
                PNR e Extravios são 16:9, mas os de Início e Brasília são
                1053×745 (1,41:1). Numa caixa de proporção fixa isso deixava
                112px de barra vazia de cada lado. Em vez de barra, a mesma
                imagem borrada preenche o fundo — é o que o player de vídeo faz
                com filme fora do formato da tela. */}
            <div
              className="slide-story-fundo"
              style={{ backgroundImage: `url("${c.imagem}")` }}
              aria-hidden="true"
            />
            {/* `loading="lazy"` menos na primeira: as outras só pesam quando
                a pessoa chega nelas, e são cinco a seis imagens grandes. */}
            <img
              src={c.imagem}
              alt={c.titulo}
              loading={Math.abs(i - atual) <= 1 ? 'eager' : 'lazy'}
              decoding="async"
            />
            <div className="slide-story-overlay">
              {c.numero && <div className="slide-story-num">{c.numero}</div>}
              <div className="slide-story-titulo">{c.titulo}</div>
              <div className="slide-story-texto">{c.texto}</div>
            </div>
          </div>
        ))}

        {total > 1 && (
          <>
            <button
              type="button"
              className="slide-seta anterior"
              onClick={anterior}
              aria-label="Cena anterior"
            >
              <Icone nome="chevron-left" tamanho={20} />
            </button>
            <button
              type="button"
              className="slide-seta proxima"
              onClick={proxima}
              aria-label="Próxima cena"
            >
              <Icone nome="chevron-right" tamanho={20} />
            </button>

            <div className="slide-tempo" aria-hidden="true">
              <div
                className="slide-tempo-preenchido"
                style={{ transform: `scaleX(${parado ? 0 : progresso})` }}
              />
            </div>
          </>
        )}

        {/* Anuncia a troca para quem usa leitor de tela, sem repetir o texto
            inteiro da cena a cada 5 segundos. */}
        <p className="apenas-leitor" aria-live="polite">
          Cena {atual + 1} de {total}: {cena.titulo}
        </p>
      </div>

      {total > 1 && (
        <div className="slide-story-controles">
          <button
            type="button"
            className="slide-pausa"
            onClick={() => setPausadoPeloBotao((v) => !v)}
            aria-label={pausadoPeloBotao ? 'Retomar a passagem automática' : 'Pausar a passagem automática'}
          >
            <Icone nome={pausadoPeloBotao ? 'play' : 'pause'} tamanho={14} />
            {pausadoPeloBotao ? 'Retomar' : 'Pausar'}
          </button>

          <div className="slide-story-dots" role="tablist" aria-label="Escolher cena">
            {cenas.map((c, i) => (
              <button
                key={c.imagem}
                type="button"
                role="tab"
                aria-selected={i === atual}
                className={`slide-story-dot${i === atual ? ' ativo' : ''}`}
                aria-label={`Ir para ${c.titulo}`}
                onClick={() => irPara(i)}
              />
            ))}
          </div>

          <span className="slide-contador">
            {atual + 1} / {total}
          </span>
        </div>
      )}
    </div>
  );
}
