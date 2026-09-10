import { useCallback, useEffect, useMemo, useState } from 'react';

import { CampoSelect, CampoTexto } from '@/components/ui/Campo';
import { Carregando, Tag, Vazio } from '@/components/ui/Estado';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/contexts/ToastContext';
import { useDebounce } from '@/hooks/useDebounce';
import * as motoristasApi from '@/services/motoristas';
import * as operacionalApi from '@/services/operacional';
import type { Motorista } from '@/types/motorista';
import type { Veiculo } from '@/types/operacional';
import { lVeiculo } from '@/utils/rotulos';
import { Icone } from '@/components/layout/Icone';

/**
 * Veículos. Tela simples: lista tudo e filtra no navegador por placa ou
 * modelo, exatamente como o `carregarVei()` fazia — o endpoint não recebe
 * termo de busca, então filtrar aqui mantém o mesmo comportamento sem inventar
 * um parâmetro que o backend não conhece.
 */

const TIPOS = [
  { valor: 'caminhao', rotulo: 'Caminhão' },
  { valor: 'carreta', rotulo: 'Carreta' },
  { valor: 'bitruck', rotulo: 'Bitruck' },
  { valor: 'van', rotulo: 'Van' },
  { valor: 'utilitario', rotulo: 'Utilitário' },
  { valor: 'outros', rotulo: 'Outros' },
];

export function Veiculos() {
  const toast = useToast();

  const [lista, setLista] = useState<Veiculo[] | null>(null);
  const [erroLista, setErroLista] = useState('');
  const [busca, setBusca] = useState('');
  const buscaAtrasada = useDebounce(busca, 400);

  const [modalAberto, setModalAberto] = useState(false);

  const carregar = useCallback(async () => {
    setLista(null);
    setErroLista('');
    try {
      setLista(await operacionalApi.listarVeiculos());
    } catch (e) {
      setErroLista(e instanceof Error ? e.message : 'Não consegui carregar os veículos.');
      setLista([]);
    }
  }, []);

  useEffect(() => {
    void carregar();
  }, [carregar]);

  const visiveis = useMemo(() => {
    if (!lista) return null;
    const termo = buscaAtrasada.toLowerCase();
    if (!termo) return lista;
    return lista.filter(
      (v) => v.placa.toLowerCase().includes(termo) || v.modelo.toLowerCase().includes(termo)
    );
  }, [lista, buscaAtrasada]);

  return (
    <section className="sec ativa">
      <div className="sec-header">
        <h2 className="titulo">Veículos</h2>
        <button type="button" className="btn primario sm" onClick={() => setModalAberto(true)}>
          + Novo
        </button>
      </div>

      <div className="filtros">
        <input
          type="text"
          id="busca-vei"
          className="busca"
          placeholder="Placa, modelo…"
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
        />
      </div>

      <div className="cards">
        {erroLista ? (
          <div className="alerta erro">{erroLista}</div>
        ) : visiveis === null ? (
          <Carregando />
        ) : visiveis.length === 0 ? (
          <Vazio icone="truck">Nenhum veículo.</Vazio>
        ) : (
          visiveis.map((v) => (
            <div className="card" key={v.id}>
              <div className="card-h">
                <div>
                  <div className="card-nome">
                    <Icone nome="truck" tamanho={13} /> {v.placa} – {v.modelo}
                  </div>
                  <div className="card-sub"><Icone nome="user" tamanho={12} /> {v.motorista_nome || '–'}</div>
                </div>
                {v.ano ? <Tag>{v.ano}</Tag> : null}
              </div>
              <div className="card-meta">
                <Tag>{lVeiculo(v.tipo_veiculo)}</Tag>
              </div>
            </div>
          ))
        )}
      </div>

      <ModalVeiculo
        aberto={modalAberto}
        aoFechar={() => setModalAberto(false)}
        aoSalvar={() => {
          toast('ok', 'Veículo cadastrado!');
          void carregar();
        }}
      />
    </section>
  );
}

// ── Modal de cadastro ──────────────────────────────────────────────────────

function ModalVeiculo({
  aberto,
  aoFechar,
  aoSalvar,
}: {
  aberto: boolean;
  aoFechar: () => void;
  aoSalvar: () => void;
}) {
  const [motoristas, setMotoristas] = useState<Motorista[] | null>(null);
  const [idMotorista, setIdMotorista] = useState('');
  const [placa, setPlaca] = useState('');
  const [ano, setAno] = useState('');
  const [modelo, setModelo] = useState('');
  const [tipo, setTipo] = useState('caminhao');
  const [erro, setErro] = useState('');
  const [salvando, setSalvando] = useState(false);

  // Só motoristas aprovados podem receber veículo, como no original.
  useEffect(() => {
    if (!aberto) return;
    setErro('');
    setPlaca('');
    setAno('');
    setModelo('');
    setTipo('caminhao');

    let vivo = true;
    setMotoristas(null);
    motoristasApi
      .listar({ status: 'aprovado', limit: 500 })
      .then((r) => {
        if (!vivo) return;
        setMotoristas(r.dados);
        setIdMotorista(r.dados[0]?.id ?? '');
      })
      .catch(() => vivo && setMotoristas([]));
    return () => {
      vivo = false;
    };
  }, [aberto]);

  async function salvar() {
    setErro('');
    setSalvando(true);
    try {
      await operacionalApi.criarVeiculo({
        id_motorista: idMotorista,
        placa: placa.toUpperCase(),
        modelo: modelo.trim(),
        ano: ano || undefined,
        tipo_veiculo: tipo,
      });
      aoFechar();
      aoSalvar();
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não consegui cadastrar o veículo.');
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
          Novo <span>Veículo</span>
        </>
      }
    >
      <CampoSelect
        id="mv-mot"
        label="Motorista *"
        value={idMotorista}
        onChange={(e) => setIdMotorista(e.target.value)}
      >
        {motoristas === null ? (
          <option>Carregando…</option>
        ) : motoristas.length === 0 ? (
          <option value="">Nenhum motorista aprovado</option>
        ) : (
          motoristas.map((m) => (
            <option key={m.id} value={m.id}>
              {m.nome}
            </option>
          ))
        )}
      </CampoSelect>

      <div className="grid-cnh">
        <CampoTexto
          id="mv-placa"
          label="Placa *"
          placeholder="ABC1D23"
          maxLength={7}
          value={placa}
          onChange={(e) => setPlaca(e.target.value.toUpperCase())}
        />
        <CampoTexto
          id="mv-ano"
          label="Ano"
          type="number"
          min={1970}
          max={2026}
          value={ano}
          onChange={(e) => setAno(e.target.value)}
        />
      </div>

      <CampoTexto
        id="mv-modelo"
        label="Modelo *"
        value={modelo}
        onChange={(e) => setModelo(e.target.value)}
      />

      <CampoSelect id="mv-tipo" label="Tipo *" value={tipo} onChange={(e) => setTipo(e.target.value)}>
        {TIPOS.map((t) => (
          <option key={t.valor} value={t.valor}>
            {t.rotulo}
          </option>
        ))}
      </CampoSelect>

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
          {salvando ? 'Salvando…' : 'Salvar'}
        </button>
      </div>
    </Modal>
  );
}
