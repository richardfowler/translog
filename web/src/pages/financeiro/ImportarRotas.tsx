import { useRef, useState, type DragEvent } from 'react';

import { Icone } from '@/components/layout/Icone';
import { useToast } from '@/contexts/ToastContext';
import { ErroApi } from '@/services/http';
import * as fin from '@/services/financeiro';
import { csvModeloRotas, lerPlanilha, type LinhaPlanilha } from '@/utils/planilha';

/**
 * Importar as rotas da quinzena.
 *
 * A planilha é lida no navegador e as linhas vão inteiras para o servidor, que
 * valida TUDO antes de gravar QUALQUER COISA — meia planilha importada é pior
 * que nenhuma, porque ninguém sabe onde parou. Por isso os dois retornos de
 * erro têm tratamento próprio:
 *
 *   400 + `problemas[]`  → linhas com dado inválido; nada foi importado.
 *   409 + `duplicadas[]` → rotas que já estão neste faturamento; oferece
 *                         reimportar pulando as repetidas.
 *
 * A prévia da primeira linha antes de confirmar também é do original: é ela
 * que denuncia a planilha com o cabeçalho na segunda linha, ou com o separador
 * errado, antes de mandar 500 rotas tortas para o banco.
 */

interface ErroImportacao {
  mensagem: string;
  problemas: string[];
  duplicadas: string[];
}

export function ImportarRotas({
  idFechamento,
  aoImportar,
}: {
  idFechamento: string;
  aoImportar: () => void | Promise<void>;
}) {
  const toast = useToast();
  const input = useRef<HTMLInputElement>(null);

  const [arrastando, setArrastando] = useState(false);
  const [nomeArquivo, setNomeArquivo] = useState('');
  const [linhas, setLinhas] = useState<LinhaPlanilha[] | null>(null);
  const [lendo, setLendo] = useState(false);
  const [importando, setImportando] = useState(false);
  const [erro, setErro] = useState<ErroImportacao | null>(null);

  async function receber(arq: File | undefined) {
    if (!arq) return;
    setNomeArquivo(arq.name);
    setLinhas(null);
    setErro(null);
    setLendo(true);
    try {
      const lidas = await lerPlanilha(arq);
      if (!lidas.length) throw new Error('A planilha não tem nenhuma linha de dados.');
      setLinhas(lidas);
    } catch (e) {
      setErro({
        mensagem: e instanceof Error ? e.message : 'Não consegui ler a planilha.',
        problemas: [],
        duplicadas: [],
      });
    } finally {
      setLendo(false);
    }
  }

  async function importar(ignorarDuplicadas: boolean) {
    if (!linhas?.length) return;
    setImportando(true);
    setErro(null);
    try {
      const r = await fin.importarRotas(idFechamento, {
        linhas,
        ignorar_duplicadas: ignorarDuplicadas,
      });
      toast('ok', `${r.importadas} rota(s) importada(s).`);
      setLinhas(null);
      setNomeArquivo('');
      if (input.current) input.current.value = '';
      await aoImportar();
    } catch (e) {
      const dados = e instanceof ErroApi ? (e.dados as Record<string, unknown> | null) : null;
      setErro({
        mensagem: e instanceof Error ? e.message : 'Não consegui importar.',
        problemas: Array.isArray(dados?.problemas) ? (dados.problemas as string[]) : [],
        duplicadas: Array.isArray(dados?.duplicadas) ? (dados.duplicadas as string[]) : [],
      });
    } finally {
      setImportando(false);
    }
  }

  /** A planilha modelo, para quem não sabe quais colunas mandar. */
  function baixarModelo() {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csvModeloRotas()], { type: 'text/csv;charset=utf-8' }));
    a.download = 'modelo-rotas-faturamento.csv';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }

  return (
    <div className="bloco bloco-destacado">
      <div className="bloco-titulo"><Icone nome="import" /> Importar as rotas da quinzena</div>
      <p className="texto-secundario texto-menor margem-baixo-menor">
        Aceita <strong>.csv</strong> e <strong>.xlsx</strong>. A primeira linha precisa ser o
        cabeçalho. Colunas reconhecidas: rota, data, placa, tipo_viagem, km, qt_paradas, valor_km,
        valor_parada, valor_frete, valor_pedagio, valor_dom_feriado, valor_deslocamento,
        valor_ajudante, valor_total.{' '}
        <button type="button" className="btn-link" onClick={baixarModelo}>
          Baixar planilha modelo
        </button>
      </p>

      <div
        className={`upload-drop${arrastando ? ' dragover' : ''}${nomeArquivo ? ' preenchido' : ''}`}
        role="button"
        tabIndex={0}
        onClick={() => input.current?.click()}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            input.current?.click();
          }
        }}
        onDragOver={(e: DragEvent<HTMLDivElement>) => {
          e.preventDefault();
          setArrastando(true);
        }}
        onDragLeave={() => setArrastando(false)}
        onDrop={(e: DragEvent<HTMLDivElement>) => {
          e.preventDefault();
          setArrastando(false);
          void receber(e.dataTransfer.files[0]);
        }}
      >
        <input
          ref={input}
          id="mef-arquivo"
          type="file"
          accept=".csv,.xlsx,.xls"
          hidden
          onChange={(e) => void receber(e.target.files?.[0])}
        />
        <Icone nome="upload-cloud" tamanho={28} />
        <div className="upload-drop-txt">
          {nomeArquivo || 'Clique ou arraste a planilha aqui'}
        </div>
      </div>

      {lendo && <p className="texto-secundario margem-topo">Lendo a planilha…</p>}

      {linhas && (
        <div className="margem-topo">
          <div className="alerta ok texto-menor">
            {linhas.length} linha(s) lida(s). Confira a primeira antes de importar:
            <div className="previa-linha">{JSON.stringify(linhas[0]).slice(0, 240)}</div>
          </div>
          <button
            type="button"
            className="btn primario sm margem-topo-menor"
            disabled={importando}
            onClick={() => void importar(false)}
          >
            {importando ? 'Importando…' : <><Icone nome="import" tamanho={15} /> Importar {linhas.length} rota(s)</>}
          </button>
        </div>
      )}

      {erro && (
        <div className="margem-topo">
          <div className="alerta erro texto-menor">
            {erro.mensagem}
            {erro.problemas.length > 0 && (
              <ul className="pol-lista margem-topo-menor">
                {erro.problemas.map((p) => (
                  <li key={p}>{p}</li>
                ))}
              </ul>
            )}
          </div>
          {erro.duplicadas.length > 0 && (
            <button
              type="button"
              className="btn outline sm margem-topo-menor"
              disabled={importando}
              onClick={() => void importar(true)}
            >
              Importar mesmo assim, pulando as repetidas
            </button>
          )}
        </div>
      )}
    </div>
  );
}
