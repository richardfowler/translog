import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';

import { Icone } from '@/components/layout/Icone';

/**
 * Avisos flutuantes no canto da tela.
 *
 * Porte da função `toast(tipo, titulo, msg)` do app.js. O visual, o tempo de
 * vida (4,5s), a animação de saída (220ms) e o clique para fechar antes da
 * hora são os mesmos — o CSS reaproveitado é o `.toast` de legado.css.
 *
 * A diferença de arquitetura: em vez de uma função global que faz
 * `document.createElement`, o estado dos avisos vive aqui e a lista é
 * renderizada por React. Quem chama continua escrevendo `toast('ok', '...')`.
 */

export type TipoToast = 'ok' | 'erro' | 'aviso' | 'info';

interface Aviso {
  id: number;
  tipo: TipoToast;
  titulo: string;
  msg?: string;
  saindo: boolean;
}

/**
 * Eram os emoji ✅ ❌ ⚠ ℹ. Cada sistema desenha o seu, com peso e cor
 * próprios — ao lado dos ícones de traço do resto da tela a diferença
 * saltava. Agora são nomes do mesmo registro de ícones do sistema.
 */
const ICONES: Record<TipoToast, string> = {
  ok: 'check-circle-2',
  erro: 'circle-x',
  aviso: 'alert-triangle',
  info: 'info',
};

const DURACAO = 4500;
const ANIMACAO_SAIDA = 220;

type FuncaoToast = (tipo: TipoToast, titulo: string, msg?: string) => void;

const Contexto = createContext<FuncaoToast | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [avisos, setAvisos] = useState<Aviso[]>([]);
  const proximoId = useRef(1);
  // Guardados para poder cancelar tudo na desmontagem e não escrever estado
  // num componente que já saiu.
  const timers = useRef(new Set<ReturnType<typeof setTimeout>>());

  const agendar = useCallback((fn: () => void, ms: number) => {
    const t = setTimeout(() => {
      timers.current.delete(t);
      fn();
    }, ms);
    timers.current.add(t);
  }, []);

  useEffect(() => {
    const emUso = timers.current;
    return () => {
      emUso.forEach(clearTimeout);
      emUso.clear();
    };
  }, []);

  const remover = useCallback(
    (id: number) => {
      setAvisos((atuais) => atuais.map((a) => (a.id === id ? { ...a, saindo: true } : a)));
      agendar(() => setAvisos((atuais) => atuais.filter((a) => a.id !== id)), ANIMACAO_SAIDA);
    },
    [agendar]
  );

  const toast = useCallback<FuncaoToast>(
    (tipo, titulo, msg) => {
      const id = proximoId.current++;
      setAvisos((atuais) => [...atuais, { id, tipo, titulo, msg, saindo: false }]);
      agendar(() => remover(id), DURACAO);
    },
    [agendar, remover]
  );

  return (
    <Contexto.Provider value={toast}>
      {children}
      <div id="toasts">
        {avisos.map((a) => (
          <div
            key={a.id}
            // As classes `ok` e `erro` pintam a barra lateral; `aviso` e `info`
            // ficam com a cor padrão, como no original.
            className={`toast ${a.tipo === 'ok' ? 'ok' : a.tipo === 'erro' ? 'erro' : ''}${
              a.saindo ? ' saindo' : ''
            }`}
            onClick={() => remover(a.id)}
            role="status"
          >
            <div className="toast-ic">
              <Icone nome={ICONES[a.tipo] ?? ICONES.info} tamanho={20} />
            </div>
            <div className="toast-corpo">
              <div className="titulo">{a.titulo}</div>
              {a.msg ? <div className="msg">{a.msg}</div> : null}
            </div>
          </div>
        ))}
      </div>
    </Contexto.Provider>
  );
}

/** `const toast = useToast(); toast('ok', 'Salvo!')` */
export function useToast(): FuncaoToast {
  const ctx = useContext(Contexto);
  if (!ctx) throw new Error('useToast precisa estar dentro de <ToastProvider>.');
  return ctx;
}
