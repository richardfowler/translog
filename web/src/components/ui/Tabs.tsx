import type { ReactNode } from 'react';

/**
 * As abas de filtro que aparecem em quase toda tela de lista.
 *
 * No HTML antigo cada aba era um `<button class="tab" onclick="tabX(this,'v')">`
 * e a função de cada tela repetia o mesmo par de linhas para trocar a classe
 * `.ativo` entre os irmãos. Aqui a aba ativa vem do valor, e o `.ativo` sai de
 * graça — mesmo CSS, sem a manipulação manual de classe.
 */

export interface Aba<T extends string> {
  valor: T;
  rotulo: ReactNode;
  /** O `<span class="tab-cont">` com o número, quando a aba mostra contagem. */
  contador?: number;
  /** Abas que só aparecem quando há o que mostrar (ex: "Sem operação"). */
  oculta?: boolean;
}

interface TabsProps<T extends string> {
  abas: Aba<T>[];
  valor: T;
  aoTrocar: (valor: T) => void;
  id?: string;
}

export function Tabs<T extends string>({ abas, valor, aoTrocar, id }: TabsProps<T>) {
  return (
    <div className="tabs" id={id}>
      {abas
        .filter((a) => !a.oculta)
        .map((a) => (
          <button
            key={a.valor}
            type="button"
            className={`tab${a.valor === valor ? ' ativo' : ''}`}
            onClick={() => aoTrocar(a.valor)}
            aria-pressed={a.valor === valor}
          >
            {a.rotulo}
            {a.contador !== undefined && <span className="tab-cont">{a.contador}</span>}
          </button>
        ))}
    </div>
  );
}
