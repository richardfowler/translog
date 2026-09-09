import { useState, type ReactNode } from 'react';

import { CampoArea } from '@/components/ui/Campo';
import { Modal } from '@/components/ui/Modal';

/**
 * O motivo de uma recusa — era o `abrirMotivoReprovacao({nome, oQue})` do
 * app.js, com o modal `m-reprovar` compartilhado por quem precisasse dele:
 * a foto do cartão, o comprovante do treinamento e o ajuste de faturamento.
 *
 * O mínimo de 5 caracteres é do original e existe por um motivo prático:
 * "não serve" não diz nada a quem precisa corrigir.
 */
export function MotivoRecusa({
  aberto,
  titulo,
  sub,
  rotulo = 'Motivo',
  placeholder,
  textoOk = 'Reprovar',
  mensagemMinimo = 'Escreva o motivo — o motorista precisa saber o que corrigir.',
  aoFechar,
  aoConfirmar,
}: {
  aberto: boolean;
  titulo: string;
  sub?: ReactNode;
  rotulo?: string;
  placeholder?: string;
  textoOk?: string;
  mensagemMinimo?: string;
  aoFechar: () => void;
  aoConfirmar: (motivo: string) => void;
}) {
  const [motivo, setMotivo] = useState('');
  const [erro, setErro] = useState('');

  function confirmar() {
    const texto = motivo.trim();
    if (texto.length < 5) {
      setErro(mensagemMinimo);
      return;
    }
    setMotivo('');
    setErro('');
    aoConfirmar(texto);
  }

  function fechar() {
    setMotivo('');
    setErro('');
    aoFechar();
  }

  return (
    <Modal aberto={aberto} aoFechar={fechar} titulo={titulo}>
      {sub && <p className="texto-modal-nota">{sub}</p>}

      <CampoArea
        id="rep-motivo"
        label={rotulo}
        rows={3}
        autoFocus
        placeholder={placeholder}
        value={motivo}
        onChange={(e) => {
          setMotivo(e.target.value);
          setErro('');
        }}
        erro={erro || null}
      />

      <div className="modal-acoes">
        <button type="button" className="btn ghost" onClick={fechar}>
          Cancelar
        </button>
        <button type="button" className="btn vermelho" onClick={confirmar}>
          {textoOk}
        </button>
      </div>
    </Modal>
  );
}
