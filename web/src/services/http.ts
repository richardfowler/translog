import { getToken, remToken } from './armazenamento';

/**
 * Camada HTTP. Porte fiel da função `req` de frontend/js/api.js.
 *
 * O tratamento de erro aqui NÃO é genérico — ele reproduz uma regra específica
 * do sistema, comentada no arquivo original e que precisa sobreviver:
 *
 *   Um 401 significa duas coisas bem diferentes.
 *   a) a sessão acabou de verdade (token expirado, conta desativada). O
 *      servidor marca esses casos com `sessao_invalida`; aí sim vale limpar e
 *      recarregar a página.
 *   b) uma checagem falhou DENTRO de uma ação (código 2FA errado, senha atual
 *      incorreta). Antes esses casos também derrubavam a sessão e recarregavam
 *      a página, apagando o que a pessoa estava fazendo. Não podem derrubar.
 *
 * O corpo do erro viaja junto em `.dados` porque às vezes ele traz o que a tela
 * precisa para se recuperar sozinha (ex: o id da solicitação que já estava
 * aberta).
 */

const BASE = '/api';

export class ErroApi extends Error {
  status?: number;
  dados?: Record<string, unknown>;

  constructor(mensagem: string, status?: number, dados?: Record<string, unknown>) {
    super(mensagem);
    this.name = 'ErroApi';
    this.status = status;
    this.dados = dados;
  }
}

/**
 * Avisa o app inteiro de que o servidor está fora do ar.
 *
 * Por evento, e não por estado: quem descobre é esta camada, que não conhece
 * React; quem reage é a raiz do app, que troca a tela inteira pela de
 * indisponibilidade. Qualquer requisição de qualquer tela pode ser a primeira
 * a perceber.
 */
export const EVENTO_INDISPONIVEL = 'translog:indisponivel';

/** Marca "a resposta não era JSON" sem confundir com um corpo `{}` de verdade. */
const SEM_JSON = Symbol('sem-json');

type Metodo = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

/**
 * Ponto único onde a sessão é encerrada por decisão do servidor.
 *
 * O app Vanilla fazia `location.reload()`. Mantido: recarregar limpa qualquer
 * estado de tela pela raiz, que é o comportamento seguro quando o servidor diz
 * que a sessão não vale mais. O AuthContext não precisa participar disso.
 */
function encerrarSessaoERecarregar(): void {
  remToken();
  location.reload();
}

export async function req<T = unknown>(
  metodo: Metodo,
  caminho: string,
  corpo: unknown = null
): Promise<T> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  const token = getToken();
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const opts: RequestInit = { method: metodo, headers };
  // `if (corpo)` e não `!= null`: é o teste do original, e ele importa —
  // corpo vazio/0/'' não vira body, como sempre foi.
  if (corpo) opts.body = JSON.stringify(corpo);

  const res = await fetch(BASE + caminho, opts);
  const bruto: unknown = await res.json().catch(() => SEM_JSON);
  const dados = (bruto === SEM_JSON || bruto === null ? {} : bruto) as Record<string, unknown>;

  const mensagem = typeof dados.erro === 'string' ? dados.erro : undefined;

  // Servidor fora do ar. Dois jeitos de chegar aqui: o nosso backend dizendo
  // com todas as letras (`indisponivel`, quando sobe sem banco), ou o proxy do
  // provedor respondendo no lugar dele — 502/503/504 com uma página HTML, sem
  // JSON nenhum, que é o que acontece quando o processo nem está de pé.
  if (dados.indisponivel === true || ([502, 503, 504].includes(res.status) && bruto === SEM_JSON)) {
    window.dispatchEvent(new Event(EVENTO_INDISPONIVEL));
    throw new ErroApi(mensagem || 'O sistema está temporariamente fora do ar.', res.status, dados);
  }

  if (res.status === 401) {
    if (token && dados.sessao_invalida) {
      encerrarSessaoERecarregar();
      throw new ErroApi('Sessão expirada.', 401, dados);
    }
    throw new ErroApi(mensagem || 'CPF/e-mail ou senha incorretos.', 401, dados);
  }

  if (res.status === 403 && dados.sessao_invalida) {
    encerrarSessaoERecarregar();
    throw new ErroApi(mensagem || 'Acesso encerrado.', 403, dados);
  }

  if (!res.ok) {
    throw new ErroApi(mensagem || 'Erro ao comunicar com o servidor.', res.status, dados);
  }

  return dados as T;
}

export const get = <T = unknown>(caminho: string) => req<T>('GET', caminho);
export const post = <T = unknown>(caminho: string, corpo?: unknown) => req<T>('POST', caminho, corpo);
export const put = <T = unknown>(caminho: string, corpo?: unknown) => req<T>('PUT', caminho, corpo);
export const patch = <T = unknown>(caminho: string, corpo?: unknown) => req<T>('PATCH', caminho, corpo);
export const del = <T = unknown>(caminho: string) => req<T>('DELETE', caminho);

/**
 * Monta a query string do jeito que o api.js original monta:
 * `new URLSearchParams(p || {})`. Vale lembrar que isso serializa `undefined`
 * como a string "undefined" — por isso as chaves vazias são retiradas antes,
 * que era o efeito prático já obtido no Vanilla porque os filtros sempre
 * chegavam como string vazia e o backend as ignora.
 */
export type ParametrosQuery = Record<string, string | number | boolean | null | undefined>;

export function query(params?: ParametrosQuery): string {
  if (!params) return '';
  const limpos: Record<string, string> = {};
  for (const [chave, valor] of Object.entries(params)) {
    if (valor === undefined || valor === null) continue;
    limpos[chave] = String(valor);
  }
  return new URLSearchParams(limpos).toString();
}
