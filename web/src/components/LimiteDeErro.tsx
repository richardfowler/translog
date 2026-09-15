import { Component, type ErrorInfo, type ReactNode } from 'react';

import { TelaFalha } from '@/pages/erro/TelaErro';

/**
 * Segura o erro de renderização antes que ele derrube a tela inteira.
 *
 * Sem isto, uma exceção em qualquer componente desmonta a árvore do React e
 * sobra uma página em branco — o pior erro possível, porque não diz nada e não
 * oferece saída. Precisa ser componente de classe: é a única forma que o React
 * dá de capturar erro de renderização.
 *
 * Existem dois: um na raiz (tela cheia, último recurso) e um em volta do
 * conteúdo, dentro da moldura — ali o menu continua de pé e a pessoa sai por
 * ele. Quem usa o de dentro passa `key` com o caminho, para que trocar de tela
 * limpe o erro.
 */

interface Props {
  children: ReactNode;
  /** Desenha a falha dentro da moldura, em vez de em tela cheia. */
  embutida?: boolean;
}

interface Estado {
  erro: Error | null;
}

export class LimiteDeErro extends Component<Props, Estado> {
  state: Estado = { erro: null };

  static getDerivedStateFromError(erro: Error): Estado {
    return { erro };
  }

  componentDidCatch(erro: Error, info: ErrorInfo) {
    // Vai para o console de quem viu o erro — é o que dá para copiar e mandar
    // quando alguém pedir ajuda.
    console.error('Erro de tela:', erro, info.componentStack);
  }

  render() {
    if (this.state.erro) return <TelaFalha embutida={this.props.embutida} />;
    return this.props.children;
  }
}
