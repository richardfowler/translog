import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { Comprovante } from '@/components/Comprovante';
import { EditorConteudo } from '@/components/EditorConteudo';
import { GerenciadorMateriais } from '@/components/GerenciadorMateriais';
import { LinhaMaterial, VisorMaterial } from '@/components/MateriaisPublicados';
import { BotaoModoEdicao } from '@/components/ModoEdicao';
import { Icone } from '@/components/layout/Icone';
import { CaixaUpload } from '@/components/ui/CaixaUpload';
import { LIMITES_COMPROVANTE } from '@/utils/arquivos';
import { Badge, Carregando, Tag, Vazio } from '@/components/ui/Estado';
import { Lightbox } from '@/components/ui/Lightbox';
import { SlideStory } from '@/components/ui/SlideStory';
import { Tabs } from '@/components/ui/Tabs';
import { VisualizadorSlides } from '@/components/ui/VisualizadorSlides';
import { ConteudoTimeline } from '@/components/ConteudoTimeline';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { useAnimacaoModulos, useParalaxeDecorativa } from '@/hooks/useAnimacaoScroll';
import { useDebounce } from '@/hooks/useDebounce';
import * as cartoesApi from '@/services/cartoes';
import type { MeuProgresso, ProgressoTreinamento } from '@/services/cartoes';
import * as materiaisApi from '@/services/materiais';
import type { ChaveMaterial, Material } from '@/services/materiais';
import * as motoristasApi from '@/services/motoristas';
import type { Motorista } from '@/types/motorista';
import { casaBusca, fDataHora, normalizar, urlSegura } from '@/utils/formato';
import { fCpf, fTel, lStatus } from '@/utils/rotulos';

/**
 * Treinamentos. Duas telas na mesma rota: o motorista assiste aos módulos e
 * envia o comprovante do app Logistic; o escritório acompanha o progresso de
 * todo mundo e valida os comprovantes.
 */

/** Os cinco módulos e quantos slides cada um tem. Lista do app.js. */
const MODULOS = [
  { id: 'inicio', titulo: 'Início de Operação', desc: 'Login, entrada no CD e carregamento', slides: 8 },
  { id: 'epis', titulo: 'EPIs Obrigatórios', desc: 'Equipamentos de segurança', slides: 7 },
  { id: 'patio', titulo: 'Pátio Seguro', desc: 'Regras de acesso à operação', slides: 6 },
  { id: 'pnr', titulo: 'PNR — Paguei e Não Recebi', desc: 'Como evitar descontos', slides: 9 },
  { id: 'extravios', titulo: 'Extravios e BPP', desc: 'Potencial extravio de pacotes', slides: 8 },
];

export function Treinamentos() {
  const { ehMotorista } = useAuth();
  return ehMotorista ? <TreinamentosDoMotorista /> : <TreinamentosDoEscritorio />;
}

// ── Motorista ──────────────────────────────────────────────────────────────

function TreinamentosDoMotorista() {
  const { usuario } = useAuth();
  const toast = useToast();

  const secao = useRef<HTMLElement>(null);
  const grid = useRef<HTMLDivElement>(null);
  useParalaxeDecorativa(secao);
  useAnimacaoModulos(grid);

  const [progresso, setProgresso] = useState<MeuProgresso | null>(null);
  const [ficha, setFicha] = useState<Motorista | null>(null);
  const [slides, setSlides] = useState<{ imagens: string[]; titulo: string } | null>(null);
  const [ampliada, setAmpliada] = useState<string | null>(null);
  // O material em PDF que o escritório subiu, por aba e por módulo. Numa
  // chamada só: seis chaves dariam seis requisições para desenhar a tela.
  const [materiais, setMateriais] = useState<Record<string, Material[]>>({});
  const [materialAberto, setMaterialAberto] = useState<Material | null>(null);

  const [foto, setFoto] = useState<string | null>(null);
  const [erroEnvio, setErroEnvio] = useState('');
  const [enviando, setEnviando] = useState(false);

  const carregar = useCallback(async () => {
    if (!usuario) return;
    // As duas chamadas são independentes; falhar numa não pode esconder a
    // outra — o original tratava assim, para o grid de módulos aparecer mesmo
    // se o progresso não viesse.
    const [p, m] = await Promise.allSettled([
      cartoesApi.meuProgresso(),
      motoristasApi.obter(usuario.id),
    ]);
    if (p.status === 'fulfilled') setProgresso(p.value);
    if (m.status === 'fulfilled') setFicha(m.value);
  }, [usuario]);

  useEffect(() => {
    void carregar();
  }, [carregar]);

  useEffect(() => {
    let vivo = true;
    materiaisApi
      .listarTudo()
      .then((r) => vivo && setMateriais(r))
      // Material é apoio: se falhar, a tela segue com os módulos do sistema,
      // que é exatamente o que ela mostrava antes de o PDF existir.
      .catch(() => {});
    return () => {
      vivo = false;
    };
  }, []);

  const vistos = progresso?.modulos_vistos ?? [];
  const pct = Math.round((vistos.length / MODULOS.length) * 100);

  function abrirModulo(m: (typeof MODULOS)[number]) {
    const imagens = Array.from({ length: m.slides }, (_, i) => `/img/slides/${m.id}-${i + 1}.jpg`);
    setSlides({ imagens, titulo: m.titulo });
    // Abrir o módulo já conta como visto, como no original.
    cartoesApi
      .marcarModuloVisto(m.id)
      .then(() => carregar())
      .catch(() => {});
  }

  async function enviarComprovante() {
    if (!usuario) return;
    setErroEnvio('');
    if (!foto) {
      setErroEnvio('Envie a foto do comprovante.');
      return;
    }
    setEnviando(true);
    try {
      await cartoesApi.enviarFotoTreinoLogistic(usuario.id, foto);
      setFoto(null);
      toast('ok', 'Comprovante enviado!');
      void carregar();
    } catch (e) {
      setErroEnvio(e instanceof Error ? e.message : 'Não consegui enviar.');
    } finally {
      setEnviando(false);
    }
  }

  const situacao = progresso?.comprovante?.treino_logistic_status ?? 'nao_enviado';
  const enviadoEm = ficha?.foto_treinamento_enviada_em ?? progresso?.comprovante?.foto_treinamento_enviada_em;
  // Reprovado volta ao formulário de envio, com o motivo à vista — senão o
  // motorista fica olhando "enviado" sem saber que precisa mandar de novo.
  const reprovado = situacao === 'reprovado';
  const jaEnviou = !!enviadoEm && !reprovado;
  const urlComprovante = urlSegura(ficha?.foto_treinamento_logistic);

  /**
   * Todo o material de treinamento numa lista só: o da aba, sem etiqueta, e
   * o de cada módulo, etiquetado com o nome do módulo. Junto e não separado
   * em seis blocos porque quem procura uma cartilha procura "o PDF", não a
   * gaveta em que ele foi guardado.
   */
  const materiaisDoTreino: Array<{ m: Material; modulo: string | null }> = [
    ...(materiais.treinamentos ?? []).map((m) => ({ m, modulo: null })),
    ...MODULOS.flatMap((mod) =>
      (materiais[`treinamentos_${mod.id}`] ?? []).map((m) => ({ m, modulo: mod.titulo }))
    ),
  ];

  return (
    <section className="sec ativa secao-decorada" ref={secao}>
      <div className="decor-blob decor-blob-a" />
      <div className="decor-blob decor-blob-b" />

      <h2 className="titulo">
        <Icone nome="graduation-cap" /> Treinamentos
      </h2>

      {/* Progresso */}
      <div className="treino-progresso-barra">
        <div className="treino-progresso-topo">
          <div>
            <div className="negrito texto-14">
              {pct === 100 ? 'Treinamento completo!' : 'Seu progresso'}
            </div>
            <div className="texto-menor cor-secundaria">
              {vistos.length} de {MODULOS.length} módulos vistos
            </div>
          </div>
          <div className="treino-progresso-pct">{pct}%</div>
        </div>
        <div className="treino-progresso-trilha">
          <div className="treino-progresso-preenchido" style={{ width: `${pct}%` }} />
        </div>
      </div>

      <p className="texto-secundario texto-abaixo-curto">
        Escolha um módulo para ver o passo a passo completo, direto do material oficial.
      </p>

      {/* Comprovante do app externo. O destaque vermelho é do original: é a
          pendência que mais trava a liberação do motorista. */}
      <div className="bloco bloco-alerta">
        <div className="linha-alerta">
          <Icone nome="alert-triangle" tamanho={22} />
          <div className="linha-alerta-corpo">
            <div className="negrito texto-14 margem-baixo-curta">
              Envie o comprovante do treinamento do App Logistic
            </div>

        {jaEnviou ? (
          <div className="linha-comprovante-status">
            <Icone nome={situacao === 'aprovado' ? 'check' : 'clock'} tamanho={18} />
            <div className="texto-modal-nota sem-margem">
              {situacao === 'aprovado'
                ? 'Comprovante aprovado'
                : 'Comprovante enviado — aguardando validação'}
              <br />
              <span className="cor-secundaria">Enviado em {fDataHora(enviadoEm)}</span>
            </div>
            {urlComprovante && (
              <img
                src={urlComprovante}
                alt="Comprovante enviado"
                className="miniatura-comprovante"
                onClick={() => setAmpliada(urlComprovante)}
              />
            )}
          </div>
        ) : (
          <>
            {reprovado && progresso?.comprovante?.treino_logistic_obs && (
              <div className="alerta erro margem-baixo">
                <Icone nome="x" tamanho={15} /> <strong>Comprovante reprovado.</strong>
                <br />
                {progresso.comprovante.treino_logistic_obs}
                <br />
                <span className="texto-menor">Corrija e envie novamente.</span>
              </div>
            )}

            <CaixaUpload
              id="treino-logistic-input"
              rotulo="Clique ou arraste a foto do comprovante"
              nomeDoTipo="Comprovante"
              aoReceber={(a) => setFoto(a?.dados ?? null)}
              aoErrar={(m) => toast('erro', m)}
              limites={LIMITES_COMPROVANTE}
            />

            <button
              type="button"
              className="btn sm btn-alerta margem-topo"
              onClick={() => void enviarComprovante()}
              disabled={!foto || enviando}
            >
              {enviando ? 'Enviando…' : 'Enviar comprovante'}
            </button>

            {erroEnvio && <div className="alerta erro margem-topo">{erroEnvio}</div>}
          </>
        )}
          </div>
        </div>
      </div>

      {/* O mesmo material dos módulos, passando sozinho — é o que dá vontade
          de abrir o primeiro. */}
      <SlideStory
        id="story-treinamentos"
        modo="slide"
        cenas={MODULOS.map((m, i) => ({
          imagem: `/img/slides/${m.id}-2.jpg`,
          numero: `Módulo ${i + 1} de ${MODULOS.length}`,
          titulo: m.titulo,
          texto: m.desc,
        }))}
      />

      {/* Módulos */}
      <div className="grid-modulos" ref={grid}>
        {MODULOS.map((m, i) => (
          <div
            className={`modulo-card${vistos.includes(m.id) ? ' visto' : ''}`}
            key={m.id}
            role="button"
            tabIndex={0}
            aria-label={`${m.titulo}. ${vistos.includes(m.id) ? 'Já visto.' : 'Ainda não visto.'} ${m.slides} slides.`}
            onClick={() => abrirModulo(m)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                abrirModulo(m);
              }
            }}
          >
            {vistos.includes(m.id) && (
              <div className="modulo-card-check">
                <Icone nome="check" tamanho={14} />
              </div>
            )}
            <img src={`/img/slides/${m.id}-2.jpg`} alt={m.titulo} loading="lazy" />
            <div className="modulo-card-num">{i + 1}</div>
            <div className="modulo-card-overlay">
              <div className="modulo-card-titulo">{m.titulo}</div>
              <div className="modulo-card-sub">
                <Icone nome="presentation" tamanho={13} /> {m.slides} slides · {m.desc}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Os slides e as cartilhas que o escritório sobe pela própria tela.
          Aba sem material não desenha nada: os módulos acima continuam sendo
          o treinamento, e este bloco entra quando há o que baixar. */}
      {materiaisDoTreino.length > 0 && (
        <>
          <hr className="sep" />
          <div className="bloco">
            <div className="bloco-titulo">
              <Icone nome="file-text" /> Material em PDF
            </div>
            <p className="texto-secundario texto-menor margem-baixo-media">
              O mesmo conteúdo dos módulos, para ler fora do sistema ou imprimir.
            </p>
            <div className="materiais-lista">
              {materiaisDoTreino.map(({ m, modulo }) => (
                <LinhaMaterial
                  key={m.id}
                  m={m}
                  etiqueta={modulo ?? undefined}
                  aoAbrir={() => setMaterialAberto(m)}
                />
              ))}
            </div>
          </div>
        </>
      )}

      <hr className="sep" />
      <div className="bloco-titulo">Resumo em texto</div>
      <div className="bloco">
        <ConteudoTimeline chave="treinamentos" vazio="Nenhum treinamento publicado ainda." />
      </div>

      <VisorMaterial material={materialAberto} aoFechar={() => setMaterialAberto(null)} />

      <VisualizadorSlides
        aberto={slides !== null}
        imagens={slides?.imagens ?? []}
        titulo={slides?.titulo ?? ''}
        aoFechar={() => setSlides(null)}
      />

      <Lightbox src={ampliada} aoFechar={() => setAmpliada(null)} />
    </section>
  );
}

// ── Escritório ─────────────────────────────────────────────────────────────

function TreinamentosDoEscritorio() {
  const toast = useToast();

  // O escritório acompanha o progresso; com um clique no canto, a mesma tela
  // passa a editar o material que o motorista lê. Antes, alterar esse texto
  // só era possível por dentro de Operações, no fim da página — longe de
  // quem cuida de treinamento.
  const [modoEdicao, setModoEdicao] = useState(false);
  const [lista, setLista] = useState<ProgressoTreinamento[] | null>(null);
  const [erro, setErro] = useState('');
  const [busca, setBusca] = useState('');
  const buscaAtrasada = useDebounce(busca, 300);

  const carregar = useCallback(async () => {
    setLista(null);
    setErro('');
    try {
      setLista(await cartoesApi.progressoTodos());
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não consegui carregar o progresso.');
      setLista([]);
    }
  }, []);

  useEffect(() => {
    void carregar();
  }, [carregar]);

  // Busca sem acento e aceitando CPF/telefone com ou sem pontuação.
  const visiveis = useMemo(() => {
    if (!lista) return null;
    const termo = normalizar(buscaAtrasada);
    return termo ? lista.filter((m) => casaBusca(m, termo)) : lista;
  }, [lista, buscaAtrasada]);

  async function avaliar(id: string, status: 'aprovado' | 'reprovado' | 'em_analise', motivo?: string) {
    try {
      const r = await cartoesApi.avaliarTreinoLogistic(id, status, motivo);
      toast('ok', r.mensagem);
      void carregar();
    } catch (e) {
      toast('erro', e instanceof Error ? e.message : 'Não consegui avaliar.');
    }
  }

  return (
    <section className="sec ativa">
      <div className="sec-header">
        <h2 className="titulo">
          <Icone nome="graduation-cap" /> Treinamentos
        </h2>
        <BotaoModoEdicao
          ativo={modoEdicao}
          aoAlternar={setModoEdicao}
          recurso="treinamentos"
          oQue="o material de treinamento"
        />
      </div>

      {modoEdicao ? (
        <>
          <p className="texto-secundario margem-baixo-media">
            Este é o material que o motorista lê na tela de Treinamentos, abaixo dos módulos.
            Salvou, ele já vê.
          </p>
          <EditorConteudo
            chave="treinamentos"
            ondeAparece="Aparece em Treinamentos, no bloco “Resumo em texto”."
          />

          <hr className="sep" />
          <MaterialDoTreinamento />
        </>
      ) : (
      <>
      <div className="filtros">
        <input
          type="text"
          id="busca-treino-admin"
          className="busca"
          placeholder="Buscar por nome ou CPF…"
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
          <Vazio icone={buscaAtrasada ? 'search' : 'graduation-cap'}>
            {buscaAtrasada
              ? 'Nenhum motorista com esse nome ou CPF.'
              : 'Nenhum motorista cadastrado ainda.'}
          </Vazio>
        ) : (
          visiveis.map((m) => {
            const total = m.total_modulos || MODULOS.length;
            const pct = Math.min(100, Math.round((m.modulos_vistos / total) * 100));
            return (
              <div className={`card ${m.completo ? 'aprovado' : ''}`} key={m.id}>
                <div className="card-h">
                  <div>
                    <div className="card-nome"><Icone nome="users" tamanho={13} /> {m.nome}</div>
                    <div className="card-sub">
                      CPF {fCpf(m.cpf)}
                      {m.telefone ? ` · ${fTel(m.telefone)}` : ''}
                    </div>
                  </div>
                  <Badge
                    status={m.completo ? 'aprovado' : m.modulos_vistos > 0 ? 'em_analise' : 'pendente'}
                  >
                    {m.completo
                      ? 'Completo'
                      : m.modulos_vistos > 0
                        ? 'Em andamento'
                        : 'Não iniciado'}
                  </Badge>
                </div>

                <div className="card-meta margem-topo-pequena">
                  {m.operacao ? <Tag><Icone nome="workflow" tamanho={12} /> {m.operacao}</Tag> : <Tag cor="lar"><Icone nome="workflow" tamanho={12} /> Sem operação</Tag>}
                  {m.status !== 'aprovado' && <Tag cor="lar">{lStatus(m.status)}</Tag>}
                </div>

                <Comprovante
                  titulo="Comprovante do treinamento no app Logistic"
                  foto={m.foto_treinamento_logistic}
                  enviadoEm={m.foto_treinamento_enviada_em}
                  status={m.treino_logistic_status}
                  obs={m.treino_logistic_obs}
                  nome={m.nome}
                  oQue="comprovante do treinamento"
                  aoAvaliar={(st, motivo) => avaliar(m.id, st, motivo)}
                />

                <div className="margem-topo-menor">
                  <div className="linha-progresso-rotulo">
                    <span>
                      {m.modulos_vistos} de {total} módulos
                    </span>
                    <span className="pct-verde">{pct}%</span>
                  </div>
                  <div className="treino-progresso-trilha">
                    <div className="treino-progresso-preenchido" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
      </>
      )}
    </section>
  );
}

/**
 * O material em PDF do treinamento, dentro do modo de alteração.
 *
 * Uma aba por lugar onde o PDF pode entrar: a geral, que aparece na tela de
 * Treinamentos, e uma por módulo — é ali que estão "os slides", que até aqui
 * eram imagens versionadas no repositório e só mudavam com um deploy.
 *
 * O `key` no gerenciador é o mesmo cuidado do editor de texto: sem ele, a
 * lista de um módulo ficaria na tela enquanto a do outro carrega, e o arquivo
 * escolhido seria publicado na aba errada.
 */
function MaterialDoTreinamento() {
  const [chave, setChave] = useState<string>('treinamentos');

  const abas = [
    { valor: 'treinamentos', rotulo: 'Geral' },
    ...MODULOS.map((m) => ({ valor: `treinamentos_${m.id}`, rotulo: m.titulo })),
  ];

  const onde =
    chave === 'treinamentos'
      ? 'Aparece em Treinamentos, no bloco “Material em PDF”.'
      : `Aparece em Treinamentos, no bloco “Material em PDF”, marcado como ${
          MODULOS.find((m) => `treinamentos_${m.id}` === chave)?.titulo ?? ''
        }.`;

  return (
    <>
      <h3 className="titulo titulo-menor">Material em PDF</h3>
      <p className="texto-secundario margem-baixo-menor">
        Os slides de cada módulo em PDF, para o motorista baixar. Escolha o módulo e suba o
        arquivo — nada precisa ser publicado no sistema.
      </p>
      <Tabs abas={abas} valor={chave} aoTrocar={setChave} />
      <GerenciadorMateriais key={chave} chave={chave as ChaveMaterial} ondeAparece={onde} />
    </>
  );
}
