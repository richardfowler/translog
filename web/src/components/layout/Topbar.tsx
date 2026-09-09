import { Icone } from './Icone';
import { SinoNotificacoes } from './SinoNotificacoes';
import { useAuth } from '@/contexts/AuthContext';

/**
 * Barra do topo: logo que abre o menu no celular, título da tela, sino,
 * atalho para o perfil e o botão de sair.
 *
 * O título vem da URL atual (via navegacao.ts) em vez de ser escrito na mão
 * por `ir()` a cada troca de tela.
 */

const LOGO = '/img/logo-nexway-claro.png';

interface TopbarProps {
  titulo: string;
  aoAlternarMenu: () => void;
  aoAbrirPerfil: () => void;
  aoSair: () => void;
}

export function Topbar({ titulo, aoAlternarMenu, aoAbrirPerfil, aoSair }: TopbarProps) {
  const { usuario } = useAuth();
  const inicial = usuario?.nome?.[0]?.toUpperCase() ?? '';

  return (
    <header className="topbar">
      <img
        onClick={aoAlternarMenu}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            aoAlternarMenu();
          }
        }}
        role="button"
        tabIndex={0}
        aria-label="Abrir menu"
        src={LOGO}
        alt="Logo"
        className="topbar-logo"
      />
      <span className="topbar-titulo">{titulo}</span>

      <div className="topbar-right">
        <SinoNotificacoes />

        <div
          className="perfil-trigger"
          onClick={aoAbrirPerfil}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              aoAbrirPerfil();
            }
          }}
          role="button"
          tabIndex={0}
        >
          <span className="topbar-nome">{usuario?.nome}</span>
          <div className="avatar">{inicial}</div>
        </div>

        <button type="button" className="btn-sair" onClick={aoSair}>
          <Icone nome="log-out" /> Sair
        </button>
      </div>
    </header>
  );
}
