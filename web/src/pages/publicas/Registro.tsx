import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';

import { CampoSelect, CampoTexto } from '@/components/ui/Campo';
import { CampoSenha } from '@/components/ui/CampoSenha';
import { useAuth } from '@/contexts/AuthContext';
import * as authApi from '@/services/auth';
import { Alerta, Cabecalho, Moldura } from '@/pages/Login';

/**
 * Criar conta pelo convite — o link que o escritório manda para quem vai
 * trabalhar por dentro do sistema.
 *
 * A URL é a mesma do original: `/?token=…`. No app.js o mesmo parâmetro servia
 * às duas telas e quem decidia era o caminho (`/cadastro-motorista` ou
 * qualquer outro); aqui cada uma tem a sua rota, e o caminho continua sendo o
 * que separa as duas.
 *
 * O campo de setor só aparece para colaborador, como no original: operador e
 * admin não têm setor.
 */

const SETORES = [
  { valor: 'operacao', rotulo: 'Operação' },
  { valor: 'captacao', rotulo: 'Captação' },
  { valor: 'financeiro', rotulo: 'Financeiro' },
];

export function Registro() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { entrar } = useAuth();

  const token = params.get('token') ?? '';

  const [subtitulo, setSubtitulo] = useState('Você foi convidado');
  const [pedeSetor, setPedeSetor] = useState(false);
  const [nome, setNome] = useState('');
  const [setor, setSetor] = useState('operacao');
  const [senha, setSenha] = useState('');
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    if (!token) {
      setSubtitulo('Convite inválido ou expirado.');
      return;
    }
    let vivo = true;
    authApi
      .convite(token)
      .then((c) => {
        if (!vivo) return;
        setSubtitulo(`Convite para: ${c.email}`);
        if (c.perfil === 'colaborador') {
          setPedeSetor(true);
          if (c.setor) setSetor(c.setor);
        }
      })
      .catch(() => vivo && setSubtitulo('Convite inválido ou expirado.'));
    return () => {
      vivo = false;
    };
  }, [token]);

  async function criar() {
    setErro('');
    setEnviando(true);
    try {
      const r = await authApi.registrar({
        token,
        nome: nome.trim(),
        senha,
        ...(pedeSetor ? { setor } : {}),
      });
      if (!('token' in r) || !r.token) throw new Error('Não consegui criar a conta.');
      entrar(r);
      navigate('/', { replace: true });
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não consegui criar a conta.');
      setEnviando(false);
    }
  }

  return (
    <Moldura>
      <Cabecalho titulo="Criar conta" subtitulo={subtitulo} />

      <CampoTexto
        id="reg-nome"
        label="Nome *"
        placeholder="Seu nome completo"
        value={nome}
        onChange={(e) => setNome(e.target.value)}
      />

      {pedeSetor && (
        <CampoSelect
          id="reg-setor"
          label="Setor *"
          value={setor}
          onChange={(e) => setSetor(e.target.value)}
        >
          {SETORES.map((s) => (
            <option key={s.valor} value={s.valor}>
              {s.rotulo}
            </option>
          ))}
        </CampoSelect>
      )}

      <div className="campo">
        <label htmlFor="reg-senha">Senha * (mín. 8 chars)</label>
        <CampoSenha
          id="reg-senha"
          placeholder="Mínimo 8 caracteres"
          value={senha}
          onChange={(e) => setSenha(e.target.value)}
        />
      </div>

      <Alerta tipo="erro">{erro}</Alerta>

      <button
        type="button"
        className="btn primario bloco"
        disabled={enviando}
        onClick={() => void criar()}
      >
        {enviando ? 'Criando…' : 'Criar minha conta'}
      </button>
    </Moldura>
  );
}
