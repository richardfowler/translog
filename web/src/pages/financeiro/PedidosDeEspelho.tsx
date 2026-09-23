import { useCallback, useEffect, useState } from 'react';

import { Icone } from '@/components/layout/Icone';
import { CampoArea } from '@/components/ui/Campo';
import { Badge } from '@/components/ui/Estado';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/contexts/ToastContext';
import * as fin from '@/services/financeiro';
import type { SolicitacaoEspelho } from '@/services/financeiro';
import { fData, mesPorExtenso } from '@/utils/formato';

/** "2026-08-15" → "15/08/2026", sem passar por Date (e sem fuso no meio). */
const br = (d?: string | null) => (d ? String(d).split('-').reverse().join('/') : '');

/** O período pedido, do jeito que o motorista escolheu. Pedido antigo só tem mês. */
function periodoDoPedido(p: { periodo_inicio?: string | null; periodo_fim?: string | null; referencia: string }): string {
  if (p.periodo_inicio && p.periodo_fim) return `${br(p.periodo_inicio)} a ${br(p.periodo_fim)}`;
  return mesPorExtenso(p.referencia);
}
import { ModalEspelho } from './ModalEspelho';

/**
 * Os pedidos de espelho que chegaram do motorista, na tela do financeiro.
 *
 * Só aparece quando há pedido — tela de dinheiro cheia de bloco vazio é tela
 * que ninguém lê. Com pedidos em aberto, ele vem antes da lista de
 * fechamentos: é a fila de alguém esperando resposta.
 *
 * Responder é ou anexar o PDF (e o pedido fecha junto com o envio) ou recusar
 * dizendo por quê. Recusar sem motivo o servidor não aceita: "não" sem razão
 * devolve o motorista para o WhatsApp, que é exatamente o que este bloco veio
 * substituir.
 */
export function PedidosDeEspelho({ aoResponder }: { aoResponder?: () => void }) {
  const toast = useToast();
  const [lista, setLista] = useState<SolicitacaoEspelho[] | null>(null);
  const [verRespondidos, setVerRespondidos] = useState(false);
  const [enviando, setEnviando] = useState<SolicitacaoEspelho | null>(null);
  const [recusando, setRecusando] = useState<SolicitacaoEspelho | null>(null);

  const carregar = useCallback(async () => {
    try {
      setLista(await fin.solicitacoesEspelho());
    } catch {
      // Um bloco auxiliar não pode derrubar a tela do financeiro.
      setLista([]);
    }
  }, []);

  useEffect(() => {
    void carregar();
  }, [carregar]);

  const pendentes = (lista ?? []).filter((p) => p.status === 'pendente');
  const respondidos = (lista ?? []).filter((p) => p.status !== 'pendente');
  const visiveis = verRespondidos ? respondidos : pendentes;

  if (!lista || (pendentes.length === 0 && respondidos.length === 0)) return null;

  return (
    <div className="bloco">
      <div className="bloco-titulo-linha">
        <div className="bloco-titulo">
          <Icone nome="mailbox" /> Pedidos de espelho
          {pendentes.length > 0 && <span className="tab-cont">{pendentes.length}</span>}
        </div>
        {respondidos.length > 0 && (
          <button
            type="button"
            className="btn ghost sm"
            onClick={() => setVerRespondidos((v) => !v)}
          >
            {verRespondidos ? '‹ Ver os pendentes' : 'Ver os respondidos'}
          </button>
        )}
      </div>

      {visiveis.length === 0 ? (
        <p className="texto-secundario">
          {verRespondidos ? 'Nenhum pedido respondido ainda.' : 'Nenhum pedido aguardando resposta.'}
        </p>
      ) : (
        <div className="cards">
          {visiveis.map((p) => (
            <div className="card" key={p.id}>
              <div className="card-h">
                <div>
                  <div className="card-nome">
                    <Icone nome="users" tamanho={13} /> {p.motorista_nome || 'Motorista'}
                  </div>
                  {/* O texto vai num <span>: `.card-sub` é flex, e texto solto
                      com <strong> dentro virava colunas no celular. */}
                  <div className="card-sub">
                    <span>
                      Espelho de <strong>{periodoDoPedido(p)}</strong> · pedido em{' '}
                      {fData(p.criado_em)}
                    </span>
                  </div>
                </div>
                <Badge
                  status={
                    p.status === 'pendente'
                      ? 'pendente'
                      : p.status === 'atendida'
                        ? 'aprovado'
                        : 'reprovado'
                  }
                >
                  {p.status === 'pendente'
                    ? 'Aguardando'
                    : p.status === 'atendida'
                      ? 'Atendido'
                      : 'Recusado'}
                </Badge>
              </div>

              {p.observacao && (
                <p className="texto-modal-nota margem-topo-pequena">“{p.observacao}”</p>
              )}
              {p.resposta && (
                <p className="texto-modal-nota margem-topo-pequena">
                  <strong>Resposta:</strong> {p.resposta}
                </p>
              )}

              {p.status === 'pendente' && (
                <div className="card-acoes">
                  <button
                    type="button"
                    className="btn primario sm"
                    onClick={() => setEnviando(p)}
                  >
                    <Icone nome="file-up" tamanho={14} /> Enviar o espelho
                  </button>
                  <button type="button" className="btn ghost sm" onClick={() => setRecusando(p)}>
                    Não vou atender
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      <ModalEspelho
        aberto={enviando !== null}
        pedido={enviando}
        aoFechar={() => setEnviando(null)}
        aoEnviar={async (espelho) => {
          if (!enviando) return;
          await fin.responderPedidoEspelho(enviando.id, {
            status: 'atendida',
            id_espelho: espelho.id,
          });
          void carregar();
          aoResponder?.();
        }}
      />

      <ModalRecusa
        pedido={recusando}
        aoFechar={() => setRecusando(null)}
        aoRecusar={() => {
          toast('ok', 'Motorista avisado.');
          void carregar();
          aoResponder?.();
        }}
      />
    </div>
  );
}

function ModalRecusa({
  pedido,
  aoFechar,
  aoRecusar,
}: {
  pedido: SolicitacaoEspelho | null;
  aoFechar: () => void;
  aoRecusar: () => void;
}) {
  const [motivo, setMotivo] = useState('');
  const [erro, setErro] = useState('');
  const [salvando, setSalvando] = useState(false);

  useEffect(() => {
    if (!pedido) return;
    setMotivo('');
    setErro('');
  }, [pedido]);

  async function recusar() {
    if (!pedido) return;
    if (!motivo.trim()) {
      setErro('Diga o motivo — é o que o motorista vai ler.');
      return;
    }
    setSalvando(true);
    setErro('');
    try {
      await fin.responderPedidoEspelho(pedido.id, { status: 'recusada', resposta: motivo.trim() });
      aoFechar();
      aoRecusar();
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não consegui registrar a recusa.');
    } finally {
      setSalvando(false);
    }
  }

  return (
    <Modal
      aberto={pedido !== null}
      aoFechar={aoFechar}
      titulo="Responder sem enviar o espelho"
      larguraMaxima={440}
    >
      <p className="texto-modal-nota">
        {pedido?.motorista_nome} pediu o espelho de{' '}
        <strong>{pedido ? periodoDoPedido(pedido) : ''}</strong>. O motivo abaixo chega para ele
        como aviso.
      </p>

      <CampoArea
        id="recusa-motivo"
        label="Motivo"
        rows={3}
        maxLength={400}
        placeholder="Ex.: esse mês é anterior ao início do contrato"
        value={motivo}
        onChange={(e) => setMotivo(e.target.value)}
      />

      {erro && <div className="alerta erro">{erro}</div>}

      <div className="modal-acoes">
        <button type="button" className="btn ghost" onClick={aoFechar}>
          Cancelar
        </button>
        <button
          type="button"
          className="btn vermelho"
          disabled={salvando}
          onClick={() => void recusar()}
        >
          {salvando ? 'Enviando…' : 'Enviar resposta'}
        </button>
      </div>
    </Modal>
  );
}
