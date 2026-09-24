import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { BotaoExportar } from '@/components/BotaoExportar';
import { EditorConteudo } from '@/components/EditorConteudo';
import { GerenciadorMateriais } from '@/components/GerenciadorMateriais';
import { BotaoModoEdicao } from '@/components/ModoEdicao';
import { CampoArea, CampoTexto } from '@/components/ui/Campo';
import { Carregando } from '@/components/ui/Estado';
import { Modal } from '@/components/ui/Modal';
import { Tabs } from '@/components/ui/Tabs';
import { useToast } from '@/contexts/ToastContext';
import * as operacoesApi from '@/services/operacoes';
import type { ChaveConteudo, HubFirst, Operacao, ValorOperacao } from '@/services/operacoes';
import { ListaHubs } from './HubsFirst';
import { Icone } from '@/components/layout/Icone';

/**
 * Operações (escritório): Last, First e XD, mais o conteúdo que o motorista lê.
 *
 * A navegação é em dois passos, como no original:
 *   1. escolher a operação (Last / First / XD);
 *   2. dentro dela, a região — exceto no First.
 *
 * O First é uma operação só que atende dezenas de regiões, e a divisão dele é
 * por HUB, não por CD. Ir direto para o modal de edição escondia justamente a
 * malha inteira: quem abria "First" não via nenhuma região.
 */

/** Nome do ícone por grupo de operação. Guardava o emoji; agora guarda a
 *  chave do registro do Lucide. */
const ICONES_GRUPO: Record<string, string> = { Last: 'truck', First: 'medal', XD: 'git-branch' };

interface OperacaoComSubnome extends Operacao {
  subnome: string | null;
  total_hubs?: number;
  km_maximo?: number;
}

type Passo =
  | { tela: 'grupos' }
  | { tela: 'regioes'; grupo: string }
  | { tela: 'hubs'; operacao: OperacaoComSubnome };

export function Operacoes() {
  const toast = useToast();
  const navigate = useNavigate();

  const [operacoes, setOperacoes] = useState<OperacaoComSubnome[] | null>(null);
  const [erro, setErro] = useState('');
  const [passo, setPasso] = useState<Passo>({ tela: 'grupos' });
  const [editando, setEditando] = useState<OperacaoComSubnome | null>(null);
  // O editor do texto que o motorista lê ficava sempre aberto no pé da
  // página, abaixo da malha do First. Agora ele é a outra face da tela,
  // ligada pelo botão do canto — e some quando ninguém está editando.
  const [modoEdicao, setModoEdicao] = useState(false);

  const carregar = useCallback(async () => {
    setErro('');
    try {
      const ops = (await operacoesApi.listar()) as Array<Operacao & { total_hubs?: number }>;
      // O nome carrega o grupo: "Last - Ribeirão Preto" → grupo Last, região
      // Ribeirão Preto. É assim que o cadastro sempre foi feito.
      setOperacoes(
        ops.map((op) => {
          const [, ...resto] = op.nome.split(' - ');
          return { ...op, subnome: resto.join(' - ') || null };
        })
      );
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não consegui carregar as operações.');
      setOperacoes([]);
    }
  }, []);

  useEffect(() => {
    void carregar();
  }, [carregar]);

  const grupos = useMemo(() => {
    const mapa = new Map<string, OperacaoComSubnome[]>();
    for (const op of operacoes ?? []) {
      const grupo = op.nome.split(' - ')[0];
      if (!mapa.has(grupo)) mapa.set(grupo, []);
      mapa.get(grupo)!.push(op);
    }
    return mapa;
  }, [operacoes]);

  function abrirGrupo(grupo: string) {
    const itens = grupos.get(grupo) ?? [];
    const first = itens.find((o) => (o.tipo || 'last') === 'first');
    if (first) {
      setPasso({ tela: 'hubs', operacao: first });
      return;
    }
    // Só uma operação nesse grupo (ex: XD) → vai direto para a edição.
    if (itens.length === 1) {
      setEditando(itens[0]);
      return;
    }
    setPasso({ tela: 'regioes', grupo });
  }

  return (
    <section className="sec ativa">
      <div className="sec-header">
        <h2 className="titulo"><Icone nome="workflow" /> Operações</h2>
        <div className="linha-botoes">
          <BotaoExportar abas={['operacoes', 'motoristas']} nomeArquivo="operacoes" className="btn ghost sm" />
          <BotaoModoEdicao
            ativo={modoEdicao}
            aoAlternar={setModoEdicao}
            recurso="treinamentos"
            oQue="o conteúdo que o motorista lê"
          />
        </div>
      </div>

      {erro ? (
        <div className="alerta erro">{erro}</div>
      ) : operacoes === null ? (
        <Carregando />
      ) : passo.tela === 'grupos' ? (
        <div className="acesso-rapido">
          {[...grupos.keys()].sort().map((grupo) => {
            const itens = grupos.get(grupo)!;
            const ehFirst = itens.some((o) => (o.tipo || 'last') === 'first');
            const sub = ehFirst
              ? `${itens[0].total_hubs || 0} hubs · frete por KM`
              : `${itens.length} região(ões) · diária por perfil`;
            return (
              <div
                className="nav-card"
                key={grupo}
                role="button"
                tabIndex={0}
                onClick={() => abrirGrupo(grupo)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    abrirGrupo(grupo);
                  }
                }}
              >
                <div className="nav-card-ic nc-verde">
              <Icone nome={ICONES_GRUPO[grupo] || 'workflow'} tamanho={19} />
            </div>
                <div className="nav-card-txt">
                  <div className="nav-card-titulo">{grupo}</div>
                  <div className="nav-card-sub">{sub}</div>
                </div>
                <div className="nav-card-chev">›</div>
              </div>
            );
          })}
        </div>
      ) : passo.tela === 'regioes' ? (
        <>
          <button
            type="button"
            className="btn ghost sm margem-baixo-media"
            onClick={() => setPasso({ tela: 'grupos' })}
          >
            ‹ Voltar
          </button>
          <div className="bloco-titulo margem-baixo-menor">{passo.grupo} — regiões atendidas</div>
          <div className="acesso-rapido">
            {(grupos.get(passo.grupo) ?? []).map((op) => (
              <div
                className="nav-card"
                key={op.id}
                role="button"
                tabIndex={0}
                onClick={() => setEditando(op)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setEditando(op);
                  }
                }}
              >
                <div className="nav-card-ic nc-verde">
              <Icone nome="map-pin" tamanho={19} />
            </div>
                <div className="nav-card-txt">
                  <div className="nav-card-titulo">{op.subnome || op.nome}</div>
                  <div className="nav-card-sub">
                    {(op.tipo || 'last') === 'first'
                      ? 'frete por KM'
                      : `${op.valores?.length ?? 0} valor(es)`}
                    {op.ativo ? '' : ' · inativa'}
                  </div>
                </div>
                <div className="nav-card-chev">›</div>
              </div>
            ))}
          </div>
        </>
      ) : (
        <MalhaFirst
          operacao={passo.operacao}
          aoVoltar={() => setPasso({ tela: 'grupos' })}
          aoEditar={() => setEditando(passo.operacao)}
          aoAbrirHub={(cod) => navigate(`/motoristas?busca=${encodeURIComponent(cod)}`)}
        />
      )}

      {modoEdicao && <ConteudoParaMotoristas />}

      <ModalEditarOperacao
        operacao={editando}
        aoFechar={() => setEditando(null)}
        aoSalvar={() => {
          toast('ok', 'Operação atualizada!');
          void carregar();
        }}
      />
    </section>
  );
}

// ── A malha do First ───────────────────────────────────────────────────────

function MalhaFirst({
  operacao,
  aoVoltar,
  aoEditar,
  aoAbrirHub,
}: {
  operacao: OperacaoComSubnome;
  aoVoltar: () => void;
  aoEditar: () => void;
  aoAbrirHub: (cod: string) => void;
}) {
  const [hubs, setHubs] = useState<HubFirst[] | null>(null);
  const [busca, setBusca] = useState('');

  useEffect(() => {
    let vivo = true;
    operacoesApi
      .hubsFirst()
      .then((r) => vivo && setHubs(r))
      .catch(() => vivo && setHubs([]));
    return () => {
      vivo = false;
    };
  }, []);

  if (hubs === null) return <Carregando />;

  const ufs = new Set(hubs.map((h) => h.uf));
  const comMotorista = hubs.reduce((s, h) => s + (h.motoristas || 0), 0);

  return (
    <>
      <button type="button" className="btn ghost sm margem-baixo-media" onClick={aoVoltar}>
        ‹ Voltar
      </button>

      <div className="bloco bloco-convite">
        <div className="bloco-titulo">
        <Icone nome="medal" /> First — {hubs.length} regiões atendidas
      </div>
        <div className="op-base">
          <div className="op-base-item">
            <div className="op-base-r">Regiões</div>
            <div className="op-base-v">
              {hubs.length} hubs em {ufs.size} estados
            </div>
          </div>
          <div className="op-base-item">
            <div className="op-base-r">Motoristas vinculados</div>
            <div className="op-base-v">{comMotorista}</div>
          </div>
          <div className="op-base-item">
            <div className="op-base-r">Pagamento</div>
            <div className="op-base-v">Frete por faixa de KM</div>
          </div>
          <div className="op-base-item">
            <div className="op-base-r">Tabelas</div>
            <div className="op-base-v">MG e demais regiões</div>
          </div>
        </div>
        <div className="card-acoes margem-topo-media">
          <button type="button" className="btn primario sm" onClick={aoEditar}>
            <Icone nome="pencil" tamanho={15} /> Editar a operação
          </button>
        </div>
      </div>

      <div className="filtros margem-baixo-menor">
        <input
          type="text"
          id="busca-hub"
          className="busca"
          placeholder="Buscar região, cidade, código ou estado (ex: SMG1, Contagem, MG)…"
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
        />
      </div>

      {/* Clicar numa região leva para os motoristas que saem dela — é a
          pergunta que se faz olhando a malha ("quem eu tenho em Uberlândia?"). */}
      <ListaHubs hubs={hubs} termo={busca} aoAbrirHub={aoAbrirHub} />

      <p className="texto-secundario texto-oculto-referencia">
        Operação: {operacao.nome}
      </p>
    </>
  );
}

// ── Edição de uma operação ─────────────────────────────────────────────────

interface LinhaValor {
  /** Sem id = linha nova, ainda não gravada. */
  id?: string;
  perfil_veiculo: string;
  valor_fixo_mensal: string;
  valor_diaria: string;
}

function ModalEditarOperacao({
  operacao,
  aoFechar,
  aoSalvar,
}: {
  operacao: OperacaoComSubnome | null;
  aoFechar: () => void;
  aoSalvar: () => void;
}) {
  const [local, setLocal] = useState('');
  const [manha, setManha] = useState('');
  const [tarde, setTarde] = useState('');
  const [sla, setSla] = useState('');
  const [regras, setRegras] = useState('');
  const [linhas, setLinhas] = useState<LinhaValor[]>([]);
  const [erro, setErro] = useState('');
  const [salvando, setSalvando] = useState(false);

  const ehFirst = (operacao?.tipo || 'last') === 'first';

  useEffect(() => {
    if (!operacao) return;
    setLocal(operacao.local ?? '');
    setManha(operacao.horario_manha ?? '');
    setTarde(operacao.horario_tarde ?? '');
    setSla(operacao.sla_minimo ?? '');
    setRegras(operacao.regras ?? '');
    setErro('');
    setLinhas(
      (operacao.valores ?? []).map((v: ValorOperacao) => ({
        id: v.id,
        perfil_veiculo: v.perfil_veiculo,
        valor_fixo_mensal: v.valor_fixo_mensal != null ? String(v.valor_fixo_mensal) : '',
        valor_diaria: String(v.valor_diaria ?? ''),
      }))
    );
  }, [operacao]);

  function mudarLinha(i: number, campo: keyof LinhaValor, valor: string) {
    setLinhas((atuais) => atuais.map((l, j) => (j === i ? { ...l, [campo]: valor } : l)));
  }

  async function salvar() {
    if (!operacao) return;
    setErro('');
    setSalvando(true);
    try {
      await operacoesApi.atualizar(operacao.id, {
        local: local.trim() || null,
        horario_manha: manha.trim() || null,
        horario_tarde: tarde.trim() || null,
        sla_minimo: sla.trim() || null,
        regras: regras.trim() || null,
      });

      // Linhas com id são atualizadas; as novas, criadas. Linha sem perfil ou
      // com diária não numérica é ignorada, como no original.
      for (const l of linhas) {
        const perfil = l.perfil_veiculo.trim();
        const diaria = parseFloat(l.valor_diaria);
        if (!perfil || Number.isNaN(diaria)) continue;
        const corpo = {
          perfil_veiculo: perfil,
          valor_diaria: diaria,
          valor_fixo_mensal: l.valor_fixo_mensal || null,
        };
        if (l.id) await operacoesApi.atualizarValor(l.id, corpo);
        else await operacoesApi.criarValor(operacao.id, corpo);
      }

      aoFechar();
      aoSalvar();
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não consegui salvar.');
    } finally {
      setSalvando(false);
    }
  }

  return (
    <Modal aberto={operacao !== null} aoFechar={aoFechar} titulo={operacao?.nome ?? ''}>
      <CampoTexto id="opa-local" label="Local" value={local} onChange={(e) => setLocal(e.target.value)} />

      <div className="grid-2">
        <CampoTexto
          id="opa-manha"
          label="Horário manhã"
          value={manha}
          onChange={(e) => setManha(e.target.value)}
        />
        <CampoTexto
          id="opa-tarde"
          label="Horário tarde"
          value={tarde}
          onChange={(e) => setTarde(e.target.value)}
        />
      </div>

      <CampoTexto id="opa-sla" label="SLA mínimo" value={sla} onChange={(e) => setSla(e.target.value)} />

      <CampoArea
        id="opa-regras"
        label="Regras importantes"
        rows={4}
        value={regras}
        onChange={(e) => setRegras(e.target.value)}
      />

      {ehFirst ? (
        // O First não tem diária por perfil: quem paga é a tabela de frete.
        // Deixar o editor de diárias aberto aqui foi o que fez a operação
        // virar um Last disfarçado — o admin preenchia valor que ninguém
        // usava no cálculo.
        <div className="alerta info">
          No First não existe fixo mensal nem diária: o frete de cada coleta sai da{' '}
          <strong>tabela por faixa de KM</strong>, medindo do 1º cliente até o CD e{' '}
          <strong>dobrando</strong> (ida + volta). A tabela vale até {operacao?.km_maximo || 1500} km
          rodados.
        </div>
      ) : (
        <>
          <hr className="sep" />
          <div className="sub-titulo">
        <Icone nome="banknote" /> Valores por perfil de veículo
      </div>

          {linhas.length === 0 ? (
            <p className="texto-secundario">Nenhum valor cadastrado.</p>
          ) : (
            linhas.map((l, i) => (
              <div className="linha-valor-op" key={l.id ?? `nova-${i}`}>
                <input
                  type="text"
                  className="opv-perfil"
                  placeholder="Perfil do veículo"
                  value={l.perfil_veiculo}
                  onChange={(e) => mudarLinha(i, 'perfil_veiculo', e.target.value)}
                />
                <input
                  type="number"
                  step={0.01}
                  className="opv-fixo"
                  placeholder="Fixo mensal"
                  value={l.valor_fixo_mensal}
                  onChange={(e) => mudarLinha(i, 'valor_fixo_mensal', e.target.value)}
                />
                <input
                  type="number"
                  step={0.01}
                  className="opv-diaria"
                  placeholder="Diária"
                  value={l.valor_diaria}
                  onChange={(e) => mudarLinha(i, 'valor_diaria', e.target.value)}
                />
                <button
                  type="button"
                  className="btn ghost sm botao-remover-linha"
                  onClick={() => setLinhas((a) => a.filter((_, j) => j !== i))}
                  aria-label="Remover esta linha"
                >
                  <Icone nome="trash-2" tamanho={15} />
                </button>
              </div>
            ))
          )}

          <button
            type="button"
            className="btn ghost sm"
            onClick={() =>
              setLinhas((a) => [...a, { perfil_veiculo: '', valor_fixo_mensal: '', valor_diaria: '' }])
            }
          >
            + Adicionar perfil
          </button>
        </>
      )}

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
          {salvando ? 'Salvando…' : 'Salvar'}
        </button>
      </div>
    </Modal>
  );
}

// ── Conteúdo que o motorista lê ────────────────────────────────────────────

const ABAS_CONTEUDO: Array<{ valor: ChaveConteudo; rotulo: string }> = [
  { valor: 'treinamentos', rotulo: 'Treinamentos' },
  { valor: 'politica_valores_last', rotulo: 'Política · Last' },
  { valor: 'politica_valores_first', rotulo: 'Política · First' },
  { valor: 'sobre_empresa', rotulo: 'Sobre a Empresa' },
];

/** Onde cada texto aparece para o motorista — quem edita precisa saber. */
const ONDE_APARECE: Record<ChaveConteudo, string> = {
  treinamentos: 'Aparece em Treinamentos, no bloco “Resumo em texto”.',
  politica_valores_last: 'Aparece em Política de Valores, para quem está no Last.',
  politica_valores_first: 'Aparece em Política de Valores, para quem está no First.',
  sobre_empresa: 'Aparece na tela Sobre a Empresa.',
};

/** E onde cada PDF aparece — é outra lista porque é outro bloco na tela. */
const ONDE_APARECE_PDF: Record<ChaveConteudo, string> = {
  treinamentos: 'Aparece em Treinamentos, no bloco “Material em PDF”.',
  politica_valores_last: 'Aparece na política do Last, no bloco “Política em PDF”.',
  politica_valores_first: 'Aparece na política do First, no bloco “Política em PDF”.',
  sobre_empresa: 'Aparece em Sobre a Empresa, no bloco “Apresentação em PDF”.',
};

function ConteudoParaMotoristas() {
  const [chave, setChave] = useState<ChaveConteudo>('treinamentos');

  return (
    <div className="bloco">
      <h2 className="titulo titulo-menor">Conteúdo para motoristas</h2>
      <p className="texto-secundario margem-baixo-menor">
        O texto abaixo é o que o motorista lê no sistema. Salvou, ele já vê.
      </p>
      <Tabs abas={ABAS_CONTEUDO} valor={chave} aoTrocar={setChave} />

      {/* `key` obriga o editor a nascer de novo ao trocar de aba: sem isso o
          texto de uma política ficaria no campo enquanto a outra carrega, e
          um clique em salvar gravaria o conteúdo errado na chave errada. */}
      <EditorConteudo key={chave} chave={chave} ondeAparece={ONDE_APARECE[chave]} />

      {/* O PDF da mesma aba, no mesmo lugar do texto. Os slides por módulo
          ficam em Treinamentos, onde estão os módulos. */}
      <hr className="sep" />
      <GerenciadorMateriais
        key={`pdf-${chave}`}
        chave={chave}
        ondeAparece={ONDE_APARECE_PDF[chave]}
      />
    </div>
  );
}
