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
}

export const listar = () => get<Operacao[]>('/operacoes');
export const minha = () => get<Operacao | null>('/operacoes/minha');
export const atualizar = (id: string, corpo: Record<string, unknown>) =>
  patch<Operacao>(`/operacoes/${id}`, corpo);
export const criarValor = (id: string, corpo: Record<string, unknown>) =>
  post<ValorOperacao>(`/operacoes/${id}/valores`, corpo);
export const atualizarValor = (id: string, corpo: Record<string, unknown>) =>
  patch<ValorOperacao>(`/operacoes/valores/${id}`, corpo);
export const removerValor = (id: string) => del<{ mensagem?: string }>(`/operacoes/valores/${id}`);

export const hubsFirst = () => get<HubFirst[]>('/hubs-first');
