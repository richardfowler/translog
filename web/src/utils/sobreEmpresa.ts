/**
 * O texto de "Sobre a Empresa" tem uma estrutura própria, mais rica que a
 * timeline genérica, e por isso ganha um layout próprio:
 *
 *   bloco 0 → título da página
 *   bloco 1 → história (título + introdução)
 *   bloco 2 → os marcos da linha do tempo
 *   bloco 3 → Propósito
 *   bloco 4 → Missão
 *   bloco 5 → Visão
 *   bloco 6 → #SOUIN
 *   bloco 7 → Valores
 *
 * Menos de 8 blocos quer dizer que alguém editou o texto livremente; nesse
 * caso a tela cai no layout de timeline genérico, como no app.js.
 */

export interface MarcoHistoria {
  data: string;
  titulo: string;
  corpo: string;
}

export interface ValorEmpresa {
  titulo: string;
  txt: string;
}

export interface SobreEmpresa {
  introHistoria: string;
  marcos: MarcoHistoria[];
  proposito: string;
  missao: string;
  visao: string;
  souin: string;
  valores: ValorEmpresa[];
}

/** Devolve null quando o texto não segue a estrutura esperada. */
export function analisarSobreEmpresa(valor: string): SobreEmpresa | null {
  const blocos = valor.split(/\n\n\n+/).map((b) => b.trim()).filter(Boolean);
  if (blocos.length < 8) return null;

  const linhaHist = blocos[1].split('\n').filter((l) => l.trim());
  const introHistoria = linhaHist.slice(1).join(' ');

  const marcos = blocos[2]
    .split(/\n\n+/)
    .map((g) => g.trim())
    .filter(Boolean)
    .map((g): MarcoHistoria => {
      const nl = g.indexOf('\n');
      const titulo = (nl === -1 ? g : g.slice(0, nl)).trim();
      const corpo = (nl === -1 ? '' : g.slice(nl)).trim();
      const md = titulo.match(/^(\d{4}(?:\s*[-–—]\s*\d{4})?)\s*[-–—]?\s*(.*)$/);
      return md ? { data: md[1], titulo: md[2] || titulo, corpo } : { data: '', titulo, corpo };
    });

  const extrairCorpo = (bloco: string) => bloco.split('\n').slice(2).join(' ').trim();

  const valores = blocos[7]
    .split('\n')
    .slice(2)
    .filter((l) => l.trim())
    .map((l): ValorEmpresa => {
      const limpo = l.replace(/^•\s*/, '');
      const [titulo, ...resto] = limpo.split(/\s[-–—]\s/);
      return { titulo: titulo.trim(), txt: resto.join(' — ').trim() };
    });

  return {
    introHistoria,
    marcos,
    proposito: extrairCorpo(blocos[3]),
    missao: extrairCorpo(blocos[4]),
    visao: extrairCorpo(blocos[5]),
    souin: extrairCorpo(blocos[6]),
    valores,
  };
}
