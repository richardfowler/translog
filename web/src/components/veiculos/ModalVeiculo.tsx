import { useEffect, useState } from 'react';

import { CampoSelect, CampoTexto } from '@/components/ui/Campo';
import { Modal } from '@/components/ui/Modal';
import * as motoristasApi from '@/services/motoristas';
import * as operacionalApi from '@/services/operacional';
import type { Veiculo } from '@/types/operacional';

/**
 * Cadastro e edição de veículo — o mesmo formulário para o escritório e para o
 * motorista.
 *
 * A diferença entre os dois é uma só, e é de regra, não de tela: o escritório
 * escolhe de quem é o veículo; o motorista, não (`idMotoristaFixo`). Quem
 * garante isso de verdade é o servidor, que recusa motorista mexendo em veículo
 * alheio e nem lê a troca de dono quando ela vem dele.
 */

const TIPOS = [
  { valor: 'caminhao', rotulo: 'Caminhão' },
  { valor: 'carreta', rotulo: 'Carreta' },
  { valor: 'bitruck', rotulo: 'Bitruck' },
  { valor: 'van', rotulo: 'Van' },
  { valor: 'utilitario', rotulo: 'Utilitário' },
  { valor: 'outros', rotulo: 'Outros' },
];

// Os mesmos valores do CHECK de `tipo_carroceria` no schema. É opcional: o
// cadastro antigo nunca pediu, e boa parte da frota está sem essa informação.
const CARROCERIAS = [
  { valor: '', rotulo: 'Não informar' },
  { valor: 'bau', rotulo: 'Baú' },
  { valor: 'sider', rotulo: 'Sider' },
  { valor: 'grade_baixa', rotulo: 'Grade baixa' },
  { valor: 'frigorifico', rotulo: 'Frigorífico' },
  { valor: 'graneleiro', rotulo: 'Graneleiro' },
  { valor: 'porta_carro', rotulo: 'Porta-carro' },
  { valor: 'outros', rotulo: 'Outros' },
];

interface OpcaoMotorista {
  id: string;
  nome: string;
}

export interface ModalVeiculoProps {
  aberto: boolean;
  aoFechar: () => void;
  /** Recebe o veículo salvo e se ele acabou de ser cadastrado. */
  aoSalvar: (veiculo: Veiculo, novo: boolean) => void;
  /** O veículo a editar. Ausente, o formulário cadastra um novo. */
  veiculo?: Veiculo | null;
  /** Quando presente, o veículo é sempre deste motorista e o seletor some. */
  idMotoristaFixo?: string;
  tipoPadrao?: string;
}

export function ModalVeiculo({
  aberto,
  aoFechar,
  aoSalvar,
  veiculo = null,
  idMotoristaFixo,
  tipoPadrao = 'caminhao',
}: ModalVeiculoProps) {
  const editando = veiculo !== null;

  const [motoristas, setMotoristas] = useState<OpcaoMotorista[] | null>(null);
  const [idMotorista, setIdMotorista] = useState('');
  const [placa, setPlaca] = useState('');
  const [ano, setAno] = useState('');
  const [modelo, setModelo] = useState('');
  const [tipo, setTipo] = useState(tipoPadrao);
  const [carroceria, setCarroceria] = useState('');
  const [erro, setErro] = useState('');
  const [salvando, setSalvando] = useState(false);

  // Preenche ao abrir: com o veículo na edição, em branco no cadastro.
  useEffect(() => {
    if (!aberto) return;
    setErro('');
    setPlaca(veiculo?.placa ?? '');
    setAno(veiculo?.ano ? String(veiculo.ano) : '');
    setModelo(veiculo?.modelo ?? '');
    setTipo(veiculo?.tipo_veiculo ?? tipoPadrao);
    setCarroceria(veiculo?.tipo_carroceria ?? '');
    setIdMotorista(idMotoristaFixo ?? veiculo?.id_motorista ?? '');
  }, [aberto, veiculo, idMotoristaFixo, tipoPadrao]);

  // Só o escritório escolhe o dono, e só entre aprovados, como no original. Na
  // edição o dono atual entra na lista mesmo que não esteja aprovado: sem isso
  // o seletor abriria marcando outra pessoa, e salvar trocaria o dono do
  // veículo sem ninguém ter pedido.
  useEffect(() => {
    if (!aberto || idMotoristaFixo) return;
    let vivo = true;
    setMotoristas(null);
    motoristasApi
      .listar({ status: 'aprovado', limit: 500 })
      .then((r) => {
        if (!vivo) return;
        const opcoes: OpcaoMotorista[] = r.dados.map((m) => ({ id: m.id, nome: m.nome }));
        if (veiculo && !opcoes.some((o) => o.id === veiculo.id_motorista)) {
          opcoes.unshift({ id: veiculo.id_motorista, nome: veiculo.motorista_nome ?? 'Dono atual' });
        }
        setMotoristas(opcoes);
        if (!veiculo) setIdMotorista((atual) => atual || opcoes[0]?.id || '');
      })
      .catch(() => vivo && setMotoristas([]));
    return () => {
      vivo = false;
    };
  }, [aberto, idMotoristaFixo, veiculo]);

  async function salvar() {
    setErro('');
    if (!placa.trim() || !modelo.trim()) {
      setErro('Preencha placa e modelo.');
      return;
    }
    if (!idMotorista) {
      setErro('Escolha o motorista.');
      return;
    }

    const corpo: Record<string, unknown> = {
      placa: placa.trim().toUpperCase(),
      modelo: modelo.trim(),
      ano: ano || null,
      tipo_veiculo: tipo,
      tipo_carroceria: carroceria || null,
    };
    // O motorista não manda dono na edição — o servidor ignoraria de qualquer
    // forma. No cadastro manda o próprio id, que é o que o POST confere.
    if (!idMotoristaFixo || !editando) corpo.id_motorista = idMotorista;

    setSalvando(true);
    try {
      const salvo = editando
        ? await operacionalApi.atualizarVeiculo(veiculo.id, corpo)
        : await operacionalApi.criarVeiculo(corpo);
      aoFechar();
      aoSalvar(salvo, !editando);
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não consegui salvar o veículo.');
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
          {editando ? 'Editar' : 'Novo'} <span>Veículo</span>
        </>
      }
    >
      {!idMotoristaFixo && (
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
      )}

      {/* `grid-2`, não `grid-cnh`: aquele tem a segunda coluna de 70px, pensada
          para a categoria da CNH ("AB"), e um ano de quatro dígitos não cabia
          nela — medido, "2021" transbordava o campo. */}
      <div className="grid-2">
        <CampoTexto
          id="mv-placa"
          label="Placa *"
          placeholder="ABC1D23"
          maxLength={8}
          value={placa}
          onChange={(e) => setPlaca(e.target.value.toUpperCase())}
        />
        <CampoTexto
          id="mv-ano"
          label="Ano"
          type="number"
          min={1970}
          max={new Date().getFullYear() + 1}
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

      <div className="grid-2">
        <CampoSelect id="mv-tipo" label="Tipo *" value={tipo} onChange={(e) => setTipo(e.target.value)}>
          {TIPOS.map((t) => (
            <option key={t.valor} value={t.valor}>
              {t.rotulo}
            </option>
          ))}
        </CampoSelect>
        <CampoSelect
          id="mv-carroceria"
          label="Carroceria"
          value={carroceria}
          onChange={(e) => setCarroceria(e.target.value)}
        >
          {CARROCERIAS.map((c) => (
            <option key={c.valor} value={c.valor}>
              {c.rotulo}
            </option>
          ))}
        </CampoSelect>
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
          {salvando ? 'Salvando…' : editando ? 'Salvar alterações' : 'Cadastrar'}
        </button>
      </div>
    </Modal>
  );
}
