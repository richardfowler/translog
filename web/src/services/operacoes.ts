import { get, patch, post, del } from './http';

/**
 * Operações (Last / First / XD), seus hubs e a tabela de frete.
 * A regra de cálculo do frete vive no servidor (backend/lib/frete.js) — a tela
 * só consulta. Isso é de propósito: frete errado vira pagamento errado.
 */

export interface Operacao {
  id: string;
  nome: string;
  /** 'last' | 'first' — decide por qual conta o motorista é pago. */
  tipo: string;
  local?: string | null;
  escala?: string | null;
  horario_manha?: string | null;
  horario_tarde?: string | null;
  sla_minimo?: string | null;
  regras?: string | null;
  ativo?: boolean;
  valores?: ValorOperacao[];
}

export interface ValorOperacao {
  id: string;
  id_operacao: string;
  perfil_veiculo: string;
  valor_diaria: number;
  valor_fixo_mensal: number | null;
}

export interface HubFirst {
  id: string;
  cod_hub: string;
  cidade_hub: string;
  uf: string;
  /** Quantos motoristas saem desta região. Só vem na visão do escritório. */
  motoristas?: number;
}

/** Uma linha da tabela de frete do First: faixa de KM × perfil de veículo. */
export interface LinhaFrete {
  km_min: number;
  km_max: number;
  perfil: string;
  valor: number;
}

/**
 * A operação como o MOTORISTA a recebe (GET /operacoes/minha).
 *
 * No First o que manda não é a diária da operação e sim o hub: é ele que diz
 * qual tabela de frete vale para este motorista. Por isso a resposta traz a
 * tabela inteira e `valores` vem vazio — no First não existe diária por perfil.
 */
export interface OperacaoDoMotorista extends Operacao {
  hub?: { cod_hub: string; cidade_hub: string; uf: string } | null;
  tabela_frete?: 'geral' | 'mg';
  km_maximo?: number;
  total_hubs?: number;
  perfis?: string[];
  frete?: LinhaFrete[];
  perfil_sugerido?: string | null;
}

export const listar = () => get<Operacao[]>('/operacoes');
export const minha = () => get<OperacaoDoMotorista | null>('/operacoes/minha');
export const atualizar = (id: string, corpo: Record<string, unknown>) =>
  patch<Operacao>(`/operacoes/${id}`, corpo);
export const criarValor = (id: string, corpo: Record<string, unknown>) =>
  post<ValorOperacao>(`/operacoes/${id}/valores`, corpo);
export const atualizarValor = (id: string, corpo: Record<string, unknown>) =>
  patch<ValorOperacao>(`/operacoes/valores/${id}`, corpo);
export const removerValor = (id: string) => del<{ mensagem?: string }>(`/operacoes/valores/${id}`);

export const hubsFirst = () => get<HubFirst[]>('/hubs-first');

/**
 * A tabela de frete inteira, como o servidor a devolve: não é uma lista solta
 * de linhas, e sim `{ tabela, nome, perfis, linhas, km_maximo }`.
 *
 * A ordem de `perfis` vem do banco (`ORDER BY perfil`) e é ela que manda nas
 * colunas — a tela não reordena por conta própria, senão a planilha que o
 * financeiro confere sai com as colunas trocadas.
 */
export interface TabelaFrete {
  tabela: 'geral' | 'mg';
  nome: string;
  perfis: string[];
  linhas: LinhaFrete[];
  km_maximo: number;
}

/** Sem `tabela`, o servidor devolve a que vale para quem está pedindo. */
export const freteFirst = (tabela?: 'geral' | 'mg') =>
  get<TabelaFrete>('/frete-first' + (tabela ? `?tabela=${tabela}` : ''));

// ── Conteúdo editável para motoristas ──────────────────────────────────────
// Treinamentos, Política de Valores (Last e First) e Sobre a Empresa: textos
// que o escritório edita e o motorista lê. Guardados na tabela `config`.

export type ChaveConteudo =
  | 'treinamentos'
  | 'politica_valores_last'
  | 'politica_valores_first'
  | 'sobre_empresa';

export const conteudo = (chave: ChaveConteudo) =>
  get<{ valor: string }>(`/conteudo/${chave}`);

export const salvarConteudo = (chave: ChaveConteudo, valor: string) =>
  patch<{ mensagem?: string }>(`/conteudo/${chave}`, { valor });
