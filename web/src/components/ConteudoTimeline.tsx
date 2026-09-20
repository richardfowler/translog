import { useEffect, useRef, useState } from 'react';

import { useAnimacaoEntrada } from '@/hooks/useAnimacaoScroll';
import * as operacoesApi from '@/services/operacoes';
import type { ChaveConteudo } from '@/services/operacoes';
import { analisarConteudo, type BlocoTexto, type ConteudoTimeline as Conteudo } from '@/utils/conteudoTimeline';

/**
 * O conteúdo que o escritório edita, desenhado como uma linha do tempo.
 *
 * O texto vem da tabela `config` em texto puro e é interpretado por
 * `analisarConteudo`. Quando o texto não cabe na convenção, o original caía
 * para um bloco de texto corrido preservando as quebras — isso continua aqui.
 */
export function ConteudoTimeline({
  chave,
  vazio,
}: {
  chave: ChaveConteudo;
  /** O que dizer quando ainda não publicaram nada. */
  vazio: string;
}) {
  const container = useRef<HTMLDivElement>(null);
  const [estado, setEstado] = useState<
    { tipo: 'carregando' } | { tipo: 'erro'; erro: string } | { tipo: 'texto'; valor: string } | { tipo: 'ok'; dados: Conteudo }
  >({ tipo: 'carregando' });

  useEffect(() => {
    let vivo = true;
    setEstado({ tipo: 'carregando' });
    operacoesApi
      .conteudo(chave)
      .then(({ valor }) => {
        if (!vivo) return;
        if (!valor || !valor.trim()) {
          setEstado({ tipo: 'texto', valor: '' });
          return;
        }
        const dados = analisarConteudo(valor);
        setEstado(dados ? { tipo: 'ok', dados } : { tipo: 'texto', valor });
      })
      .catch((e: unknown) => {
        if (vivo) setEstado({ tipo: 'erro', erro: e instanceof Error ? e.message : 'Não consegui carregar.' });
      });
    return () => {
      vivo = false;
    };
  }, [chave]);

  useAnimacaoEntrada(container, '.timeline-item', estado);

  return (
    <div ref={container}>
      {estado.tipo === 'carregando' ? (
        <p className="texto-secundario">Carregando…</p>
      ) : estado.tipo === 'erro' ? (
        <div className="alerta erro">{estado.erro}</div>
      ) : estado.tipo === 'texto' ? (
        estado.valor ? (
          <div className="conteudo-corrido">{estado.valor}</div>
        ) : (
          <p className="texto-secundario">{vazio}</p>
        )
      ) : (
        <DesenhoConteudo dados={estado.dados} />
      )}
    </div>
  );
}

/**
 * O desenho, separado da busca.
 *
 * Existe porque duas telas precisam do MESMO resultado a partir de origens
 * diferentes: esta, que busca o texto salvo, e o editor, que precisa mostrar
 * como vai ficar enquanto a pessoa ainda está digitando — antes de existir
 * qualquer coisa salva para buscar.
 */
export function DesenhoConteudo({ dados }: { dados: Conteudo }) {
  return (
    <>
      {dados.intro && <p className="conteudo-intro">{dados.intro}</p>}
      <div className="timeline">
        {dados.itens.map((item, i) => (
          <div key={`${i}-${item.titulo}`} className="timeline-item marco">
            <div className="timeline-dot">{i + 1}</div>
            <div className="timeline-card">
              <div className="timeline-title">{item.titulo}</div>
              <div className="timeline-body">
                {item.corpo.map((b, j) => (
                  <Bloco key={j} bloco={b} />
                ))}
              </div>
            </div>
          </div>
        ))}
      </div>
      {dados.rodape && <p className="conteudo-rodape">{dados.rodape}</p>}
    </>
  );
}

function Bloco({ bloco }: { bloco: BlocoTexto }) {
  if (bloco.tipo === 'p') {
    return (
      <p>
        {bloco.forte && (
          <>
            <strong>{bloco.forte}</strong>
            <br />
          </>
        )}
        {bloco.texto}
      </p>
    );
  }
  return (
    <>
      {bloco.intro && <p>{bloco.introForte ? <strong>{bloco.intro}</strong> : bloco.intro}</p>}
      <ul>
        {bloco.itens.map((item, i) => (
          <li key={i}>{item}</li>
        ))}
      </ul>
    </>
  );
}
