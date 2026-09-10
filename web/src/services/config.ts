import { get, post } from './http';

/**
 * Integração de WhatsApp (Z-API) e painel de segurança.
 *
 * O token da Z-API volta MASCARADO do servidor ("••••1234"): quem lê a tela vê
 * que existe um token configurado sem receber o segredo. Salvar em branco
 * mantém o que já estava — mandar a máscara de volta gravaria a máscara.
 * A chamada de teste é feita pelo servidor, não pelo navegador.
 */
export interface ConfigIntegracoes {
  zapi_instance?: string;
  zapi_token?: string;
  zapi_client_token?: string;
  numero_admin?: string;
}

export const obter = () => get<ConfigIntegracoes>('/config');

export const salvar = (corpo: ConfigIntegracoes) =>
  post<{ mensagem: string }>('/config', corpo);

export const testarWhatsapp = (telefone: string) =>
  post<{ ok: boolean; data: unknown }>('/config/testar-whatsapp', { telefone });

// ── Painel de segurança (só admin) ─────────────────────────────────────────

export interface LinhaAuditoria {
  ator_nome: string | null;
  acao: string;
  detalhe: string | null;
  criado_em: string;
}

export interface PainelSeguranca {
  cripto: { ativa: boolean; algoritmo: string; senhas: string };
  usuarios: { total: number; com2fa: number };
  motoristas: { total: number; com2fa: number };
  auditoria: LinhaAuditoria[];
}
