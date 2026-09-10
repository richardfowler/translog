/**
 * Validações de documento brasileiras, portadas de app.js sem alteração de
 * algoritmo. São regra crítica: mudar um dígito verificador aqui deixa entrar
 * cadastro inválido ou barra cadastro legítimo. O backend valida de novo em
 * backend/lib/validacao.js — este arquivo existe para dar o aviso na hora da
 * digitação, não para substituir aquele.
 */

export function cpfValido(valor: string): boolean {
  const d = String(valor).replace(/\D/g, '');
  if (d.length !== 11 || /^(\d)\1{10}$/.test(d)) return false;
  for (let r = 0; r < 2; r++) {
    const tam = 9 + r;
    let soma = 0;
    for (let i = 0; i < tam; i++) soma += Number(d[i]) * (tam + 1 - i);
    const resto = (soma * 10) % 11;
    if ((resto === 10 ? 0 : resto) !== Number(d[tam])) return false;
  }
  return true;
}

export function cnhValida(valor: string): boolean {
  const d = String(valor).replace(/\D/g, '');
  if (d.length !== 11 || /^(\d)\1{10}$/.test(d)) return false;
  let s1 = 0;
  let s2 = 0;
  for (let i = 0; i < 9; i++) {
    const n = Number(d[i]);
    s1 += n * (9 - i);
    s2 += n * (i + 1);
  }
  const r1 = s1 % 11;
  const estourou = r1 > 9;
  const dv1 = estourou ? 0 : r1;
  let r2 = s2 % 11;
  if (estourou) r2 = r2 - 2 < 0 ? r2 + 9 : r2 - 2;
  const dv2 = r2 > 9 ? 0 : r2;
  return `${dv1}${dv2}` === d.slice(9);
}

/** Os 67 DDDs que existem no Brasil. Lista exata do app.js. */
const DDDS_VALIDOS = new Set([
  11, 12, 13, 14, 15, 16, 17, 18, 19, 21, 22, 24, 27, 28, 31, 32, 33, 34, 35, 37, 38, 41, 42, 43,
  44, 45, 46, 47, 48, 49, 51, 53, 54, 55, 61, 62, 63, 64, 65, 66, 67, 68, 69, 71, 73, 74, 75, 77,
  79, 81, 82, 83, 84, 85, 86, 87, 88, 89, 91, 92, 93, 94, 95, 96, 97, 98, 99,
]);

export function telefoneValido(valor: string): boolean {
  const d = String(valor).replace(/\D/g, '');
  if (d.length !== 10 && d.length !== 11) return false;
  if (!DDDS_VALIDOS.has(Number(d.slice(0, 2)))) return false;
  if (d.length === 11 && d[2] !== '9') return false;
  if (d.length === 10 && !'2345'.includes(d[2])) return false;
  return !/^(\d)\1+$/.test(d.length === 11 ? d.slice(3) : d.slice(2));
}

export const emailValido = (v: string): boolean =>
  /^[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}$/.test(v) && !v.includes('..');

export const cepValido = (v: string): boolean => /^\d{8}$/.test(v.replace(/\D/g, ''));

export const nomeValido = (v: string): boolean => /^[\p{L}\p{M}'’.\- ]{2,120}$/u.test(v.trim());

/** Os mesmos tipos e as mesmas mensagens do objeto VALIDADORES do app.js. */
export type TipoValidacao = 'cpf' | 'cnh' | 'email' | 'telefone' | 'cep' | 'nome';

export const VALIDADORES: Record<TipoValidacao, { teste: (v: string) => boolean; erro: string }> = {
  cpf: { teste: cpfValido, erro: 'CPF inválido — confira os dígitos.' },
  cnh: { teste: cnhValida, erro: 'Número de CNH inválido.' },
  email: { teste: emailValido, erro: 'E-mail inválido.' },
  telefone: { teste: telefoneValido, erro: 'Telefone inválido — confira o DDD.' },
  cep: { teste: cepValido, erro: 'CEP precisa ter 8 dígitos.' },
  nome: { teste: nomeValido, erro: 'Use apenas letras, espaços e hífen.' },
};

/**
 * Espelha `validarCampo(el, tipo)`: campo vazio não é erro (a obrigatoriedade é
 * checada na hora de salvar), campo preenchido e inválido devolve a mensagem.
 */
export function validarCampo(valor: string, tipo: TipoValidacao): string | null {
  const limpo = valor.trim();
  if (!limpo) return null;
  const regra = VALIDADORES[tipo];
  return regra.teste(limpo) ? null : regra.erro;
}
