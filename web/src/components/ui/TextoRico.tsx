import { Fragment, type ReactNode } from 'react';

/**
 * Desenha os textos que vieram do app.js com a marcação que eles usam —
 * `<strong>` e `<br>`, nada além disso.
 *
 * No Vanilla esses textos iam para o `innerHTML`. Aqui eles viram elementos de
 * verdade: o texto continua idêntico, sem precisar injetar HTML na página.
 * Marcação que não seja essas duas aparece como texto, que é o comportamento
 * seguro quando alguém editar o conteúdo mais tarde.
 */
export function TextoRico({ texto }: { texto: string }) {
  return <>{montar(texto)}</>;
}

function montar(texto: string): ReactNode[] {
  const saida: ReactNode[] = [];
  // <br>, <br/> e <br /> quebram linha; <strong>…</strong> destaca.
  const partes = texto.split(/(<br\s*\/?>|<strong>[\s\S]*?<\/strong>)/i);

  partes.forEach((parte, i) => {
    if (!parte) return;
    if (/^<br\s*\/?>$/i.test(parte)) {
      saida.push(<br key={i} />);
      return;
    }
    const forte = parte.match(/^<strong>([\s\S]*?)<\/strong>$/i);
    if (forte) {
      saida.push(<strong key={i}>{forte[1]}</strong>);
      return;
    }
    saida.push(<Fragment key={i}>{parte}</Fragment>);
  });

  return saida;
}
