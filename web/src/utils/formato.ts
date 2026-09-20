/**
 * Formatação e busca. Porte dos helpers de app.js.
 *
 * `esc`, `urlSegura` e `jsStr` do original NÃO vieram, e é de propósito: eles
 * existiam para montar HTML com `innerHTML` sem abrir XSS. Em React o texto é
 * escapado pelo próprio JSX, então `esc` e `jsStr` perdem a razão de existir.
 * `urlSegura` continua fazendo falta em um caso — `src`/`href` montados com
 * dado vindo do banco — e por isso está aqui.
 */

/** `fData('2025-03-09')` → "09/03/2025". Corta a string, não cria Date: assim
 *  uma data ISO sem hora não escorrega um dia por causa de fuso. */
export function fData(d: string | null | undefined): string {
  if (!d) return '–';
  const [y, m, dd] = String(d).slice(0, 10).split('-');
  return dd && m && y ? `${dd}/${m}/${y}` : '–';
}

/**
 * `mesPorExtenso('2026-08')` → "agosto de 2026".
 *
 * A competência viaja como "AAAA-MM" porque é assim que ela ordena e compara
 * sem ambiguidade; para ler, ninguém diz "dois mil e vinte e seis traço oito".
 * Montado por índice, e não por `Date`: "2026-08" virando Date é dia 1º em
 * UTC, que no Brasil volta como julho.
 */
const MESES = [
  'janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho',
  'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro',
];

export function mesPorExtenso(ref: string | null | undefined): string {
  const s = String(ref ?? '');
  if (!/^\d{4}-\d{2}$/.test(s)) return s || '–';
  const [ano, mes] = s.split('-');
  return `${MESES[Number(mes) - 1] ?? mes} de ${ano}`;
}

/** `fDataH` do original: data e hora no formato brasileiro. */
export function fDataHora(d: string | null | undefined): string {
  if (!d) return '–';
  return new Date(d).toLocaleString('pt-BR');
}

/** "agora", "há 12 min", "há 3h", "ontem" e daí em diante a data cheia. */
export function fQuando(iso: string): string {
  const d = new Date(iso);
  const min = Math.floor((Date.now() - d.getTime()) / 60000);
  if (min < 1) return 'agora';
  if (min < 60) return `há ${min} min`;
  if (min < 1440) return `há ${Math.floor(min / 60)}h`;
  if (min < 2880) return 'ontem';
  return fData(iso);
}

/**
 * Só passam imagens embutidas, http(s) e caminhos do próprio site.
 * `javascript:`, `vbscript:`, `data:text/html` e afins voltam vazios.
 * Usado onde um `src` ou `href` é montado com valor vindo do banco.
 */
export function urlSegura(u: string | null | undefined): string {
  const s = String(u || '').trim();
  if (!s) return '';
  if (/^data:image\/(png|jpe?g|gif|webp|avif);base64,[A-Za-z0-9+/=\s]+$/i.test(s)) return s;
  if (/^https?:\/\//i.test(s) || /^\/[^/]/.test(s)) return s.replace(/["'<>`\s]/g, '');
  return '';
}

/** Sem acento, sem caixa, sem espaço nas pontas. */
export const normalizar = (s: unknown): string =>
  String(s || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();

/**
 * Busca sem acento e sem pontuação: "jose" acha "José", "44465886802" acha o
 * CPF formatado. Mesma regra do `casaBusca` do app.js, inclusive o piso de 3
 * dígitos antes de tentar casar por número.
 */
export function casaBusca(
  m: { nome?: string | null; cpf?: string | null; telefone?: string | null },
  termo: string
): boolean {
  if (!termo) return true;
  const digitos = termo.replace(/\D/g, '');
  if (digitos && digitos.length >= 3) {
    const alvo = String((m.cpf || '') + (m.telefone || '')).replace(/\D/g, '');
    if (alvo.includes(digitos)) return true;
  }
  return normalizar(m.nome).includes(termo);
}
