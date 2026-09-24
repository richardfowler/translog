import { del, get, patch, post, put, query, type ParametrosQuery } from './http';
import type { Feedback, Ocorrencia, Rota, Veiculo } from '@/types/operacional';

/** Veículos, rotas, feedbacks e ocorrências. Mesmos caminhos do api.js. */

// ── Veículos ───────────────────────────────────────────────────────────────

export const listarVeiculos = (p?: ParametrosQuery) =>
  get<Veiculo[]>('/veiculos?' + query(p));

export const criarVeiculo = (corpo: Record<string, unknown>) =>
  post<Veiculo>('/veiculos', corpo);

export const atualizarVeiculo = (id: string, corpo: Record<string, unknown>) =>
  put<Veiculo>(`/veiculos/${id}`, corpo);

/**
 * `modo` diz o que aconteceu: `removido` apagou de vez; `arquivado` tirou das
 * listas mas manteve o registro, porque o veículo já aparece em alguma rota.
 */
export const excluirVeiculo = (id: string) =>
  del<{ ok: true; modo: 'removido' | 'arquivado' }>(`/veiculos/${id}`);

// ── Rotas ──────────────────────────────────────────────────────────────────

export const listarRotas = (p?: ParametrosQuery) =>
  get<{ total: number; pagina: number; dados: Rota[] }>('/rotas?' + query(p));

export const criarRota = (corpo: Record<string, unknown>) => post<Rota>('/rotas', corpo);

export const mudarStatusRota = (id: string, status: string) =>
  patch<Rota>(`/rotas/${id}/status`, { status });

/** O motorista aceita ou recusa (com motivo) a rota atribuída a ele. */
export const responderRota = (id: string, resposta: 'aceita' | 'recusada', motivo?: string) =>
  patch<Rota>(`/rotas/${id}/resposta`, { resposta, motivo });

// ── Feedbacks ──────────────────────────────────────────────────────────────

export const listarFeedbacks = (p?: ParametrosQuery) =>
  get<Feedback[]>('/feedbacks?' + query(p));

export const criarFeedback = (corpo: Record<string, unknown>) =>
  post<Feedback>('/feedbacks', corpo);

export const mudarStatusFeedback = (id: string, status: string) =>
  patch<Feedback>(`/feedbacks/${id}/status`, { status });

export const responderFeedback = (id: string, resposta: string) =>
  patch<Feedback>(`/feedbacks/${id}/resposta`, { resposta });

/** Só o admin: apaga de vez. */
export const excluirFeedback = (id: string) => del<{ ok: boolean }>(`/feedbacks/${id}`);

// ── Ocorrências ────────────────────────────────────────────────────────────

export const listarOcorrencias = (p?: ParametrosQuery) =>
  get<Ocorrencia[]>('/ocorrencias?' + query(p));

export const criarOcorrencia = (corpo: Record<string, unknown>) =>
  post<Ocorrencia>('/ocorrencias', corpo);

export const mudarStatusOcorrencia = (id: string, status: string) =>
  patch<Ocorrencia>(`/ocorrencias/${id}/status`, { status });

export const responderOcorrencia = (id: string, resposta: string) =>
  patch<Ocorrencia>(`/ocorrencias/${id}/resposta`, { resposta });

/** Só o admin: apaga de vez, com a foto. */
export const excluirOcorrencia = (id: string) => del<{ ok: boolean }>(`/ocorrencias/${id}`);

/**
 * A foto vem numa chamada separada, sob demanda. Na listagem ela não vem de
 * propósito: é base64 e carregaria megabytes por card sem ninguém ter pedido.
 */
export const fotoOcorrencia = (id: string) =>
  get<{ foto: string }>(`/ocorrencias/${id}/foto`);

// ── Tabela de valores e financeiro (usados por outras telas) ───────────────

export const excluirTabelaValor = (id: string) => del<{ mensagem?: string }>(`/tabela-valores/${id}`);
