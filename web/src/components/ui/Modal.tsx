import { useEffect, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

import { Icone } from '@/components/layout/Icone';

/**
 * Modal do TransLog.
 *
 * O HTML antigo tinha os 28 modais escritos direto no index.html, todos com
 * `style="display:none"`, e `abrirModal(id)` / `fecharModal(id)` trocando o
 * display e travando o scroll do body. Aqui o modal existe só enquanto está
 * aberto, e quem o abre é a tela que precisa dele.
 *
 * Mantidos do original: as classes `.modal-overlay`, `.modal`, `.modal-h` e
 * `.modal-acoes` (a aparência vem toda do CSS existente), o travamento do
 * scroll do body e o fechar clicando no fundo — que era o `fecharSe(event,id)`.
 *
 * Acrescentado, porque o original não tinha e custa pouco: Escape fecha, e o
 * modal é anunciado como diálogo para leitores de tela.
 */

export interface ModalProps {
  aberto: boolean;
  aoFechar: () => void;
  /** Cabeçalho com título e o X. Sem título, o modal não desenha o cabeçalho. */
  titulo?: ReactNode;
  /** `style="max-width:340px"` e afins que apareciam em vários modais. */
  larguraMaxima?: number;
  /** Centraliza o conteúdo, como nos modais de confirmação. */
  centralizado?: boolean;
  className?: string;
  children: ReactNode;
}

export function Modal({
  aberto,
  aoFechar,
  titulo,
  larguraMaxima,
  centralizado = false,
  className = '',
  children,
}: ModalProps) {
  // Trava o scroll do fundo enquanto o modal está aberto — era o
  // `document.body.style.overflow = 'hidden'` do abrirModal().
  useEffect(() => {
    if (!aberto) return;
    const anterior = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = anterior;
    };
  }, [aberto]);

  useEffect(() => {
    if (!aberto) return;
    const aoTeclar = (e: KeyboardEvent) => {
      if (e.key === 'Escape') aoFechar();
    };
    document.addEventListener('keydown', aoTeclar);
    return () => document.removeEventListener('keydown', aoTeclar);
  }, [aberto, aoFechar]);

  if (!aberto) return null;

  const estilo: React.CSSProperties = {};
  if (larguraMaxima) estilo.maxWidth = larguraMaxima;
  if (centralizado) estilo.textAlign = 'center';

  return createPortal(
    <div
      className="modal-overlay"
      // Só o clique no próprio fundo fecha; clique dentro do modal não.
      onClick={(e) => {
        if (e.target === e.currentTarget) aoFechar();
      }}
    >
      <div className={`modal ${className}`.trim()} style={estilo} role="dialog" aria-modal="true">
        {titulo ? (
          <div className="modal-h">
            <h3>{titulo}</h3>
            <button type="button" className="btn-x" onClick={aoFechar} aria-label="Fechar">
              <Icone nome="x" tamanho={16} />
            </button>
          </div>
        ) : null}
        {children}
      </div>
    </div>,
    document.body
  );
}

/**
 * Modal de confirmação — o `confirmarAcao({...})` do app.js, que existia para
 * substituir o `confirm()` nativo do navegador. Mesmos textos padrão.
 */
export interface ConfirmacaoProps {
  aberto: boolean;
  aoFechar: () => void;
  aoConfirmar: () => void;
  titulo?: string;
  texto?: ReactNode;
  /** Nome do ícone no registro do `<Icone>`. Era um emoji escrito à mão. */
  icone?: string;
  textoOk?: string;
  /** Pinta o botão de confirmar de vermelho, para ação destrutiva. */
  perigo?: boolean;
}

export function Confirmacao({
  aberto,
  aoFechar,
  aoConfirmar,
  titulo = 'Confirmar ação?',
  texto = '',
  icone = 'circle-help',
  textoOk = 'Confirmar',
  perigo = false,
}: ConfirmacaoProps) {
  return (
    <Modal aberto={aberto} aoFechar={aoFechar} larguraMaxima={380} centralizado>
      <div className={`modal-emoji${perigo ? ' perigo' : ''}`}>
        <Icone nome={icone} tamanho={30} />
      </div>
      <h3 className="modal-confirma-titulo">{titulo}</h3>
      {texto ? <p className="modal-confirma-texto">{texto}</p> : null}
      <div className="modal-acoes">
        <button type="button" className="btn ghost" onClick={aoFechar}>
          Cancelar
        </button>
        <button
          type="button"
          className={`btn ${perigo ? 'vermelho' : 'primario'}`}
          onClick={() => {
            aoConfirmar();
            aoFechar();
          }}
        >
          {textoOk}
        </button>
      </div>
    </Modal>
  );
}
