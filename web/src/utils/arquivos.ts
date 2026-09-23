/**
 * Fotos: encolher ANTES de subir.
 *
 * Porte fiel do bloco de upload do app.js, incluindo os comentários que
 * explicam por que cada número é o que é — eles são a justificativa de uma
 * decisão de operação, não detalhe de implementação.
 *
 * Todo comprovante vai para o banco como base64, e base64 é 33% maior que o
 * arquivo. Uma foto de celular hoje sai com 4 MB — viram 5,5 MB de texto numa
 * coluna do Postgres, por cupom de pedágio. Com algumas centenas de motoristas
 * isso enche o banco em meses, deixa o backup lento e cobra banda do motorista
 * que está subindo pelo 4G na rua.
 *
 * A conta é simples: um cupom fotografado continua perfeitamente legível a
 * 1600px e qualidade 0,72 — e passa de ~4 MB para ~250 KB. Mesma informação,
 * 15x menos peso. Quem decide isso é o navegador do motorista, então nada
 * disso custa servidor.
 */

const FOTO_LADO_MAX = 1600;
const FOTO_QUALIDADE = 0.72;
const MAX_ARQUIVO_BRUTO = 15 * 1024 * 1024; // antes de encolher
// O que o servidor aceita. Era 5 MB; na Vercel o corpo de uma requisição tem
// teto de 4,5 MB, e um arquivo de 5 MB vira ~6,7 MB em base64. 3 MB de arquivo
// dão ~4 MB de texto e cabem com folga. Foto nem chega perto (sai com ~250 KB
// depois de encolher): o limite pesa de verdade é em PDF.
const MAX_ARQUIVO_FINAL = 3 * 1024 * 1024;

/** Como encolher e até quanto aceitar uma foto. */
export interface LimitesImagem {
  ladoMax: number;
  qualidade: number;
  /** Teto do arquivo final, em bytes. */
  maxFinal: number;
}

/**
 * Fotos de comprovante de cartão e de treinamento: só precisam ser legíveis
 * na tela do escritório. 1280px e qualidade 0,7 deixam a foto em ~150 KB, e o
 * teto de 800 KB segura o que escapar — o servidor recusa acima de 1 MB.
 */
export const LIMITES_COMPROVANTE: LimitesImagem = {
  ladoMax: 1280,
  qualidade: 0.7,
  maxFinal: 800 * 1024,
};

export function tamanhoDeDataUrl(dataUrl: string): number {
  const base64 = String(dataUrl).split(',')[1] || '';
  return Math.round((base64.length * 3) / 4);
}

/**
 * "1.4 MB" / "312 KB" — o `kb()` do original, com uma correção: arquivo
 * abaixo de 1 KB arredondava para "0 KB", que se lê como arquivo vazio.
 */
export const kb = (b: number): string => {
  if (b >= 1024 * 1024) return `${(b / 1048576).toFixed(1)} MB`;
  if (b < 1024) return '< 1 KB';
  return `${Math.round(b / 1024)} KB`;
};

const lerComoDataUrl = (arquivo: File): Promise<string> =>
  new Promise((resolve, reject) => {
    const leitor = new FileReader();
    leitor.onload = () => resolve(String(leitor.result));
    leitor.onerror = () => reject(new Error('Não consegui ler o arquivo.'));
    leitor.readAsDataURL(arquivo);
  });

/**
 * Nada de URL.createObjectURL aqui: a CSP do app permite imagem só de 'self'
 * e data:, então um blob: era recusado pelo navegador, a imagem nunca
 * carregava e a compressão caía calada no arquivo original — exatamente o
 * contrário do que se queria. createImageBitmap lê o File direto, sem URL
 * nenhuma; onde ele não existir, o data: URL passa pela CSP.
 */
async function carregarImagem(arquivo: File): Promise<ImageBitmap | HTMLImageElement | null> {
  if (typeof createImageBitmap === 'function') {
    try {
      return await createImageBitmap(arquivo);
    } catch {
      /* cai no plano B */
    }
  }
  const dataUrl = await lerComoDataUrl(arquivo);
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = dataUrl;
  });
}

async function encolherImagem(
  arquivo: File,
  ladoMax = FOTO_LADO_MAX,
  qualidade = FOTO_QUALIDADE
): Promise<string | null> {
  try {
    const img = await carregarImagem(arquivo);
    if (!img) return null;

    const largura = img.width || (img as HTMLImageElement).naturalWidth;
    const altura = img.height || (img as HTMLImageElement).naturalHeight;
    if (!largura || !altura) return null;

    const escala = Math.min(1, ladoMax / Math.max(largura, altura));
    const c = document.createElement('canvas');
    c.width = Math.round(largura * escala);
    c.height = Math.round(altura * escala);

    const ctx = c.getContext('2d');
    if (!ctx) return null;

    // Fundo branco: PNG com transparência vira JPEG, e sem isso o
    // transparente sairia preto — cupom escaneado ficaria ilegível.
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.drawImage(img as CanvasImageSource, 0, 0, c.width, c.height);

    // Libera o ImageBitmap.
    if ('close' in img && typeof img.close === 'function') img.close();

    return c.toDataURL('image/jpeg', qualidade);
  } catch {
    return null;
  }
}

export interface ArquivoPreparado {
  dados: string;
  nome: string;
  bytes: number;
  encolhido: { de: number; para: number } | null;
}

/**
 * Devolve os dados prontos para o corpo da requisição, ou lança com a mensagem
 * pronta para o toast. PDF e outros formatos passam direto — só imagem encolhe.
 */
export async function prepararArquivo(
  arquivo: File,
  { rotulo = 'Arquivo', limites }: { rotulo?: string; limites?: LimitesImagem } = {}
): Promise<ArquivoPreparado> {
  const maxFinal = limites?.maxFinal ?? MAX_ARQUIVO_FINAL;
  if (arquivo.size > MAX_ARQUIVO_BRUTO) {
    throw new Error(
      `${rotulo} muito grande (${kb(arquivo.size)}). O limite é ${kb(MAX_ARQUIVO_BRUTO)}.`
    );
  }

  if (/^image\//i.test(arquivo.type)) {
    let menor = await encolherImagem(arquivo, limites?.ladoMax, limites?.qualidade);
    // Com limite apertado, uma foto muito detalhada ainda pode passar do teto:
    // tenta de novo, menor e mais comprimida, antes de recusar.
    if (limites && menor && tamanhoDeDataUrl(menor) > maxFinal) {
      menor = await encolherImagem(arquivo, Math.round(limites.ladoMax * 0.75), 0.6);
    }
    // Só troca se realmente ficou menor: foto já pequena não precisa passar
    // por recompressão, que só tiraria qualidade à toa.
    if (menor && tamanhoDeDataUrl(menor) < arquivo.size) {
      if (tamanhoDeDataUrl(menor) > maxFinal) {
        throw new Error(
          `${rotulo} muito grande mesmo depois de reduzida (${kb(tamanhoDeDataUrl(menor))}). ` +
            'Tire a foto mais de perto, só do comprovante.'
        );
      }
      return {
        dados: menor,
        nome: `${arquivo.name.replace(/\.[^.]+$/, '')}.jpg`,
        bytes: tamanhoDeDataUrl(menor),
        encolhido: { de: arquivo.size, para: tamanhoDeDataUrl(menor) },
      };
    }
  }

  if (arquivo.size > maxFinal) {
    throw new Error(
      `${rotulo} muito grande (${kb(arquivo.size)}). O limite é ${kb(
        maxFinal
      )} para este tipo de arquivo.`
    );
  }

  const dados = await lerComoDataUrl(arquivo);
  return { dados, nome: arquivo.name, bytes: arquivo.size, encolhido: null };
}

/**
 * É PDF?
 *
 * Duas origens possíveis para o mesmo arquivo: o data URL guardado no banco,
 * que diz o tipo no começo da string, e o endereço do serviço de arquivos
 * (`/api/arquivos/<token>`), que não diz nada — para esse, o servidor manda o
 * tipo num campo ao lado. Quem chama passa os dois e não precisa saber de
 * onde veio.
 */
export const ehArquivoPdf = (valor: string | null | undefined, mime?: string | null): boolean =>
  String(mime || '').includes('application/pdf') ||
  String(valor || '').startsWith('data:application/pdf');

/**
 * Acrescenta ao endereço do serviço de arquivos o pedido de download com nome.
 * Num data URL não há o que acrescentar: `<a download>` já resolve.
 */
export function comoDownload(valor: string, nome: string): string {
  if (!valor.startsWith('/api/arquivos/')) return valor;
  return `${valor}?baixar=1&nome=${encodeURIComponent(nome)}`;
}

/** O rótulo que a caixa de upload mostra depois de receber o arquivo. */
export const rotuloDoArquivo = (nome: string, r: ArquivoPreparado): string =>
  r.encolhido
    ? `${nome} — ${kb(r.encolhido.de)} → ${kb(r.encolhido.para)}`
    : `${nome} — ${kb(r.bytes)}`;
