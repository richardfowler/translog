import { useState } from 'react';

import { Icone } from '@/components/layout/Icone';
import { Tag, type CorTag } from '@/components/ui/Estado';
import { Lightbox } from '@/components/ui/Lightbox';
import { Confirmacao, Modal } from '@/components/ui/Modal';
import { MotivoRecusa } from '@/components/ui/MotivoRecusa';
import type { StatusComprovante } from '@/services/cartoes';
import { fDataHora, urlSegura } from '@/utils/formato';

/**
 * Comprovante enviado pelo motorista, com o fluxo de aprovação.
 *
 * Antes, a foto do treinamento do app Logistic e a do cartão ficavam guardadas
 * no banco e ninguém do escritório via — o motorista enviava e o comprovante
 * morria ali. As duas usam este mesmo bloco, com o mesmo fluxo.
 *
 * Aprovar é um clique. Reprovar pede o motivo — é ele que aparece na tela do
 * motorista, senão a pessoa fica sem saber o que corrigir. O mínimo de 5
 * caracteres do original foi mantido.
 */

// O ícone saiu do texto e virou campo: como caractere dentro da string ele
// entrava na busca, na ordenação e em qualquer lugar que só quisesse o rótulo.
const ROTULOS: Record<StatusComprovante, { txt: string; cor: CorTag; ic: string }> = {
  nao_enviado: { txt: 'Aguardando envio', cor: 'lar', ic: 'hourglass' },
  em_analise: { txt: 'Aguardando validação', cor: 'lar', ic: 'search' },
  aprovado: { txt: 'Aprovado', cor: 'lima', ic: 'check-circle-2' },
  reprovado: { txt: 'Reprovado', cor: 'verm', ic: 'circle-x' },
};

export interface ComprovanteProps {
  titulo: string;
  foto: string | null;
  enviadoEm: string | null;
  status: StatusComprovante;
  obs: string | null;
  /** Nome do motorista — aparece nas confirmações. */
  nome: string;
  /** O que está sendo avaliado, para os textos ("foto do cartão"). */
  oQue: string;
  /** 'em_analise' é o DESFAZER: devolve o comprovante para avaliação. */
  aoAvaliar: (status: 'aprovado' | 'reprovado' | 'em_analise', motivo?: string) => void | Promise<void>;
}

export function Comprovante({
  titulo,
  foto,
  enviadoEm,
  status,
  obs,
  nome,
  oQue,
  aoAvaliar,
}: ComprovanteProps) {
  const [ampliada, setAmpliada] = useState<string | null>(null);
  const [confirmandoAprovacao, setConfirmandoAprovacao] = useState(false);
  const [reprovando, setReprovando] = useState(false);
  const [reabrindo, setReabrindo] = useState(false);

  const url = urlSegura(foto);
  const st = ROTULOS[status] ?? ROTULOS.nao_enviado;

  if (!url) {
    return (
      <div className="comprov">
        <div className="comprov-txt">
          <div className="comprov-titulo">{titulo}</div>
          <div className="comprov-sub">Nada enviado ainda.</div>
        </div>
        <Tag cor="lar">
          <Icone nome="hourglass" tamanho={12} /> {ROTULOS.nao_enviado.txt}
        </Tag>
      </div>
    );
  }

  // Depois de aprovado o bloco de ações sumia inteiro, e aprovar a foto
  // errada não tinha conserto pela tela — só por chamada direta à API. O
  // servidor sempre aceitou devolver para `em_analise` e já registra na
  // auditoria; o que faltava era o caminho de volta.
  const podeAvaliar = status !== 'aprovado';
  const podeReabrir = status === 'aprovado';

  return (
    <>
      <div
        className={`comprov ${status === 'reprovado' ? 'reprovado' : status === 'aprovado' ? 'aprovado' : ''}`}
      >
        <img
          className="comprov-foto"
          src={url}
          alt="Comprovante enviado"
          title="Clique para ampliar"
          onClick={(e) => {
            e.stopPropagation();
            setAmpliada(url);
          }}
        />

        <div className="comprov-txt">
          <div className="comprov-titulo">{titulo}</div>
          <div className="comprov-sub">Enviado em {enviadoEm ? fDataHora(enviadoEm) : '—'}</div>
          {obs && <div className="comprov-obs"><Icone nome="message-square" tamanho={13} /> {obs}</div>}
        </div>

        <div className="comprov-acoes">
          <Tag cor={st.cor}><Icone nome={st.ic} tamanho={12} /> {st.txt}</Tag>
          {podeAvaliar && (
            <>
              <button
                type="button"
                className="btn sm btn-aprovar"
                onClick={(e) => {
                  e.stopPropagation();
                  setConfirmandoAprovacao(true);
                }}
              >
                <Icone nome="check" tamanho={15} /> Aprovar
              </button>
              <button
                type="button"
                className="btn ghost sm"
                onClick={(e) => {
                  e.stopPropagation();
                  setReprovando(true);
                }}
              >
                <Icone nome="x" tamanho={15} /> Reprovar
              </button>
            </>
          )}

          {podeReabrir && (
            <button
              type="button"
              className="btn ghost sm"
              onClick={(e) => {
                e.stopPropagation();
                setReabrindo(true);
              }}
            >
              <Icone nome="refresh-cw" tamanho={15} /> Reabrir avaliação
            </button>
          )}
        </div>
      </div>

      <Lightbox src={ampliada} aoFechar={() => setAmpliada(null)} />

      <Modal
        aberto={confirmandoAprovacao}
        aoFechar={() => setConfirmandoAprovacao(false)}
        larguraMaxima={380}
        centralizado
      >
        <div className="modal-emoji"><Icone nome="check-circle-2" tamanho={30} /></div>
        <h3 className="modal-confirma-titulo">Aprovar o {oQue}?</h3>
        <p className="modal-confirma-texto">{nome} vai ver o comprovante como aprovado.</p>
        <div className="modal-acoes">
          <button type="button" className="btn ghost" onClick={() => setConfirmandoAprovacao(false)}>
            Cancelar
          </button>
          <button
            type="button"
            className="btn primario"
            onClick={() => {
              setConfirmandoAprovacao(false);
              void aoAvaliar('aprovado');
            }}
          >
            Aprovar
          </button>
        </div>
      </Modal>

      <Confirmacao
        aberto={reabrindo}
        aoFechar={() => setReabrindo(false)}
        aoConfirmar={() => void aoAvaliar('em_analise')}
        titulo={`Reabrir o ${oQue}?`}
        texto={`O ${oQue} de ${nome} volta para "aguardando validação" e pode ser avaliado de novo. Fica registrado na auditoria quem reabriu.`}
        icone="refresh-cw"
        textoOk="Reabrir"
      />

      <MotivoRecusa
        aberto={reprovando}
        titulo={`Reprovar o ${oQue}`}
        sub={`${nome} vai ver esta mensagem e poderá enviar de novo.`}
        placeholder="Ex: a foto está desfocada, não dá para ler o número."
        aoFechar={() => setReprovando(false)}
        aoConfirmar={(motivo) => {
          setReprovando(false);
          void aoAvaliar('reprovado', motivo);
        }}
      />
    </>
  );
}
