import { Icone } from '@/components/layout/Icone';

/**
 * Um atalho da grade "Ações rápidas".
 *
 * As cores do chip são as mesmas classes `.nc-*` que o sistema já usava nos
 * cards de atalho do Vanilla — o vocabulário de cor não muda, só a forma.
 */
export function AcaoRapida({
  icone,
  cor,
  titulo,
  sub,
  aoClicar,
}: {
  icone: string;
  cor: string;
  titulo: string;
  sub: string;
  aoClicar: () => void;
}) {
  return (
    <button type="button" className="acao" onClick={aoClicar}>
      <span className={`acao-ic ${cor}`} aria-hidden="true">
        <Icone nome={icone} tamanho={19} />
      </span>
      <span className="acao-txt">
        <span className="acao-titulo">{titulo}</span>
        <span className="acao-sub">{sub}</span>
      </span>
      <span className="acao-seta" aria-hidden="true">
        <Icone nome="chevron-right" tamanho={17} />
      </span>
    </button>
  );
}
