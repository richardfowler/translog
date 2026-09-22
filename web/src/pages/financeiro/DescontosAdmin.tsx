import { useCallback, useEffect, useMemo, useState } from 'react';

import { Badge, Tag } from '@/components/ui/Estado';
import { CampoArea, CampoSelect, CampoTexto } from '@/components/ui/Campo';
import { CaixaUpload } from '@/components/ui/CaixaUpload';
import { Confirmacao, Modal } from '@/components/ui/Modal';
import { useToast } from '@/contexts/ToastContext';
import { useDebounce } from '@/hooks/useDebounce';
import * as fin from '@/services/financeiro';
import type { Desconto, TipoDesconto } from '@/services/financeiro';
import * as motoristasApi from '@/services/motoristas';
import type { Motorista } from '@/types/motorista';
import type { ArquivoPreparado } from '@/utils/arquivos';
import { fData, normalizar } from '@/utils/formato';
import { moeda } from '@/utils/mascaras';
import { agruparPorMotorista, GrupoMotorista } from './GrupoMotorista';
import { ICONE_DESCONTO, lStatusDesconto, rotuloDesconto, TIPOS_DESCONTO } from './rotulos';
import { Icone } from '@/components/layout/Icone';

/**
 * Descontos lançados, do lado do escritório.
 *
 * Segue a mesma aba de operação do bloco de fechamentos logo acima: no app.js
 * era `S.operacaoFin` filtrando a lista em memória, e continua sendo — a rota
 * de descontos não aceita filtro por operação, então o filtro é aqui.
 */

export function DescontosAdmin({
  operacao,
  recarregar,
  aoRecarregar,
}: {
  operacao: string;
  /** Muda quando o bloco de fechamentos recarrega, para os dois andarem juntos. */
  recarregar: number;
  aoRecarregar: () => void;
}) {
  const toast = useToast();
  const [lista, setLista] = useState<Desconto[] | null>(null);
  const [erro, setErro] = useState('');
  const [busca, setBusca] = useState('');
  const buscaAtrasada = useDebounce(busca, 300);

  const [respondendo, setRespondendo] = useState<Desconto | null>(null);
  const [cancelando, setCancelando] = useState<string | null>(null);

  const carregar = useCallback(async () => {
    setErro('');
    try {
      const r = await fin.descontos();
      setLista(r.descontos);
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não consegui carregar os descontos.');
      setLista([]);
    }
  }, []);

  useEffect(() => {
    void carregar();
  }, [carregar, recarregar]);

  const visiveis = useMemo(() => {
    if (!lista) return null;
    const termo = normalizar(buscaAtrasada);
    let dados = lista;
    if (operacao) dados = dados.filter((d) => (d.operacao_tipo || 'last') === operacao);
    if (termo) {
      dados = dados.filter(
        (d) => normalizar(d.motorista_nome).includes(termo) || normalizar(d.descricao).includes(termo)
      );
    }
    return agruparPorMotorista(dados, (d) => d.id_motorista, (d) => d.motorista_nome, (d) => d.data_ref ?? d.criado_em);
  }, [lista, operacao, buscaAtrasada]);

  async function cancelar(id: string) {
    try {
      await fin.editarDesconto(id, { status: 'cancelado' });
      toast('ok', 'Desconto cancelado.');
      await carregar();
    } catch (e) {
      toast('erro', e instanceof Error ? e.message : 'Não consegui cancelar.');
    }
  }

  return (
    <>
      <hr className="sep" />
      <div className="sec-header">
        <h2 className="titulo titulo-bloco"><Icone nome="banknote" /> Descontos lançados</h2>
      </div>

      <div className="filtros">
        <input
          type="text"
          id="busca-desc"
          className="busca"
          placeholder="Motorista ou motivo…"
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
        />
      </div>

      <div className="cards" id="lista-desc-admin">
        {erro ? (
          <div className="alerta erro">{erro}</div>
        ) : visiveis === null ? (
          <p className="texto-secundario">Carregando…</p>
        ) : visiveis.length === 0 ? (
          <p className="texto-secundario">Nenhum desconto lançado.</p>
        ) : (
          visiveis.map((g) => {
            const cartoes = g.itens.map((d) => (
              <CardDesconto
                key={d.id}
                d={d}
                aoResponder={() => setRespondendo(d)}
                aoCancelar={() => setCancelando(d.id)}
              />
            ));
            if (g.itens.length === 1) return cartoes[0];
            const ativos = g.itens.filter((d) => d.status !== 'cancelado');
            const contestados = g.itens.filter((d) => d.status === 'contestado').length;
            return (
              <GrupoMotorista
                key={g.id}
                nome={g.nome}
                quantidade={g.itens.length}
                unidade="desconto"
                ultimaData={g.ultimaData}
                total={<span className="vermelho">− {moeda(ativos.reduce((s, d) => s + Number(d.valor || 0), 0))}</span>}
                abertoInicial={Boolean(buscaAtrasada) || contestados > 0}
                resumo={
                  contestados > 0 && (
                    <Tag cor="verm"><Icone nome="message-square" tamanho={12} /> {contestados} contestado{contestados === 1 ? '' : 's'}</Tag>
                  )
                }
              >
                {cartoes}
              </GrupoMotorista>
            );
          })
        )}
      </div>

      <ModalResponderDesconto
        desconto={respondendo}
        aoFechar={() => setRespondendo(null)}
        aoSalvar={async () => {
          await carregar();
          aoRecarregar();
        }}
      />

      <Confirmacao
        aberto={cancelando !== null}
        aoFechar={() => setCancelando(null)}
        aoConfirmar={() => {
          if (cancelando) void cancelar(cancelando);
        }}
        titulo="Cancelar este desconto?"
        texto="Ele deixa de valer e o motorista é avisado."
        icone="ban"
        textoOk="Cancelar desconto"
        perigo
      />
    </>
  );
}

/** Um desconto lançado, com as ações de responder e cancelar. */
function CardDesconto({
  d,
  aoResponder,
  aoCancelar,
}: {
  d: Desconto;
  aoResponder: () => void;
  aoCancelar: () => void;
}) {
  return (
    <div className={`card ${d.status === 'contestado' ? 'contestado' : ''}`}>
      <div className="card-h">
        <div>
          <div className="card-nome">
            <Icone nome={ICONE_DESCONTO[d.tipo] ?? 'wallet'} tamanho={13} /> {d.motorista_nome}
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
        <Tag>{rotuloDesconto(d.tipo)}</Tag>
        {d.criado_por_nome && <Tag><Icone nome="user" tamanho={12} /> {d.criado_por_nome}</Tag>}
      </div>
      {d.contestacao && (
        <div className="ajuste-obs margem-topo-menor">
          <strong>Contestação:</strong> {d.contestacao}
        </div>
      )}
      {d.resposta && (
        <div className="ajuste-resposta">
          <strong>Resposta:</strong> {d.resposta}
        </div>
      )}
      <div className="card-acoes">
        {d.status === 'contestado' && (
          <button
            type="button"
            className="btn primario sm"
            onClick={aoResponder}
          >
            <Icone nome="message-square" tamanho={15} /> Responder
          </button>
        )}
        {d.status !== 'cancelado' && (
          <button
            type="button"
            className="btn ghost sm"
            onClick={aoCancelar}
          >
            <Icone nome="ban" tamanho={15} /> Cancelar
          </button>
        )}
      </div>
    </div>
  );
}

/** Lançar um desconto novo. Fica no Financeiro, no botão do cabeçalho. */
export function ModalNovoDesconto({
  aberto,
  aoFechar,
  aoSalvar,
}: {
  aberto: boolean;
  aoFechar: () => void;
  aoSalvar: () => void | Promise<void>;
}) {
  const toast = useToast();
  const [motoristas, setMotoristas] = useState<Motorista[] | null>(null);
  const [idMotorista, setIdMotorista] = useState('');
  const [tipo, setTipo] = useState<TipoDesconto>('avaria');
  const [valor, setValor] = useState('');
  const [data, setData] = useState('');
  const [descricao, setDescricao] = useState('');
  const [comprovante, setComprovante] = useState<ArquivoPreparado | null>(null);
  const [erro, setErro] = useState('');
  const [salvando, setSalvando] = useState(false);

  useEffect(() => {
    if (!aberto) return;
    setTipo('avaria');
    setValor('');
    setDescricao('');
    setComprovante(null);
    setErro('');
    setData(new Date().toISOString().slice(0, 10));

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
  }, [aberto]);

  async function salvar() {
    setErro('');
    setSalvando(true);
    try {
      await fin.criarDesconto({
        id_motorista: idMotorista,
        tipo,
        valor: parseFloat(valor),
        data_ref: data,
        descricao: descricao.trim(),
        ...(comprovante ? { comprovante: comprovante.dados } : {}),
      });
      toast('ok', 'Desconto lançado. O motorista já foi avisado.');
      aoFechar();
      await aoSalvar();
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não consegui lançar o desconto.');
    } finally {
      setSalvando(false);
    }
  }

  return (
    <Modal aberto={aberto} aoFechar={aoFechar} titulo="Lançar desconto" larguraMaxima={480}>
      <CampoSelect
        id="mds-mot"
        label="Motorista"
        value={idMotorista}
        onChange={(e) => setIdMotorista(e.target.value)}
      >
        {motoristas === null ? (
          <option value="">Carregando…</option>
        ) : (
          motoristas.map((m) => (
            <option key={m.id} value={m.id}>
              {m.nome}
            </option>
          ))
        )}
      </CampoSelect>

      <div className="grid-2">
        <CampoSelect
          id="mds-tipo"
          label="Tipo"
          value={tipo}
          onChange={(e) => setTipo(e.target.value as TipoDesconto)}
        >
          {/* Idem: `ICONE_DESCONTO` virou nome de ícone e não cabe num
              `<option>`, que só aceita texto. Imprimia "package Avaria". */}
          {TIPOS_DESCONTO.map((t) => (
            <option key={t} value={t}>
              {rotuloDesconto(t)}
            </option>
          ))}
        </CampoSelect>
        <CampoTexto
          id="mds-valor"
          label="Valor (R$)"
          type="number"
          min={0}
          step={0.01}
          placeholder="0,00"
          value={valor}
          onChange={(e) => setValor(e.target.value)}
        />
      </div>

      <CampoTexto
        id="mds-data"
        label="Data de referência"
        type="date"
        value={data}
        onChange={(e) => setData(e.target.value)}
      />

      <CampoArea
        id="mds-desc"
        label="Motivo"
        rows={3}
        maxLength={500}
        placeholder="O que aconteceu — é isto que o motorista vai ler."
        value={descricao}
        onChange={(e) => setDescricao(e.target.value)}
      />

      <CaixaUpload
        id="mds-comp"
        nomeDoTipo="Comprovante"
        accept="image/*,application/pdf"
        aoReceber={setComprovante}
        aoErrar={(m) => setErro(m)}
      />

      {erro && <div className="alerta erro margem-topo-menor">{erro}</div>}

      <div className="modal-acoes">
        <button type="button" className="btn ghost" onClick={aoFechar}>
          Cancelar
        </button>
        <button
          type="button"
          className="btn primario"
          disabled={salvando}
          onClick={() => void salvar()}
        >
          {salvando ? 'Lançando…' : 'Lançar desconto'}
        </button>
      </div>
    </Modal>
  );
}

/**
 * Responder a contestação. A caixa marcada CANCELA o desconto junto com a
 * resposta — no app.js era `manter: !checkbox.checked`.
 */
function ModalResponderDesconto({
  desconto,
  aoFechar,
  aoSalvar,
}: {
  desconto: Desconto | null;
  aoFechar: () => void;
  aoSalvar: () => void | Promise<void>;
}) {
  const toast = useToast();
  const [texto, setTexto] = useState('');
  const [cancelar, setCancelar] = useState(false);
  const [erro, setErro] = useState('');
  const [salvando, setSalvando] = useState(false);

  function fechar() {
    setTexto('');
    setCancelar(false);
    setErro('');
    aoFechar();
  }

  async function salvar() {
    if (!desconto) return;
    setErro('');
    setSalvando(true);
    try {
      await fin.responderDesconto(desconto.id, { resposta: texto.trim(), manter: !cancelar });
      toast('ok', 'Resposta enviada.');
      fechar();
      await aoSalvar();
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não consegui responder.');
    } finally {
      setSalvando(false);
    }
  }

  return (
    <Modal
      aberto={desconto !== null}
      aoFechar={fechar}
      titulo="Responder a contestação"
      larguraMaxima={480}
    >
      <div className="campo">
        <label htmlFor="mrd-contestacao">O que o motorista escreveu</label>
        <p id="mrd-contestacao" className="ajuste-obs">
          {desconto?.contestacao || '—'}
        </p>
      </div>

      <CampoArea
        id="mrd-texto"
        label="Sua resposta"
        rows={4}
        maxLength={1000}
        value={texto}
        onChange={(e) => setTexto(e.target.value)}
      />

      <label className="login-lembrar margem-topo-menor" htmlFor="mrd-cancelar">
        <input
          id="mrd-cancelar"
          type="checkbox"
          checked={cancelar}
          onChange={(e) => setCancelar(e.target.checked)}
        />
        <span>Cancelar o desconto junto com a resposta</span>
      </label>

      {erro && <div className="alerta erro margem-topo-menor">{erro}</div>}

      <div className="modal-acoes">
        <button type="button" className="btn ghost" onClick={fechar}>
          Cancelar
        </button>
        <button
          type="button"
          className="btn primario"
          disabled={salvando}
          onClick={() => void salvar()}
        >
          {salvando ? 'Enviando…' : 'Enviar resposta'}
        </button>
      </div>
    </Modal>
  );
}
