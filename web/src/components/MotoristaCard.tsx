import { Badge, Tag } from '@/components/ui/Estado';
import type { Motorista } from '@/types/motorista';
import { alertaCnh, fCpf, fTel } from '@/utils/rotulos';

/**
 * O card de motorista, do jeito que ele aparece no dashboard e na lista.
 *
 * As "tags de pendência" (`tagsPendencias` no app.js) vêm prontas do backend:
 * treinamento incompleto, fechamento aguardando aprovação e ocorrência ainda
 * em aberto. As contas são feitas na consulta SQL — a tela só desenha.
 */

/** Total de módulos do treinamento. O backend manda em `treino_total`; 5 é o
 *  padrão do original para o caso de a lista não trazer o campo. */
const TREINO_TOTAL_PADRAO = 5;

function TagsPendencias({ m }: { m: Motorista }) {
  const total = m.treino_total ?? TREINO_TOTAL_PADRAO;
  const vistos = m.treino_vistos ?? null;

  return (
    <>
      {vistos !== null &&
        (vistos === 0 ? (
          <Tag cor="verm">🎓 Treinamento não iniciado</Tag>
        ) : vistos < total ? (
          <Tag cor="lar">
            🎓 Treinamento {vistos}/{total}
          </Tag>
        ) : (
          <Tag cor="lima">🎓 Treinamento OK</Tag>
        ))}

      {!!m.pagamentos_pendentes && m.pagamentos_pendentes > 0 && (
        <Tag cor="lar">
          💰 {m.pagamentos_pendentes} pagamento{m.pagamentos_pendentes > 1 ? 's' : ''} p/ aprovar
        </Tag>
      )}

      {!!m.feedbacks_abertos && m.feedbacks_abertos > 0 && (
        <Tag cor="verm">
          💬 {m.feedbacks_abertos} ocorrência{m.feedbacks_abertos > 1 ? 's' : ''} aberta
          {m.feedbacks_abertos > 1 ? 's' : ''}
        </Tag>
      )}
    </>
  );
}

export function MotoristaCard({ m, aoAbrir }: { m: Motorista; aoAbrir?: (id: string) => void }) {
  const cnh = alertaCnh(m.validade_cnh);

  return (
    <div
      className="card aprovado card-clicavel"
      role={aoAbrir ? 'button' : undefined}
      tabIndex={aoAbrir ? 0 : undefined}
      onClick={() => aoAbrir?.(m.id)}
      onKeyDown={(e) => {
        if (aoAbrir && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault();
          aoAbrir(m.id);
        }
      }}
    >
      <div className="card-h">
        <div>
          <div className="card-nome">{m.nome}</div>
          <div className="card-sub">
            CPF {fCpf(m.cpf)} · {fTel(m.telefone) || '–'}
          </div>
        </div>
        <Badge status={m.operacao ? 'aprovado' : 'pendente'}>{m.operacao || 'Sem operação'}</Badge>
      </div>

      <div className="card-meta">
        {m.cidade_base && <Tag>📍 {m.cidade_base}</Tag>}
        {m.tipo_motorista === 'esporadico' && (
          <Tag cor="lar">
            📅 Esporádico{m.dias_esporadico ? `: ${m.dias_esporadico}` : ''}
          </Tag>
        )}
        {cnh && <Tag cor={cnh.cor}>{cnh.texto}</Tag>}
        <TagsPendencias m={m} />
      </div>
    </div>
  );
}
