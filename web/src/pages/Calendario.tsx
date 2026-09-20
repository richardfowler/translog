import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { Icone } from '@/components/layout/Icone';
import { Carregando, Vazio } from '@/components/ui/Estado';
import { useAuth } from '@/contexts/AuthContext';
import * as agendaApi from '@/services/agenda';
import type { EventoAgenda, TipoEvento } from '@/services/agenda';
import { fData } from '@/utils/formato';
import { moeda } from '@/utils/mascaras';

/**
 * Calendário dos acontecimentos.
 *
 * Um mês por vez, com o que o sistema já sabe: rota marcada, ocorrência
 * aberta, fechamento fechando, lançamento com data e documento vencendo.
 * Nada é criado aqui — este calendário LÊ o sistema. Por isso não há botão
 * de "novo evento": um compromisso que o sistema não guardasse em lugar
 * nenhum seria um post-it dentro do software.
 *
 * Quem vê o quê é decidido no servidor (GET /api/agenda). O motorista recebe
 * só a agenda dele; do escritório, cada tipo depende da permissão que já
 * protege a tela de origem.
 */

const DIAS_SEMANA = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];

const MESES = [
  'janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho',
  'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro',
];

/** Ícone, cor e destino de cada tipo. O destino é a tela que já existe. */
const TIPOS: Record<TipoEvento, { icone: string; cor: string; rotulo: string; caminho: string }> = {
  rota:       { icone: 'waypoints',    cor: 'azul',    rotulo: 'Rotas',        caminho: '/rotas' },
  ocorrencia: { icone: 'alert-triangle', cor: 'laranja', rotulo: 'Ocorrências', caminho: '/ocorrencias' },
  fechamento: { icone: 'receipt',      cor: 'verde',   rotulo: 'Fechamentos',  caminho: '/financeiro' },
  receita:    { icone: 'trending-up',  cor: 'verde',   rotulo: 'Recebimentos', caminho: '/financeiro' },
  despesa:    { icone: 'banknote',     cor: 'vermelho', rotulo: 'Pagamentos',  caminho: '/financeiro' },
  documento:  { icone: 'id-card',      cor: 'vermelho', rotulo: 'Vencimentos', caminho: '/motoristas' },
};

/** Destino do motorista, quando difere do escritório. */
const CAMINHO_MOTORISTA: Partial<Record<TipoEvento, string>> = {
  rota: '/minha-operacao',
  fechamento: '/faturamento',
  documento: '/configuracoes',
};

const iso = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/** As 6 semanas desenhadas: do domingo anterior ao dia 1 ao sábado seguinte ao fim. */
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

export function Calendario() {
  const navigate = useNavigate();
  const { ehMotorista } = useAuth();

  const [mes, setMes] = useState(() => {
    const h = new Date();
    return new Date(h.getFullYear(), h.getMonth(), 1);
  });
  const [eventos, setEventos] = useState<EventoAgenda[] | null>(null);
  const [erro, setErro] = useState('');
  const [diaAberto, setDiaAberto] = useState<string | null>(null);

  const grade = useMemo(() => diasDaGrade(mes), [mes]);
  const de = iso(grade[0]);
  const ate = iso(grade[grade.length - 1]);

  const carregar = useCallback(async () => {
    setEventos(null);
    setErro('');
    try {
      const r = await agendaApi.agenda(de, ate);
      setEventos(r.eventos);
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não consegui carregar o calendário.');
      setEventos([]);
    }
  }, [de, ate]);

  useEffect(() => {
    void carregar();
  }, [carregar]);

  /** Eventos agrupados por dia — a grade lê daqui, sem varrer a lista 42 vezes. */
  const porDia = useMemo(() => {
    const mapa = new Map<string, EventoAgenda[]>();
    for (const ev of eventos ?? []) {
      const lista = mapa.get(ev.data);
      if (lista) lista.push(ev);
      else mapa.set(ev.data, [ev]);
    }
    return mapa;
  }, [eventos]);

  const hoje = iso(new Date());
  const doDia = diaAberto ? (porDia.get(diaAberto) ?? []) : [];

  function abrirEvento(ev: EventoAgenda) {
    const destino = (ehMotorista && CAMINHO_MOTORISTA[ev.tipo]) || TIPOS[ev.tipo].caminho;
    navigate(destino);
  }

  function mudarMes(passo: number) {
    setDiaAberto(null);
    setMes((m) => new Date(m.getFullYear(), m.getMonth() + passo, 1));
  }

  return (
    <section className="sec ativa">
      <div className="sec-header">
        <h2 className="titulo">
          <Icone nome="calendar-days" /> Calendário
        </h2>
        <div className="linha-botoes">
          <button type="button" className="btn ghost sm" onClick={() => mudarMes(-1)} aria-label="Mês anterior">
            <Icone nome="chevron-left" tamanho={16} />
          </button>
          <button
            type="button"
            className="btn ghost sm"
            onClick={() => {
              const h = new Date();
              setDiaAberto(null);
              setMes(new Date(h.getFullYear(), h.getMonth(), 1));
            }}
          >
            Hoje
          </button>
          <button type="button" className="btn ghost sm" onClick={() => mudarMes(1)} aria-label="Próximo mês">
            <Icone nome="chevron-right" tamanho={16} />
          </button>
        </div>
      </div>

      <p className="texto-secundario margem-baixo-media">
        O que já está marcado no sistema, dia a dia:{' '}
        {ehMotorista
          ? 'suas rotas, ocorrências, fechamentos e vencimentos de documento.'
          : 'rotas, ocorrências, fechamentos, lançamentos e vencimentos de documento.'}{' '}
        Clique num dia para ver o que acontece nele.
      </p>

      <div className="cal-mes">
        <h3 className="cal-mes-nome">
          {MESES[mes.getMonth()]} <span>{mes.getFullYear()}</span>
        </h3>
        <Legenda />
      </div>

      {erro ? (
        <div className="alerta erro">{erro}</div>
      ) : eventos === null ? (
        <Carregando />
      ) : (
        <>
          <div className="cal-grade" role="grid" aria-label="Calendário do mês">
            {DIAS_SEMANA.map((d) => (
              <div key={d} className="cal-cabecalho" aria-hidden="true">
                {d}
              </div>
            ))}

            {grade.map((dia) => {
              const chave = iso(dia);
              const doMes = dia.getMonth() === mes.getMonth();
              const lista = porDia.get(chave) ?? [];
              return (
                <button
                  type="button"
                  key={chave}
                  className={
                    'cal-dia' +
                    (doMes ? '' : ' fora') +
                    (chave === hoje ? ' hoje' : '') +
                    (chave === diaAberto ? ' aberto' : '') +
                    (lista.length ? ' com-evento' : '')
                  }
                  onClick={() => setDiaAberto(chave === diaAberto ? null : chave)}
                  aria-label={`${fData(chave)} — ${lista.length} evento(s)`}
                  aria-pressed={chave === diaAberto}
                >
                  <span className="cal-dia-num">{dia.getDate()}</span>
                  <span className="cal-dia-marcas">
                    {lista.slice(0, 4).map((ev) => (
                      <span
                        key={`${ev.tipo}-${ev.id}`}
                        className={`cal-ponto ${TIPOS[ev.tipo].cor}`}
                        title={ev.titulo}
                      />
                    ))}
                    {lista.length > 4 && <span className="cal-mais">+{lista.length - 4}</span>}
                  </span>
                </button>
              );
            })}
          </div>

          {diaAberto && (
            <div className="bloco cal-detalhe">
              <div className="bloco-titulo-linha">
                <div className="bloco-titulo">{fData(diaAberto)}</div>
                <button type="button" className="btn ghost sm" onClick={() => setDiaAberto(null)}>
                  Fechar
                </button>
              </div>

              {doDia.length === 0 ? (
                <p className="texto-secundario">Nada marcado neste dia.</p>
              ) : (
                <ul className="cal-lista">
                  {doDia.map((ev) => (
                    <li key={`${ev.tipo}-${ev.id}`}>
                      <button type="button" className="cal-evento" onClick={() => abrirEvento(ev)}>
                        <span className={`cal-evento-ic ${TIPOS[ev.tipo].cor}`}>
                          <Icone nome={TIPOS[ev.tipo].icone} tamanho={16} />
                        </span>
                        <span className="cal-evento-txt">
                          <span className="cal-evento-titulo">{ev.titulo}</span>
                          <span className="cal-evento-sub">
                            {[ev.detalhe, ev.status, ev.valor != null ? moeda(ev.valor) : null]
                              .filter(Boolean)
                              .join(' · ')}
                          </span>
                        </span>
                        <Icone nome="chevron-right" tamanho={15} />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {eventos.length === 0 && (
            <Vazio icone="calendar-days">
              Nada marcado neste mês.
              <br />
              Rotas, ocorrências e fechamentos aparecem aqui assim que forem registrados.
            </Vazio>
          )}
        </>
      )}
    </section>
  );
}

/** A legenda só mostra os tipos que o perfil realmente recebe. */
function Legenda() {
  const { ehMotorista, pode } = useAuth();
  const visiveis = (Object.keys(TIPOS) as TipoEvento[]).filter((t) => {
    if (ehMotorista) return t !== 'receita' && t !== 'despesa';
    if (t === 'receita' || t === 'despesa') return pode('financeiro');
    if (t === 'fechamento') return pode('fechamentos');
    if (t === 'rota') return pode('rotas');
    if (t === 'ocorrencia') return pode('ocorrencias');
    return pode('motoristas');
  });

  return (
    <ul className="cal-legenda">
      {visiveis.map((t) => (
        <li key={t}>
          <span className={`cal-ponto ${TIPOS[t].cor}`} /> {TIPOS[t].rotulo}
        </li>
      ))}
    </ul>
  );
}
