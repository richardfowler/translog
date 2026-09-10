import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';

import { useAuth } from './AuthContext';
import { caminhoDaSecaoLegada } from '@/navegacao';
import * as notifApi from '@/services/notificacoes';
import type { Notificacao } from '@/services/notificacoes';

/**
 * As notificações, buscadas UMA vez e compartilhadas.
 *
 * Antes o sino era o único a buscá-las, e trazia junto o timer de 60s. Com o
 * redesign, três lugares passam a precisar da mesma lista: o sino, o contador
 * ao lado do item do menu, e o painel de eventos do dashboard. Três cópias do
 * mesmo `useEffect` seriam três requisições a cada minuto para desenhar o
 * mesmo dado.
 *
 * O timer continua sendo o do original — 60 segundos — e continua nascendo e
 * morrendo com o ciclo de vida do provedor, não preso ao `window`.
 */

interface ContextoNotificacoes {
  lista: Notificacao[] | null;
  naoLidas: number;
  /** Não lidas por caminho de tela, para o contador do menu. */
  porCaminho: Record<string, number>;
  recarregar: () => Promise<void>;
  marcarLidas: (ids?: string[]) => Promise<void>;
}

const Ctx = createContext<ContextoNotificacoes | null>(null);

const INTERVALO_RECARGA = 60_000;

export function ProvedorNotificacoes({ children }: { children: ReactNode }) {
  const { usuario } = useAuth();
  const [lista, setLista] = useState<Notificacao[] | null>(null);
  const [naoLidas, setNaoLidas] = useState(0);

  const recarregar = useCallback(async () => {
    if (!usuario) return;
    try {
      const { nao_lidas, notificacoes } = await notifApi.listar();
      setNaoLidas(nao_lidas);
      setLista(notificacoes);
    } catch {
      // Falhar em buscar notificação nunca pode atrapalhar o resto da tela.
      // É a mesma decisão do sino original, e ela continua valendo: a lista
      // some, o sistema segue.
    }
  }, [usuario]);

  useEffect(() => {
    void recarregar();
    const t = setInterval(() => void recarregar(), INTERVALO_RECARGA);
    return () => clearInterval(t);
  }, [recarregar]);

  const marcarLidas = useCallback(
    async (ids?: string[]) => {
      await notifApi.marcarLidas(ids);
      await recarregar();
    },
    [recarregar]
  );

  /**
   * O `secao` que o backend manda usa os nomes do app Vanilla; a tradução
   * para URL é a mesma que o sino já usava para navegar. Só conta o que não
   * foi lido — um item sem pendência não ganha contador em vez de ganhar um
   * zero, que é ruído.
   */
  const porCaminho = useMemo(() => {
    const mapa: Record<string, number> = {};
    for (const n of lista ?? []) {
      if (n.lida || !n.secao) continue;
      const caminho = caminhoDaSecaoLegada(n.secao);
      if (caminho) mapa[caminho] = (mapa[caminho] ?? 0) + 1;
    }
    return mapa;
  }, [lista]);

  const valor = useMemo(
    () => ({ lista, naoLidas, porCaminho, recarregar, marcarLidas }),
    [lista, naoLidas, porCaminho, recarregar, marcarLidas]
  );

  return <Ctx.Provider value={valor}>{children}</Ctx.Provider>;
}

export function useNotificacoes(): ContextoNotificacoes {
  const c = useContext(Ctx);
  if (!c) throw new Error('useNotificacoes precisa estar dentro de <ProvedorNotificacoes>');
  return c;
}
