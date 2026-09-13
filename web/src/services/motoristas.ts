import { del, get, post, put, patch, query, type ParametrosQuery } from './http';
import type { Motorista, RespostaDashboard } from '@/types/motorista';
import { getToken } from './armazenamento';

/** Endpoints de motoristas e do dashboard. Mesmos caminhos do api.js. */

export interface FiltrosMotorista extends ParametrosQuery {
  busca?: string;
  status?: string;
  grupo?: string;
  page?: number;
  limit?: number;
}

export const listar = (p?: FiltrosMotorista) =>
  get<{ total: number; pagina: number; dados: Motorista[] }>('/motoristas?' + query(p));

export const obter = (id: string) => get<Motorista>(`/motoristas/${id}`);

export const criar = (corpo: Record<string, unknown>) =>
  post<Motorista>('/motoristas', corpo);

export const atualizar = (id: string, corpo: Record<string, unknown>) =>
  put<Motorista>(`/motoristas/${id}`, corpo);

export const salvarDocumentos = (id: string, corpo: Record<string, unknown>) =>
  post<Record<string, unknown>>(`/motoristas/${id}/documentos`, corpo);

export const trocarSenha = (id: string, corpo: Record<string, unknown>) =>
  patch<{ mensagem?: string }>(`/motoristas/${id}/senha`, corpo);

/**
 * Exclui o cadastro de vez. O servidor recusa com 409 quem já tem histórico de
 * rota ou de pagamento e manda em `dados.impedimentos` o que impede — a tela
 * usa isso para oferecer a inativação no lugar.
 */
export const excluir = (id: string) => del<{ ok: true }>(`/motoristas/${id}`);

export const dashboard = () => get<RespostaDashboard>('/rotas/dashboard');

/**
 * Exportar CSV. Não passa pelo `req()` porque a resposta é um arquivo, não
 * JSON — mesma razão pela qual o api.js também tratava este caso à parte. O
 * nome do arquivo segue o padrão do original.
 */
export async function exportarCsv(): Promise<void> {
  const token = getToken();
  const res = await fetch('/api/motoristas/exportar', {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  if (!res.ok) throw new Error('Erro ao exportar.');

  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `motoristas_${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
