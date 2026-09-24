import { NavLink, useNavigate } from 'react-router-dom';

import { Icone } from './Icone';
import { useAuth } from '@/contexts/AuthContext';
import { useNotificacoes } from '@/contexts/NotificacoesContext';
import { menuDoUsuario } from '@/navegacao';

/**
 * Menu lateral, no desenho de painel de administração: itens agrupados por
 * assunto, com título de grupo, e o item ativo marcado por uma pílula com
 * barra de destaque — sem a aba recortada que saía da sidebar.
 *
 * Os grupos e itens vêm de `menuDoUsuario()`, já filtrados por perfil e
 * permissão — esta tela NÃO recria essa regra. Esconder um item nunca
 * protegeu nada: quem bloqueia é o middleware `exigir()` em cada rota.
 *
 * O contador ao lado do item conta notificações não lidas daquela seção,
 * vindas do mesmo `/notificacoes` que alimenta o sino.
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
  const grupos = menuDoUsuario(ehMotorista, pode);

  return (
    <>
      <nav className={`sidebar${aberto ? ' aberto' : ''}`} aria-label="Menu principal">
        <div className="sidebar-logo">
          {/* O logo leva ao Dashboard. Botão de verdade, para o teclado. */}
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
        </div>

        <div className="menu">
          {grupos.map((grupo) => (
            <div className="menu-grupo" key={grupo.titulo}>
              <div className="menu-grupo-titulo">{grupo.titulo}</div>
              <ul>
                {grupo.itens.map((item) => {
                  const pendentes = porCaminho[item.caminho] ?? 0;
                  return (
                    <li key={item.caminho}>
                      <NavLink
                        to={item.caminho}
                        end={item.caminho === '/'}
                        className={({ isActive }) => `mi${isActive ? ' ativo' : ''}`}
                        onClick={aoFechar}
                        /* Com o menu reduzido sobra só o ícone; o título
                           nativo devolve o nome a quem passa o mouse. */
                        title={item.rotulo}
                      >
                        <Icone nome={item.icone} />
                        <span className="mi-txt">{item.rotulo}</span>
                        {pendentes > 0 && (
                          <span className="mi-contador" aria-label={`${pendentes} não lida(s)`}>
                            {pendentes > 9 ? '9+' : pendentes}
                          </span>
                        )}
                      </NavLink>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}

          {/* Não é uma tela: abre o tutorial guiado por cima do que estiver aberto. */}
          <div className="menu-grupo">
            <ul>
              <li>
                <button
                  type="button"
                  className="mi"
                  title="Como usar o sistema"
                  onClick={() => {
                    aoFechar();
                    aoAbrirTutorial();
                  }}
                >
                  <Icone nome="circle-help" />
                  <span className="mi-txt">Como usar o sistema</span>
                </button>
              </li>
            </ul>
          </div>
        </div>

        {/* Suporte: o atendimento acontece em Feedbacks; o motorista abre Dúvidas. */}
        <button
          type="button"
          className="sidebar-suporte"
          title="Suporte"
          onClick={() => {
            aoFechar();
            navigate(ehMotorista ? '/duvidas' : '/feedbacks');
          }}
        >
          <span className="suporte-ic" aria-hidden="true">
            <Icone nome="headset" tamanho={17} />
          </span>
          <span className="suporte-txt">
            <span className="suporte-titulo">Precisa de ajuda?</span>
            <span className="suporte-sub">Fale com o suporte</span>
          </span>
          <span className="suporte-seta" aria-hidden="true">
            <Icone nome="chevron-right" tamanho={15} />
          </span>
        </button>

        <div className="sidebar-footer">TransLog v3 · imediato nexway</div>
      </nav>

      {/* Escurece o conteúdo quando o menu abre no celular. */}
      <div className={`sidebar-overlay${aberto ? ' visivel' : ''}`} onClick={aoFechar} />
    </>
  );
}
