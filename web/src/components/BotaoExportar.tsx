import { useMemo, useState } from 'react';

import { Icone } from '@/components/layout/Icone';
import { CampoSelect } from '@/components/ui/Campo';
import { Modal } from '@/components/ui/Modal';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import type { Recurso } from '@/types/dominio';
import {
  ABAS_POR_MES,
  baixarPlanilha,
  ROTULO_ABA,
  type AbaExportavel,
} from '@/services/exportar';

/**
 * Botão "Exportar Excel". Abre uma janela para escolher o MÊS e quais dados
 * vão no arquivo — exportar tudo de todos os meses de uma vez gerava uma
 * planilha enorme e difícil de ler.
 *
 * `abas` são as opções oferecidas (sem ela, tudo o que o perfil pode ver).
 * O arquivo começa sempre por uma aba "Resumo" com os totais do período.
 *
 * Motorista não exporta: o botão nem aparece.
 */

const TODAS: AbaExportavel[] = [
  'motoristas', 'veiculos', 'rotas', 'operacoes', 'financeiro', 'fechamentos', 'descontos',
];

// O mesmo corte do servidor: as abas de dinheiro pedem `financeiro`.
const RECURSO_DA_ABA: Record<AbaExportavel, Recurso> = {
  motoristas: 'motoristas',
  veiculos: 'veiculos',
  rotas: 'rotas',
  operacoes: 'operacoes',
  financeiro: 'financeiro',
  fechamentos: 'financeiro',
  descontos: 'financeiro',
};

const MESES = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro',
];

/** Os últimos 24 meses, do atual para trás, no formato AAAA-MM. */
function ultimosMeses(qtd = 24): Array<{ valor: string; rotulo: string }> {
  const hoje = new Date();
  return Array.from({ length: qtd }, (_, i) => {
    const d = new Date(hoje.getFullYear(), hoje.getMonth() - i, 1);
    const valor = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    return { valor, rotulo: `${MESES[d.getMonth()]} de ${d.getFullYear()}` };
  });
}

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
  const { ehMotorista, pode } = useAuth();
  const toast = useToast();
  const meses = useMemo(() => ultimosMeses(), []);

  const opcoes = useMemo(
    () => (abas ?? TODAS).filter((a) => pode(RECURSO_DA_ABA[a])),
    [abas, pode]
  );

  const [aberto, setAberto] = useState(false);
  const [mes, setMes] = useState(meses[0].valor);
  const [marcadas, setMarcadas] = useState<AbaExportavel[]>(opcoes);
  const [baixando, setBaixando] = useState(false);

  if (ehMotorista || opcoes.length === 0) return null;

  const temPorMes = marcadas.some((a) => ABAS_POR_MES.includes(a));

  function alternar(a: AbaExportavel) {
    setMarcadas((atual) => (atual.includes(a) ? atual.filter((x) => x !== a) : [...atual, a]));
  }

  async function exportar() {
    if (!marcadas.length) {
      toast('aviso', 'Escolha pelo menos um tipo de dado.');
      return;
    }
    setBaixando(true);
    try {
      await baixarPlanilha(marcadas, nomeArquivo, mes || undefined);
      toast('ok', 'Planilha gerada!');
      setAberto(false);
    } catch (e) {
      toast('erro', e instanceof Error ? e.message : 'Não consegui gerar a planilha.');
    } finally {
      setBaixando(false);
    }
  }

  return (
    <>
      <button
        type="button"
        className={`${className} botao-exportar`}
        onClick={() => {
          setMarcadas(opcoes);
          setAberto(true);
        }}
        title="Baixar os dados em planilha do Excel (.xlsx)"
      >
        <Icone nome="file-spreadsheet" tamanho={15} />
        {rotulo}
      </button>

      <Modal
        aberto={aberto}
        aoFechar={() => setAberto(false)}
        larguraMaxima={460}
        titulo={
          <>
            Exportar <span>Excel</span>
          </>
        }
      >
        <CampoSelect id="exp-mes" label="Mês" value={mes} onChange={(e) => setMes(e.target.value)}>
          {meses.map((m) => (
            <option key={m.valor} value={m.valor}>
              {m.rotulo}
            </option>
          ))}
          <option value="">Todos os meses</option>
        </CampoSelect>

        {opcoes.length > 1 && (
          <fieldset className="exportar-opcoes">
            <legend>O que vai no arquivo</legend>
            {opcoes.map((a) => (
              <label key={a} className="exportar-opcao">
                <input type="checkbox" checked={marcadas.includes(a)} onChange={() => alternar(a)} />
                <span>{ROTULO_ABA[a]}</span>
                {!ABAS_POR_MES.includes(a) && <small>cadastro atual</small>}
              </label>
            ))}
          </fieldset>
        )}

        <p className="texto-modal-nota">
          {temPorMes && mes
            ? 'Rotas e valores saem só do mês escolhido. Cadastros (motoristas, veículos, operações) saem como estão hoje.'
            : 'Cada tipo de dado vira uma aba, e a primeira aba traz o resumo com os totais.'}
        </p>

        <div className="modal-acoes">
          <button type="button" className="btn ghost" onClick={() => setAberto(false)}>
            Cancelar
          </button>
          <button
            type="button"
            className="btn primario"
            onClick={() => void exportar()}
            disabled={baixando || !marcadas.length}
          >
            <Icone nome="download" tamanho={15} /> {baixando ? 'Gerando…' : 'Baixar planilha'}
          </button>
        </div>
      </Modal>
    </>
  );
}
