import type { UsuarioLogado } from '@/types/dominio';

/**
 * O que o navegador guarda entre visitas.
 *
 * Porte fiel do bloco de topo de frontend/js/api.js. As três chaves e o
 * comportamento delas são regra do sistema, não detalhe de implementação:
 *
 *   tl_token       sessão. Sai no logout.
 *   tl_user        cópia do usuário para a tela montar sem esperar a rede.
 *                  Sai junto com o token.
 *   tl_dispositivo aparelho já verificado no 2FA. NÃO sai no logout — de
 *                  propósito: sair do sistema não pode fazer o computador
 *                  esquecer que já passou pela verificação em duas etapas.
 *
 * Todos os acessos são embrulhados em try/catch porque em aba anônima, com
 * cookies bloqueados ou em alguns WebViews o próprio `localStorage` lança.
 */

const CHAVE_TOKEN = 'tl_token';
const CHAVE_USER = 'tl_user';
const CHAVE_DISPOSITIVO = 'tl_dispositivo';

function ler(chave: string): string | null {
  try {
    return localStorage.getItem(chave);
  } catch {
    return null;
  }
}

function gravar(chave: string, valor: string): void {
  try {
    localStorage.setItem(chave, valor);
  } catch {
    /* sem armazenamento disponível: a sessão vale só para esta aba */
  }
}

function apagar(chave: string): void {
  try {
    localStorage.removeItem(chave);
  } catch {
    /* idem */
  }
}

export const getToken = (): string | null => ler(CHAVE_TOKEN);
export const setToken = (t: string): void => gravar(CHAVE_TOKEN, t);

export function getUser(): UsuarioLogado | null {
  const bruto = ler(CHAVE_USER);
  if (!bruto) return null;
  try {
    return JSON.parse(bruto) as UsuarioLogado;
  } catch {
    return null;
  }
}

export const setUser = (u: UsuarioLogado): void => gravar(CHAVE_USER, JSON.stringify(u));

/** Encerra a sessão. Repare que o token do aparelho sobrevive de propósito. */
export function remToken(): void {
  apagar(CHAVE_TOKEN);
  apagar(CHAVE_USER);
}

/**
 * Tokens de aparelho verificado — um por conta que já passou pelo 2FA neste
 * navegador. Era um só: a segunda conta apagava o da primeira, e a primeira
 * voltava a pedir o código em todo login. Os mais novos ficam na frente; o
 * limite de 10 só evita a lista crescer para sempre.
 */
const CHAVE_DISPOSITIVOS = 'tl_dispositivos';

export function getDispositivos(): string[] {
  const lista: string[] = [];
  try {
    const bruto = ler(CHAVE_DISPOSITIVOS);
    const salvos = bruto ? (JSON.parse(bruto) as unknown) : [];
    if (Array.isArray(salvos)) for (const t of salvos) if (typeof t === 'string') lista.push(t);
  } catch {
    /* lista corrompida: recomeça */
  }
  // O token único da versão anterior continua valendo até expirar.
  const antigo = ler(CHAVE_DISPOSITIVO);
  if (antigo && !lista.includes(antigo)) lista.push(antigo);
  return lista.slice(0, 10);
}

export function addDispositivo(t: string): void {
  const lista = [t, ...getDispositivos().filter((x) => x !== t)].slice(0, 10);
  gravar(CHAVE_DISPOSITIVOS, JSON.stringify(lista));
  apagar(CHAVE_DISPOSITIVO);
}

export function remDispositivos(): void {
  apagar(CHAVE_DISPOSITIVOS);
  apagar(CHAVE_DISPOSITIVO);
}

/**
 * "Lembrar e-mail" da tela de login. Quarta chave do sistema, gravada
 * diretamente pelo app.js original (`localStorage.setItem('tl_email', ...)`).
 * Guarda só o e-mail digitado, nunca a senha.
 */
const CHAVE_EMAIL = 'tl_email';

export const getEmailLembrado = (): string | null => ler(CHAVE_EMAIL);
export const setEmailLembrado = (email: string): void => gravar(CHAVE_EMAIL, email);
export const remEmailLembrado = (): void => apagar(CHAVE_EMAIL);

/**
 * O aceite dos Termos já dado NESTE navegador, e para qual versão do texto.
 *
 * O registro que vale é o do servidor, por conta — este aqui só evita repetir
 * a pergunta a cada login de quem já respondeu. Guarda a VERSÃO: texto novo
 * volta a perguntar, que é o ponto de ter versão.
 */
const CHAVE_TERMOS = 'tl_termos_aceitos';

export const getTermosAceitos = (): string | null => ler(CHAVE_TERMOS);
export const setTermosAceitos = (versao: string): void => gravar(CHAVE_TERMOS, versao);

/**
 * Menu lateral reduzido a ícones. Fica no navegador, e não na conta: é
 * preferência de tela — quem trabalha num monitor largo e num notebook quer
 * coisas diferentes em cada um.
 */
const CHAVE_MENU = 'tl_menu_reduzido';

export const getMenuReduzido = (): boolean => ler(CHAVE_MENU) === '1';
export const setMenuReduzido = (v: boolean): void => {
  if (v) gravar(CHAVE_MENU, '1');
  else apagar(CHAVE_MENU);
};
