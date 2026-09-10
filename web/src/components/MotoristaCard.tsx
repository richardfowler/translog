import { Icone } from '@/components/layout/Icone';
import { Tag } from '@/components/ui/Estado';
import type { Motorista } from '@/types/motorista';
import { alertaCnh, fCpf, fTel } from '@/utils/rotulos';

/**
 * A linha de motorista, no desenho da referência: avatar, identidade, selo de
 * operação, cidade, veículo e a seta.
 *
 * Um componente só, usado no dashboard e na lista de Motoristas — antes eram
 * dois desenhos parecidos que iam divergindo a cada mudança.
 *
 * ── Sobre o CPF ───────────────────────────────────────────────────────
 * `m.cpf` chega da API já mascarado para operador e colaborador; inteiro só
 * para admin e para o próprio dono. A regra é do servidor
 * (`backend/lib/apresentacao.js`) e esta tela não a contorna: ela desenha o
 * que recebeu. Se aparecer mascarado, é porque o perfil de quem está olhando
 * não tem direito ao número.
 */

/** Total de módulos do treinamento. O backend manda em `treino_total`; 5 é o
 *  padrão do original para o caso de a lista não trazer o campo. */
const TREINO_TOTAL_PADRAO = 5;

/** As iniciais para o avatar. Não há foto de motorista no schema. */
function iniciais(nome: string): string {
  const partes = nome.trim().split(/\s+/).filter(Boolean);
  if (partes.length === 0) return '?';
  if (partes.length === 1) return partes[0].slice(0, 2).toUpperCase();
  return (partes[0][0] + partes[partes.length - 1][0]).toUpperCase();
}

function TagsPendencias({ m }: { m: Motorista }) {
  const total = m.treino_total ?? TREINO_TOTAL_PADRAO;
  const vistos = m.treino_vistos ?? null;
  const cnh = alertaCnh(m.validade_cnh);

  return (
    <>
      {cnh && (
        <Tag cor={cnh.cor}>
          <Icone nome="id-card" tamanho={12} />
          {cnh.texto}
        </Tag>
      )}

      {m.tipo_motorista === 'esporadico' && (
        <Tag cor="lar">
          <Icone nome="calendar-days" tamanho={12} />
          Esporádico{m.dias_esporadico ? `: ${m.dias_esporadico}` : ''}
        </Tag>
      )}

      {vistos !== null &&
        (vistos === 0 ? (
          <Tag cor="verm">
            <Icone nome="graduation-cap" tamanho={12} />
            Treinamento não iniciado
          </Tag>
        ) : vistos < total ? (
          <Tag cor="lar">
            <Icone nome="graduation-cap" tamanho={12} />
            Treinamento {vistos}/{total}
          </Tag>
        ) : null)}

      {!!m.pagamentos_pendentes && m.pagamentos_pendentes > 0 && (
        <Tag cor="lar">
          <Icone nome="banknote" tamanho={12} />
          {m.pagamentos_pendentes} pagamento{m.pagamentos_pendentes > 1 ? 's' : ''} p/ aprovar
        </Tag>
      )}

      {!!m.feedbacks_abertos && m.feedbacks_abertos > 0 && (
        <Tag cor="verm">
          <Icone nome="message-square" tamanho={12} />
          {m.feedbacks_abertos} ocorrência{m.feedbacks_abertos > 1 ? 's' : ''} aberta
          {m.feedbacks_abertos > 1 ? 's' : ''}
        </Tag>
      )}
    </>
  );
}

export function MotoristaCard({ m, aoAbrir }: { m: Motorista; aoAbrir?: (id: string) => void }) {
  const grupo = m.operacao ?? null;
  const clicavel = Boolean(aoAbrir);

  const conteudo = (
    <>
      <span className="linha-mot-avatar" aria-hidden="true">
        {iniciais(m.nome)}
      </span>

      <span className="linha-mot-identidade">
        <span className="linha-mot-nome">{m.nome}</span>
        <span className="linha-mot-doc">
          CPF {fCpf(m.cpf)}
          {fTel(m.telefone) ? ` · ${fTel(m.telefone)}` : ''}
        </span>
      </span>

      <span className="linha-mot-operacao">
        <span className={`selo-op${grupo ? '' : ' sem'}`}>{grupo ?? 'Sem operação'}</span>
      </span>

      <span className="linha-mot-coluna">
        <span className="linha-mot-dado">
          <Icone nome="map-pin" tamanho={14} />
          {m.cidade_base || 'Cidade não informada'}
        </span>
        {/* "Em rota" é calculado no SELECT: existe rota em trânsito para ele
            agora. Sem rota em trânsito a linha some, em vez de dizer "parado"
            — o sistema não sabe se ele está parado, só sabe que não há rota. */}
        {m.em_rota && <span className="linha-mot-estado em-rota">Em rota</span>}
      </span>

      <span className="linha-mot-coluna">
        <span className="linha-mot-dado">
          <Icone nome="truck" tamanho={14} />
          {m.modelo || 'Sem veículo'}
        </span>
        {m.placa && <span className="linha-mot-estado">Placa: {m.placa}</span>}
      </span>

      {clicavel && (
        <span className="linha-mot-seta" aria-hidden="true">
          <Icone nome="chevron-right" tamanho={17} />
        </span>
      )}
    </>
  );

  const pendencias = (
    <span className="linha-mot-tags">
      <TagsPendencias m={m} />
    </span>
  );

  if (!clicavel) {
    return (
      <div className="linha-mot">
        <span className="linha-mot-corpo">{conteudo}</span>
        {pendencias}
      </div>
    );
  }

  return (
    <div className="linha-mot">
      <button type="button" className="linha-mot-corpo" onClick={() => aoAbrir?.(m.id)}>
        {conteudo}
      </button>
      {pendencias}
    </div>
  );
}
