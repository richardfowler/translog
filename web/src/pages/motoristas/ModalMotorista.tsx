import { useEffect, useState } from 'react';

import { CampoSelect, CampoTexto } from '@/components/ui/Campo';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/contexts/ToastContext';
import { useCampoMascarado } from '@/hooks/useCampoMascarado';
import * as cepApi from '@/services/cep';
import * as motoristasApi from '@/services/motoristas';
import * as operacoesApi from '@/services/operacoes';
import type { HubFirst, Operacao } from '@/services/operacoes';
import type { Motorista } from '@/types/motorista';
import { mascaraCep, mascaraCpf, mascaraTelefone } from '@/utils/mascaras';
import { fCpf } from '@/utils/rotulos';
import { VALIDADORES, validarCampo } from '@/utils/validadores';
import { Icone } from '@/components/layout/Icone';

/**
 * Cadastro e edição de motorista — o modal `m-mot` do HTML antigo.
 *
 * Regras do original preservadas, uma a uma:
 *
 * - CPF só é enviado na criação; na edição o campo fica desabilitado.
 * - Telefone e CNH usam useCampoMascarado: se vieram mascarados e ninguém
 *   digitou, não entram no corpo e o valor guardado fica intacto.
 * - O campo de Hub só aparece quando a operação escolhida é do tipo First, e
 *   `id_hub_first` vai como null nas demais — mandar hub num motorista do Last
 *   só sujaria o cadastro.
 * - Os documentos (CNH) vão numa segunda chamada, e o erro dela NÃO é engolido:
 *   o app.js antigo tinha um `.catch(() => {})` aqui que fazia a tela dizer
 *   "Motorista atualizado!" enquanto a CNH silenciosamente não era salva.
 * - CNH sem validade também avisa, em vez de gravar pela metade.
 * - A senha, quando informada, vai numa terceira chamada, e falha nela também
 *   vira aviso em vez de sumir.
 */

const CATEGORIAS_CNH = ['A', 'B', 'C', 'D', 'E', 'AB', 'AC', 'AD', 'AE'];

const STATUS = [
  { valor: 'pendente', rotulo: 'Pendente' },
  { valor: 'aprovado', rotulo: 'Aprovado' },
  { valor: 'suspenso', rotulo: 'Suspenso' },
  { valor: 'inativo', rotulo: 'Inativo' },
];

interface ModalMotoristaProps {
  aberto: boolean;
  /** null = cadastro novo; id = edição. */
  id: string | null;
  aoFechar: () => void;
  aoSalvar: () => void;
}

export function ModalMotorista({ aberto, id, aoFechar, aoSalvar }: ModalMotoristaProps) {
  const toast = useToast();

  const [carregando, setCarregando] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState('');

  const [operacoes, setOperacoes] = useState<Operacao[]>([]);
  const [hubs, setHubs] = useState<HubFirst[]>([]);

  const [nome, setNome] = useState('');
  const [cpf, setCpf] = useState('');
  const [cidade, setCidade] = useState('');
  const [email, setEmail] = useState('');
  const [cep, setCep] = useState('');
  const [endereco, setEndereco] = useState('');
  const [status, setStatus] = useState('pendente');
  const [idOperacao, setIdOperacao] = useState('');
  const [idHub, setIdHub] = useState('');
  const [categoria, setCategoria] = useState('C');
  const [validadeCnh, setValidadeCnh] = useState('');
  const [validadeTox, setValidadeTox] = useState('');
  const [senha, setSenha] = useState('');

  // Bloco do motorista esporádico: só aparece quando o cadastro é desse tipo.
  const [esporadico, setEsporadico] = useState<{
    dias: string;
    obsMotorista: string;
  } | null>(null);
  const [respostaEsporadico, setRespostaEsporadico] = useState('');

  const telefone = useCampoMascarado(null, 'Deixe em branco para manter o telefone atual', '(00) 00000-0000');
  const cnh = useCampoMascarado(null, 'Deixe em branco para manter a CNH atual');

  /** Só admin e o próprio dono veem CPF/telefone/CNH inteiros. */
  const [fichaCompleta, setFichaCompleta] = useState(true);

  const operacaoEscolhida = operacoes.find((o) => o.id === idOperacao);
  const ehFirst = operacaoEscolhida?.tipo === 'first';

  // Operações e hubs são carregados uma vez e reaproveitados, como no original.
  useEffect(() => {
    if (!aberto) return;
    let vivo = true;
    operacoesApi
      .listar()
      .then((ops) => vivo && setOperacoes(ops))
      .catch(() => {});
    return () => {
      vivo = false;
    };
  }, [aberto]);

  useEffect(() => {
    if (!aberto || !ehFirst || hubs.length) return;
    let vivo = true;
    operacoesApi
      .hubsFirst()
      .then((hs) => vivo && setHubs(hs))
      .catch(() => {});
    return () => {
      vivo = false;
    };
  }, [aberto, ehFirst, hubs.length]);

  // Carrega a ficha ao abrir em modo edição; limpa tudo no modo cadastro.
  useEffect(() => {
    if (!aberto) return;
    setErro('');
    setSenha('');

    if (!id) {
      setNome(''); setCpf(''); setCidade(''); setEmail(''); setCep(''); setEndereco('');
      setStatus('pendente'); setIdOperacao(''); setIdHub('');
      setCategoria('C'); setValidadeCnh(''); setValidadeTox('');
      setEsporadico(null); setRespostaEsporadico('');
      setFichaCompleta(true);
      telefone.recarregar(null);
      cnh.recarregar(null);
      return;
    }

    let vivo = true;
    setCarregando(true);
    motoristasApi
      .obter(id)
      .then((d: Motorista) => {
        if (!vivo) return;
        setNome(d.nome ?? '');
        setCpf(fCpf(d.cpf));
        setCidade(d.cidade_base ?? '');
        setEmail(d.email ?? '');
        setCep(d.cep ? mascaraCep(String(d.cep)) : '');
        setEndereco(d.endereco ?? '');
        setStatus(d.status ?? 'pendente');
        setIdOperacao(d.id_operacao ?? '');
        setIdHub(d.id_hub_first ?? '');
        setCategoria(d.categoria_cnh ?? 'C');
        setValidadeCnh(d.validade_cnh ? d.validade_cnh.split('T')[0] : '');
        setValidadeTox(d.validade_toxicologico ? d.validade_toxicologico.split('T')[0] : '');
        setFichaCompleta(d._completo !== false);
        telefone.recarregar(d.telefone);
        cnh.recarregar(d.numero_cnh);

        if (d.tipo_motorista === 'esporadico') {
          setEsporadico({ dias: d.dias_esporadico || '—', obsMotorista: d.obs_esporadico || '' });
          setRespostaEsporadico(d.obs_admin_esporadico || '');
        } else {
          setEsporadico(null);
        }
      })
      .catch((e: unknown) => {
        if (vivo) toast('erro', e instanceof Error ? e.message : 'Não consegui abrir a ficha.');
      })
      .finally(() => {
        if (vivo) setCarregando(false);
      });

    return () => {
      vivo = false;
    };
    // `telefone` e `cnh` são estáveis por identidade de hook; incluí-los aqui
    // recarregaria a ficha a cada tecla digitada nos campos.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [aberto, id, toast]);

  /** Preenche endereço a partir do CEP — o `autofillCepMotorista()` do app.js. */
  const [dicaCep, setDicaCep] = useState<string | null>(null);

  async function buscarCep() {
    const digitos = cep.replace(/\D/g, '');
    if (digitos.length !== 8) return;

    setDicaCep('Buscando endereço…');
    try {
      const d = await cepApi.buscar(digitos);
      setDicaCep(null);
      if (d.endereco) setEndereco(d.endereco);
      // A cidade só é preenchida quando ainda está vazia: no cadastro manual a
      // "cidade base" é onde o motorista MORA, e nem sempre é a do CEP digitado.
      // O formato "Cidade - UF" é o mesmo que o original gravava.
      if (!cidade.trim() && d.cidade) setCidade(`${d.cidade} - ${d.uf}`);
    } catch {
      setDicaCep('CEP não encontrado.');
    }
  }

  async function salvar() {
    setErro('');

    // Confere no navegador antes de mandar: erro apontado no campo é bem melhor
    // que uma mensagem genérica depois do envio. O servidor revalida tudo.
    const checagens: Array<[string, keyof typeof VALIDADORES]> = [
      [nome, 'nome'],
      [telefone.valor, 'telefone'],
      [email, 'email'],
      [cep, 'cep'],
      [cnh.valor, 'cnh'],
    ];
    if (!id) checagens.push([cpf, 'cpf']);

    for (const [valor, tipo] of checagens) {
      const problema = validarCampo(valor, tipo);
      if (problema) {
        setErro(problema);
        return;
      }
    }

    if (senha && senha.length < 8) {
      setErro('Senha mínimo 8 caracteres.');
      return;
    }

    const corpo: Record<string, unknown> = {
      nome: nome.trim(),
      ...telefone.paraEnvio('telefone'),
      email: email.trim() || undefined,
      cidade_base: cidade.trim(),
      cep: cep.replace(/\D/g, '') || undefined,
      endereco: endereco.trim() || undefined,
      id_operacao: idOperacao || null,
      // Hub só vai junto quando a operação é First.
      id_hub_first: ehFirst ? idHub || null : null,
    };
    if (id) corpo.status = status;
    else corpo.cpf = cpf.trim();
    if (esporadico) corpo.obs_admin_esporadico = respostaEsporadico.trim() || undefined;

    setSalvando(true);
    try {
      const salvo = id
        ? await motoristasApi.atualizar(id, corpo)
        : await motoristasApi.criar(corpo);
      const motId = salvo.id || id;
      if (!motId) throw new Error('O servidor não devolveu o id do motorista.');

      // Documentos: só grava se a CNH foi de fato digitada.
      let aviso = '';
      const numeroCnh = cnh.valor.trim();
      if (numeroCnh && validadeCnh) {
        try {
          await motoristasApi.salvarDocumentos(motId, {
            numero_cnh: numeroCnh,
            categoria_cnh: categoria,
            validade_cnh: validadeCnh,
            validade_toxicologico: validadeTox || undefined,
          });
        } catch (e) {
          aviso = `Cadastro salvo, mas a CNH não: ${e instanceof Error ? e.message : e}`;
        }
      } else if (numeroCnh && !validadeCnh) {
        aviso = 'Cadastro salvo, mas a CNH não: informe também a validade.';
      }

      if (senha) {
        try {
          await motoristasApi.trocarSenha(motId, { senha });
        } catch (e) {
          aviso = `${aviso ? `${aviso} ` : ''}A senha não foi alterada: ${
            e instanceof Error ? e.message : e
          }`;
        }
      }

      aoFechar();
      if (aviso) toast('aviso', aviso);
      else toast('ok', id ? 'Motorista atualizado!' : 'Motorista cadastrado!');
      aoSalvar();
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não consegui salvar.');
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
          {id ? 'Editar' : 'Novo'} <span>Motorista</span>
        </>
      }
    >
      {carregando ? (
        <div className="loading">
          <div className="loading-spin" />
          Carregando…
        </div>
      ) : (
        <>
          <CampoTexto
            id="mm-nome"
            label="Nome *"
            value={nome}
            onChange={(e) => setNome(e.target.value)}
            erro={validarCampo(nome, 'nome')}
          />

          <CampoTexto
            id="mm-cpf"
            label="CPF *"
            placeholder="000.000.000-00"
            maxLength={14}
            inputMode="numeric"
            value={cpf}
            disabled={!!id}
            title={id && !fichaCompleta ? 'Você não tem permissão para ver o CPF completo.' : ''}
            onChange={(e) => setCpf(mascaraCpf(e.target.value))}
            erro={id ? null : validarCampo(cpf, 'cpf')}
          />

          <div className="grid-2">
            <CampoTexto
              id="mm-tel"
              label="Telefone *"
              type="tel"
              placeholder={telefone.placeholder}
              title={telefone.mascarado ? 'Deixe em branco para manter o telefone atual' : ''}
              maxLength={15}
              value={telefone.valor}
              onChange={(e) => telefone.definir(mascaraTelefone(e.target.value))}
              erro={validarCampo(telefone.valor, 'telefone')}
            />
            <CampoTexto
              id="mm-cidade"
              label="Cidade Base *"
              value={cidade}
              onChange={(e) => setCidade(e.target.value)}
            />
          </div>

          <CampoTexto
            id="mm-email"
            label="E-mail"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            erro={validarCampo(email, 'email')}
          />

          <div className="grid-2">
            <CampoTexto
              id="mm-cep"
              label="CEP"
              placeholder="00000-000"
              maxLength={9}
              inputMode="numeric"
              value={cep}
              onChange={(e) => setCep(mascaraCep(e.target.value))}
              onBlur={() => void buscarCep()}
              erro={validarCampo(cep, 'cep') ?? (dicaCep === 'CEP não encontrado.' ? dicaCep : null)}
              dica={dicaCep === 'Buscando endereço…' ? dicaCep : undefined}
            />
            <CampoTexto
              id="mm-endereco"
              label="Endereço"
              placeholder="Preenchido pelo CEP"
              value={endereco}
              onChange={(e) => setEndereco(e.target.value)}
            />
          </div>

          {ehFirst && (
            <CampoSelect
              id="mm-hub"
              label="Hub do First *"
              value={idHub}
              onChange={(e) => setIdHub(e.target.value)}
              dica="É o hub que define de qual tabela de frete sai o pagamento deste motorista."
            >
              <option value="">— Selecione o hub —</option>
              {hubs.map((h) => (
                <option key={h.id} value={h.id}>
                  {h.cod_hub} · {h.cidade_hub}/{h.uf}
                </option>
              ))}
            </CampoSelect>
          )}

          {id && (
            <CampoSelect
              id="mm-status"
              label="Status"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
            >
              {STATUS.map((s) => (
                <option key={s.valor} value={s.valor}>
                  {s.rotulo}
                </option>
              ))}
            </CampoSelect>
          )}

          <CampoSelect
            id="mm-operacao"
            label="Operação"
            value={idOperacao}
            onChange={(e) => setIdOperacao(e.target.value)}
          >
            <option value="">— Selecione —</option>
            {operacoes.map((o) => (
              <option key={o.id} value={o.id}>
                {o.nome}
              </option>
            ))}
          </CampoSelect>

          <hr className="sep" />
          <div className="sub-titulo"><Icone nome="file-text" /> Documentação</div>

          <div className="grid-cnh">
            <CampoTexto
              id="mm-cnh"
              label="Número CNH"
              maxLength={11}
              inputMode="numeric"
              autoComplete="off"
              placeholder={cnh.placeholder}
              title={cnh.mascarado ? 'Deixe em branco para manter a CNH atual' : ''}
              value={cnh.valor}
              /* Só dígitos: a CNH tem 11 números. Filtrar aqui também apaga o que o
                 navegador tentar colar no campo (o usuário salvo, por exemplo). */
              onChange={(e) => cnh.definir(e.target.value.replace(/\D/g, ''))}
              erro={validarCampo(cnh.valor, 'cnh')}
            />
            <CampoSelect
              id="mm-cat"
              label="Cat."
              value={categoria}
              onChange={(e) => setCategoria(e.target.value)}
            >
              {CATEGORIAS_CNH.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </CampoSelect>
          </div>

          <div className="grid-2">
            <CampoTexto
              id="mm-cnh-val"
              label="Validade CNH"
              type="date"
              value={validadeCnh}
              onChange={(e) => setValidadeCnh(e.target.value)}
            />
            <CampoTexto
              id="mm-tox"
              label="Validade Toxicológico"
              type="date"
              value={validadeTox}
              onChange={(e) => setValidadeTox(e.target.value)}
            />
          </div>

          {esporadico && (
            <>
              <hr className="sep" />
              <div className="sub-titulo"><Icone nome="calendar-days" /> Motorista Esporádico</div>
              <div className="bloco-esporadico">
                <div className="esporadico-dias">
                  <strong>Dias informados:</strong> {esporadico.dias}
                </div>
                {esporadico.obsMotorista && (
                  <div className="esporadico-obs">
                    Observação do motorista: {esporadico.obsMotorista}
                  </div>
                )}
                <CampoTexto
                  id="mm-esp-resposta"
                  className="campo-sem-margem"
                  label="Sua resposta para o motorista"
                  placeholder="Ex: Combinado, pode rodar nesses dias"
                  value={respostaEsporadico}
                  onChange={(e) => setRespostaEsporadico(e.target.value)}
                />
              </div>
            </>
          )}

          <div className="sub-titulo"><Icone nome="key-round" /> Senha de acesso (opcional)</div>
          <CampoTexto
            id="mm-senha"
            label="Senha"
            type="password"
            // Senha NOVA para o motorista. Sem isto o Chrome oferecia a senha
            // salva de quem está logado e ainda enfiava o usuário salvo no
            // campo de texto anterior — a CNH.
            autoComplete="new-password"
            placeholder="Mínimo 8 caracteres"
            value={senha}
            onChange={(e) => setSenha(e.target.value)}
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
              {salvando ? 'Salvando…' : 'Salvar'}
            </button>
          </div>
        </>
      )}
    </Modal>
  );
}
