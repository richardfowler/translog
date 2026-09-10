/**
 * O parser do conteúdo editável (Treinamentos, Política de Valores, Sobre a
 * Empresa). O escritório escreve TEXTO PURO num campo e isto o transforma em
 * blocos de timeline — a convenção é a do app.js, sem mudança:
 *
 *   - blocos principais separados por linha dupla em branco (\n\n\n);
 *   - dentro de cada bloco, "Título\n\nCorpo";
 *   - subseções separadas por \n\n;
 *   - itens de lista começam com •, · ou "1. ".
 *
 * O primeiro bloco é o título da página mais a introdução. Se o último bloco
 * tiver uma linha só, ele vira rodapé.
 */

export interface ParagrafoTexto {
  tipo: 'p';
  /** Destaque no começo do parágrafo (o subtítulo curto do caso 3). */
  forte?: string;
  texto: string;
}

export interface ListaTexto {
  tipo: 'ul';
  /** Texto que introduz a lista; `forte` quando é curto o bastante. */
  intro?: string;
  introForte?: boolean;
  itens: string[];
}

export type BlocoTexto = ParagrafoTexto | ListaTexto;

export interface ItemTimeline {
  titulo: string;
  corpo: BlocoTexto[];
}

export interface ConteudoTimeline {
  tituloPagina: string;
  intro: string;
  itens: ItemTimeline[];
  rodape: string | null;
}

const ehMarcador = (l: string) => /^([•·]|\d+\.)\s/.test(l);
const semMarcador = (l: string) => l.replace(/^([•·]|\d+\.)\s*/, '');

/** Um grupo de linhas vira parágrafo ou lista, nos mesmos quatro casos. */
export function analisarCorpo(corpoTexto: string): BlocoTexto[] {
  return corpoTexto
    .split(/\n\n+/)
    .map((g) => g.trim())
    .filter(Boolean)
    .map((grupo): BlocoTexto => {
      const linhas = grupo.split('\n').map((l) => l.trim()).filter(Boolean);

      // Caso 1: todas as linhas são itens de lista.
      if (linhas.every(ehMarcador)) {
        return { tipo: 'ul', itens: linhas.map(semMarcador) };
      }
      // Caso 2: texto introdutório seguido só de itens de lista.
      if (linhas.length > 1 && !ehMarcador(linhas[0]) && linhas.slice(1).every(ehMarcador)) {
        return {
          tipo: 'ul',
          intro: linhas[0],
          introForte: linhas[0].length < 60,
          itens: linhas.slice(1).map(semMarcador),
        };
      }
      // Caso 3: subtítulo curto + parágrafo corrido.
      if (linhas.length > 1 && linhas[0].length < 60 && !/[.!?]$/.test(linhas[0])) {
        return { tipo: 'p', forte: linhas[0], texto: linhas.slice(1).join(' ') };
      }
      // Caso 4: parágrafo simples.
      return { tipo: 'p', texto: linhas.join(' ') };
    });
}

export function analisarConteudo(texto: string): ConteudoTimeline | null {
  const blocos = texto.split(/\n\n\n+/).map((b) => b.trim()).filter(Boolean);
  if (!blocos.length) return null;

  const linhasPrimeiro = blocos[0].split('\n').map((l) => l.trim()).filter(Boolean);
  const tituloPagina = linhasPrimeiro[0];
  const intro = linhasPrimeiro.slice(1).join(' ');

  let itensBrutos = blocos.slice(1);
  let rodape: string | null = null;
  if (itensBrutos.length > 1) {
    const linhasUltimo = itensBrutos[itensBrutos.length - 1]
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);
    if (linhasUltimo.length === 1) {
      rodape = linhasUltimo[0];
      itensBrutos = itensBrutos.slice(0, -1);
    }
  }

  const itens = itensBrutos.map((bloco) => {
    const nl = bloco.indexOf('\n');
    const titulo = (nl === -1 ? bloco : bloco.slice(0, nl)).trim().replace(/^\d+\.\s*/, '');
    const corpo = nl === -1 ? '' : bloco.slice(nl).trim();
    return { titulo, corpo: corpo ? analisarCorpo(corpo) : [] };
  });

  return { tituloPagina, intro, itens, rodape };
}
