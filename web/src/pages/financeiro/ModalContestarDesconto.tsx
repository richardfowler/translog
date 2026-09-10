import { useState } from 'react';

import { CampoArea } from '@/components/ui/Campo';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/contexts/ToastContext';
import * as fin from '@/services/financeiro';
import type { Desconto } from '@/services/financeiro';

/** O motorista discorda de um desconto e escreve o porquê. */
export function ModalContestarDesconto({
  desconto,
  aoFechar,
  aoEnviar,
}: {
  desconto: Desconto | null;
  aoFechar: () => void;
  aoEnviar: () => void | Promise<void>;
}) {
  const toast = useToast();
  const [texto, setTexto] = useState('');
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);

  function fechar() {
    setTexto('');
    setErro('');
    aoFechar();
  }

  async function enviar() {
    if (!desconto) return;
    setErro('');
    setEnviando(true);
    try {
      await fin.contestarDesconto(desconto.id, texto.trim());
      toast('ok', 'Contestação enviada.');
      fechar();
      await aoEnviar();
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não consegui enviar.');
    } finally {
      setEnviando(false);
    }
  }

  return (
    <Modal
      aberto={desconto !== null}
      aoFechar={fechar}
      titulo="Não concordo com este desconto"
      larguraMaxima={460}
    >
      <p className="texto-secundario texto-menor margem-baixo-menor">{desconto?.descricao}</p>

      <CampoArea
        id="mcd-texto"
        label="Explique o motivo"
        rows={4}
        maxLength={1000}
        placeholder="Conte o que aconteceu, para o financeiro entender…"
        value={texto}
        onChange={(e) => setTexto(e.target.value)}
      />

      {erro && <div className="alerta erro">{erro}</div>}

      <div className="modal-acoes">
        <button type="button" className="btn ghost" onClick={fechar}>
          Cancelar
        </button>
        <button
          type="button"
          className="btn primario"
          disabled={enviando}
          onClick={() => void enviar()}
        >
          {enviando ? 'Enviando…' : 'Enviar'}
        </button>
      </div>
    </Modal>
  );
}
