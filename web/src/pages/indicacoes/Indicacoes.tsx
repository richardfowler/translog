import { useCallback, useEffect, useState } from 'react';

import { CampoArea, CampoSelect, CampoTexto } from '@/components/ui/Campo';
import { Icone } from '@/components/layout/Icone';
import { Badge, Carregando, Tag, Vazio } from '@/components/ui/Estado';
import { Confirmacao, Modal } from '@/components/ui/Modal';
import { Tabs } from '@/components/ui/Tabs';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { useDebounce } from '@/hooks/useDebounce';
import * as indicacoesApi from '@/services/indicacoes';
import type { Indicacao, IndicacoesDoEscritorio } from '@/services/indicacoes';
import * as motoristasApi from '@/services/motoristas';
import type { Motorista } from '@/types/motorista';
import { fData } from '@/utils/formato';
import { moeda } from '@/utils/mascaras';
import { infoIndic } from './statusIndicacao';

/**
 * Indicações — o controle do escritório.
 *
 * Quem enxerga a tela é `indicacoes_ver` (admin, colaborador e operador). Quem
 * pode DECIDIR — liberar, pagar, recusar, mudar valor — é `indicacoes`, que o
 * operador não tem: indicação é bonificação, e liberar e pagar é dinheiro. O
 * operador consulta para responder ao motorista que pergunta "e a minha
 * indicação?", mas não decide nada.
 *
 * Duas caixas de diálogo nativas do navegador (`prompt`) foram substituídas
 * por modais: recusar (que pede o motivo) e alterar o valor. O app.js já havia
 * trocado os `confirm()` por modal pelo mesmo motivo; estes dois ficaram para
 * trás. A validação e as mensagens são as mesmas.
 */

const ABAS = [
  { valor: '', rotulo: 'Todas' },
  { valor: 'liberado', rotulo: 'A pagar' },
  { valor: 'cadastrado', rotulo: 'Cadastrado' },
  { valor: 'aprovado', rotulo: 'Aprovado' },
  { valor: 'pago', rotulo: 'Pagas' },
];

export function Indicacoes() {
  const toast = useToast();
  const { pode } = useAuth();

  // Consultar é de todo mundo que abre a tela; decidir é de quem cuida de
  // dinheiro. Mesma separação de backend/lib/permissoes.js.
  const podeDecidir = pode('indicacoes');

  const [filtro, setFiltro] = useState('');
  const [busca, setBusca] = useState('');
  const buscaAtrasada = useDebounce(busca, 300);

  const [dados, setDados] = useState<IndicacoesDoEscritorio | null>(null);
  const [erro, setErro] = useState('');

  const [valorPadrao, setValorPadrao] = useState('');
  const [msgValorPadrao, setMsgValorPadrao] = useState<{ ok: boolean; texto: string } | null>(null);

  const [modalNova, setModalNova] = useState(false);
  const [pagando, setPagando] = useState<Indicacao | null>(null);
  const [liberando, setLiberando] = useState<Indicacao | null>(null);
  const [recusando, setRecusando] = useState<Indicacao | null>(null);
  const [mudandoValor, setMudandoValor] = useState<Indicacao | null>(null);
  const [desfazendoRecusa, setDesfazendoRecusa] = useState<Indicacao | null>(null);

  const carregar = useCallback(async () => {
    setDados(null);
    setErro('');
    try {
      const d = await indicacoesApi.listar({
        ...(filtro ? { status: filtro } : {}),
        ...(buscaAtrasada ? { busca: buscaAtrasada } : {}),
      });
      setDados(d);
      // O campo do valor padrão só é preenchido enquanto ninguém digitou nele.
      setValorPadrao((atual) => atual || String(d.valor_padrao));
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não consegui carregar as indicações.');
    }
  }, [filtro, buscaAtrasada]);

  useEffect(() => {
    void carregar();
  }, [carregar]);

  async function mudar(id: string, corpo: Record<string, unknown>, mensagem: string) {
    try {
      await indicacoesApi.atualizar(id, corpo);
      toast('ok', mensagem);
      void carregar();
    } catch (e) {
      toast('erro', e instanceof Error ? e.message : 'Não consegui atualizar.');
    }
  }

  async function salvarValorPadrao() {
    setMsgValorPadrao(null);
    const valor = Number(valorPadrao);
    if (!isFinite(valor) || valor < 0) {
      toast('erro', 'Informe um valor válido.');
      return;
    }
    try {
      await indicacoesApi.salvarValorPadrao(valor);
      setMsgValorPadrao({
        ok: true,
        texto: `Novo valor padrão: ${moeda(valor)}. Vale para as próximas indicações.`,
      });
      void carregar();
    } catch (e) {
      setMsgValorPadrao({
        ok: false,
        texto: e instanceof Error ? e.message : 'Não consegui salvar.',
      });
    }
  }

  return (
    <section className="sec ativa">
      <div className="sec-header">
        <h2 className="titulo">Indicações</h2>
        {podeDecidir && (
          <button type="button" className="btn ghost sm" onClick={() => setModalNova(true)}>
            + Lançar indicação
          </button>
        )}
      </div>

      <div className="stats">
        <div className="stat destaque">
          <div className="stat-v">{moeda(dados?.totais.a_pagar ?? 0)}</div>
          <div className="stat-r">A pagar</div>
        </div>
        <div className="stat">
          <div className="stat-v">{moeda(dados?.totais.pago ?? 0)}</div>
          <div className="stat-r">Já pago</div>
        </div>
        <div className="stat">
          <div className="stat-v">{dados?.totais.em_andamento ?? 0}</div>
          <div className="stat-r">Em andamento</div>
        </div>
        <div className="stat">
          <div className="stat-v">{dados?.totais.total ?? 0}</div>
          <div className="stat-r">Total</div>
        </div>
      </div>

      {/* O valor padrão é decisão de dinheiro: só quem pode decidir vê. */}
      {podeDecidir && (
        <div className="bloco">
          <div className="bloco-titulo"><Icone nome="banknote" /> Valor padrão da indicação</div>
          <div className="linha-valor-padrao">
            <CampoTexto
              id="indic-valor-padrao"
              className="campo-estreito campo-sem-margem"
              label="Valor (R$)"
              type="number"
              min={0}
              step={0.01}
              value={valorPadrao}
              onChange={(e) => setValorPadrao(e.target.value)}
            />
            <button type="button" className="btn primario sm" onClick={() => void salvarValorPadrao()}>
              Salvar
            </button>
          </div>
          {msgValorPadrao && (
            <div className={`alerta ${msgValorPadrao.ok ? 'ok' : 'erro'} margem-topo`}>
              {msgValorPadrao.texto}
            </div>
          )}
        </div>
      )}

      <Tabs abas={ABAS} valor={filtro} aoTrocar={setFiltro} />

      <div className="filtros">
        <input
          type="text"
          id="busca-indic"
          className="busca"
          placeholder="Quem indicou, quem foi indicado ou o código…"
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
        />
      </div>

      <div className="cards">
        {erro ? (
          <div className="alerta erro">{erro}</div>
        ) : dados === null ? (
          <Carregando />
        ) : dados.indicacoes.length === 0 ? (
          <Vazio icone="gift">
            {busca || filtro
              ? 'Nenhuma indicação com esse filtro.'
              : 'Nenhuma indicação registrada ainda.'}
          </Vazio>
        ) : (
          dados.indicacoes.map((i) => {
            const st = infoIndic(i.status);
            return (
              <div className="card" key={i.id}>
                <div className="card-h">
                  <div>
                    <div className="card-nome">
                      <Icone nome={st.ic} tamanho={13} /> {i.indicador_nome} <span className="peso-normal">indicou</span>{' '}
                      {i.indicado_nome || '—'}
                    </div>
                    <div className="card-sub">
                      {fData(i.criado_em)}
                      {i.codigo_usado ? ` · código ${i.codigo_usado}` : ''} · {i.origem}
                    </div>
                  </div>
                  <Badge status={st.badge}>{st.rotulo}</Badge>
                </div>

                <div className="card-meta">
                  <Tag><Icone nome="banknote" tamanho={12} /> {moeda(i.valor)}</Tag>
                  {i.indicado_status && <Tag>Indicado: {i.indicado_status}</Tag>}
                  {i.aprovado_em && <Tag><Icone nome="check-circle-2" tamanho={12} /> aprovado {fData(i.aprovado_em)}</Tag>}
                  {i.liberado_em && <Tag><Icone nome="banknote" tamanho={12} /> liberado {fData(i.liberado_em)}</Tag>}
                  {i.pago_em && <Tag><Icone nome="party-popper" tamanho={12} /> pago {fData(i.pago_em)}</Tag>}
                </div>

                {st.ajuda && ['cadastrado', 'aprovado'].includes(i.status) && (
                  <div className="indic-passo">{st.ajuda}</div>
                )}
                {i.motivo && <div className="indic-passo indic-passo-recusa">{i.motivo}</div>}

                {podeDecidir && (
                  <div className="card-acoes">
                    {i.status === 'liberado' && (
                      <button type="button" className="btn sm btn-aprovar" onClick={() => setPagando(i)}>
                        <Icone nome="banknote" tamanho={15} /> Marcar como paga
                      </button>
                    )}
                    {i.status === 'aprovado' && (
                      <button type="button" className="btn ghost sm" onClick={() => setLiberando(i)}>
                        Liberar sem esperar o fechamento
                      </button>
                    )}
                    {['cadastrado', 'aprovado', 'liberado'].includes(i.status) && (
                      <>
                        <button
                          type="button"
                          className="btn ghost sm"
                          onClick={() => setMudandoValor(i)}
                        >
                          <Icone nome="pencil" tamanho={15} /> Valor
                        </button>
                        <button type="button" className="btn ghost sm" onClick={() => setRecusando(i)}>
                          Recusar
                        </button>
                      </>
                    )}

                    {/* Desfazer a recusa. A máquina de estados do servidor já
                        aceitava `recusado → aprovado` (indicacoes.js, a única
                        do sistema com transições declaradas), mas nenhum botão
                        na tela chegava lá — recusar por engano era definitivo
                        para quem só tinha a interface. */}
                    {i.status === 'recusado' && (
                      <button type="button" className="btn ghost sm" onClick={() => setDesfazendoRecusa(i)}>
                        <Icone nome="refresh-cw" tamanho={15} /> Desfazer a recusa
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      <Confirmacao
        aberto={pagando !== null}
        aoFechar={() => setPagando(null)}
        aoConfirmar={() => pagando && void mudar(pagando.id, { status: 'pago' }, 'Indicação paga!')}
        titulo="Marcar esta indicação como paga?"
        texto="O motorista é avisado de que a bonificação foi paga."
        icone="banknote"
        textoOk="Confirmar pagamento"
      />

      <Confirmacao
        aberto={liberando !== null}
        aoFechar={() => setLiberando(null)}
        aoConfirmar={() =>
          liberando && void mudar(liberando.id, { status: 'liberado' }, 'Indicação liberada.')
        }
        titulo="Liberar antes do primeiro fechamento?"
        texto="A regra é liberar só depois que o indicado recebe o primeiro fechamento. Liberar agora é uma exceção — ela fica registrada na auditoria."
        icone="alert-triangle"
        textoOk="Liberar mesmo assim"
      />

      <Confirmacao
        aberto={desfazendoRecusa !== null}
        aoFechar={() => setDesfazendoRecusa(null)}
        aoConfirmar={() =>
          desfazendoRecusa &&
          void mudar(desfazendoRecusa.id, { status: 'aprovado' }, 'Recusa desfeita.')
        }
        titulo="Desfazer a recusa desta indicação?"
        texto="Ela volta para “aprovada” e segue o fluxo normal: a bonificação é liberada quando o primeiro fechamento do indicado for pago. A mudança fica registrada na auditoria."
        icone="refresh-cw"
        textoOk="Desfazer a recusa"
      />

      <ModalRecusar
        indicacao={recusando}
        aoFechar={() => setRecusando(null)}
        aoConfirmar={(motivo) =>
          recusando &&
          void mudar(recusando.id, { status: 'recusado', motivo }, 'Indicação recusada.')
        }
      />

      <ModalValor
        indicacao={mudandoValor}
        aoFechar={() => setMudandoValor(null)}
        aoConfirmar={(valor) =>
          mudandoValor && void mudar(mudandoValor.id, { valor }, 'Valor atualizado.')
        }
      />

      <ModalNovaIndicacao
        aberto={modalNova}
        aoFechar={() => setModalNova(false)}
        aoSalvar={() => {
          toast('ok', 'Indicação registrada!');
          void carregar();
        }}
      />
    </section>
  );
}

// ── Recusar (era um prompt do navegador) ───────────────────────────────────

function ModalRecusar({
  indicacao,
  aoFechar,
  aoConfirmar,
}: {
  indicacao: Indicacao | null;
  aoFechar: () => void;
  aoConfirmar: (motivo: string) => void;
}) {
  const [motivo, setMotivo] = useState('');
  const [erro, setErro] = useState('');

  useEffect(() => {
    setMotivo('');
    setErro('');
  }, [indicacao]);

  function confirmar() {
    const texto = motivo.trim();
    if (!texto) {
      setErro('Escreva o motivo — o motorista lê essa mensagem.');
      return;
    }
    aoFechar();
    aoConfirmar(texto);
  }

  return (
    <Modal aberto={indicacao !== null} aoFechar={aoFechar} titulo="Recusar indicação">
      <p className="texto-modal-nota">
        Por que esta indicação está sendo recusada? O motorista lê exatamente este texto.
      </p>
      <CampoArea
        id="mri-motivo"
        label="Motivo"
        rows={3}
        autoFocus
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
          Recusar
        </button>
      </div>
    </Modal>
  );
}

// ── Alterar valor (era um prompt do navegador) ─────────────────────────────

function ModalValor({
  indicacao,
  aoFechar,
  aoConfirmar,
}: {
  indicacao: Indicacao | null;
  aoFechar: () => void;
  aoConfirmar: (valor: number) => void;
}) {
  const [valor, setValor] = useState('');
  const [erro, setErro] = useState('');

  useEffect(() => {
    setValor(indicacao ? String(indicacao.valor ?? '') : '');
    setErro('');
  }, [indicacao]);

  function confirmar() {
    // A vírgula é aceita como separador decimal, como no prompt original.
    const n = Number(String(valor).replace(',', '.'));
    if (!isFinite(n) || n < 0) {
      setErro('Valor inválido.');
      return;
    }
    aoFechar();
    aoConfirmar(n);
  }

  return (
    <Modal aberto={indicacao !== null} aoFechar={aoFechar} titulo="Valor desta indicação">
      <CampoTexto
        id="mvi-valor"
        label="Valor (R$)"
        inputMode="decimal"
        autoFocus
        value={valor}
        onChange={(e) => {
          setValor(e.target.value);
          setErro('');
        }}
        erro={erro || null}
      />
      <div className="modal-acoes">
        <button type="button" className="btn ghost" onClick={aoFechar}>
          Cancelar
        </button>
        <button type="button" className="btn primario" onClick={confirmar}>
          Salvar
        </button>
      </div>
    </Modal>
  );
}

// ── Lançamento manual ──────────────────────────────────────────────────────

function ModalNovaIndicacao({
  aberto,
  aoFechar,
  aoSalvar,
}: {
  aberto: boolean;
  aoFechar: () => void;
  aoSalvar: () => void;
}) {
  const [motoristas, setMotoristas] = useState<Motorista[] | null>(null);
  const [indicador, setIndicador] = useState('');
  const [indicado, setIndicado] = useState('');
  const [valor, setValor] = useState('');
  const [padrao, setPadrao] = useState('');
  const [erro, setErro] = useState('');
  const [salvando, setSalvando] = useState(false);

  useEffect(() => {
    if (!aberto) return;
    setErro('');
    setValor('');
    setIndicador('');
    setIndicado('');

    let vivo = true;
    setMotoristas(null);
    motoristasApi
      .listar({ limit: 500 })
      .then((r) => vivo && setMotoristas(r.dados))
      .catch(() => vivo && setMotoristas([]));
    indicacoesApi
      .valorPadrao()
      .then(({ valor: v }) => vivo && setPadrao(String(v)))
      .catch(() => {});
    return () => {
      vivo = false;
    };
  }, [aberto]);

  async function salvar() {
    setErro('');
    setSalvando(true);
    try {
      await indicacoesApi.criar({
        id_indicador: indicador,
        id_indicado: indicado,
        valor: valor || undefined,
      });
      aoFechar();
      aoSalvar();
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não consegui registrar.');
    } finally {
      setSalvando(false);
    }
  }

  const opcoes =
    motoristas === null ? (
      <option>Carregando…</option>
    ) : (
      <>
        <option value="">— Selecione —</option>
        {motoristas.map((m) => (
          <option key={m.id} value={m.id}>
            {m.nome}
          </option>
        ))}
      </>
    );

  return (
    <Modal
      aberto={aberto}
      aoFechar={aoFechar}
      titulo={
        <>
          Lançar <span>Indicação</span>
        </>
      }
    >
      <p className="texto-modal-nota">
        Para a indicação que aconteceu por telefone, sem o código ter sido usado no cadastro.
      </p>

      <CampoSelect
        id="mni-indicador"
        label="Quem indicou *"
        value={indicador}
        onChange={(e) => setIndicador(e.target.value)}
      >
        {opcoes}
      </CampoSelect>

      <CampoSelect
        id="mni-indicado"
        label="Quem foi indicado *"
        value={indicado}
        onChange={(e) => setIndicado(e.target.value)}
      >
        {opcoes}
      </CampoSelect>

      <CampoTexto
        id="mni-valor"
        label="Valor (R$)"
        type="number"
        min={0}
        step={0.01}
        placeholder={padrao}
        value={valor}
        onChange={(e) => setValor(e.target.value)}
        dica="Em branco, usa o valor padrão."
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
          {salvando ? 'Registrando…' : 'Registrar'}
        </button>
      </div>
    </Modal>
  );
}
