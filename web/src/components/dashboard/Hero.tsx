const LOGO = '/img/logo-nexway-claro.png';

/**
 * A faixa de boas-vindas do topo do dashboard.
 *
 * A foto é a mesma que a tela de login já usa (`login-bg-1280.jpg`, 195 KB) —
 * não entra imagem nova no repositório para isto. O véu por cima é um
 * gradiente que vai de opaco à esquerda a transparente à direita: é ele que
 * garante o contraste do texto e faz a foto virar fundo da tela em vez de um
 * retângulo colado nela.
 *
 * A citação some abaixo de 1180px. Ela é ornamento; o nome e o resumo não.
 */
export function Hero({
  saudacao,
  nome,
  resumo,
  citacao,
}: {
  saudacao: string;
  nome: string;
  resumo: string;
  citacao?: string;
}) {
  return (
    <section className="hero">
      {/* Decorativas: quem usa leitor de tela não perde nada por não vê-las. */}
      <div className="hero-foto" aria-hidden="true" />
      <div className="hero-veu" aria-hidden="true" />

      <div className="hero-conteudo">
        <div>
          <p className="hero-eyebrow">{saudacao}</p>
          <h2 className="hero-nome">{nome}</h2>
          <p className="hero-sub">{resumo}</p>
          <div className="hero-fio" aria-hidden="true" />
        </div>

        {citacao && (
          <div className="hero-citacao">
            <p>“{citacao}”</p>
            <img src={LOGO} alt="" aria-hidden="true" />
          </div>
        )}
      </div>
    </section>
  );
}
