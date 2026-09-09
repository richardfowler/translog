import { useState } from 'react';

import { Tag, type CorTag } from '@/components/ui/Estado';
import { Lightbox } from '@/components/ui/Lightbox';
import { Modal } from '@/components/ui/Modal';
import { CampoArea } from '@/components/ui/Campo';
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

const ROTULOS: Record<StatusComprovante, { txt: string; cor: CorTag }> = {
  nao_enviado: { txt: '⏳ Aguardando envio', cor: 'lar' },
  em_analise: { txt: '🔎 Aguardando validação', cor: 'lar' },
  aprovado: { txt: '✅ Aprovado', cor: 'lima' },
  reprovado: { txt: '❌ Reprovado', cor: 'verm' },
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
  aoAvaliar: (status: 'aprovado' | 'reprovado', motivo?: string) => void | Promise<void>;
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

  const url = urlSegura(foto);
  const st = ROTULOS[status] ?? ROTULOS.nao_enviado;

  if (!url) {
    return (
      <div className="comprov">
        <div className="comprov-txt">
          <div className="comprov-titulo">{titulo}</div>
          <div className="comprov-sub">Nada enviado ainda.</div>
        </div>
        <Tag cor="lar">⏳ Aguardando envio</Tag>
      </div>
    );
  }

  const podeAvaliar = status !== 'aprovado';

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
          {obs && <div className="comprov-obs">💬 {obs}</div>}
        </div>

        <div className="comprov-acoes">
          <Tag cor={st.cor}>{st.txt}</Tag>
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
                ✅ Aprovar
              </button>
              <button
                type="button"
                className="btn ghost sm"
                onClick={(e) => {
                  e.stopPropagation();
                  setReprovando(true);
                }}
              >
                ❌ Reprovar
              </button>
            </>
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
        <div className="modal-emoji">✅</div>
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

      <ModalReprovar
        aberto={reprovando}
        nome={nome}
        oQue={oQue}
        aoFechar={() => setReprovando(false)}
        aoConfirmar={(motivo) => {
          setReprovando(false);
          void aoAvaliar('reprovado', motivo);
        }}
      />
    </>
  );
}

// ── Motivo da reprovação ───────────────────────────────────────────────────

function ModalReprovar({
  aberto,
  nome,
  oQue,
  aoFechar,
  aoConfirmar,
}: {
  aberto: boolean;
  nome: string;
  oQue: string;
  aoFechar: () => void;
  aoConfirmar: (motivo: string) => void;
}) {
  const [motivo, setMotivo] = useState('');
  const [erro, setErro] = useState('');

  function confirmar() {
    const texto = motivo.trim();
    // O mínimo existe por um motivo prático: "não serve" não diz nada a quem
    // precisa enviar de novo.
    if (texto.length < 5) {
      setErro('Escreva o motivo — o motorista precisa saber o que corrigir.');
      return;
    }
    setMotivo('');
    setErro('');
    aoConfirmar(texto);
  }

  return (
    <Modal aberto={aberto} aoFechar={aoFechar} titulo={`Reprovar o ${oQue}`}>
      <p className="texto-modal-nota">{nome} vai ver esta mensagem e poderá enviar de novo.</p>

      <CampoArea
        id="rep-motivo"
        label="Motivo"
        rows={3}
        autoFocus
        placeholder="Ex: a foto está desfocada, não dá para ler o número."
        value={motivo}
        onChange={(e) => {
          setMotivo(e.target.value);
          setErro('');
        }}
        erro={erro || null}
      />

      <div className="modal-acoes">
        <button type="button" className="btn ghost" onClick={aoFechar}>
          Cancelar
        </button>
        <button type="button" className="btn vermelho" onClick={confirmar}>
          Reprovar
        </button>
      </div>
    </Modal>
  );
}
