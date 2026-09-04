// backend/lib/validacao.js — validação de entrada, do lado do servidor
//
// Regra da casa: nada entra no banco sem passar por aqui. O navegador valida
// junto só para dar retorno rápido ao usuário; a checagem que vale é esta,
// porque a do navegador qualquer um contorna.

// ── Limpeza de texto ──────────────────────────────────────
// Tira caracteres de controle (inclusive os invisíveis que às vezes vêm de
// copiar/colar do Word), normaliza espaços e corta no tamanho máximo.
function limpar(valor, max = 200) {
  if (valor === null || valor === undefined) return '';
  return String(valor)
    .replace(/[\u0000-\u001F\u007F-\u009F\u200B-\u200D\uFEFF]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, max);
}

const digitos = v => String(v || '').replace(/\D/g, '');

// ── CPF ───────────────────────────────────────────────────
// Confere os dois dígitos verificadores. Rejeita as sequências repetidas
// (111.111.111-11 e afins), que passam na conta mas não existem na Receita.
function validarCPF(valor) {
  const d = digitos(valor);
  if (d.length !== 11) return false;
  if (/^(\d)\1{10}$/.test(d)) return false;
  for (let rodada = 0; rodada < 2; rodada++) {
    const tam = 9 + rodada;
    let soma = 0;
    for (let i = 0; i < tam; i++) soma += Number(d[i]) * (tam + 1 - i);
    const resto = (soma * 10) % 11;
    if ((resto === 10 ? 0 : resto) !== Number(d[tam])) return false;
  }
  return true;
}

// ── CNH ───────────────────────────────────────────────────
// Algoritmo do Denatran: 9 dígitos base + 2 verificadores.
//   DV1: pesos 9..1, mod 11; se der 10, DV1 = 0 e marca "estourou".
//   DV2: pesos 1..9, mod 11; se estourou, desconta 2 (ou soma 9 quando ficaria
//        negativo); se o resultado passar de 9, vira 0.
// Conferido contra o caso 225227915 → verificadores "08".
function digitosVerificadoresCNH(base) {
  let soma1 = 0, soma2 = 0;
  for (let i = 0; i < 9; i++) {
    const n = Number(base[i]);
    soma1 += n * (9 - i);
    soma2 += n * (i + 1);
  }
  const r1 = soma1 % 11;
  const estourou = r1 > 9;
  const dv1 = estourou ? 0 : r1;

  let r2 = soma2 % 11;
  if (estourou) r2 = (r2 - 2 < 0) ? r2 + 9 : r2 - 2;
  const dv2 = r2 > 9 ? 0 : r2;

  return `${dv1}${dv2}`;
}

function validarCNH(valor) {
  const d = digitos(valor);
  if (d.length !== 11) return false;
  if (/^(\d)\1{10}$/.test(d)) return false;
  return digitosVerificadoresCNH(d.slice(0, 9)) === d.slice(9);
}

const CATEGORIAS_CNH = ['A','B','AB','C','AC','D','AD','E','AE'];
const validarCategoriaCNH = v => CATEGORIAS_CNH.includes(String(v || '').toUpperCase().trim());

// ── E-mail ────────────────────────────────────────────────
const RE_EMAIL = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}$/;
function validarEmail(valor) {
  const s = limpar(valor, 254).toLowerCase();
  return s.length >= 6 && s.length <= 254 && RE_EMAIL.test(s) && !s.includes('..');
}

// ── Telefone brasileiro ───────────────────────────────────
// 10 dígitos (fixo) ou 11 (celular, que precisa começar com 9 depois do DDD).
// DDD conferido contra a lista real da Anatel — 20, 23, 25, 26… não existem.
const DDDS = new Set([
  11,12,13,14,15,16,17,18,19, 21,22,24,27,28,
  31,32,33,34,35,37,38, 41,42,43,44,45,46,47,48,49,
  51,53,54,55, 61,62,63,64,65,66,67,68,69,
  71,73,74,75,77,79, 81,82,83,84,85,86,87,88,89,
  91,92,93,94,95,96,97,98,99,
]);
function validarTelefone(valor) {
  const d = digitos(valor);
  if (d.length !== 10 && d.length !== 11) return false;
  if (!DDDS.has(Number(d.slice(0, 2)))) return false;
  if (d.length === 11 && d[2] !== '9') return false;
  if (d.length === 10 && !'2345'.includes(d[2])) return false;  // fixo começa com 2-5
  // Rejeita o número "de mentira" (99999-9999, 3333-3333): olha só a parte do
  // assinante, ignorando o DDD e o 9 do celular.
  const assinante = d.length === 11 ? d.slice(3) : d.slice(2);
  if (/^(\d)\1+$/.test(assinante)) return false;
  return true;
}

// ── CEP ───────────────────────────────────────────────────
const validarCEP = v => /^\d{8}$/.test(digitos(v)) && !/^(\d)\1{7}$/.test(digitos(v));

// ── Placa ─────────────────────────────────────────────────
// Aceita o padrão antigo (ABC1234) e o Mercosul (ABC1D23).
function validarPlaca(valor) {
  const p = String(valor || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  return /^[A-Z]{3}\d{4}$/.test(p) || /^[A-Z]{3}\d[A-Z]\d{2}$/.test(p);
}
const normalizarPlaca = v => String(v || '').toUpperCase().replace(/[^A-Z0-9]/g, '');

// ── Datas ─────────────────────────────────────────────────
// Confere que a data existe de verdade (31/02 não passa) e que cai numa faixa
// plausível — validade de CNH em 1970 ou em 2199 é erro de digitação.
function validarData(valor, { minAnos = -60, maxAnos = 30 } = {}) {
  const s = String(valor || '').slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const [a, m, d] = s.split('-').map(Number);
  const dt = new Date(Date.UTC(a, m - 1, d));
  if (dt.getUTCFullYear() !== a || dt.getUTCMonth() !== m - 1 || dt.getUTCDate() !== d) return false;
  const hoje = new Date();
  const min = new Date(Date.UTC(hoje.getUTCFullYear() + minAnos, 0, 1));
  const max = new Date(Date.UTC(hoje.getUTCFullYear() + maxAnos, 11, 31));
  return dt >= min && dt <= max;
}

// ── Senha ─────────────────────────────────────────────────
// Mínimo 8, com letra e número. Bloqueia as senhas óbvias que aparecem em
// qualquer lista de ataque — não adianta exigir símbolo se a senha é "Senha123".
const SENHAS_PROIBIDAS = new Set([
  'senha123','12345678','123456789','1234567890','password','password1','qwerty123',
  'admin123','translog','nexway123','abc12345','11111111','motorista','logistica',
]);
function validarSenha(valor) {
  const s = String(valor || '');
  if (s.length < 8 || s.length > 128) return { ok: false, erro: 'A senha precisa ter entre 8 e 128 caracteres.' };
  if (!/[A-Za-zÀ-ÿ]/.test(s) || !/\d/.test(s)) return { ok: false, erro: 'A senha precisa ter pelo menos uma letra e um número.' };
  if (SENHAS_PROIBIDAS.has(s.toLowerCase())) return { ok: false, erro: 'Essa senha é fácil demais de adivinhar. Escolha outra.' };
  if (/^(\d)\1+$/.test(s) || /^(.)\1+$/.test(s)) return { ok: false, erro: 'A senha não pode ser um caractere repetido.' };
  return { ok: true };
}

// ── Dinheiro e números ────────────────────────────────────
function validarDinheiro(valor, { min = 0, max = 9999999 } = {}) {
  const n = Number(String(valor).replace(',', '.'));
  return Number.isFinite(n) && n >= min && n <= max;
}
const validarUUID = v => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(v || ''));

// ── Runner de regras ──────────────────────────────────────
// Uso:
//   const { ok, erros, dados } = validar(req.body, {
//     nome:     { obrigatorio: true, tipo: 'nome', max: 120 },
//     cpf:      { obrigatorio: true, tipo: 'cpf' },
//     email:    { tipo: 'email' },
//   });
// Devolve `dados` já limpo e normalizado — é isso que vai para o SQL, nunca o
// req.body cru.
const TIPOS = {
  texto:     { teste: () => true,          normaliza: (v, r) => limpar(v, r.max || 200) },
  nome:      { teste: v => /^[\p{L}\p{M}'’.\- ]{2,120}$/u.test(v), erro: 'Use apenas letras, espaços e hífen.',
               normaliza: (v, r) => limpar(v, r.max || 120) },
  cpf:       { teste: validarCPF,          erro: 'CPF inválido — confira os dígitos.',        normaliza: digitos },
  cnh:       { teste: validarCNH,          erro: 'Número de CNH inválido.',                   normaliza: digitos },
  categoria_cnh: { teste: validarCategoriaCNH, erro: 'Categoria de CNH inválida.',            normaliza: v => String(v).toUpperCase().trim() },
  email:     { teste: validarEmail,        erro: 'E-mail inválido.',                          normaliza: v => limpar(v, 254).toLowerCase() },
  telefone:  { teste: validarTelefone,     erro: 'Telefone inválido — use DDD + número.',     normaliza: digitos },
  cep:       { teste: validarCEP,          erro: 'CEP inválido.',                             normaliza: digitos },
  placa:     { teste: validarPlaca,        erro: 'Placa inválida.',                           normaliza: normalizarPlaca },
  data:      { teste: v => validarData(v), erro: 'Data inválida.',                            normaliza: v => String(v).slice(0, 10) },
  data_futura: { teste: v => validarData(v, { minAnos: 0, maxAnos: 30 }), erro: 'A data precisa ser futura.', normaliza: v => String(v).slice(0, 10) },
  dinheiro:  { teste: validarDinheiro,     erro: 'Valor inválido.',                           normaliza: v => Number(String(v).replace(',', '.')) },
  uuid:      { teste: validarUUID,         erro: 'Identificador inválido.',                   normaliza: v => String(v).trim() },
  inteiro:   { teste: v => /^-?\d+$/.test(String(v).trim()), erro: 'Precisa ser um número inteiro.', normaliza: v => parseInt(v, 10) },
};

function validar(corpo, regras) {
  const erros = {};
  const dados = {};
  const fonte = corpo && typeof corpo === 'object' ? corpo : {};

  for (const [campo, regra] of Object.entries(regras)) {
    const bruto = fonte[campo];
    const vazio = bruto === undefined || bruto === null || String(bruto).trim() === '';

    if (vazio) {
      if (regra.obrigatorio) erros[campo] = regra.mensagem || 'Campo obrigatório.';
      else if (campo in fonte) dados[campo] = null;
      continue;
    }

    const tipo = TIPOS[regra.tipo] || TIPOS.texto;
    const valor = tipo.normaliza(bruto, regra);

    if (!tipo.teste(valor, regra)) { erros[campo] = regra.mensagem || tipo.erro || 'Valor inválido.'; continue; }
    if (regra.opcoes && !regra.opcoes.includes(valor)) { erros[campo] = regra.mensagem || 'Opção inválida.'; continue; }
    if (regra.min !== undefined && String(valor).length < regra.min) { erros[campo] = `Mínimo de ${regra.min} caracteres.`; continue; }

    dados[campo] = valor;
  }

  const lista = Object.entries(erros).map(([c, m]) => `${c}: ${m}`);
  return {
    ok: lista.length === 0,
    erros,
    // Uma frase só, pronta para o toast — sem despejar JSON na cara do usuário.
    mensagem: lista.length ? Object.values(erros)[0] : null,
    dados,
  };
}

module.exports = {
  limpar, digitos,
  validarCPF, validarCNH, validarCategoriaCNH, validarEmail, validarTelefone,
  validarCEP, validarPlaca, normalizarPlaca, validarData, validarSenha,
  validarDinheiro, validarUUID, validar, CATEGORIAS_CNH,
};
