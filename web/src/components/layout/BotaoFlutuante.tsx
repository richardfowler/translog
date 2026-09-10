import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { Icone } from './Icone';
import { useAuth } from '@/contexts/AuthContext';

/**
 * Botão flutuante com menu radial de atalhos.
 *
 * Mesmos atalhos, mesma ordem e mesmo comportamento do `fab-wrap` do HTML
 * antigo, inclusive o detalhe de esperar 180ms o menu recolher antes de
 * navegar (`acaoFab`) e o Escape que fecha.
 *
 * Os dois atalhos que abrem modal ("Novo motorista", "Nova rota", "Novo
 * feedback") chamam de volta quem monta o layout, porque os modais são
 * das telas. Enquanto uma tela ainda não foi migrada, o atalho leva para ela.
 */

interface Atalho {
  icone: string;
  rotulo: string;
  destino: string;
}

const ATALHOS_INTERNO: Atalho[] = [
  { icone: 'user-plus', rotulo: 'Novo motorista', destino: '/motoristas' },
  { icone: 'map-plus', rotulo: 'Nova rota', destino: '/rotas' },
  { icone: 'message-square-plus', rotulo: 'Novo feedback', destino: '/feedbacks' },
  { icone: 'receipt', rotulo: 'Financeiro', destino: '/financeiro' },
];

const ATALHOS_MOTORISTA: Atalho[] = [
  { icone: 'wallet-cards', rotulo: 'Meu Faturamento', destino: '/faturamento' },
  { icone: 'message-square-plus', rotulo: 'Novo feedback', destino: '/feedbacks' },
  { icone: 'share-2', rotulo: 'Minha operação', destino: '/minha-operacao' },
  { icone: 'waypoints', rotulo: 'Minhas rotas', destino: '/rotas' },
];

export function BotaoFlutuante() {
  const { ehMotorista } = useAuth();
  const navigate = useNavigate();
  const [aberto, setAberto] = useState(false);

  // Escape fecha o menu. No app.js este listener era global e nunca removido.
  useEffect(() => {
    if (!aberto) return;
    const aoTeclar = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setAberto(false);
    };
    document.addEventListener('keydown', aoTeclar);
    return () => document.removeEventListener('keydown', aoTeclar);
  }, [aberto]);

  const atalhos = ehMotorista ? ATALHOS_MOTORISTA : ATALHOS_INTERNO;

  // Espera o menu recolher antes de navegar — senão a animação de fechar corre
  // junto com a troca de tela e fica borrada.
  function acionar(destino: string) {
    setAberto(false);
    setTimeout(() => navigate(destino), 180);
  }

  return (
    <div className={`fab-wrap visivel${aberto ? ' aberto' : ''}`}>
      <div className="fab-overlay" onClick={() => setAberto(false)} />

      {atalhos.map((a, i) => (
        <button
          key={a.destino}
          type="button"
          className="fab-item"
          data-i={i}
          onClick={() => acionar(a.destino)}
        >
          <span>
            <Icone nome={a.icone} />
          </span>
          <span className="fab-label">{a.rotulo}</span>
        </button>
      ))}

      <button
        type="button"
        className="fab-main"
        onClick={() => setAberto((v) => !v)}
        aria-label="Atalhos rápidos"
        aria-expanded={aberto}
      >
        <Icone nome="plus" className="fab-icon-lucide" />
      </button>
    </div>
  );
}
