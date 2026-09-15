import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';

import { SelosOperacao } from '@/components/SelosOperacao';
import { Badge, Carregando, Tag, Vazio } from '@/components/ui/Estado';
import { Paginacao } from '@/components/ui/Paginacao';
import { Tabs } from '@/components/ui/Tabs';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { useDebounce } from '@/hooks/useDebounce';
import * as motoristasApi from '@/services/motoristas';
import type { Motorista } from '@/types/motorista';
import { alertaCnh, fCpf, fTel, lStatus } from '@/utils/rotulos';
import { ConviteMotorista } from './ConviteMotorista';
import { ExcluirMotorista } from './ExcluirMotorista';
import { ModalMotorista } from './ModalMotorista';
import { Icone } from '@/components/layout/Icone';

/**
 * Lista de motoristas.
 *
 * Filtros de status e de grupo (Last/First) vêm da URL, não de variáveis
 * globais como no `S.filtroMot` / `S.filtroGrupoMot`. Isso é o que faz o
 * atalho do dashboard funcionar de verdade: `irMotoristasFiltrado()` agora é
 * um link para `/motoristas?status=aprovado&grupo=Last`, que sobrevive ao F5 e
 * pode ser guardado nos favoritos.
 */

/** Mesmo tamanho de página do `LIMIT` do app.js. */
const LIMITE = 15;

const ABAS = [
  { valor: '', rotulo: 'Todos' },
  { valor: 'pendente', rotulo: 'Pendentes' },
  { valor: 'aprovado', rotulo: 'Aprovados' },
  { valor: 'suspenso', rotulo: 'Suspensos' },
  { valor: 'inativo', rotulo: 'Inativos' },
];

function TagsPendencias({ m }: { m: Motorista }) {
  const total = m.treino_total ?? 5;
  const vistos = m.treino_vistos ?? null;
  return (
    <>
      {vistos !== null &&
        (vistos === 0 ? (
          <Tag cor="verm"><Icone nome="graduation-cap" tamanho={12} /> Treinamento não iniciado</Tag>
        ) : vistos < total ? (
          <Tag cor="lar"><Icone nome="graduation-cap" tamanho={12} /> Treinamento {vistos}/{total}</Tag>
        ) : (
          <Tag cor="lima"><Icone nome="graduation-cap" tamanho={12} /> Treinamento OK</Tag>
        ))}
      {!!m.pagamentos_pendentes && (
        <Tag cor="lar">
          <Icone nome="banknote" tamanho={12} /> {m.pagamentos_pendentes} pagamento{m.pagamentos_pendentes > 1 ? 's' : ''} p/ aprovar
        </Tag>
      )}
      {!!m.feedbacks_abertos && (
        <Tag cor="verm">
          <Icone nome="message-square" tamanho={12} /> {m.feedbacks_abertos} ocorrência{m.feedbacks_abertos > 1 ? 's' : ''} aberta
          {m.feedbacks_abertos > 1 ? 's' : ''}
        </Tag>
      )}
    </>
  );
}

export function Motoristas() {
  const toast = useToast();
  const { pode } = useAuth();
  const [params, setParams] = useSearchParams();

  const status = params.get('status') ?? '';
  const grupo = params.get('grupo') ?? '';
  const abrirId = params.get('abrir');
  const buscaDaUrl = params.get('busca') ?? '';

  // A busca também chega pela URL: é assim que clicar numa região do First
  // (Operações → malha) leva para "quem eu tenho saindo daqui".
  const [busca, setBusca] = useState(buscaDaUrl);
  const buscaAtrasada = useDebounce(busca, 400);

  const [pagina, setPagina] = useState(1);
  const [lista, setLista] = useState<Motorista[] | null>(null);
  const [total, setTotal] = useState(0);
  const [erro, setErro] = useState('');

  const [modalAberto, setModalAberto] = useState(false);
  const [idEditando, setIdEditando] = useState<string | null>(null);
  const [excluindo, setExcluindo] = useState<Motorista | null>(null);

  const carregar = useCallback(async () => {
    setLista(null);
    setErro('');
    try {
      const r = await motoristasApi.listar({
        page: pagina,
        limit: LIMITE,
        ...(status ? { status } : {}),
        ...(grupo ? { grupo } : {}),
        ...(buscaAtrasada ? { busca: buscaAtrasada } : {}),
      });
      setLista(r.dados);
      setTotal(r.total);
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não consegui carregar a lista.');
      setLista([]);
    }
  }, [pagina, status, grupo, buscaAtrasada]);

  useEffect(() => {
    void carregar();
  }, [carregar]);

  // Chegar com ?busca= na URL preenche o campo — inclusive quando a tela já
  // estava aberta e a navegação só trocou o parâmetro.
  useEffect(() => {
    if (buscaDaUrl) setBusca(buscaDaUrl);
  }, [buscaDaUrl]);

  // O dashboard leva para cá com ?abrir=<id> quando alguém clica num card.
  useEffect(() => {
    if (!abrirId) return;
    setIdEditando(abrirId);
    setModalAberto(true);
    const novos = new URLSearchParams(params);
    novos.delete('abrir');
    setParams(novos, { replace: true });
  }, [abrirId, params, setParams]);

  function trocarAba(novo: string) {
    const novos = new URLSearchParams(params);
    if (novo) novos.set('status', novo);
    else novos.delete('status');
    // Trocar de aba limpa o filtro de grupo, como no `tabMot()` do app.js.
    novos.delete('grupo');
    setParams(novos);
    setPagina(1);
  }

  function abrirCadastro() {
    setIdEditando(null);
    setModalAberto(true);
  }

  function abrirEdicao(id: string) {
    setIdEditando(id);
    setModalAberto(true);
  }

  /** Aprovar e suspender direto do card, sem abrir a ficha. */
  async function mudarStatus(id: string, novo: 'aprovado' | 'suspenso') {
    try {
      await motoristasApi.atualizar(id, { status: novo });
      toast(novo === 'aprovado' ? 'ok' : 'aviso', novo === 'aprovado' ? 'Aprovado!' : 'Suspenso.');
      void carregar();
    } catch (e) {
      toast('erro', e instanceof Error ? e.message : 'Não consegui mudar o status.');
    }
  }

  async function exportar() {
    try {
      await motoristasApi.exportarCsv();
      toast('ok', 'Relação exportada!');
    } catch (e) {
      toast('erro', e instanceof Error ? e.message : 'Não consegui exportar.');
    }
  }

  return (
    <section className="sec ativa">
      <div className="sec-header">
        <h2 className="titulo">Motoristas</h2>
        <div className="linha-botoes">
          <button type="button" className="btn ghost sm" onClick={() => void exportar()}>
            <Icone nome="download" tamanho={15} /> Exportar
          </button>
          <button type="button" className="btn ghost sm" onClick={abrirCadastro}>
            + Cadastro manual
          </button>
        </div>
      </div>

      <ConviteMotorista aoAbrirCadastroManual={abrirCadastro} />

      <Tabs abas={ABAS} valor={status} aoTrocar={trocarAba} id="tabs-mot" />

      <div className="filtros">
        <input
          type="text"
          id="busca-mot"
          className="busca"
          placeholder="Nome, CPF, telefone…"
          value={busca}
          onChange={(e) => {
            setBusca(e.target.value);
            setPagina(1);
          }}
        />
      </div>

      <div className="cards">
        {erro ? (
          <div className="alerta erro">{erro}</div>
        ) : lista === null ? (
          <Carregando />
        ) : lista.length === 0 ? (
          <Vazio icone="users">Nenhum motorista encontrado.</Vazio>
        ) : (
          lista.map((m) => {
            const cnh = alertaCnh(m.validade_cnh);
            return (
              <div
                key={m.id}
                className={`card ${m.status} card-clicavel`}
                role="button"
                tabIndex={0}
                onClick={() => abrirEdicao(m.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    abrirEdicao(m.id);
                  }
                }}
              >
                <div className="card-h">
                  <div>
                    <div className="card-nome">{m.nome}</div>
                    <div className="card-sub">
                      CPF {fCpf(m.cpf)} · {fTel(m.telefone)}
                    </div>
                  </div>
                  <Badge status={m.status}>{lStatus(m.status)}</Badge>
                </div>

                <div className="card-meta">
                  <Tag><Icone nome="map-pin" tamanho={12} /> {m.cidade_base}</Tag>
                  <SelosOperacao
                    operacao={m.operacao}
                    operacao_tipo={m.operacao_tipo}
                    cod_hub={m.cod_hub}
                    hub_cidade={m.hub_cidade}
                    hub_uf={m.hub_uf}
                  />
                  {m.tipo_motorista === 'esporadico' && (
                    <Tag cor="lar">
                      <Icone nome="calendar-days" tamanho={12} /> Esporádico{m.dias_esporadico ? `: ${m.dias_esporadico}` : ''}
                    </Tag>
                  )}
                  {cnh && (
                    <Tag cor={cnh.cor}>
                      <Icone nome="id-card" tamanho={12} /> {cnh.texto}
                    </Tag>
                  )}
                  <TagsPendencias m={m} />
                </div>

                {/* O clique nos botões não pode abrir a ficha junto. */}
                <div className="card-acoes" onClick={(e) => e.stopPropagation()}>
                  <button type="button" className="btn ghost sm" onClick={() => abrirEdicao(m.id)}>
                    <Icone nome="pencil" tamanho={15} /> Editar
                  </button>
                  {m.status !== 'aprovado' && (
                    <button
                      type="button"
                      className="btn sm btn-aprovar"
                      onClick={() => void mudarStatus(m.id, 'aprovado')}
                    >
                      <Icone nome="check" tamanho={15} /> Aprovar
                    </button>
                  )}
                  {m.status === 'aprovado' && (
                    <button
                      type="button"
                      className="btn ghost sm"
                      onClick={() => void mudarStatus(m.id, 'suspenso')}
                    >
                      <Icone nome="ban" tamanho={15} /> Suspender
                    </button>
                  )}
                  {/* Só admin e colaborador. Esconder aqui é conveniência: quem
                      recusa de verdade é o `exigir('motoristas_excluir')`. */}
                  {pode('motoristas_excluir') && (
                    <button
                      type="button"
                      className="btn ghost sm btn-excluir"
                      onClick={() => setExcluindo(m)}
                      aria-label={`Excluir o cadastro de ${m.nome}`}
                    >
                      <Icone nome="trash-2" tamanho={15} /> Excluir
                    </button>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      <Paginacao
        atual={pagina}
        totalPaginas={Math.ceil(total / LIMITE)}
        aoTrocar={setPagina}
      />

      <ModalMotorista
        aberto={modalAberto}
        id={idEditando}
        aoFechar={() => setModalAberto(false)}
        aoSalvar={() => void carregar()}
      />

      {excluindo && (
        <ExcluirMotorista
          key={excluindo.id}
          motorista={excluindo}
          aoFechar={() => setExcluindo(null)}
          aoConcluir={() => void carregar()}
        />
      )}
    </section>
  );
}
