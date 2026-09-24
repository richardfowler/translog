/**
 * Tipos do domínio TransLog.
 *
 * Todos derivam do que o backend realmente devolve — foram lidos das rotas em
 * backend/routes/ e do schema em backend/db/schema.js, não inventados. Nomes de
 * campo são exatamente os nomes das colunas/JSON: renomear aqui para "ficar
 * mais bonito em React" quebraria os contratos de API que devem ser preservados.
 */

// ── Perfis e permissões ────────────────────────────────────────────────────
// A matriz vive em backend/lib/permissoes.js e é a fonte da verdade. O menu do
// frontend é montado a partir dela (via GET /auth/me), mas quem bloqueia de
// verdade é o middleware `exigir()` em cada rota do servidor.

export type Perfil = 'admin' | 'operador' | 'colaborador' | 'motorista';

export type Recurso =
  | 'motoristas'
  | 'motoristas_excluir'
  | 'veiculos'
  | 'rotas'
  | 'feedbacks'
  | 'ocorrencias'
  | 'treinamentos'
  | 'cartoes'
  | 'operacoes'
  | 'prospeccao'
  | 'financeiro'
  | 'fechamentos'
  | 'espelhos'
  | 'tabela_valores'
  | 'operacoes_valores'
  | 'indicacoes'
  | 'indicacoes_ver'
  | 'usuarios'
  | 'seguranca'
  | 'configuracoes'
  | 'integracoes'
  | 'documentos_completos'
  | 'registros_excluir';

/** Motorista recebe `{}` do backend — ele tem o menu próprio dele. */
export type Permissoes = Partial<Record<Recurso, boolean>>;

// ── Usuário logado ─────────────────────────────────────────────────────────

export type StatusMotorista = 'pendente' | 'aprovado' | 'suspenso' | 'inativo';

/**
 * Verificação em duas etapas: onde a conta está em relação ao prazo.
 *
 * `bloqueado` é a única coisa que o servidor realmente impõe (403 com
 * `exige_2fa`). Os outros campos existem para o aviso poder dizer quanto
 * tempo falta — aviso sem prazo não muda o comportamento de ninguém.
 */
export interface SituacaoDoisFatores {
  ativo: boolean;
  pendente: boolean;
  bloqueado: boolean;
  dias_restantes?: number;
  prazo_em?: string | null;
}

/** Ciência da Política de Privacidade: o aceite é por VERSÃO do texto. */
export interface SituacaoPolitica {
  aceita: boolean;
  versao_atual: string;
  versao_aceita?: string | null;
  aceita_em?: string | null;
}

export interface UsuarioLogado {
  id: string;
  nome: string;
  email: string | null;
  perfil: Perfil;
  setor?: string | null;
  totp_ativo?: boolean;
  tutorial_visto?: boolean;
  /**
   * A situação da conta diante da obrigação de verificação em duas etapas.
   * Quem decide é o servidor; isto é o que a tela usa para avisar ou trancar.
   */
  dois_fatores?: SituacaoDoisFatores;
  politica?: SituacaoPolitica;
  permissoes?: Permissoes;
  /** Só existe quando o perfil é `motorista`. */
  status?: StatusMotorista;
  /** Campos extras que GET /auth/me acrescenta para o motorista. */
  telefone?: string | null;
  cidade_base?: string | null;
  criado_em?: string;
  ultimo_login?: string | null;
}

// ── Login ──────────────────────────────────────────────────────────────────
// POST /auth/login devolve UMA de duas formas: ou a sessão pronta, ou o pedido
// do segundo fator. É por isso que o tipo é uma união discriminada por `etapa`.

/**
 * O aparelho confiável volta como objeto, não como string — é o que
 * `registrarDispositivo()` devolve em backend/routes/auth.js. Só o `token` é
 * guardado no navegador; `expira_em` e `dias` servem para a tela avisar por
 * quanto tempo o computador fica lembrado.
 */
export interface TokenDispositivo {
  token: string;
  expira_em: string;
  dias: number;
}

export interface LoginConcluido {
  etapa?: undefined;
  token: string;
  usuario: UsuarioLogado;
  /** Presente só no passo de 2FA, e só quando "lembrar" ficou marcado. */
  dispositivo?: TokenDispositivo;
}

export interface LoginPrecisa2fa {
  etapa: '2fa';
  token_parcial: string;
  nome: string;
  dias_confianca: number;
}

export type RespostaLogin = LoginConcluido | LoginPrecisa2fa;

export function precisa2fa(r: RespostaLogin): r is LoginPrecisa2fa {
  return r.etapa === '2fa';
}

// ── 2FA ────────────────────────────────────────────────────────────────────

export interface Status2fa {
  ativo: boolean;
  ativado_em: string | null;
  codigos_restantes: number;
}

export interface DispositivoConfiavel {
  id: string;
  apelido: string | null;
  ip: string;
  criado_em: string;
  ultimo_uso: string;
  expira_em: string;
}
