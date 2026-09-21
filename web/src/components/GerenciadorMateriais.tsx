import { useState } from 'react';

import { LinhaMaterial, VisorMaterial, useMateriais } from './MateriaisPublicados';
import { Icone } from '@/components/layout/Icone';
import { CampoTexto } from '@/components/ui/Campo';
import { CaixaUpload } from '@/components/ui/CaixaUpload';
import { Carregando } from '@/components/ui/Estado';
import { useToast } from '@/contexts/ToastContext';
import * as materiaisApi from '@/services/materiais';
import type { ChaveMaterial, Material } from '@/services/materiais';

/**
 * Subir, renomear, reordenar e apagar o material em PDF de uma aba.
 *
 * É o outro lado do `MateriaisPublicados`: vive dentro do modo de alteração,
 * no mesmo lugar onde o texto da aba já era editado. O objetivo é o que o
 * cliente pediu com todas as letras — trocar os slides sem "subir no
 * programa", ou seja, sem commit e sem deploy.
 *
 * Três decisões de uso que valem registro:
 *
 * 1. O TÍTULO É OBRIGATÓRIO e o nome do arquivo não serve de título. O que o
 *    motorista lê na lista é o título; `politica-v4-final(2).pdf` não diz
 *    nada a ele.
 *
 * 2. TROCAR O PDF É SUBIR O NOVO E APAGAR O VELHO. A tela não oferece
 *    "substituir arquivo" porque o servidor não oferece: trocar por baixo
 *    deixaria o arquivo anterior perdido no armazenamento. Duas ações, duas
 *    linhas na auditoria.
 *
 * 3. APAGAR PEDE CONFIRMAÇÃO NA PRÓPRIA LINHA. Some da tela do motorista na
 *    hora, e não há lixeira — então o botão não pode ser de um clique só.
 */
export function GerenciadorMateriais({
  chave,
  /** Frase curta dizendo onde este material aparece para o motorista. */
  ondeAparece,
}: {
  chave: ChaveMaterial;
  ondeAparece: string;
}) {
  const toast = useToast();
  const { lista, erro, carregar } = useMateriais(chave);

  const [titulo, setTitulo] = useState('');
  const [descricao, setDescricao] = useState('');
  const [arquivo, setArquivo] = useState<{ dados: string; nome: string } | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [erroEnvio, setErroEnvio] = useState('');

  const [aberto, setAberto] = useState<Material | null>(null);
  const [renomeando, setRenomeando] = useState<string | null>(null);
  const [nomeNovo, setNomeNovo] = useState('');
  const [apagando, setApagando] = useState<string | null>(null);

  async function publicar() {
    setErroEnvio('');
    if (!arquivo) {
      setErroEnvio('Escolha o arquivo do material.');
      return;
    }
    if (!titulo.trim()) {
      setErroEnvio('Dê um título ao material — é ele que o motorista lê na lista.');
      return;
    }
    setEnviando(true);
    try {
      await materiaisApi.publicar(chave, {
        titulo: titulo.trim(),
        descricao: descricao.trim() || undefined,
        arquivo: arquivo.dados,
        nome_arquivo: arquivo.nome,
      });
      setTitulo('');
      setDescricao('');
      setArquivo(null);
      toast('ok', 'Material publicado. O motorista já vê.');
      await carregar();
    } catch (e) {
      setErroEnvio(e instanceof Error ? e.message : 'Não consegui publicar.');
    } finally {
      setEnviando(false);
    }
  }

  async function renomear(m: Material) {
    if (!nomeNovo.trim() || nomeNovo.trim() === m.titulo) {
      setRenomeando(null);
      return;
    }
    try {
      await materiaisApi.alterar(m.id, { titulo: nomeNovo.trim() });
      setRenomeando(null);
      await carregar();
    } catch (e) {
      toast('erro', e instanceof Error ? e.message : 'Não consegui renomear.');
    }
  }

  /**
   * Troca este material de lugar com o vizinho.
   *
   * Duas chamadas e não uma: o servidor grava a posição de UM material por
   * vez, e trocar dois é exatamente isso — cada um recebe a posição do outro.
   */
  async function mover(i: number, direcao: -1 | 1) {
    if (!lista) return;
    const outro = lista[i + direcao];
    const atual = lista[i];
    if (!outro || !atual) return;
    try {
      await materiaisApi.alterar(atual.id, { ordem: outro.ordem });
      await materiaisApi.alterar(outro.id, { ordem: atual.ordem });
      await carregar();
    } catch (e) {
      toast('erro', e instanceof Error ? e.message : 'Não consegui mudar a ordem.');
    }
  }

  async function remover(m: Material) {
    try {
      await materiaisApi.remover(m.id);
      setApagando(null);
      toast('ok', 'Material removido.');
      await carregar();
    } catch (e) {
      toast('erro', e instanceof Error ? e.message : 'Não consegui remover.');
    }
  }

  return (
    <div className="gerenciador-materiais">
      <div className="bloco">
        <div className="bloco-titulo">
          <Icone nome="file-up" /> Material em PDF
        </div>
        <p className="texto-secundario texto-menor margem-baixo-media">
          {ondeAparece} Publicou, o motorista já vê — não é preciso subir nada no sistema.
        </p>

        {erro && <div className="alerta erro margem-baixo">{erro}</div>}

        {lista === null ? (
          <Carregando />
        ) : lista.length === 0 ? (
          <p className="texto-secundario margem-baixo-media">
            Nenhum material publicado nesta aba ainda. O que já existe no sistema continua
            aparecendo para o motorista; o PDF entra ao lado dele.
          </p>
        ) : (
          <div className="materiais-lista margem-baixo-media">
            {lista.map((m, i) => (
              <div key={m.id}>
                {renomeando === m.id ? (
                  <div className="material-renomear">
                    <CampoTexto
                      id={`renomear-${m.id}`}
                      label="Título do material"
                      value={nomeNovo}
                      autoFocus
                      onChange={(e) => setNomeNovo(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') void renomear(m);
                        if (e.key === 'Escape') setRenomeando(null);
                      }}
                    />
                    <div className="linha-botoes">
                      <button type="button" className="btn primario sm" onClick={() => void renomear(m)}>
                        Salvar
                      </button>
                      <button type="button" className="btn ghost sm" onClick={() => setRenomeando(null)}>
                        Cancelar
                      </button>
                    </div>
                  </div>
                ) : (
                  <LinhaMaterial m={m} aoAbrir={() => setAberto(m)}>
                    <button
                      type="button"
                      className="btn ghost sm btn-icone"
                      title="Subir na lista"
                      aria-label={`Subir ${m.titulo} na lista`}
                      disabled={i === 0}
                      onClick={() => void mover(i, -1)}
                    >
                      <Icone nome="arrow-up" tamanho={15} />
                    </button>
                    <button
                      type="button"
                      className="btn ghost sm btn-icone"
                      title="Descer na lista"
                      aria-label={`Descer ${m.titulo} na lista`}
                      disabled={i === lista.length - 1}
                      onClick={() => void mover(i, 1)}
                    >
                      <Icone nome="arrow-down" tamanho={15} />
                    </button>
                    <button
                      type="button"
                      className="btn ghost sm"
                      onClick={() => {
                        setRenomeando(m.id);
                        setNomeNovo(m.titulo);
                      }}
                    >
                      <Icone nome="pencil" tamanho={15} /> Renomear
                    </button>
                    <button
                      type="button"
                      className="btn ghost sm btn-excluir"
                      onClick={() => setApagando(apagando === m.id ? null : m.id)}
                    >
                      <Icone nome="trash-2" tamanho={15} /> Remover
                    </button>
                  </LinhaMaterial>
                )}

                {apagando === m.id && (
                  <div className="alerta aviso material-confirma">
                    <span>
                      Remover <strong>{m.titulo}</strong>? Some da tela do motorista na hora, e não
                      dá para desfazer.
                    </span>
                    <span className="linha-botoes">
                      <button type="button" className="btn sm btn-alerta" onClick={() => void remover(m)}>
                        Remover mesmo assim
                      </button>
                      <button type="button" className="btn ghost sm" onClick={() => setApagando(null)}>
                        Cancelar
                      </button>
                    </span>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        <div className="material-novo">
          <div className="sub-titulo">Publicar um material</div>

          <CaixaUpload
            id={`material-${chave}`}
            rotulo="Clique ou arraste o PDF (ou uma imagem) aqui"
            nomeDoTipo="Material"
            accept="application/pdf,image/*"
            aoReceber={(a) => setArquivo(a ? { dados: a.dados, nome: a.nome } : null)}
            aoErrar={(m) => toast('erro', m)}
          />

          <div className="grid-2 margem-topo-menor">
            <CampoTexto
              id={`material-titulo-${chave}`}
              label="Título"
              value={titulo}
              maxLength={120}
              onChange={(e) => setTitulo(e.target.value)}
              dica="É o que o motorista lê na lista."
            />
            <CampoTexto
              id={`material-desc-${chave}`}
              label="Descrição (opcional)"
              value={descricao}
              maxLength={400}
              onChange={(e) => setDescricao(e.target.value)}
              dica="Uma linha dizendo o que tem dentro."
            />
          </div>

          {erroEnvio && <div className="alerta erro margem-topo-menor">{erroEnvio}</div>}

          <button
            type="button"
            className="btn primario sm margem-topo-menor"
            onClick={() => void publicar()}
            disabled={enviando || !arquivo}
          >
            <Icone nome="upload-cloud" tamanho={15} /> {enviando ? 'Publicando…' : 'Publicar material'}
          </button>
        </div>
      </div>

      <VisorMaterial material={aberto} aoFechar={() => setAberto(null)} />
    </div>
  );
}
