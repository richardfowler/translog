import { useRef, useState } from 'react';

import { Icone } from '@/components/layout/Icone';
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/contexts/AuthContext';
import * as authApi from '@/services/auth';
import { SECOES } from './textoPrivacidade';

/**
 * Ciência da Política de Privacidade — aparece uma vez por versão do texto.
 *
 * Duas decisões de desenho que vale registrar:
 *
 * 1. O texto é LIDO AQUI, inteiro, e não escondido atrás de um link. Caixa
 *    de "li e aceito" ao lado de um link que ninguém abre é o formato que
 *    deu má fama ao aceite — e, para a LGPD, o que importa é o acesso
 *    facilitado à informação (art. 9º), não a caixa marcada.
 *
 * 2. O botão só habilita depois que a pessoa chega ao fim do texto. Não é
 *    obstáculo: é a diferença entre poder demonstrar que o conteúdo foi
 *    apresentado e apenas ter um clique registrado.
 */
export function AceitePrivacidade() {
  const { usuario, atualizarUsuario, sair } = useAuth();
  const corpo = useRef<HTMLDivElement>(null);

  const [leu, setLeu] = useState(false);
  const [marcou, setMarcou] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState('');

  function aoRolar() {
    const el = corpo.current;
    if (!el || leu) return;
    // 24px de folga: em telas altas o texto pode caber inteiro sem rolagem,
    // e aí a condição já nasce satisfeita — que é o certo.
    if (el.scrollTop + el.clientHeight >= el.scrollHeight - 24) setLeu(true);
  }

  async function aceitar() {
    setErro('');
    setEnviando(true);
    try {
      const r = await authApi.aceitarPolitica();
      atualizarUsuario({
        politica: {
          aceita: true,
          versao_atual: r.versao_atual,
          versao_aceita: r.versao_atual,
          aceita_em: r.aceita_em,
        },
      });
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não consegui registrar. Tente de novo.');
      setEnviando(false);
    }
  }

  const jaTinhaAceitoOutra = !!usuario?.politica?.versao_aceita;

  return (
    <div className="aceite">
      <div className="aceite-cartao">
        <div className="aceite-topo">
          <div className="aceite-ic">
            <Icone nome="shield-check" tamanho={24} />
          </div>
          <div>
            <h1>Política de Privacidade</h1>
            <p className="aceite-sub">
              {jaTinhaAceitoOutra
                ? 'Atualizamos o texto. Dê uma olhada no que mudou e confirme que leu.'
                : 'Antes de começar, veja o que o sistema guarda sobre você e por quê. É rápido.'}
            </p>
          </div>
        </div>

        <div className="aceite-corpo" ref={corpo} onScroll={aoRolar} tabIndex={0}>
          {SECOES.map((s) => (
            <section key={s.titulo}>
              <h2>{s.titulo}</h2>
              {s.corpo}
            </section>
          ))}
          <p className="aceite-versao">
            Versão {usuario?.politica?.versao_atual ?? '—'} · Imediato Nexway
          </p>
        </div>

        {!leu && (
          <p className="aceite-dica">
            <Icone nome="arrow-right" tamanho={13} /> Role o texto até o fim para liberar a
            confirmação.
          </p>
        )}

        <label className={`aceite-marca${leu ? '' : ' desligada'}`}>
          <input
            type="checkbox"
            checked={marcou}
            disabled={!leu}
            onChange={(e) => setMarcou(e.target.checked)}
          />
          <span>
            Li a Política de Privacidade e entendi quais dados a Imediato Nexway trata e com que
            finalidade.
          </span>
        </label>

        {erro && <div className="alerta erro">{erro}</div>}

        <div className="aceite-acoes">
          {/* Sem esta porta, quem entrou na conta errada fica preso. */}
          <button type="button" className="btn ghost" onClick={sair}>
            <Icone nome="log-out" tamanho={15} /> Sair
          </button>
          <Button onPress={() => void aceitar()} isDisabled={!marcou || enviando}>
            {enviando ? 'Registrando…' : 'Confirmar e continuar'}
          </Button>
        </div>
      </div>
    </div>
  );
}
