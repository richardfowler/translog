import { useEffect, useState } from 'react';

import { Badge, Tag } from '@/components/ui/Estado';
import { Confirmacao, Modal } from '@/components/ui/Modal';
import { useToast } from '@/contexts/ToastContext';
import * as fin from '@/services/financeiro';
import type { FechamentoDetalhe } from '@/services/financeiro';
import { fData } from '@/utils/formato';
import { moeda } from '@/utils/mascaras';
import { AnexosFechamento } from './AnexosFechamento';
import { ControleAjustes } from './ControleAjustes';
import { lFechStatus, rotuloCampoAjuste } from './rotulos';
import { Icone } from '@/components/layout/Icone';

/**
 * O detalhe que o motorista confere.
 *
 * Ele não monta nada: recebe o que o financeiro montou, olha rota a rota e
 * decide entre "está tudo certo" e "tenho uma divergência". Os dois botões só
 * existem enquanto o fechamento está aberto para isso (`enviado` ou
 * `em_analise`) — depois disso a tela é só leitura, como no app.js.
 */

export function ModalMeuFechamento({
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
  const [confirmando, setConfirmando] = useState(false);
  const [ajustando, setAjustando] = useState(false);

  useEffect(() => {
    if (!id) {
      setF(null);
      return;
    }
    let vivo = true;
    setF(null);
    setErro('');
    fin
      .detalhe(id)
      .then((r) => vivo && setF(r))
      .catch((e: unknown) => {
        if (vivo) setErro(e instanceof Error ? e.message : 'Não consegui abrir o fechamento.');
      });
    return () => {
      vivo = false;
    };
  }, [id]);

  async function recarregar() {
    if (!id) return;
    try {
      setF(await fin.detalhe(id));
    } catch {
      /* a lista continua como estava; o que foi salvo já foi salvo */
    }
  }

  async function conferir() {
    if (!id) return;
    try {
      await fin.conferir(id);
      toast('ok', 'Fechamento conferido!');
      aoFechar();
      await aoMudar();
    } catch (e) {
      toast('erro', e instanceof Error ? e.message : 'Não consegui confirmar.');
    }
  }

  const podeAgir = f !== null && ['enviado', 'em_analise'].includes(f.status);

  // Quem já conferiu pode voltar atrás enquanto o financeiro não aprovou.
  // Antes, clicar em "Está tudo certo" por engano era definitivo: o motorista
  // não podia mais contestar e ninguém conseguia devolver o fechamento para
  // ele. "Está tudo certo" não reaparece aqui — ele já está feito.
  const podeVoltarAtras = f !== null && f.status === 'conferido';
  const ehFirst = f?.operacao_tipo === 'first';

  return (
    <>
      <Modal
        aberto={id !== null}
        aoFechar={aoFechar}
        titulo={
          <>
            Fechamento <span>{f?.quinzena || f?.mes_ref || ''}</span>
          </>
        }
      >
        {erro ? (
          <div className="alerta erro">{erro}</div>
        ) : !f ? (
          <p className="texto-secundario">Carregando…</p>
        ) : (
          <>
            <div className="fech-topo">
              <div>
                <div className="texto-menor texto-secundario">
                  {f.periodo_inicio ? `${fData(f.periodo_inicio)} a ${fData(f.periodo_fim)}` : '—'} ·{' '}
                  {f.itens.length} {ehFirst ? 'coleta(s)' : 'rota(s)'}
                </div>
                <div className="margem-topo-pequena">
                  <Badge status={f.status}>{lFechStatus(f.status)}</Badge>
                </div>
              </div>
              <div className="fech-total">
                <div className="fech-total-r">Total</div>
                <div className="fech-total-v grande">{moeda(f.valor_total)}</div>
              </div>
            </div>

            {f.obs_admin && <div className="alerta texto-menor"><Icone nome="message-square" tamanho={13} /> {f.obs_admin}</div>}

            {f.ajustes.length > 0 && (
              <div className="bloco margem-baixo-media">
                <div className="bloco-titulo"><Icone nome="scale" /> Seus ajustes</div>
                <div className="lista-ajustes">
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
                      <Badge
                        status={
                          a.status === 'aceito'
                            ? 'aprovado'
                            : a.status === 'recusado'
                              ? 'reprovado'
                              : 'aberto'
                        }
                      >
                        {a.status === 'aceito'
                          ? 'Aceito'
                          : a.status === 'recusado'
                            ? 'Recusado'
                            : 'Em aberto'}
                      </Badge>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="bloco-titulo">Rotas deste fechamento</div>
            <TabelaItens f={f} ehFirst={ehFirst} />

            <AnexosFechamento fechamento={f} aoMudar={recarregar} />
          </>
        )}

        <div className="modal-acoes">
          {podeAgir ? (
            <>
              <button type="button" className="btn ghost" onClick={aoFechar}>
                Fechar
              </button>
              <button type="button" className="btn outline" onClick={() => setAjustando(true)}>
                <Icone nome="scale" tamanho={15} /> Tenho uma divergência
              </button>
              <button type="button" className="btn primario" onClick={() => setConfirmando(true)}>
                <Icone nome="check" tamanho={15} /> Está tudo certo
              </button>
            </>
          ) : podeVoltarAtras ? (
            <>
              <button type="button" className="btn ghost" onClick={aoFechar}>
                Fechar
              </button>
              <button type="button" className="btn outline" onClick={() => setAjustando(true)}>
                <Icone nome="scale" tamanho={15} /> Achei uma divergência depois
              </button>
            </>
          ) : (
            <button type="button" className="btn primario" onClick={aoFechar}>
              Fechar
            </button>
          )}
        </div>
      </Modal>

      <Confirmacao
        aberto={confirmando}
        aoFechar={() => setConfirmando(false)}
        aoConfirmar={() => void conferir()}
        titulo="Confirmar que está tudo certo?"
        texto="Você concorda com os valores deste fechamento. Depois disso ele segue para pagamento."
        icone="check-circle-2"
        textoOk="Confirmar"
      />

      {f && (
        <ControleAjustes
          aberto={ajustando}
          fechamento={f}
          aoFechar={() => setAjustando(false)}
          aoEnviar={async () => {
            setAjustando(false);
            aoFechar();
            await aoMudar();
          }}
        />
      )}
    </>
  );
}

/**
 * No First a coluna que importa é o KM rodado (ida + volta), e não existe
 * "paradas" — a coleta se paga por faixa de KM. Por isso o cabeçalho muda.
 */
function TabelaItens({ f, ehFirst }: { f: FechamentoDetalhe; ehFirst: boolean }) {
  const nNum = (n: number | null) => (n != null ? Number(n).toLocaleString('pt-BR') : '—');

  return (
    <div className="tabela-rolavel">
      <table className="tabela-frete tabela-rotas">
        <thead>
          <tr>
            <th>Rota</th>
            <th>Data</th>
            <th>Placa</th>
            <th>KM</th>
            {!ehFirst && <th>Paradas</th>}
            <th>Frete</th>
            <th>Pedágio</th>
            <th>Dom/Fer.</th>
            <th>Desloc.</th>
            <th>Total</th>
          </tr>
        </thead>
        <tbody>
          {f.itens.map((i) => (
            <tr key={i.id}>
              <td>{i.num_rota || '—'}</td>
              <td>{fData(i.data_viagem)}</td>
              <td>{i.placa || '—'}</td>
              <td>{ehFirst ? nNum(i.km_total ?? i.km) : nNum(i.km)}</td>
              {!ehFirst && <td>{i.qt_paradas ?? '—'}</td>}
              <td>{moeda(i.valor_frete)}</td>
              <td>{moeda(i.valor_pedagio)}</td>
              <td>{moeda(i.valor_dom_feriado)}</td>
              <td>{moeda(i.valor_deslocamento)}</td>
              <td>
                <strong>{moeda(i.valor_calculado)}</strong>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
