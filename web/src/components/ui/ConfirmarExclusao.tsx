import { useState } from 'react';

import { Icone } from '@/components/layout/Icone';
import { Modal } from '@/components/ui/Modal';

/**
 * Confirmação de exclusão definitiva (feedback, ocorrência). O botão vermelho
 * só libera depois da marca de "entendo que não tem volta" — mesma regra da
 * exclusão de motorista.
 *
 * Quem abre passa `key` com o id do registro, para a janela nascer limpa.
 */
export function ConfirmarExclusao({
  titulo,
  texto,
  aoFechar,
  aoConfirmar,
}: {
  titulo: string;
  texto: string;
  aoFechar: () => void;
  /** Deve lançar em caso de erro; a mensagem aparece dentro da janela. */
  aoConfirmar: () => Promise<void>;
}) {
  const [entendeu, setEntendeu] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState('');

  async function confirmar() {
    setErro('');
    setEnviando(true);
    try {
      await aoConfirmar();
      aoFechar();
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não consegui excluir.');
    } finally {
      setEnviando(false);
    }
  }

  return (
    <Modal aberto aoFechar={aoFechar} larguraMaxima={400} centralizado>
      <div className="modal-emoji"><Icone nome="trash-2" tamanho={30} /></div>
      <h3 className="modal-confirma-titulo">{titulo}</h3>
      <p className="modal-confirma-texto">{texto}</p>
      <label className="confirma-marca">
        <input type="checkbox" checked={entendeu} onChange={(e) => setEntendeu(e.target.checked)} />
        <span>Entendo que a exclusão é definitiva</span>
      </label>
      {erro && <div className="alerta erro">{erro}</div>}
      <div className="modal-acoes">
        <button type="button" className="btn ghost" onClick={aoFechar}>
          Cancelar
        </button>
        <button
          type="button"
          className="btn vermelho"
          disabled={!entendeu || enviando}
          onClick={() => void confirmar()}
        >
          {enviando ? 'Excluindo…' : 'Excluir'}
        </button>
      </div>
    </Modal>
  );
}
