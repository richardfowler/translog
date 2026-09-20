import type { Recurso } from '@/types/dominio';

/**
 * O mapa da navegação: um lugar só descreve menu, título da topbar, URL e
 * permissão exigida.
 *
 * No sistema Vanilla essa informação estava espalhada por quatro pontos que
 * precisavam ser mantidos em sincronia na mão:
 *   - o <ul class="menu"> do index.html, com `onclick="ir('x')"` e
 *     `data-recurso="y"` em cada <li>;
 *   - o objeto `titulos` dentro de `ir()`;
 *   - o objeto `loaders` dentro de `ir()`;
 *   - o `RECURSO_DA_SECAO` usado por `podeAbrir()`.
 * Esquecer um deles deixava o menu certo e a tela errada, ou vice-versa. Aqui
 * é uma lista só, e cada tela lê o que precisa dela.
 *
 * As permissões continuam sendo as mesmas de backend/lib/permissoes.js: isto
 * aqui é conveniência de tela. Quem realmente bloqueia é o servidor, que
 * recusa a rota mesmo se alguém digitar o endereço na mão.
 */

export type Publico = 'interno' | 'motorista' | 'ambos';

export interface ItemNavegacao {
  /** URL da tela. Vira `<Route path>` e `<Link to>`. */
  caminho: string;
  /** Rótulo no menu lateral. */
  rotulo: string;
  /** Título mostrado na topbar — o objeto `titulos` do `ir()`. */
  titulo: string;
  /** Nome do ícone no lucide-react, igual ao `data-lucide` do HTML antigo. */
  icone: string;
  /** Quem enxerga o item no menu (as classes .admin-only / .motorista-only). */
  publico: Publico;
  /** Recurso da matriz de permissões. Sem ele, a tela é livre para o público acima. */
  recurso?: Recurso;
  /**
   * Seção equivalente no app Vanilla. Serve para traduzir o campo `secao` que
   * o backend manda nas notificações, que continua usando os nomes antigos.
   */
  secaoLegada: string;
}

export const NAVEGACAO: ItemNavegacao[] = [
  // ── Comum aos dois públicos ──────────────────────────────────────────────
  {
    caminho: '/',
    rotulo: 'Dashboard',
    titulo: 'Dashboard',
    icone: 'layout-grid',
    publico: 'ambos',
    secaoLegada: 'dashboard',
  },

  // ── Escritório ───────────────────────────────────────────────────────────
  {
    caminho: '/motoristas',
    rotulo: 'Motoristas',
    titulo: 'Motoristas',
    icone: 'users',
    publico: 'interno',
    recurso: 'motoristas',
    secaoLegada: 'motoristas',
  },
  {
    caminho: '/veiculos',
    rotulo: 'Veículos',
    titulo: 'Veículos',
    icone: 'truck',
    publico: 'interno',
    recurso: 'veiculos',
    secaoLegada: 'veiculos',
  },
  {
    caminho: '/rotas',
    rotulo: 'Rotas',
    titulo: 'Rotas',
    icone: 'waypoints',
    publico: 'interno',
    recurso: 'rotas',
    secaoLegada: 'rotas',
  },
  {
    caminho: '/prospeccao',
    rotulo: 'Prospecção',
    titulo: 'Prospecção',
    icone: 'telescope',
    publico: 'interno',
    recurso: 'prospeccao',
    secaoLegada: 'prospeccao',
  },
  {
    caminho: '/financeiro',
    rotulo: 'Financeiro',
    titulo: 'Financeiro',
    icone: 'banknote',
    publico: 'interno',
    recurso: 'financeiro',
    secaoLegada: 'financeiro',
  },
  {
    caminho: '/operacoes',
    rotulo: 'Operações',
    titulo: 'Operações',
    icone: 'workflow',
    publico: 'interno',
    recurso: 'operacoes',
    secaoLegada: 'operacoes-admin',
  },
  {
    caminho: '/tabela-valores',
    rotulo: 'Tabela de Valores',
    titulo: 'Tabela de Valores',
    icone: 'table-2',
    publico: 'interno',
    recurso: 'tabela_valores',
    secaoLegada: 'tabela-valores',
  },

  {
    caminho: '/calendario',
    rotulo: 'Calendário',
    titulo: 'Calendário',
    icone: 'calendar-days',
    publico: 'ambos',
    secaoLegada: 'calendario',
  },

  // ── Telas que os dois públicos abrem, cada um com a sua visão ────────────
  // No Vanilla, Ocorrências e Feedbacks já eram a MESMA seção para os dois
  // perfis; Cartões, Treinamentos e Configurações eram seções separadas
  // (s-cartao-mot / s-cartoes-admin, etc). Aqui a URL é uma só e o componente
  // certo é escolhido pelo perfil — o caminho que a pessoa percorre continua
  // igual, e o endereço para de depender de quem está logado.
  {
    caminho: '/ocorrencias',
    rotulo: 'Ocorrências',
    titulo: 'Ocorrências',
    icone: 'alert-triangle',
    publico: 'ambos',
    recurso: 'ocorrencias',
    secaoLegada: 'ocorrencias',
  },
  {
    caminho: '/feedbacks',
    rotulo: 'Feedbacks',
    titulo: 'Feedbacks',
    icone: 'message-square',
    publico: 'ambos',
    recurso: 'feedbacks',
    secaoLegada: 'feedbacks',
  },
  {
    caminho: '/treinamentos',
    rotulo: 'Treinamentos',
    titulo: 'Treinamentos',
    icone: 'graduation-cap',
    publico: 'ambos',
    recurso: 'treinamentos',
    secaoLegada: 'treinamentos',
  },
  {
    caminho: '/cartoes',
    rotulo: 'Cartões',
    titulo: 'Cartões',
    icone: 'credit-card',
    publico: 'ambos',
    recurso: 'cartoes',
    secaoLegada: 'cartoes-admin',
  },
  {
    caminho: '/indicacoes',
    rotulo: 'Indicações',
    titulo: 'Indicações',
    icone: 'gift',
    publico: 'interno',
    recurso: 'indicacoes_ver',
    secaoLegada: 'indicacoes',
  },

  // ── Motorista ────────────────────────────────────────────────────────────
  {
    caminho: '/faturamento',
    rotulo: 'Meu Faturamento',
    titulo: 'Meu Faturamento',
    icone: 'wallet-cards',
    publico: 'motorista',
    secaoLegada: 'faturamento',
  },
  {
    caminho: '/indique-e-ganhe',
    rotulo: 'Indique e Ganhe',
    titulo: 'Indique e Ganhe',
    icone: 'user-plus',
    publico: 'motorista',
    secaoLegada: 'indicacoes-mot',
  },
  {
    caminho: '/minha-operacao',
    rotulo: 'Minha Operação',
    titulo: 'Minha Operação',
    icone: 'share-2',
    publico: 'motorista',
    secaoLegada: 'operacao',
  },
  {
    caminho: '/politica-valores',
    rotulo: 'Política de Valores',
    titulo: 'Política de Valores',
    icone: 'file-text',
    publico: 'motorista',
    secaoLegada: 'politica-valores',
  },
  {
    caminho: '/sobre-empresa',
    rotulo: 'Sobre a Empresa',
    titulo: 'Sobre a Empresa',
    icone: 'building-2',
    publico: 'motorista',
    secaoLegada: 'sobre-empresa',
  },
  {
    caminho: '/duvidas',
    rotulo: 'Dúvidas',
    titulo: 'Dúvidas',
    icone: 'circle-help',
    publico: 'motorista',
    secaoLegada: 'faq',
  },

  // ── Configurações: última do menu para os dois, como no original ─────────
  {
    caminho: '/configuracoes',
    rotulo: 'Configurações',
    titulo: 'Configurações',
    icone: 'settings',
    publico: 'ambos',
    recurso: 'configuracoes',
    secaoLegada: 'config',
  },
];

/** Acha o item pela URL. Usado pela topbar para descobrir o título. */
export const itemPorCaminho = (caminho: string): ItemNavegacao | undefined =>
  NAVEGACAO.find((i) => i.caminho === caminho);

/**
 * Traduz o `secao` que vem nas notificações do backend (nomes do app Vanilla)
 * para a URL correspondente. O backend continua mandando 'faturamento',
 * 'ocorrencias' e afins — o contrato não mudou.
 */
export function caminhoDaSecaoLegada(secao: string): string | null {
  if (!secao) return null;
  // Algumas seções antigas do motorista não têm item próprio no menu do
  // escritório e vice-versa; a busca cobre as duas listas de uma vez.
  const equivalentes: Record<string, string> = {
    'config-mot': '/configuracoes',
    'cartao-mot': '/cartoes',
    'treinamentos-admin': '/treinamentos',
    'cartoes-admin': '/cartoes',
    'operacoes-admin': '/operacoes',
  };
  if (equivalentes[secao]) return equivalentes[secao];
  return NAVEGACAO.find((i) => i.secaoLegada === secao)?.caminho ?? null;
}

/**
 * A ordem do menu, por público.
 *
 * No HTML antigo os itens dos dois perfis ficavam misturados no mesmo <ul>, e
 * cada perfil escondia os do outro — então a ordem que cada um enxergava saía
 * dessa intercalação. As duas listas abaixo reproduzem exatamente o que cada
 * público via, na mesma sequência. Mudar a ordem aqui muda o menu.
 */
const ORDEM_INTERNO = [
  '/', '/motoristas', '/veiculos', '/rotas', '/calendario', '/prospeccao', '/financeiro',
  '/operacoes', '/tabela-valores', '/ocorrencias', '/feedbacks',
  '/treinamentos', '/cartoes', '/indicacoes', '/configuracoes',
];

const ORDEM_MOTORISTA = [
  '/', '/faturamento', '/indique-e-ganhe', '/minha-operacao', '/calendario', '/ocorrencias',
  '/feedbacks', '/cartoes', '/treinamentos', '/politica-valores',
  '/sobre-empresa', '/duvidas', '/configuracoes',
];

/**
 * Itens que este usuário vê no menu, já na ordem certa e já filtrados pela
 * matriz de permissões — o equivalente a `aplicarPermissoesNoMenu()`.
 */
export function menuDoUsuario(
  ehMotorista: boolean,
  pode: (r: Recurso) => boolean
): ItemNavegacao[] {
  const ordem = ehMotorista ? ORDEM_MOTORISTA : ORDEM_INTERNO;
  return ordem
    .map((caminho) => itemPorCaminho(caminho))
    .filter((item): item is ItemNavegacao => {
      if (!item) return false;
      const publicoOk =
        item.publico === 'ambos' || item.publico === (ehMotorista ? 'motorista' : 'interno');
      if (!publicoOk) return false;
      return item.recurso ? pode(item.recurso) : true;
    });
}
