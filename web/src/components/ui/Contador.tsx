import { useEffect, useRef, useState } from 'react';

/**
 * Número que conta de zero até o valor quando entra na tela.
 *
 * Os quatro selos do Sobre a Empresa — 46 anos, TOP 3, 14 regiões, 2 operações
 * — eram texto parado. São os números que resumem a empresa e passavam
 * despercebidos no meio de uma página de 3.000px.
 *
 * O valor NÃO é inventado nem calculado aqui: chega pronto de quem chama, que
 * é onde ele está escrito. A animação só muda como ele aparece.
 *
 * Sem `IntersectionObserver` (ou com movimento reduzido pedido no sistema) o
 * número aparece direto no valor final — nunca em zero, que seria dado errado
 * na tela.
 *
 * A primeira versão zerava o estado assim que o efeito rodava e só voltava a
 * subir quando o elemento entrava na tela. A auditoria pegou os quatro selos
 * marcando "0" e "TOP 0" — o selo está abaixo da dobra, então o número ficava
 * ERRADO na tela por todo o tempo até alguém rolar, e ficaria para sempre se o
 * `requestAnimationFrame` fosse engasgado (aba em segundo plano, por
 * exemplo). Agora o zero só existe DENTRO da animação, depois que ela
 * realmente começou.
 */
export function Contador({
  alvo,
  prefixo = '',
  duracao = 1100,
}: {
  alvo: number;
  /** Texto fixo antes do número, como o "TOP " de "TOP 3". */
  prefixo?: string;
  duracao?: number;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const [valor, setValor] = useState(alvo);

  useEffect(() => {
    const el = ref.current;
    const semMovimento =
      typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!el || semMovimento || typeof IntersectionObserver !== 'function') return;

    let quadro = 0;
    let rede: ReturnType<typeof setTimeout> | undefined;

    const observador = new IntersectionObserver(
      (entradas) => {
        if (!entradas[0].isIntersecting) return;
        observador.disconnect();
        // Zera aqui, e não antes: enquanto a animação não começa, o que está
        // escrito na tela é o número de verdade.
        setValor(0);
        const inicio = performance.now();
        const passo = (agora: number) => {
          const t = Math.min(1, (agora - inicio) / duracao);
          // Desacelera no fim: o número "assenta" no valor em vez de parar
          // de repente. É a mesma curva de saída do resto do sistema.
          const suave = 1 - Math.pow(1 - t, 3);
          setValor(Math.round(alvo * suave));
          if (t < 1) quadro = requestAnimationFrame(passo);
        };
        quadro = requestAnimationFrame(passo);

        // Rede de segurança. `requestAnimationFrame` para de ser chamado
        // quando a aba vai para segundo plano — e, se isso acontecer no meio
        // da contagem, o número CONGELA num valor intermediário. Um selo
        // dizendo "1 ano de história" em vez de 46 é pior do que não animar.
        // Passado o tempo da animação com folga, o valor certo é imposto.
        rede = setTimeout(() => {
          cancelAnimationFrame(quadro);
          setValor(alvo);
        }, duracao + 400);
      },
      { threshold: 0.4 }
    );

    observador.observe(el);
    return () => {
      observador.disconnect();
      cancelAnimationFrame(quadro);
      clearTimeout(rede);
    };
  }, [alvo, duracao]);

  return (
    <span ref={ref} className="contador">
      {prefixo}
      {valor}
    </span>
  );
}
