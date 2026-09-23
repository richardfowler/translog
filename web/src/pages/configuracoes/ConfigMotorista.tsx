import { useCallback, useEffect, useState } from 'react';

import { CampoArea, CampoSelect, CampoTexto } from '@/components/ui/Campo';
import { Tag } from '@/components/ui/Estado';
import { ExcluirVeiculo } from '@/components/veiculos/ExcluirVeiculo';
import { ModalVeiculo } from '@/components/veiculos/ModalVeiculo';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import * as cepApi from '@/services/cep';
import * as motoristasApi from '@/services/motoristas';
import * as operacionalApi from '@/services/operacional';
import type { Veiculo } from '@/types/operacional';
import { mascaraCep, mascaraTelefone } from '@/utils/mascaras';
import { lCarroceria, lVeiculo } from '@/utils/rotulos';
import { validarCampo } from '@/utils/validadores';
import { Bloco2fa, BlocoDispositivos } from './Seguranca';
import { Icone } from '@/components/layout/Icone';

/**
 * Configurações do motorista: os próprios dados.
 *
 * Blocos: segurança da conta, aparelhos lembrados, endereço e contato, CNH,
 * veículos, preferência de pagamento e motorista esporádico.
 *
 * As explicações de pagamento e de "esporádico" são texto de negócio, não
 * decoração: elas respondem as duas perguntas que mais chegavam ao escritório
 * ("quando eu recebo?" e "posso rodar só alguns dias?").
 */

const CATEGORIAS_CNH = ['A', 'B', 'C', 'D', 'E', 'AB', 'AC', 'AD', 'AE'];

const TIPOS_VEICULO = [
  { valor: 'utilitario', rotulo: 'Utilitário' },
  { valor: 'van', rotulo: 'Van' },
  { valor: 'caminhao', rotulo: 'Caminhão' },
  { valor: 'bitruck', rotulo: 'Bitruck' },
  { valor: 'carreta', rotulo: 'Carreta' },
  { valor: 'outros', rotulo: 'Outros' },
];

interface MotoristaComVeiculos {
  veiculos?: Veiculo[];
}

export function ConfigMotorista() {
  const { usuario } = useAuth();
  const toast = useToast();

  const [cep, setCep] = useState('');
  const [cidade, setCidade] = useState('');
  const [telefone, setTelefone] = useState('');
  const [endereco, setEndereco] = useState('');
  const [email, setEmail] = useState('');

  const [cnh, setCnh] = useState('');
  const [categoria, setCategoria] = useState('C');
  const [validadeCnh, setValidadeCnh] = useState('');
  const [validadeTox, setValidadeTox] = useState('');

  const [veiculos, setVeiculos] = useState<Veiculo[]>([]);
  const [placa, setPlaca] = useState('');
  const [modelo, setModelo] = useState('');
  const [ano, setAno] = useState('');
  const [tipoVeiculo, setTipoVeiculo] = useState('utilitario');
  const [editandoVeiculo, setEditandoVeiculo] = useState<Veiculo | null>(null);
  const [excluindoVeiculo, setExcluindoVeiculo] = useState<Veiculo | null>(null);

  const [preferencia, setPreferencia] = useState('quinzenal');

  const [esporadico, setEsporadico] = useState(false);
  const [diasEsp, setDiasEsp] = useState('');
  const [obsEsp, setObsEsp] = useState('');
  const [respostaAdmin, setRespostaAdmin] = useState('');

  const [erro, setErro] = useState('');
  const [ok, setOk] = useState('');
  const [salvando, setSalvando] = useState(false);

  const carregar = useCallback(async () => {
    if (!usuario) return;
    setErro('');
    setOk('');
    try {
      const m = (await motoristasApi.obter(usuario.id)) as typeof usuario &
        Awaited<ReturnType<typeof motoristasApi.obter>> &
        MotoristaComVeiculos;

      setCep(m.cep ? mascaraCep(String(m.cep)) : '');
      setCidade(m.cidade_base ?? '');
      setTelefone(m.telefone ?? '');
      setEndereco(m.endereco ?? '');
      setEmail(m.email ?? '');

      setCnh(m.numero_cnh ?? '');
      setCategoria(m.categoria_cnh ?? 'C');
      setValidadeCnh(m.validade_cnh ? m.validade_cnh.split('T')[0] : '');
      setValidadeTox(m.validade_toxicologico ? m.validade_toxicologico.split('T')[0] : '');

      setPreferencia(m.preferencia_pagamento ?? 'quinzenal');

      setEsporadico(m.tipo_motorista === 'esporadico');
      setDiasEsp(m.dias_esporadico ?? '');
      setObsEsp(m.obs_esporadico ?? '');
      setRespostaAdmin(m.obs_admin_esporadico ?? '');

      setVeiculos(m.veiculos ?? []);
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não consegui carregar os seus dados.');
    }
  }, [usuario]);

  useEffect(() => {
    void carregar();
  }, [carregar]);

  // Depois de editar ou excluir um veículo, recarrega SÓ a lista de veículos.
  // O `carregar()` completo repreencheria o formulário inteiro e apagaria o
  // que a pessoa estivesse digitando nos outros blocos da tela.
  const recarregarVeiculos = useCallback(async () => {
    try {
      setVeiculos(await operacionalApi.listarVeiculos());
    } catch (e) {
      toast('erro', e instanceof Error ? e.message : 'Não consegui atualizar a lista de veículos.');
    }
  }, [toast]);

  async function buscarCep() {
    const digitos = cep.replace(/\D/g, '');
    if (digitos.length !== 8) return;
    try {
      const d = await cepApi.buscar(digitos);
      if (d.endereco) setEndereco(d.endereco);
      if (!cidade.trim() && d.cidade) setCidade(`${d.cidade} - ${d.uf}`);
    } catch {
      /* CEP não encontrado não trava o formulário */
    }
  }

  async function salvar() {
    if (!usuario) return;
    setErro('');
    setOk('');

    // Confere antes de mandar: o motorista descobre o erro no campo, não numa
    // mensagem genérica depois que a tela já rolou.
    for (const [valor, tipo] of [
      [telefone, 'telefone'],
      [email, 'email'],
      [cnh, 'cnh'],
    ] as const) {
      const problema = validarCampo(valor, tipo);
      if (problema) {
        setErro(problema);
        return;
      }
    }

    // CNH pela metade não é gravada: a validade é obrigatória junto do número.
    if (cnh.trim() && !validadeCnh) {
      setErro('Informe também a validade da CNH.');
      return;
    }

    setSalvando(true);
    try {
      await motoristasApi.atualizar(usuario.id, {
        telefone: telefone.trim(),
        email: email.trim() || undefined,
        cidade_base: cidade.trim(),
        cep: cep.trim() || undefined,
        endereco: endereco.trim() || undefined,
        preferencia_pagamento: preferencia,
        tipo_motorista: esporadico ? 'esporadico' : 'regular',
        // Desmarcar "esporádico" limpa os campos no servidor mandando string
        // vazia — é o que o original fazia, e é o que apaga o registro antigo.
        dias_esporadico: esporadico ? diasEsp.trim() || undefined : '',
        obs_esporadico: esporadico ? obsEsp.trim() || undefined : '',
      });

      if (cnh.trim() && validadeCnh) {
        await motoristasApi.salvarDocumentos(usuario.id, {
          numero_cnh: cnh.trim(),
          categoria_cnh: categoria,
          validade_cnh: validadeCnh,
          validade_toxicologico: validadeTox || undefined,
        });
      }

      setOk('Dados atualizados!');
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não consegui salvar.');
    } finally {
      setSalvando(false);
    }
  }

  async function adicionarVeiculo() {
    if (!usuario) return;
    setErro('');
    setOk('');
    if (!placa.trim() || !modelo.trim() || !tipoVeiculo) {
      setErro('Preencha placa, modelo e tipo.');
      return;
    }
    try {
      await operacionalApi.criarVeiculo({
        id_motorista: usuario.id,
        placa: placa.trim().toUpperCase(),
        modelo: modelo.trim(),
        ano: ano || undefined,
        tipo_veiculo: tipoVeiculo,
      });
      setOk('Veículo cadastrado! Pode adicionar outro se tiver mais um.');
      setPlaca('');
      setModelo('');
      setAno('');
      void carregar();
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não consegui cadastrar o veículo.');
    }
  }

  return (
    <section className="sec ativa">
      <h2 className="titulo"><Icone nome="settings" /> Configurações</h2>

      <div className="bloco">
        <div className="bloco-titulo"><Icone nome="lock" /> Segurança da minha conta</div>
        <Bloco2fa />
      </div>

      <div className="bloco">
        <div className="bloco-titulo"><Icone nome="laptop" /> Aparelhos lembrados</div>
        <BlocoDispositivos />
      </div>

      <div className="bloco">
        <div className="bloco-titulo"><Icone nome="map-pin" /> Endereço e Contato</div>

        <CampoTexto
          id="cf-cep"
          label="CEP"
          placeholder="00000-000"
          maxLength={9}
          inputMode="numeric"
          value={cep}
          onChange={(e) => setCep(mascaraCep(e.target.value))}
          onBlur={() => void buscarCep()}
        />

        <div className="grid-2">
          <CampoTexto
            id="cf-cidade"
            label="Cidade base"
            value={cidade}
            onChange={(e) => setCidade(e.target.value)}
          />
          <CampoTexto
            id="cf-tel"
            label="Telefone"
            type="tel"
            maxLength={15}
            value={telefone}
            onChange={(e) => setTelefone(mascaraTelefone(e.target.value))}
            erro={validarCampo(telefone, 'telefone')}
          />
        </div>

        <CampoTexto
          id="cf-endereco"
          label="Endereço completo"
          placeholder="Rua, número, bairro"
          value={endereco}
          onChange={(e) => setEndereco(e.target.value)}
        />

        <CampoTexto
          id="cf-email"
          label="E-mail"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          erro={validarCampo(email, 'email')}
        />
      </div>

      <div className="bloco">
        <div className="bloco-titulo"><Icone nome="id-card" /> CNH</div>
        <div className="grid-2">
          <CampoTexto
            id="cf-cnh"
            label="Número da CNH"
            maxLength={11}
            inputMode="numeric"
            autoComplete="off"
            value={cnh}
            onChange={(e) => setCnh(e.target.value.replace(/\D/g, ''))}
            erro={validarCampo(cnh, 'cnh')}
          />
          <CampoSelect
            id="cf-cnh-cat"
            label="Categoria"
            value={categoria}
            onChange={(e) => setCategoria(e.target.value)}
          >
            {CATEGORIAS_CNH.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </CampoSelect>
        </div>
        <div className="grid-2">
          <CampoTexto
            id="cf-cnh-val"
            label="Validade da CNH"
            type="date"
            value={validadeCnh}
            onChange={(e) => setValidadeCnh(e.target.value)}
          />
          <CampoTexto
            id="cf-tox"
            label="Validade do toxicológico"
            type="date"
            value={validadeTox}
            onChange={(e) => setValidadeTox(e.target.value)}
          />
        </div>
      </div>

      <div className="bloco">
        <div className="bloco-titulo"><Icone nome="truck" /> Veículos</div>

        {veiculos.length === 0 ? (
          <p className="texto-secundario margem-baixo-menor">Nenhum veículo cadastrado ainda.</p>
        ) : (
          veiculos.map((v) => (
            <div className="card card-espacado" key={v.id}>
              <div className="card-h">
                <div className="card-nome">
                  <Icone nome="truck" tamanho={13} /> {v.placa} – {v.modelo}
                </div>
              </div>
              <div className="card-meta">
                <Tag>{lVeiculo(v.tipo_veiculo)}</Tag>
                {v.tipo_carroceria ? <Tag>{lCarroceria(v.tipo_carroceria)}</Tag> : null}
                {v.ano ? <Tag>{v.ano}</Tag> : null}
              </div>
              <div className="card-acoes">
                <button type="button" className="btn ghost sm" onClick={() => setEditandoVeiculo(v)}>
                  <Icone nome="pencil" tamanho={15} /> Editar
                </button>
                <button
                  type="button"
                  className="btn ghost sm btn-excluir"
                  onClick={() => setExcluindoVeiculo(v)}
                  aria-label={`Excluir o veículo ${v.placa}`}
                >
                  <Icone nome="trash-2" tamanho={15} /> Excluir
                </button>
              </div>
            </div>
          ))
        )}

        <div className="grid-2">
          <CampoTexto
            id="cf-placa"
            label="Placa"
            className="campo-maiusculas"
            value={placa}
            onChange={(e) => setPlaca(e.target.value.toUpperCase())}
          />
          <CampoTexto
            id="cf-modelo"
            label="Modelo"
            value={modelo}
            onChange={(e) => setModelo(e.target.value)}
          />
        </div>

        <div className="grid-3">
          <CampoTexto
            id="cf-ano"
            label="Ano"
            type="number"
            min={1980}
            max={2030}
            value={ano}
            onChange={(e) => setAno(e.target.value)}
          />
          <CampoSelect
            id="cf-tipo-veiculo"
            className="ocupa-duas-colunas"
            label="Tipo"
            value={tipoVeiculo}
            onChange={(e) => setTipoVeiculo(e.target.value)}
          >
            {TIPOS_VEICULO.map((t) => (
              <option key={t.valor} value={t.valor}>
                {t.rotulo}
              </option>
            ))}
          </CampoSelect>
        </div>

        <button type="button" className="btn ghost sm" onClick={() => void adicionarVeiculo()}>
          + Adicionar veículo
        </button>

        {/* O motorista edita e exclui só os próprios veículos: o formulário
            trava o dono nele, e o servidor confere de novo em cada chamada. */}
        {usuario && (
          <ModalVeiculo
            aberto={editandoVeiculo !== null}
            veiculo={editandoVeiculo}
            idMotoristaFixo={usuario.id}
            tipoPadrao="utilitario"
            aoFechar={() => setEditandoVeiculo(null)}
            aoSalvar={() => {
              toast('ok', 'Veículo atualizado!');
              void recarregarVeiculos();
            }}
          />
        )}
        <ExcluirVeiculo
          veiculo={excluindoVeiculo}
          aoFechar={() => setExcluindoVeiculo(null)}
          aoExcluir={() => void recarregarVeiculos()}
        />
      </div>

      <div className="bloco">
        <div className="bloco-titulo"><Icone nome="credit-card" /> Preferência de Pagamento</div>
        <CampoSelect
          id="cf-pref-pgto"
          label="Como você prefere receber?"
          value={preferencia}
          onChange={(e) => setPreferencia(e.target.value)}
        >
          <option value="quinzenal">Quinzenal</option>
          <option value="semanal">Semanal (adiantamento)</option>
        </CampoSelect>

        <div className="explicacao-pagamento">
          {preferencia === 'semanal' ? (
            <>
              <strong>Semanal:</strong> você recebe até <strong>80%</strong> do valor da semana
              trabalhada, sempre numa <strong>quinta ou sexta-feira</strong>. Só precisa solicitar
              uma vez — depois disso, o adiantamento cai automaticamente toda semana. Os{' '}
              <strong>20%</strong> restantes ficam para o fechamento quinzenal (dia 5 ou 20).
            </>
          ) : (
            <>
              <strong>Quinzenal:</strong> você recebe o valor total nos dias <strong>5 ou 20</strong>{' '}
              do mês seguinte, conforme o período das rotas. Como o ciclo começa a contar a partir do
              seu primeiro fechamento, o <strong>primeiro pagamento pode demorar até 30 dias</strong>.
            </>
          )}
        </div>
      </div>

      <div className="bloco">
        <div className="bloco-titulo"><Icone nome="calendar-days" /> Motorista Esporádico</div>
        <p className="texto-modal-nota">
          Se você não roda todos os dias da escala fixa, ative essa opção e informe os dias que
          pretende rodar.
        </p>

        <label className="login-lembrar margem-baixo">
          <input
            id="cf-esporadico"
            type="checkbox"
            checked={esporadico}
            onChange={(e) => setEsporadico(e.target.checked)}
          />
          <span className="negrito-13">Sou motorista esporádico</span>
        </label>

        {esporadico && (
          <>
            <CampoTexto
              id="cf-dias-esp"
              label="Dias que pretende rodar"
              placeholder="Ex: sábados e domingos, ou 05/09, 12/09…"
              value={diasEsp}
              onChange={(e) => setDiasEsp(e.target.value)}
            />
            <CampoArea
              id="cf-obs-esp"
              label="Observação (opcional)"
              rows={2}
              placeholder="Algum detalhe a mais…"
              value={obsEsp}
              onChange={(e) => setObsEsp(e.target.value)}
            />
          </>
        )}

        {respostaAdmin && (
          <div className="alerta ok margem-topo">
            <strong>Resposta do administrador:</strong> {respostaAdmin}
          </div>
        )}
      </div>

      {erro && <div className="alerta erro">{erro}</div>}
      {ok && <div className="alerta ok">{ok}</div>}

      <button
        type="button"
        className="btn primario"
        onClick={() => void salvar()}
        disabled={salvando}
      >
        {salvando ? 'Salvando…' : <><Icone nome="save" tamanho={15} /> Salvar alterações</>}
      </button>
    </section>
  );
}
