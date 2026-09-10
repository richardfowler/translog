import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { Icone } from './Icone';
import { useAuth } from '@/contexts/AuthContext';
import { useDebounce } from '@/hooks/useDebounce';
import * as motoristasApi from '@/services/motoristas';
import type { Motorista } from '@/types/motorista';

/**
 * Busca da topbar.
 *
 * Busca motorista de verdade: `GET /motoristas?busca=` já existe, já procura
 * por nome, CPF e telefone, e já devolve o documento mascarado conforme o
 * perfil de quem pergunta. Nada aqui contorna isso — a tela mostra os quatro
 * últimos dígitos porque é o que a API entrega para operador e colaborador.
 *
 * Só aparece para quem tem o recurso `motoristas`. Um campo de busca que não
 * busca é pior do que campo nenhum, então o motorista — que não lista outros
 * motoristas — não vê este componente.
 *
 * O placeholder promete só o que entrega. Quando existir busca de placa,
 * rota e cliente no backend, ele cresce junto.
 */

export function BuscaGlobal() {
  const { pode, ehMotorista } = useAuth();
  const navigate = useNavigate();

  const [termo, setTermo] = useState('');
  const [resultados, setResultados] = useState<Motorista[] | null>(null);
  const [buscando, setBuscando] = useState(false);
  const [aberto, setAberto] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);

  // Sem isto, cada tecla vira uma requisição. 300ms é o tempo em que quem
  // digita "Ana Paula" manda uma busca em vez de nove.
  const termoAdiado = useDebounce(termo, 300);

  useEffect(() => {
    const q = termoAdiado.trim();
    if (q.length < 2) {
      setResultados(null);
      return;
    }
    let vivo = true;
    setBuscando(true);
    motoristasApi
      .listar({ busca: q, limit: 6 })
      .then((r) => {
        if (vivo) setResultados(r.dados);
      })
      .catch(() => {
        if (vivo) setResultados([]);
      })
      .finally(() => {
        if (vivo) setBuscando(false);
      });
    return () => {
      vivo = false;
    };
  }, [termoAdiado]);

  // Fecha ao clicar fora, como o painel do sino.
  useEffect(() => {
    if (!aberto) return;
    const aoClicar = (e: MouseEvent) => {
      if (!wrap.current?.contains(e.target as Node)) setAberto(false);
    };
    document.addEventListener('click', aoClicar);
    return () => document.removeEventListener('click', aoClicar);
  }, [aberto]);

  if (ehMotorista || !pode('motoristas')) return null;

  function abrir(m: Motorista) {
    setAberto(false);
    setTermo('');
    navigate(`/motoristas?abrir=${m.id}`);
  }

  const mostrarPainel = aberto && termo.trim().length >= 2;

  return (
    <div className="busca-global" ref={wrap}>
      <span className="busca-global-ic" aria-hidden="true">
        <Icone nome="search" tamanho={16} />
      </span>
      <input
        type="search"
        className="busca-global-campo"
        placeholder="Buscar motorista por nome, CPF ou telefone…"
        value={termo}
        onChange={(e) => {
          setTermo(e.target.value);
          setAberto(true);
        }}
        onFocus={() => setAberto(true)}
        onKeyDown={(e) => {
          if (e.key === 'Escape') setAberto(false);
        }}
        aria-label="Buscar motorista"
      />

      {mostrarPainel && (
        <div className="busca-resultados" role="listbox">
          {buscando && resultados === null ? (
            <p className="busca-carregando">Procurando…</p>
          ) : !resultados || resultados.length === 0 ? (
            <p className="busca-vazio">Nenhum motorista com esse nome ou documento.</p>
          ) : (
            resultados.map((m) => (
              <button
                key={m.id}
                type="button"
                className="busca-item"
                onClick={() => abrir(m)}
                role="option"
                aria-selected="false"
              >
                <span className="busca-item-txt">
                  <span className="busca-item-nome">{m.nome}</span>
                  {/* `cpf_ult4` e não `cpf`: em lista, o documento inteiro só
                      chega para admin, e a tela não é lugar de decidir isso. */}
                  <span className="busca-item-sub">
                    {m.cpf_ult4 ? `CPF ••••${m.cpf_ult4}` : 'Sem CPF'}
                    {m.cidade_base ? ` · ${m.cidade_base}` : ''}
                  </span>
                </span>
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
}
