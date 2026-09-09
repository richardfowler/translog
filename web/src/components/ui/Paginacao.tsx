/**
 * Paginação. Porte do `renderPag(containerId, atual, total, fn)` do app.js,
 * com o mesmo desenho: no máximo 8 botões numerados e, quando há mais páginas
 * que isso, um atalho para a última.
 */
export interface PaginacaoProps {
  atual: number;
  totalPaginas: number;
  aoTrocar: (pagina: number) => void;
}

const MAX_BOTOES = 8;

export function Paginacao({ atual, totalPaginas, aoTrocar }: PaginacaoProps) {
  if (totalPaginas <= 1) return null;

  const numeros = Array.from({ length: Math.min(totalPaginas, MAX_BOTOES) }, (_, i) => i + 1);

  return (
    <div className="pag">
      {numeros.map((n) => (
        <button
          key={n}
          type="button"
          className={n === atual ? 'ativo' : ''}
          onClick={() => aoTrocar(n)}
          aria-current={n === atual ? 'page' : undefined}
        >
          {n}
        </button>
      ))}
      {totalPaginas > MAX_BOTOES && (
        <button type="button" onClick={() => aoTrocar(totalPaginas)}>
          {totalPaginas} →
        </button>
      )}
    </div>
  );
}
