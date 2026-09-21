import { useEffect, useState } from 'react';

import { CaixaUpload } from '@/components/ui/CaixaUpload';
import { CampoSelect, CampoTexto } from '@/components/ui/Campo';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/contexts/ToastContext';
import * as fin from '@/services/financeiro';
import * as motoristasApi from '@/services/motoristas';
import type { Motorista } from '@/types/motorista';
import type { ArquivoPreparado } from '@/utils/arquivos';
import { mesPorExtenso } from '@/utils/formato';

/** "2026-08-15" → "15/08/2026". */
const br = (d?: string | null) => (d ? String(d).split('-').reverse().join('/') : '');

/** Como chamar o período do pedido — por dias, ou pelo mês nos pedidos antigos. */
function periodoDoPedido(p: { periodo_inicio?: string | null; periodo_fim?: string | null; referencia: string }): string {
  if (p.periodo_inicio && p.periodo_fim) return `${br(p.periodo_inicio)} a ${br(p.periodo_fim)}`;
  return mesPorExtenso(p.referencia);
}
import { fCpf } from '@/utils/rotulos';

/**
 * O escritório envia o PDF do espelho de pagamento para um motorista.
 *
 * Quando vem de um PEDIDO do motorista, o modal já chega com o destinatário
 * e o título prontos, e o motorista não pode ser trocado: o arquivo anexado
 * ali responde àquele pedido, e trocar o destino no meio do caminho é o
 * jeito mais fácil de mandar o pagamento de um para a tela de outro.
 */
export function ModalEspelho({
  aberto,
  aoFechar,
  pedido,
  aoEnviar,
}: {
  aberto: boolean;
  aoFechar: () => void;
  /** Pedido que este envio responde. */
  pedido?: {
    id_motorista: string;
    motorista_nome?: string;
    referencia: string;
    periodo_inicio?: string | null;
    periodo_fim?: string | null;
  } | null;
  /** Chamado com o espelho recém-criado, para quem precisa ligá-lo ao pedido. */
  aoEnviar?: (espelho: { id: string }) => void | Promise<void>;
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
    setTitulo(pedido ? `Espelho de ${periodoDoPedido(pedido)}` : '');
    setArquivo(null);
    setErro('');

    // Vindo de um pedido, o destinatário já está decidido: nem carrega a
    // lista de motoristas, que são 500 nomes para escolher um só.
    if (pedido) {
      setIdMotorista(pedido.id_motorista);
      setMotoristas(null);
      return;
    }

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
  }, [aberto, pedido, toast]);

  async function enviar() {
    setErro('');
    if (!idMotorista || !titulo.trim() || !arquivo) {
      setErro('Selecione o motorista, o título e o arquivo PDF.');
      return;
    }
    setSalvando(true);
    try {
      const espelho = await fin.enviarEspelho({
        id_motorista: idMotorista,
        titulo: titulo.trim(),
        arquivo_pdf: arquivo.dados,
      });
      // Ligar o espelho ao pedido é parte do envio: se falhar, o arquivo já
      // está no ar e quem chamou precisa saber que o pedido continua aberto.
      if (aoEnviar) await aoEnviar(espelho);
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
      {pedido ? (
        <div className="alerta info margem-baixo-menor">
          Respondendo ao pedido de <strong>{pedido.motorista_nome || 'motorista'}</strong> para o
          período de <strong>{periodoDoPedido(pedido)}</strong>.
        </div>
      ) : (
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
      )}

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
