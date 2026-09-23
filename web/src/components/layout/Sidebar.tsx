import { NavLink, useLocation, useNavigate } from 'react-router-dom';

import { AbaAtiva } from './AbaAtiva';
import { Icone } from './Icone';
import { useAuth } from '@/contexts/AuthContext';
import { useNotificacoes } from '@/contexts/NotificacoesContext';
import { menuDoUsuario } from '@/navegacao';

/**
 * Menu lateral.
 *
 * Os itens vêm de `menuDoUsuario()`, já filtrados por perfil e permissão —
 * esta tela NÃO recria essa regra. Esconder um item nunca protegeu nada de
 * qualquer forma: quem bloqueia é o middleware `exigir()` em cada rota.
 *
 * O contador ao lado do item conta notificações não lidas daquela seção. É
 * dado real, vindo do mesmo `/notificacoes` que alimenta o sino, e por isso
 * um item sem pendência simplesmente não ganha contador.
 */

const LOGO = '/img/logo-nexway-claro.png';

interface SidebarProps {
  aberto: boolean;
  aoFechar: () => void;
  aoAbrirTutorial: () => void;
}

export function Sidebar({ aberto, aoFechar, aoAbrirTutorial }: SidebarProps) {
  const { ehMotorista, pode } = useAuth();
  const { porCaminho } = useNotificacoes();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const itens = menuDoUsuario(ehMotorista, pode);

  return (
    <>
      <nav className={`sidebar${aberto ? ' aberto' : ''}`}>
        <AbaAtiva caminho={pathname} />

        <div className="sidebar-logo">
          {/* O arquivo do logo já É o lockup completo, com "imediato nexway"
              desenhado dentro. Havia abaixo dele um segundo bloco escrito
              "Nexway · Sistema de Logística", que repetia metade da marca em
              texto e levava ao mesmo lugar: duas portas para o Dashboard,
              coladas, uma delas escrevendo o nome errado da empresa.

              Ficou só o logo, e ele leva ao Dashboard — a convenção que quase
              todo sistema segue, e a primeira coisa que as pessoas tentam
              antes de procurar "Início" no menu. Botão de verdade, para
              funcionar no teclado. */}
          <button
            type="button"
            className="sidebar-logo-link"
            /* A luz atrás do logo segue o mouse (casca.css, "Luz do logo"). */
            onMouseMove={(e) => {
              const r = e.currentTarget.getBoundingClientRect();
              e.currentTarget.style.setProperty('--luz-x', `${((e.clientX - r.left) / r.width) * 100}%`);
              e.currentTarget.style.setProperty('--luz-y', `${((e.clientY - r.top) / r.height) * 100}%`);
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.removeProperty('--luz-x');
              e.currentTarget.style.removeProperty('--luz-y');
            }}
            onClick={() => {
              aoFechar();
              navigate('/');
            }}
            aria-label="Imediato Nexway — ir para o Dashboard"
          >
            <img src={LOGO} alt="" className="sidebar-logo-img" />
          </button>
        </div>

        <ul className="menu">
          {itens.map((item) => {
            const pendentes = porCaminho[item.caminho] ?? 0;
            return (
              <li key={item.caminho}>
                <NavLink
                  to={item.caminho}
                  end={item.caminho === '/'}
                  className={({ isActive }) => `mi${isActive ? ' ativo' : ''}`}
                  onClick={aoFechar}
                  /* Com o menu reduzido sobra só o ícone; o título nativo é
                     o que devolve o nome da tela a quem passa o mouse. */
                  title={item.rotulo}
                >
                  <Icone nome={item.icone} />
                  {/* O rótulo precisa de um elemento próprio: com o menu
                      reduzido a ícones, texto solto não teria como sumir. */}
                  <span className="mi-txt">{item.rotulo}</span>
                  {pendentes > 0 && (
                    <span
                      className="mi-contador"
                      aria-label={`${pendentes} não lida(s)`}
                    >
                      {pendentes > 9 ? '9+' : pendentes}
                    </span>
                  )}
                </NavLink>
              </li>
            );
          })}

          {/* Último item do menu para os dois perfis, como no original. Não é
              uma tela: abre o tutorial guiado por cima do que estiver aberto. */}
          <li>
            <a
              className="mi"
              role="button"
              tabIndex={0}
              onClick={() => {
                aoFechar();
                aoAbrirTutorial();
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  aoFechar();
                  aoAbrirTutorial();
                }
              }}
            >
              <Icone nome="circle-help" />
              <span className="mi-txt">Como usar o sistema</span>
            </a>
          </li>
        </ul>

        {/* Suporte. O destino é a tela de Feedbacks, que é por onde o
            atendimento realmente acontece hoje — não um chat que não existe.
            O motorista abre "Dúvidas", que é a dele. */}
        <div className="sidebar-suporte">
          <div className="suporte-topo">
            <span className="suporte-ic" aria-hidden="true">
              <Icone nome="circle-help" tamanho={17} />
            </span>
            <span>
              <span className="suporte-titulo">Precisa de ajuda?</span>
              <span className="suporte-sub">Fale com a gente por aqui.</span>
            </span>
          </div>
          <button
            type="button"
            className="suporte-botao"
            onClick={() => {
              aoFechar();
              navigate(ehMotorista ? '/duvidas' : '/feedbacks');
            }}
          >
            Suporte
            <Icone nome="chevron-right" tamanho={15} />
          </button>
        </div>

        <div className="sidebar-footer">TransLog v3 · imediato nexway</div>
      </nav>

      {/* Escurece o conteúdo quando o menu abre no celular. */}
      <div className={`sidebar-overlay${aberto ? ' visivel' : ''}`} onClick={aoFechar} />
    </>
  );
}
