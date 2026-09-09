import { useCallback, useMemo, useState } from 'react';

/**
 * Campos que chegam MASCARADOS do servidor.
 *
 * CPF, telefone e CNH voltam como "(16) ••••-5825" para quem não tem permissão
 * de ver o número inteiro (operador e colaborador). Quem decide isso é
 * backend/lib/apresentacao.js — a tela só obedece.
 *
 * O problema que este hook resolve está descrito no app.js e é sério: a
 * máscara era carregada no campo e reenviada no salvar, e o servidor devolvia
 * "Telefone inválido" — travando QUALQUER alteração do cadastro, mesmo sem
 * ninguém encostar no campo.
 *
 * A solução, a mesma do `aplicarMascaraNoCampo`: quando o valor chega
 * mascarado, o campo fica VAZIO e a máscara vira placeholder. Em branco, ele
 * não entra no corpo da requisição e o valor guardado continua intacto;
 * digitando algo, o valor novo substitui. Assim dá para atualizar um telefone
 * sem precisar enxergar o antigo.
 */

const MARCA_DE_MASCARA = '•';

export interface CampoMascarado {
  /** Valor do input. Vazio quando o original veio mascarado e ninguém digitou. */
  valor: string;
  definir: (v: string) => void;
  /** Placeholder com a máscara e a explicação, quando for o caso. */
  placeholder: string;
  /** true quando o valor original chegou mascarado. */
  mascarado: boolean;
  /**
   * O que mandar no corpo: `{}` quando é mascarado e ninguém digitou (o
   * servidor mantém o valor atual), ou `{ [campo]: valor }`.
   */
  paraEnvio: (campo: string) => Record<string, string>;
  /** Recarrega a partir de um novo valor vindo do servidor. */
  recarregar: (original: string | null | undefined) => void;
}

export function useCampoMascarado(
  originalInicial: string | null | undefined,
  dica: string,
  placeholderPadrao = ''
): CampoMascarado {
  const [original, setOriginal] = useState<string>(originalInicial ?? '');
  const mascarado = useMemo(() => String(original).includes(MARCA_DE_MASCARA), [original]);
  const [valor, setValor] = useState<string>(mascarado ? '' : (originalInicial ?? ''));

  const recarregar = useCallback(
    (novo: string | null | undefined) => {
      const texto = novo ?? '';
      setOriginal(texto);
      setValor(String(texto).includes(MARCA_DE_MASCARA) ? '' : texto);
    },
    []
  );

  const paraEnvio = useCallback(
    (campo: string): Record<string, string> => {
      const digitado = valor.trim();
      // Mascarado e em branco = "não mexi nisso".
      if (mascarado && !digitado) return {};
      return { [campo]: digitado };
    },
    [mascarado, valor]
  );

  return {
    valor,
    definir: setValor,
    placeholder: mascarado ? `${original} — ${dica}` : placeholderPadrao,
    mascarado,
    paraEnvio,
    recarregar,
  };
}
