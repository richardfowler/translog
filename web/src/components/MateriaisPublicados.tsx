import { useCallback, useEffect, useState, type ReactNode } from 'react';

import { Icone } from '@/components/layout/Icone';
import { Modal } from '@/components/ui/Modal';
import * as materiaisApi from '@/services/materiais';
import type { ChaveMaterial, Material } from '@/services/materiais';
import { comoDownload, kb } from '@/utils/arquivos';

/**
 * O material em PDF que o escritório subiu, na tela de quem lê.
 *
 * Aparece em Treinamentos (geral e por módulo), Política de Valores e Sobre a
 * Empresa. Não substitui nada: o material que já estava no sistema continua
 * onde estava, e este bloco entra ao lado.
 *
 * Duas decisões que valem registro:
 *
 * 1. ABA SEM MATERIAL NÃO DESENHA NADA. Um bloco "Nenhum material publicado"
 *    em quatro telas seria quatro buracos anunciados para o motorista. Estado
 *    vazio é assunto de quem edita — lá ele aparece, e com instrução.
 *
 * 2. O PDF ABRE DENTRO DO SISTEMA. O caminho antigo para arquivo era
 *    `window.open`, que o bloqueador de pop-up derruba com frequência — e o
 *    material não é um anexo de canto de tela, é a coisa que a pessoa veio
 *    ler. Quem preferir o leitor do computador tem o botão de baixar ao lado.
 */

const ehPdf = (m: Material) => m.mime === 'application/pdf';

export function MateriaisPublicados({
  chave,
  titulo = 'Material para baixar',
}: {
  chave: ChaveMaterial;
  titulo?: string;
}) {
  const [lista, setLista] = useState<Material[] | null>(null);
  const [aberto, setAberto] = useState<Material | null>(null);

  useEffect(() => {
    let vivo = true;
    materiaisApi
      .listar(chave)
      .then((r) => vivo && setLista(r))
      // Material é conteúdo de apoio: se a chamada falhar, a tela segue
      // inteira sem ele, do mesmo jeito que seguiria se nada tivesse sido
      // publicado. Quem sobe o material vê o erro do lado de lá.
      .catch(() => vivo && setLista([]));
    return () => {
      vivo = false;
    };
  }, [chave]);

  if (!lista?.length) return null;

  return (
    <>
      <div className="bloco">
        <div className="bloco-titulo">
          <Icone nome="file-text" /> {titulo}
        </div>
        <div className="materiais-lista">
          {lista.map((m) => (
            <LinhaMaterial key={m.id} m={m} aoAbrir={() => setAberto(m)} />
          ))}
        </div>
      </div>

      <VisorMaterial material={aberto} aoFechar={() => setAberto(null)} />
    </>
  );
}

/** Uma linha da lista: o que é, quanto pesa, e os dois caminhos para abrir. */
export function LinhaMaterial({
  m,
  aoAbrir,
  etiqueta,
  children,
}: {
  m: Material;
  aoAbrir: () => void;
  /** De onde este material é, quando a lista mistura origens (o módulo). */
  etiqueta?: string;
  /** Ações de quem edita, à direita das de quem lê. */
  children?: ReactNode;
}) {
  return (
    <div className="material-item">
      <span className="material-ic" aria-hidden="true">
        <Icone nome={ehPdf(m) ? 'file-text' : 'image'} tamanho={19} />
      </span>

      <div className="material-corpo">
        <div className="material-titulo">
          {etiqueta && <span className="material-etiqueta">{etiqueta}</span>}
          {m.titulo}
        </div>
        {m.descricao && <div className="material-desc">{m.descricao}</div>}
        <div className="material-meta">
          {ehPdf(m) ? 'PDF' : 'Imagem'}
          {m.bytes ? ` · ${kb(m.bytes)}` : ''}
          {m.nome_arquivo ? ` · ${m.nome_arquivo}` : ''}
        </div>
      </div>

      <div className="material-acoes">
        <button type="button" className="btn ghost sm" onClick={aoAbrir}>
          <Icone nome="eye" tamanho={15} /> Abrir
        </button>
        <a
          className="btn ghost sm"
          href={comoDownload(m.url, m.nome_arquivo || `${m.titulo}.pdf`)}
          download={m.nome_arquivo || undefined}
        >
          <Icone nome="download" tamanho={15} /> Baixar
        </a>
        {children}
      </div>
    </div>
  );
}

/**
 * O PDF em tela cheia, dentro do sistema.
 *
 * O `<iframe>` entrega o arquivo ao leitor de PDF do próprio navegador, que
 * já sabe paginar, buscar e imprimir — nada disso precisa ser reescrito aqui.
 * A CSP permite porque o endereço é do próprio domínio (`/api/materiais/...`).
 */
export function VisorMaterial({
  material,
  aoFechar,
}: {
  material: Material | null;
  aoFechar: () => void;
}) {
  return (
    <Modal
      aberto={material !== null}
      aoFechar={aoFechar}
      titulo={material?.titulo}
      className="modal-material"
    >
      {material &&
        (ehPdf(material) ? (
          <iframe className="material-visor" src={material.url} title={material.titulo} />
        ) : (
          <img className="material-visor-img" src={material.url} alt={material.titulo} />
        ))}
    </Modal>
  );
}

/**
 * A mesma lista, mas recarregável por quem a usa — é o que o gerenciador
 * precisa depois de subir ou apagar um material.
 */
export function useMateriais(chave: ChaveMaterial) {
  const [lista, setLista] = useState<Material[] | null>(null);
  const [erro, setErro] = useState('');

  const carregar = useCallback(async () => {
    setErro('');
    try {
      setLista(await materiaisApi.listar(chave));
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não consegui carregar os materiais.');
      setLista([]);
    }
  }, [chave]);

  useEffect(() => {
    void carregar();
  }, [carregar]);

  return { lista, erro, carregar };
}
