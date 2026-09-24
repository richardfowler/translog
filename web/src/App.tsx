import { lazy, Suspense, useEffect, useState, type ComponentType, type ReactNode } from 'react';
import { BrowserRouter, Route, Routes, useSearchParams } from 'react-router-dom';

import { aquecerSobreEmpresa } from '@/pages/conteudo/sobreEmpresaCache';
import { LimiteDeErro } from '@/components/LimiteDeErro';
import { RotaProtegida } from '@/components/RotaProtegida';
import { AuthProvider, useAuth } from '@/contexts/AuthContext';
import { ToastProvider } from '@/contexts/ToastContext';
import { AppLayout } from '@/layouts/AppLayout';
import { NAVEGACAO } from '@/navegacao';
import { Dashboard } from '@/pages/Dashboard';
import { EmMigracao } from '@/pages/EmMigracao';
import { Login } from '@/pages/Login';
import { PaginaNaoEncontrada, TelaIndisponivel } from '@/pages/erro/TelaErro';
import { EVENTO_INDISPONIVEL } from '@/services/http';

/**
 * Telas carregadas sob demanda. Antes o app inteiro saía num arquivo só
 * (~900 kB) que precisava ser baixado e interpretado antes do login aparecer.
 * Agora o login e o Dashboard vêm no arquivo principal e as demais telas em
 * pedaços próprios, que `precarregarTelas()` busca em segundo plano logo
 * depois do login — quando a pessoa clica no menu, a tela já está ali.
 */
const carregadores: Array<() => Promise<unknown>> = [];

/**
 * Depois de um deploy, quem estava com o sistema aberto ainda tem a versão
 * antiga na memória, e ela pede pedaços com nomes que não existem mais no
 * servidor. Em vez de a tela quebrar, recarrega UMA vez para pegar a versão
 * nova. A marca em sessionStorage impede recarregar em loop se o erro for
 * outro (rede fora, por exemplo) — aí o erro segue para o LimiteDeErro.
 */
const CHAVE_RECARGA = 'tl_recarga_versao';

function recarregarUmaVez(erro: unknown): never {
  let jaTentou = false;
  try {
    jaTentou = sessionStorage.getItem(CHAVE_RECARGA) === '1';
    if (!jaTentou) sessionStorage.setItem(CHAVE_RECARGA, '1');
  } catch {
    jaTentou = true;
  }
  if (!jaTentou) window.location.reload();
  throw erro;
}

function sobDemanda<K extends string>(
  carregar: () => Promise<Record<K, ComponentType>>,
  nome: K
): ComponentType {
  // Tela já baixada é desenhada direto. Passar pelo `lazy` mesmo com o
  // arquivo em mãos faria o React suspender uma vez — e o React 19 segura
  // toda saída de Suspense por ~300 ms, o que aparecia como atraso na troca
  // de página.
  let pronta: ComponentType | null = null;
  const buscar = () =>
    carregar().then((m) => {
      pronta = m[nome];
      return pronta;
    });
  carregadores.push(buscar);
  const Preguicosa = lazy(() =>
    buscar()
      .then((c) => {
        try { sessionStorage.removeItem(CHAVE_RECARGA); } catch { /* sem storage */ }
        return { default: c };
      })
      .catch((e) => recarregarUmaVez(e))
  );
  return function Tela() {
    const Componente = pronta ?? Preguicosa;
    return <Componente />;
  };
}

function precarregarTelas() {
  const ocioso =
    (window as { requestIdleCallback?: (cb: () => void) => void }).requestIdleCallback ??
    ((cb: () => void) => setTimeout(cb, 400));
  ocioso(() => {
    for (const c of carregadores) void c().catch(() => {});
  });
}

const Calendario = sobDemanda(() => import('@/pages/Calendario'), 'Calendario');
const Motoristas = sobDemanda(() => import('@/pages/motoristas/Motoristas'), 'Motoristas');
const Ocorrencias = sobDemanda(() => import('@/pages/Ocorrencias'), 'Ocorrencias');
const Rotas = sobDemanda(() => import('@/pages/Rotas'), 'Rotas');
const Veiculos = sobDemanda(() => import('@/pages/Veiculos'), 'Veiculos');
const Feedbacks = sobDemanda(() => import('@/pages/Feedbacks'), 'Feedbacks');
const Cartoes = sobDemanda(() => import('@/pages/Cartoes'), 'Cartoes');
const Treinamentos = sobDemanda(() => import('@/pages/Treinamentos'), 'Treinamentos');
const Indicacoes = sobDemanda(() => import('@/pages/indicacoes/Indicacoes'), 'Indicacoes');
const IndiqueEGanhe = sobDemanda(() => import('@/pages/indicacoes/IndiqueEGanhe'), 'IndiqueEGanhe');
const Configuracoes = sobDemanda(() => import('@/pages/configuracoes/Configuracoes'), 'Configuracoes');
const MinhaOperacao = sobDemanda(() => import('@/pages/MinhaOperacao'), 'MinhaOperacao');
const Operacoes = sobDemanda(() => import('@/pages/operacoes/Operacoes'), 'Operacoes');
const TabelaValores = sobDemanda(() => import('@/pages/operacoes/TabelaValores'), 'TabelaValores');
const Financeiro = sobDemanda(() => import('@/pages/financeiro/Financeiro'), 'Financeiro');
const MeuFaturamento = sobDemanda(() => import('@/pages/financeiro/MeuFaturamento'), 'MeuFaturamento');
const Prospeccao = sobDemanda(() => import('@/pages/Prospeccao'), 'Prospeccao');
const Duvidas = sobDemanda(() => import('@/pages/Duvidas'), 'Duvidas');
const PoliticaValores = sobDemanda(() => import('@/pages/conteudo/PoliticaValores'), 'PoliticaValores');
const SobreEmpresa = sobDemanda(() => import('@/pages/conteudo/SobreEmpresa'), 'SobreEmpresa');
const CadastroMotorista = sobDemanda(() => import('@/pages/publicas/CadastroMotorista'), 'CadastroMotorista');
const Registro = sobDemanda(() => import('@/pages/publicas/Registro'), 'Registro');
const RedefinirSenha = sobDemanda(() => import('@/pages/publicas/RedefinirSenha'), 'RedefinirSenha');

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

const TELAS: Record<string, ComponentType> = {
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
  // Logado: busca as outras telas em segundo plano, sem atrasar a primeira.
  useEffect(() => {
    if (usuario) precarregarTelas();
  }, [usuario]);

  // "Sobre a Empresa" é do motorista e é a tela mais pesada em foto: texto e
  // imagens vêm em segundo plano logo depois do login.
  const ehMotorista = usuario?.perfil === 'motorista';
  useEffect(() => {
    if (!ehMotorista) return;
    const t = setTimeout(aquecerSobreEmpresa, 1500);
    return () => clearTimeout(t);
  }, [ehMotorista]);

  if (carregando) return null;

  // As duas telas de cadastro por link são públicas: quem chega nelas ainda
  // não tem conta. No app.js o mesmo `?token=` servia às duas e quem separava
  // era o caminho — `/cadastro-motorista` é o link que o motorista recebe no
  // WhatsApp, qualquer outro é convite de usuário interno. As URLs continuam
  // as mesmas.
  if (!usuario) {
    return (
      <Suspense fallback={null}>
        <Routes>
          <Route path="/cadastro-motorista" element={<CadastroMotorista />} />
          <Route path="/registro" element={<Registro />} />
          <Route path="/redefinir-senha" element={<RedefinirSenha />} />
          <Route path="*" element={<LoginOuConvite />} />
        </Routes>
      </Suspense>
    );
  }

  return (
    <Routes>
      {/* O link do e-mail de redefinição abre mesmo com alguém logado neste
          navegador (outra conta, ou a própria): fora da moldura, como na
          tela de login. */}
      <Route
        path="/redefinir-senha"
        element={
          <Suspense fallback={null}>
            <RedefinirSenha />
          </Suspense>
        }
      />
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
