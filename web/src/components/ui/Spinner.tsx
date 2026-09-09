/**
 * O `.spinner` do CSS original: um anel branco girando, do tamanho do texto do
 * botão. Existe porque os botões de ação do TransLog trocam o rótulo pelo
 * spinner enquanto a requisição está no ar, e não porque o HeroUI não tenha um
 * Spinner próprio — o dele tem outro desenho e quebraria a aparência.
 */
export function Spinner() {
  return <div className="spinner" aria-hidden="true" />;
}
