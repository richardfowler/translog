import { useEffect, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';

import { BotaoFlutuante } from '@/components/layout/BotaoFlutuante';
import { Sidebar } from '@/components/layout/Sidebar';
import { Topbar } from '@/components/layout/Topbar';
import { Modal } from '@/components/ui/Modal';
import { useAuth } from '@/contexts/AuthContext';
import { ProvedorNotificacoes } from '@/contexts/NotificacoesContext';
import { itemPorCaminho } from '@/navegacao';
import { Tutorial } from '@/pages/tutorial/Tutorial';
import { Icone } from '@/components/layout/Icone';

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

  const [menuAberto, setMenuAberto] = useState(false);
  const [confirmarSaida, setConfirmarSaida] = useState(false);
  const [tutorialAberto, setTutorialAberto] = useState(false);

  // O tutorial abre sozinho no primeiro acesso; depois, só pelo menu. Os 900ms
  // são do original: dão tempo de a tela montar antes de a janela cobrir tudo.
  useEffect(() => {
    if (usuario?.tutorial_visto !== false) return;
    const t = setTimeout(() => setTutorialAberto(true), 900);
    return () => clearTimeout(t);
  }, [usuario?.tutorial_visto]);

  const titulo = itemPorCaminho(pathname)?.titulo ?? '';

  return (
    <ProvedorNotificacoes>
      <Topbar
        titulo={titulo}
        aoAlternarMenu={() => setMenuAberto((v) => !v)}
        aoAbrirPerfil={() => {
          /* o modal de perfil entra junto com a tela de Configurações */
        }}
        aoSair={() => setConfirmarSaida(true)}
      />

      <Sidebar
        aberto={menuAberto}
        aoFechar={() => setMenuAberto(false)}
        aoAbrirTutorial={() => setTutorialAberto(true)}
      />

      <main className="main">
        {/* Banner de conta pendente. No Vanilla ele vivia dentro do dashboard
            e era mostrado por `mostrarApp()`; como vale para o motorista em
            qualquer tela enquanto o cadastro não é aprovado, fica na moldura. */}
        {usuario?.perfil === 'motorista' && usuario.status === 'pendente' && (
          <div className="alerta aviso banner-pendente">
            ⏳ Seu cadastro está <strong>pendente de aprovação</strong>. Você já pode completar
            seus dados, mas algumas ações ficam liberadas após a aprovação do administrador.
          </div>
        )}

        <Outlet />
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
