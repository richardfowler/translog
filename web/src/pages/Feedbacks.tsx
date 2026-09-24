import { useCallback, useEffect, useState } from 'react';

import { CampoArea, CampoSelect } from '@/components/ui/Campo';
import { Badge, Carregando, Tag, Vazio } from '@/components/ui/Estado';
import { ConfirmarExclusao } from '@/components/ui/ConfirmarExclusao';
import { Modal } from '@/components/ui/Modal';
import { Tabs } from '@/components/ui/Tabs';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import * as motoristasApi from '@/services/motoristas';
import * as operacionalApi from '@/services/operacional';
import type { Motorista } from '@/types/motorista';
import type { Feedback } from '@/types/operacional';
import { fDataHora } from '@/utils/formato';
import { lStatus } from '@/utils/rotulos';
import { Icone } from '@/components/layout/Icone';

/**
 * Feedbacks: elogio, reclamação e sugestão, endereçados a um setor.
 *
 * Coisa diferente de Ocorrência — lá é problema que aconteceu NA ROTA.
 * Enquanto os dois moravam na mesma lista, um acidente ficava embaixo de um
 * elogio.
 */

// Nomes do registro do <Icone>. Eram 👍 👎 💡 🚨.
const ICONES_TIPO: Record<string, string> = {
  elogio: 'thumbs-up',
  reclamacao: 'thumbs-down',
  sugestao: 'lightbulb',
  ocorrencia: 'siren',
};

const SETORES: Record<string, { ic: string; txt: string }> = {
  operacao: { ic: 'truck', txt: 'Operação' },
  captacao: { ic: 'magnet', txt: 'Captação' },
  financeiro: { ic: 'banknote', txt: 'Financeiro' },
};

const ABAS = [
  { valor: '', rotulo: 'Todos' },
  { valor: 'aberto', rotulo: 'Abertos' },
  { valor: 'em_analise', rotulo: 'Em Análise' },
  { valor: 'resolvido', rotulo: 'Resolvidos' },
];

export function Feedbacks() {
  const toast = useToast();
  const { usuario, ehMotorista, pode } = useAuth();
  const ehAdmin = usuario?.perfil === 'admin';
  const podeExcluir = !ehMotorista && pode('registros_excluir');

  const [filtro, setFiltro] = useState('');
  const [lista, setLista] = useState<Feedback[] | null>(null);
  const [excluindo, setExcluindo] = useState<Feedback | null>(null);
  const [erro, setErro] = useState('');

  const [modalNovo, setModalNovo] = useState(false);
  const [respondendo, setRespondendo] = useState<Feedback | null>(null);

  const carregar = useCallback(async () => {
    setLista(null);
    setErro('');
    try {
      setLista(await operacionalApi.listarFeedbacks(filtro ? { status: filtro } : undefined));
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não consegui carregar os feedbacks.');
      setLista([]);
    }
  }, [filtro]);

  useEffect(() => {
    void carregar();
  }, [carregar]);

  async function mudarStatus(id: string, status: string) {
    try {
      await operacionalApi.mudarStatusFeedback(id, status);
      void carregar();
    } catch (e) {
      toast('erro', e instanceof Error ? e.message : 'Não consegui mudar o status.');
    }
  }

  return (
    <section className="sec ativa">
      <div className="sec-header">
        <h2 className="titulo"><Icone nome="message-square" /> Feedbacks</h2>
        <button type="button" className="btn primario sm" onClick={() => setModalNovo(true)}>
          + Novo
        </button>
      </div>

      <Tabs abas={ABAS} valor={filtro} aoTrocar={setFiltro} />

      <div className="cards">
        {erro ? (
          <div className="alerta erro">{erro}</div>
        ) : lista === null ? (
          <Carregando />
        ) : lista.length === 0 ? (
          <Vazio icone="message-square">Nenhum feedback.</Vazio>
        ) : (
          lista.map((f) => (
            <div className="card" key={f.id}>
              <div className="card-h">
                <div>
                  <Badge status={f.tipo}>
                    <Icone nome={ICONES_TIPO[f.tipo] ?? 'message-square'} tamanho={12} /> {f.tipo}
                  </Badge>
                  {!ehMotorista && (
                    <div className="card-sub card-sub-abaixo"><Icone nome="user" tamanho={12} /> {f.motorista_nome || '–'}</div>
                  )}
                </div>
                <Badge status={f.status}>{lStatus(f.status)}</Badge>
              </div>

              <div className="card-body caixa-mensagem">{f.mensagem}</div>

              <div className="card-meta">
                <Tag><Icone nome="calendar-days" tamanho={12} /> {fDataHora(f.criado_em)}</Tag>
                <Tag>
                  <Icone nome={(SETORES[f.setor] ?? SETORES.operacao).ic} tamanho={12} />{' '}
                  {(SETORES[f.setor] ?? SETORES.operacao).txt}
                </Tag>
                {/* Quem abriu só aparece quando foi o escritório: feedback do
                    motorista já traz o nome dele no cabeçalho do card. */}
                {f.criado_por_nome && (
                  <Tag>
                    <Icone nome="pencil" tamanho={12} /> Aberto por {f.criado_por_nome}
                  </Tag>
                )}
                {f.resolvido_por_nome && (
                  <Tag cor="lima">
                    <Icone nome="check" tamanho={12} /> Resolvido por {f.resolvido_por_nome}
                  </Tag>
                )}
              </div>

              {f.resposta && (
                <div className="bloco-resposta">
                  <div className="bloco-resposta-tit">Resposta do administrador</div>
                  <div className="bloco-resposta-txt">{f.resposta}</div>
                </div>
              )}

              {f.status !== 'resolvido' && !ehMotorista && (
                <div className="card-acoes">
                  {f.status === 'aberto' && (
                    <button
                      type="button"
                      className="btn ghost sm"
                      onClick={() => void mudarStatus(f.id, 'em_analise')}
                    >
                      <Icone nome="search" tamanho={15} /> Analisar
                    </button>
                  )}
                  <button type="button" className="btn ghost sm" onClick={() => setRespondendo(f)}>
                    <Icone nome="message-square" tamanho={15} /> {f.resposta ? 'Editar resposta' : 'Responder'}
                  </button>

                  {/* Resolver é a decisão que encerra o assunto, e ela precisa
                      de outra pessoa: quem abriu não fecha. Analisar e
                      responder continuam aqui — o que se quer evitar é o
                      fecho sem ninguém olhar, não o tratamento.

                      Quem manda é o servidor (403 em PATCH .../status); isto
                      aqui é só não oferecer um botão que vai ser recusado. */}
                  {f.criado_por === usuario?.id && !ehAdmin ? (
                    <span className="tag" title="Peça a outra pessoa da equipe para fechar.">
                      <Icone nome="lock" tamanho={12} /> Você abriu — outra pessoa resolve
                    </span>
                  ) : (
                    <button
                      type="button"
                      className="btn sm btn-aprovar"
                      onClick={() => void mudarStatus(f.id, 'resolvido')}
                    >
                      <Icone nome="check" tamanho={15} /> Resolver
                    </button>
                  )}
                </div>
              )}

              {podeExcluir && (
                <div className="card-acoes card-acoes-admin">
                  <button type="button" className="btn ghost sm btn-excluir" onClick={() => setExcluindo(f)}>
                    <Icone nome="trash-2" tamanho={15} /> Excluir
                  </button>
                </div>
              )}
            </div>
          ))
        )}
      </div>

      {excluindo && (
        <ConfirmarExclusao
          key={excluindo.id}
          titulo="Excluir este feedback?"
          texto={`O feedback de ${excluindo.motorista_nome || 'motorista'} some para todos, junto com a resposta. A exclusão fica registrada na auditoria.`}
          aoFechar={() => setExcluindo(null)}
          aoConfirmar={async () => {
            await operacionalApi.excluirFeedback(excluindo.id);
            toast('ok', 'Feedback excluído.');
            void carregar();
          }}
        />
      )}

      <ModalNovoFeedback
        aberto={modalNovo}
        ehMotorista={ehMotorista}
        idDoMotoristaLogado={usuario?.id ?? ''}
        aoFechar={() => setModalNovo(false)}
        aoSalvar={() => {
          toast('ok', 'Feedback enviado!');
          void carregar();
        }}
      />

      <ModalResposta
        feedback={respondendo}
        aoFechar={() => setRespondendo(null)}
        aoSalvar={() => {
          toast('ok', 'Resposta enviada!');
          void carregar();
        }}
      />
    </section>
  );
}

// ── Novo feedback ──────────────────────────────────────────────────────────

function ModalNovoFeedback({
  aberto,
  ehMotorista,
  idDoMotoristaLogado,
  aoFechar,
  aoSalvar,
}: {
  aberto: boolean;
  ehMotorista: boolean;
  idDoMotoristaLogado: string;
  aoFechar: () => void;
  aoSalvar: () => void;
}) {
  const [motoristas, setMotoristas] = useState<Motorista[] | null>(null);
  const [idMotorista, setIdMotorista] = useState('');
  const [tipo, setTipo] = useState('elogio');
  const [setor, setSetor] = useState('operacao');
  const [mensagem, setMensagem] = useState('');
  const [erro, setErro] = useState('');
  const [salvando, setSalvando] = useState(false);

  useEffect(() => {
    if (!aberto) return;
    setErro('');
    setTipo('elogio');
    setSetor('operacao');
    setMensagem('');

    // Motorista manda o próprio feedback; a equipe escolhe de quem é.
    if (ehMotorista) return;

    let vivo = true;
    setMotoristas(null);
    motoristasApi
      .listar({ limit: 500 })
      .then((r) => {
        if (!vivo) return;
        setMotoristas(r.dados);
        setIdMotorista(r.dados[0]?.id ?? '');
      })
      .catch(() => vivo && setMotoristas([]));
    return () => {
      vivo = false;
    };
  }, [aberto, ehMotorista]);

  async function salvar() {
    setErro('');
    setSalvando(true);
    try {
      await operacionalApi.criarFeedback({
        id_motorista: ehMotorista ? idDoMotoristaLogado : idMotorista,
        tipo,
        setor,
        mensagem: mensagem.trim(),
      });
      aoFechar();
      aoSalvar();
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não consegui enviar.');
    } finally {
      setSalvando(false);
    }
  }

  return (
    <Modal
      aberto={aberto}
      aoFechar={aoFechar}
      titulo={
        <>
          Novo <span>Feedback</span>
        </>
      }
    >
      {!ehMotorista && (
        <CampoSelect
          id="mfb-mot"
          label="Motorista *"
          value={idMotorista}
          onChange={(e) => setIdMotorista(e.target.value)}
        >
          {motoristas === null ? (
            <option>Carregando…</option>
          ) : (
            motoristas.map((m) => (
              <option key={m.id} value={m.id}>
                {m.nome}
              </option>
            ))
          )}
        </CampoSelect>
      )}

      <div className="grid-2">
        <CampoSelect id="mfb-tipo" label="Tipo *" value={tipo} onChange={(e) => setTipo(e.target.value)}>
          <option value="elogio">Elogio</option>
          <option value="reclamacao">Reclamação</option>
          <option value="sugestao">Sugestão</option>
        </CampoSelect>

        <CampoSelect
          id="mfb-setor"
          label="Setor *"
          value={setor}
          onChange={(e) => setSetor(e.target.value)}
        >
          <option value="operacao">Operação</option>
          <option value="captacao">Captação</option>
          <option value="financeiro">Financeiro</option>
        </CampoSelect>
      </div>

      <CampoArea
        id="mfb-msg"
        label="Mensagem *"
        rows={4}
        placeholder="Descreva com detalhes…"
        value={mensagem}
        onChange={(e) => setMensagem(e.target.value)}
      />

      {erro && <div className="alerta erro">{erro}</div>}

      <div className="modal-acoes">
        <button type="button" className="btn ghost" onClick={aoFechar}>
          Cancelar
        </button>
        <button
          type="button"
          className="btn primario"
          onClick={() => void salvar()}
          disabled={salvando}
        >
          {salvando ? 'Enviando…' : 'Enviar'}
        </button>
      </div>
    </Modal>
  );
}

// ── Responder ──────────────────────────────────────────────────────────────

function ModalResposta({
  feedback,
  aoFechar,
  aoSalvar,
}: {
  feedback: Feedback | null;
  aoFechar: () => void;
  aoSalvar: () => void;
}) {
  const [texto, setTexto] = useState('');
  const [erro, setErro] = useState('');
  const [salvando, setSalvando] = useState(false);

  useEffect(() => {
    setTexto(feedback?.resposta ?? '');
    setErro('');
  }, [feedback]);

  async function salvar() {
    if (!feedback) return;
    setErro('');
    setSalvando(true);
    try {
      await operacionalApi.responderFeedback(feedback.id, texto.trim());
      aoFechar();
      aoSalvar();
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não consegui enviar a resposta.');
    } finally {
      setSalvando(false);
    }
  }

  return (
    <Modal
      aberto={feedback !== null}
      aoFechar={aoFechar}
      titulo={
        <>
          Responder <span>Feedback</span>
        </>
      }
    >
      <CampoArea
        id="rfb-texto"
        label="Resposta"
        rows={4}
        placeholder="Escreva a resposta que o motorista vai ver…"
        value={texto}
        onChange={(e) => setTexto(e.target.value)}
      />

      {erro && <div className="alerta erro">{erro}</div>}

      <div className="modal-acoes">
        <button type="button" className="btn ghost" onClick={aoFechar}>
          Cancelar
        </button>
        <button
          type="button"
          className="btn primario"
          onClick={() => void salvar()}
          disabled={salvando}
        >
          {salvando ? 'Enviando…' : 'Enviar resposta'}
        </button>
      </div>
    </Modal>
  );
}
