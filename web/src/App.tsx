import { Button } from './components/ui/Button';

/**
 * Ponto de entrada da árvore React.
 *
 * Neste commit ele é só a verificação de que a esteira (Vite + React +
 * HeroUI + tema da marca + CSS legado) monta e compila. As rotas, o layout e
 * as telas entram nos commits seguintes, um módulo por vez, enquanto o
 * frontend Vanilla continua servido normalmente pelo Express.
 */
export function App() {
  return (
    <div style={{ padding: 32, maxWidth: 520, margin: '0 auto' }}>
      <h2 className="titulo">TransLog · React + HeroUI</h2>
      <p style={{ fontSize: 13, color: 'var(--txt-sec)', marginBottom: 18 }}>
        Esteira de build ativa. As telas entram módulo a módulo.
      </p>

      <div className="campo">
        <label>Campo de exemplo</label>
        <input type="text" placeholder="Herda o estilo do CSS original" />
      </div>

      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <Button variante="primario">Primário</Button>
        <Button variante="outline">Outline</Button>
        <Button variante="ghost">Ghost</Button>
        <Button variante="vermelho">Vermelho</Button>
        <Button variante="primario" pequeno>Pequeno</Button>
      </div>
    </div>
  );
}
