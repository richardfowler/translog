import type { StatusIndicacao } from '@/services/indicacoes';

/**
 * Os seis estados de uma indicação, com o texto de ajuda que explica ao
 * motorista o que ainda falta. A ajuda existe porque "Aprovado" sozinho não
 * diz se a bonificação já é dele — e era exatamente essa dúvida que gerava
 * pergunta para o escritório.
 */
export interface InfoStatus {
  rotulo: string;
  badge: string;
  /** Nome no registro do `<Icone>`. Era um emoji (📝 ✅ 💰 🎉 ❌ ⚪). */
  ic: string;
  ajuda: string;
}

const STATUS: Record<StatusIndicacao, InfoStatus> = {
  cadastrado: {
    rotulo: 'Cadastrado',
    badge: 'pendente',
    ic: 'pencil',
    ajuda: 'O indicado se cadastrou. Falta o cadastro ser aprovado.',
  },
  aprovado: {
    rotulo: 'Aprovado',
    badge: 'em_analise',
    ic: 'check-circle-2',
    ajuda: 'Cadastro aprovado. Falta o primeiro fechamento dele ser pago.',
  },
  liberado: {
    rotulo: 'A receber',
    badge: 'aprovado',
    ic: 'banknote',
    ajuda: 'Tudo certo: a bonificação está liberada para pagamento.',
  },
  pago: { rotulo: 'Pago', badge: 'pago', ic: 'party-popper', ajuda: 'Bonificação paga.' },
  recusado: { rotulo: 'Recusado', badge: 'reprovado', ic: 'circle-x', ajuda: '' },
  cancelado: { rotulo: 'Cancelado', badge: 'cancelado', ic: 'ban', ajuda: '' },
};

export const infoIndic = (s: string): InfoStatus =>
  STATUS[s as StatusIndicacao] ?? { rotulo: s, badge: 'pendente', ic: 'circle', ajuda: '' };
