import { useCallback, useEffect, useState } from 'react';

import { CampoArea, CampoSelect, CampoTexto } from '@/components/ui/Campo';
import { Badge, Carregando, Tag, Vazio } from '@/components/ui/Estado';
import { Modal } from '@/components/ui/Modal';
import { Paginacao } from '@/components/ui/Paginacao';
import { Tabs } from '@/components/ui/Tabs';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import * as motoristasApi from '@/services/motoristas';
import * as operacionalApi from '@/services/operacional';
import type { Motorista } from '@/types/motorista';
import type { Rota, StatusRota, Veiculo } from '@/types/operacional';
import { fData } from '@/utils/formato';
import { moeda } from '@/utils/mascaras';
import { lStatus } from '@/utils/rotulos';
import { Icone } from '@/components/layout/Icone';

/**
 * Rotas.
 *
 * Uma correção de bug entra junto com a migração, e vale registrar: no app.js,
 * `abrirRota()` e `salvarRota()` escreviam no elemento `rep-erro`, que é a
 * caixa de erro do modal de REPROVAÇÃO de comprovante — não a do modal de
 * rota, que é `mr-erro` e nunca era usada. Na prática, quando a criação de uma
 * rota falhava, a mensagem ia parar dentro de um modal invisível e a pessoa
 * não via nada acontecer. Aqui o erro aparece onde deve: dentro do próprio
 * modal de rota.
 */

const LIMITE = 15;

const ABAS: Array<{ valor: string; rotulo: string }> = [
  { valor: '', rotulo: 'Todas' },
  { valor: 'agendada', rotulo: 'Agendadas' },
  { valor: 'em_transito', rotulo: 'Em Trânsito' },
  { valor: 'entregue', rotulo: 'Entregues' },
];

export function Rotas() {
  const toast = useToast();
  const { usuario } = useAuth();

  const [filtro, setFiltro] = useState('');
  const [pagina, setPagina] = useState(1);
  const [lista, setLista] = useState<Rota[] | null>(null);
  const [total, setTotal] = useState(0);
  const [erro, setErro] = useState('');
  const [modalAberto, setModalAberto] = useState(false);

  // Quem move o status da rota. Mesma checagem do `acoesRota()` do app.js.
  const podeMover = usuario ? ['admin', 'operador'].includes(usuario.perfil) : false;
  // O botão "+ Nova" era .admin-only: o motorista vê a lista, mas não cria.
  const podeCriar = usuario?.perfil !== 'motorista';

  const carregar = useCallback(async () => {
    setLista(null);
    setErro('');
    try {
      const r = await operacionalApi.listarRotas({
        page: pagina,
        limit: LIMITE,
        ...(filtro ? { status: filtro } : {}),
      });
      setLista(r.dados);
      setTotal(r.total);
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não consegui carregar as rotas.');
      setLista([]);
    }
  }, [pagina, filtro]);

  useEffect(() => {
    void carregar();
  }, [carregar]);

  async function mudar(id: string, status: StatusRota) {
    try {
      await operacionalApi.mudarStatusRota(id, status);
      toast('ok', lStatus(status));
      void carregar();
    } catch (e) {
      toast('erro', e instanceof Error ? e.message : 'Não consegui mudar o status.');
    }
  }

  return (
    <section className="sec ativa">
      <div className="sec-header">
        <h2 className="titulo">Rotas</h2>
        {podeCriar && (
          <button type="button" className="btn primario sm" onClick={() => setModalAberto(true)}>
            + Nova
          </button>
        )}
      </div>

      <Tabs
        abas={ABAS}
        valor={filtro}
        aoTrocar={(v) => {
          setFiltro(v);
          setPagina(1);
        }}
      />

      <div className="cards">
        {erro ? (
          <div className="alerta erro">{erro}</div>
        ) : lista === null ? (
          <Carregando />
        ) : lista.length === 0 ? (
          <Vazio icone="map">Nenhuma rota.</Vazio>
        ) : (
          lista.map((r) => (
            <div className={`card ${r.status}`} key={r.id}>
              <div className="card-h">
                <div>
                  <div className="card-nome">
                    <Icone nome="map-pin" tamanho={14} /> {r.origem} → {r.destino}
                  </div>
                  <div className="card-sub"><Icone nome="users" tamanho={13} /> {r.motorista_nome || '–'}</div>
                </div>
                <Badge status={r.status}>{lStatus(r.status)}</Badge>
              </div>

              <div className="card-meta">
                <Tag><Icone nome="calendar-days" tamanho={12} /> {fData(r.data_viagem)}</Tag>
                <Tag cor="lima"><Icone nome="banknote" tamanho={12} /> {moeda(r.valor_frete)}</Tag>
                {r.veiculo_placa && <Tag><Icone nome="truck" tamanho={12} /> {r.veiculo_placa}</Tag>}
                {r.distancia_km && <Tag><Icone nome="scale" tamanho={12} /> {r.distancia_km}km</Tag>}
              </div>

              {podeMover && r.status === 'agendada' && (
                <div className="card-acoes">
                  <button
                    type="button"
                    className="btn primario sm"
                    onClick={() => void mudar(r.id, 'em_transito')}
                  >
                    ▶ Iniciar
                  </button>
                  <button
                    type="button"
                    className="btn sm vermelho"
                    onClick={() => void mudar(r.id, 'cancelada')}
                  >
                    <Icone nome="x" tamanho={15} /> Cancelar
                  </button>
                </div>
              )}

              {podeMover && r.status === 'em_transito' && (
                <div className="card-acoes">
                  <button
                    type="button"
                    className="btn sm btn-aprovar"
                    onClick={() => void mudar(r.id, 'entregue')}
                  >
                    <Icone nome="check" tamanho={15} /> Confirmar Entrega
                  </button>
                </div>
              )}
            </div>
          ))
        )}
      </div>

      <Paginacao atual={pagina} totalPaginas={Math.ceil(total / LIMITE)} aoTrocar={setPagina} />

      <ModalRota
        aberto={modalAberto}
        aoFechar={() => setModalAberto(false)}
        aoSalvar={() => {
          toast('ok', 'Rota criada!');
          setPagina(1);
          void carregar();
        }}
      />
    </section>
  );
}

// ── Modal de criação ───────────────────────────────────────────────────────

function hoje(): string {
  return new Date().toISOString().split('T')[0];
}

function ModalRota({
  aberto,
  aoFechar,
  aoSalvar,
}: {
  aberto: boolean;
  aoFechar: () => void;
  aoSalvar: () => void;
}) {
  const [motoristas, setMotoristas] = useState<Motorista[] | null>(null);
  const [veiculos, setVeiculos] = useState<Veiculo[]>([]);

  const [idMotorista, setIdMotorista] = useState('');
  const [idVeiculo, setIdVeiculo] = useState('');
  const [data, setData] = useState(hoje);
  const [regiao, setRegiao] = useState('');
  const [origem, setOrigem] = useState('');
  const [destino, setDestino] = useState('');
  const [km, setKm] = useState('');
  const [frete, setFrete] = useState('');
  const [obs, setObs] = useState('');
  const [erro, setErro] = useState('');
  const [salvando, setSalvando] = useState(false);

  useEffect(() => {
    if (!aberto) return;
    setErro('');
    setIdMotorista('');
    setIdVeiculo('');
    setData(hoje());
    setRegiao('');
    setOrigem('');
    setDestino('');
    setKm('');
    setFrete('');
    setObs('');

    let vivo = true;
    setMotoristas(null);
    motoristasApi
      .listar({ status: 'aprovado', limit: 500 })
      .then((r) => vivo && setMotoristas(r.dados))
      .catch(() => vivo && setMotoristas([]));
    return () => {
      vivo = false;
    };
  }, [aberto]);

  // Trocar de motorista recarrega os veículos dele — o `carregarVeicDoMot()`.
  useEffect(() => {
    setIdVeiculo('');
    if (!idMotorista) {
      setVeiculos([]);
      return;
    }
    let vivo = true;
    operacionalApi
      .listarVeiculos({ id_motorista: idMotorista })
      .then((vs) => vivo && setVeiculos(vs))
      .catch(() => vivo && setVeiculos([]));
    return () => {
      vivo = false;
    };
  }, [idMotorista]);

  async function salvar() {
    setErro('');
    setSalvando(true);
    try {
      await operacionalApi.criarRota({
        id_motorista: idMotorista,
        id_veiculo: idVeiculo || undefined,
        data_viagem: data,
        origem: origem.trim(),
        destino: destino.trim(),
        regiao: regiao.trim() || undefined,
        distancia_km: km || undefined,
        valor_frete: frete,
        observacoes: obs.trim() || undefined,
      });
      aoFechar();
      aoSalvar();
    } catch (e) {
      // A mensagem aparece DENTRO deste modal — no app.js ela ia para uma
      // caixa de outro modal, invisível, e a falha passava despercebida.
      setErro(e instanceof Error ? e.message : 'Não consegui criar a rota.');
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
          Nova <span>Rota</span>
        </>
      }
    >
      <CampoSelect
        id="mr-mot"
        label="Motorista *"
        value={idMotorista}
        onChange={(e) => setIdMotorista(e.target.value)}
      >
        <option value="">{motoristas === null ? 'Carregando…' : 'Selecione'}</option>
        {(motoristas ?? []).map((m) => (
          <option key={m.id} value={m.id}>
            {m.nome}
          </option>
        ))}
      </CampoSelect>

      <CampoSelect
        id="mr-vei"
        label="Veículo"
        value={idVeiculo}
        onChange={(e) => setIdVeiculo(e.target.value)}
      >
        <option value="">Sem veículo</option>
        {veiculos.map((v) => (
          <option key={v.id} value={v.id}>
            {v.placa} – {v.modelo}
          </option>
        ))}
      </CampoSelect>

      <div className="grid-2">
        <CampoTexto
          id="mr-data"
          label="Data *"
          type="date"
          value={data}
          onChange={(e) => setData(e.target.value)}
        />
        <CampoTexto
          id="mr-reg"
          label="Região"
          placeholder="Ex: Sudeste"
          value={regiao}
          onChange={(e) => setRegiao(e.target.value)}
        />
      </div>

      <div className="grid-2">
        <CampoTexto
          id="mr-orig"
          label="Origem *"
          placeholder="Cidade – UF"
          value={origem}
          onChange={(e) => setOrigem(e.target.value)}
        />
        <CampoTexto
          id="mr-dest"
          label="Destino *"
          placeholder="Cidade – UF"
          value={destino}
          onChange={(e) => setDestino(e.target.value)}
        />
      </div>

      <div className="grid-2">
        <CampoTexto
          id="mr-km"
          label="Distância (km)"
          type="number"
          min={0}
          step={0.1}
          value={km}
          onChange={(e) => setKm(e.target.value)}
        />
        <CampoTexto
          id="mr-frete"
          label="Valor Frete (R$) *"
          type="number"
          min={0}
          step={0.01}
          inputMode="decimal"
          value={frete}
          onChange={(e) => setFrete(e.target.value)}
        />
      </div>

      <CampoArea
        id="mr-obs"
        label="Observações"
        rows={2}
        value={obs}
        onChange={(e) => setObs(e.target.value)}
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
          {salvando ? 'Criando…' : 'Criar Rota'}
        </button>
      </div>
    </Modal>
  );
}
