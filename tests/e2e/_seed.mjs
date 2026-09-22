/**
 * Cria os usuários de teste, pela própria API, e devolve as credenciais.
 * Idempotente: se já existirem, segue em frente.
 */
const BASE = process.env.BASE_URL || 'http://localhost:3000';

export const ADMIN = { email: 'admin@local.test', senha: 'SenhaLocal@2025' };
export const OPERADOR = { email: 'operador@local.test', senha: 'OperadorLocal@2025' };

async function api(caminho, opts = {}) {
  const res = await fetch(BASE + caminho, {
    ...opts,
    headers: { 'Content-Type': 'application/json', ...(opts.headers || {}) },
  });
  const dados = await res.json().catch(() => ({}));
  return { status: res.status, dados };
}

export async function prepararUsuarios() {
  const login = await api('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email: ADMIN.email, senha: ADMIN.senha }),
  });
  if (!login.dados.token) throw new Error('Não consegui logar como admin: ' + JSON.stringify(login.dados));
  const token = login.dados.token;
  // Sem a ciência da Política o servidor recusa tudo com 403 `exige_politica`.
  await api('/api/auth/politica/aceitar', { method: 'POST', headers: { Authorization: 'Bearer ' + token } });

  const criar = await api('/api/auth/usuarios', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + token },
    body: JSON.stringify({
      nome: 'Operador de Teste',
      email: OPERADOR.email,
      senha: OPERADOR.senha,
      perfil: 'operador',
    }),
  });
  // 409 = já existe, o que é o esperado a partir da segunda execução.
  if (criar.status !== 201 && criar.status !== 409) {
    throw new Error('Não consegui criar o operador: ' + JSON.stringify(criar.dados));
  }
  return { token };
}
