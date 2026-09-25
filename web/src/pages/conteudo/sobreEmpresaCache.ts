import { getToken } from '@/services/armazenamento';
import * as operacoesApi from '@/services/operacoes';
import { analisarSobreEmpresa, type SobreEmpresa } from '@/utils/sobreEmpresa';

/**
 * O que deixa "Sobre a Empresa" lenta de abrir é esperar: o texto vem da API
 * e só depois o carrossel aparece e as fotos começam a baixar. Aqui as duas
 * coisas são adiantadas — logo depois do login, com o navegador ocioso — e o
 * texto fica guardado na memória, para a segunda visita abrir na hora.
 *
 * Arquivo pequeno de propósito: o App importa só isto, e não a tela inteira.
 */

export const FOTOS_SOBRE_EMPRESA = [
  '/img/empresa/frota-eletrica-ambev.jpg',
  '/img/empresa/frota-mercedes.jpg',
  '/img/empresa/caminhao-estrada.jpg',
  '/img/empresa/frota-imediato-transportes.jpg',
  '/img/empresa/centro-distribuicao.jpg',
  '/img/empresa/equipe-uberlandia.jpg',
  '/img/empresa/selo-46-anos.jpg',
  '/img/empresa/selo-lugar-incrivel-2025.jpg',
  '/img/empresa/meli-awards-2025-premiacao.jpg',
  '/img/empresa/meli-awards-2025-palco.jpg',
  '/img/empresa/meli-awards-2025-trofeu.jpg',
];

/** undefined = ainda não buscado; null = sem texto estruturado. */
let emMemoria: SobreEmpresa | null | undefined;
let pedido: Promise<SobreEmpresa | null> | null = null;

export function textoGuardado(): SobreEmpresa | null | undefined {
  return emMemoria;
}

export function buscarSobreEmpresa(): Promise<SobreEmpresa | null> {
  if (!pedido) {
    pedido = operacoesApi
      .conteudo('sobre_empresa')
      .then(({ valor }) => {
        emMemoria = valor?.trim() ? analisarSobreEmpresa(valor) : null;
        return emMemoria;
      })
      .catch((e: unknown) => {
        pedido = null; // falhou: a próxima visita tenta de novo
        throw e;
      });
  }
  return pedido;
}

let aquecido = false;

/** Busca o texto e baixa as fotos em segundo plano. Roda uma vez por sessão. */
export function aquecerSobreEmpresa(): void {
  // Sem sessão (a pessoa saiu antes do aquecimento disparar) não há o que
  // buscar: o pedido voltaria 401 à toa.
  if (aquecido || !getToken()) return;
  aquecido = true;
  void buscarSobreEmpresa().catch(() => {
    aquecido = false;
  });
  for (const src of FOTOS_SOBRE_EMPRESA) {
    const img = new Image();
    img.decoding = 'async';
    img.src = src;
  }
}
