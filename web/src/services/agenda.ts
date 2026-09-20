import { get } from './http';

/**
 * A agenda: o que o sistema já registra, com data, num lugar só.
 *
 * Nenhum evento nasce aqui. Cada item veio de uma linha que já existia —
 * rota, ocorrência, fechamento, lançamento, vencimento de documento — e o
 * servidor é quem decide o que cada perfil enxerga.
 */

export type TipoEvento =
  | 'rota'
  | 'ocorrencia'
  | 'fechamento'
  | 'receita'
  | 'despesa'
  | 'documento';

export interface EventoAgenda {
  tipo: TipoEvento;
  id: string;
  /** "AAAA-MM-DD". Vem como texto do banco, sem fuso pelo caminho. */
  data: string;
  titulo: string;
  detalhe: string | null;
  status: string | null;
  valor?: number;
  id_motorista: string;
  /** Só vem para o escritório — o motorista já sabe que a agenda é dele. */
  motorista_nome: string | null;
}

export interface RespostaAgenda {
  de: string;
  ate: string;
  eventos: EventoAgenda[];
}

export const agenda = (de: string, ate: string, idMotorista?: string) =>
  get<RespostaAgenda>(
    `/agenda?de=${de}&ate=${ate}${idMotorista ? `&id_motorista=${idMotorista}` : ''}`
  );
