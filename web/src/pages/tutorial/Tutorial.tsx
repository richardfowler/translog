import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';

import { Icone } from '@/components/layout/Icone';
import { TextoRico } from '@/components/ui/TextoRico';
import { useAuth } from '@/contexts/AuthContext';
import * as authApi from '@/services/auth';
import { TUTORIAL, type PassoTutorial } from './passos';

/**
 * "Como usar o sistema" — o tutorial guiado.
 *
 * Abre sozinho no primeiro acesso e depois só pelo menu. Quem chega ao fim ou
 * pula fica marcado como visto NO SERVIDOR: a pessoa troca de computador e o
 * sistema continua sabendo que ela já passou por aqui.
 *
 * As setas do teclado andam entre os passos e o Escape fecha, como no app.js.
 */

/** Monta a sequência conforme o perfil e as permissões da pessoa. */
export function passosDoTutorial(
  ehMotorista: boolean,
  perfil: string | undefined,
  permissoes: Record<string, boolean> | undefined
): PassoTutorial[] {
  const T = TUTORIAL;
  const p = permissoes ?? {};

  if (ehMotorista) {
    return [T.motBoasVindas, T.motAtalhos, T.motPagamento, T.motOperacao, T.motTreinamento, T.motSeguranca];
  }

  const passos = [T.boasVindas, T.dashboard];
  if (p.motoristas !== false) passos.push(T.motoristas);
  if (p.rotas !== false) passos.push(T.rotas);
  if (p.prospeccao !== false) passos.push(T.prospeccao);
  if (p.financeiro !== false) passos.push(T.financeiro);
  if (p.operacoes !== false) passos.push(T.operacoes);
  passos.push(T.acompanhamento, T.seguranca);
  if (perfil === 'admin') passos.push(T.admin);
  passos.push(T.fim);
  return passos;
}

export function Tutorial({ aberto, aoFechar }: { aberto: boolean; aoFechar: () => void }) {
  const { usuario, ehMotorista, atualizarUsuario } = useAuth();
  const [indice, setIndice] = useState(0);

  const passos = passosDoTutorial(ehMotorista, usuario?.perfil, usuario?.permissoes);
  const total = passos.length;
  const passo = passos[indice];

  // Reabrir começa do início, como no `abrirTutorial()`.
  useEffect(() => {
    if (aberto) setIndice(0);
  }, [aberto]);

  useEffect(() => {
    if (!aberto) return;
    const anterior = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = anterior;
    };
  }, [aberto]);

  function fechar() {
    aoFechar();
    // Marca como visto no servidor — só uma vez, e falhar aqui não pode
    // atrapalhar quem só queria fechar a janela.
    if (usuario?.tutorial_visto === false) {
      atualizarUsuario({ tutorial_visto: true });
      authApi.tutorialVisto().catch(() => {});
    }
  }

  useEffect(() => {
    if (!aberto) return;
    const aoTeclar = (e: KeyboardEvent) => {
      if (e.key === 'Escape') fechar();
      if (e.key === 'ArrowRight') setIndice((i) => (i < total - 1 ? i + 1 : i));
      if (e.key === 'ArrowLeft') setIndice((i) => (i > 0 ? i - 1 : i));
    };
    document.addEventListener('keydown', aoTeclar);
    return () => document.removeEventListener('keydown', aoTeclar);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [aberto, total, usuario?.tutorial_visto]);

  if (!aberto || !passo) return null;

  const ultimo = indice === total - 1;

  return createPortal(
    <div id="tutorial-overlay" className="aberto" role="dialog" aria-modal="true" aria-label={passo.titulo}>
      <div className="tut-card">
        <div className="tut-etapa">
          Passo {indice + 1} de {total}
        </div>
        <div className="tut-ic">
          <Icone nome={passo.icone} />
        </div>
        <h2 className="tut-titulo">{passo.titulo}</h2>
        <div className="tut-texto">
          <TextoRico texto={passo.texto.replace('{TOTAL}', String(total))} />
        </div>

        {passo.dica && <div className="tut-dica"><Icone nome="lightbulb" tamanho={15} /> {passo.dica}</div>}

        <div className="tut-pontos">
          {passos.map((p, i) => (
            <span
              key={p.titulo}
              className={`tut-ponto ${i === indice ? 'ativo' : i < indice ? 'visto' : ''}`}
            />
          ))}
        </div>

        <div className="tut-acoes">
          <button
            type="button"
            className="btn ghost"
            style={{ visibility: indice === 0 ? 'hidden' : undefined }}
            onClick={() => setIndice((i) => Math.max(0, i - 1))}
          >
            ‹ Voltar
          </button>
          <button
            type="button"
            className="btn primario"
            onClick={() => (ultimo ? fechar() : setIndice((i) => i + 1))}
          >
            {ultimo ? 'Começar a usar' : 'Continuar ›'}
          </button>
        </div>

        <div className="tut-pular-linha">
          <button type="button" className="tut-pular" onClick={fechar}>
            Pular o tutorial
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
