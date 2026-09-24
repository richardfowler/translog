import { useEffect, useRef, useState } from 'react';

import { MateriaisPublicados } from '@/components/MateriaisPublicados';
import { Icone } from '@/components/layout/Icone';
import { Carregando } from '@/components/ui/Estado';
import { useAuth } from '@/contexts/AuthContext';
import { useParalaxeDecorativa } from '@/hooks/useAnimacaoScroll';
import * as operacoesApi from '@/services/operacoes';
import type { Operacao } from '@/services/operacoes';
import { moeda } from '@/utils/mascaras';
import { ModalTabelaFrete } from '@/pages/operacoes/TabelaValores';
import {
  BlocoAntt,
  BlocoDocumentacao,
  BlocoEpis,
  BlocoFluxoPagamento,
  BlocoRegrasLast,
  CapaPolitica,
} from './blocosPolitica';
import { POLITICAS, politicaDaOperacao, type Politica } from './politicas';

/**
 * Política de Valores — duas telas na mesma rota.
 *
 * O motorista vê só a política da operação em que está cadastrado. O escritório
 * escolhe na lista.
 *
 * Passo 1: escolher a política (escritório).
 * Passo 2: a política escolhida, montada dos blocos compartilhados.
 *
 * A troca entre os dois passos era um `trocarTelaHorizontal()` com GSAP
 * animando `display`. Aqui é estado — a animação de entrada ficou como
 * transição CSS, que não depende de biblioteca e não deixa a tela invisível se
 * ela não carregar.
 */

export function PoliticaValores() {
  const { usuario, ehMotorista } = useAuth();
  const secao = useRef<HTMLElement>(null);
  useParalaxeDecorativa(secao);

  const [aberta, setAberta] = useState<string | null>(null);
  const [minha, setMinha] = useState<string | null>(null);
  const [tabelaMinha, setTabelaMinha] = useState<'geral' | 'mg' | null>(null);
  const [carregandoMinha, setCarregandoMinha] = useState(ehMotorista);

  // Qual política é a do motorista sai do CD/operação dele. O motorista vê
  // SÓ a política da operação em que está cadastrado — as outras não são
  // assunto dele (e a API também não devolve os valores delas).
  useEffect(() => {
    if (!ehMotorista) return;
    let vivo = true;
    operacoesApi
      .minha()
      .then((op) => {
        if (!vivo) return;
        const chave = politicaDaOperacao(op?.nome, op?.tipo);
        setMinha(chave);
        setTabelaMinha(op?.tabela_frete ?? null);
      })
      .catch(() => {
        /* sem operação vinculada: cai no aviso abaixo */
      })
      .finally(() => vivo && setCarregandoMinha(false));
    return () => {
      vivo = false;
    };
  }, [ehMotorista, usuario?.id]);

  if (ehMotorista) {
    return (
      <section className="sec ativa secao-decorada" ref={secao}>
        <div className="decor-blob decor-blob-a" />
        <div className="decor-blob decor-blob-b" />
        <h2 className="titulo">
          <Icone nome="file-text" /> Política de Valores
        </h2>
        {carregandoMinha ? (
          <Carregando />
        ) : minha ? (
          <DetalhePolitica chave={minha} tabelaFixa={tabelaMinha} />
        ) : (
          <div className="alerta aviso">
            Você ainda não está vinculado a uma operação. Assim que o escritório cadastrar a sua
            operação, a política de valores dela aparece aqui.
          </div>
        )}
      </section>
    );
  }

  return (
    <section className="sec ativa secao-decorada" ref={secao}>
      <div className="decor-blob decor-blob-a" />
      <div className="decor-blob decor-blob-b" />

      <h2 className="titulo">
        <Icone nome="file-text" /> Política de Valores
      </h2>

      {aberta === null ? (
        <div className="troca-tela">
          <p className="texto-secundario margem-baixo-media">
            Escolha a operação para ver a política de valores completa.
          </p>

          <div className="cards">
            {Object.keys(POLITICAS).map((k) => (
              <CartaoPolitica key={k} chave={k} aoAbrir={setAberta} />
            ))}
          </div>
        </div>
      ) : (
        <div className="troca-tela">
          <button
            type="button"
            className="btn ghost sm margem-baixo-media"
            onClick={() => setAberta(null)}
          >
            ‹ Voltar
          </button>
          <DetalhePolitica chave={aberta} />
        </div>
      )}
    </section>
  );
}

function CartaoPolitica({
  chave,
  aoAbrir,
}: {
  chave: string;
  aoAbrir: (chave: string) => void;
}) {
  const p = POLITICAS[chave];
  if (!p) return null;

  return (
    <div
      className="card card-clicavel"
      role="button"
      tabIndex={0}
      onClick={() => aoAbrir(chave)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          aoAbrir(chave);
        }
      }}
    >
      <div className="card-h">
        <div>
          <div className="card-nome">
            <Icone nome={p.tipo === 'first' ? 'package' : 'truck'} tamanho={13} /> {p.nome}
          </div>
          <div className="card-sub">{p.sub}</div>
        </div>
        <span className="card-chev">›</span>
      </div>
    </div>
  );
}

function DetalhePolitica({ chave, tabelaFixa }: { chave: string; tabelaFixa?: 'geral' | 'mg' | null }) {
  const p = POLITICAS[chave];
  if (!p) return null;
  return p.tipo === 'first' ? <PoliticaFirst p={p} tabelaFixa={tabelaFixa} /> : <PoliticaLast p={p} />;
}

// ── Last: fixo mensal + diária, por CD ─────────────────────────────────────

function PoliticaLast({ p }: { p: Politica }) {
  const [ops, setOps] = useState<Operacao[] | null>(null);

  useEffect(() => {
    let vivo = true;
    setOps(null);
    operacoesApi
      .listar()
      .then((todas) => {
        if (vivo) setOps(p.cds ? todas.filter((o) => p.cds!.includes(o.nome)) : []);
      })
      .catch(() => vivo && setOps([]));
    return () => {
      vivo = false;
    };
  }, [p]);

  return (
    <>
      <CapaPolitica p={p} />

      <div className="bloco">
        <div className="bloco-titulo"><Icone nome="banknote" /> Tabela de valores</div>
        <p className="texto-secundario texto-menor margem-baixo">
          Operação Mercado Livre — rota fixa super dedicada. A diária é referência para desconto de
          falta; o ganho é fixo mensal.
        </p>

        {ops === null ? (
          <Carregando />
        ) : ops.length === 0 ? (
          <p className="texto-secundario">Valores não cadastrados para esta região.</p>
        ) : (
          ops.map((o) => (
            <div key={o.id} className="margem-baixo-media">
              {ops.length > 1 && (
                <div className="sub-titulo">{o.nome.replace(/^Last\s*-\s*/, 'CD de ')}</div>
              )}
              <div className="tabela-rolavel">
                <table className="tabela-frete tabela-estreita">
                  <thead>
                    <tr>
                      <th>Perfil do veículo</th>
                      <th>Ganho fixo mensal</th>
                      <th>Valor da diária</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(o.valores ?? []).length === 0 ? (
                      <tr>
                        <td colSpan={3}>Valores não cadastrados.</td>
                      </tr>
                    ) : (
                      (o.valores ?? []).map((v) => (
                        <tr key={v.id}>
                          <td>{v.perfil_veiculo}</td>
                          <td>{v.valor_fixo_mensal != null ? moeda(v.valor_fixo_mensal) : '—'}</td>
                          <td>{moeda(v.valor_diaria)}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          ))
        )}
      </div>

      <MateriaisPublicados chave="politica_valores_last" titulo="Política em PDF" />

      <BlocoRegrasLast />
      <BlocoFluxoPagamento modo="last" />
      {p.epis && <BlocoEpis />}
      <BlocoDocumentacao modo="last" />
      <BlocoAntt />
      <div className="pol-fim">Obrigado pela parceria!</div>
    </>
  );
}

// ── First: sem diária, o valor sai da tabela de frete ──────────────────────

function PoliticaFirst({ p, tabelaFixa }: { p: Politica; tabelaFixa?: 'geral' | 'mg' | null }) {
  const [tabela, setTabela] = useState<'geral' | 'mg' | null>(null);

  return (
    <>
      <CapaPolitica p={p} />

      <div className="bloco bloco-destacado">
        <div className="bloco-titulo"><Icone nome="truck" /> Como funciona a operação</div>
        <div className="pol-texto pol-texto-maior">
          Trabalhamos com o Mercado Livre realizando <strong className="texto-forte">coletas</strong>. O
          motorista coleta em residências ou empresas e leva as mercadorias até o{' '}
          <strong className="texto-forte">Centro de Distribuição (CD)</strong>.
        </div>
        <ul className="pol-lista margem-topo-media">
          <li>Rotas com carregamento entre uma ou mais cidades</li>
          <li>Descarregamento no CD</li>
          <li>
            Média de dias rodados: <strong>3 a 4 vezes na semana</strong>
          </li>
          <li>
            Média de pontos de coleta: <strong>1 a 20 pontos de parada</strong>
          </li>
          <li>Faixa de KM rodado: varia de acordo com a região</li>
        </ul>
      </div>

      <div className="bloco">
        <div className="bloco-titulo"><Icone nome="banknote" /> Como funciona a tabela de fretes</div>
        <div className="pol-texto pol-texto-maior">
          O pagamento do frete é realizado de acordo com a{' '}
          <strong className="texto-forte">faixa de KM rodado</strong>.
        </div>

        <div className="pol-conta">
          <div className="pol-conta-t"><Icone nome="map-pin" tamanho={15} /> Como contabilizamos o KM rodado</div>
          <div className="pol-conta-linha"><Icone nome="arrow-right" tamanho={14} /> 1º cliente → Centro de Distribuição (CD)</div>
          <div className="pol-conta-linha"><Icone nome="arrow-left" tamanho={14} /> Centro de Distribuição (CD) → 1º cliente</div>
          <div className="pol-conta-nota">
            Somamos o KM da ida com o KM da volta para chegar ao KM total da rota.
          </div>
          <div className="pol-conta-ex">
            <strong>Exemplo:</strong> se do 1º cliente até o CD são 100 km, contabilizamos{' '}
            <strong>100 km de ida + 100 km de volta = 200 km rodados</strong>. O pagamento sai da
            faixa de 200 km da tabela.
          </div>
        </div>

        <div className="pol-texto pol-texto-maior margem-topo-media">
          Depois de identificar o KM total rodado, aplicamos o valor correspondente à faixa prevista
          na tabela e cruzamos com o <strong className="texto-forte">perfil do veículo</strong>.
        </div>

        <div className="linha-botoes margem-topo-media">
          {tabelaFixa !== undefined ? (
            // Motorista: só a tabela da região do hub dele.
            <button type="button" className="btn primario sm" onClick={() => setTabela(tabelaFixa ?? 'geral')}>
              <Icone nome="table-2" tamanho={15} /> Ver a tabela da sua região
            </button>
          ) : (
            <>
              <button type="button" className="btn primario sm" onClick={() => setTabela('geral')}>
                <Icone nome="table-2" tamanho={15} /> Tabela · demais regiões
              </button>
              <button type="button" className="btn outline sm" onClick={() => setTabela('mg')}>
                <Icone nome="table-2" tamanho={15} /> Tabela · Minas Gerais
              </button>
            </>
          )}
        </div>
      </div>

      <div className="bloco">
        <div className="bloco-titulo"><Icone nome="credit-card" /> Forma de pagamento</div>
        <div className="pol-texto pol-texto-maior">
          Pagamento feito via <strong className="texto-forte">cartão PAGBEM VISA</strong>, de forma{' '}
          <strong className="texto-forte">quinzenal</strong>, com fechamento no dia 05 ou dia 20,
          podendo optar por adiantamento de 80% semanal.
          <br />
          <strong className="texto-alerta">O adiantamento semanal é opcional</strong>, podendo ser
          solicitado de acordo com o perfil do freteiro.
        </div>
      </div>

      <MateriaisPublicados chave="politica_valores_first" titulo="Política em PDF" />

      <BlocoFluxoPagamento modo="first" />
      <BlocoDocumentacao modo="first" />
      <BlocoAntt />
      <div className="pol-fim">Obrigado pela parceria!</div>

      <ModalTabelaFrete tabela={tabela} aoFechar={() => setTabela(null)} />
    </>
  );
}
