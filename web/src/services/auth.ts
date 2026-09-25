import { get, post, patch, del } from './http';
import { getDispositivos } from './armazenamento';
import type {
  DispositivoConfiavel,
  Perfil,
  RespostaLogin,
  Status2fa,
  UsuarioLogado,
} from '@/types/dominio';

/**
 * Endpoints de /api/auth. Um a um, os mesmos caminhos e os mesmos corpos do
 * frontend/js/api.js — nenhum contrato foi alterado.
 */

// ── Login ──────────────────────────────────────────────────────────────────

/**
 * Os tokens de aparelho vão junto no login: são eles que permitem pular a
 * verificação em duas etapas neste navegador (um por conta que já verificou
 * aqui). Lidos na hora da chamada, porque podem ter acabado de ser gravados.
 */
export const login = (email: string, senha: string) =>
  post<RespostaLogin>('/auth/login', { email, senha, dispositivos: getDispositivos() });

export const login2fa = (token_parcial: string, codigo: string, lembrar = true) =>
  post<RespostaLogin>('/auth/login/2fa', { token_parcial, codigo, lembrar });

/**
 * Login pela Microsoft com 2FA ligado: tenta entrar só com o aparelho já
 * verificado, sem código. Se não houver aparelho válido, o servidor recusa
 * e a tela pede o código normalmente.
 */
export const login2faPorDispositivo = (token_parcial: string) =>
  post<RespostaLogin>('/auth/login/2fa', { token_parcial, dispositivos: getDispositivos() });

export const meuPerfil = () => get<{ usuario: UsuarioLogado }>('/auth/me');

export const trocarSenha = (corpo: { senha_atual: string; senha_nova: string; codigo?: string }) =>
  patch<{ mensagem?: string }>('/auth/me/senha', corpo);

export const esqueciSenha = (corpo: { email: string }) =>
  post<{ mensagem?: string }>('/auth/esqueci-senha', corpo);

/** Troca a senha com o token do link que chegou no e-mail. */
export const redefinirSenha = (corpo: { token: string; senha_nova: string }) =>
  post<{ mensagem?: string }>('/auth/redefinir-senha', corpo);

// ── Tutorial de primeiro acesso ────────────────────────────────────────────
// Guardado no banco e não no navegador: a pessoa troca de computador e o
// sistema continua sabendo que ela já viu.

export const tutorialVisto = () => post<{ ok: boolean }>('/auth/me/tutorial-visto');
export const tutorialRefazer = () => post<{ ok: boolean }>('/auth/me/tutorial-refazer');

// ── Aparelhos confiáveis ───────────────────────────────────────────────────

export const dispositivos = () => get<DispositivoConfiavel[]>('/auth/dispositivos');

/** O id pode ser `'todos'` — é o caminho de "perdi o notebook". */
export const esquecerDispositivo = (id: string) =>
  del<{ mensagem: string }>(`/auth/dispositivos/${id}`);

// ── Verificação em duas etapas ─────────────────────────────────────────────

export const status2fa = () => get<Status2fa>('/auth/2fa/status');

export const iniciar2fa = () =>
  post<{ segredo: string; qr: string; otpauth?: string }>('/auth/2fa/iniciar');

export const ativar2fa = (codigo: string) =>
  post<{ codigos_recuperacao: string[]; mensagem?: string }>('/auth/2fa/ativar', { codigo });

export const desativar2fa = (senha: string, codigo: string) =>
  post<{ mensagem?: string }>('/auth/2fa/desativar', { senha, codigo });

export const aceitarPolitica = () =>
  post<{ aceita: boolean; versao_atual: string; aceita_em: string }>('/auth/politica/aceitar');

export const reset2fa = (tipo: 'usuario' | 'motorista', id: string) =>
  post<{ mensagem?: string }>(`/auth/2fa/reset/${tipo}/${id}`);

// ── Microsoft SSO ──────────────────────────────────────────────────────────
// Sem MS_CLIENT_ID no ambiente o backend responde `ativo: false` e o botão nem
// aparece na tela de login.

export const msStatus = () => get<{ enabled: boolean }>('/auth/microsoft/status');

// ── Painel de segurança (admin) ────────────────────────────────────────────

export const painelSeguranca = () => get<import('./config').PainelSeguranca>('/auth/seguranca');

// ── Convites e registro ────────────────────────────────────────────────────

export const convite = (token: string) =>
  get<{ email: string; perfil: Perfil; setor?: string | null }>(`/auth/convite/${token}`);

export const convidar = (email: string, perfil: Perfil, setor?: string | null) =>
  post<{ link: string; token?: string }>('/auth/convidar', { email, perfil, setor });

export const registrar = (corpo: Record<string, unknown>) =>
  post<RespostaLogin>('/auth/registrar', corpo);

export const conviteMotorista = (token: string) =>
  get<Record<string, unknown>>(`/auth/convite-motorista/${token}`);

export const convidarMotorista = (corpo: Record<string, unknown>) =>
  post<{ link: string }>('/auth/convidar-motorista', corpo);

export const convitesMotorista = () => get<Record<string, unknown>[]>('/auth/convites-motorista');

export const cancelarConviteMot = (id: string) =>
  del<{ mensagem?: string }>(`/auth/convites-motorista/${id}`);

export const registrarMotorista = (corpo: Record<string, unknown>) =>
  post<RespostaLogin>('/auth/registrar-motorista', corpo);

// ── Usuários internos ──────────────────────────────────────────────────────

export interface UsuarioSistema {
  id: string;
  nome: string;
  email: string;
  perfil: Perfil;
  setor: string | null;
  ativo: boolean;
  totp_ativo?: boolean;
  bloqueado_ate?: string | null;
  criado_em?: string;
  ultimo_login?: string | null;
}

export const usuarios = () => get<UsuarioSistema[]>('/auth/usuarios');

export const criarUsuario = (corpo: Record<string, unknown>) =>
  post<UsuarioSistema>('/auth/usuarios', corpo);

export const editarUsuario = (id: string, corpo: Record<string, unknown>) =>
  patch<UsuarioSistema>(`/auth/usuarios/${id}`, corpo);

export const senhaUsuario = (id: string, senha_nova: string) =>
  patch<{ mensagem?: string }>(`/auth/usuarios/${id}/senha`, { senha_nova });

export const excluirUsuario = (id: string) => del<{ mensagem?: string }>(`/auth/usuarios/${id}`);
