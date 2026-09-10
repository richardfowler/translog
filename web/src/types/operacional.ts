/**
 * Tipos das telas operacionais: veículos, rotas, feedbacks e ocorrências.
 * Campos conferidos em backend/routes/dados.js e no schema.
 */

// ── Veículos ───────────────────────────────────────────────────────────────

export interface Veiculo {
  id: string;
  id_motorista: string;
  placa: string;
  modelo: string;
  ano: number | null;
  /** 'caminhao' | 'carreta' | 'bitruck' | 'van' | 'utilitario' | 'outros' */
  tipo_veiculo: string;
  tipo_carroceria: string | null;
  ativo: boolean;
  motorista_nome?: string | null;
}

// ── Rotas ──────────────────────────────────────────────────────────────────

export type StatusRota = 'agendada' | 'em_transito' | 'entregue' | 'cancelada';

export interface Rota {
  id: string;
  id_motorista: string;
  id_veiculo: string | null;
  data_viagem: string;
  origem: string;
  destino: string;
  regiao: string | null;
  distancia_km: number | null;
  status: StatusRota;
  valor_frete: number;
  observacoes: string | null;
  motorista_nome?: string | null;
  veiculo_placa?: string | null;
}

// ── Feedbacks ──────────────────────────────────────────────────────────────

export type StatusFeedback = 'aberto' | 'em_analise' | 'resolvido';

export interface Feedback {
  id: string;
  id_motorista: string | null;
  tipo: string;
  mensagem: string;
  status: StatusFeedback;
  resposta: string | null;
  respondido_em: string | null;
  /** 'operacao' | 'financeiro' | ... — para onde o feedback foi endereçado. */
  setor: string;
  criado_em: string;
  motorista_nome?: string | null;
}

// ── Ocorrências de rota ────────────────────────────────────────────────────

export type StatusOcorrencia = 'aberta' | 'em_analise' | 'resolvida';

export interface Ocorrencia {
  id: string;
  id_motorista: string | null;
  id_rota: string | null;
  tipo: string;
  gravidade: string;
  data_ocorrencia: string;
  local: string | null;
  descricao: string;
  /** A foto NÃO vem na listagem: é base64 e pesaria demais. Vem sob demanda. */
  tem_foto?: boolean;
  status: StatusOcorrencia;
  resposta: string | null;
  respondido_em: string | null;
  criado_em: string;
  motorista_nome?: string | null;
}
