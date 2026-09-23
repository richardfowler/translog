import { useCallback, useEffect, useState } from 'react';

import { Comprovante } from '@/components/Comprovante';
import { Icone } from '@/components/layout/Icone';
import { CampoArea } from '@/components/ui/Campo';
import { CaixaUpload } from '@/components/ui/CaixaUpload';
import { LIMITES_COMPROVANTE } from '@/utils/arquivos';
import { Badge, Carregando, Tag, Vazio } from '@/components/ui/Estado';
import { Lightbox } from '@/components/ui/Lightbox';
import { Modal } from '@/components/ui/Modal';
import { Tabs } from '@/components/ui/Tabs';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import * as cartoesApi from '@/services/cartoes';
import type { Cartao, StatusCartao } from '@/services/cartoes';
import { fDataHora, urlSegura } from '@/utils/formato';
import { fCpf, fTel } from '@/utils/rotulos';

/**
 * Cartões. Duas telas na mesma rota: o motorista acompanha o próprio cartão e
 * confirma o recebimento; o escritório acompanha todos e move o status.
 */

const ETAPAS: StatusCartao[] = ['nao_iniciado', 'em_analise', 'em_envio', 'enviado'];

const lCartao = (s: string): string =>
  ({
    nao_iniciado: 'Não iniciado',
    em_analise: 'Em análise',
    em_envio: 'Em processo de envio',
    enviado: 'Enviado',
  })[s] ?? s;

export function Cartoes() {
  const { ehMotorista } = useAuth();
  return ehMotorista ? <CartaoDoMotorista /> : <CartoesDoEscritorio />;
}

// ── Motorista ──────────────────────────────────────────────────────────────

function CartaoDoMotorista() {
  const { usuario } = useAuth();
  const toast = useToast();

  const [cartao, setCartao] = useState<Cartao | null>(null);
  const [erro, setErro] = useState('');
  const [foto, setFoto] = useState<string | null>(null);
  const [erroEnvio, setErroEnvio] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [ampliada, setAmpliada] = useState<string | null>(null);

  const carregar = useCallback(async () => {
    if (!usuario) return;
    setErro('');
    try {
      setCartao(await cartoesApi.meuCartao(usuario.id));
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não consegui carregar o cartão.');
    }
  }, [usuario]);

  useEffect(() => {
    void carregar();
  }, [carregar]);

  async function confirmarRecebimento() {
    if (!usuario) return;
    setErroEnvio('');
    if (!foto) {
      setErroEnvio('Envie a foto da frente do cartão para confirmar.');
      return;
    }
    setEnviando(true);
    try {
      await cartoesApi.confirmarCartao(usuario.id, foto);
      setFoto(null);
      toast('ok', 'Recebimento confirmado!');
      void carregar();
    } catch (e) {
      setErroEnvio(e instanceof Error ? e.message : 'Não consegui confirmar.');
    } finally {
      setEnviando(false);
    }
  }

  if (erro) {
    return (
      <section className="sec ativa">
        <h2 className="titulo">
          <Icone nome="credit-card" /> Cartões
        </h2>
        <div className="alerta erro">{erro}</div>
      </section>
    );
  }

  if (!cartao) {
    return (
      <section className="sec ativa">
        <h2 className="titulo">
          <Icone nome="credit-card" /> Cartões
        </h2>
        <p className="texto-secundario">Carregando…</p>
      </section>
    );
  }

  const idxAtual = ETAPAS.indexOf(cartao.status_cartao);
  // Foto reprovada volta ao formulário, com o motivo à vista.
  const fotoReprovada = cartao.cartao_foto_status === 'reprovado';
  const jaConfirmou = cartao.status_cartao === 'enviado' && cartao.cartao_confirmado_em && !fotoReprovada;
  const precisaConfirmar = cartao.status_cartao === 'enviado' && !jaConfirmou;
  const aprovada = cartao.cartao_foto_status === 'aprovado';
  const urlFoto = urlSegura(cartao.cartao_foto_frente);

  return (
    <section className="sec ativa">
      <h2 className="titulo">
        <Icone nome="credit-card" /> Cartões
      </h2>

      <div className="bloco">
        <div className="bloco-titulo">Status do seu cartão</div>

        <Badge status={cartao.status_cartao}>{lCartao(cartao.status_cartao)}</Badge>

        {/* Trilha das 4 etapas. Preenchidas até a etapa atual. */}
        <div className="trilha-cartao">
          {ETAPAS.map((et, i) => (
            <div className="trilha-item" key={et}>
              <div className={`trilha-bola${i <= idxAtual ? ' feita' : ''}`}>
                {i < idxAtual ? <Icone nome="check" tamanho={14} /> : i + 1}
              </div>
              <div className={`trilha-rotulo${i <= idxAtual ? ' feita' : ''}${i === idxAtual ? ' atual' : ''}`}>
                {lCartao(et)}
              </div>
              {i < ETAPAS.length - 1 && <div className={`trilha-linha${i < idxAtual ? ' feita' : ''}`} />}
            </div>
          ))}
        </div>

        <div className="aviso-prazo">
          <Icone nome="clock" tamanho={16} />
          <div>
            O prazo para receber o cartão é de no máximo <strong>10 dias</strong>. Em caso de
            imprevisto, você será notificado.
          </div>
        </div>

        {cartao.obs_cartao && <div className="alerta ok margem-topo">{cartao.obs_cartao}</div>}

        {jaConfirmou && (
          <div className={`alerta ${aprovada ? 'ok' : 'aviso'} linha-confirmacao`}>
            <Icone nome={aprovada ? 'check' : 'clock'} tamanho={20} />
            <div>
              <div className="negrito">
                {aprovada ? 'Recebimento confirmado!' : 'Foto enviada — aguardando validação'}
              </div>
              <div className="texto-menor">Enviada em {fDataHora(cartao.cartao_confirmado_em)}</div>
            </div>
            {urlFoto && (
              <img
                src={urlFoto}
                alt="Foto do cartão"
                className="miniatura-cartao"
                onClick={() => setAmpliada(urlFoto)}
              />
            )}
          </div>
        )}

        {precisaConfirmar && (
          <div className="bloco bloco-convite margem-topo">
            <div className="bloco-titulo"><Icone nome="mailbox" /> Você recebeu o cartão?</div>

            {fotoReprovada && cartao.cartao_foto_obs && (
              <div className="alerta erro margem-baixo">
                <Icone nome="circle-x" tamanho={15} /> <strong>Foto reprovada.</strong>
                <br />
                {cartao.cartao_foto_obs}
                <br />
                <span className="texto-menor">Envie uma nova foto.</span>
              </div>
            )}

            <p className="texto-modal-nota">
              Confirme o recebimento enviando uma foto da <strong>frente do cartão</strong>.
            </p>

            <CaixaUpload
              id="cartao-foto-input"
              rotulo="Clique ou arraste a foto da frente do cartão"
              nomeDoTipo="Foto do cartão"
              aoReceber={(a) => setFoto(a?.dados ?? null)}
              aoErrar={(m) => toast('erro', m)}
              limites={LIMITES_COMPROVANTE}
            />

            <button
              type="button"
              className="btn primario sm margem-topo"
              onClick={() => void confirmarRecebimento()}
              disabled={!foto || enviando}
            >
              {enviando ? 'Enviando…' : <><Icone nome="check" tamanho={15} /> Confirmar recebimento</>}
            </button>

            {erroEnvio && <div className="alerta erro margem-topo">{erroEnvio}</div>}
          </div>
        )}

        <p className="texto-rodape-bloco">
          Em caso de dúvida sobre o processo do seu cartão, fale com o administrador pela aba
          Dúvidas ou Feedbacks.
        </p>
      </div>

      <Lightbox src={ampliada} aoFechar={() => setAmpliada(null)} />
    </section>
  );
}

// ── Escritório ─────────────────────────────────────────────────────────────

const ABAS = [
  { valor: '', rotulo: 'Todos' },
  { valor: 'nao_iniciado', rotulo: 'Não iniciado' },
  { valor: 'em_analise', rotulo: 'Em Análise' },
  { valor: 'em_envio', rotulo: 'Em Envio' },
  { valor: 'enviado', rotulo: 'Enviado' },
];

function CartoesDoEscritorio() {
  const toast = useToast();

  const [filtro, setFiltro] = useState('');
  const [lista, setLista] = useState<Cartao[] | null>(null);
  const [erro, setErro] = useState('');
  const [observando, setObservando] = useState<Cartao | null>(null);

  const carregar = useCallback(async () => {
    setLista(null);
    setErro('');
    try {
      setLista(await cartoesApi.listarCartoes(filtro ? { status: filtro } : undefined));
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não consegui carregar os cartões.');
      setLista([]);
    }
  }, [filtro]);

  useEffect(() => {
    void carregar();
  }, [carregar]);

  async function mudarStatus(id: string, status_cartao: string) {
    if (!status_cartao) return;
    try {
      await cartoesApi.atualizarCartao(id, { status_cartao });
      toast('ok', 'Status atualizado!');
      void carregar();
    } catch (e) {
      toast('erro', e instanceof Error ? e.message : 'Não consegui atualizar.');
    }
  }

  async function avaliarFoto(id: string, status: 'aprovado' | 'reprovado' | 'em_analise', motivo?: string) {
    try {
      const r = await cartoesApi.avaliarFotoCartao(id, status, motivo);
      toast('ok', r.mensagem);
      void carregar();
    } catch (e) {
      toast('erro', e instanceof Error ? e.message : 'Não consegui avaliar.');
    }
  }

  return (
    <section className="sec ativa">
      <h2 className="titulo">
        <Icone nome="credit-card" /> Cartões
      </h2>

      <Tabs abas={ABAS} valor={filtro} aoTrocar={setFiltro} />

      <div className="cards">
        {erro ? (
          <div className="alerta erro">{erro}</div>
        ) : lista === null ? (
          <Carregando />
        ) : lista.length === 0 ? (
          <Vazio icone="credit-card">Nenhum motorista encontrado.</Vazio>
        ) : (
          lista.map((m) => (
            <div className="card" key={m.id}>
              <div className="card-h">
                <div>
                  <div className="card-nome"><Icone nome="user" tamanho={13} /> {m.nome}</div>
                  <div className="card-sub">
                    {fCpf(m.cpf)}
                    {m.telefone ? ` · ${fTel(m.telefone)}` : ''}
                  </div>
                </div>
                <Badge status={m.status_cartao}>{lCartao(m.status_cartao)}</Badge>
              </div>

              {m.obs_cartao && (
                <div className="card-meta">
                  <Tag>{m.obs_cartao}</Tag>
                </div>
              )}

              <Comprovante
                titulo="Foto do cartão recebida"
                foto={m.cartao_foto_frente}
                enviadoEm={m.cartao_confirmado_em}
                status={m.cartao_foto_status}
                obs={m.cartao_foto_obs}
                nome={m.nome}
                oQue="foto do cartão"
                aoAvaliar={(st, motivo) => avaliarFoto(m.id, st, motivo)}
              />

              <div className="card-meta margem-topo-menor">
                <select
                  className="select-status-cartao"
                  value=""
                  onChange={(e) => void mudarStatus(m.id, e.target.value)}
                  aria-label={`Mudar o status do cartão de ${m.nome}`}
                >
                  <option value="">Mudar status…</option>
                  {ETAPAS.map((et) => (
                    <option key={et} value={et} disabled={m.status_cartao === et}>
                      {lCartao(et)}
                    </option>
                  ))}
                </select>

                <button type="button" className="tag tag-acao" onClick={() => setObservando(m)}>
                  <Icone nome="pencil" tamanho={13} /> Observação
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      <ModalObservacao
        cartao={observando}
        aoFechar={() => setObservando(null)}
        aoSalvar={() => {
          toast('ok', 'Observação enviada!');
          void carregar();
        }}
      />
    </section>
  );
}

function ModalObservacao({
  cartao,
  aoFechar,
  aoSalvar,
}: {
  cartao: Cartao | null;
  aoFechar: () => void;
  aoSalvar: () => void;
}) {
  const toast = useToast();
  const [texto, setTexto] = useState('');
  const [salvando, setSalvando] = useState(false);

  useEffect(() => {
    setTexto(cartao?.obs_cartao ?? '');
  }, [cartao]);

  async function salvar() {
    if (!cartao) return;
    setSalvando(true);
    try {
      // O status vai junto porque o endpoint atualiza os dois campos de uma vez,
      // como no original — mandar só a observação zeraria o status.
      await cartoesApi.atualizarCartao(cartao.id, {
        status_cartao: cartao.status_cartao,
        obs_cartao: texto.trim(),
      });
      aoFechar();
      aoSalvar();
    } catch (e) {
      toast('erro', e instanceof Error ? e.message : 'Não consegui salvar.');
    } finally {
      setSalvando(false);
    }
  }

  return (
    <Modal aberto={cartao !== null} aoFechar={aoFechar} titulo="Observação sobre o cartão">
      <p className="texto-modal-nota">
        Para <strong>{cartao?.nome}</strong>. O texto aparece na tela dele.
      </p>

      <CampoArea
        id="oc-texto"
        label="Observação"
        rows={3}
        value={texto}
        onChange={(e) => setTexto(e.target.value)}
      />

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
          {salvando ? 'Enviando…' : 'Enviar'}
        </button>
      </div>
    </Modal>
  );
}
