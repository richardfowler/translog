import { useMemo, useState } from 'react';

import { Icone } from '@/components/layout/Icone';

/**
 * Calendário de PERÍODO: a pessoa clica no primeiro dia e no último.
 *
 * Existe porque escolher "de tal dia a tal dia" numa lista de meses não é a
 * mesma coisa que escolher no calendário — a quinzena que o motorista quer
 * tem começo e fim que ele enxerga, não um nome.
 *
 * Como se comporta, e por quê:
 *
 * - O primeiro clique marca o começo e limpa o fim. O segundo fecha o
 *   período. Clicar antes do começo não dá erro: vira o novo começo, porque
 *   quem clica para trás está corrigindo, não errando.
 * - Passar o mouse depois do primeiro clique já pinta o intervalo. Sem isso
 *   a pessoa escolhe no escuro e só descobre o que pegou depois de fechar.
 * - Dia fora do permitido não é clicável, e o mês não avança além do teto:
 *   pedir espelho de um período que ainda não aconteceu é engano garantido.
 */

const DIAS_SEMANA = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
const MESES = [
  'janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho',
  'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro',
];

const iso = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/** "2026-08-15" → Date local. Nada de `new Date('2026-08-15')`, que é UTC e
 *  volta um dia antes no Brasil. */
function deIso(s: string): Date {
  const [a, m, d] = s.split('-').map(Number);
  return new Date(a, m - 1, d);
}

/** As seis semanas desenhadas, do domingo anterior ao dia 1º. */
function diasDaGrade(mes: Date): Date[] {
  const primeiro = new Date(mes.getFullYear(), mes.getMonth(), 1);
  const inicio = new Date(primeiro);
  inicio.setDate(1 - primeiro.getDay());
  return Array.from({ length: 42 }, (_, i) => {
    const d = new Date(inicio);
    d.setDate(inicio.getDate() + i);
    return d;
  });
}

export interface CalendarioPeriodoProps {
  /** Primeiro dia escolhido, em "AAAA-MM-DD". */
  de: string | null;
  /** Último dia escolhido. */
  ate: string | null;
  aoEscolher: (de: string | null, ate: string | null) => void;
  /** Primeiro dia que pode ser clicado. */
  minimo?: string;
  /** Último dia que pode ser clicado. Padrão: hoje. */
  maximo?: string;
}

export function CalendarioPeriodo({ de, ate, aoEscolher, minimo, maximo }: CalendarioPeriodoProps) {
  const teto = maximo ?? iso(new Date());
  const piso = minimo ?? '2020-01-01';

  const [mes, setMes] = useState(() => {
    const base = de ? deIso(de) : deIso(teto);
    return new Date(base.getFullYear(), base.getMonth(), 1);
  });
  /** O dia sob o mouse, para pintar o intervalo antes do segundo clique. */
  const [espiando, setEspiando] = useState<string | null>(null);

  const grade = useMemo(() => diasDaGrade(mes), [mes]);

  // Enquanto só há o começo, o fim provisório é o dia sob o mouse.
  const fimVisivel = ate ?? (de && espiando && espiando >= de ? espiando : null);

  function clicar(dia: string) {
    if (!de || ate) return aoEscolher(dia, null);   // começa (ou recomeça)
    if (dia < de) return aoEscolher(dia, null);     // clicou para trás: novo começo
    aoEscolher(de, dia);                            // fecha o período
  }

  const podeVoltar = iso(new Date(mes.getFullYear(), mes.getMonth(), 1)) > piso;
  const podeAvancar = iso(new Date(mes.getFullYear(), mes.getMonth() + 1, 1)) <= teto;

  return (
    <div className="cal-periodo">
      <div className="cal-periodo-topo">
        <button
          type="button"
          className="btn ghost sm"
          onClick={() => setMes(new Date(mes.getFullYear(), mes.getMonth() - 1, 1))}
          disabled={!podeVoltar}
          aria-label="Mês anterior"
        >
          <Icone nome="chevron-left" tamanho={15} />
        </button>
        <strong>
          {MESES[mes.getMonth()]} <span>{mes.getFullYear()}</span>
        </strong>
        <button
          type="button"
          className="btn ghost sm"
          onClick={() => setMes(new Date(mes.getFullYear(), mes.getMonth() + 1, 1))}
          disabled={!podeAvancar}
          aria-label="Próximo mês"
        >
          <Icone nome="chevron-right" tamanho={15} />
        </button>
      </div>

      <div className="cal-periodo-grade" onMouseLeave={() => setEspiando(null)}>
        {DIAS_SEMANA.map((d) => (
          <div key={d} className="cal-periodo-cab" aria-hidden="true">
            {d}
          </div>
        ))}

        {grade.map((data) => {
          const dia = iso(data);
          const foraDoMes = data.getMonth() !== mes.getMonth();
          const bloqueado = dia < piso || dia > teto;
          const ehComeco = de === dia;
          const ehFim = fimVisivel === dia;
          const dentro = !!de && !!fimVisivel && dia > de && dia < fimVisivel;

          return (
            <button
              type="button"
              key={dia}
              className={
                'cal-periodo-dia' +
                (foraDoMes ? ' fora' : '') +
                (bloqueado ? ' bloqueado' : '') +
                (ehComeco ? ' comeco' : '') +
                (ehFim ? ' fim' : '') +
                (dentro ? ' dentro' : '')
              }
              disabled={bloqueado}
              onClick={() => clicar(dia)}
              onMouseEnter={() => setEspiando(dia)}
              aria-label={data.toLocaleDateString('pt-BR')}
              aria-pressed={ehComeco || ehFim || dentro}
            >
              {data.getDate()}
            </button>
          );
        })}
      </div>
    </div>
  );
}
