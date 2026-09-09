import { useLocation } from 'react-router-dom';

import { itemPorCaminho } from '@/navegacao';

/**
 * Marcador das telas que ainda não foram migradas.
 *
 * Existe para que a navegação, o menu e as permissões possam ser testados por
 * inteiro antes de a última tela ficar pronta — e para que fique explícito o
 * que já funciona e o que ainda não. Cada fase da migração troca um destes por
 * uma tela de verdade; quando não sobrar nenhum, este arquivo sai junto com o
 * frontend Vanilla.
 */
export function EmMigracao() {
  const { pathname } = useLocation();
  const item = itemPorCaminho(pathname);

  return (
    <section className="sec ativa">
      <h2 className="titulo">{item?.titulo ?? 'Tela'}</h2>
      <div className="alerta aviso">
        Esta tela ainda está sendo migrada para React. A versão em produção
        continua funcionando normalmente no sistema atual.
      </div>
    </section>
  );
}
