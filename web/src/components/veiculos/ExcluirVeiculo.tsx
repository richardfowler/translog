import { Confirmacao } from '@/components/ui/Modal';
import { useToast } from '@/contexts/ToastContext';
import * as operacionalApi from '@/services/operacional';
import type { Veiculo } from '@/types/operacional';

/**
 * Confirmação de exclusão de veículo — a mesma para o escritório e para o
 * motorista.
 *
 * O texto não promete "apagar tudo": se o veículo já rodou alguma rota, o
 * servidor o arquiva em vez de apagar, para a viagem antiga não perder a placa
 * que rodou. Para quem usa, o efeito é o mesmo — o veículo sai da lista —, e o
 * aviso final diz qual dos dois aconteceu.
 */

interface Props {
  veiculo: Veiculo | null;
  aoFechar: () => void;
  aoExcluir: () => void;
}

export function ExcluirVeiculo({ veiculo, aoFechar, aoExcluir }: Props) {
  const toast = useToast();

  async function excluir(v: Veiculo) {
    try {
      const r = await operacionalApi.excluirVeiculo(v.id);
      toast(
        'ok',
        r.modo === 'arquivado'
          ? `Veículo ${v.placa} excluído. As rotas em que ele aparece continuam no histórico.`
          : `Veículo ${v.placa} excluído.`
      );
      aoExcluir();
    } catch (e) {
      toast('erro', e instanceof Error ? e.message : 'Não consegui excluir o veículo.');
    }
  }

  return (
    <Confirmacao
      aberto={veiculo !== null}
      aoFechar={aoFechar}
      aoConfirmar={() => {
        if (veiculo) void excluir(veiculo);
      }}
      titulo="Excluir veículo?"
      icone="trash-2"
      perigo
      textoOk="Excluir"
      texto={
        veiculo ? (
          <>
            <strong>{veiculo.placa}</strong> – {veiculo.modelo} sai da lista de veículos. Se ele já
            rodou alguma rota, o registro dessas viagens continua intacto.
          </>
        ) : (
          ''
        )
      }
    />
  );
}
