import { useState } from 'react';

import { CaixaUpload } from '@/components/ui/CaixaUpload';
import { CampoSelect, CampoTexto } from '@/components/ui/Campo';
import { Confirmacao, Modal } from '@/components/ui/Modal';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import * as fin from '@/services/financeiro';
import type { AnexoFechamento, FechamentoDetalhe, TipoAnexo } from '@/services/financeiro';
import { ehArquivoPdf, type ArquivoPreparado } from '@/utils/arquivos';
import { fDataHora } from '@/utils/formato';
import { ICONE_ANEXO, ROTULO_ANEXO, TIPOS_ANEXO } from './rotulos';
import { Icone } from '@/components/layout/Icone';

/**
 * Comprovantes: a prova fica junto do valor discutido.
 *
 * Antes o motorista discordava de um pedágio e mandava a foto do cupom por
 * WhatsApp; quando o financeiro ia analisar, a foto já tinha se perdido na
 * conversa. Aqui ela fica presa ao fechamento, dos dois lados à vista.
 *
 * O mesmo bloco aparece nos dois lados. No app.js quem decidia de quem era o
 * id era a função `idDoFechamentoNaTela()`, que olhava qual dos dois modais
 * estava com `display` diferente de none; aqui o id vem por prop, de quem
 * abriu o modal.
 */

export function AnexosFechamento({
  fechamento,
  aoMudar,
}: {
  fechamento: FechamentoDetalhe;
  /** Recarrega só a lista de anexos — reabrir o fechamento inteiro faria a
   *  tela piscar e perderia a rolagem de quem está conferindo linha a linha. */
  aoMudar: () => void | Promise<void>;
}) {
  const { usuario } = useAuth();
  const toast = useToast();

  const [anexando, setAnexando] = useState(false);
  const [removendo, setRemovendo] = useState<string | null>(null);

  const anexos = fechamento.anexos ?? [];
  const podeAnexar = ['enviado', 'em_analise', 'contestado'].includes(fechamento.status);
  const souMotorista = usuario?.perfil === 'motorista';

  async function ver(id: string) {
    try {
      const a = await fin.anexo(id);
      const janela = window.open('', '_blank');
      if (!janela) {
        toast('erro', 'Libere as janelas pop-up para ver o comprovante.');
        return;
      }
      const titulo = a.descricao || a.nome_arquivo || 'Comprovante';
      // O tipo vem do servidor (`arquivo_mime`) porque o endereço do serviço
      // de arquivos é um token e não diz o que é. Para o que está guardado no
      // banco, continua saindo do próprio data URL.
      const ehPdf = ehArquivoPdf(a.arquivo, a.arquivo_mime);
      // A janela é escrita com DOM, não com innerHTML: o arquivo é base64 que
      // veio do banco e o título é texto de quem enviou.
      const doc = janela.document;
      doc.title = titulo;
      const estilo = doc.createElement('style');
      estilo.textContent =
        'body{margin:0;background:#0B1120;display:flex;align-items:center;justify-content:center;min-height:100vh}' +
        'img{max-width:100%;max-height:100vh}iframe{border:0;width:100vw;height:100vh}';
      doc.head.appendChild(estilo);
      const el = doc.createElement(ehPdf ? 'iframe' : 'img');
      el.setAttribute('src', a.arquivo);
      if (!ehPdf) el.setAttribute('alt', titulo);
      doc.body.appendChild(el);
    } catch (e) {
      toast('erro', e instanceof Error ? e.message : 'Não consegui abrir o comprovante.');
    }
  }

  async function remover(id: string) {
    try {
      await fin.removerAnexo(id);
      toast('ok', 'Comprovante removido.');
      await aoMudar();
    } catch (e) {
      toast('erro', e instanceof Error ? e.message : 'Não consegui remover.');
    }
  }

  return (
    <div className="bloco margem-topo-media">
      <div className="bloco-titulo">
        <Icone nome="paperclip" tamanho={15} /> Comprovantes{anexos.length ? <span> ({anexos.length})</span> : null}
      </div>
      <p className="texto-secundario texto-menor margem-baixo-curta">
        {souMotorista
          ? 'Anexe aqui o cupom de pedágio, a nota do abastecimento ou a foto que comprova o que você está apontando. Imagem ou PDF, até 5MB cada.'
          : 'Comprovantes anexados a este fechamento.'}
      </p>

      <div className="anexos-lista">
        {anexos.length === 0 ? (
          <p className="texto-secundario">Nenhum comprovante anexado ainda.</p>
        ) : (
          anexos.map((a) => (
            <LinhaAnexo
              key={a.id}
              anexo={a}
              podeRemover={podeAnexar && (!souMotorista || a.enviado_por === 'motorista')}
              aoVer={() => void ver(a.id)}
              aoRemover={() => setRemovendo(a.id)}
            />
          ))
        )}
      </div>

      {podeAnexar && (
        <div className="card-acoes margem-topo-media">
          <button type="button" className="btn outline sm" onClick={() => setAnexando(true)}>
            <Icone nome="paperclip" tamanho={15} /> Anexar comprovante
          </button>
        </div>
      )}

      <ModalAnexo
        aberto={anexando}
        idFechamento={fechamento.id}
        aoFechar={() => setAnexando(false)}
        aoSalvar={aoMudar}
      />

      <Confirmacao
        aberto={removendo !== null}
        aoFechar={() => setRemovendo(null)}
        aoConfirmar={() => {
          if (removendo) void remover(removendo);
        }}
        titulo="Remover este comprovante?"
        texto="Ele sai do fechamento e quem for analisar não vai mais vê-lo."
        icone="trash-2"
        textoOk="Remover"
        perigo
      />
    </div>
  );
}

function LinhaAnexo({
  anexo,
  podeRemover,
  aoVer,
  aoRemover,
}: {
  anexo: AnexoFechamento;
  podeRemover: boolean;
  aoVer: () => void;
  aoRemover: () => void;
}) {
  return (
    <div className="anexo-item">
      <div className="anexo-ic"><Icone nome={ICONE_ANEXO[anexo.tipo] ?? 'paperclip'} tamanho={16} /></div>
      <div className="anexo-txt">
        <div className="anexo-nome">
          {anexo.descricao || anexo.nome_arquivo || ROTULO_ANEXO[anexo.tipo] || 'Comprovante'}
        </div>
        <div className="anexo-sub">
          {ROTULO_ANEXO[anexo.tipo] || 'Outro'} ·{' '}
          {anexo.enviado_por === 'motorista' ? 'enviado por você' : 'enviado pelo escritório'} ·{' '}
          {fDataHora(anexo.criado_em)}
        </div>
      </div>
      <div className="anexo-acoes">
        <button type="button" className="btn ghost sm" onClick={aoVer}>
          <Icone nome="eye" tamanho={14} /> Ver
        </button>
        {podeRemover && (
          <button
            type="button"
            className="btn ghost sm"
            onClick={aoRemover}
            aria-label="Remover comprovante"
          >
            <Icone nome="trash-2" tamanho={14} />
          </button>
        )}
      </div>
    </div>
  );
}

function ModalAnexo({
  aberto,
  idFechamento,
  aoFechar,
  aoSalvar,
}: {
  aberto: boolean;
  idFechamento: string;
  aoFechar: () => void;
  aoSalvar: () => void | Promise<void>;
}) {
  const toast = useToast();
  const [tipo, setTipo] = useState<TipoAnexo>('pedagio');
  const [descricao, setDescricao] = useState('');
  const [arquivo, setArquivo] = useState<ArquivoPreparado | null>(null);
  const [erro, setErro] = useState('');
  const [salvando, setSalvando] = useState(false);

  function fechar() {
    setTipo('pedagio');
    setDescricao('');
    setArquivo(null);
    setErro('');
    aoFechar();
  }

  async function salvar() {
    setErro('');
    if (!arquivo) {
      setErro('Escolha o arquivo do comprovante.');
      return;
    }
    setSalvando(true);
    try {
      await fin.anexar(idFechamento, {
        tipo,
        descricao: descricao.trim(),
        nome_arquivo: arquivo.nome,
        arquivo: arquivo.dados,
      });
      toast('ok', 'Comprovante anexado!');
      fechar();
      await aoSalvar();
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não consegui anexar.');
    } finally {
      setSalvando(false);
    }
  }

  return (
    <Modal aberto={aberto} aoFechar={fechar} titulo="Anexar comprovante" larguraMaxima={460}>
      <CampoSelect
        id="man-tipo"
        label="Tipo"
        value={tipo}
        onChange={(e) => setTipo(e.target.value as TipoAnexo)}
      >
        {/* Sem o ícone aqui: `ICONE_ANEXO` guarda o NOME do ícone do Lucide
            desde que os emoji saíram, e `<option>` não aceita componente —
            interpolar o mapa imprimia o nome cru ("route Pedágio"). O
            rótulo sozinho já diz. */}
        {TIPOS_ANEXO.map((t) => (
          <option key={t} value={t}>
            {ROTULO_ANEXO[t]}
          </option>
        ))}
      </CampoSelect>

      <CampoTexto
        id="man-desc"
        label="Descrição (opcional)"
        maxLength={200}
        placeholder="Ex.: cupom do pedágio da rota 412284650"
        value={descricao}
        onChange={(e) => setDescricao(e.target.value)}
      />

      <CaixaUpload
        id="man-arq"
        nomeDoTipo="Comprovante"
        accept="image/*,application/pdf"
        aoReceber={(a) => {
          setArquivo(a);
          if (a) setErro('');
        }}
        aoErrar={(m) => setErro(m)}
      />

      {erro && <div className="alerta erro margem-topo-menor">{erro}</div>}

      <div className="modal-acoes">
        <button type="button" className="btn ghost" onClick={fechar}>
          Cancelar
        </button>
        <button
          type="button"
          className="btn primario"
          disabled={salvando}
          onClick={() => void salvar()}
        >
          {salvando ? 'Enviando…' : 'Anexar'}
        </button>
      </div>
    </Modal>
  );
}
