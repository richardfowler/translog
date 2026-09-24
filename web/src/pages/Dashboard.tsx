import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { BotaoExportar } from '@/components/BotaoExportar';
import { AcaoRapida } from '@/components/dashboard/AcaoRapida';
import { CartaoMetrica } from '@/components/dashboard/CartaoMetrica';
import { FaixaMarca } from '@/components/dashboard/FaixaMarca';
import { Hero } from '@/components/dashboard/Hero';
import { FaixaDeDias } from '@/components/dashboard/FaixaDeDias';
import { PainelEventos } from '@/components/dashboard/PainelEventos';
import { PainelRota } from '@/components/dashboard/PainelRota';
import { Icone } from '@/components/layout/Icone';
import { MotoristaCard } from '@/components/MotoristaCard';
import { Carregando, Vazio } from '@/components/ui/Estado';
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
 * Dashboard. Duas telas na mesma rota, como no original: o escritório vê a
 * operação, o motorista vê o que é dele.
 *
 * As duas compartilham a MESMA composição — hero, três métricas, ações
 * rápidas, uma coluna principal e um trilho à direita com rota e eventos. O
 * que muda é o conteúdo, porque o trabalho de cada perfil é outro: esconder
 * cards de um dashboard único faria o operador olhar para buracos onde o
 * colaborador vê dinheiro.
 */

export function Dashboard() {
  const { ehMotorista } = useAuth();
  return ehMotorista ? <DashboardMotorista /> : <DashboardEscritorio />;
}

/** "Bom dia" / "Boa tarde" / "Boa noite" pelo relógio de quem está lendo. */
function saudacao(): string {
  const h = new Date().getHours();
  if (h < 12) return 'Bom dia';
  if (h < 18) return 'Boa tarde';
  return 'Boa noite';
}

const primeiroNome = (nome: string | undefined): string => (nome ?? '').trim().split(/\s+/)[0] ?? '';

/** `12/09` — dia e mês, que é o que cabe e o que a pessoa precisa. */
function diaEMes(iso: string | null): string {
  if (!iso) return '—';
  const d = new Date(`${iso.slice(0, 10)}T12:00:00`);
  return Number.isNaN(d.getTime())
    ? '—'
    : d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
}

// ══ Escritório ═════════════════════════════════════════════════════════════

type GrupoOperacao = 'Last' | 'First' | 'sem_operacao';

const ACOES_ESCRITORIO = [
  { destino: '/motoristas', icone: 'users', cor: 'nc-azul', titulo: 'Motoristas', sub: 'Cadastro e aprovação' },
  { destino: '/rotas', icone: 'waypoints', cor: 'nc-verde', titulo: 'Rotas', sub: 'Agenda e status' },
  { destino: '/ocorrencias', icone: 'alert-triangle', cor: 'nc-laranja', titulo: 'Ocorrências', sub: 'Problemas na rota' },
  { destino: '/financeiro', icone: 'banknote', cor: 'nc-verde', titulo: 'Financeiro', sub: 'Fechamentos e descontos' },
  { destino: '/veiculos', icone: 'truck', cor: 'nc-azul2', titulo: 'Veículos', sub: 'Frota e placas' },
  { destino: '/operacoes', icone: 'workflow', cor: 'nc-roxo', titulo: 'Operações', sub: 'Last, First e valores' },
  { destino: '/feedbacks', icone: 'message-square', cor: 'nc-azul', titulo: 'Feedbacks', sub: 'Elogio, reclamação' },
  { destino: '/treinamentos', icone: 'graduation-cap', cor: 'nc-cinza', titulo: 'Treinamentos', sub: 'Progresso e avaliação' },
] as const;

function DashboardEscritorio() {
  const toast = useToast();
  const navigate = useNavigate();
  const { usuario, pode } = useAuth();

  const [dados, setDados] = useState<RespostaDashboard | null>(null);
  const [falhou, setFalhou] = useState(false);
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
        if (!vivo) return;
        setFalhou(true);
        toast('erro', `Erro no dashboard: ${e instanceof Error ? e.message : e}`);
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

  function irParaMotoristas(status: string, grupoAlvo?: string) {
    const p = new URLSearchParams({ status });
    if (grupoAlvo) p.set('grupo', grupoAlvo);
    navigate(`/motoristas?${p.toString()}`);
  }

  const st = dados?.stats;
  const carregando = dados === null && !falhou;
  const ativos = (st?.motoristas_last ?? 0) + (st?.motoristas_first ?? 0);
  const pendentes = st?.motoristas_pendentes ?? 0;

  const acoes = ACOES_ESCRITORIO.filter((a) => {
    // A grade de atalhos respeita a mesma matriz do menu: o operador não vê
    // Financeiro aqui pelo mesmo motivo que não o vê na lateral.
    if (a.destino === '/financeiro') return pode('financeiro');
    if (a.destino === '/operacoes') return pode('operacoes');
    return true;
  }).slice(0, 8);

  return (
    <section className="sec ativa">
      <Hero
        saudacao={`${saudacao()},`}
        nome={`${primeiroNome(usuario?.nome)}!`}
        resumo="Aqui está o resumo da operação de hoje."
        citacao="Grandes resultados vêm de uma boa gestão."
      />

      <div className="metricas">
        <CartaoMetrica
          icone="users"
          cor="verde"
          rotulo="Motoristas ativos"
          valor={carregando || falhou ? null : <ValorAnimado n={ativos} />}
          destaque="verde"
          apoio={
            falhou
              ? 'Não consegui carregar.'
              : carregando
                ? 'Carregando…'
                : `${st?.motoristas_last ?? 0} no Last · ${st?.motoristas_first ?? 0} no First`
          }
          apoioErro={falhou}
          carregando={carregando}
          aoClicar={() => irParaMotoristas('aprovado')}
        />

        <CartaoMetrica
          icone="truck"
          cor="azul"
          rotulo="Rotas em trânsito"
          valor={carregando || falhou ? null : <ValorAnimado n={st?.em_transito ?? 0} />}
          apoio={
            falhou
              ? 'Não consegui carregar.'
              : carregando
                ? 'Carregando…'
                : `${st?.entregues_mes ?? 0} entregue(s) neste mês`
          }
          apoioErro={falhou}
          carregando={carregando}
          aoClicar={() => navigate('/rotas')}
        />

        <CartaoMetrica
          icone="hourglass"
          cor="laranja"
          rotulo="Cadastros pendentes"
          valor={carregando || falhou ? null : <ValorAnimado n={pendentes} />}
          destaque={pendentes > 0 ? 'laranja' : undefined}
          tique={!carregando && !falhou && pendentes === 0}
          apoio={
            falhou
              ? 'Não consegui carregar.'
              : carregando
                ? 'Carregando…'
                : pendentes > 0
                  ? 'Aguardando sua aprovação.'
                  : 'Nenhum pendente. Tudo certo.'
          }
          apoioErro={falhou}
          carregando={carregando}
          aoClicar={() => irParaMotoristas('pendente')}
        />
      </div>

      {/* Tudo o que importa da operação numa planilha só. O servidor corta
          as abas de dinheiro para quem não tem acesso ao Financeiro. */}
      <div className="faixa-exportar">
        <span className="faixa-exportar-ic" aria-hidden="true">
          <Icone nome="file-spreadsheet" tamanho={20} />
        </span>
        <span className="faixa-exportar-txt">
          <strong>Relatório da operação em Excel</strong>
          <span>
            Escolha o mês e o que exportar: rotas, motoristas, veículos e operações
            {pode('financeiro') ? ', além de financeiro, fechamentos e descontos' : ''}. Cada um vai
            numa aba, com um resumo do mês na primeira.
          </span>
        </span>
        <BotaoExportar className="btn primario sm" rotulo="Exportar" nomeArquivo="translog_operacao" />
      </div>

      <FaixaDeDias />

      <h3 className="secao-titulo">Ações rápidas</h3>
      <div className="acoes">
        {acoes.map((a) => (
          <AcaoRapida
            key={a.destino}
            icone={a.icone}
            cor={a.cor}
            titulo={a.titulo}
            sub={a.sub}
            aoClicar={() => navigate(a.destino)}
          />
        ))}
      </div>

      <div className="grade-inferior">
        <div className="painel">
          <div className="painel-cabeca">
            <div>
              <div className="painel-nome">Motoristas ativos</div>
              <div className="painel-legenda">Aprovados, por operação</div>
            </div>
            <input
              type="text"
              placeholder="Buscar motorista…"
              className="busca busca-estreita"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              aria-label="Buscar motorista na lista"
            />
          </div>

          <div className="painel-corpo">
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
                  // pendência de cadastro, não uma aba fixa.
                  oculta: semOperacao.length === 0,
                },
              ]}
            />

            <div className="cards">
              {dados === null ? (
                <Carregando />
              ) : visiveis.length === 0 ? (
                busca ? (
                  <Vazio icone="search">Nenhum motorista com esse nome.</Vazio>
                ) : (
                  <Vazio icone="users">Nenhum motorista nessa operação ainda.</Vazio>
                )
              ) : (
                visiveis.map((m) => (
                  <MotoristaCard
                    key={m.id}
                    m={m}
                    aoAbrir={(id) => navigate(`/motoristas?abrir=${id}`)}
                  />
                ))
              )}
            </div>
          </div>
        </div>

        <div>
          <PainelEventos />
        </div>
      </div>

      <FaixaMarca />
    </section>
  );
}

/** O contador que sobe até o valor. Isolado para o hook não rodar à toa. */
function ValorAnimado({ n }: { n: number }) {
  return <>{useNumeroAnimado(n)}</>;
}

// ══ Motorista ══════════════════════════════════════════════════════════════

interface Atalho {
  destino: string;
  icone: string;
  cor: string;
  titulo: string;
  sub: string;
}

const ATALHOS: Atalho[] = [
  { destino: '/rotas', icone: 'waypoints', cor: 'nc-azul', titulo: 'Minhas Rotas', sub: 'Acompanhar' },
  {
    destino: '/faturamento',
    icone: 'wallet-cards',
    cor: 'nc-verde',
    titulo: 'Meu Faturamento',
    sub: 'Conferir descontos',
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
    icone: 'share-2',
    cor: 'nc-azul2',
    titulo: 'Minha Operação',
    sub: 'Acompanhar',
  },
  {
    destino: '/configuracoes',
    icone: 'id-card',
    cor: 'nc-roxo',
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
         nenhum nessa situação é que mostramos o mais recente, para o cartão
         não ficar vazio em mês sem pendência. */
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

function DashboardMotorista() {
  const navigate = useNavigate();
  const { usuario } = useAuth();
  const { fechamento, rota, ocorrenciasAbertas, falhou, carregando } = useResumoMotorista();

  const aguardando = fechamento?.status === 'enviado';
  const ajustes = fechamento?.ajustes_abertos ?? 0;

  return (
    <section className="sec ativa">
      <Hero
        saudacao="Bem-vindo de volta,"
        nome={`${primeiroNome(usuario?.nome)}!`}
        resumo="Aqui está o resumo de onde as suas coisas estão hoje."
        citacao="Grandes resultados vêm de uma boa gestão."
      />

      <div className="metricas">
        <CartaoMetrica
          icone="wallet"
          cor="verde"
          rotulo="Faturamento"
          valor={carregando || !fechamento ? null : moeda(fechamento.valor_total)}
          destaque={aguardando ? 'laranja' : 'verde'}
          apoio={
            falhou.fechamento
              ? 'Não consegui carregar.'
              : carregando
                ? 'Carregando…'
                : fechamento
                  ? `${lFechStatus(fechamento.status)}${ajustes > 0 ? ` · ${ajustes} ajuste(s) em aberto` : ''}`
                  : 'Nenhum fechamento por enquanto.'
          }
          apoioErro={falhou.fechamento}
          carregando={carregando}
          selo={aguardando ? { texto: 'Confira', tom: 'atencao' } : undefined}
          aoClicar={() => navigate('/faturamento')}
        />

        <CartaoMetrica
          icone="map"
          cor="azul"
          rotulo="Próxima rota"
          valor={carregando || !rota ? null : `${rota.origem} → ${rota.destino}`}
          comoTexto
          apoio={
            falhou.rota
              ? 'Não consegui carregar.'
              : carregando
                ? 'Carregando…'
                : rota
                  ? `${diaEMes(rota.data_viagem)}${rota.veiculo_placa ? ` · ${rota.veiculo_placa}` : ''}`
                  : 'Nada agendado para você.'
          }
          apoioErro={falhou.rota}
          carregando={carregando}
          marca="calendar-days"
          aoClicar={() => navigate('/rotas')}
        />

        <CartaoMetrica
          icone="alert-triangle"
          cor="laranja"
          rotulo="Ocorrências"
          valor={carregando || falhou.ocorrencias ? null : ocorrenciasAbertas}
          destaque={ocorrenciasAbertas > 0 ? 'laranja' : 'verde'}
          tique={!carregando && !falhou.ocorrencias && ocorrenciasAbertas === 0}
          apoio={
            falhou.ocorrencias
              ? 'Não consegui carregar.'
              : carregando
                ? 'Carregando…'
                : ocorrenciasAbertas > 0
                  ? 'Aguardando resposta da operação.'
                  : 'Nenhuma pendente. Tudo certo.'
          }
          apoioErro={falhou.ocorrencias}
          carregando={carregando}
          aoClicar={() => navigate('/ocorrencias')}
        />
      </div>

      <FaixaDeDias />

      <h3 className="secao-titulo">Ações rápidas</h3>
      <div className="acoes">
        {ATALHOS.map((a) => (
          <AcaoRapida
            key={a.destino}
            icone={a.icone}
            cor={a.cor}
            titulo={a.titulo}
            sub={a.sub}
            aoClicar={() => navigate(a.destino)}
          />
        ))}
      </div>

      <div className="grade-inferior">
        {/* A faixa de ação: só existe quando existe pendência. Numa tela onde
            tudo está em dia ela some inteira, em vez de virar um aviso
            permanente que o motorista aprende a ignorar. */}
        <div>
          {aguardando ? (
            <button
              type="button"
              className="painel-chamada"
              onClick={() => navigate('/faturamento')}
            >
              <span className="painel-chamada-ic">
                <Icone nome="hourglass" tamanho={18} />
              </span>
              <span className="painel-chamada-txt">
                <strong>Um fechamento está aguardando a sua conferência.</strong> Abra e confira as
                rotas.
              </span>
              <span className="painel-chamada-chev">›</span>
            </button>
          ) : null}

          <PainelRota
            rota={rota}
            carregando={carregando}
            falhou={falhou.rota}
            titulo="Minhas Rotas"
            legenda="A próxima da sua agenda"
          />
        </div>

        <div>
          <PainelEventos />
        </div>
      </div>

      <FaixaMarca />
    </section>
  );
}
