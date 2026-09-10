import type { ReactNode } from 'react';

import { Icone } from '@/components/layout/Icone';

/**
 * Os três estados que quase toda lista do TransLog tem. No app.js eram as
 * funções `loading()` e `vazio(icone, mensagem)` devolvendo string de HTML;
 * aqui são componentes, com as mesmas classes e os mesmos textos.
 */

export function Carregando() {
  return (
    <div className="loading">
      <div className="loading-spin" />
      Carregando…
    </div>
  );
}

/**
 * Esqueleto de carga: a forma do que está chegando, no lugar de um disco
 * girando no vazio. A espera passa a ter tamanho, e a tela não salta quando
 * o dado chega — o bloco cinza já ocupava a altura certa.
 *
 * É `aria-hidden` porque não há o que ler num retângulo. Quem usa leitor de
 * tela precisa que o contêiner marque `aria-busy` enquanto carrega; o
 * esqueleto sozinho não comunica nada.
 */
export function Esqueleto({
  variante = 'linha',
}: {
  variante?: 'linha' | 'valor' | 'texto' | 'apoio';
}) {
  return <div className={`esqueleto esqueleto-${variante}`} aria-hidden="true" />;
}

/**
 * O estado vazio de uma lista.
 *
 * `icone` aceita duas coisas, e a distinção é proposital: um nome do
 * registro do Lucide (`"users"`, `"truck"`) desenha o ícone de traço, que é
 * o que o sistema usa hoje; qualquer outra string continua sendo impressa
 * como está, para as telas que ainda passam emoji não quebrarem enquanto vão
 * sendo migradas uma a uma.
 */
export function Vazio({ icone, children }: { icone: string; children: ReactNode }) {
  const ehNomeDeIcone = /^[a-z][a-z0-9-]*$/.test(icone);
  return (
    <div className="vazio">
      <div className="vazio-ic" aria-hidden="true">
        {ehNomeDeIcone ? <Icone nome={icone} tamanho={30} /> : icone}
      </div>
      <p>{children}</p>
    </div>
  );
}

/** `.tag` e suas variantes de cor do CSS original. */
export type CorTag = 'lima' | 'verm' | 'lar' | 'op-last' | 'op-first';

export function Tag({ cor, children }: { cor?: CorTag; children: ReactNode }) {
  return <span className={cor ? `tag ${cor}` : 'tag'}>{children}</span>;
}

/** `.badge` — o selo de status no canto do card. */
export function Badge({ status, children }: { status: string; children: ReactNode }) {
  return <span className={`badge ${status}`}>{children}</span>;
}
