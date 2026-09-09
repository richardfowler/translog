import { useAuth } from '@/contexts/AuthContext';
import { ConfigEscritorio } from './ConfigEscritorio';
import { ConfigMotorista } from './ConfigMotorista';

/**
 * Configurações. Duas telas bem diferentes na mesma rota — no HTML antigo eram
 * as seções `s-config` e `s-config-mot`, cada uma com a sua cópia dos blocos
 * de segurança.
 */
export function Configuracoes() {
  const { ehMotorista } = useAuth();
  return ehMotorista ? <ConfigMotorista /> : <ConfigEscritorio />;
}
