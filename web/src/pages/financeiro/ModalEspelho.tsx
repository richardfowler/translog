import { useEffect, useState } from 'react';

import { CaixaUpload } from '@/components/ui/CaixaUpload';
import { CampoSelect, CampoTexto } from '@/components/ui/Campo';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/contexts/ToastContext';
import * as fin from '@/services/financeiro';
import * as motoristasApi from '@/services/motoristas';
import type { Motorista } from '@/types/motorista';
import type { ArquivoPreparado } from '@/utils/arquivos';
import { fCpf } from '@/utils/rotulos';

/** O escritório envia o PDF do espelho de pagamento para um motorista. */
export function ModalEspelho({
  aberto,
  aoFechar,
}: {
  aberto: boolean;
  aoFechar: () => void;
}) {
  const toast = useToast();
  const [motoristas, setMotoristas] = useState<Motorista[] | null>(null);
  const [idMotorista, setIdMotorista] = useState('');
  const [titulo, setTitulo] = useState('');
  const [arquivo, setArquivo] = useState<ArquivoPreparado | null>(null);
  const [erro, setErro] = useState('');
  const [salvando, setSalvando] = useState(false);

  useEffect(() => {
    if (!aberto) return;
    setTitulo('');
    setArquivo(null);
    setErro('');

    let vivo = true;
    setMotoristas(null);
    motoristasApi
      .listar({ limit: 500 })
      .then((r) => {
        if (!vivo) return;
        setMotoristas(r.dados);
        setIdMotorista(r.dados[0]?.id ?? '');
      })
      .catch((e: unknown) => {
        if (!vivo) return;
        setMotoristas([]);
        toast('erro', e instanceof Error ? e.message : 'Não consegui carregar os motoristas.');
      });
    return () => {
      vivo = false;
    };
  }, [aberto, toast]);

  async function enviar() {
    setErro('');
    if (!idMotorista || !titulo.trim() || !arquivo) {
      setErro('Selecione o motorista, o título e o arquivo PDF.');
      return;
    }
    setSalvando(true);
    try {
      await fin.enviarEspelho({
        id_motorista: idMotorista,
        titulo: titulo.trim(),
        arquivo_pdf: arquivo.dados,
      });
      toast('ok', 'Espelho enviado!');
      aoFechar();
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não consegui enviar o espelho.');
    } finally {
      setSalvando(false);
    }
  }

  return (
    <Modal aberto={aberto} aoFechar={aoFechar} titulo="Enviar espelho de pagamento" larguraMaxima={460}>
      <CampoSelect
        id="esp-mot"
        label="Motorista"
        value={idMotorista}
        onChange={(e) => setIdMotorista(e.target.value)}
      >
        {motoristas === null ? (
          <option value="">Carregando…</option>
        ) : (
          motoristas.map((m) => (
            <option key={m.id} value={m.id}>
              {m.nome} — {fCpf(m.cpf)}
            </option>
          ))
        )}
      </CampoSelect>

      <CampoTexto
        id="esp-titulo"
        label="Título"
        maxLength={120}
        placeholder="Ex.: Espelho 1ª quinzena de setembro"
        value={titulo}
        onChange={(e) => setTitulo(e.target.value)}
      />

      <CaixaUpload
        id="esp-arquivo"
        nomeDoTipo="Espelho"
        accept="application/pdf"
        aoReceber={(a) => {
          setArquivo(a);
          if (a) setErro('');
        }}
        aoErrar={(m) => setErro(m)}
      />

      {erro && <div className="alerta erro margem-topo-menor">{erro}</div>}

      <div className="modal-acoes">
        <button type="button" className="btn ghost" onClick={aoFechar}>
          Cancelar
        </button>
        <button
          type="button"
          className="btn primario"
          disabled={salvando}
          onClick={() => void enviar()}
        >
          {salvando ? 'Enviando…' : 'Enviar espelho'}
        </button>
      </div>
    </Modal>
  );
}
