import { useState, type InputHTMLAttributes, type Ref } from 'react';

import { Icone } from '@/components/layout/Icone';

/**
 * Campo de senha com o olhinho de mostrar/esconder.
 *
 * Substitui o par `<div class="input-icon">` + `toggleOlho(id)` que o HTML
 * antigo repetia em oito lugares, cada um passando o id do input na mão.
 * Mesmo markup, mesmo CSS (`.input-icon` e `.btn-eye`), mas agora o estado do
 * olho é do componente e não de uma função global buscando por id.
 */
interface CampoSenhaProps extends InputHTMLAttributes<HTMLInputElement> {
  ref?: Ref<HTMLInputElement>;
}

export function CampoSenha({ className = '', ref, ...rest }: CampoSenhaProps) {
  const [visivel, setVisivel] = useState(false);

  return (
    <div className="input-icon">
      <input ref={ref} type={visivel ? 'text' : 'password'} className={className} {...rest} />
      <button
        type="button"
        className="btn-eye"
        onClick={() => setVisivel((v) => !v)}
        aria-label={visivel ? 'Esconder senha' : 'Mostrar senha'}
        // O botão não deve roubar o foco do campo ao ser clicado.
        tabIndex={-1}
      >
        {/* Era o emoji 👁, que ficava do mesmo tamanho em qualquer estado. O
            olho cortado diz sozinho que a senha está à mostra. */}
        <Icone nome={visivel ? 'eye-off' : 'eye'} tamanho={17} />
      </button>
    </div>
  );
}
