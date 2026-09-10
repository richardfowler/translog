import { useNavigate } from 'react-router-dom';

import { Icone } from '@/components/layout/Icone';
import { Badge, Esqueleto } from '@/components/ui/Estado';
import type { Rota } from '@/types/operacional';
import { lStatus } from '@/utils/rotulos';

/**
 * O painel de rota da coluna da direita.
 *
 * ── Sobre o que este painel NÃO mostra ────────────────────────────────
 * A referência traz aqui um mapa com a rota em andamento e a fração já
 * percorrida ("428 km / 1.200 km · 38%"). Esse número não existe no sistema:
 * a tabela `rotas` tem origem, destino, região, distância total, status e
 * veículo — e não tem coordenada nem quilometragem percorrida. Sem
 * telemetria, a barra de progresso só existiria se o valor fosse inventado, e
 * ele apareceria ao lado de valor a pagar.
 *
 * Então o painel mantém a forma do desenho e mostra o que é verdade: a rota,
 * o trecho, a data, a placa e o status. O lugar do mapa fica reservado e
 * declarado — quando houver posição, a barra e o traçado entram aqui sem o
 * painel mudar de forma.
 */

export function PainelRota({
  rota,
  carregando,
  falhou,
  titulo = 'Minhas Rotas',
  legenda = 'A próxima da sua agenda',
}: {
  rota: Rota | null;
  carregando: boolean;
  falhou: boolean;
  titulo?: string;
  legenda?: string;
}) {
  const navigate = useNavigate();

  return (
    <section className="painel">
      <div className="painel-cabeca">
        <div>
          <div className="painel-nome">{titulo}</div>
          <div className="painel-legenda">{legenda}</div>
        </div>
        <button
          type="button"
          className="painel-acao"
          onClick={() => navigate('/rotas')}
          aria-label="Abrir a tela de rotas"
        >
          <Icone nome="chevron-right" tamanho={16} />
        </button>
      </div>

      {/* O lugar do mapa. Enquanto não houver posição da rota, ele diz o que
          mostra em vez de desenhar um traçado que não corresponde a nada. */}
      <div className="rota-mapa">
        <Icone nome="map-pin" tamanho={16} />
        {rota ? `${rota.origem} → ${rota.destino}` : 'Sem rota para mostrar'}
      </div>

      <div className="painel-corpo">
        {carregando ? (
          <div className="rota-linha" aria-busy="true">
            <Esqueleto variante="texto" />
          </div>
        ) : falhou ? (
          <p className="painel-legenda" style={{ paddingTop: 14 }}>
            Não consegui carregar as rotas.
          </p>
        ) : !rota ? (
          <p className="painel-legenda" style={{ paddingTop: 14 }}>
            Nada agendado por enquanto.
          </p>
        ) : (
          <>
            <div className="rota-linha">
              <span className="rota-ic" aria-hidden="true">
                <Icone nome="map" tamanho={17} />
              </span>
              <span>
                <span className="rota-rotulo">Trecho</span>
                <span className="rota-valor">
                  {rota.origem} → {rota.destino}
                </span>
                <span className="rota-meta">
                  {rota.data_viagem?.slice(0, 10).split('-').reverse().slice(0, 2).join('/')}
                  {rota.distancia_km ? ` · ${rota.distancia_km} km` : ''}
                </span>
              </span>
            </div>

            <div className="rota-linha">
              <span className="rota-ic" aria-hidden="true">
                <Icone nome="truck" tamanho={17} />
              </span>
              <span>
                <span className="rota-rotulo">Veículo</span>
                <span className="rota-valor">{rota.veiculo_placa ?? 'Não informado'}</span>
                <span className="rota-meta">
                  <Badge status={rota.status}>{lStatus(rota.status)}</Badge>
                </span>
              </span>
            </div>
          </>
        )}
      </div>
    </section>
  );
}
