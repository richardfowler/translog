import { useMemo } from 'react';

import { Tag } from '@/components/ui/Estado';
import type { HubFirst } from '@/services/operacoes';
import { Icone } from '@/components/layout/Icone';

/**
 * A malha do First: as regiões atendidas, agrupadas por estado.
 *
 * O Last se divide por CD e cada CD é uma operação. O First é uma operação só
 * que cobre dezenas de hubs, então a lista de regiões dele mora aqui, agrupada
 * por estado — que é o que decide qual tabela de frete vale (Minas tem a dela).
 *
 * `GERAL` vai para o fim da lista de propósito: é o hub sem UF definida, e
 * deixá-lo no meio das siglas confundiria a leitura.
 */

export function agruparHubsPorUf(hubs: HubFirst[]): Array<[string, HubFirst[]]> {
  const porUf = new Map<string, HubFirst[]>();
  for (const h of hubs) {
    if (!porUf.has(h.uf)) porUf.set(h.uf, []);
    porUf.get(h.uf)!.push(h);
  }
  return [...porUf.entries()].sort(
    ([a], [b]) => Number(a === 'GERAL') - Number(b === 'GERAL') || a.localeCompare(b)
  );
}

export function ListaHubs({
  hubs,
  termo = '',
  aoAbrirHub,
}: {
  hubs: HubFirst[];
  termo?: string;
  /** Quando informado, clicar numa região leva para os motoristas dela. */
  aoAbrirHub?: (codHub: string) => void;
}) {
  const grupos = useMemo(() => {
    const t = termo.trim().toLowerCase();
    const filtrados = t
      ? hubs.filter((h) =>
          `${h.cod_hub} ${h.cidade_hub} ${h.uf}`.toLowerCase().includes(t)
        )
      : hubs;
    return agruparHubsPorUf(filtrados);
  }, [hubs, termo]);

  if (grupos.length === 0) {
    return <p className="texto-secundario texto-centralizado">Nenhuma região com esse nome.</p>;
  }

  return (
    <>
      {grupos.map(([uf, lista]) => (
        <div className="hub-uf" key={uf}>
          <div className="hub-uf-h">
            <span className="hub-uf-sigla">{uf === 'GERAL' ? <Icone nome="globe" tamanho={14} /> : uf}</span>
            <span className="hub-uf-cont">{lista.length} região(ões)</span>
            <Tag cor={uf === 'MG' ? 'op-first' : undefined}>
              <><Icone nome="table-2" tamanho={12} /> {uf === 'MG' ? 'tabela de Minas' : 'tabela geral'}</>
            </Tag>
          </div>

          <div className="hub-grade">
            {lista.map((h) => (
              <div
                className={`hub-card${aoAbrirHub ? '' : ' sem-clique'}`}
                key={h.id}
                role={aoAbrirHub ? 'button' : undefined}
                tabIndex={aoAbrirHub ? 0 : undefined}
                onClick={() => aoAbrirHub?.(h.cod_hub)}
                onKeyDown={(e) => {
                  if (aoAbrirHub && (e.key === 'Enter' || e.key === ' ')) {
                    e.preventDefault();
                    aoAbrirHub(h.cod_hub);
                  }
                }}
              >
                <div className="hub-cod">{h.cod_hub}</div>
                <div className="hub-cidade">{h.cidade_hub}</div>
                {h.motoristas != null && (
                  <div className="hub-mot">
                    {h.motoristas ? <><Icone nome="user" tamanho={12} /> {h.motoristas} motorista(s)</> : 'sem motorista ainda'}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      ))}
    </>
  );
}
