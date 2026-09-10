import { Icone } from './Icone';
import { SinoNotificacoes } from './SinoNotificacoes';
import { useAuth } from '@/contexts/AuthContext';
import { useTema } from '@/hooks/useTema';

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

/**
 * O botão de tema. Alterna claro/escuro a partir do que está na tela agora,
 * de modo que a primeira batida faz sempre o que o ícone promete, mesmo
 * quando a preferência ainda é "sistema".
 *
 * O ícone mostra o DESTINO, não o estado atual — no claro aparece a lua
 * ("clique para escurecer"), no escuro o sol. É a convenção que a maioria
 * dos sistemas usa; o `aria-label` diz a mesma coisa por extenso, porque
 * sozinho o ícone é ambíguo para quem chega pelo leitor de tela.
 */
function BotaoTema() {
  const { efetivo, alternar } = useTema();
  const vaiPara = efetivo === 'escuro' ? 'claro' : 'escuro';

  return (
    <button
      type="button"
      className="botao-tema"
      onClick={alternar}
      aria-label={`Mudar para o tema ${vaiPara}`}
      title={`Mudar para o tema ${vaiPara}`}
    >
      <Icone nome={efetivo === 'escuro' ? 'sun' : 'moon'} tamanho={18} />
    </button>
  );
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
        <BotaoTema />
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
