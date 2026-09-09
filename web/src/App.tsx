import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';

import { AuthProvider, useAuth } from '@/contexts/AuthContext';
import { ToastProvider } from '@/contexts/ToastContext';
import { Login } from '@/pages/Login';

/**
 * Raiz da aplicação.
 *
 * Enquanto os módulos vão sendo migrados, tudo que já está logado cai numa
 * tela provisória. A estrutura de rotas de verdade (layout, sidebar, telas
 * por permissão) entra na próxima fase.
 */

function Rotas() {
  const { usuario, carregando } = useAuth();

  // Enquanto o bootstrap decide se há sessão, nada é desenhado — evita o
  // "pisca" da tela de login aparecendo por um instante para quem já estava
  // logado, que é o que aconteceria se o padrão fosse deslogado.
  if (carregando) return null;

  if (!usuario) {
    return (
      <Routes>
        <Route path="*" element={<Login />} />
      </Routes>
    );
  }

  return (
    <Routes>
      <Route path="/" element={<PlaceholderApp />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

function PlaceholderApp() {
  const { usuario, sair } = useAuth();
  return (
    <div style={{ padding: 32, maxWidth: 560, margin: '0 auto' }}>
      <h2 className="titulo">Sessão ativa</h2>
      <p style={{ fontSize: 13, color: 'var(--txt-sec)', marginBottom: 16 }}>
        {usuario?.nome} · {usuario?.perfil}
      </p>
      <p style={{ fontSize: 13, color: 'var(--txt-sec)', marginBottom: 18 }}>
        O layout e as telas entram na próxima fase da migração.
      </p>
      <button type="button" className="btn ghost sm" onClick={sair}>
        Sair
      </button>
    </div>
  );
}

export function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <Rotas />
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}
