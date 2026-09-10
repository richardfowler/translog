import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { Icone } from './Icone';
import { useAuth } from '@/contexts/AuthContext';
import { useNotificacoes } from '@/contexts/NotificacoesContext';
import { useToast } from '@/contexts/ToastContext';
import { caminhoDaSecaoLegada, itemPorCaminho } from '@/navegacao';
import type { Notificacao } from '@/services/notificacoes';
import { fQuando } from '@/utils/formato';

/**
 * Sininho de notificações.
 *
 * Existe porque o motorista mandava a solicitação e ficava no escuro: só
 * descobria a aprovação ou a reprovação se resolvesse abrir a tela por conta
 * própria. Recarrega a cada 60 segundos, como no original, para a resposta
 * aparecer sem a pessoa precisar atualizar a página.
 *
 * O timer e o listener de "clicar fora" agora são criados e desfeitos pelo
 * ciclo de vida do componente; no app.js eles ficavam presos ao documento e ao
 * `window._timerNotif` para sempre.
 */

/**
 * O tipo da notificação escolhe o ícone. Eram emoji (✅ ❌ 🔍 💬 🎉 ⚠), e
 * numa lista de dez avisos empilhados a mistura de desenhos coloridos com o
 * traço do resto do sistema é o que mais dá aparência de sistema antigo.
 *
 * `cor` acompanha o ícone: só o desenho não diz se a notícia é boa ou ruim
 * tão rápido quanto o verde e o vermelho diziam.
 */
const ICONE_NOTIF: Record<string, { ic: string; cor: string }> = {
  fechamento_aprovado: { ic: 'check-circle-2', cor: 'ok' },
  fechamento_reprovado: { ic: 'circle-x', cor: 'ruim' },
  fechamento_em_analise: { ic: 'search', cor: 'neutro' },
  ocorrencia_respondida: { ic: 'message-square', cor: 'neutro' },
  ocorrencia_resolvida: { ic: 'check-circle-2', cor: 'ok' },
  ocorrencia_em_analise: { ic: 'search', cor: 'neutro' },
  comprovante_aprovado: { ic: 'check-circle-2', cor: 'ok' },
  comprovante_reprovado: { ic: 'circle-x', cor: 'ruim' },
  cadastro_aprovado: { ic: 'party-popper', cor: 'ok' },
  cadastro_suspenso: { ic: 'alert-triangle', cor: 'aviso' },
  cadastro_inativo: { ic: 'alert-triangle', cor: 'aviso' },
};

const NOTIF_PADRAO = { ic: 'bell', cor: 'neutro' };

export function SinoNotificacoes() {
  const { pode } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const { lista, naoLidas, recarregar, marcarLidas } = useNotificacoes();
  const [aberto, setAberto] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);

  // A busca e o timer de 60s vivem no ProvedorNotificacoes: o sino, o
  // contador do menu e o painel de eventos leem a MESMA lista, em vez de
  // cada um pedir a sua a cada minuto.
  const carregar = recarregar;

  // Fecha ao clicar fora — senão o painel fica preso na tela.
  useEffect(() => {
    if (!aberto) return;
    const aoClicar = (e: MouseEvent) => {
      if (!wrap.current?.contains(e.target as Node)) setAberto(false);
    };
    document.addEventListener('click', aoClicar);
    return () => document.removeEventListener('click', aoClicar);
  }, [aberto]);

  function alternar() {
    const abrindo = !aberto;
    setAberto(abrindo);
    if (abrindo) void carregar();
  }

  async function abrirNotificacao(n: Notificacao) {
    try {
      await marcarLidas([n.id]);
    } catch {
      /* marcar como lida não pode impedir a navegação */
    }
    setAberto(false);

    // Mesma barreira do `podeAbrir()`: uma notificação antiga não pode levar
    // alguém para uma área que o perfil dele não abre mais.
    const destino = n.secao ? caminhoDaSecaoLegada(n.secao) : null;
    if (destino) {
      const item = itemPorCaminho(destino);
      if (!item?.recurso || pode(item.recurso)) navigate(destino);
    }
    void carregar();
  }

  async function marcarTodas() {
    try {
      await marcarLidas();
    } catch (e) {
      toast('erro', e instanceof Error ? e.message : 'Não consegui marcar como lidas.');
    }
  }

  return (
    <div className="sino-wrap" ref={wrap}>
      <button
        type="button"
        className={`sino${naoLidas > 0 ? ' tem-novas' : ''}`}
        onClick={alternar}
        aria-label="Notificações"
        aria-expanded={aberto}
      >
        <Icone nome="bell" />
        {naoLidas > 0 && <span className="sino-contador">{naoLidas > 9 ? '9+' : naoLidas}</span>}
      </button>

      <div className={`sino-painel${aberto ? ' aberto' : ''}`}>
        <div className="sino-painel-h">
          <strong>Notificações</strong>
          <button type="button" className="btn ghost sm" onClick={() => void marcarTodas()}>
            Marcar todas como lidas
          </button>
        </div>

        <div>
          {lista === null ? (
            <p className="sino-vazio">Carregando…</p>
          ) : lista.length === 0 ? (
            <p className="sino-vazio">
              Nada por aqui ainda.
              <br />
              Avisamos você quando algo mudar.
            </p>
          ) : (
            lista.map((n) => (
              <div
                key={n.id}
                className={`sino-item${n.lida ? '' : ' nao-lida'}`}
                role="button"
                tabIndex={0}
                onClick={() => void abrirNotificacao(n)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    void abrirNotificacao(n);
                  }
                }}
              >
                <div className={`sino-ic ${(ICONE_NOTIF[n.tipo] ?? NOTIF_PADRAO).cor}`}>
                  <Icone nome={(ICONE_NOTIF[n.tipo] ?? NOTIF_PADRAO).ic} tamanho={18} />
                </div>
                <div className="sino-txt">
                  <div className="sino-titulo">{n.titulo}</div>
                  {n.mensagem ? <div className="sino-msg">{n.mensagem}</div> : null}
                  <div className="sino-quando">{fQuando(n.criado_em)}</div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
