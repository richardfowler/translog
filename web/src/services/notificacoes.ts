import { get, post } from './http';

/** Tipos que o backend emite; o ícone de cada um está em NotificacaoItem. */
export type TipoNotificacao =
  | 'fechamento_aprovado'
  | 'fechamento_reprovado'
  | 'fechamento_em_analise'
  | 'ocorrencia_respondida'
  | 'ocorrencia_resolvida'
  | 'ocorrencia_em_analise'
  | 'comprovante_aprovado'
  | 'comprovante_reprovado'
  | 'cadastro_aprovado'
  | 'cadastro_suspenso'
  | 'cadastro_inativo';

export interface Notificacao {
  id: string;
  tipo: TipoNotificacao | string;
  titulo: string;
  mensagem: string | null;
  /** Tela para onde o clique leva, quando houver. */
  secao: string | null;
  lida: boolean;
  criado_em: string;
}

export const listar = () =>
  get<{ nao_lidas: number; notificacoes: Notificacao[] }>('/notificacoes');

/** Sem `ids`, marca todas como lidas — é o que o botão "marcar todas" faz. */
export const marcarLidas = (ids?: string[]) =>
  post<{ nao_lidas: number }>('/notificacoes/lidas', ids ? { ids } : {});
