import { Navigate, useLocation } from 'react-router-dom';

import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { itemPorCaminho } from '@/navegacao';
import { useEffect, useRef, type ReactNode } from 'react';

/**
 * Barreira de navegação por permissão.
 *
 * Equivale ao trecho do `ir()` que dizia:
 *
 *     if (!podeAbrir(secao)) { toast('aviso', 'Seu perfil não tem acesso...'); return; }
 *
 * A diferença é que agora existe URL, então alguém pode chegar digitando o
 * endereço, com um link antigo salvo ou pelo botão voltar do navegador — e é
 * exatamente por isso que essa checagem precisa estar na rota e não só no
 * menu. Continua sendo conveniência de tela: quem realmente bloqueia é o
 * middleware `exigir()` do servidor, que recusa a rota de qualquer jeito.
 */

export function RotaProtegida({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  const { pode, ehMotorista } = useAuth();
  const toast = useToast();

  const item = itemPorCaminho(pathname);
  const publicoOk =
    !item || item.publico === 'ambos' || item.publico === (ehMotorista ? 'motorista' : 'interno');
  const recursoOk = !item?.recurso || pode(item.recurso);
  const liberado = publicoOk && recursoOk;

  // O aviso sai uma vez por bloqueio, não a cada re-render.
  const jaAvisou = useRef(false);
  useEffect(() => {
    if (!liberado && !jaAvisou.current) {
      jaAvisou.current = true;
      toast('aviso', 'Seu perfil não tem acesso a esta área.');
    }
    if (liberado) jaAvisou.current = false;
  }, [liberado, toast]);

  if (!liberado) return <Navigate to="/" replace />;
  return <>{children}</>;
}
