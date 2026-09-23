import { del, get, patch, post, query, type ParametrosQuery } from './http';

/**
 * Financeiro: fechamentos, ajustes, comprovantes, descontos e espelhos.
 *
 * O fluxo é o do backend, e é ele que manda: o financeiro MONTA o faturamento
 * (em geral importando a planilha da operação), ENVIA ao motorista, e o
 * motorista CONFERE. Se discordar de uma linha, devolve com o valor a ajustar
 * e o motivo.
 *
 *   rascunho ──(financeiro envia)──► enviado
 *                                      │
 *                       ┌──────────────┴──────────────┐
 *              (motorista confere)            (motorista contesta)
 *                       │                              │
 *                   conferido                     contestado
 *                       │                              │
 *                       │                     em_analise (financeiro responde)
 *                       └──────────────┬───────────────┘
 *                                  aprovado ──► pago
 */

export type StatusFechamento =
  | 'rascunho'
  | 'enviado'
  | 'contestado'
  | 'em_analise'
  | 'conferido'
  | 'aprovado'
  | 'reprovado'
  | 'pago';

/** Uma rota (Last) ou coleta (First) dentro do fechamento. */
export interface ItemFechamento {
  id: string;
  id_fechamento: string;
  num_rota: string | null;
  data_viagem: string | null;
  placa: string | null;
  tipo_viagem: string | null;
  indicador: string | null;
  km: number | null;
  km_ida: number | null;
  km_total: number | null;
  qt_paradas: number | null;
  valor_km: number | null;
  valor_parada: number | null;
  valor_frete: number | null;
  valor_pedagio: number | null;
  valor_dom_feriado: number | null;
  valor_deslocamento: number | null;
  valor_ajudante: number | null;
  valor_total: number | null;
  faixa_km: string | null;
  perfil_veiculo: string | null;
  pontos_coleta: number | null;
  observacoes: string | null;
  /** O total da linha já resolvido pelo servidor (`totalDaLinha`). */
  valor_calculado: number;
}

export type StatusAjuste = 'aberto' | 'aceito' | 'recusado';

export interface AjusteFechamento {
  id: string;
  id_item: string;
  campo: string;
  valor_original: number | null;
  valor_ajustado: number | null;
  observacao: string | null;
  resposta: string | null;
  status: StatusAjuste;
  criado_em: string | null;
  respondido_em: string | null;
  respondido_por_nome: string | null;
  num_rota: string | null;
  data_viagem: string | null;
}

export type TipoAnexo =
  | 'pedagio'
  | 'abastecimento'
  | 'manutencao'
  | 'nota'
  | 'recibo'
  | 'foto'
  | 'outro';

/** A listagem NÃO traz o arquivo — são MB de base64 por linha. */
export interface AnexoFechamento {
  id: string;
  id_ajuste: string | null;
  tipo: TipoAnexo;
  descricao: string | null;
  nome_arquivo: string | null;
  enviado_por: 'motorista' | 'escritorio' | string;
  criado_em: string | null;
  tamanho: number | null;
}

/** O fechamento como aparece na LISTA do escritório. */
export interface FechamentoLista {
  id: string;
  id_motorista: string;
  mes_ref: string | null;
  quinzena: string | null;
  status: StatusFechamento;
  origem: string | null;
  modelo: string | null;
  valor_total: number;
  valor_ajustado: number | null;
  obs_admin: string | null;
  obs_motorista: string | null;
  periodo_inicio: string | null;
  periodo_fim: string | null;
  enviado_em: string | null;
  conferido_em: string | null;
  contestado_em: string | null;
  pago_em: string | null;
  criado_em: string | null;
  motorista_nome: string;
  motorista_cpf: string | null;
  preferencia_pagamento: string | null;
  operacao_nome: string | null;
  operacao_tipo: 'last' | 'first';
  cod_hub: string | null;
  hub_cidade: string | null;
  hub_uf: string | null;
  criado_por_nome: string | null;
  total_itens: number;
  ajustes_abertos: number;
  ajustes_total: number;
  primeira_viagem: string | null;
  ultima_viagem: string | null;
}

/** O fechamento como aparece na CAIXA DE ENTRADA do motorista. */
export interface FechamentoDoMotorista {
  id: string;
  mes_ref: string | null;
  quinzena: string | null;
  status: StatusFechamento;
  valor_total: number;
  periodo_inicio: string | null;
  periodo_fim: string | null;
  enviado_em: string | null;
  pago_em: string | null;
  qtd_itens: number;
  ajustes_abertos: number;
}

/** O detalhe, com as rotas, as contestações e os comprovantes. */
export interface FechamentoDetalhe extends FechamentoLista {
  itens: ItemFechamento[];
  ajustes: AjusteFechamento[];
  anexos: AnexoFechamento[];
}

export interface FiltrosFechamento extends ParametrosQuery {
  status?: string;
  mes?: string;
  quinzena?: string;
  id_motorista?: string;
  /** 'last' | 'first' — Last e First não se misturam. */
  operacao?: string;
}

export const listar = (p?: FiltrosFechamento) =>
  get<FechamentoLista[]>('/fechamentos?' + query(p));

export const meus = () => get<FechamentoDoMotorista[]>('/fechamentos/meus');

export const detalhe = (id: string) => get<FechamentoDetalhe>(`/fechamentos/${id}`);

export const criar = (corpo: { id_motorista: string; periodo_inicio: string; periodo_fim: string }) =>
  post<FechamentoDetalhe>('/fechamentos', corpo);

export const apagar = (id: string) => del<{ mensagem?: string }>(`/fechamentos/${id}`);

export interface ResultadoImportacao {
  importadas: number;
  ignoradas: number;
  valor_total: number;
}

/** As linhas vão como o parser as leu; quem valida coluna a coluna é o servidor. */
export const importarRotas = (
  id: string,
  corpo: { linhas: Record<string, unknown>[]; ignorar_duplicadas?: boolean }
) => post<ResultadoImportacao>(`/fechamentos/${id}/importar`, corpo);

export const removerItem = (idItem: string) =>
  del<{ mensagem?: string }>(`/fechamentos/itens/${idItem}`);

export const enviar = (id: string) => post<FechamentoLista>(`/fechamentos/${id}/enviar`);
export const conferir = (id: string) => post<FechamentoLista>(`/fechamentos/${id}/conferir`);

export interface AjustePedido {
  id_item: string;
  campo: string;
  valor_ajustado: number | null;
  observacao?: string;
}

export const contestar = (
  id: string,
  corpo: { ajustes: AjustePedido[]; obs_motorista?: string }
) => post<FechamentoLista>(`/fechamentos/${id}/contestar`, corpo);

export const responderAjuste = (
  idAjuste: string,
  corpo: { status: 'aceito' | 'recusado'; resposta: string }
) => patch<AjusteFechamento>(`/fechamentos/ajustes/${idAjuste}`, corpo);

export const mudarStatus = (id: string, status: StatusFechamento) =>
  patch<FechamentoLista>(`/fechamentos/${id}/status`, { status });

// ── Comprovantes do fechamento ─────────────────────────────────────────────

export const anexar = (
  id: string,
  corpo: { tipo: TipoAnexo; descricao?: string; nome_arquivo?: string; arquivo: string }
) => post<AnexoFechamento>(`/fechamentos/${id}/anexos`, corpo);

/**
 * O conteúdo do anexo, sob demanda.
 *
 * `arquivo` é o data URL de sempre quando o arquivo está no banco, ou um
 * endereço `/api/arquivos/…` quando ele mora no serviço de arquivos. Nos dois
 * casos serve direto em `src`; `arquivo_mime` é quem diz se é PDF, porque o
 * endereço sozinho não diz.
 */
export const anexo = (idAnexo: string) =>
  get<AnexoFechamento & { arquivo: string; arquivo_mime?: string }>(
    `/fechamentos/anexos/${idAnexo}`
  );

export const removerAnexo = (idAnexo: string) =>
  del<{ mensagem?: string }>(`/fechamentos/anexos/${idAnexo}`);

// ── Descontos ──────────────────────────────────────────────────────────────

export type TipoDesconto =
  | 'avaria'
  | 'falta'
  | 'combustivel'
  | 'adiantamento'
  | 'multa'
  | 'epi'
  | 'manutencao'
  | 'sla'
  | 'outro';

export type StatusDesconto = 'ativo' | 'contestado' | 'cancelado' | 'aplicado';

export interface Desconto {
  id: string;
  id_motorista: string;
  id_fechamento: string | null;
  tipo: TipoDesconto;
  descricao: string;
  valor: number;
  data_ref: string | null;
  quinzena: string | null;
  status: StatusDesconto;
  contestacao: string | null;
  tem_comprovante: boolean;
  contestado_em: string | null;
  resposta: string | null;
  respondido_em: string | null;
  criado_em: string | null;
  motorista_nome: string;
  criado_por_nome: string | null;
  operacao_nome: string | null;
  operacao_tipo: 'last' | 'first';
}

/** O total já vem somado do servidor, ignorando os cancelados. */
export const descontos = (p?: ParametrosQuery) =>
  get<{ total: number; descontos: Desconto[] }>('/descontos?' + query(p));

export const comprovanteDesconto = (id: string) =>
  get<{ comprovante: string; comprovante_mime?: string }>(`/descontos/${id}/comprovante`);

export const criarDesconto = (corpo: {
  id_motorista: string;
  tipo: TipoDesconto;
  valor: number;
  data_ref: string;
  descricao: string;
  comprovante?: string;
}) => post<Desconto>('/descontos', corpo);

export const editarDesconto = (id: string, corpo: Record<string, unknown>) =>
  patch<Desconto>(`/descontos/${id}`, corpo);

export const contestarDesconto = (id: string, contestacao: string) =>
  post<Desconto>(`/descontos/${id}/contestar`, { contestacao });

/** `manter: false` cancela o desconto junto com a resposta. */
export const responderDesconto = (id: string, corpo: { resposta: string; manter: boolean }) =>
  patch<Desconto>(`/descontos/${id}/responder`, corpo);

// ── Espelhos de pagamento ──────────────────────────────────────────────────

export interface Espelho {
  id: string;
  id_motorista: string;
  titulo: string;
  tamanho_kb: number | null;
  criado_em: string | null;
  motorista_nome?: string;
  /** Período que o espelho cobre. Nulo nos espelhos antigos. */
  periodo_inicio?: string | null;
  periodo_fim?: string | null;
}

export const espelhos = (p?: ParametrosQuery) => get<Espelho[]>('/espelhos?' + query(p));

export const espelhoArquivo = (id: string) =>
  get<{ titulo: string; arquivo_pdf: string; arquivo_pdf_mime?: string }>(
    `/espelhos/${id}/arquivo`
  );

export const enviarEspelho = (corpo: {
  id_motorista: string;
  titulo: string;
  arquivo_pdf: string;
  periodo_inicio: string;
  periodo_fim: string;
}) => post<Espelho>('/espelhos', corpo);

export const removerEspelho = (id: string) => del<{ mensagem?: string }>(`/espelhos/${id}`);

// ── Pedido de espelho ──────────────────────────────────────────────────────
// O motorista pede o espelho de um mês; o financeiro atende ou recusa. O
// pedido é um registro com dono, data e desfecho — antes era uma mensagem de
// WhatsApp que ninguém conseguia acompanhar.

export interface SolicitacaoEspelho {
  id: string;
  id_motorista: string;
  /** Mês do primeiro dia do período, "AAAA-MM". Nomeia o pedido na lista. */
  referencia: string;
  /** Primeiro dia pedido, "AAAA-MM-DD". Pedido antigo (por mês) não tem. */
  periodo_inicio?: string | null;
  periodo_fim?: string | null;
  observacao: string | null;
  status: 'pendente' | 'atendida' | 'recusada';
  /** O que o financeiro respondeu — obrigatório quando recusa. */
  resposta: string | null;
  id_espelho: string | null;
  atendida_em: string | null;
  criado_em: string;
  /** Só vem para o escritório, que vê os pedidos de todo mundo. */
  motorista_nome?: string;
}

export const solicitacoesEspelho = (p?: ParametrosQuery) =>
  get<SolicitacaoEspelho[]>('/espelhos/solicitacoes?' + query(p));

/**
 * O pedido é por PERÍODO — de que dia a que dia. O servidor ainda aceita o
 * formato antigo (`referencia: 'AAAA-MM'`, que vira o mês inteiro) para não
 * quebrar um cliente que não tenha sido atualizado.
 */
export const pedirEspelho = (corpo: {
  periodo_inicio: string;
  periodo_fim: string;
  observacao?: string;
}) => post<SolicitacaoEspelho>('/espelhos/solicitacoes', corpo);

export const responderPedidoEspelho = (
  id: string,
  corpo: { status: 'atendida' | 'recusada'; resposta?: string; id_espelho?: string }
) => patch<SolicitacaoEspelho>(`/espelhos/solicitacoes/${id}`, corpo);
