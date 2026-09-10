import { useCallback, useEffect, useState } from 'react';

import { CampoSelect, CampoTexto } from '@/components/ui/Campo';
import { Badge, Tag } from '@/components/ui/Estado';
import { Confirmacao } from '@/components/ui/Modal';
import { useToast } from '@/contexts/ToastContext';
import * as authApi from '@/services/auth';
import * as operacoesApi from '@/services/operacoes';
import type { Operacao } from '@/services/operacoes';
import { copiarTexto } from '@/utils/area-transferencia';
import { fDataHora } from '@/utils/formato';
import { Icone } from '@/components/layout/Icone';

/**
 * Convite de motorista por link — o bloco `bloco-convite-mot` da tela de
 * Motoristas.
 *
 * O escritório gera o link, manda no WhatsApp e o próprio motorista preenche a
 * ficha. O link vale 7 dias e serve para um cadastro só; quem se cadastra entra
 * como pendente — a aprovação continua sendo do escritório.
 */

interface ConviteListado {
  id: string;
  observacao: string | null;
  usado: boolean;
  ativo: boolean;
  criado_em: string;
  usado_em: string | null;
  expira_em: string;
  motorista_nome: string | null;
  criado_por_nome: string | null;
  operacao_nome: string | null;
}

export function ConviteMotorista({ aoAbrirCadastroManual }: { aoAbrirCadastroManual: () => void }) {
  const toast = useToast();

  const [operacoes, setOperacoes] = useState<Operacao[]>([]);
  const [idOperacao, setIdOperacao] = useState('');
  const [observacao, setObservacao] = useState('');
  const [link, setLink] = useState('');

  const [convites, setConvites] = useState<ConviteListado[] | null>(null);
  const [erroLista, setErroLista] = useState('');
  const [paraCancelar, setParaCancelar] = useState<string | null>(null);

  const carregarConvites = useCallback(async () => {
    try {
      const cs = (await authApi.convitesMotorista()) as unknown as ConviteListado[];
      setConvites(cs);
      setErroLista('');
    } catch (e) {
      setErroLista(e instanceof Error ? e.message : 'Não consegui carregar os links.');
    }
  }, []);

  useEffect(() => {
    void carregarConvites();
    operacoesApi
      .listar()
      .then(setOperacoes)
      .catch(() => {});
  }, [carregarConvites]);

  async function gerar() {
    try {
      const r = await authApi.convidarMotorista({
        id_operacao: idOperacao || undefined,
        observacao: observacao.trim() || undefined,
      });
      setLink(r.link);
      setObservacao('');
      toast('ok', 'Link gerado! Copie e mande para o motorista.');
      void carregarConvites();
    } catch (e) {
      toast('erro', e instanceof Error ? e.message : 'Não consegui gerar o link.');
    }
  }

  async function cancelar(id: string) {
    try {
      await authApi.cancelarConviteMot(id);
      toast('ok', 'Link cancelado.');
      void carregarConvites();
    } catch (e) {
      toast('erro', e instanceof Error ? e.message : 'Não consegui cancelar.');
    }
  }

  return (
    <div className="bloco bloco-convite">
      <div className="bloco-titulo"><Icone nome="link" tamanho={15} /> Convidar motorista por link</div>
      <p className="texto-explicativo">
        Gere o link, mande no WhatsApp e o próprio motorista preenche os dados dele. O link vale{' '}
        <strong>7 dias</strong> e serve para <strong>um cadastro só</strong>. Quem se cadastra entra
        como <strong>pendente</strong> — a aprovação continua sendo de vocês.
      </p>

      <div className="grid-2">
        <CampoSelect
          id="cvm-operacao"
          label="Operação (opcional)"
          value={idOperacao}
          onChange={(e) => setIdOperacao(e.target.value)}
        >
          <option value="">— Definir depois —</option>
          {operacoes.map((o) => (
            <option key={o.id} value={o.id}>
              {o.nome}
            </option>
          ))}
        </CampoSelect>

        <CampoTexto
          id="cvm-obs"
          label="Referência (opcional)"
          placeholder="Ex: indicado pelo Marcelo — CD Ribeirão"
          maxLength={200}
          value={observacao}
          onChange={(e) => setObservacao(e.target.value)}
        />
      </div>

      <button type="button" className="btn primario sm" onClick={() => void gerar()}>
        <Icone nome="link" tamanho={15} /> Gerar link de cadastro
      </button>

      {link && (
        <div className="convite-resultado">
          <div className="alerta ok quebra-palavra">
            <strong>Link de cadastro (vale 7 dias, um motorista):</strong>
            <br />
            {link}
          </div>
          <div className="linha-botoes">
            <button
              type="button"
              className="btn outline sm"
              onClick={() => void copiarTexto(link, () => toast('ok', 'Link copiado!'))}
            >
              <Icone nome="clipboard-copy" tamanho={15} /> Copiar link
            </button>
            <button
              type="button"
              className="btn outline sm"
              onClick={() => window.open(link, '_blank', 'noopener')}
            >
              ↗ Testar link
            </button>
          </div>
        </div>
      )}

      <hr className="sep" />
      <div className="bloco-titulo bloco-titulo-menor">Links gerados</div>

      <div className="cards">
        {erroLista ? (
          <div className="alerta erro">{erroLista}</div>
        ) : convites === null ? (
          <p className="texto-secundario">Carregando…</p>
        ) : convites.length === 0 ? (
          <p className="texto-secundario">Nenhum link gerado ainda.</p>
        ) : (
          convites.map((c) => (
            <div className="card" key={c.id}>
              <div className="card-h">
                <div>
                  <div className="card-nome">{c.observacao || 'Convite de motorista'}</div>
                  <div className="card-sub">
                    {c.usado
                      ? c.motorista_nome || 'motorista cadastrado'
                      : `Criado por ${c.criado_por_nome || '—'}`}
                  </div>
                </div>
                {c.usado ? (
                  <Badge status="aprovado"><Icone nome="check" tamanho={12} /> Usado</Badge>
                ) : c.ativo ? (
                  <Badge status="aberto">⏳ Aguardando</Badge>
                ) : (
                  <Badge status="inativo">⌛ Expirado</Badge>
                )}
              </div>

              <div className="card-meta">
                <Tag><Icone nome="calendar-days" tamanho={12} /> {fDataHora(c.criado_em)}</Tag>
                {c.operacao_nome && <Tag><Icone nome="folder" tamanho={12} /> {c.operacao_nome}</Tag>}
                {c.usado ? (
                  <Tag><Icone nome="check" tamanho={12} /> {fDataHora(c.usado_em)}</Tag>
                ) : (
                  <Tag>⌛ vale até {fDataHora(c.expira_em)}</Tag>
                )}
                {!c.usado && c.ativo && (
                  <button
                    type="button"
                    className="tag tag-acao-perigo"
                    onClick={() => setParaCancelar(c.id)}
                  >
                    <Icone nome="ban" tamanho={15} /> Cancelar
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      <hr className="sep" />
      <div className="texto-secundario">
        Precisa cadastrar você mesmo, com o motorista do lado?{' '}
        <button type="button" className="link-verde" onClick={aoAbrirCadastroManual}>
          Abrir o cadastro manual ›
        </button>
      </div>

      <Confirmacao
        aberto={paraCancelar !== null}
        aoFechar={() => setParaCancelar(null)}
        aoConfirmar={() => paraCancelar && void cancelar(paraCancelar)}
        titulo="Cancelar este link?"
        texto="Quem receber o link não vai mais conseguir se cadastrar por ele."
        icone="ban"
        textoOk="Cancelar link"
        perigo
      />
    </div>
  );
}
