import { useNavigate } from 'react-router-dom';

import { BuscaGlobal } from './BuscaGlobal';
import { Icone } from './Icone';
import { SinoNotificacoes } from './SinoNotificacoes';
import { useAuth } from '@/contexts/AuthContext';
import { useTema } from '@/hooks/useTema';
import { lPerfil } from '@/utils/rotulos';

/**
 * Barra do topo: busca, sino, tema, perfil e sair.
 *
 * O título da tela sai daqui no desktop — o espaço é da busca, e a tela já é
 * dita pelo item ativo do menu e pelo cabeçalho da própria página. No celular
 * ele volta, porque lá o menu está fechado e não sobra outra pista de onde a
 * pessoa está.
 */

const LOGO = '/img/logo-nexway-claro.png';

interface TopbarProps {
  titulo: string;
  aoAlternarMenu: () => void;
  aoAbrirPerfil: () => void;
  aoSair: () => void;
  /** Menu lateral reduzido a ícones (só no desktop). */
  menuReduzido: boolean;
  aoReduzirMenu: () => void;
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

export function Topbar({
  titulo,
  aoAlternarMenu,
  aoAbrirPerfil,
  aoSair,
  menuReduzido,
  aoReduzirMenu,
}: TopbarProps) {
  const { usuario } = useAuth();
  const navegar = useNavigate();
  const inicial = usuario?.nome?.[0]?.toUpperCase() ?? '';

  return (
    <header className="topbar">
      {/* No celular quem abre o menu é este botão, não o logo: o lockup da
          marca tem ~190px de largura a 30px de altura e sozinho comia metade
          da barra — medido, a barra pedia 486px numa tela de 375. A marca
          continua visível, dentro do próprio menu. */}
      <button
        type="button"
        className="btn-menu"
        onClick={aoAlternarMenu}
        aria-label="Abrir menu"
      >
        <Icone nome="menu" tamanho={20} />
      </button>

      {/* No desktop o menu não abre e fecha — ele encolhe. Reduzido, sobra
          só a coluna de ícones e o conteúdo ganha os 180px de largura que
          faltavam nas tabelas mais largas do sistema. */}
      <button
        type="button"
        className="btn-reduzir"
        onClick={aoReduzirMenu}
        aria-pressed={menuReduzido}
        aria-label={menuReduzido ? 'Expandir o menu lateral' : 'Reduzir o menu lateral'}
        title={menuReduzido ? 'Expandir o menu' : 'Reduzir o menu'}
      >
        <Icone nome={menuReduzido ? 'panel-left-open' : 'panel-left-close'} tamanho={18} />
      </button>

      {/* O logo leva ao Dashboard, como o da sidebar. Antes ele abria o menu —
          função que o botão ao lado já cumpre. */}
      <img
        onClick={() => navegar('/')}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            navegar('/');
          }
        }}
        role="button"
        tabIndex={0}
        aria-label="Imediato Nexway — ir para o Dashboard"
        src={LOGO}
        alt=""
        className="topbar-logo"
      />
      <span className="topbar-titulo">{titulo}</span>

      <BuscaGlobal />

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
          <span className="avatar">{inicial}</span>
          <span className="perfil-txt">
            <span className="perfil-nome">{usuario?.nome}</span>
            <span className="perfil-papel">{lPerfil(usuario?.perfil)}</span>
          </span>
          <span className="perfil-seta" aria-hidden="true">
            <Icone nome="chevron-right" tamanho={15} />
          </span>
        </div>

        <button type="button" className="btn-sair" onClick={aoSair} aria-label="Sair do sistema">
          <Icone nome="log-out" tamanho={17} />
          <span className="btn-sair-txt">Sair</span>
        </button>
      </div>
    </header>
  );
}
