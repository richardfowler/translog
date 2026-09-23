import { useId, useRef, useState, type DragEvent } from 'react';

import { Icone } from '@/components/layout/Icone';
import {
  prepararArquivo,
  rotuloDoArquivo,
  type ArquivoPreparado,
  type LimitesImagem,
} from '@/utils/arquivos';

/**
 * Caixa de upload com arrastar-e-soltar.
 *
 * Junta num componente só o que no app.js eram três coisas separadas e
 * repetidas em seis telas: o `<div class="upload-drop">` do HTML, a função
 * global `configurarDropzone(dropId, inputId)` chamada no DOMContentLoaded, e
 * a `receberArquivo(input, {idNome, idDrop})` que escrevia o nome do arquivo
 * num elemento buscado por id.
 *
 * O comportamento é o mesmo: arrastar destaca a caixa, soltar dispara a
 * leitura, a imagem é encolhida antes de virar base64 e o rótulo mostra o
 * quanto ela encolheu. Erro (arquivo grande demais) limpa o campo e avisa.
 */

export interface CaixaUploadProps {
  /** Texto quando ainda não há arquivo. */
  rotulo?: string;
  /** Nome amigável usado nas mensagens de erro ("Foto", "Comprovante"…). */
  nomeDoTipo?: string;
  accept?: string;
  /** Recebe os dados prontos (base64) ou null quando o campo é limpo. */
  aoReceber: (arquivo: ArquivoPreparado | null) => void;
  aoErrar?: (mensagem: string) => void;
  id?: string;
  /** Limites mais apertados para foto (ex.: LIMITES_COMPROVANTE). */
  limites?: LimitesImagem;
}

export function CaixaUpload({
  rotulo = 'Clique ou arraste um arquivo aqui',
  nomeDoTipo = 'Arquivo',
  accept = 'image/*',
  aoReceber,
  aoErrar,
  id,
  limites,
}: CaixaUploadProps) {
  const gerado = useId();
  const idInput = id ?? gerado;
  const input = useRef<HTMLInputElement>(null);

  const [arrastando, setArrastando] = useState(false);
  const [descricao, setDescricao] = useState<string | null>(null);

  async function processar(arquivo: File | undefined) {
    if (!arquivo) return;
    try {
      const r = await prepararArquivo(arquivo, { rotulo: nomeDoTipo, limites });
      setDescricao(rotuloDoArquivo(arquivo.name, r));
      aoReceber(r);
    } catch (e) {
      // Arquivo recusado: limpa o campo para a pessoa poder tentar outro.
      if (input.current) input.current.value = '';
      setDescricao(null);
      aoReceber(null);
      aoErrar?.(e instanceof Error ? e.message : 'Não consegui ler o arquivo.');
    }
  }

  function aoSoltar(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    e.stopPropagation();
    setArrastando(false);
    void processar(e.dataTransfer.files[0]);
  }

  return (
    <div
      className={`upload-drop${arrastando ? ' dragover' : ''}${descricao ? ' preenchido' : ''}`}
      onDragOver={(e) => {
        e.preventDefault();
        e.stopPropagation();
        setArrastando(true);
      }}
      onDragEnter={(e) => {
        e.preventDefault();
        e.stopPropagation();
        setArrastando(true);
      }}
      onDragLeave={(e) => {
        e.preventDefault();
        e.stopPropagation();
        setArrastando(false);
      }}
      onDrop={aoSoltar}
      onClick={() => input.current?.click()}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          input.current?.click();
        }
      }}
      role="button"
      tabIndex={0}
    >
      <Icone nome="upload-cloud" tamanho={28} />
      <span>{descricao ?? rotulo}</span>
      <input
        ref={input}
        id={idInput}
        type="file"
        accept={accept}
        hidden
        onChange={(e) => void processar(e.target.files?.[0])}
      />
    </div>
  );
}
