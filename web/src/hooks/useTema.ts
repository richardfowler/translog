import { useCallback, useEffect, useState } from 'react';

/**
 * Tema claro/escuro.
 *
 * Três estados, não dois. "sistema" é o padrão e segue o
 * `prefers-color-scheme` do aparelho; "claro" e "escuro" são escolhas
 * explícitas de quem usa e vencem o sistema. Quem nunca tocou no botão
 * continua vendo o que o celular dele já decidiu.
 *
 * Por que isso importa aqui e não é preciosismo: o motorista confere valor de
 * fechamento no pátio, no sol. Tela escura sob luz forte perde contraste
 * efetivo — o reflexo se soma ao fundo e come a diferença entre letra e
 * papel. Por isso o escuro entra como opção e não como imposição, e por isso
 * o padrão respeita o que a pessoa já escolheu no aparelho.
 *
 * A escolha vai para o localStorage na mesma família de chaves do resto do
 * sistema (`tl_`), e o acesso é protegido porque em janela anônima e em
 * alguns WebViews o próprio localStorage lança.
 */

export type Tema = 'claro' | 'escuro' | 'sistema';

const CHAVE = 'tl_tema';

function lerPreferencia(): Tema {
  try {
    const v = localStorage.getItem(CHAVE);
    if (v === 'claro' || v === 'escuro' || v === 'sistema') return v;
  } catch {
    /* localStorage indisponível — cai no padrão */
  }
  return 'sistema';
}

const prefereEscuroNoSistema = (): boolean =>
  typeof matchMedia === 'function' && matchMedia('(prefers-color-scheme: dark)').matches;

/** O que efetivamente vai para o `data-theme` do documento. */
export const resolver = (t: Tema): 'claro' | 'escuro' =>
  t === 'sistema' ? (prefereEscuroNoSistema() ? 'escuro' : 'claro') : t;

function aplicarNoDocumento(efetivo: 'claro' | 'escuro'): void {
  const raiz = document.documentElement;
  raiz.setAttribute('data-theme', efetivo === 'escuro' ? 'dark' : 'light');
  // `color-scheme` é o que faz a barra de rolagem, os campos nativos e o
  // teclado do celular virem escuros também. Sem isto o app fica escuro e o
  // cromo do navegador continua branco.
  raiz.style.colorScheme = efetivo === 'escuro' ? 'dark' : 'light';
}

export function useTema() {
  const [tema, setTemaEstado] = useState<Tema>(lerPreferencia);
  const [efetivo, setEfetivo] = useState<'claro' | 'escuro'>(() => resolver(lerPreferencia()));

  useEffect(() => {
    const alvo = resolver(tema);
    setEfetivo(alvo);
    aplicarNoDocumento(alvo);
  }, [tema]);

  // Enquanto a preferência for "sistema", o app acompanha o aparelho mudando
  // de tema no meio da sessão (o modo escuro automático ao anoitecer, por
  // exemplo). Se a pessoa escolheu explicitamente, o sistema não manda mais.
  useEffect(() => {
    if (tema !== 'sistema' || typeof matchMedia !== 'function') return;
    const mq = matchMedia('(prefers-color-scheme: dark)');
    const aoMudar = () => {
      const alvo = prefereEscuroNoSistema() ? 'escuro' : 'claro';
      setEfetivo(alvo);
      aplicarNoDocumento(alvo);
    };
    mq.addEventListener('change', aoMudar);
    return () => mq.removeEventListener('change', aoMudar);
  }, [tema]);

  const definir = useCallback((t: Tema) => {
    setTemaEstado(t);
    try {
      localStorage.setItem(CHAVE, t);
    } catch {
      /* sem persistência; vale para esta sessão */
    }
  }, []);

  /** Alterna entre claro e escuro a partir do que está na tela agora. */
  const alternar = useCallback(() => {
    definir(resolver(tema) === 'escuro' ? 'claro' : 'escuro');
  }, [definir, tema]);

  return { tema, efetivo, definir, alternar };
}
