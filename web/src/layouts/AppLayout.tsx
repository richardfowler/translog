import { Suspense, useEffect, useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';

import { BotaoFlutuante } from '@/components/layout/BotaoFlutuante';
import { Sidebar } from '@/components/layout/Sidebar';
import { Topbar } from '@/components/layout/Topbar';
import { Modal } from '@/components/ui/Modal';
import { useAuth } from '@/contexts/AuthContext';
import { ProvedorNotificacoes } from '@/contexts/NotificacoesContext';
import { itemPorCaminho } from '@/navegacao';
import { Tutorial } from '@/pages/tutorial/Tutorial';
import { Exigir2fa } from '@/pages/Exigir2fa';
import { AceitePrivacidade } from '@/pages/politica/AceitePrivacidade';
import { Icone } from '@/components/layout/Icone';
import { LimiteDeErro } from '@/components/LimiteDeErro';
import * as armazenamento from '@/services/armazenamento';

/**
 * A moldura de tudo que está logado: topbar, menu lateral, área de conteúdo e
 * botão flutuante. Equivale ao `<div id="pg-app">` do HTML antigo e à função
 * `mostrarApp()`, que ligava o sino, aplicava as permissões no menu e escondia
 * os blocos do outro perfil.
 *
 * O que `mostrarApp()` fazia e agora acontece em outro lugar, por ser de lá:
 * - carregar notificações e o timer de 60s → SinoNotificacoes
 * - filtrar o menu por permissão            → navegacao.ts + Sidebar
 * - abrir o tutorial no primeiro acesso     → tratado aqui, com `tutorial_visto`
 */

export function AppLayout() {
  const { usuario, sair } = useAuth();
  const { pathname } = useLocation();
  const navegar = useNavigate();

  const [menuAberto, setMenuAberto] = useState(false);
  const [confirmarSaida, setConfirmarSaida] = useState(false);
  const [tutorialAberto, setTutorialAberto] = useState(false);
  // Menu reduzido a ícones, no desktop. A preferência volta com a pessoa.
  const [menuReduzido, setMenuReduzido] = useState(() => armazenamento.getMenuReduzido());

  /**
   * Quem muda de largura é a variável `--sidebar`, no elemento raiz: a
   * sidebar, a topbar e a área de conteúdo já a usam, e por isso as três se
   * ajustam juntas — com a transição declarada no CSS, o painel "abre"
   * enquanto o menu encolhe, em vez de saltar.
   */
  useEffect(() => {
    document.documentElement.dataset.menu = menuReduzido ? 'reduzido' : '';
    armazenamento.setMenuReduzido(menuReduzido);
  }, [menuReduzido]);

  // O tutorial abre sozinho no primeiro acesso; depois, só pelo menu. Os 900ms
  // são do original: dão tempo de a tela montar antes de a janela cobrir tudo.
  useEffect(() => {
    if (usuario?.tutorial_visto !== false) return;
    const t = setTimeout(() => setTutorialAberto(true), 900);
    return () => clearTimeout(t);
  }, [usuario?.tutorial_visto]);

  // Trocar de tela começa do topo. Sem isto a rolagem da tela anterior
  // ficava: quem descia até o fim do Dashboard e abria Motoristas caía no
  // meio da lista.
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }, [pathname]);

  // Todo caminho válido está em NAVEGACAO; o que não está é a página de 404.
  const titulo = itemPorCaminho(pathname)?.titulo ?? 'Página não encontrada';

  // ── Portão da Política de Privacidade ───────────────────────────────
  // Vem ANTES do 2FA, na mesma ordem que o servidor usa: dar ciência é um
  // clique, ativar 2FA leva minutos. Na ordem inversa a pessoa terminaria
  // o autenticador inteiro só para descobrir mais uma tela pela frente.
  //
  // `politica` ausente é uma resposta de servidor ANTIGO (antes desta
  // versão). Nesse caso não trava nada — melhor não bloquear do que
  // bloquear por engano numa janela de deploy.
  if (usuario?.politica && !usuario.politica.aceita) return <AceitePrivacidade />;

  // ── Portão da verificação em duas etapas ────────────────────────────
  // Passado o prazo, não há sistema para mostrar: o servidor responde 403
  // em tudo que não seja a própria ativação. A tela reflete isso em vez de
  // deixar a pessoa clicando em menus que voltam erro.
  //
  // Quem tranca é o backend; isto aqui é só não desenhar uma casca vazia.
  if (usuario?.dois_fatores?.bloqueado) return <Exigir2fa />;

  return (
    <ProvedorNotificacoes>
      <Topbar
        titulo={titulo}
        aoAlternarMenu={() => setMenuAberto((v) => !v)}
        /* O bloco do perfil na topbar tem `role="button"`, recebe foco e
           mostra uma seta — ou seja, promete uma ação. Até aqui a função
           estava vazia (sobrou como pendência da migração de Configurações),
           e clicar no próprio nome não fazia nada.

           O destino é Configurações: é lá que estão os dados da conta, a
           segurança e os aparelhos lembrados, que é o que a seta promete. */
        aoAbrirPerfil={() => navegar('/configuracoes')}
        aoSair={() => setConfirmarSaida(true)}
        menuReduzido={menuReduzido}
        aoReduzirMenu={() => setMenuReduzido((v) => !v)}
      />

      <Sidebar
        aberto={menuAberto}
        aoFechar={() => setMenuAberto(false)}
        aoAbrirTutorial={() => setTutorialAberto(true)}
      />

      <main className="main">
        {/* Cobrança do 2FA antes do prazo vencer. Aparece em toda tela, e diz
            QUANTOS DIAS faltam: aviso sem prazo não muda o comportamento de
            ninguém — vira mais uma faixa que a pessoa aprende a ignorar. */}
        {usuario?.dois_fatores?.pendente && !usuario.dois_fatores.bloqueado && (
          <div className="alerta aviso aviso-2fa">
            <Icone nome="shield-check" tamanho={18} />
            <div>
              <strong>Ative a verificação em duas etapas.</strong>{' '}
              {usuario.dois_fatores.dias_restantes === 0
                ? 'O prazo termina hoje.'
                : `Faltam ${usuario.dois_fatores.dias_restantes} dia(s) para ela virar obrigatória.`}{' '}
              É o que impede que alguém com a sua senha entre na sua conta.
            </div>
            <button type="button" className="btn sm primario" onClick={() => navegar('/configuracoes')}>
              Ativar agora
            </button>
          </div>
        )}

        {/* Banner de conta pendente. No Vanilla ele vivia dentro do dashboard
            e era mostrado por `mostrarApp()`; como vale para o motorista em
            qualquer tela enquanto o cadastro não é aprovado, fica na moldura. */}
        {usuario?.perfil === 'motorista' && usuario.status === 'pendente' && (
          <div className="alerta aviso banner-pendente">
            <Icone nome="hourglass" tamanho={16} /> Seu cadastro está{' '}
            <strong>pendente de aprovação</strong>. Você já pode completar
            seus dados, mas algumas ações ficam liberadas após a aprovação do administrador.
          </div>
        )}

        {/* Erro de renderização numa tela fica contido nela: o menu segue de
            pé e a pessoa sai por ele. O `key` limpa o erro ao trocar de tela. */}
        <LimiteDeErro key={pathname} embutida>
          {/* A tela ainda não baixada (raro: o app já as busca em segundo
              plano depois do login) mostra o carregamento no lugar do
              conteúdo, sem derrubar menu e topbar. */}
          <Suspense fallback={<div className="carregando-tela" aria-busy="true"><span className="spinner" /></div>}>
            <Outlet />
          </Suspense>
        </LimiteDeErro>
      </main>

      <BotaoFlutuante />

      <Tutorial aberto={tutorialAberto} aoFechar={() => setTutorialAberto(false)} />

      {/* Era o modal `m-sair`, escrito no index.html. */}
      <Modal
        aberto={confirmarSaida}
        aoFechar={() => setConfirmarSaida(false)}
        larguraMaxima={340}
        centralizado
      >
        <div className="modal-emoji"><Icone nome="log-out" tamanho={30} /></div>
        <h3 className="modal-confirma-titulo">Sair do sistema?</h3>
        <p className="modal-confirma-texto">Você voltará para a tela de login.</p>
        <div className="modal-acoes">
          <button type="button" className="btn ghost" onClick={() => setConfirmarSaida(false)}>
            Cancelar
          </button>
          <button type="button" className="btn vermelho" onClick={sair}>
            Sair
          </button>
        </div>
      </Modal>
    </ProvedorNotificacoes>
  );
}
