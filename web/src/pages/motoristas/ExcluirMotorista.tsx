import { useState } from 'react';

import { Icone } from '@/components/layout/Icone';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/contexts/ToastContext';
import { ErroApi } from '@/services/http';
import * as motoristasApi from '@/services/motoristas';
import type { Motorista } from '@/types/motorista';

/**
 * Exclusão de motorista, em dois tempos.
 *
 * 1. Confirmar: diz o que vai embora junto e pede uma marca de "entendo que
 *    não tem volta". O botão vermelho só habilita depois dela — exclusão é a
 *    única ação da tela que não se desfaz.
 *
 * 2. Se o servidor recusar (409), a janela NÃO vira uma mensagem de erro. Ela
 *    mostra o que impede — tantas rotas, tantos fechamentos — e oferece o que
 *    resolve o problema real, que é tirar a pessoa da operação: inativar.
 *    Quem decide se dá para excluir é o backend; a tela só apresenta a resposta.
 *
 * Quem abre esta janela passa `key` com o id do motorista, para que ela nasça
 * limpa a cada abertura.
 */

interface Impedimento {
  rotulo: string;
  quantidade: number;
}

interface Props {
  motorista: Pick<Motorista, 'id' | 'nome'>;
  aoFechar: () => void;
  /** Chamado depois de excluir ou inativar, para a lista recarregar. */
  aoConcluir: () => void;
}

export function ExcluirMotorista({ motorista, aoFechar, aoConcluir }: Props) {
  const toast = useToast();

  const [entendeu, setEntendeu] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState('');
  const [impedimentos, setImpedimentos] = useState<Impedimento[] | null>(null);
  const [jaInativo, setJaInativo] = useState(false);

  async function excluir() {
    setErro('');
    setEnviando(true);
    try {
      await motoristasApi.excluir(motorista.id);
      toast('ok', `Cadastro de ${motorista.nome} excluído.`);
      aoFechar();
      aoConcluir();
    } catch (e) {
      if (e instanceof ErroApi && e.status === 409) {
        const lista = e.dados?.impedimentos;
        setImpedimentos(Array.isArray(lista) ? (lista as Impedimento[]) : []);
        setJaInativo(e.dados?.ja_inativo === true);
      } else {
        setErro(e instanceof Error ? e.message : 'Não consegui excluir o cadastro.');
      }
      setEnviando(false);
    }
  }

  async function inativar() {
    setErro('');
    setEnviando(true);
    try {
      await motoristasApi.atualizar(motorista.id, { status: 'inativo' });
      toast('aviso', 'Cadastro inativado. O histórico foi mantido.');
      aoFechar();
      aoConcluir();
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não consegui inativar o cadastro.');
      setEnviando(false);
    }
  }

  const bloqueado = impedimentos !== null;

  return (
    <Modal aberto aoFechar={aoFechar} larguraMaxima={420} centralizado>
      <div className="modal-emoji perigo">
        <Icone nome={bloqueado ? 'alert-triangle' : 'trash-2'} tamanho={30} />
      </div>

      {bloqueado ? (
        <>
          <h3 className="modal-confirma-titulo">Este cadastro não pode ser excluído</h3>
          <p className="modal-confirma-texto">
            <strong>{motorista.nome}</strong> já tem histórico que a empresa precisa guardar:
          </p>
          {impedimentos.length > 0 && (
            <ul className="lista-impedimentos">
              {impedimentos.map((i) => (
                <li key={i.rotulo}>
                  <strong>{i.quantidade}</strong> {i.rotulo}
                </li>
              ))}
            </ul>
          )}
          <p className="modal-confirma-texto">
            Excluir apagaria esse histórico junto.{' '}
            {jaInativo
              ? 'O cadastro já está inativo: a pessoa não entra no sistema e nada se perde.'
              : 'Inativar corta o acesso na hora e mantém tudo nos relatórios.'}
          </p>
        </>
      ) : (
        <>
          <h3 className="modal-confirma-titulo">Excluir {motorista.nome}?</h3>
          <p className="modal-confirma-texto">
            O cadastro é apagado de vez, junto com documentos, veículos e progresso de
            treinamento. Não há como desfazer.
          </p>
          <label className="confirma-marca">
            <input
              type="checkbox"
              checked={entendeu}
              onChange={(e) => setEntendeu(e.target.checked)}
            />
            <span>Entendo que a exclusão é definitiva</span>
          </label>
        </>
      )}

      {erro && <div className="alerta erro">{erro}</div>}

      <div className="modal-acoes">
        <button type="button" className="btn ghost" onClick={aoFechar} disabled={enviando}>
          {bloqueado ? 'Fechar' : 'Cancelar'}
        </button>
        {bloqueado ? (
          !jaInativo && (
            <button
              type="button"
              className="btn primario"
              onClick={() => void inativar()}
              disabled={enviando}
            >
              <Icone nome="ban" tamanho={15} /> {enviando ? 'Inativando…' : 'Inativar cadastro'}
            </button>
          )
        ) : (
          <button
            type="button"
            className="btn vermelho"
            onClick={() => void excluir()}
            disabled={!entendeu || enviando}
          >
            <Icone nome="trash-2" tamanho={15} /> {enviando ? 'Excluindo…' : 'Excluir definitivamente'}
          </button>
        )}
      </div>
    </Modal>
  );
}
