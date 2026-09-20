import { useCallback, useEffect, useState } from 'react';

import { DesenhoConteudo } from './ConteudoTimeline';
import { Icone } from '@/components/layout/Icone';
import { CampoArea } from '@/components/ui/Campo';
import { useToast } from '@/contexts/ToastContext';
import * as operacoesApi from '@/services/operacoes';
import type { ChaveConteudo } from '@/services/operacoes';
import { analisarConteudo } from '@/utils/conteudoTimeline';

/**
 * O editor do texto que o motorista lê (Treinamentos, Política de Valores,
 * Sobre a Empresa).
 *
 * O texto é puro e a formatação sai de uma convenção simples, a mesma desde o
 * app antigo. Quem edita não tem como adivinhá-la, então ela fica escrita ao
 * lado — e, sobretudo, o resultado aparece AO VIVO: a pré-visualização usa o
 * mesmo desenho da tela do motorista, alimentado pelo que está no campo
 * agora, não pelo que está salvo. É a diferença entre escrever no escuro e
 * ver o que se está fazendo.
 *
 * Guardar continua sendo `PATCH /api/conteudo/:chave`, que exige a permissão
 * `treinamentos` — admin, colaborador e operador.
 */
export function EditorConteudo({
  chave,
  /** Frase curta dizendo onde este texto aparece para o motorista. */
  ondeAparece,
}: {
  chave: ChaveConteudo;
  ondeAparece: string;
}) {
  const toast = useToast();
  const [texto, setTexto] = useState('');
  const [salvo, setSalvo] = useState('');
  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState('');

  const carregar = useCallback(async () => {
    setCarregando(true);
    setErro('');
    try {
      const { valor } = await operacoesApi.conteudo(chave);
      setTexto(valor || '');
      setSalvo(valor || '');
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não consegui carregar o texto.');
    } finally {
      setCarregando(false);
    }
  }, [chave]);

  useEffect(() => {
    void carregar();
  }, [carregar]);

  async function salvar() {
    setErro('');
    setSalvando(true);
    try {
      await operacoesApi.salvarConteudo(chave, texto);
      setSalvo(texto);
      toast('ok', 'Conteúdo salvo. O motorista já vê o texto novo.');
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não consegui salvar.');
    } finally {
      setSalvando(false);
    }
  }

  const mudou = texto !== salvo;
  const previa = texto.trim() ? analisarConteudo(texto) : null;

  return (
    <div className="editor-conteudo">
      <div className="editor-conteudo-campo">
        <CampoArea
          id={`conteudo-${chave}`}
          label="Texto"
          rows={18}
          value={carregando ? 'Carregando…' : texto}
          disabled={carregando}
          onChange={(e) => setTexto(e.target.value)}
          dica={ondeAparece}
        />

        <details className="editor-conteudo-ajuda">
          <summary>Como o texto vira a tela do motorista</summary>
          <ul>
            <li>
              Uma linha em branco <strong>dupla</strong> separa um bloco do outro — cada bloco vira
              um passo numerado.
            </li>
            <li>
              Dentro do bloco, a <strong>primeira linha é o título</strong> e o resto é o corpo.
            </li>
            <li>
              Linhas começando com <strong>•</strong> ou <strong>1.</strong> viram lista.
            </li>
            <li>O primeiro bloco é a introdução; um último bloco de uma linha só vira rodapé.</li>
          </ul>
        </details>

        {erro && <div className="alerta erro">{erro}</div>}

        <div className="editor-conteudo-acoes">
          <button
            type="button"
            className="btn primario sm"
            onClick={() => void salvar()}
            disabled={salvando || carregando || !mudou}
          >
            <Icone nome="save" tamanho={15} /> {salvando ? 'Salvando…' : 'Salvar conteúdo'}
          </button>
          {mudou && !salvando && (
            <button type="button" className="btn ghost sm" onClick={() => setTexto(salvo)}>
              Desfazer alterações
            </button>
          )}
          {mudou && <span className="editor-conteudo-aviso">Há alterações não salvas.</span>}
        </div>
      </div>

      <div className="editor-conteudo-previa">
        <div className="editor-conteudo-previa-topo">
          <Icone nome="eye" tamanho={15} /> Como o motorista vai ver
        </div>
        {!texto.trim() ? (
          <p className="texto-secundario">Nada publicado ainda.</p>
        ) : previa ? (
          <DesenhoConteudo dados={previa} />
        ) : (
          // Texto que não segue a convenção não é erro: a tela do motorista
          // também cai no texto corrido, preservando as quebras. A prévia
          // mostra exatamente isso, em vez de acusar formato errado.
          <div className="conteudo-corrido">{texto}</div>
        )}
      </div>
    </div>
  );
}
