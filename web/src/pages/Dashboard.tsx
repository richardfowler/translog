import { type ReactNode, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { Icone } from '@/components/layout/Icone';
import { MotoristaCard } from '@/components/MotoristaCard';
import { Carregando, Esqueleto, Vazio } from '@/components/ui/Estado';
import { Tabs } from '@/components/ui/Tabs';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { useNumeroAnimado } from '@/hooks/useNumeroAnimado';
import { lFechStatus } from '@/pages/financeiro/rotulos';
import * as fin from '@/services/financeiro';
import type { FechamentoDoMotorista } from '@/services/financeiro';
import * as motoristasApi from '@/services/motoristas';
import * as operacional from '@/services/operacional';
import type { Motorista, RespostaDashboard } from '@/types/motorista';
import type { Rota } from '@/types/operacional';
import { casaBusca, normalizar } from '@/utils/formato';
import { moeda } from '@/utils/mascaras';

/**
 * Dashboard. Duas telas diferentes na mesma rota, como no original:
 * o escritório vê números e a lista de motoristas ativos por operação;
 * o motorista vê a grade de atalhos.
 */

export function Dashboard() {
  const { ehMotorista } = useAuth();
  return ehMotorista ? <DashboardMotorista /> : <DashboardEscritorio />;
}

// ── Escritório ─────────────────────────────────────────────────────────────

type GrupoOperacao = 'Last' | 'First' | 'sem_operacao';

function CartaoNumero({
  destaque,
  icone,
  valor,
  rotulo,
  cor,
  aoClicar,
}: {
  destaque?: 'destaque' | 'atencao';
  icone: string;
  valor: number;
  rotulo: string;
  cor?: 'lima' | 'laranja';
  aoClicar: () => void;
}) {
  const animado = useNumeroAnimado(valor);
  return (
    <div
      className={`stat${destaque ? ` ${destaque}` : ''}`}
      role="button"
      tabIndex={0}
      onClick={aoClicar}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          aoClicar();
        }
      }}
    >
      <span className="stat-ic">
        <Icone nome={icone} tamanho={24} />
      </span>
      <div className={`stat-v${cor ? ` ${cor}` : ''}`}>{animado}</div>
      <div className="stat-l">{rotulo}</div>
    </div>
  );
}

function DashboardEscritorio() {
  const toast = useToast();
  const navigate = useNavigate();

  const [dados, setDados] = useState<RespostaDashboard | null>(null);
  const [grupo, setGrupo] = useState<GrupoOperacao>('Last');
  const [busca, setBusca] = useState('');

  useEffect(() => {
    let vivo = true;
    motoristasApi
      .dashboard()
      .then((r) => {
        if (vivo) setDados(r);
      })
      .catch((e: unknown) => {
        if (vivo) toast('erro', `Erro no dashboard: ${e instanceof Error ? e.message : e}`);
      });
    return () => {
      vivo = false;
    };
  }, [toast]);

  const porOperacao = dados?.motoristas_por_operacao;
  const semOperacao = porOperacao?.sem_operacao ?? [];

  const visiveis = useMemo<Motorista[]>(() => {
    const lista = porOperacao?.[grupo] ?? [];
    const termo = normalizar(busca);
    return termo ? lista.filter((m) => casaBusca(m, termo)) : lista;
  }, [porOperacao, grupo, busca]);

  /** `irMotoristasFiltrado(status, grupo)`: leva para a lista já filtrada. */
  function irParaMotoristas(status: string, grupoAlvo?: string) {
    const p = new URLSearchParams({ status });
    if (grupoAlvo) p.set('grupo', grupoAlvo);
    navigate(`/motoristas?${p.toString()}`);
  }

  return (
    <section className="sec ativa">
      <h2 className="titulo">Dashboard</h2>

      <div className="stats">
        <CartaoNumero
          destaque="destaque"
          icone="users"
          cor="lima"
          valor={dados?.stats.motoristas_last ?? 0}
          rotulo="Ativos · Last"
          aoClicar={() => irParaMotoristas('aprovado', 'Last')}
        />
        <CartaoNumero
          destaque="destaque"
          icone="medal"
          cor="lima"
          valor={dados?.stats.motoristas_first ?? 0}
          rotulo="Ativos · First"
          aoClicar={() => irParaMotoristas('aprovado', 'First')}
        />
        <CartaoNumero
          destaque="atencao"
          icone="hourglass"
          cor="laranja"
          valor={dados?.stats.motoristas_pendentes ?? 0}
          rotulo="Pendentes"
          aoClicar={() => irParaMotoristas('pendente')}
        />
        <CartaoNumero
          icone="ban"
          valor={dados?.stats.motoristas_inativos ?? 0}
          rotulo="Inativos"
          aoClicar={() => irParaMotoristas('inativo')}
        />
      </div>

      <div className="bloco">
        <div className="sec-header sec-header-compacto">
          <div className="bloco-titulo bloco-titulo-inline">Motoristas ativos</div>
          <input
            type="text"
            placeholder="🔍 Buscar motorista…"
            className="busca busca-estreita"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
          />
        </div>

        <Tabs<GrupoOperacao>
          valor={grupo}
          aoTrocar={setGrupo}
          abas={[
            { valor: 'Last', rotulo: 'Last', contador: porOperacao?.Last.length ?? 0 },
            { valor: 'First', rotulo: 'First', contador: porOperacao?.First.length ?? 0 },
            {
              valor: 'sem_operacao',
              rotulo: 'Sem operação',
              contador: semOperacao.length,
              // A aba só aparece quando existe alguém sem vínculo — é uma
              // pendência de cadastro para o admin resolver, não uma aba fixa.
              oculta: semOperacao.length === 0,
            },
          ]}
        />

        <div className="cards">
          {dados === null ? (
            <Carregando />
          ) : visiveis.length === 0 ? (
            busca ? (
              <Vazio icone="🔍">Nenhum motorista com esse nome.</Vazio>
            ) : (
              <Vazio icone="👤">Nenhum motorista nessa operação ainda.</Vazio>
            )
          ) : (
            visiveis.map((m) => (
              <MotoristaCard key={m.id} m={m} aoAbrir={(id) => navigate(`/motoristas?abrir=${id}`)} />
            ))
          )}
        </div>
      </div>
    </section>
  );
}

// ── Motorista ──────────────────────────────────────────────────────────────

interface Atalho {
  destino: string;
  icone: string;
  cor: string;
  titulo: string;
  sub: string;
}

const ATALHOS: Atalho[] = [
  { destino: '/rotas', icone: 'map', cor: 'nc-azul', titulo: 'Minhas Rotas', sub: 'Acompanhar' },
  {
    destino: '/faturamento',
    icone: 'bar-chart-3',
    cor: 'nc-verde',
    titulo: 'Meu Faturamento',
    sub: 'Conferir fechamentos e descontos',
  },
  {
    destino: '/ocorrencias',
    icone: 'alert-triangle',
    cor: 'nc-laranja',
    titulo: 'Ocorrências',
    sub: 'Problemas na rota',
  },
  {
    destino: '/feedbacks',
    icone: 'message-square',
    cor: 'nc-azul',
    titulo: 'Feedbacks',
    sub: 'Elogio, reclamação, sugestão',
  },
  {
    destino: '/minha-operacao',
    icone: 'route',
    cor: 'nc-azul2',
    titulo: 'Minha Operação',
    sub: 'Acompanhar',
  },
  {
    destino: '/configuracoes',
    icone: 'id-card',
    cor: 'nc-cinza',
    titulo: 'Configurações',
    sub: 'CNH, veículo, endereço',
  },
  { destino: '/duvidas', icone: 'help-circle', cor: 'nc-cinza', titulo: 'Dúvidas', sub: 'Acompanhar' },
];

/**
 * O resumo do motorista. As três perguntas que ele abre o sistema para
 * responder: quanto vou receber, para onde eu vou, e sobrou algo pendente.
 *
 * As três chamadas vão juntas e independentes (`allSettled`): se a de
 * ocorrências falhar, fechamento e rota continuam aparecendo. Cada cartão diz
 * na cara quando não conseguiu carregar — o Vanilla tinha o hábito de engolir
 * a falha num `.catch(() => {})` e mostrar zero, que é pior do que dizer que
 * não deu.
 *
 * Todos os três endpoints já se filtram sozinhos pelo motorista logado no
 * backend (`req.user.perfil === 'motorista'`), então nada aqui precisa mandar
 * id — e nada aqui consegue ver o dado de outro motorista.
 */
interface Resumo {
  fechamento: FechamentoDoMotorista | null;
  rota: Rota | null;
  ocorrenciasAbertas: number;
  falhou: { fechamento: boolean; rota: boolean; ocorrencias: boolean };
  carregando: boolean;
}

const HOJE = () => new Date().toISOString().slice(0, 10);

function useResumoMotorista(): Resumo {
  const [r, setR] = useState<Resumo>({
    fechamento: null,
    rota: null,
    ocorrenciasAbertas: 0,
    falhou: { fechamento: false, rota: false, ocorrencias: false },
    carregando: true,
  });

  useEffect(() => {
    let vivo = true;

    void Promise.allSettled([
      fin.meus(),
      operacional.listarRotas({ status: 'agendada', limit: 50 }),
      operacional.listarOcorrencias(),
    ]).then(([fFech, fRota, fOcor]) => {
      if (!vivo) return;

      /* O fechamento que importa é o que espera por ele. Só se não houver
         nenhum nessa situação é que mostramos o mais recente, para a faixa
         não ficar vazia em mês sem pendência. */
      let fechamento: FechamentoDoMotorista | null = null;
      if (fFech.status === 'fulfilled') {
        const lista = fFech.value;
        fechamento =
          lista.find((f) => f.status === 'enviado') ??
          [...lista].sort((a, b) => (b.periodo_fim ?? '').localeCompare(a.periodo_fim ?? ''))[0] ??
          null;
      }

      /* `GET /rotas` ordena por data_viagem DESC, ou seja, entrega primeiro a
         agendada mais distante. A próxima é a menor data que ainda não passou,
         calculada aqui. Se todas já passaram, mostramos a última — é o que ele
         acabou de rodar, e continua sendo a informação certa. */
      let rota: Rota | null = null;
      if (fRota.status === 'fulfilled') {
        const hoje = HOJE();
        const dados = fRota.value.dados ?? [];
        const futuras = dados
          .filter((x) => (x.data_viagem ?? '') >= hoje)
          .sort((a, b) => (a.data_viagem ?? '').localeCompare(b.data_viagem ?? ''));
        rota = futuras[0] ?? dados[0] ?? null;
      }

      const ocorrenciasAbertas =
        fOcor.status === 'fulfilled'
          ? fOcor.value.filter((o) => o.status === 'aberta' || o.status === 'em_analise').length
          : 0;

      setR({
        fechamento,
        rota,
        ocorrenciasAbertas,
        falhou: {
          fechamento: fFech.status === 'rejected',
          rota: fRota.status === 'rejected',
          ocorrencias: fOcor.status === 'rejected',
        },
        carregando: false,
      });
    });

    return () => {
      vivo = false;
    };
  }, []);

  return r;
}

/** "Bom dia" / "Boa tarde" / "Boa noite" pelo relógio de quem está lendo. */
function saudacao(): string {
  const h = new Date().getHours();
  if (h < 12) return 'Bom dia';
  if (h < 18) return 'Boa tarde';
  return 'Boa noite';
}

const primeiroNome = (nome: string | undefined): string => (nome ?? '').trim().split(/\s+/)[0] ?? '';

/** `12/09` — dia e mês, que é o que cabe e o que ele precisa. */
function diaEMes(iso: string | null): string {
  if (!iso) return '—';
  const d = new Date(`${iso.slice(0, 10)}T12:00:00`);
  return Number.isNaN(d.getTime())
    ? '—'
    : d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
}

function CartaoResumo({
  estado,
  icone,
  rotulo,
  children,
  apoio,
  apoioErro,
  carregando,
  aoClicar,
}: {
  estado: 'ok' | 'atencao' | 'neutro';
  icone: string;
  rotulo: string;
  children: ReactNode;
  apoio: ReactNode;
  apoioErro?: boolean;
  carregando?: boolean;
  aoClicar?: () => void;
}) {
  const conteudo = (
    <>
      <div className="resumo-rotulo">
        <Icone nome={icone} tamanho={14} />
        {rotulo}
      </div>
      {children}
      <div className={`resumo-apoio${apoioErro ? ' erro' : ''}`}>{apoio}</div>
    </>
  );

  /* `aria-busy` é o que comunica a carga a quem usa leitor de tela: o
     esqueleto é um retângulo cinza e não tem o que ser lido. */
  const ocupado = carregando ? true : undefined;

  // Sem destino, é um cartão de leitura — não vira botão só por simetria.
  if (!aoClicar) {
    return (
      <div className={`resumo-card ${estado}`} aria-busy={ocupado}>
        {conteudo}
      </div>
    );
  }

  return (
    <button type="button" className={`resumo-card ${estado}`} aria-busy={ocupado} onClick={aoClicar}>
      {conteudo}
    </button>
  );
}

function ResumoMotorista() {
  const navigate = useNavigate();
  const { fechamento, rota, ocorrenciasAbertas, falhou, carregando } = useResumoMotorista();

  const aguardando = fechamento?.status === 'enviado';
  const ajustes = fechamento?.ajustes_abertos ?? 0;

  return (
    <>
      {/* A chamada só existe quando existe pendência. Numa tela onde tudo
          está em dia ela some inteira, em vez de virar um aviso permanente
          que o motorista aprende a ignorar. */}
      {aguardando && (
        <button type="button" className="painel-chamada" onClick={() => navigate('/faturamento')}>
          <span className="painel-chamada-ic">
            <Icone nome="hourglass" tamanho={18} />
          </span>
          {/* O valor NÃO se repete aqui: o cartão de fechamento, 60px abaixo,
              já o mostra em 24px. Esta faixa carrega a ação; o número é
              trabalho do cartão. */}
          {/* Curto de propósito: no celular cada linha a mais aqui empurra os
              atalhos para fora da primeira tela. A instrução completa ("ou
              aponte o que estiver diferente") já está no Meu Faturamento, que
              é para onde este clique leva. */}
          <span className="painel-chamada-txt">
            <strong>Um fechamento está aguardando a sua conferência.</strong> Abra e confira as
            rotas.
          </span>
          <span className="painel-chamada-chev">›</span>
        </button>
      )}

      <div className="resumo">
        {/* Quando a chamada falha o cartão vai para o estado neutro e mostra
            "—". Mostrar "0" ou "Sem fechamento" em cima de um erro seria
            afirmar um fato que não se sabe — é o mesmo defeito que o Vanilla
            tinha ao engolir a falha e desenhar zero. */}
        <CartaoResumo
          estado={falhou.fechamento ? 'neutro' : aguardando ? 'atencao' : fechamento ? 'ok' : 'neutro'}
          icone="wallet"
          rotulo="Fechamento"
          apoio={
            falhou.fechamento
              ? 'Não consegui carregar.'
              : carregando
                ? <Esqueleto variante="apoio" />
                : fechamento
                  ? `${lFechStatus(fechamento.status)}${ajustes > 0 ? ` · ${ajustes} ajuste(s) em aberto` : ''}`
                  : 'Nenhum fechamento por enquanto.'
          }
          apoioErro={falhou.fechamento}
          carregando={carregando}
          aoClicar={() => navigate('/faturamento')}
        >
          {carregando ? (
            <Esqueleto variante="valor" />
          ) : fechamento ? (
            <div className={`resumo-valor${aguardando ? ' laranja' : ' verde'}`}>
              {moeda(fechamento.valor_total)}
            </div>
          ) : (
            <div className="resumo-valor apagado">{falhou.fechamento ? '—' : 'Sem fechamento'}</div>
          )}
        </CartaoResumo>

        <CartaoResumo
          estado={rota && !falhou.rota ? 'ok' : 'neutro'}
          icone="map"
          rotulo="Próxima rota"
          apoio={
            falhou.rota
              ? 'Não consegui carregar.'
              : carregando
                ? <Esqueleto variante="apoio" />
                : rota
                  ? `${diaEMes(rota.data_viagem)}${rota.veiculo_placa ? ` · ${rota.veiculo_placa}` : ''}`
                  : 'Nada agendado para você.'
          }
          apoioErro={falhou.rota}
          carregando={carregando}
          aoClicar={() => navigate('/rotas')}
        >
          {carregando ? (
            <Esqueleto variante="texto" />
          ) : rota ? (
            <div className="resumo-valor texto" title={`${rota.origem} → ${rota.destino}`}>
              {rota.origem} → {rota.destino}
            </div>
          ) : (
            <div className="resumo-valor apagado">{falhou.rota ? '—' : 'Sem rota agendada'}</div>
          )}
        </CartaoResumo>

        <CartaoResumo
          /* `carregando` entra no cálculo porque zero ocorrências ainda não é
             um fato durante a carga: sem isto o cartão pinta a faixa verde de
             "tudo certo" antes de a resposta chegar. */
          estado={
            carregando || falhou.ocorrencias ? 'neutro' : ocorrenciasAbertas > 0 ? 'atencao' : 'ok'
          }
          icone="alert-triangle"
          rotulo="Ocorrências"
          apoio={
            falhou.ocorrencias
              ? 'Não consegui carregar.'
              : carregando
                ? <Esqueleto variante="apoio" />
                : ocorrenciasAbertas > 0
                  ? 'Aguardando resposta da operação.'
                  : 'Nenhuma pendente. Tudo certo.'
          }
          apoioErro={falhou.ocorrencias}
          carregando={carregando}
          aoClicar={() => navigate('/ocorrencias')}
        >
          {carregando ? (
            <Esqueleto variante="valor" />
          ) : falhou.ocorrencias ? (
            <div className="resumo-valor apagado">—</div>
          ) : (
            <div className={`resumo-valor${ocorrenciasAbertas > 0 ? ' laranja' : ' verde'}`}>
              {ocorrenciasAbertas}
            </div>
          )}
        </CartaoResumo>
      </div>
    </>
  );
}

function DashboardMotorista() {
  const navigate = useNavigate();
  const { usuario } = useAuth();
  const nome = primeiroNome(usuario?.nome);

  return (
    <section className="sec ativa">
      {/* O "Dashboard" que estava aqui já é o que a topbar escreve ao lado do
          logo. A linha mais visível da tela passa a dizer algo que só serve
          para esta pessoa. */}
      <h2 className="painel-saudacao">
        {saudacao()}
        {nome && <>, <strong>{nome}</strong></>}
      </h2>
      <p className="painel-sub">Aqui está o resumo de onde as suas coisas estão hoje.</p>

      <ResumoMotorista />

      <div className="bloco-titulo painel-atalhos-titulo">Atalhos</div>

      <div className="acesso-rapido">
        {ATALHOS.map((a) => (
          <div
            key={a.destino}
            className="nav-card"
            role="button"
            tabIndex={0}
            onClick={() => navigate(a.destino)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                navigate(a.destino);
              }
            }}
          >
            <div className={`nav-card-ic ${a.cor}`}>
              <Icone nome={a.icone} />
            </div>
            <div className="nav-card-txt">
              <div className="nav-card-titulo">{a.titulo}</div>
              <div className="nav-card-sub">{a.sub}</div>
            </div>
            <div className="nav-card-chev">›</div>
          </div>
        ))}
      </div>
    </section>
  );
}
