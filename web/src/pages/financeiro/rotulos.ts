import type { StatusDesconto, StatusFechamento, TipoAnexo, TipoDesconto } from '@/services/financeiro';

/**
 * Os rótulos do financeiro, num lugar só.
 *
 * São as mesmas tabelas do app.js, palavra por palavra. Duas listas para o
 * status do fechamento não é redundância: "Aguardando sua conferência" é o que
 * o MOTORISTA precisa ler, e não cabe no card do financeiro, que mostra
 * "Enviado".
 */

const STATUS_LONGO: Record<string, string> = {
  rascunho: 'Montando',
  enviado: 'Aguardando sua conferência',
  contestado: 'Contestado',
  em_analise: 'Em análise',
  conferido: 'Conferido',
  aprovado: 'Aprovado',
  reprovado: 'Reprovado',
  pago: 'Pago',
};

const STATUS_CURTO: Record<string, string> = {
  rascunho: 'Rascunho',
  enviado: 'Enviado',
  contestado: 'Contestado',
  em_analise: 'Em análise',
  conferido: 'Conferido',
  aprovado: 'Aprovado',
  reprovado: 'Reprovado',
  pago: 'Pago',
};

export const lFechStatus = (s: StatusFechamento | string): string => STATUS_LONGO[s] ?? s;
export const lFechStatusCurto = (s: StatusFechamento | string): string => STATUS_CURTO[s] ?? s;

/**
 * O que o motorista pode contestar, linha a linha. A ordem é a da planilha que
 * ele recebe, e `coluna` é de onde sai o valor atual mostrado ao lado do campo.
 */
export interface CampoAjuste {
  chave: string;
  rotulo: string;
  coluna: keyof import('@/services/financeiro').ItemFechamento;
  dinheiro: boolean;
}

export const CAMPOS_AJUSTE: CampoAjuste[] = [
  { chave: 'frete', rotulo: 'FRETE', coluna: 'valor_frete', dinheiro: true },
  { chave: 'qt_paradas', rotulo: 'QT PARADAS', coluna: 'qt_paradas', dinheiro: false },
  { chave: 'dom_feriado', rotulo: 'TEVE DOM/FERIADO?', coluna: 'valor_dom_feriado', dinheiro: true },
  { chave: 'pedagio', rotulo: 'PEDÁGIO', coluna: 'valor_pedagio', dinheiro: true },
  { chave: 'ajudante', rotulo: 'TEVE AJUDANTE?', coluna: 'valor_ajudante', dinheiro: true },
];

export const rotuloCampoAjuste = (c: string): string =>
  CAMPOS_AJUSTE.find((x) => x.chave === c)?.rotulo ?? (c === 'km' ? 'KM' : 'OUTRO');

// ── Comprovantes ───────────────────────────────────────────────────────────

/** Nomes do registro do `<Icone>`. Eram emoji (🛣 ⛽ 🔧 🧾 📄 📷 📎). */
export const ICONE_ANEXO: Record<string, string> = {
  pedagio: 'route', abastecimento: 'fuel', manutencao: 'wrench',
  nota: 'receipt', recibo: 'file-text', foto: 'camera', outro: 'paperclip',
};

export const ROTULO_ANEXO: Record<string, string> = {
  pedagio: 'Pedágio', abastecimento: 'Abastecimento', manutencao: 'Manutenção',
  nota: 'Nota fiscal', recibo: 'Recibo', foto: 'Foto', outro: 'Outro',
};

export const TIPOS_ANEXO: TipoAnexo[] = [
  'pedagio', 'abastecimento', 'manutencao', 'nota', 'recibo', 'foto', 'outro',
];

// ── Descontos ──────────────────────────────────────────────────────────────

/** Idem: eram 📦 📅 ⛽ 💵 🚨 🦺 🔧 🎯 💸. */
export const ICONE_DESCONTO: Record<string, string> = {
  avaria: 'package', falta: 'calendar-days', combustivel: 'fuel', adiantamento: 'banknote',
  multa: 'siren', epi: 'hard-hat', manutencao: 'wrench', sla: 'target', outro: 'wallet',
};

const ROTULO_DESCONTO: Record<string, string> = {
  avaria: 'Avaria', falta: 'Falta', combustivel: 'Combustível', adiantamento: 'Adiantamento',
  multa: 'Multa', epi: 'EPI', manutencao: 'Manutenção', sla: 'Meta SLA', outro: 'Outro',
};

export const TIPOS_DESCONTO: TipoDesconto[] = [
  'avaria', 'falta', 'combustivel', 'adiantamento', 'multa', 'epi', 'manutencao', 'sla', 'outro',
];

export const rotuloDesconto = (t: TipoDesconto | string): string => ROTULO_DESCONTO[t] ?? t;

const STATUS_DESCONTO: Record<string, string> = {
  ativo: 'Ativo', contestado: 'Contestado', cancelado: 'Cancelado', aplicado: 'Aplicado',
};

export const lStatusDesconto = (s: StatusDesconto | string): string => STATUS_DESCONTO[s] ?? s;
