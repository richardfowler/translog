import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes } from 'react';

/**
 * Os campos de formulário do TransLog.
 *
 * O HTML antigo repetia, para cada campo:
 *
 *   <div class="campo">
 *     <label>Nome *</label>
 *     <input id="mm-nome" oninput="validarCampo(this,'nome')">
 *     <small class="dica" id="dica-mm-nome"></small>
 *   </div>
 *
 * e a `validarCampo` procurava o `<small>` pelo id "dica-" + id do campo,
 * escrevia a mensagem e trocava as classes `.valido` / `.invalido` no input.
 * Aqui o erro é uma prop: a dica aparece sozinha e as classes saem do estado,
 * sem ninguém procurar elemento por id.
 */

interface Base {
  label: ReactNode;
  /** Mensagem de erro. Pinta o campo de vermelho e aparece embaixo dele. */
  erro?: string | null;
  /** Texto auxiliar permanente (o `<small class="dica">` sem erro). */
  dica?: ReactNode;
  className?: string;
}

export type CampoTextoProps = Base &
  Omit<InputHTMLAttributes<HTMLInputElement>, 'className'> & {
    /** Marca o campo como preenchido corretamente (borda verde). */
    valido?: boolean;
  };

export function CampoTexto({ label, erro, dica, valido, className = '', id, ...rest }: CampoTextoProps) {
  const estado = erro ? ' invalido' : valido ? ' valido' : '';
  return (
    <div className={`campo ${className}`.trim()}>
      <label htmlFor={id}>{label}</label>
      <input id={id} className={estado.trim()} {...rest} />
      {(erro || dica) && (
        <small className={`dica${erro ? ' erro' : ''}`}>{erro || dica}</small>
      )}
    </div>
  );
}

export type CampoSelectProps = Base &
  Omit<SelectHTMLAttributes<HTMLSelectElement>, 'className'> & { children: ReactNode };

export function CampoSelect({ label, erro, dica, className = '', id, children, ...rest }: CampoSelectProps) {
  return (
    <div className={`campo ${className}`.trim()}>
      <label htmlFor={id}>{label}</label>
      <select id={id} className={erro ? 'invalido' : ''} {...rest}>
        {children}
      </select>
      {(erro || dica) && (
        <small className={`dica${erro ? ' erro' : ''}`}>{erro || dica}</small>
      )}
    </div>
  );
}

export type CampoAreaProps = Base &
  Omit<React.TextareaHTMLAttributes<HTMLTextAreaElement>, 'className'>;

export function CampoArea({ label, erro, dica, className = '', id, ...rest }: CampoAreaProps) {
  return (
    <div className={`campo ${className}`.trim()}>
      <label htmlFor={id}>{label}</label>
      <textarea id={id} className={erro ? 'invalido' : ''} {...rest} />
      {(erro || dica) && (
        <small className={`dica${erro ? ' erro' : ''}`}>{erro || dica}</small>
      )}
    </div>
  );
}
