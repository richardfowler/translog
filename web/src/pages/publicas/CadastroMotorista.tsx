import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';

import { CampoSelect, CampoTexto } from '@/components/ui/Campo';
import { CampoSenha } from '@/components/ui/CampoSenha';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { useDebounce } from '@/hooks/useDebounce';
import * as authApi from '@/services/auth';
import * as cepApi from '@/services/cep';
import * as indicacoesApi from '@/services/indicacoes';
import { Alerta, Cabecalho, Moldura } from '@/pages/Login';
import { mascaraCep, mascaraCpf, mascaraTelefone } from '@/utils/mascaras';
import { validarCampo } from '@/utils/validadores';
import { Icone } from '@/components/layout/Icone';

/**
 * Cadastro do motorista pelo link.
 *
 * Antes o escritório digitava a ficha inteira de cada motorista. Agora manda um
 * link e quem preenche é o dono dos dados — que é quem tem o CPF, o telefone e
 * a CNH na mão.
 *
 * A URL é a mesma do original: `/cadastro-motorista?token=…`, e o
 * `?indicacao=CODIGO` do link de indicação já chega preenchido e conferido.
 */

const CATEGORIAS_CNH = ['C', 'D', 'E', 'B', 'A', 'AB', 'AC', 'AD', 'AE'];

export function CadastroMotorista() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { entrar } = useAuth();
  const toast = useToast();

  const token = params.get('token') ?? '';

  const [subtitulo, setSubtitulo] = useState('Preencha seus dados para começar');
  const [linkValido, setLinkValido] = useState(true);

  const [nome, setNome] = useState('');
  const [cpf, setCpf] = useState('');
  const [telefone, setTelefone] = useState('');
  const [cidade, setCidade] = useState('');
  const [email, setEmail] = useState('');
  const [cep, setCep] = useState('');
  const [endereco, setEndereco] = useState('');
  const [cnh, setCnh] = useState('');
  const [cnhCategoria, setCnhCategoria] = useState('C');
  const [cnhValidade, setCnhValidade] = useState('');
  const [senha, setSenha] = useState('');

  // O link de indicação traz o código na URL: já preenche e confere, para o
  // indicado não precisar copiar nada à mão.
  const [codigo, setCodigo] = useState((params.get('indicacao') ?? '').toUpperCase());
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [dicaCep, setDicaCep] = useState('');

  useEffect(() => {
    if (!token) {
      setLinkValido(false);
      setSubtitulo('Link inválido ou expirado.');
      setErro('Esse link não vale mais. Peça um novo para o escritório.');
      return;
    }
    let vivo = true;
    authApi
      .conviteMotorista(token)
      .then((c) => {
        if (!vivo) return;
        const operacao = typeof c.operacao_nome === 'string' ? c.operacao_nome : '';
        setSubtitulo(operacao ? `Cadastro para a operação ${operacao}` : 'Preencha seus dados para começar');
      })
      .catch(() => {
        if (!vivo) return;
        setLinkValido(false);
        setSubtitulo('Link inválido ou expirado.');
        setErro('Esse link não vale mais. Peça um novo para o escritório.');
      });
    return () => {
      vivo = false;
    };
  }, [token]);

  /** O CEP preenche o endereço, e a cidade só quando ainda está em branco. */
  async function buscarCep() {
    const digitos = cep.replace(/\D/g, '');
    if (digitos.length !== 8) return;
    setDicaCep('Buscando endereço…');
    try {
      const d = await cepApi.buscar(digitos);
      setDicaCep('');
      if (d.endereco) setEndereco(d.endereco);
      if (!cidade && d.cidade) setCidade(`${d.cidade} - ${d.uf}`);
    } catch {
      setDicaCep('CEP não encontrado.');
    }
  }

  async function enviar() {
    setErro('');

    const corpo = {
      token,
      nome: nome.trim(),
      cpf,
      telefone,
      cidade_base: cidade.trim(),
      email: email.trim() || undefined,
      cep: cep.trim() || undefined,
      endereco: endereco.trim() || undefined,
      cnh: cnh.trim() || undefined,
      cnh_categoria: cnhCategoria,
      cnh_validade: cnhValidade || undefined,
      senha,
      codigo_indicacao: codigo.trim().toUpperCase() || undefined,
    };

    const faltando = [
      [!corpo.nome, 'seu nome'],
      [!corpo.cpf, 'o CPF'],
      [!corpo.telefone, 'o telefone'],
      [!corpo.cidade_base, 'a cidade'],
      [!corpo.senha, 'a senha'],
    ]
      .filter(([f]) => f)
      .map(([, t]) => t);
    if (faltando.length) {
      setErro('Falta preencher: ' + faltando.join(', ') + '.');
      return;
    }

    setEnviando(true);
    try {
      const r = await authApi.registrarMotorista(corpo);
      if (!('token' in r) || !r.token) throw new Error('Não consegui concluir o cadastro.');
      entrar(r);
      toast('ok', `Cadastro concluído, ${r.usuario.nome.split(' ')[0]}!`);
      navigate('/', { replace: true });
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não consegui concluir o cadastro.');
      setEnviando(false);
    }
  }

  return (
    <Moldura>
      <Cabecalho titulo="Cadastro de Motorista" subtitulo={subtitulo} />

      <CampoTexto
        id="cm-nome"
        label="Nome completo *"
        placeholder="Como está no documento"
        value={nome}
        onChange={(e) => setNome(e.target.value)}
        erro={validarCampo(nome, 'nome')}
      />

      <div className="grid-2">
        <CampoTexto
          id="cm-cpf"
          label="CPF *"
          placeholder="000.000.000-00"
          maxLength={14}
          inputMode="numeric"
          value={cpf}
          onChange={(e) => setCpf(mascaraCpf(e.target.value))}
          erro={validarCampo(cpf, 'cpf')}
        />
        <CampoTexto
          id="cm-tel"
          label="Telefone (WhatsApp) *"
          type="tel"
          placeholder="(00) 00000-0000"
          maxLength={15}
          value={telefone}
          onChange={(e) => setTelefone(mascaraTelefone(e.target.value))}
          erro={validarCampo(telefone, 'telefone')}
        />
      </div>

      <div className="grid-2">
        <CampoTexto
          id="cm-cidade"
          label="Cidade onde você mora *"
          placeholder="Ex: Ribeirão Preto"
          value={cidade}
          onChange={(e) => setCidade(e.target.value)}
        />
        <CampoTexto
          id="cm-email"
          label="E-mail"
          type="email"
          placeholder="Opcional"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          erro={validarCampo(email, 'email')}
        />
      </div>

      <CodigoIndicacao codigo={codigo} aoMudar={setCodigo} />

      <div className="grid-2">
        <CampoTexto
          id="cm-cep"
          label="CEP"
          placeholder="00000-000"
          maxLength={9}
          inputMode="numeric"
          value={cep}
          onChange={(e) => {
            setCep(mascaraCep(e.target.value));
            setDicaCep('');
          }}
          onBlur={() => void buscarCep()}
          dica={dicaCep}
          erro={dicaCep === 'CEP não encontrado.' ? dicaCep : validarCampo(cep, 'cep')}
        />
        <CampoTexto
          id="cm-endereco"
          label="Endereço"
          placeholder="Preenchido pelo CEP"
          value={endereco}
          onChange={(e) => setEndereco(e.target.value)}
        />
      </div>

      <div className="sub-titulo margem-topo-pequena">
        <Icone nome="id-card" /> CNH <span className="sub-titulo-nota">— pode deixar em branco e completar depois</span>
      </div>

      <div className="grid-2">
        <CampoTexto
          id="cm-cnh"
          label="Número da CNH"
          maxLength={11}
          inputMode="numeric"
          autoComplete="off"
          value={cnh}
          onChange={(e) => setCnh(e.target.value.replace(/\D/g, ''))}
          erro={validarCampo(cnh, 'cnh')}
        />
        <CampoSelect
          id="cm-cnh-cat"
          label="Categoria"
          value={cnhCategoria}
          onChange={(e) => setCnhCategoria(e.target.value)}
        >
          {CATEGORIAS_CNH.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </CampoSelect>
      </div>

      <CampoTexto
        id="cm-cnh-val"
        label="Validade da CNH"
        type="date"
        value={cnhValidade}
        onChange={(e) => setCnhValidade(e.target.value)}
      />

      <div className="campo">
        <label htmlFor="cm-senha">Crie uma senha * (mín. 8 caracteres)</label>
        <CampoSenha
          id="cm-senha"
          placeholder="Você vai usar o CPF e esta senha para entrar"
          value={senha}
          onChange={(e) => setSenha(e.target.value)}
        />
      </div>

      <div className="alerta texto-menor">
        Depois de enviar, seu cadastro fica <strong>aguardando aprovação</strong> do escritório.
        Você já entra no sistema e pode acompanhar tudo por lá.
      </div>

      <Alerta tipo="erro">{erro}</Alerta>

      <button
        type="button"
        id="cm-btn"
        className="btn primario bloco"
        disabled={!linkValido || enviando}
        onClick={() => void enviar()}
      >
        {enviando ? 'Enviando…' : 'Concluir meu cadastro'}
      </button>
    </Moldura>
  );
}

/**
 * Confere o código enquanto a pessoa digita e mostra o primeiro nome de quem
 * indicou. É o que evita a indicação perdida por um dígito errado — descobrir
 * isso depois de aprovado significa discussão sem prova.
 */
function CodigoIndicacao({
  codigo,
  aoMudar,
}: {
  codigo: string;
  aoMudar: (valor: string) => void;
}) {
  const atrasado = useDebounce(codigo, 450);
  const [dica, setDica] = useState<{ texto: string; ok: boolean } | null>(null);

  useEffect(() => {
    if (!atrasado) {
      setDica(null);
      return;
    }
    if (atrasado.length < 5) {
      setDica({ texto: 'Continue digitando…', ok: true });
      return;
    }
    let vivo = true;
    indicacoesApi
      .validarCodigo(atrasado)
      .then((r) => {
        if (!vivo) return;
        setDica(
          r.valido
            ? { texto: `Indicado por ${r.indicador}`, ok: true }
            : { texto: 'Não encontrei esse código. Confira com quem te indicou.', ok: false }
        );
      })
      .catch(() => vivo && setDica(null));
    return () => {
      vivo = false;
    };
  }, [atrasado]);

  return (
    <CampoTexto
      id="cm-indicacao"
      className="campo-maiusculo"
      label="Código de indicação"
      maxLength={16}
      placeholder="Se algum motorista te indicou, digite o código dele"
      value={codigo}
      onChange={(e) => aoMudar(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
      dica={dica && dica.ok ? dica.texto : undefined}
      erro={dica && !dica.ok ? dica.texto : null}
    />
  );
}
