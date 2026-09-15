import { NavLink, useNavigate } from 'react-router-dom';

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
  const itens = menuDoUsuario(ehMotorista, pode);

  return (
    <>
      <nav className={`sidebar${aberto ? ' aberto' : ''}`}>
        <div className="sidebar-logo">
          {/* O arquivo do logo já É o lockup completo, com a palavra
              "imediato nexway" desenhada dentro. Por isso o bloco abaixo diz
              "Nexway" e não repete a marca inteira em texto. */}
          {/* O logo leva ao Dashboard. É a convenção que quase todo sistema
              segue, e a primeira coisa que as pessoas tentam antes de procurar
              "Início" no menu. Botão de verdade, para funcionar no teclado. */}
          <button
            type="button"
            className="sidebar-logo-link"
            onClick={() => {
              aoFechar();
              navigate('/');
            }}
            aria-label="Imediato Nexway — ir para o Dashboard"
          >
            <img src={LOGO} alt="" className="sidebar-logo-img" />
          </button>

          <button
            type="button"
            className="marca-bloco"
            onClick={() => {
              aoFechar();
              navigate('/');
            }}
            aria-label="Ir para o Dashboard"
          >
            <span className="marca-txt">
              <span className="marca-nome">Nexway</span>
              <span className="marca-sub">Sistema de Logística</span>
            </span>
            <span className="marca-seta" aria-hidden="true">
              <Icone nome="chevron-right" tamanho={15} />
            </span>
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
                >
                  <Icone nome={item.icone} />
                  {item.rotulo}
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
              Como usar o sistema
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
