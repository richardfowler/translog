import { useState } from 'react';

import { CampoArea } from '@/components/ui/Campo';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/contexts/ToastContext';
import * as fin from '@/services/financeiro';
import type { AjustePedido, FechamentoDetalhe, ItemFechamento } from '@/services/financeiro';
import { fData } from '@/utils/formato';
import { moeda } from '@/utils/mascaras';
import { CAMPOS_AJUSTE } from './rotulos';
import { Icone } from '@/components/layout/Icone';

/**
 * Controle de Ajustes de Faturamento — onde o motorista aponta a divergência.
 *
 * Uma linha por rota; dentro de cada rota, uma linha por campo contestável.
 * Só vai para o servidor o que ele realmente preencheu, e as duas travas do
 * app.js continuam valendo:
 *   1) nada preenchido e nenhuma observação geral → não envia;
 *   2) valor ajustado sem observação → não envia, porque é justamente o motivo
 *      que o financeiro vai ler para decidir.
 *
 * No app.js os valores digitados viviam nos próprios inputs e eram recolhidos
 * com `querySelectorAll('.aj-valor')` na hora de enviar. Aqui vivem num mapa
 * `item|campo → { valor, observacao }`, que é a mesma chave composta que o
 * `porChave` do original montava.
 */

interface Preenchido {
  valor: string;
  observacao: string;
}

export function ControleAjustes({
  aberto,
  fechamento,
  aoFechar,
  aoEnviar,
}: {
  aberto: boolean;
  fechamento: FechamentoDetalhe;
  aoFechar: () => void;
  aoEnviar: () => void | Promise<void>;
}) {
  const toast = useToast();
  const [obsGeral, setObsGeral] = useState('');
  const [campos, setCampos] = useState<Record<string, Preenchido>>({});
  // A primeira rota já abre: mostra de cara o que se espera que ele preencha.
  const [abertas, setAbertas] = useState<Record<number, boolean>>({ 0: true });
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);

  function mudar(idItem: string, campo: string, parte: keyof Preenchido, valor: string) {
    const chave = `${idItem}|${campo}`;
    setCampos((atual) => {
      const anterior = atual[chave] ?? { valor: '', observacao: '' };
      return { ...atual, [chave]: { ...anterior, [parte]: valor } };
    });
  }

  function fechar() {
    setObsGeral('');
    setCampos({});
    setAbertas({ 0: true });
    setErro('');
    aoFechar();
  }

  async function enviar() {
    setErro('');

    // Só vai o que ele realmente preencheu.
    const ajustes: AjustePedido[] = Object.entries(campos)
      .map(([chave, v]) => {
        const [id_item, campo] = chave.split('|');
        return {
          id_item,
          campo,
          valor_ajustado: v.valor.trim() === '' ? null : Number(v.valor),
          observacao: v.observacao.trim(),
        };
      })
      .filter((a) => a.valor_ajustado != null || a.observacao);

    const obs = obsGeral.trim();
    if (!ajustes.length && !obs) {
      setErro('Preencha ao menos um valor a ajustar ou escreva uma observação.');
      return;
    }
    if (ajustes.some((a) => a.valor_ajustado != null && !a.observacao)) {
      setErro('Todo valor ajustado precisa de uma observação explicando o motivo.');
      return;
    }

    setEnviando(true);
    try {
      await fin.contestar(fechamento.id, { ajustes, obs_motorista: obs || undefined });
      toast('ok', 'Contestação enviada! O financeiro vai analisar.');
      fechar();
      await aoEnviar();
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não consegui enviar a contestação.');
    } finally {
      setEnviando(false);
    }
  }

  return (
    <Modal
      aberto={aberto}
      aoFechar={fechar}
      titulo={
        <>
          Controle de Ajustes de Faturamento — <span>{fechamento.quinzena || fechamento.mes_ref}</span>
        </>
      }
    >
      <p className="texto-secundario texto-menor margem-baixo-media">
        Preencha só o que estiver diferente. O que você deixar em branco continua como está. Cada
        linha é uma rota; escreva sempre o motivo, é o que o financeiro vai ler.
      </p>

      <CampoArea
        id="maj-obs-geral"
        label="Observação geral (opcional)"
        rows={2}
        placeholder="Algo que valha para o fechamento inteiro…"
        value={obsGeral}
        onChange={(e) => setObsGeral(e.target.value)}
      />

      {fechamento.itens.map((item, idx) => (
        <RotaAjustavel
          key={item.id}
          item={item}
          indice={idx}
          aberta={!!abertas[idx]}
          campos={campos}
          aoAlternar={() => setAbertas((a) => ({ ...a, [idx]: !a[idx] }))}
          aoMudar={mudar}
        />
      ))}

      {erro && <div className="alerta erro margem-topo-media">{erro}</div>}

      <div className="modal-acoes">
        <button type="button" className="btn ghost" onClick={fechar}>
          Cancelar
        </button>
        <button
          type="button"
          className="btn primario"
          disabled={enviando}
          onClick={() => void enviar()}
        >
          {enviando ? 'Enviando…' : <><Icone nome="send" tamanho={15} /> Enviar contestação</>}
        </button>
      </div>
    </Modal>
  );
}

function RotaAjustavel({
  item,
  indice,
  aberta,
  campos,
  aoAlternar,
  aoMudar,
}: {
  item: ItemFechamento;
  indice: number;
  aberta: boolean;
  campos: Record<string, Preenchido>;
  aoAlternar: () => void;
  aoMudar: (idItem: string, campo: string, parte: keyof Preenchido, valor: string) => void;
}) {
  return (
    <div className="ajuste-rota">
      <div
        className="ajuste-rota-h"
        role="button"
        tabIndex={0}
        onClick={aoAlternar}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            aoAlternar();
          }
        }}
      >
        <div>
          <strong>Rota {item.num_rota || `#${indice + 1}`}</strong>
          <span className="card-sub">
            {fData(item.data_viagem)}
            {item.placa ? ` · ${item.placa}` : ''} · {moeda(item.valor_calculado)}
          </span>
        </div>
        <span className="ajuste-rota-chev">{aberta ? '⌄' : '›'}</span>
      </div>

      {aberta && (
        <div className="ajuste-rota-corpo">
          <div className="tabela-rolavel">
            <table className="tabela-frete tabela-ajuste">
              <thead>
                <tr>
                  <th>Item</th>
                  <th>Valor</th>
                  <th>Valor a ajustar</th>
                  <th>Observação</th>
                </tr>
              </thead>
              <tbody>
                {CAMPOS_AJUSTE.map((c) => {
                  const atual = item[c.coluna];
                  const preenchido = campos[`${item.id}|${c.chave}`];
                  return (
                    <tr key={c.chave}>
                      <td>{c.rotulo}</td>
                      <td>
                        {c.dinheiro ? moeda(Number(atual) || 0) : ((atual as number | null) ?? 0)}
                      </td>
                      <td>
                        <input
                          type="number"
                          step="0.01"
                          min={0}
                          className="aj-valor"
                          placeholder="0"
                          value={preenchido?.valor ?? ''}
                          onChange={(e) => aoMudar(item.id, c.chave, 'valor', e.target.value)}
                        />
                      </td>
                      <td>
                        <input
                          type="text"
                          className="aj-obs"
                          maxLength={500}
                          placeholder="Motivo"
                          value={preenchido?.observacao ?? ''}
                          onChange={(e) => aoMudar(item.id, c.chave, 'observacao', e.target.value)}
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
