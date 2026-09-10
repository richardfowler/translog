import { get } from './http';

/**
 * Consulta de CEP.
 *
 * A chamada vai pelo NOSSO servidor (/api/cep/…) e não direto do navegador
 * para o ViaCEP: o IP de quem usa não vaza para terceiro e a resposta chega já
 * limpa e padronizada. É também o que permite manter `connectSrc: 'self'` na
 * política de segurança do backend.
 */
/** Campos exatamente como o backend os devolve (ele já limpa e recorta). */
export interface EnderecoCep {
  cep: string;
  logradouro: string;
  bairro: string;
  cidade: string;
  uf: string;
  /** "Rua X, Bairro Y" — pronto para o campo Endereço do formulário. */
  endereco: string;
}

export const buscar = (cep: string) => get<EnderecoCep>(`/cep/${String(cep || '').replace(/\D/g, '')}`);
