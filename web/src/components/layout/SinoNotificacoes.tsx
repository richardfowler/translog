import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { Icone } from './Icone';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { caminhoDaSecaoLegada, itemPorCaminho } from '@/navegacao';
import * as notifApi from '@/services/notificacoes';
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

const ICONE_NOTIF: Record<string, string> = {
  fechamento_aprovado: '✅',
  fechamento_reprovado: '❌',
  fechamento_em_analise: '🔍',
  ocorrencia_respondida: '💬',
  ocorrencia_resolvida: '✅',
  ocorrencia_em_analise: '🔍',
  comprovante_aprovado: '✅',
  comprovante_reprovado: '❌',
  cadastro_aprovado: '🎉',
  cadastro_suspenso: '⚠️',
  cadastro_inativo: '⚠️',
};

const INTERVALO_RECARGA = 60_000;

export function SinoNotificacoes() {
  const { usuario, pode } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [aberto, setAberto] = useState(false);
  const [naoLidas, setNaoLidas] = useState(0);
  const [lista, setLista] = useState<Notificacao[] | null>(null);
  const wrap = useRef<HTMLDivElement>(null);

  const carregar = useCallback(async () => {
    if (!usuario) return;
    try {
      const { nao_lidas, notificacoes } = await notifApi.listar();
      setNaoLidas(nao_lidas);
      setLista(notificacoes);
    } catch {
      // Falhar em buscar notificação nunca pode atrapalhar o resto da tela.
    }
  }, [usuario]);

  // Carrega ao entrar e reconfere de tempos em tempos.
  useEffect(() => {
    void carregar();
    const t = setInterval(() => void carregar(), INTERVALO_RECARGA);
    return () => clearInterval(t);
  }, [carregar]);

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
      await notifApi.marcarLidas([n.id]);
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
      await notifApi.marcarLidas();
      void carregar();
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
                <div className="sino-ic">{ICONE_NOTIF[n.tipo] || '🔔'}</div>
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
