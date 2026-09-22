import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { useNavigate } from 'react-router-dom';

import * as armazenamento from '@/services/armazenamento';
import * as authApi from '@/services/auth';
import type { LoginConcluido, Recurso, UsuarioLogado } from '@/types/dominio';

/**
 * Sessão do usuário.
 *
 * Substitui o `S.user` global do app.js e o bloco de bootstrap que ficava
 * dentro do DOMContentLoaded. O comportamento é o mesmo, incluindo dois
 * detalhes que parecem pequenos e não são:
 *
 * 1. Sessão aberta antes da versão que introduziu permissões não tem a lista
 *    guardada no localStorage. Nesse caso é preciso buscar em /auth/me ANTES
 *    de montar o menu, senão o menu sai errado. (comentário do original)
 *
 * 2. Sair NÃO recarrega mais a página. O `confirmarSair()` do Vanilla
 *    recarregava para limpar o estado de tela; aqui isso já acontece ao
 *    zerar o usuário: a moldura logada inteira (AppLayout e todas as telas)
 *    é desmontada e o que estava em memória vai junto. Recarregar só
 *    custava baixar e interpretar o app de novo — era o atraso ao sair.
 */

interface ContextoAuth {
  usuario: UsuarioLogado | null;
  /** true enquanto o bootstrap decide se há sessão válida. */
  carregando: boolean;
  /** Guarda token e usuário depois de um login concluído. */
  entrar: (resposta: LoginConcluido) => void;
  /** Encerra a sessão e volta para a tela de login. */
  sair: () => void;
  /** Atualiza campos do usuário em memória e no localStorage. */
  atualizarUsuario: (parcial: Partial<UsuarioLogado>) => void;
  /**
   * Espelho de `podeAbrir()` do app.js: conveniência de tela apenas. Quem
   * realmente bloqueia é o servidor, que recusa a rota mesmo se alguém digitar
   * o endereço na mão.
   */
  pode: (recurso: Recurso) => boolean;
  ehMotorista: boolean;
}

const Contexto = createContext<ContextoAuth | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [usuario, setUsuario] = useState<UsuarioLogado | null>(null);
  const [carregando, setCarregando] = useState(true);
  const navegar = useNavigate();

  // ── Bootstrap ────────────────────────────────────────────────────────────
  useEffect(() => {
    let cancelado = false;

    async function iniciar() {
      // Login com Microsoft volta com #ms_token=... no fragmento da URL (a
      // query `?ms_token=` segue aceita, de versões anteriores do servidor).
      const params = new URLSearchParams(window.location.search);
      const fragmento = new URLSearchParams(window.location.hash.slice(1));
      const msToken = fragmento.get('ms_token') ?? params.get('ms_token');

      if (msToken) {
        history.replaceState({}, '', '/');
        armazenamento.setToken(msToken);
        try {
          const { usuario: u } = await authApi.meuPerfil();
          if (cancelado) return;
          armazenamento.setUser(u);
          setUsuario(u);
        } catch {
          // Token do SSO não serviu: cai na tela de login como antes.
          armazenamento.remToken();
        }
        if (!cancelado) setCarregando(false);
        return;
      }

      if (!armazenamento.getToken()) {
        if (!cancelado) setCarregando(false);
        return;
      }

      const guardado = armazenamento.getUser();

      // Sessão anterior à introdução das permissões: busca antes de montar o
      // menu, senão o menu sai errado.
      if (guardado && !guardado.permissoes) {
        try {
          const { usuario: u } = await authApi.meuPerfil();
          if (cancelado) return;
          const juntos = { ...guardado, ...u };
          armazenamento.setUser(juntos);
          setUsuario(juntos);
        } catch {
          if (!cancelado) setUsuario(guardado);
        }
        if (!cancelado) setCarregando(false);
        return;
      }

      if (!cancelado) {
        setUsuario(guardado);
        setCarregando(false);
      }
    }

    void iniciar();
    return () => {
      cancelado = true;
    };
  }, []);

  // ── Ações ────────────────────────────────────────────────────────────────

  const entrar = useCallback((resposta: LoginConcluido) => {
    armazenamento.setToken(resposta.token);
    armazenamento.setUser(resposta.usuario);
    // O token do aparelho só vem quando a pessoa marcou "não pedir de novo
    // neste computador" no passo do 2FA. É ele que faz o código não ser pedido
    // de novo neste navegador — e vale enquanto o IP também continuar o mesmo.
    if (resposta.dispositivo?.token) armazenamento.setDispositivo(resposta.dispositivo.token);
    setUsuario(resposta.usuario);
  }, []);

  const sair = useCallback(() => {
    armazenamento.remToken();
    setUsuario(null);
    // Volta à raiz: quem entrar de novo começa no Dashboard, não na tela em
    // que a sessão anterior parou.
    navegar('/', { replace: true });
  }, [navegar]);

  const atualizarUsuario = useCallback((parcial: Partial<UsuarioLogado>) => {
    setUsuario((atual) => {
      if (!atual) return atual;
      const novo = { ...atual, ...parcial };
      armazenamento.setUser(novo);
      return novo;
    });
  }, []);

  const pode = useCallback(
    (recurso: Recurso) => {
      // Motorista tem o menu próprio dele e o backend devolve permissões
      // vazias — a matriz não se aplica.
      if (!usuario || usuario.perfil === 'motorista') return true;
      const p = usuario.permissoes;
      if (!p) return true;
      return p[recurso] !== false;
    },
    [usuario]
  );

  const valor = useMemo<ContextoAuth>(
    () => ({
      usuario,
      carregando,
      entrar,
      sair,
      atualizarUsuario,
      pode,
      ehMotorista: usuario?.perfil === 'motorista',
    }),
    [usuario, carregando, entrar, sair, atualizarUsuario, pode]
  );

  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
}

export function useAuth(): ContextoAuth {
  const ctx = useContext(Contexto);
  if (!ctx) throw new Error('useAuth precisa estar dentro de <AuthProvider>.');
  return ctx;
}
