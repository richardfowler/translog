import { useEffect, useState, type ReactNode } from 'react';
import { BrowserRouter, Route, Routes, useSearchParams } from 'react-router-dom';

import { LimiteDeErro } from '@/components/LimiteDeErro';
import { RotaProtegida } from '@/components/RotaProtegida';
import { AuthProvider, useAuth } from '@/contexts/AuthContext';
import { ToastProvider } from '@/contexts/ToastContext';
import { AppLayout } from '@/layouts/AppLayout';
import { NAVEGACAO } from '@/navegacao';
import { Calendario } from '@/pages/Calendario';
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
import { Prospeccao } from '@/pages/Prospeccao';
import { Duvidas } from '@/pages/Duvidas';
import { PoliticaValores } from '@/pages/conteudo/PoliticaValores';
import { SobreEmpresa } from '@/pages/conteudo/SobreEmpresa';
import { CadastroMotorista } from '@/pages/publicas/CadastroMotorista';
import { Registro } from '@/pages/publicas/Registro';
import { PaginaNaoEncontrada, TelaIndisponivel } from '@/pages/erro/TelaErro';
import { EVENTO_INDISPONIVEL } from '@/services/http';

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
  '/calendario': Calendario,
  '/operacoes': Operacoes,
  '/tabela-valores': TabelaValores,
  '/financeiro': Financeiro,
  '/faturamento': MeuFaturamento,
  '/prospeccao': Prospeccao,
  '/duvidas': Duvidas,
  '/politica-valores': PoliticaValores,
  '/sobre-empresa': SobreEmpresa,
};

function Roteador() {
  const { usuario, carregando } = useAuth();

  // Enquanto o bootstrap decide se há sessão, nada é desenhado — evita o
  // "pisca" da tela de login para quem já estava logado.
  if (carregando) return null;

  // As duas telas de cadastro por link são públicas: quem chega nelas ainda
  // não tem conta. No app.js o mesmo `?token=` servia às duas e quem separava
  // era o caminho — `/cadastro-motorista` é o link que o motorista recebe no
  // WhatsApp, qualquer outro é convite de usuário interno. As URLs continuam
  // as mesmas.
  if (!usuario) {
    return (
      <Routes>
        <Route path="/cadastro-motorista" element={<CadastroMotorista />} />
        <Route path="/registro" element={<Registro />} />
        <Route path="*" element={<LoginOuConvite />} />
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
        {/* Endereço que não existe. Antes voltava calado para o Dashboard,
            herança do Vanilla, que não tinha rotas — e quem seguia um link
            quebrado caía no início sem entender por quê. Agora a tela diz o
            que houve, mostra o endereço e oferece o caminho de volta. Fica
            dentro da moldura: o menu continua de pé como outra saída. */}
        <Route path="*" element={<PaginaNaoEncontrada />} />
      </Route>
    </Routes>
  );
}

/**
 * O convite de usuário interno chega como `/registro?token=…`, mas o app.js
 * aceitava o `?token=` em QUALQUER caminho que não fosse `/cadastro-motorista`.
 * Links antigos continuam funcionando por causa disto.
 */
function LoginOuConvite() {
  const [params] = useSearchParams();
  return params.get('token') ? <Registro /> : <Login />;
}

/**
 * Troca o app inteiro pela tela de indisponibilidade quando a camada HTTP
 * avisa que o servidor caiu. Fica acima de tudo, inclusive da sessão: sem
 * servidor não há login nem tela que funcione, e mostrar o menu seria
 * prometer o que não existe.
 */
function VigiaDisponibilidade({ children }: { children: ReactNode }) {
  const [foraDoAr, setForaDoAr] = useState(false);

  useEffect(() => {
    const aoCair = () => setForaDoAr(true);
    window.addEventListener(EVENTO_INDISPONIVEL, aoCair);
    return () => window.removeEventListener(EVENTO_INDISPONIVEL, aoCair);
  }, []);

  if (foraDoAr) return <TelaIndisponivel />;
  return <>{children}</>;
}

export function App() {
  return (
    // Último recurso: erro de renderização que escapou de todo o resto vira
    // a tela de falha, e não uma página em branco.
    <LimiteDeErro>
      <VigiaDisponibilidade>
        <BrowserRouter>
          <ToastProvider>
            <AuthProvider>
              <Roteador />
            </AuthProvider>
          </ToastProvider>
        </BrowserRouter>
      </VigiaDisponibilidade>
    </LimiteDeErro>
  );
}
