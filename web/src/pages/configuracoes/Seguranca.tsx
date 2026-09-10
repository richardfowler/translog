import { useCallback, useEffect, useState } from 'react';

import { CampoSenha } from '@/components/ui/CampoSenha';
import { CampoTexto } from '@/components/ui/Campo';
import { Tag } from '@/components/ui/Estado';
import { Confirmacao, Modal } from '@/components/ui/Modal';
import { useToast } from '@/contexts/ToastContext';
import * as armazenamento from '@/services/armazenamento';
import * as authApi from '@/services/auth';
import type { DispositivoConfiavel, Status2fa } from '@/types/dominio';
import { copiarTexto } from '@/utils/area-transferencia';
import { fData, fDataHora } from '@/utils/formato';
import { Icone } from '@/components/layout/Icone';

/**
 * Blocos de segurança da própria conta: verificação em duas etapas e
 * computadores lembrados.
 *
 * No HTML antigo cada um existia DUAS vezes — uma na tela de Configurações da
 * equipe e outra na do motorista — e o app.js preenchia os dois por id
 * (`['bloco-2fa', 'bloco-2fa-mot']`). O comentário do original registra o bug
 * que isso causou: pegar só o primeiro deixava a tela do motorista travada em
 * "Carregando…". Aqui é um componente só, usado nas duas telas.
 */

// ── Verificação em duas etapas ─────────────────────────────────────────────

export function Bloco2fa() {
  const toast = useToast();
  const [status, setStatus] = useState<Status2fa | null>(null);
  const [erro, setErro] = useState('');
  const [ativando, setAtivando] = useState(false);
  const [desativando, setDesativando] = useState(false);

  const carregar = useCallback(async () => {
    setErro('');
    try {
      setStatus(await authApi.status2fa());
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não consegui ler o status.');
    }
  }, []);

  useEffect(() => {
    void carregar();
  }, [carregar]);

  if (erro) return <div className="alerta erro">{erro}</div>;
  if (!status) return <p className="texto-secundario">Carregando…</p>;

  return (
    <>
      {status.ativo ? (
        <>
          <div className="alerta ok alerta-sem-margem">
            <Icone nome="shield-check" tamanho={15} /> Verificação em duas etapas <strong>ativa</strong>
            {status.ativado_em ? ` desde ${fData(status.ativado_em)}` : ''}.
          </div>
          <div className="card-meta margem-baixo">
            <Tag cor={status.codigos_restantes <= 2 ? 'lar' : undefined}>
              <Icone nome="key-round" tamanho={13} /> {status.codigos_restantes} código(s) de recuperação restantes
            </Tag>
          </div>
          <button type="button" className="btn ghost sm" onClick={() => setDesativando(true)}>
            Desligar duas etapas
          </button>
        </>
      ) : (
        <>
          <p className="texto-explicativo">
            Com a verificação ligada, além da senha o sistema pede um código de 6 dígitos que só
            aparece no seu celular. Se alguém descobrir sua senha, ainda assim não entra.
          </p>
          <button type="button" className="btn primario sm" onClick={() => setAtivando(true)}>
            <Icone nome="shield-check" tamanho={15} /> Ativar verificação em duas etapas
          </button>
        </>
      )}

      <ModalAtivar2fa
        aberto={ativando}
        aoFechar={() => setAtivando(false)}
        aoAtivar={() => void carregar()}
        aoErrar={(m) => toast('erro', m)}
      />

      <ModalDesativar2fa
        aberto={desativando}
        aoFechar={() => setDesativando(false)}
        aoDesativar={() => {
          toast('ok', 'Verificação em duas etapas desligada.');
          void carregar();
        }}
      />
    </>
  );
}

function ModalAtivar2fa({
  aberto,
  aoFechar,
  aoAtivar,
  aoErrar,
}: {
  aberto: boolean;
  aoFechar: () => void;
  aoAtivar: () => void;
  aoErrar: (m: string) => void;
}) {
  const toast = useToast();
  const [qr, setQr] = useState('');
  const [segredo, setSegredo] = useState('');
  const [codigo, setCodigo] = useState('');
  const [erro, setErro] = useState('');
  const [codigos, setCodigos] = useState<string[] | null>(null);

  useEffect(() => {
    if (!aberto) return;
    setQr('');
    setSegredo('');
    setCodigo('');
    setErro('');
    setCodigos(null);

    let vivo = true;
    authApi
      .iniciar2fa()
      .then((r) => {
        if (!vivo) return;
        setQr(r.qr);
        // Segredo em grupos de 4 para poder ser digitado à mão sem erro.
        setSegredo(r.segredo.replace(/(.{4})/g, '$1 ').trim());
      })
      .catch((e: unknown) => {
        if (!vivo) return;
        aoFechar();
        aoErrar(e instanceof Error ? e.message : 'Não consegui iniciar.');
      });
    return () => {
      vivo = false;
    };
  }, [aberto, aoFechar, aoErrar]);

  async function ativar() {
    setErro('');
    try {
      const r = await authApi.ativar2fa(codigo.trim());
      setCodigos(r.codigos_recuperacao);
      aoAtivar();
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Código inválido.');
    }
  }

  function copiarCodigos() {
    if (!codigos) return;
    void copiarTexto(
      'Códigos de recuperação — TransLog imediato nexway\n' +
        '(cada um serve uma vez; guarde fora do celular)\n\n' +
        codigos.join('\n'),
      () => toast('ok', 'Códigos copiados! Guarde num lugar seguro.'),
      (t) => toast('aviso', `Copie manualmente: ${t}`)
    );
  }

  return (
    <Modal aberto={aberto} aoFechar={aoFechar} titulo="Verificação em duas etapas">
      {codigos === null ? (
        <>
          <p className="texto-modal-nota">
            Leia o QR code no seu app autenticador (Google Authenticator, Authy, 1Password…) e
            digite o código de 6 dígitos que aparecer.
          </p>

          {qr ? (
            <img src={qr} alt="QR code da verificação em duas etapas" className="qr-2fa" />
          ) : (
            <p className="texto-secundario">Gerando o código…</p>
          )}

          {segredo && (
            <p className="segredo-2fa">
              Não consegue ler o QR? Digite este código no app:
              <br />
              <strong>{segredo}</strong>
            </p>
          )}

          <CampoTexto
            id="m2-codigo"
            label="Código do app"
            inputMode="numeric"
            maxLength={6}
            autoFocus
            placeholder="000000"
            value={codigo}
            onChange={(e) => setCodigo(e.target.value.replace(/\D/g, ''))}
            erro={erro || null}
          />

          <div className="modal-acoes">
            <button type="button" className="btn ghost" onClick={aoFechar}>
              Cancelar
            </button>
            <button type="button" className="btn primario" onClick={() => void ativar()}>
              Ativar
            </button>
          </div>
        </>
      ) : (
        <>
          <div className="alerta ok">
            <Icone nome="shield-check" tamanho={15} /> Pronto! A verificação em duas etapas está ativa.
          </div>
          <p className="texto-modal-nota">
            Guarde estes <strong>códigos de recuperação</strong> fora do celular. Cada um serve uma
            vez, e são eles que destravam a sua conta se você perder o aparelho. Sem eles, só o
            administrador consegue destravar.
          </p>

          <div className="codigos-recuperacao">
            {codigos.map((c) => (
              <span key={c}>{c}</span>
            ))}
          </div>

          <div className="modal-acoes">
            <button type="button" className="btn ghost" onClick={copiarCodigos}>
              <Icone nome="clipboard-copy" tamanho={15} /> Copiar códigos
            </button>
            <button type="button" className="btn primario" onClick={aoFechar}>
              Guardei
            </button>
          </div>
        </>
      )}
    </Modal>
  );
}

function ModalDesativar2fa({
  aberto,
  aoFechar,
  aoDesativar,
}: {
  aberto: boolean;
  aoFechar: () => void;
  aoDesativar: () => void;
}) {
  const [senha, setSenha] = useState('');
  const [codigo, setCodigo] = useState('');
  const [erro, setErro] = useState('');

  useEffect(() => {
    if (!aberto) return;
    setSenha('');
    setCodigo('');
    setErro('');
  }, [aberto]);

  async function desativar() {
    setErro('');
    try {
      await authApi.desativar2fa(senha, codigo.trim());
      aoFechar();
      aoDesativar();
    } catch (e) {
      // 401 aqui é "senha ou código errado" e NÃO derruba a sessão — é
      // exatamente o caso que services/http.ts trata em separado.
      setErro(e instanceof Error ? e.message : 'Não consegui desligar.');
    }
  }

  return (
    <Modal aberto={aberto} aoFechar={aoFechar} titulo="Desligar duas etapas">
      <p className="texto-modal-nota">
        Para desligar, confirme a sua senha e um código do app. Sem a verificação, quem descobrir a
        sua senha entra na conta.
      </p>

      <div className="campo">
        <label htmlFor="m2off-senha">Sua senha</label>
        <CampoSenha
          id="m2off-senha"
          autoComplete="current-password"
          value={senha}
          onChange={(e) => setSenha(e.target.value)}
        />
      </div>

      <CampoTexto
        id="m2off-codigo"
        label="Código do app"
        inputMode="numeric"
        maxLength={6}
        placeholder="000000"
        value={codigo}
        onChange={(e) => setCodigo(e.target.value.replace(/\D/g, ''))}
        erro={erro || null}
      />

      <div className="modal-acoes">
        <button type="button" className="btn ghost" onClick={aoFechar}>
          Cancelar
        </button>
        <button type="button" className="btn vermelho" onClick={() => void desativar()}>
          Desligar
        </button>
      </div>
    </Modal>
  );
}

// ── Computadores lembrados ─────────────────────────────────────────────────

export function BlocoDispositivos() {
  const toast = useToast();
  const [lista, setLista] = useState<DispositivoConfiavel[] | null>(null);
  const [erro, setErro] = useState('');
  const [esquecendo, setEsquecendo] = useState<string | null>(null);

  const carregar = useCallback(async () => {
    setErro('');
    try {
      setLista(await authApi.dispositivos());
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não consegui carregar os aparelhos.');
    }
  }, []);

  useEffect(() => {
    void carregar();
  }, [carregar]);

  async function esquecer(id: string) {
    const todos = id === 'todos';
    try {
      const r = await authApi.esquecerDispositivo(id);
      // Se apagou tudo, o token guardado neste navegador também perdeu a
      // validade — deixá-lo lá faria o login mandar um token morto.
      if (todos) armazenamento.remDispositivo();
      toast('ok', r.mensagem);
      void carregar();
    } catch (e) {
      toast('erro', e instanceof Error ? e.message : 'Não consegui esquecer.');
    }
  }

  if (erro) return <div className="alerta erro">{erro}</div>;
  if (lista === null) return <p className="texto-secundario">Carregando…</p>;

  return (
    <>
      {lista.length === 0 ? (
        <p className="texto-explicativo">
          Nenhum aparelho lembrado. Com a verificação em duas etapas ligada, marque "não pedir o
          código de novo neste computador" ao entrar para deixar de digitar o código toda vez neste
          aparelho.
        </p>
      ) : (
        <>
          <div className="cards">
            {lista.map((d) => (
              <div className="card" key={d.id}>
                <div className="card-h">
                  <div>
                    <div className="card-nome"><Icone nome="laptop" tamanho={13} /> {d.apelido || 'Aparelho'}</div>
                    <div className="card-sub">
                      IP {d.ip} · último acesso {fDataHora(d.ultimo_uso)}
                    </div>
                  </div>
                  <button type="button" className="btn ghost sm" onClick={() => setEsquecendo(d.id)}>
                    Esquecer
                  </button>
                </div>
                <div className="card-meta">
                  <Tag>Válido até {fData(d.expira_em)}</Tag>
                </div>
              </div>
            ))}
          </div>

          <button
            type="button"
            className="btn ghost sm margem-topo"
            onClick={() => setEsquecendo('todos')}
          >
            <Icone nome="ban" tamanho={15} /> Esquecer todos os aparelhos
          </button>
        </>
      )}

      <Confirmacao
        aberto={esquecendo !== null}
        aoFechar={() => setEsquecendo(null)}
        aoConfirmar={() => esquecendo && void esquecer(esquecendo)}
        titulo={esquecendo === 'todos' ? 'Esquecer todos os aparelhos?' : 'Esquecer este aparelho?'}
        texto={
          esquecendo === 'todos'
            ? 'Todos os computadores vão pedir o código de verificação no próximo acesso. Use isto se perdeu um aparelho ou desconfia de algum acesso.'
            : 'Este computador vai pedir o código de verificação no próximo acesso.'
        }
        icone="laptop"
        textoOk="Esquecer"
        perigo
      />
    </>
  );
}
