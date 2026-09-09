import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';

import { RotaProtegida } from '@/components/RotaProtegida';
import { AuthProvider, useAuth } from '@/contexts/AuthContext';
import { ToastProvider } from '@/contexts/ToastContext';
import { AppLayout } from '@/layouts/AppLayout';
import { NAVEGACAO } from '@/navegacao';
import { Dashboard } from '@/pages/Dashboard';
import { EmMigracao } from '@/pages/EmMigracao';
import { Login } from '@/pages/Login';
import { Motoristas } from '@/pages/motoristas/Motoristas';
import { Ocorrencias } from '@/pages/Ocorrencias';
import { Rotas } from '@/pages/Rotas';
import { Veiculos } from '@/pages/Veiculos';
import { Feedbacks } from '@/pages/Feedbacks';
import { Cartoes } from '@/pages/Cartoes';
import { Treinamentos } from '@/pages/Treinamentos';
import { Indicacoes } from '@/pages/indicacoes/Indicacoes';
import { IndiqueEGanhe } from '@/pages/indicacoes/IndiqueEGanhe';
import { Configuracoes } from '@/pages/configuracoes/Configuracoes';
import { MinhaOperacao } from '@/pages/MinhaOperacao';
import { Operacoes } from '@/pages/operacoes/Operacoes';
import { TabelaValores } from '@/pages/operacoes/TabelaValores';
import { Financeiro } from '@/pages/financeiro/Financeiro';
import { MeuFaturamento } from '@/pages/financeiro/MeuFaturamento';

/**
 * Raiz da aplicação e tabela de rotas.
 *
 * As rotas saem da mesma lista que monta o menu (navegacao.ts), então não há
 * como existir item de menu sem tela nem tela fora do menu. Cada uma passa
 * pela RotaProtegida, que repete no roteador a checagem que o `ir()` fazia
 * antes de trocar de seção.
 *
 * O componente de cada tela é resolvido por `TELAS`; o que ainda não foi
 * migrado cai em <EmMigracao />, que deixa isso explícito.
 */

const TELAS: Record<string, () => React.ReactNode> = {
  '/': Dashboard,
  '/motoristas': Motoristas,
  '/veiculos': Veiculos,
  '/rotas': Rotas,
  '/ocorrencias': Ocorrencias,
  '/feedbacks': Feedbacks,
  '/cartoes': Cartoes,
  '/treinamentos': Treinamentos,
  '/indicacoes': Indicacoes,
  '/indique-e-ganhe': IndiqueEGanhe,
  '/configuracoes': Configuracoes,
  '/minha-operacao': MinhaOperacao,
  '/operacoes': Operacoes,
  '/tabela-valores': TabelaValores,
  '/financeiro': Financeiro,
  '/faturamento': MeuFaturamento,
};

function Roteador() {
  const { usuario, carregando } = useAuth();

  // Enquanto o bootstrap decide se há sessão, nada é desenhado — evita o
  // "pisca" da tela de login para quem já estava logado.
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
      <Route element={<AppLayout />}>
        {NAVEGACAO.map((item) => {
          const Tela = TELAS[item.caminho] ?? EmMigracao;
          return (
            <Route
              key={item.caminho}
              path={item.caminho}
              element={
                <RotaProtegida>
                  <Tela />
                </RotaProtegida>
              }
            />
          );
        })}
        {/* Endereço que não existe volta para o Dashboard, que é o que o
            sistema Vanilla fazia por não ter rotas: tudo caía na tela inicial. */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}

export function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <Roteador />
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}
