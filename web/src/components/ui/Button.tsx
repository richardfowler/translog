import { Button as HeroButton, type ButtonProps as HeroButtonProps } from '@heroui/react';

/**
 * Botão do TransLog.
 *
 * Por dentro é o Button do HeroUI v3 — que é quem cuida de foco, teclado,
 * estado desabilitado e `onPress` (React Aria). Por fora ele veste as classes
 * `.btn` do CSS original, para o resultado sair pixel a pixel igual ao do
 * sistema Vanilla: mesmo padding, mesmo raio, mesma sombra, mesmo scale(.96)
 * ao apertar.
 *
 * Os nomes das variantes são os do sistema atual (`primario`, `outline`,
 * `ghost`, `vermelho`) e não os do HeroUI, de propósito: quem lê o código
 * encontra o mesmo vocabulário que estava no HTML antigo.
 */

export type VarianteBotao = 'primario' | 'outline' | 'ghost' | 'vermelho';

// Cada variante do TransLog aponta para a variante semântica equivalente do
// HeroUI. Isso mantém o comportamento de acessibilidade dele coerente (ex:
// `danger` recebe o tratamento de ação destrutiva) mesmo com a cor vindo do
// nosso CSS.
const EQUIVALENTE_HEROUI: Record<VarianteBotao, HeroButtonProps['variant']> = {
  primario: 'primary',
  outline: 'outline',
  ghost: 'secondary',
  vermelho: 'danger',
};

export interface ButtonProps extends Omit<HeroButtonProps, 'variant' | 'size'> {
  /** Variante visual, no vocabulário do TransLog. Padrão: `primario`. */
  variante?: VarianteBotao;
  /** `.btn.sm` do CSS original — botão compacto. */
  pequeno?: boolean;
  /** `.btn.bloco` do CSS original — ocupa a largura toda. */
  bloco?: boolean;
}

export function Button({
  variante = 'primario',
  pequeno = false,
  bloco = false,
  className = '',
  children,
  ...rest
}: ButtonProps) {
  const classes = [
    'btn',
    variante,
    pequeno ? 'sm' : '',
    bloco ? 'bloco' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <HeroButton variant={EQUIVALENTE_HEROUI[variante]} className={classes} {...rest}>
      {children}
    </HeroButton>
  );
}
