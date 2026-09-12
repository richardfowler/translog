/**
 * Formatadores e rótulos de exibição. Porte direto dos helpers de app.js.
 *
 * `fCpf` e `fTel` têm um detalhe que parece bug e não é: quando o valor já vem
 * MASCARADO do backend (contém "•"), eles devolvem a string como está. É o que
 * garante que um CPF que o perfil não pode ver inteiro não seja "reformatado"
 * e acabe exibido de forma estranha — quem decide o que mascarar é
 * backend/lib/apresentacao.js, não a tela.
 */

const MASCARADO = '•'; // "•"

export function fCpf(c: string | null | undefined): string {
  if (!c) return '';
  const s = String(c);
  if (s.includes(MASCARADO)) return s;
  const d = s.replace(/\D/g, '');
  return d.length === 11 ? d.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4') : s;
}

export function fTel(t: string | null | undefined): string {
  if (!t) return '';
  const s = String(t);
  if (s.includes(MASCARADO)) return s;
  const d = s.replace(/\D/g, '');
  if (d.length === 11) return d.replace(/(\d{2})(\d{5})(\d{4})/, '($1) $2-$3');
  if (d.length === 10) return d.replace(/(\d{2})(\d{4})(\d{4})/, '($1) $2-$3');
  return s;
}

/** `lStatus` do original: o mesmo dicionário, cobrindo todos os módulos. */
const STATUS: Record<string, string> = {
  pendente: 'Pendente', aprovado: 'Aprovado', suspenso: 'Suspenso', inativo: 'Inativo',
  agendada: 'Agendada', em_transito: 'Em Trânsito', entregue: 'Entregue', cancelada: 'Cancelada',
  aberto: 'Aberto', em_analise: 'Em Análise', resolvido: 'Resolvido',
  em_andamento: 'Em Andamento', atingida: 'Atingida', nao_atingida: 'Não Atingida',
  pago: 'Pago', pendente_b: 'Pendente',
};
export const lStatus = (s: string): string => STATUS[s] ?? s;

/**
 * Três dos seis tipos vinham com 🚛, um com 🚐 e um com 🚙 — os outros, sem
 * nada. O emoji não separava nada (caminhão, carreta e bitruck tinham o mesmo)
 * e ainda deixava a lista desalinhada, com uns itens recuados e outros não.
 * O nome sozinho já diz.
 */
const VEICULOS: Record<string, string> = {
  caminhao: 'Caminhão', carreta: 'Carreta', bitruck: 'Bitruck',
  van: 'Van', utilitario: 'Utilitário', outros: 'Outros',
};
export const lVeiculo = (t: string): string => VEICULOS[t] ?? t;

const CARROCERIAS: Record<string, string> = {
  bau: 'Baú', sider: 'Sider', grade_baixa: 'Grade Baixa',
  frigorifico: 'Frigorífico', graneleiro: 'Graneleiro',
  porta_carro: 'Porta-Carro', outros: 'Outros',
};
export const lCarroceria = (t: string): string => CARROCERIAS[t] ?? t;

/**
 * O nome da coluna da tabela de frete do First, como ela é MOSTRADA.
 *
 * O First e o Last usam vocabulários diferentes para o mesmo veículo: o que
 * a tabela do First chama de "Fiorino", a do Last chama de
 * "Fiorino / Utilitário". Quem cadastrou o veículo como "utilitário" abria a
 * tabela, não encontrava a própria coluna e concluía que ela ficou de fora.
 *
 * O valor GRAVADO não muda — é ele que casa a linha da tabela com o cálculo
 * do frete e com o palpite de perfil no servidor. Muda só o rótulo, e o nome
 * passa a ser o mesmo nas duas operações.
 */
const PERFIL_FRETE: Record<string, string> = {
  Fiorino: 'Fiorino / Utilitário',
};
export const lPerfilFrete = (p: string): string => PERFIL_FRETE[p] ?? p;

/**
 * Alerta de CNH vencida ou vencendo. O original devolvia HTML; aqui devolve os
 * dados e quem desenha é o componente Tag. Os prazos são os mesmos: vencida, ou
 * 30 dias ou menos para vencer.
 */
export function alertaCnh(validade: string | null | undefined): { cor: 'verm' | 'lar'; texto: string } | null {
  if (!validade) return null;
  const dias = Math.ceil((new Date(validade).getTime() - Date.now()) / 86_400_000);
  // O ⚠ que abria os dois textos saiu: quem mostra já põe o ícone da CNH ao
  // lado, e ali eram dois desenhos dizendo a mesma coisa.
  if (dias < 0) return { cor: 'verm', texto: 'CNH vencida' };
  if (dias <= 30) return { cor: 'lar', texto: `CNH ${dias}d` };
  return null;
}

/**
 * O nome do perfil por extenso, para a topbar.
 *
 * São os mesmos rótulos de `NOMES_PERFIL` em backend/lib/permissoes.js —
 * copiados de lá, palavra por palavra, para a tela não inventar um vocabulário
 * paralelo ao do servidor.
 */
const PERFIS: Record<string, string> = {
  admin: 'Administrador',
  colaborador: 'Colaborador',
  operador: 'Operador',
  motorista: 'Motorista',
};

export const lPerfil = (p: string | undefined): string => (p ? PERFIS[p] ?? p : '');
