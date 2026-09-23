import { useCallback, useEffect, useState } from 'react';

import { Badge, Tag, Vazio } from '@/components/ui/Estado';
import { Icone } from '@/components/layout/Icone';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { ehArquivoPdf } from '@/utils/arquivos';
import * as fin from '@/services/financeiro';
import type { Desconto, FechamentoDoMotorista } from '@/services/financeiro';
import { fData } from '@/utils/formato';
import { moeda } from '@/utils/mascaras';
import { Espelhos } from './Espelhos';
import { PedirEspelho } from './PedirEspelho';
import { ModalContestarDesconto } from './ModalContestarDesconto';
import { ModalMeuFechamento } from './ModalMeuFechamento';
import { ICONE_DESCONTO, lFechStatus, lStatusDesconto, rotuloDesconto } from './rotulos';

/**
 * Meu Faturamento — a caixa de entrada do motorista.
 *
 * Aqui chegam os fechamentos que o financeiro monta. Ele confere as rotas e os
 * valores: se estiver tudo certo, confirma; se algo estiver diferente, aponta
 * o ajuste. Abaixo ficam os descontos (com o motivo, e o botão de discordar) e
 * os espelhos de pagamento em PDF.
 */

export function MeuFaturamento() {
  const { usuario } = useAuth();
  const [aberto, setAberto] = useState<string | null>(null);
  // Muda quando um pedido é atendido: a lista de espelhos precisa recarregar
  // para o arquivo recém-enviado aparecer sem a pessoa atualizar a página.
  const [versaoEspelhos, setVersaoEspelhos] = useState(0);

  const [fechamentos, setFechamentos] = useState<FechamentoDoMotorista[] | null>(null);
  const [erro, setErro] = useState('');

  const carregar = useCallback(async () => {
    setErro('');
    try {
      setFechamentos(await fin.meus());
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não consegui carregar os fechamentos.');
      setFechamentos([]);
    }
  }, []);

  useEffect(() => {
    void carregar();
  }, [carregar]);

  const aguardando = (fechamentos ?? []).filter((f) => f.status === 'enviado').length;

  return (
    <section className="sec ativa">
      <h2 className="titulo">
        <Icone nome="wallet" /> Meu Faturamento
      </h2>
      <p className="texto-secundario margem-baixo-media">
        Aqui chegam os fechamentos que o financeiro monta. Confira as rotas e os valores: se estiver
        tudo certo, confirme; se algo estiver diferente, aponte o ajuste.
      </p>

      {aguardando > 0 && (
        <div className="alerta margem-baixo-media">
          <Icone nome="mailbox" tamanho={15} />
          {/* Num <span>: `.alerta` é flex, e o texto solto com <strong>
              se partia em colunas. */}
          <span>
            Você tem <strong>{aguardando} fechamento(s)</strong> aguardando a sua conferência. Abra,
            confira as rotas e confirme — ou aponte o que está diferente.
          </span>
        </div>
      )}

      <div className="bloco">
        <div className="bloco-titulo"><Icone nome="receipt" /> Fechamentos recebidos</div>
        <div className="cards">
          {erro ? (
            <div className="alerta erro">{erro}</div>
          ) : fechamentos === null ? (
            <p className="texto-secundario">Carregando…</p>
          ) : fechamentos.length === 0 ? (
            <Vazio icone="receipt">
              Nenhum fechamento recebido ainda.
              <br />
              Quando o financeiro enviar, aparece aqui.
            </Vazio>
          ) : (
            fechamentos.map((f) => (
              <CardFechamento key={f.id} f={f} aoAbrir={() => setAberto(f.id)} />
            ))
          )}
        </div>
      </div>

      <MeusDescontos />

      <div className="bloco">
        <div className="bloco-titulo"><Icone nome="file-text" /> Espelhos de Pagamento</div>
        <Espelhos recarregar={versaoEspelhos} />
        <PedirEspelho
          desde={usuario?.criado_em}
          aoMudar={() => setVersaoEspelhos((v) => v + 1)}
        />
      </div>

      <ModalMeuFechamento id={aberto} aoFechar={() => setAberto(null)} aoMudar={carregar} />
    </section>
  );
}

function CardFechamento({ f, aoAbrir }: { f: FechamentoDoMotorista; aoAbrir: () => void }) {
  return (
    <div
      className={`card ${f.status} card-clicavel`}
      role="button"
      tabIndex={0}
      onClick={aoAbrir}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          aoAbrir();
        }
      }}
    >
      <div className="card-h">
        <div>
          <div className="card-nome"><Icone nome="receipt" tamanho={13} /> {f.quinzena || f.mes_ref}</div>
          <div className="card-sub">
            {f.periodo_inicio
              ? `${fData(f.periodo_inicio)} a ${fData(f.periodo_fim)}`
              : 'período não informado'}{' '}
            · {f.qtd_itens} rota(s)
          </div>
        </div>
        <div className="card-valor">
          <div className="card-valor-v">{moeda(f.valor_total)}</div>
          <Badge status={f.status}>{lFechStatus(f.status)}</Badge>
        </div>
      </div>
      <div className="card-meta">
        {f.status === 'enviado' && <Tag cor="lar">⏳ Aguardando você conferir</Tag>}
        {f.ajustes_abertos > 0 && <Tag cor="verm"><Icone nome="scale" tamanho={12} /> {f.ajustes_abertos} ajuste(s) em aberto</Tag>}
        {f.pago_em && <Tag cor="lima"><Icone nome="banknote" tamanho={12} /> Pago em {fData(f.pago_em)}</Tag>}
        {f.enviado_em && <Tag><Icone nome="send" tamanho={12} /> Recebido em {fData(f.enviado_em)}</Tag>}
      </div>
    </div>
  );
}

/**
 * Tudo que foi descontado do pagamento, com o motivo. O desconto cancelado não
 * chega aqui: o servidor já o esconde do motorista.
 */
function MeusDescontos() {
  const toast = useToast();
  const [lista, setLista] = useState<Desconto[] | null>(null);
  const [total, setTotal] = useState(0);
  const [erro, setErro] = useState('');
  const [contestando, setContestando] = useState<Desconto | null>(null);

  const carregar = useCallback(async () => {
    setErro('');
    try {
      const r = await fin.descontos();
      setTotal(r.total);
      setLista(r.descontos);
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não consegui carregar os descontos.');
      setLista([]);
    }
  }, []);

  useEffect(() => {
    void carregar();
  }, [carregar]);

  async function verComprovante(id: string) {
    try {
      const { comprovante, comprovante_mime: mime } = await fin.comprovanteDesconto(id);
      const janela = window.open('', '_blank');
      if (!janela) {
        toast('erro', 'Libere as janelas pop-up para ver o comprovante.');
        return;
      }
      const doc = janela.document;
      doc.title = 'Comprovante do desconto';
      const estilo = doc.createElement('style');
      estilo.textContent =
        'body{margin:0;background:#0B1120;display:flex;align-items:center;justify-content:center;min-height:100vh}' +
        'img{max-width:100%;max-height:100vh}iframe{border:0;width:100vw;height:100vh}';
      doc.head.appendChild(estilo);
      const ehPdf = ehArquivoPdf(comprovante, mime);
      const el = doc.createElement(ehPdf ? 'iframe' : 'img');
      el.setAttribute('src', comprovante);
      if (!ehPdf) el.setAttribute('alt', 'Comprovante do desconto');
      doc.body.appendChild(el);
    } catch (e) {
      toast('erro', e instanceof Error ? e.message : 'Não consegui abrir o comprovante.');
    }
  }

  return (
    <div className="bloco">
      <div className="bloco-cabecalho">
        <div className="bloco-titulo sem-margem"><Icone nome="wallet" /> Descontos</div>
        <div className="fech-total">
          <div className="fech-total-r">Total descontado</div>
          <div className="fech-total-v vermelho">{moeda(total)}</div>
        </div>
      </div>
      <p className="texto-secundario texto-menor margem-baixo-media margem-topo-menor">
        Tudo que foi descontado do seu pagamento, com o motivo. Se discordar de algum, é só avisar.
      </p>

      <div className="cards">
        {erro ? (
          <div className="alerta erro">{erro}</div>
        ) : lista === null ? (
          <p className="texto-secundario">Carregando…</p>
        ) : lista.length === 0 ? (
          <p className="texto-secundario">Nenhum desconto lançado.</p>
        ) : (
          lista.map((d) => (
            <div key={d.id} className="card">
              <div className="card-h">
                <div>
                  <div className="card-nome">
                    <Icone nome={ICONE_DESCONTO[d.tipo] ?? 'wallet'} tamanho={13} /> {rotuloDesconto(d.tipo)}
                  </div>
                  <div className="card-sub">{d.descricao}</div>
                </div>
                <div className="card-valor">
                  <div className="card-valor-v vermelho">− {moeda(d.valor)}</div>
                  <Badge status={d.status}>{lStatusDesconto(d.status)}</Badge>
                </div>
              </div>
              <div className="card-meta">
                <Tag><Icone nome="calendar-days" tamanho={12} /> {fData(d.data_ref)}</Tag>
                {d.quinzena && <Tag><Icone nome="calendar-days" tamanho={12} /> {d.quinzena}</Tag>}
                {d.tem_comprovante && (
                  <button
                    type="button"
                    className="tag tag-acao"
                    onClick={() => void verComprovante(d.id)}
                  >
                    <Icone nome="paperclip" tamanho={14} /> Comprovante
                  </button>
                )}
              </div>
              {d.contestacao && (
                <div className="ajuste-obs margem-topo-menor">
                  <strong>Sua contestação:</strong> {d.contestacao}
                </div>
              )}
              {d.resposta && (
                <div className="ocor-resposta">
                  <div className="ocor-resposta-tit">Resposta do financeiro</div>
                  <div className="texto-13">{d.resposta}</div>
                </div>
              )}
              {d.status === 'ativo' && (
                <div className="card-acoes">
                  <button
                    type="button"
                    className="btn ghost sm"
                    onClick={() => setContestando(d)}
                  >
                    <Icone nome="scale" tamanho={15} /> Não concordo
                  </button>
                </div>
              )}
            </div>
          ))
        )}
      </div>

      <ModalContestarDesconto
        desconto={contestando}
        aoFechar={() => setContestando(null)}
        aoEnviar={carregar}
      />
    </div>
  );
}
