import { Tag } from '@/components/ui/Estado';
import { Icone } from '@/components/layout/Icone';

/**
 * Em que operação a pessoa está — e, no First, de que hub ela sai.
 *
 * Era a `selosOperacao(m)` do app.js, chamada tanto no card do motorista
 * quanto no do fechamento. Como no original, recebe só os campos que usa: nos
 * fechamentos a operação chega como `operacao_nome`, então quem chama passa o
 * que tem, sem precisar montar um motorista inteiro.
 *
 * Last e First se pagam por contas diferentes; quem vai analisar o fechamento
 * precisa ver isso ANTES de abrir os itens.
 */

export interface SelosOperacaoProps {
  operacao: string | null | undefined;
  operacao_tipo?: 'last' | 'first' | string | null;
  cod_hub?: string | null;
  hub_cidade?: string | null;
  hub_uf?: string | null;
}

export function SelosOperacao({
  operacao,
  operacao_tipo,
  cod_hub,
  hub_cidade,
  hub_uf,
}: SelosOperacaoProps) {
  if (!operacao) return <Tag cor="verm"><Icone nome="workflow" tamanho={12} /> Sem operação definida</Tag>;

  const ehFirst = operacao_tipo === 'first';
  const nomeCurto = operacao.replace(/^(Last|First)\s*-\s*/, '');

  return (
    <>
      <Tag cor={ehFirst ? 'op-first' : 'op-last'}>
        <Icone nome={ehFirst ? 'medal' : 'truck'} tamanho={12} /> {ehFirst ? 'First' : 'Last'} · {nomeCurto}
      </Tag>
      {ehFirst &&
        (cod_hub ? (
          <Tag>
            <Icone nome="map-pin" tamanho={12} /> Hub {cod_hub} · {hub_cidade}/{hub_uf}
          </Tag>
        ) : (
          <Tag cor="verm"><Icone nome="map-pin" tamanho={12} /> Hub não definido</Tag>
        ))}
    </>
  );
}
