import { useEffect, useRef, useState, type ReactNode } from 'react';

import { Icone } from '@/components/layout/Icone';
import { Button } from '@/components/ui/Button';
import { CampoSenha } from '@/components/ui/CampoSenha';
import { Modal } from '@/components/ui/Modal';
import { Spinner } from '@/components/ui/Spinner';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { SECOES } from '@/pages/politica/textoPrivacidade';
import * as armazenamento from '@/services/armazenamento';
import * as authApi from '@/services/auth';
import { precisa2fa, type LoginConcluido, type LoginPrecisa2fa } from '@/types/dominio';
import { mascaraCpf, mascaraTelefone } from '@/utils/mascaras';

/**
 * Telas de entrada do sistema: login, verificação em duas etapas e redefinir
 * senha. No HTML antigo eram três `<div id="pg-*">` que se escondiam entre si;
 * aqui são três estados de um componente só, porque é isso que elas sempre
 * foram — um fluxo, não três páginas.
 *
 * Regras preservadas do original:
 * - "Lembrar e-mail" guarda só o e-mail em `tl_email` (nunca a senha).
 * - Enter no e-mail pula para a senha; Enter na senha envia.
 * - Erro sacode o card (`animation: shake`).
 * - No 2FA, 6 dígitos enviam sozinho; código de recuperação (tem letra e
 *   hífen) espera o clique.
 * - "Não pedir o código de novo neste computador" já vem marcado.
 * - Redefinir senha checa os 8 caracteres e a confirmação ANTES de chamar a
 *   API, com as mesmas mensagens.
 */

const LOGO = '/img/logo-nexway.png';
/** A versão clara, para o lado escuro da tela. */
const LOGO_CLARO = '/img/logo-nexway-claro.png';

/** Os três selos que acompanham a marca no lado da foto. Conteúdo fixo. */
const SELOS = [
  { icone: 'shield-check', titulo: 'Mais segurança', linha2: 'na estrada' },
  { icone: 'truck', titulo: 'Parceria que', linha2: 'gera resultados' },
  { icone: 'target', titulo: 'Tecnologia para', linha2: 'ir mais longe' },
] as const;

// ── Moldura: fundo, card e a paralaxe do mouse ─────────────────────────────

export function Moldura({ children, tremor = 0 }: { children: ReactNode; tremor?: number }) {
  const fundo = useRef<HTMLDivElement>(null);
  const card = useRef<HTMLDivElement>(null);

  /**
   * Paralaxe da foto, seguindo o mouse pela tela inteira.
   *
   * Três diferenças em relação à versão anterior, e cada uma tem motivo:
   *
   * 1. Escuta no `window`, não no elemento da foto. A foto agora ocupa metade
   *    da tela; escutando nela, a paralaxe morria assim que o cursor entrava
   *    no formulário — que é justamente onde o cursor fica.
   * 2. Só a foto se mexe. A versão anterior também inclinava o cartão em
   *    `rotateX/rotateY`; inclinar o formulário enquanto alguém digita a senha
   *    é efeito bonito e uso ruim.
   * 3. O trabalho acontece dentro de um `requestAnimationFrame`. `mousemove`
   *    dispara mais vezes por segundo do que a tela desenha, e escrever estilo
   *    a cada evento é pintar quadro que ninguém vê.
   *
   * Continua pulando em touch, e agora também para quem pediu menos movimento
   * ao sistema — paralaxe é das primeiras coisas que incomodam quem tem
   * sensibilidade vestibular.
   */
  useEffect(() => {
    const semHover = window.matchMedia('(hover: none)').matches;
    const menosMovimento = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (semHover || menosMovimento) return;

    const bg = fundo.current;
    if (!bg) return;

    let pedido = 0;
    const aoMover = (e: MouseEvent) => {
      if (pedido) return;
      pedido = requestAnimationFrame(() => {
        pedido = 0;
        const px = e.clientX / window.innerWidth - 0.5;
        const py = e.clientY / window.innerHeight - 0.5;
        bg.style.setProperty('--desloca-x', `${px * 14}px`);
        bg.style.setProperty('--desloca-y', `${py * 14}px`);
      });
    };

    window.addEventListener('mousemove', aoMover);
    return () => {
      window.removeEventListener('mousemove', aoMover);
      if (pedido) cancelAnimationFrame(pedido);
    };
  }, []);

  // Reinicia a animação de sacudida a cada novo erro. O `void offsetHeight`
  // força o reflow — mesmo truque do app.js, que sem isso não reanimava
  // quando o erro repetia.
  useEffect(() => {
    const alvo = card.current;
    if (!alvo || tremor === 0) return;
    alvo.style.animation = 'none';
    void alvo.offsetHeight;
    alvo.style.animation = 'shake .4s ease';
  }, [tremor]);

  return (
    <div className="login-palco">
      {/* ── Lado da foto ────────────────────────────────────────────────
          No desktop a imagem ocupa metade da tela em vez de ficar atrás de
          um cartão de 420px. É o que faz a diferença entre "tem uma foto
          no fundo" e a tela ser a foto.

          A paralaxe move ESTA camada, não o cartão: mover o fundo dá
          profundidade; mover o formulário atrapalha quem está digitando. */}
      <div className="login-foto" ref={fundo} aria-hidden="true">
        <div className="login-foto-veu" />
        {/* A malha é desenhada em CSS, não é imagem: dois gradientes
            repetidos. Custa zero byte e dá o ar de painel de operação que
            uma foto sozinha não dá. */}
        <div className="login-malha" />

        <div className="login-marca">
          <img src={LOGO_CLARO} alt="" />
          <p className="login-frase">
            Compartilhando o caminho
            <br />
            para o <span>futuro.</span>
          </p>
          <div className="login-fio" />

          {/* Os três selos são a promessa da operação, não indicador de dado:
              texto fixo da marca, como a frase acima. Nada aqui vem da API —
              número inventado numa tela de entrada seria pior que nenhum. */}
          <ul className="login-selos">
            {SELOS.map((s) => (
              <li key={s.titulo}>
                <Icone nome={s.icone} tamanho={22} />
                <span>
                  {s.titulo}
                  <br />
                  {s.linha2}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* ── Lado do formulário ─────────────────────────────────────────── */}
      <div className="login-painel">
        <div className="login-card" ref={card}>
          {children}
        </div>
      </div>
    </div>
  );
}

/**
 * `titulo` é ReactNode e não string porque o nome do produto tem duas cores —
 * "Trans" em branco e "Log" em verde. As outras etapas (2FA, redefinir senha)
 * continuam passando texto simples.
 */
export function Cabecalho({ titulo, subtitulo }: { titulo: ReactNode; subtitulo: string }) {
  return (
    <div className="login-logo">
      <img src={LOGO} alt="imediato nexway" className="logo-img" />
      <h1>{titulo}</h1>
      <p>{subtitulo}</p>
      <div className="login-fio-titulo" />
    </div>
  );
}

/**
 * Campo com o ícone num compartimento à esquerda, separado por uma divisória.
 * A borda sai do contêiner e não do input — por isso o input fica sem moldura
 * aqui dentro; se os dois tivessem borda, apareceria uma linha dupla. */
function CampoComIcone({
  id,
  rotulo,
  icone,
  children,
}: {
  id: string;
  rotulo: string;
  icone: string;
  children: ReactNode;
}) {
  return (
    <div className="campo campo-ic">
      <label htmlFor={id}>{rotulo}</label>
      <div className="campo-ic-caixa">
        <span className="campo-ic-marca" aria-hidden="true">
          <Icone nome={icone} tamanho={18} />
        </span>
        {children}
      </div>
    </div>
  );
}

export function Alerta({ tipo, children }: { tipo: 'erro' | 'ok'; children: ReactNode }) {
  if (!children) return null;
  return <div className={`alerta ${tipo}`}>{children}</div>;
}

// ── Aceite da LGPD, na porta de entrada ────────────────────────────────────

/**
 * Registra no servidor a ciência da Política com o aceite dado na tela de
 * login, antes de a sessão começar.
 *
 * Sem isto, quem marcasse a caixa no login cairia mesmo assim na tela cheia
 * de ciência logo depois — duas vezes a mesma pergunta. O aceite continua
 * gravado do mesmo jeito de sempre (`POST /auth/politica/aceitar`, com
 * auditoria e versão do texto): o que muda é ONDE ele é dado, não o registro.
 *
 * O token precisa existir antes da chamada, porque ela é autenticada. Se ela
 * falhar, nada quebra: a sessão entra e o portão de dentro do sistema pede a
 * ciência como pedia antes.
 */
async function comCienciaRegistrada(resp: LoginConcluido): Promise<LoginConcluido> {
  const politica = resp.usuario.politica;
  if (!politica || politica.aceita) return resp;

  armazenamento.setToken(resp.token);
  try {
    const r = await authApi.aceitarPolitica();
    return {
      ...resp,
      usuario: {
        ...resp.usuario,
        politica: {
          ...politica,
          aceita: true,
          versao_aceita: r.versao_atual,
          aceita_em: r.aceita_em,
        },
      },
    };
  } catch {
    return resp;
  }
}

/** O texto inteiro da Política, aberto a partir do link do aceite. */
function ModalTermos({
  aberto,
  aoFechar,
  aoAceitar,
}: {
  aberto: boolean;
  aoFechar: () => void;
  aoAceitar: () => void;
}) {
  return (
    <Modal aberto={aberto} aoFechar={aoFechar} titulo="Termos de Uso e Política de Privacidade">
      <div className="login-termos-texto">
        {SECOES.map((s) => (
          <section key={s.titulo}>
            <h2>{s.titulo}</h2>
            {s.corpo}
          </section>
        ))}
      </div>

      <div className="modal-acoes">
        <button type="button" className="btn ghost" onClick={aoFechar}>
          Fechar
        </button>
        <button type="button" className="btn primario" onClick={aoAceitar}>
          Li e aceito
        </button>
      </div>
    </Modal>
  );
}

// ── Tela ───────────────────────────────────────────────────────────────────

type Tela = 'login' | '2fa' | 'esqueci';

export function Login() {
  const { entrar } = useAuth();
  const toast = useToast();

  const [tela, setTela] = useState<Tela>('login');
  const [pendente2fa, setPendente2fa] = useState<LoginPrecisa2fa | null>(null);
  const [tremor, setTremor] = useState(0);
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);

  // Campos do login
  const [email, setEmail] = useState(() => armazenamento.getEmailLembrado() ?? '');
  const [senha, setSenha] = useState('');
  const [lembrarEmail, setLembrarEmail] = useState(() => !!armazenamento.getEmailLembrado());
  const [msDisponivel, setMsDisponivel] = useState(false);
  // O aceite da LGPD nasce desmarcado a cada visita: caixa que já vem marcada
  // não é aceite, é uma caixa marcada.
  const [aceitouTermos, setAceitouTermos] = useState(false);
  const [termosAbertos, setTermosAbertos] = useState(false);

  const refEmail = useRef<HTMLInputElement>(null);
  const refSenha = useRef<HTMLInputElement>(null);

  // Sem MS_CLIENT_ID no ambiente o backend responde que está inativo e o botão
  // nem aparece — mesmo comportamento de `verificarMicrosoftSSO()`.
  useEffect(() => {
    let vivo = true;
    authApi
      .msStatus()
      .then(({ ativo }) => {
        if (vivo) setMsDisponivel(!!ativo);
      })
      .catch(() => {});
    return () => {
      vivo = false;
    };
  }, []);

  // Com e-mail lembrado o foco vai direto para a senha, como antes.
  useEffect(() => {
    if (tela !== 'login') return;
    const alvo = armazenamento.getEmailLembrado() ? refSenha.current : refEmail.current;
    const t = setTimeout(() => alvo?.focus(), 80);
    return () => clearTimeout(t);
  }, [tela]);

  function falhar(mensagem: string) {
    setErro(mensagem);
    setTremor((t) => t + 1);
  }

  async function fazerLogin() {
    if (!email.trim() || !senha) {
      setErro('Preencha e-mail e senha.');
      return;
    }
    if (!aceitouTermos) {
      falhar('Para entrar, aceite os Termos de Uso e a Política de Privacidade.');
      return;
    }

    setErro('');
    setEnviando(true);
    try {
      const resp = await authApi.login(email.trim(), senha);

      if (lembrarEmail) armazenamento.setEmailLembrado(email.trim());
      else armazenamento.remEmailLembrado();

      // Conta com verificação em duas etapas: a senha certa ainda não entra.
      if (precisa2fa(resp)) {
        setPendente2fa(resp);
        setTela('2fa');
        return;
      }

      toast('ok', `Bem-vindo, ${resp.usuario.nome}!`);
      entrar(await comCienciaRegistrada(resp));
    } catch (e) {
      falhar(e instanceof Error ? e.message : 'Erro ao entrar.');
    } finally {
      setEnviando(false);
    }
  }

  if (tela === '2fa' && pendente2fa) {
    return (
      <Moldura tremor={tremor}>
        <Form2fa
          pendente={pendente2fa}
          voltar={() => {
            setPendente2fa(null);
            setErro('');
            setTela('login');
          }}
        />
      </Moldura>
    );
  }

  if (tela === 'esqueci') {
    return (
      <Moldura tremor={tremor}>
        <FormEsqueciSenha
          voltar={(cpfUsado) => {
            if (cpfUsado) setEmail(cpfUsado);
            setErro('');
            setTela('login');
          }}
        />
      </Moldura>
    );
  }

  return (
    <Moldura tremor={tremor}>
      <Cabecalho
        titulo={
          <>
            Trans<span className="login-titulo-acento">Log</span>
          </>
        }
        subtitulo="Gestão de Motoristas Agregados"
      />

      <CampoComIcone id="l-email" rotulo="E-mail ou CPF" icone="mail">
        <input
          id="l-email"
          ref={refEmail}
          type="text"
          placeholder="seu@email.com ou 000.000.000-00"
          autoComplete="username"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') refSenha.current?.focus();
          }}
        />
      </CampoComIcone>

      <CampoComIcone id="l-senha" rotulo="Senha" icone="lock">
        <CampoSenha
          id="l-senha"
          ref={refSenha}
          placeholder="••••••••"
          autoComplete="current-password"
          value={senha}
          onChange={(e) => setSenha(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') void fazerLogin();
          }}
        />
      </CampoComIcone>

      <div className="login-linha-acoes">
        <label className="login-lembrar">
          <input
            type="checkbox"
            checked={lembrarEmail}
            onChange={(e) => setLembrarEmail(e.target.checked)}
          />
          Lembrar e-mail
        </label>
        <button type="button" className="link-verde" onClick={() => setTela('esqueci')}>
          Esqueci minha senha
        </button>
      </div>

      {/* Aceite da LGPD na porta de entrada, como o cliente pediu. O texto
          inteiro abre no link ao lado — o que a lei exige é acesso fácil à
          informação (art. 9º), não uma caixa marcada no escuro. */}
      <label className="login-termos">
        <input
          type="checkbox"
          checked={aceitouTermos}
          onChange={(e) => setAceitouTermos(e.target.checked)}
        />
        <span>
          Li e aceito os{' '}
          <button
            type="button"
            className="link-verde"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              setTermosAbertos(true);
            }}
          >
            Termos de Uso e a Política de Privacidade
          </button>{' '}
          (LGPD).
        </span>
      </label>

      <Alerta tipo="erro">{erro}</Alerta>

      <Button bloco onPress={() => void fazerLogin()} isDisabled={enviando || !aceitouTermos}>
        {enviando ? (
          <Spinner />
        ) : (
          <>
            Entrar <Icone nome="arrow-right" tamanho={17} />
          </>
        )}
      </Button>

      {msDisponivel && (
        <>
          <div className="divisor-ou">
            <span>ou</span>
          </div>
          {/* Entrar pela Microsoft sai desta página antes de haver sessão, e
              por isso o aceite não tem como ser gravado aqui: quem vem por
              esse caminho recebe a tela de ciência do lado de dentro, como
              sempre foi. A caixa trava o botão do mesmo jeito. */}
          <button
            type="button"
            className="btn ms-btn bloco"
            disabled={!aceitouTermos}
            onClick={() => {
              window.location.href = '/api/auth/microsoft';
            }}
          >
            <svg width="18" height="18" viewBox="0 0 21 21" aria-hidden="true">
              <rect x="1" y="1" width="9" height="9" fill="#f25022" />
              <rect x="11" y="1" width="9" height="9" fill="#7fba00" />
              <rect x="1" y="11" width="9" height="9" fill="#00a4ef" />
              <rect x="11" y="11" width="9" height="9" fill="#ffb900" />
            </svg>
            Entrar com Microsoft
          </button>
        </>
      )}

      <p className="login-footer">
        Compartilhando o caminho para o futuro.
        <br />
        Imediato Nexway © 2025
      </p>

      <ModalTermos
        aberto={termosAbertos}
        aoFechar={() => setTermosAbertos(false)}
        aoAceitar={() => {
          setAceitouTermos(true);
          setTermosAbertos(false);
        }}
      />
    </Moldura>
  );
}

// ── Verificação em duas etapas ─────────────────────────────────────────────

function Form2fa({ pendente, voltar }: { pendente: LoginPrecisa2fa; voltar: () => void }) {
  const { entrar } = useAuth();
  const toast = useToast();

  const [codigo, setCodigo] = useState('');
  const [lembrar, setLembrar] = useState(true);
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);
  const refCodigo = useRef<HTMLInputElement>(null);
  // Trava para o envio automático dos 6 dígitos não disparar duas vezes.
  const enviandoRef = useRef(false);

  useEffect(() => {
    const t = setTimeout(() => refCodigo.current?.focus(), 100);
    return () => clearTimeout(t);
  }, []);

  async function confirmar(codigoUsado = codigo) {
    const limpo = codigoUsado.trim();
    if (!limpo || enviandoRef.current) return;

    enviandoRef.current = true;
    setErro('');
    setEnviando(true);
    try {
      const resp = await authApi.login2fa(pendente.token_parcial, limpo, lembrar);
      if (precisa2fa(resp)) return; // não acontece, mas mantém o tipo honesto
      toast('ok', `Bem-vindo, ${resp.usuario.nome}!`);
      // O aceite foi dado no passo anterior, na tela de login — a verificação
      // em duas etapas é continuação do mesmo fluxo.
      entrar(await comCienciaRegistrada(resp));
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Código inválido.');
      setCodigo('');
      refCodigo.current?.focus();
    } finally {
      enviandoRef.current = false;
      setEnviando(false);
    }
  }

  // Envia sozinho ao completar 6 dígitos — quem digita código não quer clicar
  // num botão depois. Código de recuperação tem letras e hífen, aí espera o
  // clique.
  function aoDigitar(valor: string) {
    const so = valor.replace(/[^0-9A-Za-z-]/g, '').toUpperCase();
    setCodigo(so);
    if (/^\d{6}$/.test(so)) void confirmar(so);
  }

  const primeiroNome = pendente.nome ? pendente.nome.split(' ')[0] : '';
  // Letra ou hífen só aparecem no código de recuperação; o do autenticador é
  // sempre numérico.
  const ehRecuperacao = /[A-Za-z-]/.test(codigo);

  return (
    <>
      <div className="login-logo">
        <h1>Verificação em duas etapas</h1>
        <p>
          Olá, {primeiroNome} — digite o código de 6 dígitos do seu app autenticador
        </p>
      </div>

      {/* As seis casas são desenho: quem recebe o texto é o input de sempre,
          invisível por cima delas. Assim o código continua colável de uma vez,
          o autopreenchimento do SMS/autenticador segue funcionando, e o
          código de RECUPERAÇÃO — que tem letra e hífen e não cabe em seis
          casas — faz o campo voltar a ser um campo comum sozinho. */}
      <div
        className={`campo codigo-2fa${ehRecuperacao ? ' recuperacao' : ''}${
          enviando ? ' verificando' : ''
        }`}
      >
        <label htmlFor="v2-codigo">{ehRecuperacao ? 'Código de recuperação' : 'Código'}</label>
        <div className="codigo-2fa-palco">
          {!ehRecuperacao && (
            <div className="codigo-2fa-casas" aria-hidden="true">
              {[0, 1, 2, 3, 4, 5].map((i) => (
                <span
                  key={i}
                  className={`codigo-2fa-casa${codigo[i] ? ' preenchida' : ''}${
                    i === codigo.length && !enviando ? ' ativa' : ''
                  }`}
                >
                  {codigo[i] ?? ''}
                </span>
              ))}
            </div>
          )}
          <input
            id="v2-codigo"
            ref={refCodigo}
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={11}
            placeholder={ehRecuperacao ? 'XXXX-XXXX' : '000000'}
            className="campo-codigo-2fa"
            value={codigo}
            onChange={(e) => aoDigitar(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') void confirmar();
            }}
          />
        </div>
      </div>

      <label className="login-lembrar login-lembrar-2fa">
        <input type="checkbox" checked={lembrar} onChange={(e) => setLembrar(e.target.checked)} />
        <span>
          Não pedir o código de novo neste computador{' '}
          {pendente.dias_confianca ? (
            <span className="txt-muted">(por {pendente.dias_confianca} dias)</span>
          ) : null}
        </span>
      </label>

      <Alerta tipo="erro">{erro}</Alerta>

      <Button bloco onPress={() => void confirmar()} isDisabled={enviando}>
        {enviando ? <Spinner /> : 'Confirmar'}
      </Button>

      <p className="login-nota">
        Perdeu o celular? Use um dos seus <strong>códigos de recuperação</strong>.
        <br />
        Sem eles, só o administrador consegue destravar.
      </p>
      <p className="login-voltar">
        <button type="button" className="link-cinza" onClick={voltar}>
          ‹ Voltar
        </button>
      </p>
    </>
  );
}

// ── Redefinir senha (motorista: CPF + telefone) ────────────────────────────

function FormEsqueciSenha({ voltar }: { voltar: (cpfUsado?: string) => void }) {
  const [cpf, setCpf] = useState('');
  const [tel, setTel] = useState('');
  const [senha, setSenha] = useState('');
  const [senha2, setSenha2] = useState('');
  const [erro, setErro] = useState('');
  const [ok, setOk] = useState('');
  const [enviando, setEnviando] = useState(false);

  async function redefinir() {
    setErro('');
    setOk('');

    if (!cpf.trim() || !tel.trim() || !senha || !senha2) {
      setErro('Preencha todos os campos.');
      return;
    }
    if (senha.length < 8) {
      setErro('A nova senha deve ter no mínimo 8 caracteres.');
      return;
    }
    if (senha !== senha2) {
      setErro('As senhas não conferem.');
      return;
    }

    setEnviando(true);
    try {
      await authApi.esqueciSenha({ cpf: cpf.trim(), telefone: tel.trim(), senha_nova: senha });
      setOk('Senha redefinida! Você já pode entrar.');
      // Volta para o login já com o CPF preenchido, como fazia o original.
      setTimeout(() => voltar(cpf.trim()), 1200);
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não consegui redefinir a senha.');
    } finally {
      setEnviando(false);
    }
  }

  return (
    <>
      <Cabecalho titulo="Redefinir senha" subtitulo="Informe seu CPF e telefone cadastrados" />

      <div className="campo">
        <label htmlFor="es-cpf">CPF *</label>
        <input
          id="es-cpf"
          type="text"
          placeholder="000.000.000-00"
          maxLength={14}
          inputMode="numeric"
          value={cpf}
          onChange={(e) => setCpf(mascaraCpf(e.target.value))}
        />
      </div>

      <div className="campo">
        <label htmlFor="es-tel">Telefone cadastrado *</label>
        <input
          id="es-tel"
          type="tel"
          placeholder="(00) 00000-0000"
          maxLength={15}
          value={tel}
          onChange={(e) => setTel(mascaraTelefone(e.target.value))}
        />
      </div>

      <div className="campo">
        <label htmlFor="es-senha">Nova senha *</label>
        <CampoSenha
          id="es-senha"
          placeholder="Mínimo 8 caracteres"
          autoComplete="new-password"
          value={senha}
          onChange={(e) => setSenha(e.target.value)}
        />
      </div>

      <div className="campo">
        <label htmlFor="es-senha2">Confirmar nova senha *</label>
        <input
          id="es-senha2"
          type="password"
          placeholder="Repita a senha"
          autoComplete="new-password"
          value={senha2}
          onChange={(e) => setSenha2(e.target.value)}
        />
      </div>

      <Alerta tipo="erro">{erro}</Alerta>
      <Alerta tipo="ok">{ok}</Alerta>

      <Button bloco onPress={() => void redefinir()} isDisabled={enviando}>
        {enviando ? <Spinner /> : 'Redefinir senha'}
      </Button>

      <p className="login-voltar">
        <button type="button" className="link-cinza" onClick={() => voltar()}>
          ‹ Voltar para o login
        </button>
      </p>
    </>
  );
}
