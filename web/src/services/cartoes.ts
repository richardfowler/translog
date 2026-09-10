import { get, patch, post, query, type ParametrosQuery } from './http';

/**
 * Cartões e comprovantes enviados pelo motorista.
 *
 * O contexto que explica este módulo, do comentário do app.js: antes, a foto
 * do treinamento do app Logistic e a do cartão ficavam guardadas no banco e
 * ninguém do escritório via — o motorista enviava e o comprovante morria ali.
 */

export type StatusCartao = 'nao_iniciado' | 'em_analise' | 'em_envio' | 'enviado';
export type StatusComprovante = 'nao_enviado' | 'em_analise' | 'aprovado' | 'reprovado';

export interface Cartao {
  id: string;
  nome: string;
  cpf: string | null;
  telefone: string | null;
  status_cartao: StatusCartao;
  obs_cartao: string | null;
  cartao_foto_frente: string | null;
  cartao_confirmado_em: string | null;
  cartao_foto_status: StatusComprovante;
  cartao_foto_obs: string | null;
}

export interface ProgressoTreinamento {
  id: string;
  nome: string;
  cpf: string | null;
  telefone: string | null;
  status: string;
  operacao: string | null;
  modulos_vistos: number;
  total_modulos: number;
  completo: boolean;
  foto_treinamento_logistic: string | null;
  foto_treinamento_enviada_em: string | null;
  treino_logistic_status: StatusComprovante;
  treino_logistic_obs: string | null;
}

export const meuCartao = (id: string) => get<Cartao>(`/motoristas/${id}/cartao`);

export const listarCartoes = (p?: ParametrosQuery) => get<Cartao[]>('/cartoes?' + query(p));

export const atualizarCartao = (id: string, corpo: Record<string, unknown>) =>
  patch<Cartao>(`/motoristas/${id}/cartao`, corpo);

export const confirmarCartao = (id: string, foto: string) =>
  patch<{ mensagem?: string }>(`/motoristas/${id}/cartao/confirmar`, { foto });

// ── Treinamentos ───────────────────────────────────────────────────────────

export const progressoTodos = () => get<ProgressoTreinamento[]>('/treinamentos/progresso-todos');

/**
 * Junto com os módulos vistos vem a situação do comprovante do app Logistic,
 * para o motorista saber se foi aprovado ou se precisa reenviar — e por quê.
 */
export interface MeuProgresso {
  modulos_vistos: string[];
  total_modulos: number;
  comprovante: {
    treino_logistic_status: StatusComprovante;
    treino_logistic_obs: string | null;
    treino_logistic_avaliado_em: string | null;
    foto_treinamento_enviada_em: string | null;
  } | null;
}

export const meuProgresso = () => get<MeuProgresso>('/treinamentos/progresso');

export const marcarModuloVisto = (modulo_id: string) =>
  post<{ ok: boolean }>('/treinamentos/progresso', { modulo_id });

export const enviarFotoTreinoLogistic = (id: string, foto: string) =>
  patch<{ mensagem?: string }>(`/motoristas/${id}/treinamento-logistic`, { foto });

// ── Avaliação dos comprovantes (escritório) ────────────────────────────────
// Aprovar é um clique. Reprovar pede o motivo — é ele que aparece na tela do
// motorista, senão a pessoa fica sem saber o que corrigir.

export const avaliarTreinoLogistic = (id: string, status: string, observacao?: string) =>
  patch<{ mensagem: string }>(`/motoristas/${id}/treinamento-logistic/avaliar`, { status, observacao });

export const avaliarFotoCartao = (id: string, status: string, observacao?: string) =>
  patch<{ mensagem: string }>(`/motoristas/${id}/cartao/avaliar`, { status, observacao });
