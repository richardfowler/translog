import { get, patch, post, query, type ParametrosQuery } from './http';

/**
 * Indique e Ganhe.
 *
 * O programa já rodava na conversa: um motorista trazia outro e recebia por
 * isso. Sem registro, "quem indicou o fulano" virava discussão sem prova. O
 * código nasce junto com o cadastro e acompanha o indicado desde a entrada.
 */

export type StatusIndicacao =
  | 'cadastrado'
  | 'aprovado'
  | 'liberado'
  | 'pago'
  | 'recusado'
  | 'cancelado';

export interface Indicacao {
  id: string;
  status: StatusIndicacao;
  valor: number;
  criado_em: string;
  aprovado_em: string | null;
  liberado_em: string | null;
  pago_em: string | null;
  motivo: string | null;
  codigo_usado: string | null;
  origem: string;
  indicador_nome: string;
  indicado_nome: string | null;
  indicado_status: string | null;
  /** Nome digitado no cadastro, quando o indicado ainda não virou motorista. */
  nome_indicado?: string | null;
}

export interface MinhasIndicacoes {
  codigo: string | null;
  valor_atual: number;
  a_receber: number;
  recebido: number;
  em_andamento: number;
  total: number;
  indicacoes: Indicacao[];
}

export interface IndicacoesDoEscritorio {
  totais: { a_pagar: number; pago: number; em_andamento: number; total: number };
  valor_padrao: number;
  indicacoes: Indicacao[];
}

export const minhas = () => get<MinhasIndicacoes>('/indicacoes/minhas');

export const listar = (p?: ParametrosQuery) =>
  get<IndicacoesDoEscritorio>('/indicacoes?' + query(p));

export const criar = (corpo: Record<string, unknown>) =>
  post<Indicacao>('/indicacoes', corpo);

export const atualizar = (id: string, corpo: Record<string, unknown>) =>
  patch<Indicacao>(`/indicacoes/${id}`, corpo);

export const valorPadrao = () => get<{ valor: number }>('/indicacoes-valor');

export const salvarValorPadrao = (valor: number) =>
  patch<{ valor: number }>('/indicacoes-valor', { valor });

/** Conferência do código no cadastro. Aberta, mas com limite de tentativas. */
export const validarCodigo = (codigo: string) =>
  get<{ valido: boolean; primeiro_nome?: string }>(
    `/indicacoes/validar/${encodeURIComponent(codigo)}`
  );
