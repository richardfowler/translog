/**
 * As políticas de valores, uma por operação.
 *
 * Last e First pagam de formas diferentes, e dentro do Last cada região tem a
 * própria tabela. O motorista abre a tela e já cai na política DELE; as outras
 * ficam à mão para quem precisa consultar.
 *
 * Os valores do Last NÃO estão aqui: vêm da operação cadastrada, que é a mesma
 * fonte que o financeiro usa. Copiar número de tabela para dentro do código é
 * como uma tabela fica desatualizada.
 */

export interface Politica {
  nome: string;
  sub: string;
  tipo: 'last' | 'first';
  /** Nomes das operações cadastradas que caem nesta política. */
  cds?: string[];
  pdf?: string;
  /** Só a política do interior de SP traz o guia de EPIs. */
  epis?: boolean;
}

export const POLITICAS: Record<string, Politica> = {
  'last-sp': {
    nome: 'Last · Interior de São Paulo',
    sub: 'SSP22 São Carlos · SSP26 Franca · SSP55 Ribeirão Preto · SSP4 Cravinhos',
    tipo: 'last',
    cds: ['Last - São Carlos', 'Last - Franca', 'Last - Ribeirão Preto', 'Last - Cravinhos'],
    pdf: '/docs/politica-valores-last-sp.pdf',
    epis: true,
  },
  'last-contagem': {
    nome: 'Last · Contagem',
    sub: 'SMG1 — Contagem/MG',
    tipo: 'last',
    cds: ['Last - Contagem'],
    pdf: '/docs/politica-valores-last-contagem.pdf',
  },
  'last-parana': {
    nome: 'Last · Paraná',
    sub: 'SPR8 Campina Grande do Sul · SPR1 Curitiba · SPR3 Cascavel',
    tipo: 'last',
    cds: ['Last - Curitiba', 'Last - Campina Grande do Sul', 'Last - Cascavel'],
    pdf: '/docs/politica-valores-last-parana.pdf',
  },
  'last-sc': {
    nome: 'Last · Santa Catarina',
    sub: 'SSC1 Joinville · SSC3 Gaspar · SSC8 Itajaí · SSC9 Governador Celso Ramos',
    tipo: 'last',
    cds: ['Last - Joinville', 'Last - Gaspar', 'Last - Itajaí', 'Last - Governador Celso Ramos'],
    pdf: '/docs/politica-valores-last-santa-catarina.pdf',
  },
  'last-outros': {
    nome: 'Last · Demais CDs',
    sub: 'Brasília · Flores da Cunha — mesmas regras, valores do próprio CD',
    tipo: 'last',
    cds: ['Last - Brasília', 'Last - Flores da Cunha'],
  },
  first: {
    nome: 'First · Coletas',
    sub: 'Pagamento por faixa de KM rodado — todas as regiões',
    tipo: 'first',
    pdf: '/docs/politica-valores-first.pdf',
  },
};

/** Descobre a política do motorista a partir do CD/operação dele. */
export function politicaDaOperacao(
  nomeOperacao: string | null | undefined,
  tipo: string | null | undefined
): string | null {
  if (tipo === 'first' || /^First/i.test(nomeOperacao || '')) return 'first';
  if (!nomeOperacao) return null;
  for (const [chave, p] of Object.entries(POLITICAS)) {
    if (p.cds?.includes(nomeOperacao)) return chave;
  }
  return 'last-outros';
}
