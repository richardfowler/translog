import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { Carregando, Vazio } from '@/components/ui/Estado';
import { Modal } from '@/components/ui/Modal';
import { useDebounce } from '@/hooks/useDebounce';
import * as operacoesApi from '@/services/operacoes';
import type { HubFirst, Operacao, TabelaFrete } from '@/services/operacoes';
import { moeda } from '@/utils/mascaras';
import { lPerfilFrete } from '@/utils/rotulos';
import { ListaHubs } from './HubsFirst';
import { Icone } from '@/components/layout/Icone';

/**
 * Tabela de Valores — consulta do que se paga em cada operação.
 *
 * Last e First aparecem de formas diferentes porque se pagam de formas
 * diferentes: o Last tem fixo mensal e diária por perfil de veículo, e cabe
 * numa tabelinha dentro do card; o First não tem nem um nem outro — o valor
 * sai da tabela de frete por faixa de KM, que é grande demais para o card e
 * por isso abre no modal.
 */

interface OperacaoTabela extends Operacao {
  total_hubs?: number;
  km_maximo?: number;
}

export function TabelaValores() {
  const navigate = useNavigate();

  const [operacoes, setOperacoes] = useState<OperacaoTabela[] | null>(null);
  const [erro, setErro] = useState('');
  const [busca, setBusca] = useState('');
  const buscaAtrasada = useDebounce(busca, 300);

  const [tabelaAberta, setTabelaAberta] = useState<'geral' | 'mg' | null>(null);
  const [regioesAbertas, setRegioesAbertas] = useState(false);

  const carregar = useCallback(async () => {
    setErro('');
    try {
      setOperacoes(await operacoesApi.listar());
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não consegui carregar as operações.');
      setOperacoes([]);
    }
  }, []);

  useEffect(() => {
    void carregar();
  }, [carregar]);

  const visiveis = useMemo(() => {
    if (!operacoes) return null;
    const termo = buscaAtrasada.trim().toLowerCase();
    return termo ? operacoes.filter((op) => op.nome.toLowerCase().includes(termo)) : operacoes;
  }, [operacoes, buscaAtrasada]);

  return (
    <section className="sec ativa">
      <div className="sec-header">
        <h2 className="titulo">Tabela de Valores</h2>
        <button type="button" className="btn ghost sm" onClick={() => navigate('/operacoes')}>
          <Icone nome="pencil" tamanho={15} /> Editar em Operações
        </button>
      </div>

      <div className="filtros">
        <input
          type="text"
          id="busca-val"
          className="busca"
          placeholder="Buscar por região ou operação (ex: Cascavel, First, XD)…"
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
        />
      </div>

      <div className="cards">
        {erro ? (
          <div className="alerta erro">{erro}</div>
        ) : visiveis === null ? (
          <Carregando />
        ) : visiveis.length === 0 ? (
          <Vazio icone="clipboard-list">Nenhuma operação encontrada com esse nome.</Vazio>
        ) : (
          visiveis.map((op) =>
            (op.tipo || 'last') === 'first' ? (
              <CardFirst
                key={op.id}
                op={op}
                aoVerTabela={setTabelaAberta}
                aoVerRegioes={() => setRegioesAbertas(true)}
                aoEditar={() => navigate('/operacoes')}
              />
            ) : (
              <CardLast key={op.id} op={op} aoEditar={() => navigate('/operacoes')} />
            )
          )
        )}
      </div>

      <ModalTabelaFrete tabela={tabelaAberta} aoFechar={() => setTabelaAberta(null)} />
      <ModalRegioes aberto={regioesAbertas} aoFechar={() => setRegioesAbertas(false)} />
    </section>
  );
}

// ── Last: fixo mensal + diária, dentro do card ─────────────────────────────

function CardLast({ op, aoEditar }: { op: OperacaoTabela; aoEditar: () => void }) {
  const valores = op.valores ?? [];
  return (
    <div className="card">
      <div className="card-h">
        <div>
          <div className="card-nome"><Icone nome="map-pin" tamanho={13} /> {op.nome}</div>
          <div className="card-sub">{op.local || 'Local não definido'}</div>
        </div>
        <button type="button" className="tag tag-acao" onClick={aoEditar}>
          <Icone nome="pencil" tamanho={15} /> Editar
        </button>
      </div>

      <div className="tabela-rolavel margem-topo-menor">
        <table className="tabela-valores-op compacta">
          <thead>
            <tr>
              <th>Veículo</th>
              <th className="dir">Fixo Mensal</th>
              <th className="dir">Diária</th>
            </tr>
          </thead>
          <tbody>
            {valores.length === 0 ? (
              <tr>
                <td colSpan={3} className="celula-vazia">
                  Sem valores cadastrados.
                </td>
              </tr>
            ) : (
              valores.map((vl) => (
                <tr key={vl.id}>
                  <td><Icone nome="truck" tamanho={12} /> {vl.perfil_veiculo}</td>
                  <td className="dir verde-forte">
                    {vl.valor_fixo_mensal ? moeda(vl.valor_fixo_mensal) : '–'}
                  </td>
                  <td className="dir">{moeda(vl.valor_diaria)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ── First: sem diária, o valor sai da tabela de frete ──────────────────────

function CardFirst({
  op,
  aoVerTabela,
  aoVerRegioes,
  aoEditar,
}: {
  op: OperacaoTabela;
  aoVerTabela: (t: 'geral' | 'mg') => void;
  aoVerRegioes: () => void;
  aoEditar: () => void;
}) {
  return (
    <div className="card bloco-convite">
      <div className="card-h">
        <div>
          <div className="card-nome"><Icone nome="medal" tamanho={13} /> {op.nome}</div>
          <div className="card-sub">
            {op.total_hubs || 0} hub(s) · pagamento por faixa de KM
          </div>
        </div>
        <button type="button" className="tag tag-acao" onClick={aoEditar}>
          <Icone nome="pencil" tamanho={15} /> Editar
        </button>
      </div>

      <div className="alerta info margem-topo">
        No First não existe fixo mensal nem diária: o frete de cada coleta sai da{' '}
        <strong>tabela por faixa de KM</strong>, medindo do 1º cliente até o CD e{' '}
        <strong>dobrando</strong> (ida + volta). A tabela vale até {op.km_maximo || 1500} km rodados.
      </div>

      <div className="card-acoes">
        <button type="button" className="btn primario sm" onClick={() => aoVerTabela('geral')}>
          <Icone nome="table-2" tamanho={14} /> Tabela · demais regiões
        </button>
        <button type="button" className="btn ghost sm" onClick={() => aoVerTabela('mg')}>
          <Icone nome="table-2" tamanho={14} /> Tabela · Minas Gerais
        </button>
        <button type="button" className="btn ghost sm" onClick={aoVerRegioes}>
          <Icone nome="map-pin" tamanho={14} /> Ver as {op.total_hubs || 0} regiões
        </button>
      </div>
    </div>
  );
}

// ── Modais de consulta ─────────────────────────────────────────────────────

/** Uma coluna por perfil, uma linha por faixa — o desenho da planilha que o
 *  financeiro confere. */
export function ModalTabelaFrete({
  tabela,
  aoFechar,
}: {
  tabela: 'geral' | 'mg' | null;
  aoFechar: () => void;
}) {
  const [dados, setDados] = useState<TabelaFrete | null>(null);
  const [erro, setErro] = useState('');

  useEffect(() => {
    if (!tabela) return;
    let vivo = true;
    setDados(null);
    setErro('');
    operacoesApi
      .freteFirst(tabela)
      .then((r) => vivo && setDados(r))
      .catch((e: unknown) => {
        if (vivo) setErro(e instanceof Error ? e.message : 'Não consegui carregar a tabela.');
      });
    return () => {
      vivo = false;
    };
  }, [tabela]);

  // Reagrupa por faixa para desenhar a planilha do jeito que a operação
  // conhece: uma linha por faixa, uma coluna por perfil.
  const faixas = useMemo(() => {
    const mapa = new Map<string, { km_min: number; km_max: number; valores: Record<string, number> }>();
    for (const l of dados?.linhas ?? []) {
      const chave = `${l.km_min}-${l.km_max}`;
      if (!mapa.has(chave)) mapa.set(chave, { km_min: l.km_min, km_max: l.km_max, valores: {} });
      mapa.get(chave)!.valores[l.perfil] = l.valor;
    }
    return [...mapa.values()].sort((a, b) => a.km_min - b.km_min);
  }, [dados]);

  const perfis = dados?.perfis ?? [];

  const p4 = (n: number) => String(n).padStart(4, '0');

  return (
    <Modal
      aberto={tabela !== null}
      aoFechar={aoFechar}
      titulo={`Tabela de frete · ${dados?.nome ?? (tabela === 'mg' ? 'Minas Gerais' : 'Demais regiões')}`}
    >
      {erro ? (
        <div className="alerta erro">{erro}</div>
      ) : dados === null ? (
        <p className="texto-secundario">Carregando…</p>
      ) : faixas.length === 0 ? (
        <p className="texto-secundario">Tabela não carregada.</p>
      ) : (
        <div className="tabela-rolavel">
          <table className="tabela-frete">
            <thead>
              <tr>
                <th>Faixa (km)</th>
                {perfis.map((p) => (
                  <th key={p} className="dir">
                    {lPerfilFrete(p)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {faixas.map((f) => (
                <tr key={`${f.km_min}-${f.km_max}`}>
                  <td>
                    {p4(f.km_min)}-{p4(f.km_max)}
                  </td>
                  {perfis.map((p) => (
                    <td key={p} className="dir">
                      {f.valores[p] != null ? moeda(f.valores[p]) : '–'}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Modal>
  );
}

export function ModalRegioes({ aberto, aoFechar }: { aberto: boolean; aoFechar: () => void }) {
  const [hubs, setHubs] = useState<HubFirst[] | null>(null);
  const [busca, setBusca] = useState('');

  useEffect(() => {
    if (!aberto) return;
    let vivo = true;
    operacoesApi
      .hubsFirst()
      .then((r) => vivo && setHubs(r))
      .catch(() => vivo && setHubs([]));
    return () => {
      vivo = false;
    };
  }, [aberto]);

  return (
    <Modal
      aberto={aberto}
      aoFechar={aoFechar}
      titulo={
        <>
          Regiões do First <span>{hubs?.length ?? ''}</span>
        </>
      }
    >
      <div className="filtros">
        <input
          type="text"
          className="busca"
          placeholder="Código, cidade ou UF…"
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
        />
      </div>

      {hubs === null ? <p className="texto-secundario">Carregando…</p> : <ListaHubs hubs={hubs} termo={busca} />}
    </Modal>
  );
}
