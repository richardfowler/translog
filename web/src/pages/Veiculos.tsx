import { useCallback, useEffect, useMemo, useState } from 'react';

import { BotaoExportar } from '@/components/BotaoExportar';
import { Icone } from '@/components/layout/Icone';
import { Carregando, Tag, Vazio } from '@/components/ui/Estado';
import { ExcluirVeiculo } from '@/components/veiculos/ExcluirVeiculo';
import { ModalVeiculo } from '@/components/veiculos/ModalVeiculo';
import { useToast } from '@/contexts/ToastContext';
import { useDebounce } from '@/hooks/useDebounce';
import * as operacionalApi from '@/services/operacional';
import type { Veiculo } from '@/types/operacional';
import { lCarroceria, lVeiculo } from '@/utils/rotulos';

/**
 * Veículos. Lista tudo e filtra no navegador por placa ou modelo, exatamente
 * como o `carregarVei()` fazia — o endpoint não recebe termo de busca, então
 * filtrar aqui mantém o mesmo comportamento sem inventar um parâmetro que o
 * backend não conhece.
 *
 * Cada cartão edita e exclui. O formulário é o mesmo que o motorista usa nas
 * Configurações dele (components/veiculos), com uma diferença de regra: aqui o
 * escritório escolhe de quem é o veículo.
 */

export function Veiculos() {
  const toast = useToast();

  const [lista, setLista] = useState<Veiculo[] | null>(null);
  const [erroLista, setErroLista] = useState('');
  const [busca, setBusca] = useState('');
  const buscaAtrasada = useDebounce(busca, 400);

  const [modalAberto, setModalAberto] = useState(false);
  const [editando, setEditando] = useState<Veiculo | null>(null);
  const [excluindo, setExcluindo] = useState<Veiculo | null>(null);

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

  function abrirCadastro() {
    setEditando(null);
    setModalAberto(true);
  }

  function abrirEdicao(v: Veiculo) {
    setEditando(v);
    setModalAberto(true);
  }

  return (
    <section className="sec ativa">
      <div className="sec-header">
        <h2 className="titulo">Veículos</h2>
        <div className="linha-botoes">
          <BotaoExportar abas={['veiculos']} nomeArquivo="veiculos" className="btn ghost sm" />
          <button type="button" className="btn primario sm" onClick={abrirCadastro}>
            + Novo
          </button>
        </div>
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
                {v.tipo_carroceria ? <Tag>{lCarroceria(v.tipo_carroceria)}</Tag> : null}
              </div>
              <div className="card-acoes">
                <button type="button" className="btn ghost sm" onClick={() => abrirEdicao(v)}>
                  <Icone nome="pencil" tamanho={15} /> Editar
                </button>
                <button
                  type="button"
                  className="btn ghost sm btn-excluir"
                  onClick={() => setExcluindo(v)}
                  aria-label={`Excluir o veículo ${v.placa}`}
                >
                  <Icone nome="trash-2" tamanho={15} /> Excluir
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      <ModalVeiculo
        aberto={modalAberto}
        veiculo={editando}
        aoFechar={() => setModalAberto(false)}
        aoSalvar={(_, novo) => {
          toast('ok', novo ? 'Veículo cadastrado!' : 'Veículo atualizado!');
          void carregar();
        }}
      />

      <ExcluirVeiculo
        veiculo={excluindo}
        aoFechar={() => setExcluindo(null)}
        aoExcluir={() => void carregar()}
      />
    </section>
  );
}
