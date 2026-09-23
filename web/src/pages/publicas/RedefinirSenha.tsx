import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';

import { Button } from '@/components/ui/Button';
import { CampoSenha } from '@/components/ui/CampoSenha';
import { Alerta, Cabecalho, Moldura } from '@/pages/Login';
import * as authApi from '@/services/auth';

/**
 * Página que abre pelo link do e-mail de "Esqueci minha senha"
 * (`/redefinir-senha?token=…`). A pessoa escolhe a senha nova; o servidor
 * confere o token (30 minutos, uso único) e derruba as sessões abertas.
 */
export function RedefinirSenha() {
  const [params] = useSearchParams();
  const navegar = useNavigate();
  const token = params.get('token') ?? '';

  const [senha, setSenha] = useState('');
  const [senha2, setSenha2] = useState('');
  const [erro, setErro] = useState('');
  const [ok, setOk] = useState('');
  const [enviando, setEnviando] = useState(false);

  async function salvar() {
    setErro('');
    if (senha.length < 8) {
      setErro('A nova senha deve ter no mínimo 8 caracteres.');
      return;
    }
    if (senha !== senha2) {
      setErro('As senhas não conferem.');
      return;
    }
    setEnviando(true);
    try {
      const r = await authApi.redefinirSenha({ token, senha_nova: senha });
      setOk(r.mensagem || 'Senha redefinida! Você já pode entrar com a nova senha.');
      // Tira o token da barra de endereço: ele já foi usado e não deve ficar
      // no histórico do navegador.
      history.replaceState({}, '', '/redefinir-senha');
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não consegui redefinir a senha.');
    } finally {
      setEnviando(false);
    }
  }

  if (!token && !ok) {
    return (
      <Moldura>
        <Cabecalho titulo="Link inválido" subtitulo="Este endereço não tem o código de redefinição." />
        <Alerta tipo="erro">Abra o link completo que chegou no seu e-mail, ou peça um novo.</Alerta>
        <Button bloco onPress={() => navegar('/')}>Voltar para o login</Button>
      </Moldura>
    );
  }

  return (
    <Moldura>
      <Cabecalho titulo="Criar nova senha" subtitulo="Escolha a senha que você vai usar para entrar." />

      {!ok && (
        <>
          <div className="campo">
            <label htmlFor="rs-senha">Nova senha *</label>
            <CampoSenha
              id="rs-senha"
              placeholder="Mínimo 8 caracteres"
              autoComplete="new-password"
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
            />
          </div>
          <div className="campo">
            <label htmlFor="rs-senha2">Confirmar nova senha *</label>
            <CampoSenha
              id="rs-senha2"
              placeholder="Repita a senha"
              autoComplete="new-password"
              value={senha2}
              onChange={(e) => setSenha2(e.target.value)}
            />
          </div>
        </>
      )}

      <Alerta tipo="erro">{erro}</Alerta>
      <Alerta tipo="ok">{ok}</Alerta>

      {ok ? (
        <Button bloco onPress={() => navegar('/', { replace: true })}>Ir para o login</Button>
      ) : (
        <Button bloco onPress={() => void salvar()} isDisabled={enviando}>
          {enviando ? 'Salvando…' : 'Salvar nova senha'}
        </Button>
      )}
    </Moldura>
  );
}
