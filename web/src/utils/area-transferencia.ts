/**
 * Copiar para a área de transferência. Porte do `copiarTexto` do app.js,
 * com o mesmo plano B.
 *
 * O plano B existe porque a Clipboard API não funciona em http:// nem quando a
 * permissão foi negada — e o sistema é usado no celular, onde isso acontece.
 * Nesse caso um textarea invisível recebe o texto e o comando antigo de cópia
 * é acionado. Se nem isso funcionar, a última saída é mostrar o texto para a
 * pessoa copiar na mão, que é melhor do que falhar em silêncio.
 *
 * Os avisos ficam por conta de quem chama (o toast vem do contexto, e utilitário
 * não deve depender de contexto de React).
 */
export async function copiarTexto(
  texto: string,
  aoCopiar: () => void,
  aoFalhar?: (texto: string) => void
): Promise<void> {
  try {
    await navigator.clipboard.writeText(texto);
    aoCopiar();
    return;
  } catch {
    /* segue para o plano B */
  }

  const ta = document.createElement('textarea');
  ta.value = texto;
  ta.style.position = 'fixed';
  ta.style.opacity = '0';
  document.body.appendChild(ta);
  ta.select();
  try {
    // Depreciado, mas é o único caminho quando a Clipboard API não está
    // disponível — e continua funcionando em todos os navegadores em uso.
    document.execCommand('copy');
    aoCopiar();
  } catch {
    aoFalhar?.(texto);
  }
  ta.remove();
}
