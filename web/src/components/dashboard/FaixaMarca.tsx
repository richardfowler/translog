const LOGO = '/img/logo-nexway-claro.png';

/**
 * A faixa da marca no rodapé do dashboard. Mesma foto e mesmo tratamento de
 * véu do hero — é o fecho da tela, não um banner solto.
 */
export function FaixaMarca() {
  return (
    <section className="faixa-marca">
      <div className="hero-foto" aria-hidden="true" />
      <div className="hero-veu" aria-hidden="true" />
      <div className="faixa-conteudo">
        <img src={LOGO} alt="imediato nexway" />
        <div className="faixa-risco" aria-hidden="true" />
        <p className="faixa-frase">
          Juntos na estrada,
          <br />
          sempre mais longe.
        </p>
      </div>
    </section>
  );
}
