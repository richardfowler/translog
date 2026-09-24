import { useEffect, useRef, useState } from 'react';

import { MateriaisPublicados } from '@/components/MateriaisPublicados';
import { Icone, type NomeIcone } from '@/components/layout/Icone';
import { ConteudoTimeline } from '@/components/ConteudoTimeline';
import { Contador } from '@/components/ui/Contador';
import { Lightbox, type FotoGaleria } from '@/components/ui/Lightbox';
import { SlideStory, type CenaSlide } from '@/components/ui/SlideStory';
import { useAnimacoesSobreEmpresa, useParalaxeDecorativa } from '@/hooks/useAnimacaoScroll';
import type { SobreEmpresa as Dados } from '@/utils/sobreEmpresa';
import { aquecerSobreEmpresa, buscarSobreEmpresa, textoGuardado } from './sobreEmpresaCache';

/**
 * Sobre a Empresa.
 *
 * O texto vem da mesma tabela `config` das outras telas de conteúdo, mas aqui
 * ele tem estrutura própria (história, propósito, missão, visão, #SOUIN e
 * valores) e por isso ganha um layout próprio. Se alguém editar o texto fora
 * dessa estrutura, a tela cai no layout de timeline genérico em vez de quebrar
 * — é o mesmo desvio do app.js.
 *
 * O prêmio, os selos e a galeria são conteúdo fixo, escrito na página.
 */

const GALERIA = [
  { src: 'frota-mercedes', alt: 'Frota Mercedes-Benz imediato nexway' },
  { src: 'caminhao-estrada', alt: 'Caminhão imediato transportes na estrada' },
  { src: 'frota-imediato-transportes', alt: 'Frota imediato transportes' },
  { src: 'centro-distribuicao', alt: 'Centro de distribuição' },
  { src: 'equipe-uberlandia', alt: 'Equipe em Uberlândia' },
];

const FOTOS_PREMIO = [
  {
    src: '/img/empresa/meli-awards-2025-premiacao.jpg',
    alt: 'Rubens Mugnani e Marcel Ferreira recebem o prêmio no MELI Awards',
  },
  {
    src: '/img/empresa/meli-awards-2025-palco.jpg',
    alt: 'Equipe da Transportes Imediato no palco do MELI Awards',
  },
  {
    src: '/img/empresa/meli-awards-2025-trofeu.jpg',
    alt: 'Troféu MELI Awards — Transportes Imediato, First Mile',
  },
];

const ICONES_VALORES: NomeIcone[] = [
  'heart-pulse', 'users', 'sparkles', 'trending-up', 'scale',
  'feather', 'lightbulb', 'shield-check', 'leaf',
];

/**
 * As oito fotos da página numa lista só — as três do prêmio e as cinco da
 * galeria. É ela que o Lightbox recebe: clicando em qualquer uma, dá para
 * percorrer todas com as setas em vez de fechar e abrir oito vezes.
 */
const TODAS_AS_FOTOS: FotoGaleria[] = [
  ...FOTOS_PREMIO,
  ...GALERIA.map((f) => ({ src: `/img/empresa/${f.src}.jpg`, alt: f.alt })),
];

export function SobreEmpresa() {
  const secao = useRef<HTMLElement>(null);
  // Segunda visita: o texto já está na memória e a tela abre na hora.
  const [dados, setDados] = useState<Dados | null | undefined>(textoGuardado);
  const [erro, setErro] = useState('');
  const [ampliada, setAmpliada] = useState<string | null>(null);

  useEffect(() => {
    let vivo = true;
    // Se ninguém aqueceu ainda (escritório abrindo a tela), as fotos começam
    // a baixar agora, junto com o texto — e não depois dele.
    aquecerSobreEmpresa();
    buscarSobreEmpresa()
      .then((d) => {
        if (vivo) setDados(d);
      })
      .catch((e: unknown) => {
        if (vivo) setErro(e instanceof Error ? e.message : 'Não consegui carregar.');
      });
    return () => {
      vivo = false;
    };
  }, []);

  useParalaxeDecorativa(secao);
  useAnimacoesSobreEmpresa(secao, dados);

  // A sequência começa em "Quem somos" e segue pelos marcos da história.
  const cenas: CenaSlide[] = dados
    ? [
        {
          imagem: '/img/empresa/frota-eletrica-ambev.jpg',
          numero: 'Quem somos',
          titulo: 'imediato nexway',
          texto: dados.introHistoria,
        },
        ...dados.marcos.map((m, i) => ({
          imagem: `/img/empresa/${GALERIA[i % GALERIA.length].src}.jpg`,
          numero: m.data || undefined,
          titulo: m.titulo,
          texto: m.corpo,
        })),
      ]
    : [];

  return (
    <section className="sec ativa secao-decorada" ref={secao}>
      <div className="decor-blob decor-blob-a" />
      <div className="decor-blob decor-blob-b" />

      <h2 className="titulo">
        <Icone nome="building-2" /> Sobre a Empresa
      </h2>

      {cenas.length > 0 && <SlideStory cenas={cenas} id="story-empresa" />}

      <Selos />
      <PremioMeli aoAmpliar={setAmpliada} />
      <Galeria aoAmpliar={setAmpliada} />

      {erro ? (
        <div className="alerta erro">{erro}</div>
      ) : dados === undefined ? (
        <p className="texto-secundario">Carregando…</p>
      ) : dados === null ? (
        // Estrutura não reconhecida (texto editado livremente) ou nada
        // publicado: o layout genérico dá conta dos dois casos.
        <ConteudoTimeline chave="sobre_empresa" vazio="Nenhum conteúdo publicado ainda." />
      ) : (
        <Identidade dados={dados} />
      )}

      <MateriaisPublicados chave="sobre_empresa" titulo="Apresentação em PDF" />

      <Lightbox src={ampliada} galeria={TODAS_AS_FOTOS} aoFechar={() => setAmpliada(null)} />
    </section>
  );
}

/**
 * Os quatro números que resumem a empresa. Conteúdo fixo, como o prêmio e a
 * galeria — está escrito aqui, não vem da API.
 *
 * Passaram a contar de zero ao entrarem na tela: são o primeiro bloco depois
 * do carrossel e antes valiam tanto quanto uma legenda.
 */
function Selos() {
  return (
    <div className="empresa-selos">
      <div className="empresa-selo">
        <img src="/img/empresa/selo-46-anos.jpg" alt="46 anos" />
        <div className="empresa-selo-num">
          <Contador alvo={46} />
        </div>
        <div className="empresa-selo-txt">Anos de história</div>
      </div>
      <div className="empresa-selo">
        <img
          src="/img/empresa/selo-lugar-incrivel-2025.jpg"
          alt="Selo Lugar Incrível para Trabalhar 2025"
        />
        <div className="empresa-selo-num">
          <Contador alvo={3} prefixo="TOP " />
        </div>
        <div className="empresa-selo-txt">Lugar incrível pra trabalhar · 2025</div>
      </div>
      <div className="empresa-selo">
        <div className="valor-card-ic selo-ic">
          <Icone nome="map-pin" tamanho={26} />
        </div>
        <div className="empresa-selo-num">
          <Contador alvo={14} />
        </div>
        <div className="empresa-selo-txt">Regiões atendidas · Last</div>
      </div>
      <div className="empresa-selo">
        <div className="valor-card-ic selo-ic">
          <Icone nome="truck" tamanho={26} />
        </div>
        <div className="empresa-selo-num">
          <Contador alvo={2} />
        </div>
        <div className="empresa-selo-txt">Operações · Last e First</div>
      </div>
    </div>
  );
}

function PremioMeli({ aoAmpliar }: { aoAmpliar: (src: string) => void }) {
  return (
    <div className="premio-bloco">
      <div className="premio-selo">
        <Icone nome="trophy" tamanho={14} /> Melhores do Ano do Mercado Livre
      </div>
      <h3 className="premio-titulo">
        A melhor transportadora <span>First Mile</span> do Brasil
      </h3>

      <div className="premio-galeria">
        {FOTOS_PREMIO.map((f) => (
          <div
            key={f.src}
            className="premio-foto"
            role="button"
            tabIndex={0}
            onClick={() => aoAmpliar(f.src)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                aoAmpliar(f.src);
              }
            }}
          >
            <img src={f.src} alt={f.alt} loading="lazy" />
          </div>
        ))}
      </div>

      <div className="premio-texto">
        <p>
          Na quarta-feira, 29 de janeiro, a <strong>Imediato Nexway</strong>, representada por{' '}
          <strong>Rubens Mugnani</strong>, Diretor de Operações e <strong>Marcel Ferreira</strong>,
          Gerente Regional de Operações, participou da premiação{' '}
          <strong>Melhores do Ano do Mercado Livre</strong> e foi reconhecida na categoria{' '}
          <strong>First Mile</strong> como a melhor transportadora do Mercado Livre do Brasil. A
          categoria First Mile representa a primeira linha de atendimento do Mercado Livre em nível
          nacional.
        </p>
        <p>
          A cerimônia ocorreu na <strong>Meli Cidade</strong>, sede administrativa do Mercado Livre
          no Brasil, localizada em Osasco, São Paulo.
        </p>

        <blockquote className="premio-citacao">
          “Começamos nossa operação em 2021 com 16 caminhões e hoje temos um fluxo diário de mais de
          600 veículos e 11.200 viagens por mês. Este realmente é um grande momento para a Imediato
          Nexway”
          <cite>Rubens Mugnani · Diretor de Novos Negócios</cite>
        </blockquote>
        <p className="premio-legenda">
          comemorou emocionado ao receber a premiação, a primeira em 2025.
        </p>

        <p>
          A área de atuação abrange todo o interior de São Paulo, desde Campinas até Franca, São
          José do Rio Preto até Presidente Prudente, também região de Guarulhos, Londrina, no
          Paraná, Goiânia e Rio de Janeiro, além da região de Belo Horizonte, Uberlândia e Extrema.
        </p>

        <blockquote className="premio-citacao">
          “Estamos muito felizes. A primeira colocação nada mais é do que todo o nosso foco em nível
          de serviço e nossa dedicação em sermos melhores para os nossos clientes. Gerar valor,
          somar e estar sempre inovando. Queremos agradecer também o nosso time por esse prêmio”
          <cite>Beto Zampini · CEO da Imediato Nexway</cite>
        </blockquote>

        <p>
          Essa premiação também é reflexo do nosso propósito de <strong>Servir com Paixão</strong>,
          mantendo a conexão com a nossa gente e proporcionando a melhor experiência para os
          clientes.
        </p>
      </div>
    </div>
  );
}

function Galeria({ aoAmpliar }: { aoAmpliar: (src: string) => void }) {
  return (
    <div className="empresa-galeria" id="empresa-galeria">
      {GALERIA.map((f) => {
        const src = `/img/empresa/${f.src}.jpg`;
        return (
          <div
            key={f.src}
            className="empresa-galeria-item"
            role="button"
            tabIndex={0}
            onClick={() => aoAmpliar(src)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                aoAmpliar(src);
              }
            }}
          >
            <img src={src} alt={f.alt} loading="lazy" />
          </div>
        );
      })}
    </div>
  );
}

function Identidade({ dados }: { dados: Dados }) {
  const destaques: Array<{ icone: NomeIcone; titulo: string; txt: string }> = [
    { icone: 'compass', titulo: 'Propósito', txt: dados.proposito },
    { icone: 'target', titulo: 'Missão', txt: dados.missao },
    { icone: 'telescope', titulo: 'Visão', txt: dados.visao },
  ];

  return (
    <>
      <div className="grid-destaque">
        {destaques.map((d) => (
          <div key={d.titulo} className="card-destaque">
            <div className="card-destaque-ic">
              <Icone nome={d.icone} />
            </div>
            <div className="card-destaque-titulo">{d.titulo}</div>
            <div className="card-destaque-txt">{d.txt}</div>
          </div>
        ))}
      </div>

      <div className="bloco-titulo margem-topo-minima">#SOUIN — Nossa Identidade</div>
      <div className="quote-block">{dados.souin}</div>

      <div className="bloco-titulo">Nossos Valores</div>
      <div className="grid-valores">
        {dados.valores.map((v, i) => (
          <div key={v.titulo} className="valor-card">
            <div className="valor-card-ic">
              <Icone nome={ICONES_VALORES[i % ICONES_VALORES.length]} />
            </div>
            <div>
              <div className="valor-card-titulo">{v.titulo}</div>
              <div className="valor-card-txt">{v.txt}</div>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}
