import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';

import { BotaoExportar } from '@/components/BotaoExportar';
import { Icone } from '@/components/layout/Icone';
import { SelosOperacao } from '@/components/SelosOperacao';
import { Badge, Tag, Vazio } from '@/components/ui/Estado';
import { Tabs } from '@/components/ui/Tabs';
import { useDebounce } from '@/hooks/useDebounce';
import * as fin from '@/services/financeiro';
import type { FechamentoLista } from '@/services/financeiro';
import { fData, normalizar } from '@/utils/formato';
import { moeda } from '@/utils/mascaras';
import { fCpf } from '@/utils/rotulos';
import { DescontosAdmin, ModalNovoDesconto } from './DescontosAdmin';
import { agruparPorMotorista, GrupoMotorista } from './GrupoMotorista';
import { ModalEspelho } from './ModalEspelho';
import { PedidosDeEspelho } from './PedidosDeEspelho';
import { ModalFaturamento } from './ModalFaturamento';
import { ModalNovoFaturamento } from './ModalNovoFaturamento';
import { lFechStatusCurto } from './rotulos';

/**
 * Financeiro — montar o faturamento da quinzena, enviar ao motorista e
 * acompanhar a conferência. Se ele apontar divergência, a contestação chega
 * aqui para o financeiro responder.
 *
 * As duas faixas de abas vêm da URL, não de `S.operacaoFin`/`S.filtroFech`:
 * `?operacao=first&status=contestado` sobrevive ao F5 e pode ser mandado para
 * o colega que vai responder. O filtro de operação é do servidor (Last e First
 * não se misturam); o de nome é local, sobre a lista que veio.
 */

/** Sentinela da aba "Todas". Precisa ser um valor, não string vazia — veja
 *  o comentário em `operacao`, dentro do componente. */
const TODAS = 'todas';

const ABAS_OPERACAO = [
  { valor: 'last', rotulo: 'Last' },
  { valor: 'first', rotulo: 'First' },
  { valor: TODAS, rotulo: 'Todas' },
];

const ABAS_STATUS = [
  { valor: '', rotulo: 'Todos' },
  { valor: 'rascunho', rotulo: 'Rascunhos' },
  { valor: 'enviado', rotulo: 'Aguardando conferência' },
  { valor: 'contestado', rotulo: 'Contestados' },
  { valor: 'conferido', rotulo: 'Conferidos' },
  { valor: 'aprovado', rotulo: 'Aprovados' },
  { valor: 'pago', rotulo: 'Pagos' },
];

export function Financeiro() {
  const [params, setParams] = useSearchParams();

  /**
   * O padrão é Last, como a aba que já vinha marcada no HTML.
   *
   * `TODAS` é um valor de verdade e não string vazia, e isso conserta um bug:
   * a aba "Todas" tinha `valor: ''`, o `trocarParam` trata vazio como "apagar
   * o parâmetro", e no render seguinte a ausência caía de volta no `?? 'last'`.
   * Clicar em "Todas" voltava para Last, e a aba era inalcançável.
   *
   * Para `status` a mesma escrita funciona por acaso — ali o padrão JÁ é
   * vazio, então apagar e não ter dão no mesmo. Só a operação tinha padrão
   * diferente de vazio, e por isso só ela quebrava.
   */
  const operacao = params.get('operacao') ?? 'last';
  const status = params.get('status') ?? '';

  /** O que vai para a API: "todas" é ausência de filtro, não um valor. */
  const operacaoNaConsulta = operacao === TODAS ? '' : operacao;

  const [lista, setLista] = useState<FechamentoLista[] | null>(null);
  const [erro, setErro] = useState('');
  const [busca, setBusca] = useState('');
  const buscaAtrasada = useDebounce(busca, 300);

  const [aberto, setAberto] = useState<string | null>(null);
  const [criando, setCriando] = useState(false);
  const [lancandoDesconto, setLancandoDesconto] = useState(false);
  const [enviandoEspelho, setEnviandoEspelho] = useState(false);
  // Responder uma contestação muda o fechamento; recarregar os dois blocos
  // juntos é o que o `carregarFechamentos()` fazia ao chamar os descontos.
  const [versao, setVersao] = useState(0);

  const carregar = useCallback(async () => {
    setLista(null);
    setErro('');
    try {
      setLista(
        await fin.listar({
          ...(status ? { status } : {}),
          ...(operacaoNaConsulta ? { operacao: operacaoNaConsulta } : {}),
        })
      );
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não consegui carregar os fechamentos.');
      setLista([]);
    }
  }, [status, operacaoNaConsulta]);

  useEffect(() => {
    void carregar();
  }, [carregar, versao]);

  function trocarParam(chave: string, valor: string) {
    const novos = new URLSearchParams(params);
    if (valor) novos.set(chave, valor);
    else novos.delete(chave);
    setParams(novos);
  }

  const visiveis = useMemo(() => {
    if (!lista) return null;
    const termo = normalizar(buscaAtrasada);
    const filtrados = termo ? lista.filter((f) => normalizar(f.motorista_nome).includes(termo)) : lista;
    return agruparPorMotorista(filtrados, (f) => f.id_motorista, (f) => f.motorista_nome, dataDoFechamento);
  }, [lista, buscaAtrasada]);

  return (
    <section className="sec ativa">
      <div className="sec-header">
        <h2 className="titulo">
          <Icone nome="wallet" /> Financeiro
        </h2>
        <div className="linha-botoes">
          <BotaoExportar
            abas={['financeiro', 'fechamentos', 'descontos']}
            nomeArquivo="financeiro"
            className="btn ghost sm"
          />
          <button
            type="button"
            className="btn ghost sm"
            onClick={() => setEnviandoEspelho(true)}
          >
            <Icone nome="file-up" /> Enviar Espelho
          </button>
          <button
            type="button"
            className="btn ghost sm"
            onClick={() => setLancandoDesconto(true)}
          >
            <Icone nome="banknote" tamanho={15} /> Lançar desconto
          </button>
          <button type="button" className="btn primario sm" onClick={() => setCriando(true)}>
            + Novo faturamento
          </button>
        </div>
      </div>

      <p className="texto-secundario margem-baixo-media">
        Monte o faturamento da quinzena, envie ao motorista e acompanhe a conferência. Se ele
        apontar divergência, a contestação chega aqui para você responder.
      </p>

      {/* A fila de quem está esperando resposta vem antes da lista: é gente
          aguardando, e some da tela sozinha quando não há nenhum pedido. */}
      <PedidosDeEspelho aoResponder={() => setVersao((v) => v + 1)} />

      {/* Last e First se pagam por contas diferentes: uma operação de cada vez */}
      <Tabs
        abas={ABAS_OPERACAO}
        valor={operacao}
        aoTrocar={(v) => trocarParam('operacao', v)}
        id="tabs-operacao-fin"
      />

      <Tabs
        abas={ABAS_STATUS}
        valor={status}
        aoTrocar={(v) => trocarParam('status', v)}
        id="tabs-fech"
      />

      <div className="filtros">
        <input
          type="text"
          id="busca-fech"
          className="busca"
          placeholder="Buscar motorista…"
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
        />
      </div>

      <div className="cards" id="lista-fech">
        {erro ? (
          <div className="alerta erro">{erro}</div>
        ) : visiveis === null ? (
          <p className="texto-secundario">Carregando…</p>
        ) : visiveis.length === 0 ? (
          <Vazio icone="receipt">Nenhum fechamento.</Vazio>
        ) : (
          visiveis.map((g) => {
            if (g.itens.length === 1) {
              const f = g.itens[0];
              return <CardFechamento key={f.id} f={f} aoAbrir={() => setAberto(f.id)} />;
            }
            const pendentes = g.itens.filter(precisaResposta).length;
            const rascunhos = g.itens.filter((f) => f.status === 'rascunho').length;
            return (
              <GrupoMotorista
                key={g.id}
                nome={g.nome}
                quantidade={g.itens.length}
                unidade="fechamento"
                ultimaData={g.ultimaData}
                total={moeda(g.itens.reduce((s, f) => s + Number(f.valor_total || 0), 0))}
                abertoInicial={Boolean(buscaAtrasada) || pendentes > 0}
                resumo={
                  <>
                    {pendentes > 0 && (
                      <Tag cor="verm"><Icone nome="scale" tamanho={12} /> {pendentes} para responder</Tag>
                    )}
                    {rascunhos > 0 && <Tag cor="lar">{rascunhos} rascunho{rascunhos === 1 ? '' : 's'}</Tag>}
                  </>
                }
              >
                {g.itens.map((f) => (
                  <CardFechamento key={f.id} f={f} aoAbrir={() => setAberto(f.id)} />
                ))}
              </GrupoMotorista>
            );
          })
        )}
      </div>

      <DescontosAdmin
        operacao={operacaoNaConsulta}
        recarregar={versao}
        aoRecarregar={() => setVersao((v) => v + 1)}
      />

      <ModalFaturamento
        id={aberto}
        aoFechar={() => setAberto(null)}
        aoMudar={() => setVersao((v) => v + 1)}
      />

      <ModalNovoFaturamento
        aberto={criando}
        operacao={operacaoNaConsulta}
        aoFechar={() => setCriando(false)}
        aoCriar={(id) => {
          setVersao((v) => v + 1);
          setAberto(id);
        }}
      />

      <ModalNovoDesconto
        aberto={lancandoDesconto}
        aoFechar={() => setLancandoDesconto(false)}
        aoSalvar={() => setVersao((v) => v + 1)}
      />

      <ModalEspelho aberto={enviandoEspelho} aoFechar={() => setEnviandoEspelho(false)} />
    </section>
  );
}

/** A data que ordena o fechamento: fim do período, senão a última rota, senão a criação. */
const dataDoFechamento = (f: FechamentoLista) => f.periodo_fim ?? f.ultima_viagem ?? f.criado_em;

/** Contestado ou com ajuste aberto: tem alguém esperando o financeiro. */
const precisaResposta = (f: FechamentoLista) => f.status === 'contestado' || f.ajustes_abertos > 0;

/**
 * Período a que o valor se refere — é o que o financeiro precisa para saber de
 * quais dias é aquele dinheiro. Sem período informado, cai no intervalo das
 * próprias rotas, e isso fica dito na etiqueta.
 */
function TagPeriodo({ f }: { f: FechamentoLista }) {
  if (f.periodo_inicio && f.periodo_fim) {
    return (
      <Tag>
        <Icone nome="calendar-days" tamanho={12} /> {fData(f.periodo_inicio)} a {fData(f.periodo_fim)}
      </Tag>
    );
  }
  if (f.primeira_viagem && f.ultima_viagem) {
    return (
      <Tag cor="lar">
        <Icone nome="calendar-days" tamanho={12} /> {fData(f.primeira_viagem)} a {fData(f.ultima_viagem)} (pelas rotas)
      </Tag>
    );
  }
  return <Tag cor="lar"><Icone nome="calendar-days" tamanho={12} /> Período não informado</Tag>;
}

function CardFechamento({ f, aoAbrir }: { f: FechamentoLista; aoAbrir: () => void }) {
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
          <div className="card-nome"><Icone nome="users" tamanho={13} /> {f.motorista_nome}</div>
          <div className="card-sub">
            CPF {fCpf(f.motorista_cpf)} · {f.quinzena || f.mes_ref} · {f.total_itens}{' '}
            {f.operacao_tipo === 'first' ? 'coleta(s)' : 'rota(s)'}
          </div>
        </div>
        <div className="card-valor">
          <div className="card-valor-v">{moeda(f.valor_total)}</div>
          <Badge status={f.status}>{lFechStatusCurto(f.status)}</Badge>
        </div>
      </div>

      <div className="card-meta">
        <SelosOperacao
          operacao={f.operacao_nome}
          operacao_tipo={f.operacao_tipo}
          cod_hub={f.cod_hub}
          hub_cidade={f.hub_cidade}
          hub_uf={f.hub_uf}
        />
        <TagPeriodo f={f} />
        {/* Como o motorista prefere receber — vem do cadastro dele. */}
        {f.preferencia_pagamento && (
          <Tag><Icone nome="credit-card" tamanho={12} /> {f.preferencia_pagamento === 'semanal' ? 'Semanal' : 'Quinzenal'}</Tag>
        )}
        {f.ajustes_abertos > 0 && (
          <Tag cor="verm"><Icone nome="scale" tamanho={12} /> {f.ajustes_abertos} ajuste(s) para responder</Tag>
        )}
        {f.status === 'enviado' && <Tag cor="lar">⏳ Com o motorista</Tag>}
        {f.criado_por_nome && <Tag><Icone nome="users" tamanho={13} /> {f.criado_por_nome}</Tag>}
      </div>
    </div>
  );
}
