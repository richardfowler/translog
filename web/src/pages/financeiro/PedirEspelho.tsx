import { useCallback, useEffect, useState } from 'react';

import { Icone } from '@/components/layout/Icone';
import { CalendarioPeriodo } from '@/components/ui/CalendarioPeriodo';
import { CampoArea } from '@/components/ui/Campo';
import { Badge } from '@/components/ui/Estado';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/contexts/ToastContext';
import * as fin from '@/services/financeiro';
import type { SolicitacaoEspelho } from '@/services/financeiro';
import { fData, mesPorExtenso } from '@/utils/formato';

/**
 * O motorista pede ao financeiro o espelho de um PERÍODO.
 *
 * Existe porque o espelho só aparecia quando o escritório resolvia mandar.
 * Quem precisava de um período antigo — financiamento, contador, conferir um
 * desconto — pedia por WhatsApp, e o pedido não ficava registrado em lugar
 * nenhum: ninguém sabia quantos estavam abertos nem há quanto tempo.
 *
 * A escolha é dia a dia, no calendário, porque é assim que o pagamento é
 * partido na vida real: quinzena, semana, mês fechado. Os atalhos cobrem os
 * casos de sempre em um clique, e o calendário cobre o resto.
 */

const iso = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/** "2026-08-15" → "15/08/2026". Corta a string, não cria Date: sem fuso no meio. */
const br = (d: string | null) => (d ? d.split('-').reverse().join('/') : '');

/**
 * Atalhos do mês PASSADO, que é o que se pede na prática — o mês corrente
 * ainda não fechou. Cada um devolve o par de dias já pronto.
 */
function atalhos(): Array<{ rotulo: string; de: string; ate: string }> {
  const hoje = new Date();
  const m = new Date(hoje.getFullYear(), hoje.getMonth() - 1, 1);
  const ano = m.getFullYear();
  const mes = m.getMonth();
  const ultimo = new Date(ano, mes + 1, 0).getDate();
  const nome = mesPorExtenso(`${ano}-${String(mes + 1).padStart(2, '0')}`);

  return [
    { rotulo: `1ª quinzena · ${nome}`, de: iso(new Date(ano, mes, 1)), ate: iso(new Date(ano, mes, 15)) },
    { rotulo: `2ª quinzena · ${nome}`, de: iso(new Date(ano, mes, 16)), ate: iso(new Date(ano, mes, ultimo)) },
    { rotulo: `${nome} inteiro`, de: iso(new Date(ano, mes, 1)), ate: iso(new Date(ano, mes, ultimo)) },
  ];
}

const ROTULO_STATUS: Record<SolicitacaoEspelho['status'], string> = {
  pendente: 'Aguardando o financeiro',
  atendida: 'Atendido',
  recusada: 'Não atendido',
};

const TOM_STATUS: Record<SolicitacaoEspelho['status'], string> = {
  pendente: 'pendente',
  atendida: 'aprovado',
  recusada: 'reprovado',
};

/** O período do pedido, dito como a pessoa escolheu. Pedido antigo só tem mês. */
function periodoDoPedido(p: SolicitacaoEspelho): string {
  if (p.periodo_inicio && p.periodo_fim) return `${br(p.periodo_inicio)} a ${br(p.periodo_fim)}`;
  return mesPorExtenso(p.referencia);
}

export function PedirEspelho({
  /** Data de cadastro do motorista: não dá para pedir de antes de existir contrato. */
  desde,
  /** Avisa a tela de cima quando um pedido é atendido, para recarregar os espelhos. */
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
      // Falhar aqui não pode esconder os espelhos que já chegaram: a lista de
      // pedidos some, o resto da tela continua.
      setPedidos([]);
    }
  }, []);

  useEffect(() => {
    void carregar();
  }, [carregar]);

  return (
    <>
      <div className="linha-pedir-espelho">
        <p className="texto-secundario sem-margem">
          Precisa do espelho de um período que não está aqui? Peça ao financeiro.
        </p>
        <button type="button" className="btn ghost sm" onClick={() => setAbrindo(true)}>
          <Icone nome="calendar-days" tamanho={15} /> Pedir espelho de um período
        </button>
      </div>

      {pedidos && pedidos.length > 0 && (
        <ul className="lista-pedidos">
          {pedidos.map((p) => (
            <li key={p.id} className={`pedido-espelho ${p.status}`}>
              <div className="pedido-espelho-txt">
                <strong>{periodoDoPedido(p)}</strong>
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
  aoFechar,
  aoPedir,
}: {
  aberto: boolean;
  desde?: string | null;
  aoFechar: () => void;
  aoPedir: () => void;
}) {
  const [de, setDe] = useState<string | null>(null);
  const [ate, setAte] = useState<string | null>(null);
  const [observacao, setObservacao] = useState('');
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);

  const minimo = desde && /^\d{4}-\d{2}-\d{2}/.test(String(desde))
    ? String(desde).slice(0, 10)
    : '2020-01-01';

  useEffect(() => {
    if (!aberto) return;
    setDe(null);
    setAte(null);
    setObservacao('');
    setErro('');
  }, [aberto]);

  async function enviar() {
    if (!de) {
      setErro('Escolha no calendário o primeiro dia do período.');
      return;
    }
    setErro('');
    setEnviando(true);
    try {
      await fin.pedirEspelho({
        // Um dia só é um período válido: começo e fim iguais.
        periodo_inicio: de,
        periodo_fim: ate ?? de,
        observacao: observacao.trim() || undefined,
      });
      aoFechar();
      aoPedir();
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não consegui enviar o pedido.');
    } finally {
      setEnviando(false);
    }
  }

  const completo = !!de;

  return (
    <Modal aberto={aberto} aoFechar={aoFechar} titulo="Pedir espelho de pagamento" larguraMaxima={480}>
      <p className="texto-modal-nota sem-margem-topo">
        Escolha no calendário de que dia a que dia você quer o espelho.
      </p>

      <div className="atalhos-periodo">
        {atalhos().map((a) => (
          <button
            key={a.rotulo}
            type="button"
            className={`btn ghost sm${de === a.de && ate === a.ate ? ' ativo' : ''}`}
            onClick={() => {
              setDe(a.de);
              setAte(a.ate);
              setErro('');
            }}
            disabled={a.de < minimo}
          >
            {a.rotulo}
          </button>
        ))}
      </div>

      <CalendarioPeriodo
        de={de}
        ate={ate}
        minimo={minimo}
        aoEscolher={(d, a) => {
          setDe(d);
          setAte(a);
          setErro('');
        }}
      />

      <p className={`periodo-escolhido${completo ? ' pronto' : ''}`}>
        {completo ? (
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
          'Nenhum dia escolhido ainda.'
        )}
      </p>

      <CampoArea
        id="ped-obs"
        label="Quer dizer alguma coisa ao financeiro? (opcional)"
        rows={2}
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
          disabled={enviando || !completo}
          onClick={() => void enviar()}
        >
          {enviando ? 'Enviando…' : 'Enviar pedido'}
        </button>
      </div>
    </Modal>
  );
}
