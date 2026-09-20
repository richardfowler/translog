import { useCallback, useEffect, useRef, useState } from 'react';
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
 *
 * Abrir o painel marca como lido o que está nele: o aviso some da lista de
 * novas e o contador zera, sem depender de ninguém lembrar de clicar em
 * "marcar todas". Nada é apagado — a aba "Lidas" guarda o histórico.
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
  espelho_solicitado: { ic: 'mailbox', cor: 'neutro' },
  espelho_enviado: { ic: 'file-text', cor: 'ok' },
  espelho_recusado: { ic: 'circle-x', cor: 'ruim' },
  cadastro_aprovado: { ic: 'party-popper', cor: 'ok' },
  cadastro_suspenso: { ic: 'alert-triangle', cor: 'aviso' },
  cadastro_inativo: { ic: 'alert-triangle', cor: 'aviso' },
};

const NOTIF_PADRAO = { ic: 'bell', cor: 'neutro' };

/** Quanto o painel precisa ficar aberto para o aviso contar como visto. */
const MS_ATE_CONTAR_COMO_VISTA = 1500;

export function SinoNotificacoes() {
  const { pode } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const { lista, naoLidas, recarregar, marcarLidas } = useNotificacoes();
  const [aberto, setAberto] = useState(false);
  /** Alterna entre as novas e o histórico do que já foi lido. */
  const [verLidas, setVerLidas] = useState(false);
  /**
   * As que foram marcadas como lidas COM O PAINEL ABERTO. Elas continuam na
   * lista enquanto ele não fecha — um aviso que some debaixo do cursor é pior
   * que um aviso que fica. Some na próxima vez que o painel abrir.
   */
  const [vistasAgora, setVistasAgora] = useState<string[]>([]);
  const wrap = useRef<HTMLDivElement>(null);
  // O timer abaixo dispara depois de o painel abrir e precisa da lista mais
  // recente, não da que existia no momento em que ele foi criado.
  const listaRef = useRef(lista);
  listaRef.current = lista;

  // A busca e o timer de 60s vivem no ProvedorNotificacoes: o sino, o
  // contador do menu e o painel de eventos leem a MESMA lista, em vez de
  // cada um pedir a sua a cada minuto.
  const carregar = recarregar;

  const fechar = useCallback(() => {
    setAberto(false);
    setVistasAgora([]);
    setVerLidas(false);
  }, []);

  // Fecha ao clicar fora — senão o painel fica preso na tela.
  useEffect(() => {
    if (!aberto) return;
    const aoClicar = (e: MouseEvent) => {
      if (!wrap.current?.contains(e.target as Node)) fechar();
    };
    document.addEventListener('click', aoClicar);
    return () => document.removeEventListener('click', aoClicar);
  }, [aberto, fechar]);

  /**
   * Abrir o painel É ver o aviso: passado um instante, o que está na tela
   * vira lido sozinho e não volta a aparecer entre as novas. Antes era
   * preciso clicar em "Marcar todas como lidas", e quem não clicava
   * carregava um contador que nunca zerava — o sino perdia o sentido de
   * "tem coisa nova aqui".
   *
   * Nada é apagado: o que foi lido continua acessível na aba "Lidas".
   */
  useEffect(() => {
    if (!aberto) return;
    const t = setTimeout(() => {
      const novas = (listaRef.current ?? []).filter((n) => !n.lida).map((n) => n.id);
      if (!novas.length) return;
      setVistasAgora((atuais) => [...new Set([...atuais, ...novas])]);
      void marcarLidas(novas).catch(() => {
        /* não conseguir marcar não pode quebrar o painel */
      });
    }, MS_ATE_CONTAR_COMO_VISTA);
    return () => clearTimeout(t);
  }, [aberto, marcarLidas]);

  function alternar() {
    if (aberto) {
      // Fechou: na próxima abertura o painel começa limpo, só com o que
      // chegou depois.
      fechar();
      return;
    }
    setAberto(true);
    void carregar();
  }

  async function abrirNotificacao(n: Notificacao) {
    try {
      await marcarLidas([n.id]);
    } catch {
      /* marcar como lida não pode impedir a navegação */
    }
    fechar();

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
      const novas = (lista ?? []).filter((n) => !n.lida).map((n) => n.id);
      setVistasAgora((atuais) => [...new Set([...atuais, ...novas])]);
      await marcarLidas();
    } catch (e) {
      toast('erro', e instanceof Error ? e.message : 'Não consegui marcar como lidas.');
    }
  }

  // "Novas" inclui o que acabou de ser marcado com o painel aberto; o resto
  // vai para o histórico.
  const novas = (lista ?? []).filter((n) => !n.lida || vistasAgora.includes(n.id));
  const lidas = (lista ?? []).filter((n) => n.lida && !vistasAgora.includes(n.id));
  const visiveis = verLidas ? lidas : novas;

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
          <strong>{verLidas ? 'Já lidas' : 'Notificações'}</strong>
          {verLidas ? (
            <button type="button" className="btn ghost sm" onClick={() => setVerLidas(false)}>
              ‹ Voltar às novas
            </button>
          ) : naoLidas > 0 ? (
            <button type="button" className="btn ghost sm" onClick={() => void marcarTodas()}>
              Marcar todas como lidas
            </button>
          ) : (
            <button type="button" className="btn ghost sm" onClick={() => setVerLidas(true)}>
              Ver lidas
            </button>
          )}
        </div>

        <div>
          {lista === null ? (
            <p className="sino-vazio">Carregando…</p>
          ) : visiveis.length === 0 ? (
            <p className="sino-vazio">
              {verLidas ? (
                'Nenhuma notificação lida ainda.'
              ) : lidas.length > 0 ? (
                <>
                  Tudo visto por aqui.
                  <br />
                  <button type="button" className="link-verde" onClick={() => setVerLidas(true)}>
                    Ver as já lidas
                  </button>
                </>
              ) : (
                <>
                  Nada por aqui ainda.
                  <br />
                  Avisamos você quando algo mudar.
                </>
              )}
            </p>
          ) : (
            visiveis.map((n) => (
              <div
                key={n.id}
                className={`sino-item${n.lida ? ' ja-lida' : ' nao-lida'}`}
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
