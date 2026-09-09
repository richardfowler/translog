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
  ic: string;
  ajuda: string;
}

const STATUS: Record<StatusIndicacao, InfoStatus> = {
  cadastrado: {
    rotulo: 'Cadastrado',
    badge: 'pendente',
    ic: '📝',
    ajuda: 'O indicado se cadastrou. Falta o cadastro ser aprovado.',
  },
  aprovado: {
    rotulo: 'Aprovado',
    badge: 'em_analise',
    ic: '✅',
    ajuda: 'Cadastro aprovado. Falta o primeiro fechamento dele ser pago.',
  },
  liberado: {
    rotulo: 'A receber',
    badge: 'aprovado',
    ic: '💰',
    ajuda: 'Tudo certo: a bonificação está liberada para pagamento.',
  },
  pago: { rotulo: 'Pago', badge: 'pago', ic: '🎉', ajuda: 'Bonificação paga.' },
  recusado: { rotulo: 'Recusado', badge: 'reprovado', ic: '❌', ajuda: '' },
  cancelado: { rotulo: 'Cancelado', badge: 'cancelado', ic: '⚪', ajuda: '' },
};

export const infoIndic = (s: string): InfoStatus =>
  STATUS[s as StatusIndicacao] ?? { rotulo: s, badge: 'pendente', ic: '•', ajuda: '' };
