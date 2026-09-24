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

/** Resposta do motorista à rota atribuída. */
export type AceiteRota = 'pendente' | 'aceita' | 'recusada';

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
  aceite: AceiteRota;
  motivo_recusa: string | null;
  respondida_em: string | null;
  motorista_nome?: string | null;
  veiculo_placa?: string | null;
  veiculo_modelo?: string | null;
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
  /**
   * Quem DIGITOU o feedback, quando foi o escritório que abriu em nome do
   * motorista. Nulo quando quem abriu foi o próprio motorista — aí quem
   * identifica é `id_motorista`.
   *
   * Os dois nomes abaixo só vêm para perfis internos: o motorista não
   * precisa saber qual pessoa do escritório mexeu no registro dele.
   */
  criado_por?: string | null;
  criado_por_nome?: string | null;
  resolvido_por?: string | null;
  resolvido_por_nome?: string | null;
  resolvido_em?: string | null;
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
  /** Quem abriu, quando foi o escritório. O servidor não manda estes três
   *  campos para o motorista — nome de funcionário não desce para a tela
   *  dele. Por isso são opcionais. */
  criado_por?: string | null;
  criado_por_nome?: string | null;
  resolvido_por_nome?: string | null;
  resolvido_em?: string | null;
}
