import { useCallback, useEffect, useState } from 'react';

import { useToast } from '@/contexts/ToastContext';
import * as fin from '@/services/financeiro';
import type { Espelho } from '@/services/financeiro';
import { fData } from '@/utils/formato';
import { comoDownload } from '@/utils/arquivos';
import { Icone } from '@/components/layout/Icone';

/**
 * Espelhos de pagamento: o PDF que o escritório envia e o motorista baixa.
 *
 * O arquivo NÃO vem na listagem — a lista traz só título, tamanho e data. O
 * PDF em base64 é buscado no clique, como no `baixarEspelho()` do app.js.
 */
export function Espelhos({ recarregar = 0 }: { recarregar?: number } = {}) {
  const toast = useToast();
  const [lista, setLista] = useState<Espelho[] | null>(null);
  const [erro, setErro] = useState('');

  const carregar = useCallback(async () => {
    setErro('');
    try {
      setLista(await fin.espelhos());
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não consegui carregar os espelhos.');
      setLista([]);
    }
  }, []);

  // `recarregar` é um contador: muda quando um pedido é atendido e o arquivo
  // novo precisa entrar na lista sem a pessoa atualizar a página.
  useEffect(() => {
    void carregar();
  }, [carregar, recarregar]);

  async function baixar(id: string, titulo: string) {
    try {
      const { arquivo_pdf } = await fin.espelhoArquivo(id);
      const a = document.createElement('a');
      // Com o arquivo fora do banco o endereço é do próprio sistema, e o nome
      // do arquivo baixado quem decide é o servidor — daí o `?baixar=`.
      a.href = comoDownload(arquivo_pdf, `${titulo}.pdf`);
      a.download = `${titulo}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
    } catch (e) {
      toast('erro', e instanceof Error ? e.message : 'Não consegui baixar o espelho.');
    }
  }

  if (erro) return <div className="alerta erro">{erro}</div>;
  if (lista === null) return <p className="texto-secundario">Carregando…</p>;
  if (lista.length === 0)
    return <p className="texto-secundario">Nenhum espelho de pagamento enviado ainda.</p>;

  return (
    <div className="cards">
      {lista.map((e) => (
        <div key={e.id} className="card">
          <div className="card-h">
            <div>
              <div className="card-nome"><Icone nome="file-text" tamanho={13} /> {e.titulo}</div>
              <div className="card-sub">
                {e.periodo_inicio && (
                  <>
                    Período {fData(e.periodo_inicio)}
                    {e.periodo_fim && e.periodo_fim !== e.periodo_inicio ? ` a ${fData(e.periodo_fim)}` : ''} ·{' '}
                  </>
                )}
                Enviado em {fData(e.criado_em)} · {e.tamanho_kb || 0} KB
              </div>
            </div>
            <button
              type="button"
              className="btn ghost sm"
              onClick={() => void baixar(e.id, e.titulo)}
            >
              <Icone nome="download" tamanho={15} /> Baixar
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
