import { useCallback, useEffect, useMemo, useState } from 'react';

import { Icone } from '@/components/layout/Icone';
import { CampoArea, CampoSelect, CampoTexto } from '@/components/ui/Campo';
import { CaixaUpload } from '@/components/ui/CaixaUpload';
import { Badge, Carregando, Tag, Vazio } from '@/components/ui/Estado';
import { ConfirmarExclusao } from '@/components/ui/ConfirmarExclusao';
import { Modal } from '@/components/ui/Modal';
import { Tabs } from '@/components/ui/Tabs';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { useDebounce } from '@/hooks/useDebounce';
import * as motoristasApi from '@/services/motoristas';
import * as operacionalApi from '@/services/operacional';
import * as operacoesApi from '@/services/operacoes';
import type { Motorista } from '@/types/motorista';
import type { Ocorrencia, Rota } from '@/types/operacional';
import { fData, normalizar } from '@/utils/formato';

/**
 * Ocorrências de rota.
 *
 * Coisa diferente de Feedback: aqui é problema que aconteceu NA ROTA.
 * Enquanto os dois moravam na mesma lista, um acidente ficava embaixo de um
 * elogio.
 *
 * A foto NÃO vem na listagem — é base64 e carregaria megabytes por card. Ela é
 * buscada só quando alguém clica em "Ver foto", como no original.
 */

/** O campo `ic` guarda a CHAVE do registro do Lucide, não o desenho. */
const TIPOS: Record<string, { ic: string; nome: string }> = {
  atraso:   { ic: 'clock',          nome: 'Atraso' },
  avaria:   { ic: 'truck',          nome: 'Avaria na carga' },
  carga:    { ic: 'receipt',        nome: 'Problema com a carga' },
  veiculo:  { ic: 'settings',       nome: 'Problema no veículo' },
  acidente: { ic: 'alert-triangle', nome: 'Acidente' },
  via:      { ic: 'waypoints',      nome: 'Problema na via' },
  cliente:  { ic: 'building-2',     nome: 'Problema no cliente / CD' },
  roubo:    { ic: 'shield-check',   nome: 'Roubo ou tentativa' },
  outro:    { ic: 'file-text',      nome: 'Outro' },
};

/** Sem ícone: o selo de gravidade já é colorido, e uma bolinha colorida ao
 *  lado dele diria a mesma coisa duas vezes. */
const GRAVIDADES: Record<string, { nome: string }> = {
  alta:  { nome: 'Alta' },
  media: { nome: 'Média' },
  baixa: { nome: 'Baixa' },
};

const lStatusOcor = (s: string): string =>
  ({ aberta: 'Aberta', em_analise: 'Em análise', resolvida: 'Resolvida' })[s] ?? s;

const ABAS = [
  { valor: '', rotulo: 'Todas' },
  { valor: 'aberta', rotulo: 'Abertas' },
  { valor: 'em_analise', rotulo: 'Em Análise' },
  { valor: 'resolvida', rotulo: 'Resolvidas' },
];

/**
 * Campos que a listagem traz além do tipo base — o backend faz o JOIN com a
 * rota e com quem respondeu.
 */
interface OcorrenciaListada extends Ocorrencia {
  rota_origem?: string | null;
  rota_destino?: string | null;
  respondido_por_nome?: string | null;
}

export function Ocorrencias() {
  const toast = useToast();
  const { usuario, ehMotorista, pode } = useAuth();
  const ehAdmin = usuario?.perfil === 'admin';
  const podeExcluir = !ehMotorista && pode('registros_excluir');

  const [filtro, setFiltro] = useState('');
  const [busca, setBusca] = useState('');
  const [excluindo, setExcluindo] = useState<OcorrenciaListada | null>(null);
  const buscaAtrasada = useDebounce(busca, 300);

  const [lista, setLista] = useState<OcorrenciaListada[] | null>(null);
  const [erro, setErro] = useState('');
  const [modalNovo, setModalNovo] = useState(false);
  const [respondendo, setRespondendo] = useState<OcorrenciaListada | null>(null);

  // O romaneio de devolução é documento da operação First. Aparece aqui porque
  // é exatamente na aba de Ocorrências que a devolução vira um registro.
  const [mostrarRomaneio, setMostrarRomaneio] = useState(false);

  const carregar = useCallback(async () => {
    setLista(null);
    setErro('');
    try {
      const r = (await operacionalApi.listarOcorrencias(
        filtro ? { status: filtro } : undefined
      )) as OcorrenciaListada[];
      setLista(r);
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não consegui carregar as ocorrências.');
      setLista([]);
    }
  }, [filtro]);

  useEffect(() => {
    void carregar();
  }, [carregar]);

  useEffect(() => {
    if (!ehMotorista) {
      setMostrarRomaneio(false);
      return;
    }
    let vivo = true;
    operacoesApi
      .minha()
      .then((op) => vivo && setMostrarRomaneio(op?.tipo === 'first'))
      .catch(() => vivo && setMostrarRomaneio(false));
    return () => {
      vivo = false;
    };
  }, [ehMotorista]);

  const visiveis = useMemo(() => {
    if (!lista) return null;
    const termo = normalizar(buscaAtrasada);
    if (!termo) return lista;
    return lista.filter(
      (o) =>
        normalizar(o.motorista_nome).includes(termo) ||
        normalizar(o.local).includes(termo) ||
        normalizar(o.descricao).includes(termo)
    );
  }, [lista, buscaAtrasada]);

  async function mudarStatus(id: string, status: string) {
    try {
      await operacionalApi.mudarStatusOcorrencia(id, status);
      void carregar();
    } catch (e) {
      toast('erro', e instanceof Error ? e.message : 'Não consegui mudar o status.');
    }
  }

  /** Abre a foto numa janela nova — é o `abrirArquivoEmJanela` do original. */
  async function verFoto(id: string) {
    try {
      const { foto } = await operacionalApi.fotoOcorrencia(id);
      if (!foto) {
        toast('aviso', 'Esta ocorrência não tem foto.');
        return;
      }
      const janela = window.open('', '_blank', 'noopener');
      if (!janela) {
        toast('aviso', 'O navegador bloqueou a janela. Libere os pop-ups para ver a foto.');
        return;
      }
      // A imagem é escrita como <img src="data:…">, que a política de segurança
      // do backend permite (imgSrc: 'self' e data:).
      const img = janela.document.createElement('img');
      img.src = foto;
      img.style.maxWidth = '100%';
      janela.document.title = 'Foto da ocorrência';
      janela.document.body.style.margin = '0';
      janela.document.body.style.background = '#0F172A';
      janela.document.body.appendChild(img);
    } catch (e) {
      toast('erro', e instanceof Error ? e.message : 'Não consegui abrir a foto.');
    }
  }

  return (
    <section className="sec ativa">
      <div className="sec-header">
        <h2 className="titulo">
          <Icone nome="alert-triangle" /> Ocorrências
        </h2>
        <button type="button" className="btn primario sm" onClick={() => setModalNovo(true)}>
          + Registrar ocorrência
        </button>
      </div>

      <p className="texto-secundario texto-abaixo">
        Problemas acontecidos <strong>na rota</strong>: atraso, avaria, acidente, problema com a
        carga, com o veículo ou na via. Opinião sobre o serviço é em <strong>Feedbacks</strong>.
      </p>

      {mostrarRomaneio && (
        <div className="bloco bloco-convite">
          <div className="bloco-titulo"><Icone nome="file-text" tamanho={15} /> Romaneio de devolução</div>
          <p className="texto-explicativo">
            Precisou devolver mercadoria ao cliente ou ao CD? Baixe o romaneio, preencha e colha a
            assinatura de quem recebeu. Depois anexe a foto dele aqui na ocorrência.
          </p>
          <a
            className="btn primario sm link-sem-sublinhado"
            href="/docs/romaneio-devolucao-imediato-nexway.pdf"
            download="Romaneio-Devolucao-Imediato-Nexway.pdf"
            target="_blank"
            rel="noopener"
          >
            <Icone nome="download" tamanho={15} /> Baixar romaneio (PDF)
          </a>
        </div>
      )}

      <Tabs abas={ABAS} valor={filtro} aoTrocar={setFiltro} />

      <div className="filtros">
        <input
          type="text"
          id="busca-ocor"
          className="busca"
          placeholder="Motorista, local ou descrição…"
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
        />
      </div>

      <div className="cards">
        {erro ? (
          <div className="alerta erro">{erro}</div>
        ) : visiveis === null ? (
          <Carregando />
        ) : visiveis.length === 0 ? (
          <Vazio icone="check-circle-2">
            {buscaAtrasada ? 'Nada encontrado com esse termo.' : 'Nenhuma ocorrência registrada.'}
          </Vazio>
        ) : (
          visiveis.map((o) => {
            const t = TIPOS[o.tipo] ?? TIPOS.outro;
            const g = GRAVIDADES[o.gravidade] ?? GRAVIDADES.media;
            return (
              <div className="card" key={o.id}>
                <div className="card-h">
                  <div>
                    <div className="card-nome">
                      <Icone nome={t.ic} tamanho={12} /> {t.nome}
                    </div>
                    {!ehMotorista && (
                      <div className="card-sub"><Icone nome="users" tamanho={13} /> {o.motorista_nome || '–'}</div>
                    )}
                  </div>
                  <div className="coluna-badges">
                    <Badge status={o.status}>{lStatusOcor(o.status)}</Badge>
                    <Badge status={o.gravidade}>
                      {g.nome}
                    </Badge>
                  </div>
                </div>

                <div className="linha-descricao">
                  {o.tem_foto && (
                    <button
                      type="button"
                      className="ocor-foto-btn"
                      onClick={() => void verFoto(o.id)}
                      title="Ver a foto"
                    >
                      <Icone nome="camera" tamanho={14} /><span>Ver foto</span>
                    </button>
                  )}
                  <div className="ocor-desc ocor-desc-inline">{o.descricao}</div>
                </div>

                <div className="card-meta">
                  <Tag><Icone nome="calendar-days" tamanho={12} /> {fData(o.data_ocorrencia)}</Tag>
                  {o.local && <Tag><Icone nome="map-pin" tamanho={12} /> {o.local}</Tag>}
                  {o.rota_origem && (
                    <Tag>
                      <Icone nome="truck" tamanho={12} /> {o.rota_origem} → {o.rota_destino}
                    </Tag>
                  )}
                  {/* Quem abriu só aparece quando foi o escritório: ocorrência
                      do motorista já traz o nome dele no cabeçalho do card. */}
                  {o.criado_por_nome && (
                    <Tag>
                      <Icone nome="pencil" tamanho={12} /> Aberta por {o.criado_por_nome}
                    </Tag>
                  )}
                  {o.resolvido_por_nome && (
                    <Tag cor="lima">
                      <Icone nome="check" tamanho={12} /> Resolvida por {o.resolvido_por_nome}
                    </Tag>
                  )}
                </div>

                {o.resposta && (
                  <div className="ocor-resposta">
                    <div className="ocor-resposta-tit">
                      Resposta{o.respondido_por_nome ? ` de ${o.respondido_por_nome}` : ''}
                    </div>
                    <div className="bloco-resposta-txt">{o.resposta}</div>
                  </div>
                )}

                {!ehMotorista && o.status !== 'resolvida' && (
                  <div className="card-acoes">
                    {o.status === 'aberta' && (
                      <button
                        type="button"
                        className="btn ghost sm"
                        onClick={() => void mudarStatus(o.id, 'em_analise')}
                      >
                        <Icone nome="search" tamanho={15} /> Analisar
                      </button>
                    )}
                    <button type="button" className="btn ghost sm" onClick={() => setRespondendo(o)}>
                      <Icone nome="message-square" tamanho={15} /> {o.resposta ? 'Editar resposta' : 'Responder'}
                    </button>
                    {/* Resolver encerra o assunto, e encerrar precisa de outra
                        pessoa: quem abriu não fecha. Analisar e responder
                        continuam aqui — o que se evita é o fecho sem ninguém
                        olhar, não o tratamento.

                        Quem manda é o servidor (403 em PATCH .../status);
                        isto é só não oferecer um botão que seria recusado. */}
                    {o.criado_por === usuario?.id && !ehAdmin ? (
                      <span className="tag" title="Peça a outra pessoa da equipe para fechar.">
                        <Icone nome="lock" tamanho={12} /> Você abriu — outra pessoa resolve
                      </span>
                    ) : (
                      <button
                        type="button"
                        className="btn sm btn-aprovar"
                        onClick={() => void mudarStatus(o.id, 'resolvida')}
                      >
                        <Icone nome="check" tamanho={15} /> Resolver
                      </button>
                    )}
                  </div>
                )}

                {/* Dar como resolvida por engano acontece — e depois disso o
                    bloco de ações sumia inteiro, sem caminho de volta pela
                    tela. Reabrir avisa o motorista e fica na auditoria. */}
                {!ehMotorista && o.status === 'resolvida' && (
                  <div className="card-acoes">
                    <button
                      type="button"
                      className="btn ghost sm"
                      onClick={() => void mudarStatus(o.id, 'em_analise')}
                    >
                      <Icone nome="refresh-cw" tamanho={15} /> Reabrir
                    </button>
                  </div>
                )}

                {podeExcluir && (
                  <div className="card-acoes card-acoes-admin">
                    <button type="button" className="btn ghost sm btn-excluir" onClick={() => setExcluindo(o)}>
                      <Icone nome="trash-2" tamanho={15} /> Excluir
                    </button>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {excluindo && (
        <ConfirmarExclusao
          key={excluindo.id}
          titulo="Excluir esta ocorrência?"
          texto={`A ocorrência de ${excluindo.motorista_nome || 'motorista'} some para todos, com a foto e a resposta. A exclusão fica registrada na auditoria.`}
          aoFechar={() => setExcluindo(null)}
          aoConfirmar={async () => {
            await operacionalApi.excluirOcorrencia(excluindo.id);
            toast('ok', 'Ocorrência excluída.');
            void carregar();
          }}
        />
      )}

      <ModalNovaOcorrencia
        aberto={modalNovo}
        ehMotorista={ehMotorista}
        idDoMotoristaLogado={usuario?.id ?? ''}
        aoFechar={() => setModalNovo(false)}
        aoSalvar={() => {
          toast('ok', 'Ocorrência registrada!');
          void carregar();
        }}
      />

      <ModalRespostaOcorrencia
        ocorrencia={respondendo}
        aoFechar={() => setRespondendo(null)}
        aoSalvar={() => {
          toast('ok', 'Resposta enviada!');
          void carregar();
        }}
      />
    </section>
  );
}

// ── Registrar ──────────────────────────────────────────────────────────────

function hoje(): string {
  return new Date().toISOString().slice(0, 10);
}

function ModalNovaOcorrencia({
  aberto,
  ehMotorista,
  idDoMotoristaLogado,
  aoFechar,
  aoSalvar,
}: {
  aberto: boolean;
  ehMotorista: boolean;
  idDoMotoristaLogado: string;
  aoFechar: () => void;
  aoSalvar: () => void;
}) {
  const toast = useToast();

  const [motoristas, setMotoristas] = useState<Motorista[] | null>(null);
  const [rotas, setRotas] = useState<Rota[]>([]);

  const [idMotorista, setIdMotorista] = useState('');
  const [tipo, setTipo] = useState('atraso');
  const [gravidade, setGravidade] = useState('media');
  const [data, setData] = useState(hoje);
  const [local, setLocal] = useState('');
  const [idRota, setIdRota] = useState('');
  const [descricao, setDescricao] = useState('');
  const [foto, setFoto] = useState<string | null>(null);
  const [erro, setErro] = useState('');
  const [salvando, setSalvando] = useState(false);

  useEffect(() => {
    if (!aberto) return;
    setErro('');
    setTipo('atraso');
    setGravidade('media');
    setData(hoje());
    setLocal('');
    setIdRota('');
    setDescricao('');
    setFoto(null);

    let vivo = true;

    // Motorista registra a própria ocorrência; a equipe escolhe de quem é.
    if (!ehMotorista) {
      setMotoristas(null);
      motoristasApi
        .listar({ limit: 500 })
        .then((r) => {
          if (!vivo) return;
          setMotoristas(r.dados);
          setIdMotorista(r.dados[0]?.id ?? '');
        })
        .catch(() => vivo && setMotoristas([]));
    }

    // Rotas para amarrar a ocorrência (as do motorista, quando é ele quem abre).
    operacionalApi
      .listarRotas({ limit: 60 })
      .then((r) => vivo && setRotas(r.dados ?? []))
      .catch(() => {});

    return () => {
      vivo = false;
    };
  }, [aberto, ehMotorista]);

  async function salvar() {
    setErro('');
    setSalvando(true);
    try {
      await operacionalApi.criarOcorrencia({
        id_motorista: ehMotorista ? idDoMotoristaLogado : idMotorista,
        tipo,
        gravidade,
        data_ocorrencia: data,
        local: local.trim() || undefined,
        id_rota: idRota || undefined,
        descricao: descricao.trim(),
        foto: foto || undefined,
      });
      aoFechar();
      aoSalvar();
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não consegui registrar.');
    } finally {
      setSalvando(false);
    }
  }

  return (
    <Modal
      aberto={aberto}
      aoFechar={aoFechar}
      titulo={
        <>
          Registrar <span>Ocorrência</span>
        </>
      }
    >
      <p className="texto-modal-nota">
        Conte o que aconteceu na rota. Quanto mais detalhe, mais rápido o time resolve.
      </p>

      {!ehMotorista && (
        <CampoSelect
          id="moc-mot"
          label="Motorista *"
          value={idMotorista}
          onChange={(e) => setIdMotorista(e.target.value)}
        >
          {motoristas === null ? (
            <option>Carregando…</option>
          ) : (
            motoristas.map((m) => (
              <option key={m.id} value={m.id}>
                {m.nome}
              </option>
            ))
          )}
        </CampoSelect>
      )}

      <div className="grid-2">
        <CampoSelect id="moc-tipo" label="Tipo *" value={tipo} onChange={(e) => setTipo(e.target.value)}>
          <option value="atraso">Atraso</option>
          <option value="avaria">Avaria na carga</option>
          <option value="carga">Problema com a carga (falta, sobra, divergência)</option>
          <option value="veiculo">Problema no veículo</option>
          <option value="acidente">Acidente</option>
          <option value="via">Problema na via (bloqueio, obra, alagamento)</option>
          <option value="cliente">Problema no cliente / CD</option>
          <option value="roubo">Roubo ou tentativa</option>
          <option value="outro">Outro</option>
        </CampoSelect>

        <CampoSelect
          id="moc-gravidade"
          label="Gravidade *"
          value={gravidade}
          onChange={(e) => setGravidade(e.target.value)}
        >
          <option value="baixa">Baixa — resolvi na hora</option>
          <option value="media">Média — atrapalhou a rota</option>
          <option value="alta">Alta — parou a operação</option>
        </CampoSelect>
      </div>

      <div className="grid-2">
        <CampoTexto
          id="moc-data"
          label="Data *"
          type="date"
          max={hoje()}
          value={data}
          onChange={(e) => setData(e.target.value)}
        />
        <CampoTexto
          id="moc-local"
          label="Local"
          placeholder="Ex: Rod. Anhanguera, km 302"
          maxLength={160}
          value={local}
          onChange={(e) => setLocal(e.target.value)}
        />
      </div>

      <CampoSelect
        id="moc-rota"
        label="Rota relacionada (opcional)"
        value={idRota}
        onChange={(e) => setIdRota(e.target.value)}
      >
        <option value="">— Nenhuma / não está na lista —</option>
        {rotas.map((r) => (
          <option key={r.id} value={r.id}>
            {fData(r.data_viagem)} · {r.origem} → {r.destino}
          </option>
        ))}
      </CampoSelect>

      <CampoArea
        id="moc-desc"
        label="O que aconteceu? *"
        rows={4}
        placeholder="Descreva o que houve, o que foi feito e o que ainda falta resolver."
        value={descricao}
        onChange={(e) => setDescricao(e.target.value)}
      />

      <div className="campo">
        <label>Foto (opcional)</label>
        <CaixaUpload
          id="moc-foto"
          rotulo="Clique ou arraste uma foto aqui"
          nomeDoTipo="Foto"
          aoReceber={(a) => setFoto(a?.dados ?? null)}
          aoErrar={(m) => toast('erro', m)}
        />
      </div>

      {erro && <div className="alerta erro">{erro}</div>}

      <div className="modal-acoes">
        <button type="button" className="btn ghost" onClick={aoFechar}>
          Cancelar
        </button>
        <button
          type="button"
          className="btn primario"
          onClick={() => void salvar()}
          disabled={salvando}
        >
          {salvando ? 'Registrando…' : 'Registrar'}
        </button>
      </div>
    </Modal>
  );
}

// ── Responder ──────────────────────────────────────────────────────────────

function ModalRespostaOcorrencia({
  ocorrencia,
  aoFechar,
  aoSalvar,
}: {
  ocorrencia: OcorrenciaListada | null;
  aoFechar: () => void;
  aoSalvar: () => void;
}) {
  const [texto, setTexto] = useState('');
  const [erro, setErro] = useState('');
  const [salvando, setSalvando] = useState(false);

  useEffect(() => {
    setTexto(ocorrencia?.resposta ?? '');
    setErro('');
  }, [ocorrencia]);

  async function salvar() {
    if (!ocorrencia) return;
    setErro('');
    setSalvando(true);
    try {
      await operacionalApi.responderOcorrencia(ocorrencia.id, texto.trim());
      aoFechar();
      aoSalvar();
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não consegui enviar a resposta.');
    } finally {
      setSalvando(false);
    }
  }

  return (
    <Modal
      aberto={ocorrencia !== null}
      aoFechar={aoFechar}
      titulo={
        <>
          Responder <span>Ocorrência</span>
        </>
      }
    >
      <CampoArea
        id="roc-texto"
        label="Resposta"
        rows={4}
        placeholder="Escreva a resposta que o motorista vai ver…"
        value={texto}
        onChange={(e) => setTexto(e.target.value)}
      />

      {erro && <div className="alerta erro">{erro}</div>}

      <div className="modal-acoes">
        <button type="button" className="btn ghost" onClick={aoFechar}>
          Cancelar
        </button>
        <button
          type="button"
          className="btn primario"
          onClick={() => void salvar()}
          disabled={salvando}
        >
          {salvando ? 'Enviando…' : 'Enviar resposta'}
        </button>
      </div>
    </Modal>
  );
}
