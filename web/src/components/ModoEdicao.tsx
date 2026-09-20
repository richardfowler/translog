import { Icone } from '@/components/layout/Icone';
import { useAuth } from '@/contexts/AuthContext';
import type { Recurso } from '@/types/dominio';

/**
 * O botão que troca a tela entre consultar e alterar.
 *
 * Vive no canto superior direito da seção, e é o mesmo em toda tela que
 * tem as duas faces — Treinamentos, Tabela de Valores e Operações. A ideia é
 * que quem conhece uma conheça as outras: o lugar, o ícone e as palavras são
 * sempre os mesmos.
 *
 * Duas decisões que valem registro:
 *
 * 1. Ele SÓ APARECE para quem tem a permissão. Esconder botão não protege
 *    nada — quem protege é o `exigir()` na rota —, mas oferecer um caminho
 *    que termina em "seu perfil não tem acesso" é pior do que não oferecer.
 *
 * 2. Ele é um interruptor de verdade (`aria-pressed`), e não dois botões que
 *    se revezam: quem usa leitor de tela ouve o estado, não só o rótulo.
 */
export function BotaoModoEdicao({
  ativo,
  aoAlternar,
  recurso,
  /** O que se edita aqui, para o rótulo dizer o que vai mudar. */
  oQue,
}: {
  ativo: boolean;
  aoAlternar: (ativo: boolean) => void;
  recurso: Recurso;
  oQue: string;
}) {
  const { pode, ehMotorista } = useAuth();
  if (ehMotorista || !pode(recurso)) return null;

  return (
    <button
      type="button"
      className={`btn sm modo-edicao${ativo ? ' primario' : ' ghost'}`}
      onClick={() => aoAlternar(!ativo)}
      aria-pressed={ativo}
      title={ativo ? `Voltar a consultar ${oQue}` : `Alterar ${oQue}`}
    >
      <Icone nome={ativo ? 'eye' : 'pencil'} tamanho={15} />
      {ativo ? 'Concluir edição' : 'Editar'}
    </button>
  );
}
