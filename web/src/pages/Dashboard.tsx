import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { Icone } from '@/components/layout/Icone';
import { MotoristaCard } from '@/components/MotoristaCard';
import { Carregando, Vazio } from '@/components/ui/Estado';
import { Tabs } from '@/components/ui/Tabs';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { useNumeroAnimado } from '@/hooks/useNumeroAnimado';
import * as motoristasApi from '@/services/motoristas';
import type { Motorista, RespostaDashboard } from '@/types/motorista';
import { casaBusca, normalizar } from '@/utils/formato';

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

function DashboardMotorista() {
  const navigate = useNavigate();

  return (
    <section className="sec ativa">
      <h2 className="titulo">Dashboard</h2>

      <div className="bloco-titulo bloco-titulo-atalhos">
        Atalhos para as tarefas mais usadas do dia a dia
      </div>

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
