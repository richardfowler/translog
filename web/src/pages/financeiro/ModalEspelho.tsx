import { useEffect, useState } from 'react';

import { Icone } from '@/components/layout/Icone';
import { CaixaUpload } from '@/components/ui/CaixaUpload';
import { CalendarioPeriodo } from '@/components/ui/CalendarioPeriodo';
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
  // O período que o espelho cobre, escolhido no calendário. O título segue o
  // período enquanto a pessoa não escrever outro por cima.
  const [de, setDe] = useState<string | null>(null);
  const [ate, setAte] = useState<string | null>(null);
  const [tituloAutomatico, setTituloAutomatico] = useState(true);
  const [arquivo, setArquivo] = useState<ArquivoPreparado | null>(null);
  const [erro, setErro] = useState('');
  const [salvando, setSalvando] = useState(false);

  useEffect(() => {
    if (!aberto) return;
    setTitulo(pedido ? `Espelho de ${periodoDoPedido(pedido)}` : '');
    setTituloAutomatico(true);
    // Vindo de um pedido, o período já é o que o motorista pediu.
    setDe(pedido?.periodo_inicio ?? null);
    setAte(pedido?.periodo_fim ?? null);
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

  function escolherPeriodo(d: string | null, a: string | null) {
    setDe(d);
    setAte(a);
    setErro('');
    if (tituloAutomatico && d) {
      setTitulo(a && a !== d ? `Espelho de ${br(d)} a ${br(a)}` : `Espelho de ${br(d)}`);
    }
  }

  async function enviar() {
    setErro('');
    if (!idMotorista || !titulo.trim() || !arquivo) {
      setErro('Selecione o motorista, o título e o arquivo PDF.');
      return;
    }
    if (!de) {
      setErro('Escolha no calendário o período do espelho.');
      return;
    }
    setSalvando(true);
    try {
      const espelho = await fin.enviarEspelho({
        id_motorista: idMotorista,
        titulo: titulo.trim(),
        arquivo_pdf: arquivo.dados,
        // Um dia só clicado vale como período de um dia.
        periodo_inicio: de,
        periodo_fim: ate ?? de,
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
    <Modal aberto={aberto} aoFechar={aoFechar} titulo="Enviar espelho de pagamento" larguraMaxima={480}>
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

      <div className="campo" role="group" aria-labelledby="esp-periodo-rotulo">
        <label id="esp-periodo-rotulo">Período do espelho</label>
        <CalendarioPeriodo de={de} ate={ate} aoEscolher={escolherPeriodo} />
        <p className={`periodo-escolhido${de ? ' pronto' : ''}`}>
          {de ? (
            <>
              <Icone nome="check" tamanho={15} />
              {ate && ate !== de ? (
                <>
                  De <strong>{br(de)}</strong> a <strong>{br(ate)}</strong>
                </>
              ) : (
                <>
                  Dia <strong>{br(de)}</strong> — clique em outro dia para fechar um período
                </>
              )}
            </>
          ) : (
            'Clique no primeiro e no último dia.'
          )}
        </p>
      </div>

      <CampoTexto
        id="esp-titulo"
        label="Título"
        maxLength={120}
        placeholder="Ex.: Espelho 1ª quinzena de setembro"
        value={titulo}
        onChange={(e) => {
          setTitulo(e.target.value);
          setTituloAutomatico(false);
        }}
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
