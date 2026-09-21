import { motion, useReducedMotion } from 'framer-motion';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { Icone } from '@/components/layout/Icone';
import * as agendaApi from '@/services/agenda';
import type { EventoAgenda, TipoEvento } from '@/services/agenda';
import { AFUNDA, CASCATA, ITEM_LATERAL, MOLA, SOBE } from '@/utils/movimento';

/**
 * Os próximos dias correndo no dashboard.
 *
 * O calendário responde "o que acontece em setembro?". Esta faixa responde a
 * pergunta que se faz de manhã, olhando a tela por três segundos: "o que tem
 * hoje, e o que vem aí?". São duas perguntas diferentes, e é por isso que a
 * faixa existe mesmo havendo a tela de Calendário.
 *
 * Nada é inventado aqui: os dias vêm do mesmo `GET /api/agenda` que alimenta
 * o calendário, com as mesmas permissões decididas no servidor. Dia sem nada
 * marcado aparece vazio — é informação, não buraco.
 *
 * A janela é curta de propósito: três dias para trás (o que ficou para
 * ontem ainda importa) e dez para a frente. Mês inteiro é o Calendário.
 */

const DIAS_ATRAS = 3;
const DIAS_A_FRENTE = 10;

const DIA_SEMANA = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];

/** A mesma cor de cada tipo no calendário — quem viu lá reconhece aqui. */
const COR: Record<TipoEvento, string> = {
  rota: 'azul',
  ocorrencia: 'laranja',
  fechamento: 'verde',
  receita: 'verde',
  despesa: 'vermelho',
  documento: 'vermelho',
};

const iso = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export function FaixaDeDias() {
  const navigate = useNavigate();
  const semMovimento = useReducedMotion();
  const trilho = useRef<HTMLDivElement>(null);
  const hoje = useRef<HTMLButtonElement>(null);

  const [eventos, setEventos] = useState<EventoAgenda[] | null>(null);
  const [falhou, setFalhou] = useState(false);

  const dias = useRef<Date[]>(
    Array.from({ length: DIAS_ATRAS + 1 + DIAS_A_FRENTE }, (_, i) => {
      const d = new Date();
      d.setHours(0, 0, 0, 0);
      d.setDate(d.getDate() - DIAS_ATRAS + i);
      return d;
    })
  ).current;

  const carregar = useCallback(async () => {
    try {
      const r = await agendaApi.agenda(iso(dias[0]), iso(dias[dias.length - 1]));
      setEventos(r.eventos);
    } catch {
      // A faixa é um resumo: se ela falhar, o dashboard continua inteiro.
      setFalhou(true);
      setEventos([]);
    }
  }, [dias]);

  useEffect(() => {
    void carregar();
  }, [carregar]);

  /**
   * Põe o dia de hoje no começo da vista, sem rolar a página junto —
   * `scrollIntoView` arrastaria o dashboard inteiro. Só o trilho se move.
   */
  useEffect(() => {
    if (!eventos || !trilho.current || !hoje.current) return;
    trilho.current.scrollLeft = hoje.current.offsetLeft - trilho.current.offsetLeft - 8;
  }, [eventos]);

  if (falhou && !eventos?.length) return null;

  const porDia = new Map<string, EventoAgenda[]>();
  for (const ev of eventos ?? []) {
    const lista = porDia.get(ev.data);
    if (lista) lista.push(ev);
    else porDia.set(ev.data, [ev]);
  }

  const hojeIso = iso(new Date());
  const temAlgo = (eventos ?? []).length > 0;

  return (
    <section className="faixa-dias" aria-label="Próximos dias">
      <div className="faixa-dias-topo">
        <h3 className="secao-titulo sem-margem">
          <Icone nome="calendar-days" tamanho={17} /> Seus próximos dias
        </h3>
        <button type="button" className="btn ghost sm" onClick={() => navigate('/calendario')}>
          Ver o mês <Icone nome="chevron-right" tamanho={14} />
        </button>
      </div>

      {!temAlgo && eventos !== null && (
        <p className="texto-secundario faixa-dias-vazia">
          Nada marcado nestes dias. Rota, ocorrência e fechamento aparecem aqui assim que forem
          registrados.
        </p>
      )}

      {/* O pai orquestra a cascata; cada dia é um filho de `ITEM_LATERAL`.
          Antes isto era `animation-delay` calculado no `style` — com o framer,
          quem conta o tempo é o `staggerChildren`, e um dia a mais na janela
          não exige mexer em aritmética nenhuma. */}
      <motion.div
        className="faixa-dias-trilho"
        ref={trilho}
        variants={CASCATA}
        initial={semMovimento ? false : 'oculto'}
        animate="visivel"
      >
        {dias.map((d) => {
          const chave = iso(d);
          const doDia = porDia.get(chave) ?? [];
          const ehHoje = chave === hojeIso;
          const passou = chave < hojeIso;

          return (
            <motion.button
              type="button"
              key={chave}
              ref={ehHoje ? hoje : undefined}
              className={
                'dia-cartao' +
                (ehHoje ? ' hoje' : '') +
                (passou ? ' passou' : '') +
                (doDia.length ? ' cheio' : '')
              }
              variants={ITEM_LATERAL}
              whileHover={semMovimento ? undefined : SOBE}
              whileTap={semMovimento ? undefined : AFUNDA}
              transition={MOLA}
              onClick={() => navigate('/calendario')}
              aria-label={`${d.toLocaleDateString('pt-BR')} — ${doDia.length} evento(s)`}
            >
              <span className="dia-cartao-semana">{ehHoje ? 'hoje' : DIA_SEMANA[d.getDay()]}</span>
              <span className="dia-cartao-num">{d.getDate()}</span>

              <span className="dia-cartao-eventos">
                {doDia.slice(0, 2).map((ev) => (
                  <span key={`${ev.tipo}-${ev.id}`} className={`dia-chip ${COR[ev.tipo]}`}>
                    {ev.titulo}
                  </span>
                ))}
                {doDia.length > 2 && <span className="dia-mais">+{doDia.length - 2}</span>}
              </span>
            </motion.button>
          );
        })}
      </motion.div>
    </section>
  );
}
