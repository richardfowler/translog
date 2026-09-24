import { get } from './http';

/**
 * Exportação para Excel.
 *
 * O servidor devolve as linhas já com cabeçalho em português e já filtradas
 * pelo perfil (quem não tem `financeiro` não recebe as abas de dinheiro); o
 * .xlsx é montado aqui, com a mesma biblioteca que lê a planilha de rotas —
 * carregada por `import()`, só quando alguém clica em exportar.
 */

export type AbaExportavel =
  | 'motoristas'
  | 'veiculos'
  | 'rotas'
  | 'operacoes'
  | 'financeiro'
  | 'fechamentos'
  | 'descontos';

interface RespostaExportar {
  gerado_em: string;
  abas: Array<{ chave: AbaExportavel; nome: string; linhas: Array<Record<string, unknown>> }>;
}

/** Baixa um .xlsx com as abas pedidas (sem lista, tudo o que o perfil pode ver). */
export async function baixarPlanilha(abas?: AbaExportavel[], nomeArquivo = 'translog'): Promise<void> {
  const q = abas?.length ? `?abas=${abas.join(',')}` : '';
  const dados = await get<RespostaExportar>(`/exportar${q}`);

  const XLSX = await import('xlsx');
  const livro = XLSX.utils.book_new();

  for (const aba of dados.abas) {
    const folha = aba.linhas.length
      ? XLSX.utils.json_to_sheet(aba.linhas)
      : XLSX.utils.aoa_to_sheet([['Sem registros']]);

    // Largura das colunas pelo maior conteúdo (limitada), para a planilha
    // já abrir legível em vez de tudo espremido em 8 caracteres.
    const cabecalhos = aba.linhas.length ? Object.keys(aba.linhas[0]) : ['Sem registros'];
    folha['!cols'] = cabecalhos.map((c) => {
      const maior = aba.linhas.reduce((m, l) => Math.max(m, String(l[c] ?? '').length), c.length);
      return { wch: Math.min(Math.max(maior + 2, 10), 48) };
    });

    // Nome de aba no Excel: até 31 caracteres.
    XLSX.utils.book_append_sheet(livro, folha, aba.nome.slice(0, 31));
  }

  const data = new Date().toISOString().slice(0, 10);
  XLSX.writeFile(livro, `${nomeArquivo}_${data}.xlsx`, { compression: true });
}
