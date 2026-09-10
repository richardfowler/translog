/**
 * Máscaras de digitação.
 *
 * Porte de `mascaraCpf`, `mascaraTel` e `mascaraCep` do app.js. Lá elas
 * recebiam o elemento e escreviam em `el.value`; aqui recebem e devolvem
 * string, para poderem ser usadas em `onChange` de input controlado. As
 * expressões regulares e os limites de dígitos são idênticos — mudar
 * qualquer uma delas mudaria o que o backend recebe.
 */

export function mascaraCpf(valor: string): string {
  const d = valor.replace(/\D/g, '').slice(0, 11);
  return d
    .replace(/(\d{3})(\d)/, '$1.$2')
    .replace(/(\d{3})(\d)/, '$1.$2')
    .replace(/(\d{3})(\d{1,2})$/, '$1-$2');
}

export function mascaraTelefone(valor: string): string {
  const d = valor.replace(/\D/g, '').slice(0, 11);
  return d.length <= 10
    ? d.replace(/(\d{2})(\d{4})(\d{0,4})/, '($1) $2-$3')
    : d.replace(/(\d{2})(\d{5})(\d{0,4})/, '($1) $2-$3');
}

export function mascaraCep(valor: string): string {
  const d = valor.replace(/\D/g, '').slice(0, 8);
  return d.length > 5 ? `${d.slice(0, 5)}-${d.slice(5)}` : d;
}

/** Só os dígitos — o que quase todo endpoint espera receber de fato. */
export const digitos = (valor: string): string => String(valor ?? '').replace(/\D/g, '');

/** `moeda(1234.5)` → "R$ 1.234,50". Mesmo formatador do app.js. */
export const moeda = (n: number | null | undefined): string =>
  new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(n || 0);
