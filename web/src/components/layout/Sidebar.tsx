import { NavLink } from 'react-router-dom';

import { Icone } from './Icone';
import { useAuth } from '@/contexts/AuthContext';
import { menuDoUsuario } from '@/navegacao';

/**
 * Menu lateral. Mesmo markup e mesmas classes do `<nav class="sidebar">` do
 * HTML antigo, então o CSS de legado.css continua valendo sem ajuste.
 *
 * Duas mudanças de arquitetura, nenhuma de comportamento:
 * - os itens vêm da lista em navegacao.ts, já filtrados por perfil e
 *   permissão, em vez de estarem escritos no HTML com `.admin-only` /
 *   `.motorista-only` e escondidos por JavaScript depois;
 * - o item ativo é decidido pelo NavLink olhando a URL, e não comparando o
 *   texto do atributo onclick como fazia o `ir()`.
 */

const LOGO = '/img/logo-nexway-claro.png';

interface SidebarProps {
  aberto: boolean;
  aoFechar: () => void;
  aoAbrirTutorial: () => void;
}

export function Sidebar({ aberto, aoFechar, aoAbrirTutorial }: SidebarProps) {
  const { ehMotorista, pode } = useAuth();
  const itens = menuDoUsuario(ehMotorista, pode);

  return (
    <>
      <nav className={`sidebar${aberto ? ' aberto' : ''}`}>
        {/* O arquivo do logo já É o lockup completo, com a palavra "imediato
            nexway" desenhada dentro dele. O <div class="sidebar-nome"> que
            ficava ao lado repetia a marca em texto e disputava os 182px que
            sobravam da coluna: as duas linhas viravam quatro, espremidas.
            Ficou só o descritor, embaixo e na largura inteira. */}
        <div className="sidebar-logo">
          <img src={LOGO} alt="imediato nexway" className="sidebar-logo-img" />
          <div className="sidebar-sub">Sistema de Logística</div>
        </div>

        <ul className="menu">
          {itens.map((item) => (
            <li key={item.caminho}>
              <NavLink
                to={item.caminho}
                end={item.caminho === '/'}
                className={({ isActive }) => `mi${isActive ? ' ativo' : ''}`}
                onClick={aoFechar}
              >
                <Icone nome={item.icone} />
                {item.rotulo}
              </NavLink>
            </li>
          ))}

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
              <Icone nome="help-circle" />
              Como usar o sistema
            </a>
          </li>
        </ul>

        <div className="sidebar-footer">TransLog v3 · imediato nexway</div>
      </nav>

      {/* Escurece o conteúdo quando o menu abre no celular. */}
      <div className={`sidebar-overlay${aberto ? ' visivel' : ''}`} onClick={aoFechar} />
    </>
  );
}
