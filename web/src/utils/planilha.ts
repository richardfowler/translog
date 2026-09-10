/**
 * Leitura da planilha de rotas, no navegador.
 *
 * As tabelas de cabeçalho, a normalização de data e o parser de CSV vieram do
 * app.js sem mudança de regra: os mesmos apelidos de coluna que a operação usa,
 * o mesmo palpite de separador (`;` quando há mais deles que vírgulas, porque é
 * assim que o Excel brasileiro exporta) e o mesmo tratamento do serial de data
 * do Excel.
 *
 * A ÚNICA diferença é de onde vem o leitor de .xlsx. O app.js injetava
 * `<script src="https://cdnjs.cloudflare.com/…/xlsx.full.min.js">` em tempo de
 * execução — e a CSP do servidor (`scriptSrc: ['self','unsafe-inline']`) recusa
 * script de outra origem, então a importação de .xlsx está quebrada hoje em
 * produção: a promessa nunca resolve e a tela mostra "Não consegui carregar o
 * leitor de Excel". Aqui a biblioteca é a MESMA versão (0.18.5), só que
 * empacotada com a aplicação e carregada por `import()` — vira um pedaço
 * separado do build, baixado só quando alguém escolhe um .xlsx, que era
 * exatamente a intenção do original.
 */

/** Cabeçalhos que a operação usa, traduzidos para os nomes do sistema. */
const COLUNAS_PLANILHA: Record<string, string> = {
  'rota': 'num_rota', 'num_rota': 'num_rota', 'numero da rota': 'num_rota', 'nº rota': 'num_rota',
  'data': 'data_viagem', 'data_viagem': 'data_viagem', 'data da viagem': 'data_viagem',
  'placa': 'placa', 'tipo de viagem': 'tipo_viagem', 'tipo_viagem': 'tipo_viagem',
  'indicador': 'indicador', 'km': 'km', 'km rodado': 'km',
  'paradas': 'qt_paradas', 'qt paradas': 'qt_paradas', 'qt_paradas': 'qt_paradas',
  'vlr km': 'valor_km', 'valor_km': 'valor_km', 'vlr parada': 'valor_parada', 'valor_parada': 'valor_parada',
  'frete': 'valor_frete', 'valor_frete': 'valor_frete',
  'pedagio': 'valor_pedagio', 'pedágio': 'valor_pedagio', 'valor_pedagio': 'valor_pedagio',
  'dom/feriado': 'valor_dom_feriado', 'dom feriado': 'valor_dom_feriado', 'valor_dom_feriado': 'valor_dom_feriado',
  'deslocamento': 'valor_deslocamento', 'valor_deslocamento': 'valor_deslocamento',
  'ajudante': 'valor_ajudante', 'valor_ajudante': 'valor_ajudante',
  'total': 'valor_total', 'valor_total': 'valor_total', 'valor total': 'valor_total',
  'observacao': 'observacoes', 'observação': 'observacoes', 'obs': 'observacoes',
};

export type LinhaPlanilha = Record<string, unknown>;

const normalizarCabecalho = (h: unknown): string => {
  const chave = String(h ?? '').trim().toLowerCase();
  return COLUNAS_PLANILHA[chave] || chave.replace(/\s+/g, '_');
};

/**
 * Datas na planilha vêm de tudo quanto é jeito: 27/08/2026, 2026-08-27, ou o
 * número de série do Excel. Aqui viram sempre AAAA-MM-DD.
 */
export function normalizarData(v: unknown): string {
  if (v == null || v === '') return '';
  if (v instanceof Date) return v.toISOString().slice(0, 10);
  const s = String(v).trim();
  const br = s.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})/);
  if (br) return `${br[3]}-${br[2].padStart(2, '0')}-${br[1].padStart(2, '0')}`;
  const iso = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (iso) return iso[0];
  const serie = Number(s);
  if (isFinite(serie) && serie > 20000 && serie < 80000) {
    // Serial do Excel: dias desde 30/12/1899.
    return new Date(Date.UTC(1899, 11, 30) + serie * 86400000).toISOString().slice(0, 10);
  }
  return s;
}

export function lerCsv(texto: string): LinhaPlanilha[] {
  const linhas = texto.replace(/^﻿/, '').split(/\r?\n/).filter((l) => l.trim());
  if (linhas.length < 2) return [];
  // Separador: quem exporta do Excel no Brasil costuma sair com ponto e vírgula.
  const sep =
    (linhas[0].match(/;/g) || []).length > (linhas[0].match(/,/g) || []).length ? ';' : ',';

  const partir = (linha: string): string[] => {
    const out: string[] = [];
    let atual = '';
    let aspas = false;
    for (let i = 0; i < linha.length; i++) {
      const c = linha[i];
      if (c === '"') {
        if (aspas && linha[i + 1] === '"') {
          atual += '"';
          i++;
        } else aspas = !aspas;
      } else if (c === sep && !aspas) {
        out.push(atual);
        atual = '';
      } else atual += c;
    }
    out.push(atual);
    return out.map((x) => x.trim());
  };

  const cab = partir(linhas[0]).map(normalizarCabecalho);
  return linhas.slice(1).map((l) => {
    const cel = partir(l);
    const obj: LinhaPlanilha = {};
    cab.forEach((c, i) => {
      obj[c] = cel[i] ?? '';
    });
    obj.data_viagem = normalizarData(obj.data_viagem);
    return obj;
  });
}

export async function lerXlsx(arq: File): Promise<LinhaPlanilha[]> {
  let XLSX: typeof import('xlsx');
  try {
    XLSX = await import('xlsx');
  } catch {
    throw new Error(
      'Não consegui carregar o leitor de Excel. Salve a planilha como .csv e tente de novo.'
    );
  }
  const buf = await arq.arrayBuffer();
  const wb = XLSX.read(buf, { type: 'array', cellDates: true });
  const aba = wb.Sheets[wb.SheetNames[0]];
  const bruto = XLSX.utils.sheet_to_json<Record<string, unknown>>(aba, { defval: '', raw: false });
  return bruto.map((linha) => {
    const obj: LinhaPlanilha = {};
    for (const [k, v] of Object.entries(linha)) obj[normalizarCabecalho(k)] = v;
    obj.data_viagem = normalizarData(obj.data_viagem);
    return obj;
  });
}

/** Escolhe o parser pela extensão, como o `lerPlanilhaRotas()` fazia. */
export const lerPlanilha = async (arq: File): Promise<LinhaPlanilha[]> =>
  /\.csv$/i.test(arq.name) ? lerCsv(await arq.text()) : lerXlsx(arq);

/**
 * A planilha modelo, para quem não sabe quais colunas mandar. Mesmos campos e
 * mesmo exemplo do app.js — inclusive o BOM, que é o que faz o Excel abrir o
 * arquivo em UTF-8 em vez de estropiar os acentos.
 */
export function csvModeloRotas(): string {
  const cab = ['rota', 'data', 'placa', 'tipo_viagem', 'km', 'qt_paradas', 'valor_km', 'valor_parada',
               'valor_frete', 'valor_pedagio', 'valor_dom_feriado', 'valor_deslocamento', 'valor_ajudante', 'observacao'];
  const exemplo = ['412284650', '27/08/2026', 'RXO5I31', 'DISTRIBUICAO', '120', '95',
                   '0', '0', '499,20', '22,49', '0', '0', '0', ''];
  return '﻿' + cab.join(';') + '\n' + exemplo.join(';') + '\n';
}
