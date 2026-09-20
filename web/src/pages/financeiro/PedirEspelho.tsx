import { useCallback, useEffect, useState } from 'react';

import { Icone } from '@/components/layout/Icone';
import { CampoArea, CampoSelect } from '@/components/ui/Campo';
import { Badge } from '@/components/ui/Estado';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/contexts/ToastContext';
import * as fin from '@/services/financeiro';
import type { SolicitacaoEspelho } from '@/services/financeiro';
import { fData, mesPorExtenso } from '@/utils/formato';

/**
 * O motorista pede ao financeiro o espelho de um mês.
 *
 * Existe porque o espelho só aparecia quando o escritório resolvia mandar.
 * Quem precisava de um mês antigo — financiamento, contador, conferir um
 * desconto — pedia por WhatsApp, e o pedido não ficava registrado em lugar
 * nenhum: ninguém sabia quantos estavam abertos nem há quanto tempo.
 *
 * O que a tela NÃO faz: inventar meses. A lista vai do mês atual para trás,
 * até o mês em que o cadastro começou — pedir espelho de antes de existir
 * contrato não é pedido, é engano.
 */

/** Quantos meses para trás oferecer quando não se sabe desde quando ele é cadastrado. */
const MESES_PADRAO = 18;

function mesDeHoje(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

/** Do mês atual para trás, parando no cadastro do motorista (se conhecido). */
function mesesOferecidos(desde: string | null | undefined): string[] {
  const hoje = new Date();
  const limite = desde && /^\d{4}-\d{2}/.test(String(desde)) ? String(desde).slice(0, 7) : null;
  const lista: string[] = [];
  for (let i = 0; i < 60; i++) {
    const d = new Date(hoje.getFullYear(), hoje.getMonth() - i, 1);
    const ref = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    if (ref < '2020-01') break;
    lista.push(ref);
    if (limite && ref <= limite) break;
    if (!limite && lista.length >= MESES_PADRAO) break;
  }
  return lista;
}

const ROTULO_STATUS: Record<SolicitacaoEspelho['status'], string> = {
  pendente: 'Aguardando o financeiro',
  atendida: 'Atendido',
  recusada: 'Não atendido',
};

const TOM_STATUS: Record<SolicitacaoEspelho['status'], 'pendente' | 'aprovado' | 'reprovado'> = {
  pendente: 'pendente',
  atendida: 'aprovado',
  recusada: 'reprovado',
};

export function PedirEspelho({
  /** Data de cadastro do motorista, para não oferecer mês anterior a ela. */
  desde,
  /** Avisa a tela de cima quando um pedido é atendido, para recarregar a lista de espelhos. */
  aoMudar,
}: {
  desde?: string | null;
  aoMudar?: () => void;
}) {
  const toast = useToast();
  const [pedidos, setPedidos] = useState<SolicitacaoEspelho[] | null>(null);
  const [abrindo, setAbrindo] = useState(false);

  const carregar = useCallback(async () => {
    try {
      setPedidos(await fin.solicitacoesEspelho());
    } catch {
      // Falhar aqui não pode esconder os espelhos que já chegaram: a lista
      // de pedidos some, o resto da tela continua.
      setPedidos([]);
    }
  }, []);

  useEffect(() => {
    void carregar();
  }, [carregar]);

  const emAberto = (pedidos ?? []).filter((p) => p.status === 'pendente');

  return (
    <>
      <div className="linha-pedir-espelho">
        <p className="texto-secundario sem-margem">
          Precisa do espelho de um mês que não está aqui? Peça ao financeiro.
        </p>
        <button type="button" className="btn ghost sm" onClick={() => setAbrindo(true)}>
          <Icone nome="mailbox" tamanho={15} /> Pedir espelho de um mês
        </button>
      </div>

      {pedidos && pedidos.length > 0 && (
        <ul className="lista-pedidos">
          {pedidos.map((p) => (
            <li key={p.id} className={`pedido-espelho ${p.status}`}>
              <div className="pedido-espelho-txt">
                <strong>{mesPorExtenso(p.referencia)}</strong>
                <span className="texto-menor cor-secundaria">
                  Pedido em {fData(p.criado_em)}
                  {p.observacao ? ` · ${p.observacao}` : ''}
                </span>
                {p.resposta && <span className="texto-menor">{p.resposta}</span>}
              </div>
              <Badge status={TOM_STATUS[p.status]}>{ROTULO_STATUS[p.status]}</Badge>
            </li>
          ))}
        </ul>
      )}

      <ModalPedido
        aberto={abrindo}
        desde={desde}
        jaPedidos={emAberto.map((p) => p.referencia)}
        aoFechar={() => setAbrindo(false)}
        aoPedir={() => {
          toast('ok', 'Pedido enviado ao financeiro.');
          void carregar();
          aoMudar?.();
        }}
      />
    </>
  );
}

function ModalPedido({
  aberto,
  desde,
  jaPedidos,
  aoFechar,
  aoPedir,
}: {
  aberto: boolean;
  desde?: string | null;
  /** Meses com pedido em aberto: aparecem marcados, e não dá para repetir. */
  jaPedidos: string[];
  aoFechar: () => void;
  aoPedir: () => void;
}) {
  const [referencia, setReferencia] = useState(mesDeHoje());
  const [observacao, setObservacao] = useState('');
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);

  const meses = mesesOferecidos(desde);

  useEffect(() => {
    if (!aberto) return;
    setReferencia(meses.find((m) => !jaPedidos.includes(m)) ?? mesDeHoje());
    setObservacao('');
    setErro('');
    // `meses` e `jaPedidos` são recalculados a cada render; o que importa é
    // reabrir limpo, não reagir a cada recálculo.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [aberto]);

  async function enviar() {
    setErro('');
    setEnviando(true);
    try {
      await fin.pedirEspelho({ referencia, observacao: observacao.trim() || undefined });
      aoFechar();
      aoPedir();
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não consegui enviar o pedido.');
    } finally {
      setEnviando(false);
    }
  }

  return (
    <Modal aberto={aberto} aoFechar={aoFechar} titulo="Pedir espelho de pagamento" larguraMaxima={440}>
      <CampoSelect
        id="ped-mes"
        label="De qual mês?"
        value={referencia}
        onChange={(e) => setReferencia(e.target.value)}
      >
        {meses.map((m) => (
          <option key={m} value={m} disabled={jaPedidos.includes(m)}>
            {mesPorExtenso(m)}
            {jaPedidos.includes(m) ? ' — já pedido' : ''}
          </option>
        ))}
      </CampoSelect>

      <CampoArea
        id="ped-obs"
        label="Quer dizer alguma coisa ao financeiro? (opcional)"
        rows={3}
        maxLength={400}
        placeholder="Ex.: preciso para o financiamento do veículo"
        value={observacao}
        onChange={(e) => setObservacao(e.target.value)}
      />

      {erro && <div className="alerta erro">{erro}</div>}

      <p className="texto-modal-nota">
        O financeiro recebe o pedido e responde por aqui. Quando o espelho for enviado, ele aparece
        na lista acima e você recebe um aviso.
      </p>

      <div className="modal-acoes">
        <button type="button" className="btn ghost" onClick={aoFechar}>
          Cancelar
        </button>
        <button
          type="button"
          className="btn primario"
          disabled={enviando || !referencia}
          onClick={() => void enviar()}
        >
          {enviando ? 'Enviando…' : 'Enviar pedido'}
        </button>
      </div>
    </Modal>
  );
}
