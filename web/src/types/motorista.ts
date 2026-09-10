import type { StatusMotorista } from './dominio';

/**
 * O motorista como ele chega do backend.
 *
 * Campos derivados de backend/lib/apresentacao.js e das consultas em
 * routes/motoristas.js e routes/dados.js. Dois deles merecem atenção:
 *
 *   `_completo`  diz se CPF/telefone/CNH vieram inteiros ou mascarados. Quem
 *                decide isso é o servidor (admin e o próprio dono veem
 *                inteiro; o resto vê mascarado). A tela NUNCA recalcula essa
 *                regra — só respeita o que chegou.
 *   `cpf_ult4`   os 4 últimos dígitos, que continuam vindo mesmo quando o
 *                número está mascarado: serve para conferir identidade sem
 *                expor o documento.
 */
export interface Motorista {
  id: string;
  nome: string;
  cpf: string | null;
  cpf_ult4: string | null;
  telefone: string | null;
  email: string | null;
  cidade_base: string | null;
  cep?: string | null;
  endereco?: string | null;
  status: StatusMotorista;
  criado_em?: string;

  /** 'regular' | 'esporadico' */
  tipo_motorista?: string;
  dias_esporadico?: string | null;
  obs_esporadico?: string | null;
  obs_admin_esporadico?: string | null;
  preferencia_pagamento?: string;

  id_operacao?: string | null;
  operacao?: string | null;
  /** 'last' | 'first' — decide a conta pela qual o motorista é pago. */
  operacao_tipo?: string | null;
  id_hub_first?: string | null;
  cod_hub?: string | null;
  hub_cidade?: string | null;
  hub_uf?: string | null;

  numero_cnh?: string | null;
  categoria_cnh?: string | null;
  validade_cnh?: string | null;
  validade_toxicologico?: string | null;

  totp_ativo?: boolean;
  _completo?: boolean;

  // Comprovantes que o motorista envia — a foto vem como data URL base64.
  foto_treinamento_logistic?: string | null;
  foto_treinamento_enviada_em?: string | null;
  cartao_foto_frente?: string | null;
  cartao_confirmado_em?: string | null;

  /** Só no dashboard: 'Last' | 'First' | 'Sem operação' */
  grupo?: string;

  // Pendências que o backend já calcula e manda prontas para o card.
  treino_vistos?: number | null;
  /** Veículo ativo do motorista. Vem da listagem e do dashboard. */
  placa?: string | null;
  modelo?: string | null;
  tipo_veiculo?: string | null;
  /** Tem rota em trânsito agora. Calculado no SELECT, não guardado. */
  em_rota?: boolean;

  treino_total?: number;
  pagamentos_pendentes?: number;
  feedbacks_abertos?: number;
}

export interface EstatisticasDashboard {
  total_rotas: number;
  em_transito: number;
  entregues_mes: number;
  motoristas_last: number;
  motoristas_first: number;
  motoristas_pendentes: number;
  motoristas_inativos: number;
}

export interface RespostaDashboard {
  stats: EstatisticasDashboard;
  motoristas_por_operacao: {
    Last: Motorista[];
    First: Motorista[];
    sem_operacao: Motorista[];
  };
}
