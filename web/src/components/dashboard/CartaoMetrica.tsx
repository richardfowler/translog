import { motion, useReducedMotion } from 'framer-motion';
import type { ReactNode } from 'react';

import { Icone } from '@/components/layout/Icone';
import { AFUNDA, MOLA, SOBE } from '@/utils/movimento';

/**
 * O cartão de métrica do dashboard: ícone em chip, rótulo, valor grande e uma
 * linha de apoio.
 *
 * Duas regras que o cartão respeita e que valem mais que a forma dele:
 *
 * 1. Durante a carga, e quando a chamada falha, o valor NÃO vira zero. Zero é
 *    uma afirmação, e não se afirma o que não se sabe. Vira travessão, e a
 *    linha de apoio diz o que houve.
 * 2. O selo do canto e o minigráfico só aparecem quando existe o dado por
 *    trás. Um "+12%" sem série histórica seria número inventado, e este
 *    cartão fica ao lado de valor a pagar.
 */

export type CorMetrica = 'verde' | 'azul' | 'laranja';

export interface PropsMetrica {
  icone: string;
  cor: CorMetrica;
  rotulo: string;
  /** O valor grande. Passe `null` enquanto carrega ou quando falhou. */
  valor: ReactNode;
  /** Trata o valor como frase curta em vez de número. */
  comoTexto?: boolean;
  destaque?: 'verde' | 'laranja';
  apoio: string;
  apoioErro?: boolean;
  carregando?: boolean;
  /** Selo do canto: só passe quando houver dado real por trás. */
  selo?: { texto: string; tom: 'ok' | 'atencao' };
  /** Tique redondo do canto, para um estado binário resolvido. */
  tique?: boolean;
  /**
   * Ícone discreto no canto, quando o cartão tem um segundo sentido a dar
   * sem ocupar espaço — o calendário na próxima rota, por exemplo. É
   * decorativo: não é botão e não recebe foco, porque o cartão inteiro já
   * é o alvo do clique.
   */
  marca?: string;
  aoClicar?: () => void;
}

export function CartaoMetrica({
  icone,
  cor,
  rotulo,
  valor,
  comoTexto,
  destaque,
  apoio,
  apoioErro,
  carregando,
  selo,
  tique,
  marca,
  aoClicar,
}: PropsMetrica) {
  const semMovimento = useReducedMotion();
  const vazio = valor === null || valor === undefined;

  const classesValor = [
    'metrica-valor',
    vazio ? 'apagado' : '',
    !vazio && comoTexto ? 'texto' : '',
    !vazio && !comoTexto && destaque ? destaque : '',
  ]
    .filter(Boolean)
    .join(' ');

  const conteudo = (
    <>
      <div className="metrica-topo">
        <span className={`metrica-ic ${cor}`} aria-hidden="true">
          <Icone nome={icone} tamanho={21} />
        </span>
        <span className="metrica-rotulo">{rotulo}</span>

        {selo && (
          <span className={`metrica-selo ${selo.tom}`}>
            <Icone nome={selo.tom === 'ok' ? 'trending-up' : 'hourglass'} tamanho={12} />
            {selo.texto}
          </span>
        )}
        {!selo && tique && (
          <span className="metrica-selo-redondo" aria-hidden="true">
            <Icone nome="check" tamanho={16} />
          </span>
        )}
        {!selo && !tique && marca && (
          <span className="metrica-marca" aria-hidden="true">
            <Icone nome={marca} tamanho={17} />
          </span>
        )}
      </div>

      <div className={classesValor}>{vazio ? '—' : valor}</div>
      <div className={`metrica-apoio${apoioErro ? ' erro' : ''}`}>{apoio}</div>
    </>
  );

  const ocupado = carregando ? true : undefined;

  // Sem destino, é cartão de leitura — não vira botão só por simetria.
  if (!aoClicar) {
    return (
      <div className="metrica" aria-busy={ocupado}>
        {conteudo}
      </div>
    );
  }

  return (
    <motion.button
      type="button"
      className="metrica"
      aria-busy={ocupado}
      onClick={aoClicar}
      whileHover={semMovimento ? undefined : SOBE}
      whileTap={semMovimento ? undefined : AFUNDA}
      transition={MOLA}
    >
      {conteudo}
    </motion.button>
  );
}
