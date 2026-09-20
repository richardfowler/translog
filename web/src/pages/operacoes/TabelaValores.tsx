import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { BotaoModoEdicao } from '@/components/ModoEdicao';
import { Carregando, Vazio } from '@/components/ui/Estado';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/contexts/ToastContext';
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

  /**
   * A mesma tela, duas faces: consultar o que se paga e alterar o que se
   * paga. Antes, alterar significava sair daqui e reencontrar a operação
   * dentro de Operações — e a tabela que se estava olhando ficava para trás.
   */
  const [modoEdicao, setModoEdicao] = useState(false);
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
        <BotaoModoEdicao
          ativo={modoEdicao}
          aoAlternar={setModoEdicao}
          recurso="operacoes_valores"
          oQue="os valores pagos por operação"
        />
      </div>

      {modoEdicao && (
        <div className="alerta info margem-baixo-media">
          <Icone nome="pencil" tamanho={15} /> Modo de alteração. Mexa nos valores direto na tabela
          e salve o card. O que você salvar aqui é o que o motorista vê na tela dele.
        </div>
      )}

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
                modoEdicao={modoEdicao}
                aoVerTabela={setTabelaAberta}
                aoVerRegioes={() => setRegioesAbertas(true)}
                aoEditar={() => navigate('/operacoes')}
              />
            ) : (
              <CardLast
                key={op.id}
                op={op}
                modoEdicao={modoEdicao}
                aoSalvar={() => void carregar()}
                aoEditar={() => setModoEdicao(true)}
              />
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

function CardLast({
  op,
  modoEdicao,
  aoEditar,
  aoSalvar,
}: {
  op: OperacaoTabela;
  modoEdicao: boolean;
  aoEditar: () => void;
  aoSalvar: () => void;
}) {
  const valores = op.valores ?? [];

  if (modoEdicao) return <CardLastEditavel op={op} aoSalvar={aoSalvar} />;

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

/**
 * O mesmo card do Last, com os valores editáveis na própria tabela.
 *
 * Só grava o que mudou: cada linha guarda o valor com que chegou e é
 * comparada na hora de salvar. Sem isso, salvar um card de sete perfis eram
 * sete PATCHs a cada clique — e sete linhas de auditoria para uma vírgula
 * corrigida.
 *
 * Linha nova sem perfil ou sem diária numérica é ignorada, a mesma regra do
 * editor de Operações; remover uma linha chama a API, e por isso pede
 * confirmação — diária apagada é rota que passa a ser paga por outro valor.
 */
function CardLastEditavel({ op, aoSalvar }: { op: OperacaoTabela; aoSalvar: () => void }) {
  const toast = useToast();
  const [linhas, setLinhas] = useState<LinhaEditavel[]>(() => linhasDaOperacao(op));
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState('');

  // Recarregar a lista lá em cima devolve uma operação nova: as linhas
  // precisam acompanhar, senão o card continua mostrando o que foi digitado
  // antes de salvar.
  useEffect(() => {
    setLinhas(linhasDaOperacao(op));
  }, [op]);

  function mudar(i: number, campo: 'perfil_veiculo' | 'valor_fixo_mensal' | 'valor_diaria', valor: string) {
    setLinhas((atuais) => atuais.map((l, j) => (j === i ? { ...l, [campo]: valor } : l)));
  }

  async function remover(i: number) {
    const linha = linhas[i];
    if (linha.id) {
      if (!confirm(`Remover o valor de ${linha.perfil_veiculo || 'este perfil'} em ${op.nome}?`)) return;
      try {
        await operacoesApi.removerValor(linha.id);
      } catch (e) {
        setErro(e instanceof Error ? e.message : 'Não consegui remover.');
        return;
      }
    }
    setLinhas((atuais) => atuais.filter((_, j) => j !== i));
    if (linha.id) aoSalvar();
  }

  async function salvar() {
    setErro('');
    setSalvando(true);
    try {
      let gravadas = 0;
      for (const l of linhas) {
        const perfil = l.perfil_veiculo.trim();
        const diaria = parseFloat(l.valor_diaria);
        if (!perfil || Number.isNaN(diaria)) continue;
        const mudou =
          perfil !== l.original.perfil_veiculo ||
          l.valor_diaria !== l.original.valor_diaria ||
          l.valor_fixo_mensal !== l.original.valor_fixo_mensal;
        if (l.id && !mudou) continue;

        const corpo = {
          perfil_veiculo: perfil,
          valor_diaria: diaria,
          valor_fixo_mensal: l.valor_fixo_mensal.trim() || null,
        };
        if (l.id) await operacoesApi.atualizarValor(l.id, corpo);
        else await operacoesApi.criarValor(op.id, corpo);
        gravadas++;
      }
      toast('ok', gravadas ? `${gravadas} valor(es) salvo(s) em ${op.nome}.` : 'Nada mudou neste card.');
      if (gravadas) aoSalvar();
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não consegui salvar.');
    } finally {
      setSalvando(false);
    }
  }

  return (
    <div className="card card-editando">
      <div className="card-h">
        <div>
          <div className="card-nome"><Icone nome="map-pin" tamanho={13} /> {op.nome}</div>
          <div className="card-sub">{op.local || 'Local não definido'}</div>
        </div>
      </div>

      <div className="tabela-valores-edicao">
        <div className="tve-cabecalho">
          <span>Veículo</span>
          <span>Fixo mensal</span>
          <span>Diária</span>
          <span />
        </div>

        {linhas.length === 0 && (
          <p className="texto-secundario">Nenhum valor cadastrado nesta operação.</p>
        )}

        {linhas.map((l, i) => (
          <div className="tve-linha" key={l.id ?? `nova-${i}`}>
            {/* O rótulo fica dentro da própria linha e só aparece no celular,
                onde o cabeçalho de colunas não cabe. Sem ele, o que se via
                eram duas caixas com "4200" e "225" — e errar qual é a diária
                é errar o pagamento do mês. */}
            <label className="tve-campo tve-perfil">
              <span>Veículo</span>
              <input
                type="text"
                placeholder="Perfil do veículo"
                value={l.perfil_veiculo}
                onChange={(e) => mudar(i, 'perfil_veiculo', e.target.value)}
              />
            </label>
            <label className="tve-campo tve-fixo">
              <span>Fixo mensal</span>
              <input
                type="number"
                step={0.01}
                min={0}
                placeholder="—"
                value={l.valor_fixo_mensal}
                onChange={(e) => mudar(i, 'valor_fixo_mensal', e.target.value)}
              />
            </label>
            <label className="tve-campo tve-diaria">
              <span>Diária</span>
              <input
                type="number"
                step={0.01}
                min={0}
                placeholder="0,00"
                value={l.valor_diaria}
                onChange={(e) => mudar(i, 'valor_diaria', e.target.value)}
              />
            </label>
            <button
              type="button"
              className="btn ghost sm"
              onClick={() => void remover(i)}
              aria-label={`Remover ${l.perfil_veiculo || 'esta linha'}`}
            >
              <Icone nome="trash-2" tamanho={15} />
            </button>
          </div>
        ))}
      </div>

      {erro && <div className="alerta erro margem-topo-menor">{erro}</div>}

      <div className="card-acoes">
        <button
          type="button"
          className="btn ghost sm"
          onClick={() =>
            setLinhas((a) => [
              ...a,
              { perfil_veiculo: '', valor_fixo_mensal: '', valor_diaria: '',
                original: { perfil_veiculo: '', valor_fixo_mensal: '', valor_diaria: '' } },
            ])
          }
        >
          <Icone nome="plus" tamanho={14} /> Adicionar perfil
        </button>
        <button type="button" className="btn primario sm" onClick={() => void salvar()} disabled={salvando}>
          <Icone nome="save" tamanho={14} /> {salvando ? 'Salvando…' : 'Salvar valores'}
        </button>
      </div>
    </div>
  );
}

interface LinhaEditavel {
  id?: string;
  perfil_veiculo: string;
  valor_fixo_mensal: string;
  valor_diaria: string;
  /** Como a linha chegou — é o que diz se ela mudou. */
  original: { perfil_veiculo: string; valor_fixo_mensal: string; valor_diaria: string };
}

function linhasDaOperacao(op: OperacaoTabela): LinhaEditavel[] {
  return (op.valores ?? []).map((v) => {
    const base = {
      perfil_veiculo: v.perfil_veiculo,
      valor_fixo_mensal: v.valor_fixo_mensal != null ? String(v.valor_fixo_mensal) : '',
      valor_diaria: String(v.valor_diaria ?? ''),
    };
    return { id: v.id, ...base, original: base };
  });
}

// ── First: sem diária, o valor sai da tabela de frete ──────────────────────

function CardFirst({
  op,
  modoEdicao,
  aoVerTabela,
  aoVerRegioes,
  aoEditar,
}: {
  op: OperacaoTabela;
  modoEdicao: boolean;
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

      {/* Dizer o que NÃO dá para fazer aqui vale mais que esconder o card no
          modo de alteração: a tabela de frete do First não é editável pelo
          sistema — ela vem da planilha da operação, carregada no banco. */}
      {modoEdicao && (
        <div className="alerta aviso margem-topo-menor">
          A tabela de frete do First não se edita por aqui: ela é a planilha da operação. O que dá
          para alterar nesta operação são os dados de local, horário e regras, em{' '}
          <strong>Operações</strong>.
        </div>
      )}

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
