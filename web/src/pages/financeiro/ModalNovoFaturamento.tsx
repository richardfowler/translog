import { useEffect, useState } from 'react';

import { CampoSelect, CampoTexto } from '@/components/ui/Campo';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/contexts/ToastContext';
import * as fin from '@/services/financeiro';
import { ErroApi } from '@/services/http';
import * as motoristasApi from '@/services/motoristas';
import type { Motorista } from '@/types/motorista';

/**
 * Abrir um faturamento. Sugere a quinzena corrente — é o que o financeiro vai
 * fechar em 9 de 10 vezes — e lista só os motoristas aprovados da operação da
 * aba escolhida, porque Last e First não se misturam.
 *
 * Se já existir um rascunho para a mesma quinzena, o servidor responde 400 com
 * o `id` do que existe. Em vez de barrar, a tela leva para ele: quase sempre é
 * alguém que começou, deixou pela metade e recomeçou.
 */

/** Início e fim da quinzena corrente, em ISO. */
function quinzenaCorrente(): { inicio: string; fim: string } {
  const hoje = new Date();
  const dia = hoje.getDate();
  const ini = new Date(hoje.getFullYear(), hoje.getMonth(), dia <= 15 ? 1 : 16);
  const fim =
    dia <= 15
      ? new Date(hoje.getFullYear(), hoje.getMonth(), 15)
      : new Date(hoje.getFullYear(), hoje.getMonth() + 1, 0);
  const iso = (d: Date) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  return { inicio: iso(ini), fim: iso(fim) };
}

export function ModalNovoFaturamento({
  aberto,
  operacao,
  aoFechar,
  aoCriar,
}: {
  aberto: boolean;
  /** 'last' | 'first' | '' — a aba de operação escolhida no Financeiro. */
  operacao: string;
  aoFechar: () => void;
  /** Recebe o id do faturamento para abrir a edição em seguida. */
  aoCriar: (id: string) => void;
}) {
  const toast = useToast();
  const [motoristas, setMotoristas] = useState<Motorista[] | null>(null);
  const [idMotorista, setIdMotorista] = useState('');
  const [inicio, setInicio] = useState('');
  const [fim, setFim] = useState('');
  const [erro, setErro] = useState('');
  const [salvando, setSalvando] = useState(false);

  useEffect(() => {
    if (!aberto) return;
    const q = quinzenaCorrente();
    setInicio(q.inicio);
    setFim(q.fim);
    setErro('');

    let vivo = true;
    setMotoristas(null);
    motoristasApi
      .listar({ limit: 500, status: 'aprovado' })
      .then((r) => {
        if (!vivo) return;
        const doTipo = r.dados.filter(
          (m) => (m.operacao_tipo || 'last') === (operacao || 'last')
        );
        setMotoristas(doTipo);
        setIdMotorista(doTipo[0]?.id ?? '');
      })
      .catch(() => vivo && setMotoristas([]));
    return () => {
      vivo = false;
    };
  }, [aberto, operacao]);

  async function criar() {
    setErro('');
    setSalvando(true);
    try {
      const f = await fin.criar({
        id_motorista: idMotorista,
        periodo_inicio: inicio,
        periodo_fim: fim,
      });
      toast('ok', 'Faturamento aberto. Agora importe as rotas.');
      aoFechar();
      aoCriar(f.id);
    } catch (e) {
      // Já existe um rascunho para essa quinzena: em vez de barrar, leva para ele.
      const dados = e instanceof ErroApi ? (e.dados as { id?: string } | null) : null;
      if (dados?.id) {
        toast('aviso', e instanceof Error ? e.message : 'Já existe um rascunho.');
        aoFechar();
        aoCriar(dados.id);
        return;
      }
      setErro(e instanceof Error ? e.message : 'Não consegui abrir o faturamento.');
    } finally {
      setSalvando(false);
    }
  }

  return (
    <Modal aberto={aberto} aoFechar={aoFechar} titulo="Novo faturamento" larguraMaxima={460}>
      <CampoSelect
        id="mnf-mot"
        label="Motorista"
        value={idMotorista}
        onChange={(e) => setIdMotorista(e.target.value)}
      >
        {motoristas === null ? (
          <option value="">Carregando…</option>
        ) : motoristas.length === 0 ? (
          <option value="">Nenhum motorista aprovado nesta operação</option>
        ) : (
          motoristas.map((m) => (
            <option key={m.id} value={m.id}>
              {m.nome}
              {m.operacao ? ` · ${m.operacao}` : ''}
            </option>
          ))
        )}
      </CampoSelect>

      <div className="grid-2">
        <CampoTexto
          id="mnf-inicio"
          label="Início do período"
          type="date"
          value={inicio}
          onChange={(e) => setInicio(e.target.value)}
        />
        <CampoTexto
          id="mnf-fim"
          label="Fim do período"
          type="date"
          value={fim}
          onChange={(e) => setFim(e.target.value)}
        />
      </div>

      {erro && <div className="alerta erro">{erro}</div>}

      <div className="modal-acoes">
        <button type="button" className="btn ghost" onClick={aoFechar}>
          Cancelar
        </button>
        <button
          type="button"
          className="btn primario"
          disabled={salvando || !idMotorista}
          onClick={() => void criar()}
        >
          {salvando ? 'Abrindo…' : 'Abrir faturamento'}
        </button>
      </div>
    </Modal>
  );
}
