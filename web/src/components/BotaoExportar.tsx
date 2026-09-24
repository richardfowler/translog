import { useState } from 'react';

import { Icone } from '@/components/layout/Icone';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { baixarPlanilha, type AbaExportavel } from '@/services/exportar';

/**
 * Botão "Exportar para Excel". Sem `abas`, leva tudo o que o perfil pode ver
 * (motoristas, veículos, rotas, operações e, para quem tem acesso ao
 * dinheiro, financeiro, fechamentos e descontos). Com `abas`, só aquelas.
 *
 * Motorista não exporta: o botão nem aparece.
 */
export function BotaoExportar({
  abas,
  nomeArquivo,
  rotulo = 'Exportar Excel',
  className = 'btn outline sm',
}: {
  abas?: AbaExportavel[];
  nomeArquivo?: string;
  rotulo?: string;
  className?: string;
}) {
  const { ehMotorista } = useAuth();
  const toast = useToast();
  const [baixando, setBaixando] = useState(false);

  if (ehMotorista) return null;

  async function exportar() {
    setBaixando(true);
    try {
      await baixarPlanilha(abas, nomeArquivo);
      toast('ok', 'Planilha gerada!');
    } catch (e) {
      toast('erro', e instanceof Error ? e.message : 'Não consegui gerar a planilha.');
    } finally {
      setBaixando(false);
    }
  }

  return (
    <button
      type="button"
      className={`${className} botao-exportar`}
      onClick={() => void exportar()}
      disabled={baixando}
      title="Baixar os dados em planilha do Excel (.xlsx)"
    >
      <Icone nome="file-spreadsheet" tamanho={15} />
      {baixando ? 'Gerando…' : rotulo}
    </button>
  );
}
