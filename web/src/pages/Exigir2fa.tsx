import { useEffect, useState } from 'react';

import { Icone } from '@/components/layout/Icone';
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import * as authApi from '@/services/auth';
import { copiarTexto } from '@/utils/area-transferencia';

/**
 * A tela que aparece quando o prazo da verificação em duas etapas venceu.
 *
 * Não é um modal: modal se fecha, e aqui não há para onde voltar — o servidor
 * responde 403 em tudo que não seja a própria ativação. Fingir que existe um
 * "depois" seria mentir para a pessoa e deixá-la rodando em círculo.
 *
 * O tom importa. Quem chega aqui não fez nada de errado: passou o prazo de
 * uma regra nova. A tela explica o motivo, mostra o caminho e não trata
 * ninguém como invasor.
 *
 * A ativação em si reaproveita as mesmas rotas do bloco de Segurança
 * (`iniciar2fa` → QR, `ativar2fa` → confirma e devolve os códigos de
 * recuperação). O que muda é só a moldura e o texto.
 */
export function Exigir2fa() {
  const { atualizarUsuario, sair } = useAuth();
  const toast = useToast();

  const [qr, setQr] = useState('');
  const [segredo, setSegredo] = useState('');
  const [codigo, setCodigo] = useState('');
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [codigos, setCodigos] = useState<string[] | null>(null);

  useEffect(() => {
    let vivo = true;
    authApi
      .iniciar2fa()
      .then((r) => {
        if (!vivo) return;
        setQr(r.qr);
        // Em grupos de 4, para dar para digitar à mão sem errar quando a
        // câmera não lê o QR.
        setSegredo(r.segredo.replace(/(.{4})/g, '$1 ').trim());
      })
      .catch((e: unknown) => {
        if (vivo) setErro(e instanceof Error ? e.message : 'Não consegui iniciar a ativação.');
      });
    return () => {
      vivo = false;
    };
  }, []);

  async function ativar() {
    setErro('');
    setEnviando(true);
    try {
      const r = await authApi.ativar2fa(codigo.trim());
      // Os códigos de recuperação aparecem UMA vez. A tela não avança
      // sozinha depois de ativar: quem sair daqui sem guardá-los fica sem
      // caminho de volta se perder o celular.
      setCodigos(r.codigos_recuperacao);
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Código inválido.');
    } finally {
      setEnviando(false);
    }
  }

  function copiar() {
    if (!codigos) return;
    void copiarTexto(
      'Códigos de recuperação — TransLog imediato nexway\n' +
        '(cada um serve uma vez; guarde fora do celular)\n\n' +
        codigos.join('\n'),
      () => toast('ok', 'Códigos copiados. Guarde num lugar seguro.'),
      (t) => toast('aviso', `Copie manualmente: ${t}`)
    );
  }

  return (
    <div className="exigir2fa">
      <div className="exigir2fa-cartao">
        {codigos ? (
          <>
            <div className="exigir2fa-ic ok">
              <Icone nome="shield-check" tamanho={26} />
            </div>
            <h1>Pronto, sua conta está protegida</h1>
            <p className="exigir2fa-sub">
              Guarde os códigos abaixo <strong>fora do celular</strong>. Cada um serve uma vez, e
              são eles que te devolvem o acesso se você trocar ou perder o aparelho.
            </p>

            <ul className="exigir2fa-codigos">
              {codigos.map((c) => (
                <li key={c}>{c}</li>
              ))}
            </ul>

            <div className="exigir2fa-acoes">
              <button type="button" className="btn outline" onClick={copiar}>
                <Icone nome="clipboard-copy" tamanho={15} /> Copiar códigos
              </button>
              <Button
                onPress={() =>
                  atualizarUsuario({
                    totp_ativo: true,
                    dois_fatores: { ativo: true, pendente: false, bloqueado: false },
                  })
                }
              >
                Entrar no sistema
              </Button>
            </div>
          </>
        ) : (
          <>
            <div className="exigir2fa-ic">
              <Icone nome="lock" tamanho={26} />
            </div>
            <h1>Ative a verificação em duas etapas</h1>
            <p className="exigir2fa-sub">
              O prazo para ativar terminou. A partir de agora ela é necessária para entrar — é o
              que impede que alguém com a sua senha acesse os dados dos motoristas.
            </p>

            <ol className="exigir2fa-passos">
              <li>
                Abra um aplicativo autenticador no celular (Google Authenticator, Microsoft
                Authenticator ou o que você já usar).
              </li>
              <li>Leia o QR code abaixo — ou digite o código, se a câmera não ajudar.</li>
              <li>Informe os 6 dígitos que o aplicativo mostrar.</li>
            </ol>

            {qr ? (
              <div className="exigir2fa-qr">
                <img src={qr} alt="QR code para o aplicativo autenticador" />
                <div>
                  <span className="exigir2fa-rot">Ou digite este código</span>
                  <code>{segredo}</code>
                </div>
              </div>
            ) : (
              !erro && <p className="texto-secundario">Preparando o QR code…</p>
            )}

            <div className="campo">
              <label htmlFor="e2fa-codigo">Código de 6 dígitos</label>
              <input
                id="e2fa-codigo"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                placeholder="000000"
                value={codigo}
                onChange={(e) => setCodigo(e.target.value.replace(/\D/g, ''))}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && codigo.length === 6) void ativar();
                }}
              />
            </div>

            {erro && <div className="alerta erro">{erro}</div>}

            <div className="exigir2fa-acoes">
              {/* Sair é a única outra porta, e ela precisa existir: sem isso
                  quem abriu na conta errada fica preso na tela. */}
              <button type="button" className="btn ghost" onClick={sair}>
                <Icone nome="log-out" tamanho={15} /> Sair
              </button>
              <Button onPress={() => void ativar()} isDisabled={codigo.length !== 6 || enviando}>
                {enviando ? 'Conferindo…' : 'Ativar e continuar'}
              </Button>
            </div>

            <p className="exigir2fa-ajuda">
              Sem celular agora? Peça a um administrador — ele consegue destravar a sua conta.
            </p>
          </>
        )}
      </div>
    </div>
  );
}
