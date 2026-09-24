import { useCallback, useEffect, useMemo, useState } from 'react';

import { CampoSelect, CampoTexto } from '@/components/ui/Campo';
import { CampoSenha } from '@/components/ui/CampoSenha';
import { Badge, Tag, Vazio } from '@/components/ui/Estado';
import { Confirmacao, Modal } from '@/components/ui/Modal';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import * as authApi from '@/services/auth';
import type { UsuarioSistema } from '@/services/auth';
import * as configApi from '@/services/config';
import type { PainelSeguranca } from '@/services/config';
import type { Perfil } from '@/types/dominio';
import { copiarTexto } from '@/utils/area-transferencia';
import { fDataHora, normalizar } from '@/utils/formato';
import { senhaAleatoria } from '@/utils/senha';
import { Bloco2fa, BlocoDispositivos } from './Seguranca';
import { Icone } from '@/components/layout/Icone';

/**
 * Configurações do escritório.
 *
 * Blocos: WhatsApp (Z-API), segurança da própria conta, computadores
 * lembrados, segurança do sistema, cadastro de usuário e lista de usuários.
 *
 * Os blocos marcados `.somente-admin` no HTML antigo aparecem aqui conforme a
 * permissão real: integrações e usuários são de admin, e o painel de
 * segurança também. Segurança da própria conta é de todo mundo.
 */

const NOMES_PERFIL: Record<string, string> = {
  admin: 'Admin',
  operador: 'Operador',
  colaborador: 'Colaborador',
};

const NOMES_SETOR: Record<string, string> = {
  operacao: 'Operação',
  captacao: 'Captação',
  financeiro: 'Financeiro',
};

const NOMES_ACAO: Record<string, string> = {
  login: 'entrou no sistema',
  usuario_criado: 'criou usuário',
  usuario_alterado: 'alterou usuário',
  usuario_excluido: 'excluiu usuário',
  senha_alterada: 'trocou a própria senha',
  senha_redefinida_pelo_admin: 'redefiniu senha de usuário',
  senha_motorista_definida: 'definiu senha de motorista',
  convite_gerado: 'gerou convite',
  motorista_criado: 'cadastrou motorista',
  status_motorista_alterado: 'mudou status de motorista',
  consultou_ficha_motorista: 'abriu ficha de motorista',
  exportou_csv_motoristas: 'exportou a planilha de motoristas',
  exportou_planilha: 'exportou dados para Excel',
  feedback_excluido: 'excluiu um feedback',
  ocorrencia_excluida: 'excluiu uma ocorrência',
  rota_aceita: 'aceitou uma rota',
  rota_recusada: 'recusou uma rota',
  '2fa_ativado': 'ativou duas etapas',
  '2fa_desativado': 'desligou duas etapas',
  '2fa_resetado_pelo_admin': 'resetou duas etapas de alguém',
  '2fa_codigo_recuperacao_usado': 'usou código de recuperação',
};

export function ConfigEscritorio() {
  const { usuario, pode } = useAuth();
  const ehAdmin = usuario?.perfil === 'admin';

  return (
    <section className="sec ativa">
      <h2 className="titulo">Configurações</h2>

      {pode('integracoes') && <BlocoWhatsapp />}

      <div className="bloco">
        <div className="bloco-titulo"><Icone nome="lock" /> Segurança da minha conta</div>
        <Bloco2fa />
      </div>

      <div className="bloco">
        <div className="bloco-titulo"><Icone nome="laptop" /> Computadores lembrados</div>
        <BlocoDispositivos />
      </div>

      {ehAdmin && (
        <div className="bloco">
          <div className="bloco-titulo"><Icone nome="shield" /> Segurança do sistema</div>
          <PainelDeSeguranca />
        </div>
      )}

      {ehAdmin && <BlocoUsuarios />}
    </section>
  );
}

// ── WhatsApp (Z-API) ───────────────────────────────────────────────────────

function BlocoWhatsapp() {
  const [instancia, setInstancia] = useState('');
  const [token, setToken] = useState('');
  const [clientToken, setClientToken] = useState('');
  const [numero, setNumero] = useState('');
  const [resultado, setResultado] = useState<{ tipo: string; texto: string } | null>(null);

  useEffect(() => {
    let vivo = true;
    configApi
      .obter()
      .then((cfg) => {
        if (!vivo) return;
        // O token volta mascarado do servidor e NÃO é carregado no campo: em
        // branco, ele não é enviado e o valor guardado continua valendo.
        // Preenchê-lo com a máscara gravaria a máscara como token.
        if (cfg.zapi_instance) setInstancia(cfg.zapi_instance);
        if (cfg.numero_admin) setNumero(cfg.numero_admin);
      })
      .catch(() => {});
    return () => {
      vivo = false;
    };
  }, []);

  async function salvar() {
    try {
      await configApi.salvar({
        zapi_instance: instancia.trim(),
        zapi_token: token.trim() || undefined,
        zapi_client_token: clientToken.trim() || undefined,
        numero_admin: numero.trim() || undefined,
      });
      setResultado({ tipo: 'ok', texto: 'Configuração salva!' });
    } catch (e) {
      setResultado({ tipo: 'erro', texto: `${e instanceof Error ? e.message : e}` });
    }
  }

  async function testar() {
    setResultado({ tipo: 'aviso', texto: '⏳ Enviando…' });
    try {
      const r = await configApi.testarWhatsapp(numero);
      setResultado(
        r.ok
          ? { tipo: 'ok', texto: 'Mensagem enviada!' }
          : { tipo: 'erro', texto: `Falha: ${JSON.stringify(r)}` }
      );
    } catch (e) {
      setResultado({ tipo: 'erro', texto: `${e instanceof Error ? e.message : e}` });
    }
  }

  return (
    <div className="bloco">
      <div className="bloco-titulo"><Icone nome="smartphone" /> WhatsApp (Z-API)</div>

      <CampoTexto
        id="cfg-inst"
        label="Instance ID"
        placeholder="3A123ABCD"
        value={instancia}
        onChange={(e) => setInstancia(e.target.value)}
      />

      <div className="campo">
        <label htmlFor="cfg-tok">Token</label>
        <CampoSenha
          id="cfg-tok"
          placeholder="Deixe em branco para manter o token atual"
          value={token}
          onChange={(e) => setToken(e.target.value)}
        />
      </div>

      <CampoTexto
        id="cfg-ctok"
        label="Client Token"
        value={clientToken}
        onChange={(e) => setClientToken(e.target.value)}
      />

      <CampoTexto
        id="cfg-num"
        label="Número Admin (5511...)"
        type="tel"
        placeholder="5511999998888"
        value={numero}
        onChange={(e) => setNumero(e.target.value)}
      />

      <div className="linha-botoes">
        <button type="button" className="btn primario sm" onClick={() => void salvar()}>
          <Icone nome="save" tamanho={15} /> Salvar
        </button>
        <button type="button" className="btn outline sm" onClick={() => void testar()}>
          <Icone nome="send" tamanho={15} /> Testar WhatsApp
        </button>
      </div>

      {resultado && (
        <div id="cfg-res" className={`alerta ${resultado.tipo} margem-topo`}>
          {resultado.texto}
        </div>
      )}
    </div>
  );
}

// ── Painel de segurança ────────────────────────────────────────────────────

function PainelDeSeguranca() {
  const [dados, setDados] = useState<PainelSeguranca | null>(null);
  const [erro, setErro] = useState('');

  useEffect(() => {
    let vivo = true;
    authApi
      .painelSeguranca()
      .then((d) => vivo && setDados(d))
      .catch((e: unknown) => {
        if (vivo) setErro(e instanceof Error ? e.message : 'Não consegui carregar.');
      });
    return () => {
      vivo = false;
    };
  }, []);

  if (erro) return <div className="alerta erro">{erro}</div>;
  if (!dados) return <p className="texto-secundario">Carregando…</p>;

  const pct = (t: { total: number; com2fa: number }) =>
    t.total ? Math.round((t.com2fa / t.total) * 100) : 0;

  return (
    <>
      <div className="card-meta margem-baixo-media">
        <Tag cor={dados.cripto.ativa ? 'lima' : 'verm'}>
          {dados.cripto.ativa
            ? <><Icone nome="lock" tamanho={12} /> Dados cifrados ({dados.cripto.algoritmo})</>
            : <><Icone nome="alert-triangle" tamanho={12} /> Dados em texto puro — defina DADOS_SECRET</>}
        </Tag>
        <Tag cor="lima"><Icone nome="key-round" tamanho={12} /> Senhas em {dados.cripto.senhas}</Tag>
        <Tag cor={pct(dados.usuarios) === 100 ? 'lima' : 'lar'}>
          <Icone nome="user" tamanho={12} /> {dados.usuarios.com2fa}/{dados.usuarios.total} usuários com 2FA
        </Tag>
        <Tag cor={pct(dados.motoristas) === 100 ? 'lima' : 'lar'}>
          <Icone nome="truck" tamanho={12} /> {dados.motoristas.com2fa}/{dados.motoristas.total} motoristas com 2FA
        </Tag>
      </div>

      <div className="bloco-titulo margem-baixo-menor">Últimas ações registradas</div>

      <div className="lista-auditoria">
        {dados.auditoria.length === 0 ? (
          <p className="texto-secundario">Nada registrado ainda.</p>
        ) : (
          dados.auditoria.map((l, i) => (
            <div className="linha-auditoria" key={`${l.criado_em}-${i}`}>
              <strong>{l.ator_nome || 'sistema'}</strong> {NOMES_ACAO[l.acao] || l.acao}
              {l.detalhe ? ` — ${l.detalhe}` : ''}
              <span className="txt-muted"> · {fDataHora(l.criado_em)}</span>
            </div>
          ))
        )}
      </div>
    </>
  );
}

// ── Usuários ───────────────────────────────────────────────────────────────

function BlocoUsuarios() {
  const toast = useToast();

  const [lista, setLista] = useState<UsuarioSistema[] | null>(null);
  const [erroLista, setErroLista] = useState('');
  const [busca, setBusca] = useState('');
  const [editando, setEditando] = useState<UsuarioSistema | null>(null);

  const carregar = useCallback(async () => {
    setErroLista('');
    try {
      setLista(await authApi.usuarios());
    } catch (e) {
      setErroLista(e instanceof Error ? e.message : 'Não consegui carregar os usuários.');
      setLista([]);
    }
  }, []);

  useEffect(() => {
    void carregar();
  }, [carregar]);

  const visiveis = useMemo(() => {
    if (!lista) return null;
    const termo = normalizar(busca);
    if (!termo) return lista;
    return lista.filter(
      (u) =>
        normalizar(u.nome).includes(termo) ||
        normalizar(u.email).includes(termo) ||
        normalizar(NOMES_PERFIL[u.perfil] || u.perfil).includes(termo) ||
        normalizar(NOMES_SETOR[u.setor ?? ''] || u.setor || '').includes(termo)
    );
  }, [lista, busca]);

  return (
    <>
      <FormNovoUsuario aoCriar={() => void carregar()} />

      <div className="bloco">
        <div className="bloco-titulo"><Icone nome="users" /> Usuários do Sistema</div>

        <div className="filtros">
          <input
            type="text"
            id="busca-usuarios"
            className="busca"
            placeholder="Nome, e-mail ou função…"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
          />
        </div>

        <div className="cards">
          {erroLista ? (
            <div className="alerta erro">{erroLista}</div>
          ) : visiveis === null ? (
            <p className="texto-secundario">Carregando…</p>
          ) : visiveis.length === 0 ? (
            <Vazio icone="users">Nenhum usuário encontrado.</Vazio>
          ) : (
            visiveis.map((u) => (
              <div
                className={`card ${u.ativo ? '' : 'inativo'} card-clicavel`}
                key={u.id}
                role="button"
                tabIndex={0}
                onClick={() => setEditando(u)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setEditando(u);
                  }
                }}
              >
                <div className="card-h">
                  <div>
                    <div className="card-nome"><Icone nome="user" tamanho={13} /> {u.nome}</div>
                    <div className="card-sub">
                      {u.email}
                      {u.setor ? ` · ${NOMES_SETOR[u.setor] || u.setor}` : ''}
                    </div>
                  </div>
                  <Badge status={u.ativo ? 'aprovado' : 'inativo'}>
                    {NOMES_PERFIL[u.perfil] || u.perfil}
                  </Badge>
                </div>

                <div className="card-meta">
                  {!u.ativo && <Tag cor="verm"><Icone nome="ban" tamanho={12} /> Conta desativada</Tag>}
                  <Tag cor={u.totp_ativo ? 'lima' : 'lar'}>
                    <><Icone nome={u.totp_ativo ? 'lock' : 'lock-open'} tamanho={12} /> {u.totp_ativo ? '2FA ativo' : 'Sem 2FA'}</>
                  </Tag>
                  {u.bloqueado_ate && new Date(u.bloqueado_ate) > new Date() && (
                    <Tag cor="verm"><Icone nome="clock" tamanho={12} /> Bloqueada por tentativas</Tag>
                  )}
                  <Tag>
                    <><Icone nome={u.ultimo_login ? 'clock' : 'hourglass'} tamanho={12} />{' '}{u.ultimo_login ? `Último acesso: ${fDataHora(u.ultimo_login)}` : 'Nunca acessou'}</>
                  </Tag>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      <ModalEditarUsuario
        usuario={editando}
        aoFechar={() => setEditando(null)}
        aoSalvar={(msg) => {
          toast('ok', msg);
          void carregar();
        }}
      />
    </>
  );
}

// ── Cadastro direto + convite ──────────────────────────────────────────────

function FormNovoUsuario({ aoCriar }: { aoCriar: () => void }) {
  const toast = useToast();

  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [perfil, setPerfil] = useState<Perfil>('operador');
  const [setor, setSetor] = useState('operacao');
  const [senha, setSenha] = useState('');
  const [erro, setErro] = useState('');
  const [resultado, setResultado] = useState('');
  const [textoAcesso, setTextoAcesso] = useState('');

  // Convite por link, escondido até alguém pedir — como no original.
  const [mostrarConvite, setMostrarConvite] = useState(false);
  const [convEmail, setConvEmail] = useState('');
  const [convPerfil, setConvPerfil] = useState<Perfil>('operador');
  const [convSetor, setConvSetor] = useState('operacao');
  const [linkConvite, setLinkConvite] = useState('');

  async function criar() {
    setErro('');

    if (!nome.trim()) return setErro('Informe o nome completo.');
    if (!email.trim()) return setErro('Informe o e-mail de login.');
    if (!senha || senha.length < 8) {
      return setErro(
        'A senha inicial precisa de no mínimo 8 caracteres — use o botão de gerar ao lado do campo.'
      );
    }

    try {
      const u = await authApi.criarUsuario({
        nome: nome.trim(),
        email: email.trim(),
        senha,
        perfil,
        setor: perfil === 'colaborador' ? setor : undefined,
      });

      setTextoAcesso(
        `Acesso ao TransLog — imediato nexway\n${location.origin}\n\n` +
          `Login: ${u.email}\nSenha: ${senha}\n\n` +
          `Troque a senha no primeiro acesso, em Configurações.`
      );
      setResultado(
        `${u.nome} cadastrado como ${NOMES_PERFIL[u.perfil] || u.perfil}.\n\n` +
          `Login: ${u.email}\nSenha: ${senha}`
      );
      setNome('');
      setEmail('');
      setSenha('');
      toast('ok', 'Usuário criado! Copie os dados de acesso.');
      aoCriar();
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não consegui criar.');
    }
  }

  async function gerarConvite() {
    if (!convEmail.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(convEmail.trim())) {
      toast('aviso', 'Informe um e-mail válido.');
      return;
    }
    try {
      const r = await authApi.convidar(
        convEmail.trim(),
        convPerfil,
        convPerfil === 'colaborador' ? convSetor : undefined
      );
      setLinkConvite(r.link);
      toast('ok', 'Convite gerado! Copie e envie para o usuário.');
    } catch (e) {
      toast('erro', e instanceof Error ? e.message : 'Não consegui gerar o convite.');
    }
  }

  const copiar = (texto: string, msg: string) =>
    void copiarTexto(
      texto,
      () => toast('ok', msg),
      (t) => toast('aviso', `Copie manualmente: ${t}`)
    );

  return (
    <div className="bloco">
      <div className="bloco-titulo"><Icone nome="user-plus" /> Cadastrar Usuário</div>
      <p className="texto-secundario texto-logo-abaixo">
        Cadastre a pessoa aqui e passe o e-mail e a senha inicial — ela já entra na hora. Motoristas
        continuam sendo cadastrados na aba <strong>Motoristas</strong>.
      </p>

      <CampoTexto
        id="nu-nome"
        label="Nome completo *"
        placeholder="Ex: Maria Souza"
        value={nome}
        onChange={(e) => setNome(e.target.value)}
      />
      <CampoTexto
        id="nu-email"
        label="E-mail (login) *"
        type="email"
        placeholder="maria@empresa.com"
        autoComplete="off"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
      />

      <CampoSelect
        id="nu-perfil"
        label="Função *"
        value={perfil}
        onChange={(e) => setPerfil(e.target.value as Perfil)}
      >
        <option value="operador">Operador — cadastra motoristas, rotas e fechamentos</option>
        <option value="colaborador">Colaborador — mesmo acesso, vinculado a um setor</option>
        <option value="admin">Admin — acesso total, inclusive criar usuários</option>
      </CampoSelect>

      {perfil === 'colaborador' && (
        <CampoSelect id="nu-setor" label="Setor *" value={setor} onChange={(e) => setSetor(e.target.value)}>
          <option value="operacao">Operação</option>
          <option value="captacao">Captação</option>
          <option value="financeiro">Financeiro</option>
        </CampoSelect>
      )}

      <div className="campo">
        <label htmlFor="nu-senha">Senha inicial * (mín. 8 caracteres)</label>
        <div className="input-icon">
          <input
            id="nu-senha"
            type="text"
            placeholder="Clique em Gerar ou digite"
            autoComplete="new-password"
            value={senha}
            onChange={(e) => setSenha(e.target.value)}
          />
          <button
            type="button"
            className="btn-eye"
            onClick={() => setSenha(senhaAleatoria())}
            title="Gerar senha"
            aria-label="Gerar senha"
          >
            <Icone nome="dices" tamanho={17} />
          </button>
        </div>
      </div>

      {erro && <div className="alerta erro margem-baixo">{erro}</div>}

      <button type="button" className="btn primario sm" onClick={() => void criar()}>
        <Icone nome="user-plus" tamanho={15} /> Criar usuário
      </button>

      {resultado && (
        <div className="convite-resultado">
          <div className="alerta ok texto-multilinha">{resultado}</div>
          <div className="linha-botoes">
            <button
              type="button"
              className="btn outline sm"
              onClick={() => copiar(textoAcesso, 'Dados de acesso copiados!')}
            >
              <Icone nome="clipboard-copy" tamanho={15} /> Copiar dados de acesso
            </button>
          </div>
        </div>
      )}

      <hr className="sep" />

      <div className="texto-secundario margem-baixo-menor">
        Prefere que a pessoa escolha a própria senha?{' '}
        <button type="button" className="link-verde" onClick={() => setMostrarConvite((v) => !v)}>
          Gerar link de convite ›
        </button>
      </div>

      {mostrarConvite && (
        <>
          <CampoTexto
            id="conv-email"
            label="E-mail do convidado"
            type="email"
            placeholder="usuario@empresa.com"
            value={convEmail}
            onChange={(e) => setConvEmail(e.target.value)}
          />
          <CampoSelect
            id="conv-perfil"
            label="Perfil"
            value={convPerfil}
            onChange={(e) => setConvPerfil(e.target.value as Perfil)}
          >
            <option value="operador">Operador</option>
            <option value="colaborador">Colaborador</option>
            <option value="admin">Admin</option>
          </CampoSelect>

          {convPerfil === 'colaborador' && (
            <CampoSelect
              id="conv-setor"
              label="Setor"
              value={convSetor}
              onChange={(e) => setConvSetor(e.target.value)}
            >
              <option value="operacao">Operação</option>
              <option value="captacao">Captação</option>
              <option value="financeiro">Financeiro</option>
            </CampoSelect>
          )}

          <button type="button" className="btn outline sm" onClick={() => void gerarConvite()}>
            <Icone nome="link" tamanho={15} /> Gerar Link de Convite
          </button>

          {linkConvite && (
            <div className="convite-resultado">
              <div className="alerta ok quebra-palavra">
                <strong>Link de convite (válido por 72h):</strong>
                <br />
                {linkConvite}
              </div>
              <div className="linha-botoes">
                <button
                  type="button"
                  className="btn outline sm"
                  onClick={() => copiar(linkConvite, 'Link copiado!')}
                >
                  <Icone nome="clipboard-copy" tamanho={15} /> Copiar Link
                </button>
                <button
                  type="button"
                  className="btn outline sm"
                  onClick={() => window.open(linkConvite, '_blank', 'noopener')}
                >
                  <Icone nome="link" tamanho={15} /> Testar link
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

// ── Editar usuário ─────────────────────────────────────────────────────────

function ModalEditarUsuario({
  usuario,
  aoFechar,
  aoSalvar,
}: {
  usuario: UsuarioSistema | null;
  aoFechar: () => void;
  aoSalvar: (mensagem: string) => void;
}) {
  const toast = useToast();

  const [perfil, setPerfil] = useState<Perfil>('operador');
  const [setor, setSetor] = useState('operacao');
  const [ativo, setAtivo] = useState(true);
  const [senha, setSenha] = useState('');
  const [erro, setErro] = useState('');
  const [resetando2fa, setResetando2fa] = useState(false);
  const [excluindo, setExcluindo] = useState(false);

  useEffect(() => {
    if (!usuario) return;
    setPerfil(usuario.perfil);
    setSetor(usuario.setor || 'operacao');
    setAtivo(usuario.ativo);
    setSenha('');
    setErro('');
  }, [usuario]);

  async function salvar() {
    if (!usuario) return;
    setErro('');
    const senhaNova = senha.trim();
    if (senhaNova && senhaNova.length < 8) {
      setErro('A nova senha precisa de no mínimo 8 caracteres.');
      return;
    }

    try {
      await authApi.editarUsuario(usuario.id, {
        perfil,
        setor: perfil === 'colaborador' ? setor : undefined,
        ativo,
      });
      if (senhaNova) {
        await authApi.senhaUsuario(usuario.id, senhaNova);
        await copiarTexto(
          `Login: ${usuario.email}\nSenha: ${senhaNova}`,
          () => toast('ok', 'Novos dados de acesso copiados!'),
          (t) => toast('aviso', `Copie manualmente: ${t}`)
        );
      }
      aoFechar();
      aoSalvar(senhaNova ? 'Usuário atualizado e senha redefinida!' : 'Usuário atualizado!');
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não consegui salvar.');
    }
  }

  return (
    <>
      <Modal
        aberto={usuario !== null}
        aoFechar={aoFechar}
        titulo={
          <>
            Editar <span>{usuario?.nome}</span>
          </>
        }
      >
        <CampoSelect
          id="eu-perfil"
          label="Função"
          value={perfil}
          onChange={(e) => setPerfil(e.target.value as Perfil)}
        >
          <option value="operador">Operador</option>
          <option value="colaborador">Colaborador</option>
          <option value="admin">Admin</option>
        </CampoSelect>

        {perfil === 'colaborador' && (
          <CampoSelect id="eu-setor" label="Setor" value={setor} onChange={(e) => setSetor(e.target.value)}>
            <option value="operacao">Operação</option>
            <option value="captacao">Captação</option>
            <option value="financeiro">Financeiro</option>
          </CampoSelect>
        )}

        <label className="login-lembrar margem-baixo">
          <input type="checkbox" checked={ativo} onChange={(e) => setAtivo(e.target.checked)} />
          Conta ativa
        </label>

        <div className="campo">
          <label htmlFor="eu-senha">Nova senha (opcional)</label>
          <div className="input-icon">
            <input
              id="eu-senha"
              type="text"
              placeholder="Deixe em branco para manter a atual"
              autoComplete="new-password"
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
            />
            <button
              type="button"
              className="btn-eye"
              onClick={() => setSenha(senhaAleatoria())}
              title="Gerar senha"
              aria-label="Gerar senha"
            >
              <Icone nome="dices" tamanho={17} />
            </button>
          </div>
        </div>

        {usuario?.totp_ativo && (
          <div className="bloco-interno">
            <div className="texto-secundario margem-baixo-menor">
              Esta conta usa verificação em duas etapas.
            </div>
            <button type="button" className="btn ghost sm" onClick={() => setResetando2fa(true)}>
              <Icone nome="lock-open" tamanho={15} /> Desligar duas etapas
            </button>
          </div>
        )}

        {erro && <div className="alerta erro">{erro}</div>}

        <div className="modal-acoes">
          <button type="button" className="btn vermelho" onClick={() => setExcluindo(true)}>
            <Icone nome="trash-2" tamanho={15} /> Excluir
          </button>
          <button type="button" className="btn primario" onClick={() => void salvar()}>
            Salvar
          </button>
        </div>
      </Modal>

      <Confirmacao
        aberto={resetando2fa}
        aoFechar={() => setResetando2fa(false)}
        aoConfirmar={() => {
          if (!usuario) return;
          void authApi
            .reset2fa('usuario', usuario.id)
            .then((r) => {
              aoFechar();
              aoSalvar(r.mensagem ?? 'Duas etapas desligadas.');
            })
            .catch((e: unknown) =>
              toast('erro', e instanceof Error ? e.message : 'Não consegui desligar.')
            );
        }}
        titulo={`Desligar duas etapas de ${usuario?.nome ?? ''}?`}
        texto="A conta volta a entrar só com a senha e as sessões abertas caem. Peça para a pessoa configurar de novo assim que possível."
        icone="lock-open"
        textoOk="Desligar"
        perigo
      />

      <Confirmacao
        aberto={excluindo}
        aoFechar={() => setExcluindo(false)}
        aoConfirmar={() => {
          if (!usuario) return;
          void authApi
            .excluirUsuario(usuario.id)
            .then(() => {
              aoFechar();
              aoSalvar('Usuário removido.');
            })
            .catch((e: unknown) =>
              toast('erro', e instanceof Error ? e.message : 'Não consegui excluir.')
            );
        }}
        titulo={`Excluir ${usuario?.nome ?? ''}?`}
        texto='A conta some do sistema. Se a pessoa só saiu da empresa, prefira desmarcar "Conta ativa" — o histórico dela continua preservado.'
        icone="trash-2"
        textoOk="Excluir"
        perigo
      />
    </>
  );
}
