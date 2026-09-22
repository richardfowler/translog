import { useState, type ReactNode } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';

import { Icone } from '@/components/layout/Icone';
import { fData } from '@/utils/formato';

/**
 * Lançamentos agrupados por motorista.
 *
 * Com a lista corrida, quem tinha cinco fechamentos aparecia em cinco cartões
 * espalhados, misturados com os dos outros. Agora cada motorista é um bloco:
 * os grupos vêm do lançamento mais recente para o mais antigo, e dentro do
 * grupo os lançamentos seguem a mesma ordem de data.
 *
 * Quem tem um lançamento só não ganha grupo — o cartão aparece direto, sem
 * um clique a mais para ver uma coisa só.
 */

export interface Grupo<T> {
  id: string;
  nome: string;
  itens: T[];
  /** Data do lançamento mais recente do grupo (AAAA-MM-DD ou ISO). */
  ultimaData: string | null;
}

/** Datas vazias vão para o fim; o resto, do mais novo para o mais antigo. */
function compararDatas(a: string | null, b: string | null): number {
  if (a === b) return 0;
  if (!a) return 1;
  if (!b) return -1;
  return a < b ? 1 : -1;
}

export function agruparPorMotorista<T>(
  itens: T[],
  chave: (t: T) => string,
  nome: (t: T) => string,
  data: (t: T) => string | null
): Grupo<T>[] {
  const mapa = new Map<string, Grupo<T>>();
  for (const item of itens) {
    const id = chave(item);
    let g = mapa.get(id);
    if (!g) {
      g = { id, nome: nome(item), itens: [], ultimaData: null };
      mapa.set(id, g);
    }
    g.itens.push(item);
  }
  const grupos = [...mapa.values()];
  for (const g of grupos) {
    g.itens.sort((a, b) => compararDatas(data(a), data(b)));
    g.ultimaData = data(g.itens[0]);
  }
  return grupos.sort(
    (a, b) => compararDatas(a.ultimaData, b.ultimaData) || a.nome.localeCompare(b.nome, 'pt-BR')
  );
}

interface GrupoMotoristaProps {
  nome: string;
  quantidade: number;
  /** Rótulo do que está sendo contado: "fechamento", "desconto". */
  unidade: string;
  ultimaData: string | null;
  /** Valor somado do grupo, já formatado. */
  total: ReactNode;
  /** Selos de resumo (pendências, contestações) mostrados no cabeçalho. */
  resumo?: ReactNode;
  /** Abre já expandido — usado quando há busca ou algo pedindo resposta. */
  abertoInicial?: boolean;
  children: ReactNode;
}

export function GrupoMotorista({
  nome,
  quantidade,
  unidade,
  ultimaData,
  total,
  resumo,
  abertoInicial = false,
  children,
}: GrupoMotoristaProps) {
  const [aberto, setAberto] = useState(abertoInicial);
  const reduzir = useReducedMotion();
  const inicial = nome.trim()[0]?.toUpperCase() ?? '?';

  return (
    <div className={`grupo-mot${aberto ? ' aberto' : ''}`}>
      <button
        type="button"
        className="grupo-mot-cab"
        aria-expanded={aberto}
        onClick={() => setAberto((v) => !v)}
      >
        <span className="grupo-mot-avatar" aria-hidden="true">{inicial}</span>
        <span className="grupo-mot-info">
          <span className="grupo-mot-nome">{nome}</span>
          <span className="grupo-mot-sub">
            {quantidade} {unidade}{quantidade === 1 ? '' : 's'}
            {ultimaData && <> · último em {fData(ultimaData)}</>}
          </span>
        </span>
        {resumo && <span className="grupo-mot-resumo">{resumo}</span>}
        <span className="grupo-mot-total">{total}</span>
        <Icone nome="chevron-down" tamanho={18} />
      </button>

      <AnimatePresence initial={false}>
        {aberto && (
          <motion.div
            className="grupo-mot-corpo"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={reduzir ? { duration: 0 } : { duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="grupo-mot-itens">{children}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
