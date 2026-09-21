import { del, get, patch, post } from './http';

/**
 * Material em PDF das abas de conteúdo.
 *
 * O texto dessas telas já era editável pelo próprio sistema; o material —
 * os slides do treinamento, a política impressa, a apresentação da empresa —
 * estava no repositório e só mudava com um deploy. Aqui ele passa a ser
 * conteúdo: o escritório sobe, o motorista lê.
 *
 * A lista NÃO traz o arquivo. Cada material vem com uma `url` já pronta para
 * o `<iframe>` — é um endereço com token, que vale por 30 minutos. Por isso
 * a tela deve recarregar a lista ao reabrir, em vez de guardar a url.
 */

/** As abas onde cabe material. `treinamentos_<modulo>` são os slides. */
export type ChaveMaterial =
  | 'treinamentos'
  | 'politica_valores_last'
  | 'politica_valores_first'
  | 'sobre_empresa'
  | `treinamentos_${string}`;

export interface Material {
  id: string;
  chave: string;
  titulo: string;
  descricao: string | null;
  nome_arquivo: string | null;
  bytes: number | null;
  ordem: number;
  criado_em: string;
  atualizado_em: string;
  /** 'application/pdf', 'image/jpeg'… A `url` sozinha não diria o tipo. */
  mime: string;
  /** `/api/materiais/arquivo/<token>` — serve para `<iframe>`, `<img>` e link. */
  url: string;
}

export const listar = (chave: ChaveMaterial) => get<Material[]>(`/materiais/${chave}`);

/**
 * Tudo, agrupado por chave, numa chamada só.
 *
 * É o que a tela de Treinamentos usa: a aba geral mais os cinco módulos
 * dariam seis requisições, e a listagem não carrega arquivo nenhum.
 */
export const listarTudo = () => get<Record<string, Material[]>>('/materiais');

export const publicar = (
  chave: ChaveMaterial,
  corpo: { titulo: string; descricao?: string; arquivo: string; nome_arquivo?: string }
) => post<Material>(`/materiais/${chave}`, corpo);

export const alterar = (
  id: string,
  corpo: { titulo?: string; descricao?: string; ordem?: number }
) => patch<Material>(`/materiais/${id}`, corpo);

export const remover = (id: string) => del<{ mensagem?: string }>(`/materiais/${id}`);
