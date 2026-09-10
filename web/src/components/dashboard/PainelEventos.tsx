import { useNavigate } from 'react-router-dom';

import { Icone } from '@/components/layout/Icone';
import { Esqueleto } from '@/components/ui/Estado';
import { useAuth } from '@/contexts/AuthContext';
import { useNotificacoes } from '@/contexts/NotificacoesContext';
import { caminhoDaSecaoLegada, itemPorCaminho } from '@/navegacao';
import { fQuando } from '@/utils/formato';

/**
 * "Últimos eventos" — a coluna da direita do dashboard.
 *
 * A fonte é real: as notificações que o sistema já emite, com o mesmo
 * `criado_em` que o sino usa. Nada de atividade inventada.
 *
 * O clique leva à tela do evento passando pela MESMA barreira do sino: uma
 * notificação antiga não pode levar alguém a uma área que o perfil dele não
 * abre mais. Esconder o item nunca protegeu nada — quem recusa é o servidor —
 * mas mandar a pessoa para um 403 é UX ruim à toa.
 */

const TOM_POR_TIPO: Record<string, { cor: string; icone: string }> = {
  fechamento_aprovado: { cor: 'nc-verde', icone: 'check-circle-2' },
  fechamento_reprovado: { cor: 'nc-laranja', icone: 'alert-triangle' },
  fechamento_em_analise: { cor: 'nc-azul', icone: 'hourglass' },
  ocorrencia_respondida: { cor: 'nc-azul', icone: 'message-square' },
  ocorrencia_resolvida: { cor: 'nc-verde', icone: 'check-circle-2' },
  ocorrencia_em_analise: { cor: 'nc-azul', icone: 'hourglass' },
  comprovante_aprovado: { cor: 'nc-verde', icone: 'check-circle-2' },
  comprovante_reprovado: { cor: 'nc-laranja', icone: 'alert-triangle' },
  cadastro_aprovado: { cor: 'nc-verde', icone: 'check-circle-2' },
  cadastro_suspenso: { cor: 'nc-laranja', icone: 'alert-triangle' },
  cadastro_inativo: { cor: 'nc-cinza', icone: 'ban' },
};

const PADRAO = { cor: 'nc-cinza', icone: 'bell' };

export function PainelEventos({ limite = 5 }: { limite?: number }) {
  const { lista, marcarLidas } = useNotificacoes();
  const { pode } = useAuth();
  const navigate = useNavigate();

  const eventos = (lista ?? []).slice(0, limite);

  async function abrir(id: string, secao: string | null) {
    try {
      await marcarLidas([id]);
    } catch {
      /* marcar como lida não pode impedir a navegação */
    }
    const destino = secao ? caminhoDaSecaoLegada(secao) : null;
    if (!destino) return;
    const item = itemPorCaminho(destino);
    if (!item?.recurso || pode(item.recurso)) navigate(destino);
  }

  return (
    <section className="painel">
      <div className="painel-cabeca">
        <div>
          <div className="painel-nome">Últimos eventos</div>
          <div className="painel-legenda">O que mudou por aqui</div>
        </div>
      </div>

      <div className="painel-corpo">
        {lista === null ? (
          <div className="eventos" aria-busy="true">
            <Esqueleto variante="linha" />
            <Esqueleto variante="linha" />
            <Esqueleto variante="linha" />
          </div>
        ) : eventos.length === 0 ? (
          <p className="painel-legenda">
            Nada por aqui ainda. Avisamos você quando algo mudar.
          </p>
        ) : (
          <div className="eventos">
            {eventos.map((n) => {
              const tom = TOM_POR_TIPO[n.tipo] ?? PADRAO;
              return (
                <button
                  key={n.id}
                  type="button"
                  className="evento"
                  onClick={() => void abrir(n.id, n.secao)}
                >
                  <span className={`evento-ic ${tom.cor}`} aria-hidden="true">
                    <Icone nome={tom.icone} tamanho={15} />
                  </span>
                  <span className="evento-txt">
                    <span className="evento-titulo">{n.titulo}</span>
                    <span className="evento-quando">{fQuando(n.criado_em)}</span>
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
