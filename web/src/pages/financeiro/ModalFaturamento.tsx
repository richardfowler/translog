import { useCallback, useEffect, useState } from 'react';

import { SelosOperacao } from '@/components/SelosOperacao';
import { Badge, Tag } from '@/components/ui/Estado';
import { Confirmacao, Modal } from '@/components/ui/Modal';
import { MotivoRecusa } from '@/components/ui/MotivoRecusa';
import { useToast } from '@/contexts/ToastContext';
import * as fin from '@/services/financeiro';
import type { AjusteFechamento, FechamentoDetalhe, StatusFechamento } from '@/services/financeiro';
import { fData } from '@/utils/formato';
import { moeda } from '@/utils/mascaras';
import { AnexosFechamento } from './AnexosFechamento';
import { ImportarRotas } from './ImportarRotas';
import { lFechStatusCurto, rotuloCampoAjuste } from './rotulos';
import { Icone } from '@/components/layout/Icone';

/**
 * O faturamento do lado do escritório: montar, enviar, responder e pagar.
 *
 * Os botões do rodapé mudam com o estado, exatamente como no `renderEdicaoFaturamento`:
 *   rascunho                        → Apagar / Enviar ao motorista
 *   enviado, conferido, em_analise  → Aprovar
 *   aprovado                        → Marcar como pago
 *   o resto                         → só fechar
 *
 * E só o rascunho é editável: depois de enviado, as rotas não mudam mais —
 * o que muda é via ajuste aceito, que é o caminho auditável.
 */

export function ModalFaturamento({
  id,
  aoFechar,
  aoMudar,
}: {
  id: string | null;
  aoFechar: () => void;
  aoMudar: () => void | Promise<void>;
}) {
  const toast = useToast();
  const [f, setF] = useState<FechamentoDetalhe | null>(null);
  const [erro, setErro] = useState('');
  const [confirmando, setConfirmando] = useState<'apagar' | 'enviar' | 'reabrir' | null>(null);
  const [recusando, setRecusando] = useState<AjusteFechamento | null>(null);

  const recarregar = useCallback(async () => {
    if (!id) return;
    try {
      setF(await fin.detalhe(id));
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não consegui abrir o faturamento.');
    }
  }, [id]);

  useEffect(() => {
    if (!id) {
      setF(null);
      return;
    }
    setF(null);
    setErro('');
    void recarregar();
  }, [id, recarregar]);

  async function apagar() {
    if (!id) return;
    try {
      await fin.apagar(id);
      toast('ok', 'Faturamento apagado.');
      aoFechar();
      await aoMudar();
    } catch (e) {
      toast('erro', e instanceof Error ? e.message : 'Não consegui apagar.');
    }
  }

  async function enviar() {
    if (!id) return;
    try {
      await fin.enviar(id);
      toast('ok', 'Enviado! O motorista já foi avisado.');
      aoFechar();
      await aoMudar();
    } catch (e) {
      toast('erro', e instanceof Error ? e.message : 'Não consegui enviar.');
    }
  }

  async function mudarStatus(status: StatusFechamento) {
    if (!id) return;
    try {
      await fin.mudarStatus(id, status);
      toast('ok', status === 'pago' ? 'Marcado como pago.' : 'Fechamento aprovado.');
      aoFechar();
      await aoMudar();
    } catch (e) {
      toast('erro', e instanceof Error ? e.message : 'Não consegui mudar o status.');
    }
  }

  async function removerRota(idItem: string) {
    try {
      await fin.removerItem(idItem);
      await recarregar();
    } catch (e) {
      toast('erro', e instanceof Error ? e.message : 'Não consegui remover a rota.');
    }
  }

  /** Aceitar é um clique; recusar pede o motivo — é ele que o motorista lê. */
  async function responder(ajuste: AjusteFechamento, status: 'aceito' | 'recusado', resposta: string) {
    try {
      await fin.responderAjuste(ajuste.id, { status, resposta });
      toast('ok', status === 'aceito' ? 'Ajuste aceito — o valor foi corrigido.' : 'Ajuste recusado com o motivo registrado.');
      await recarregar();
    } catch (e) {
      toast('erro', e instanceof Error ? e.message : 'Não consegui responder o ajuste.');
    }
  }

  const editavel = f?.status === 'rascunho';

  return (
    <>
      <Modal
        aberto={id !== null}
        aoFechar={aoFechar}
        titulo={
          <>
            Faturamento <span>{f?.motorista_nome ?? ''}</span>
          </>
        }
      >
        {erro ? (
          <div className="alerta erro">{erro}</div>
        ) : !f ? (
          <p className="texto-secundario">Carregando…</p>
        ) : (
          <>
            <div className="card-meta margem-baixo-media">
              <SelosOperacao
                operacao={f.operacao_nome}
                operacao_tipo={f.operacao_tipo}
                cod_hub={f.cod_hub}
                hub_cidade={f.hub_cidade}
                hub_uf={f.hub_uf}
              />
              <Tag><Icone nome="calendar-days" tamanho={12} /> {f.quinzena || f.mes_ref}</Tag>
              <Tag>
                <Icone nome="calendar-days" tamanho={12} /> {f.periodo_inicio ? `${fData(f.periodo_inicio)} a ${fData(f.periodo_fim)}` : '—'}
              </Tag>
              <Badge status={f.status}>{lFechStatusCurto(f.status)}</Badge>
            </div>

            {editavel && <ImportarRotas idFechamento={f.id} aoImportar={recarregar} />}

            <div className="fech-rotas-cabecalho">
              <div className="bloco-titulo sem-margem">Rotas ({f.itens.length})</div>
              <div className="fech-total">
                <div className="fech-total-r">Total</div>
                <div className="fech-total-v">{moeda(f.valor_total)}</div>
              </div>
            </div>

            {f.itens.length === 0 ? (
              <p className="texto-secundario">Nenhuma rota ainda. Importe a planilha acima.</p>
            ) : (
              <div className="tabela-rolavel">
                <table className="tabela-frete tabela-rotas">
                  <thead>
                    <tr>
                      <th>Rota</th>
                      <th>Data</th>
                      <th>Placa</th>
                      <th>KM</th>
                      <th>Paradas</th>
                      <th>Frete</th>
                      <th>Pedágio</th>
                      <th>Dom/Fer.</th>
                      <th>Desloc.</th>
                      <th>Total</th>
                      {editavel && <th />}
                    </tr>
                  </thead>
                  <tbody>
                    {f.itens.map((i) => (
                      <tr key={i.id}>
                        <td>{i.num_rota || '—'}</td>
                        <td>{fData(i.data_viagem)}</td>
                        <td>{i.placa || '—'}</td>
                        <td>{i.km != null ? Number(i.km).toLocaleString('pt-BR') : '—'}</td>
                        <td>{i.qt_paradas ?? '—'}</td>
                        <td>{moeda(i.valor_frete)}</td>
                        <td>{moeda(i.valor_pedagio)}</td>
                        <td>{moeda(i.valor_dom_feriado)}</td>
                        <td>{moeda(i.valor_deslocamento)}</td>
                        <td>
                          <strong>{moeda(i.valor_calculado)}</strong>
                        </td>
                        {editavel && (
                          <td>
                            <button
                              type="button"
                              className="btn-x"
                              title="Remover"
                              aria-label="Remover esta rota do fechamento"
                              onClick={() => void removerRota(i.id)}
                            >
                              <Icone nome="x" tamanho={13} />
                            </button>
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {f.ajustes.length > 0 && (
              <>
                <hr className="sep" />
                <div className="bloco-titulo"><Icone nome="scale" /> Ajustes pedidos pelo motorista</div>
                {f.obs_motorista && (
                  <div className="alerta texto-menor"><Icone nome="message-square" tamanho={13} /> {f.obs_motorista}</div>
                )}
                <div className="lista-ajustes margem-topo-menor">
                  {f.ajustes.map((a) => (
                    <div key={a.id} className={`ajuste-linha ${a.status}`}>
                      <div>
                        <strong>{rotuloCampoAjuste(a.campo)}</strong>
                        {a.num_rota && <Tag>Rota {a.num_rota}</Tag>}
                        <div className="ajuste-valores">
                          {moeda(a.valor_original)} →{' '}
                          <strong>{a.valor_ajustado != null ? moeda(a.valor_ajustado) : '—'}</strong>
                        </div>
                        {a.observacao && <div className="ajuste-obs">{a.observacao}</div>}
                        {a.resposta && (
                          <div className="ajuste-resposta">
                            <strong>Resposta:</strong> {a.resposta}
                          </div>
                        )}
                      </div>
                      {a.status === 'aberto' ? (
                        <div className="ajuste-botoes">
                          <button
                            type="button"
                            className="btn ghost sm"
                            onClick={() => setRecusando(a)}
                          >
                            Recusar
                          </button>
                          <button
                            type="button"
                            className="btn sm aceitar"
                            onClick={() => void responder(a, 'aceito', 'Ajuste aceito.')}
                          >
                            Aceitar
                          </button>
                        </div>
                      ) : (
                        <Badge status={a.status === 'aceito' ? 'aprovado' : 'reprovado'}>
                          {a.status === 'aceito' ? 'Aceito' : 'Recusado'}
                        </Badge>
                      )}
                    </div>
                  ))}
                </div>
              </>
            )}

            {f.status !== 'rascunho' && (
              <AnexosFechamento fechamento={f} aoMudar={recarregar} />
            )}
          </>
        )}

        <div className="modal-acoes">
          <AcoesFaturamento
            status={f?.status}
            aoFechar={aoFechar}
            aoApagar={() => setConfirmando('apagar')}
            aoEnviar={() => setConfirmando('enviar')}
            aoAprovar={() => void mudarStatus('aprovado')}
            aoPagar={() => void mudarStatus('pago')}
            aoReabrir={() => setConfirmando('reabrir')}
          />
        </div>
      </Modal>

      <Confirmacao
        aberto={confirmando === 'apagar'}
        aoFechar={() => setConfirmando(null)}
        aoConfirmar={() => void apagar()}
        titulo="Apagar este faturamento?"
        texto="As rotas importadas serão perdidas. Só vale para faturamento que ainda não foi enviado."
        icone="trash-2"
        textoOk="Apagar"
        perigo
      />

      <Confirmacao
        aberto={confirmando === 'reabrir'}
        aoFechar={() => setConfirmando(null)}
        aoConfirmar={() => void mudarStatus('em_analise')}
        titulo="Reabrir este fechamento?"
        texto="A aprovação é desfeita, o lançamento criado no Financeiro é retirado e o motorista é avisado. Se esse lançamento já tiver saído de “pendente”, o servidor recusa — nesse caso ajuste por lá primeiro."
        icone="refresh-cw"
        textoOk="Reabrir"
      />

      <Confirmacao
        aberto={confirmando === 'enviar'}
        aoFechar={() => setConfirmando(null)}
        aoConfirmar={() => void enviar()}
        titulo="Enviar ao motorista?"
        texto="Ele recebe um aviso e passa a poder conferir. Depois de enviado, as rotas não podem mais ser alteradas."
        icone="send"
        textoOk="Enviar"
      />

      <MotivoRecusa
        aberto={recusando !== null}
        titulo="Recusar o ajuste pedido"
        sub="O motorista vai ver esta mensagem no lugar do ajuste recusado."
        rotulo="Motivo da recusa"
        placeholder="Ex: o pedágio já entrou na linha de deslocamento."
        textoOk="Recusar"
        mensagemMinimo="Escreva o motivo — o motorista precisa saber por que o ajuste não foi aceito."
        aoFechar={() => setRecusando(null)}
        aoConfirmar={(motivo) => {
          if (recusando) void responder(recusando, 'recusado', motivo);
          setRecusando(null);
        }}
      />
    </>
  );
}

function AcoesFaturamento({
  status,
  aoFechar,
  aoApagar,
  aoEnviar,
  aoAprovar,
  aoPagar,
  aoReabrir,
}: {
  status: StatusFechamento | undefined;
  aoFechar: () => void;
  aoApagar: () => void;
  aoEnviar: () => void;
  aoAprovar: () => void;
  aoPagar: () => void;
  aoReabrir: () => void;
}) {
  if (status === 'rascunho') {
    return (
      <>
        <button type="button" className="btn ghost" onClick={aoFechar}>
          Fechar
        </button>
        <button type="button" className="btn ghost" onClick={aoApagar}>
          <Icone nome="trash-2" tamanho={15} /> Apagar
        </button>
        <button type="button" className="btn primario" onClick={aoEnviar}>
          <Icone nome="send" tamanho={15} /> Enviar ao motorista
        </button>
      </>
    );
  }
  if (status && ['conferido', 'em_analise', 'enviado'].includes(status)) {
    return (
      <>
        <button type="button" className="btn ghost" onClick={aoFechar}>
          Fechar
        </button>
        <button type="button" className="btn primario" onClick={aoAprovar}>
          <Icone nome="check" tamanho={15} /> Aprovar
        </button>
      </>
    );
  }
  if (status === 'aprovado') {
    return (
      <>
        <button type="button" className="btn ghost" onClick={aoFechar}>
          Fechar
        </button>
        {/* O caminho de volta. Aprovar errado acontecia e não tinha conserto
            pela tela: o botão de aprovar sumia e só sobrava "marcar como
            pago". Reabrir apaga o lançamento que a aprovação criou no
            Financeiro — o servidor recusa se ele já tiver saído de
            "pendente". Depois de PAGO não aparece: ali a bonificação de
            indicação já foi liberada. */}
        <button type="button" className="btn ghost" onClick={aoReabrir}>
          <Icone nome="refresh-cw" tamanho={15} /> Reabrir para análise
        </button>
        <button type="button" className="btn primario" onClick={aoPagar}>
          <Icone nome="banknote" tamanho={15} /> Marcar como pago
        </button>
      </>
    );
  }
  return (
    <button type="button" className="btn primario" onClick={aoFechar}>
      Fechar
    </button>
  );
}
